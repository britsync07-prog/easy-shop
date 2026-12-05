import sharp, { type Sharp } from "sharp";

// A small, local visual descriptor. It is intentionally not an AI API or a
// third-party embedding service: all recognition work happens in this process.
export const IMAGE_VECTOR_SIZE = 8 * 8 * 3;

function vectorFromPixels(pixels: Buffer): number[] {
  if (pixels.length !== IMAGE_VECTOR_SIZE) throw new Error("Unsupported image.");

  const values = Array.from(pixels, (value) => value / 255);
  const uncentred = values.map((value) => value - 0.5);
  // Remove overall brightness per channel, then L2-normalize. This makes the
  // score more useful than a resized or recompressed version of a product photo.
  for (let channel = 0; channel < 3; channel++) {
    let sum = 0;
    for (let index = channel; index < values.length; index += 3) sum += values[index];
    const mean = sum / 64;
    for (let index = channel; index < values.length; index += 3) values[index] -= mean;
  }
  let magnitude = Math.hypot(...values);
  const descriptor = magnitude < 0.0001 ? uncentred : values;
  magnitude = Math.hypot(...descriptor);
  if (!Number.isFinite(magnitude) || magnitude < 0.0001)
    throw new Error("Image has no usable visual detail.");
  return descriptor.map((value) => Number((value / magnitude).toFixed(6)));
}

async function vectorFromImage(image: Sharp) {
  return vectorFromPixels(
    await image.resize(8, 8, { fit: "fill", kernel: sharp.kernel.lanczos3 }).raw().toBuffer(),
  );
}

export async function imageVectorFromBuffer(buffer: Buffer): Promise<number[]> {
  return vectorFromImage(
    sharp(buffer, { limitInputPixels: 20_000_000 }).rotate().removeAlpha(),
  );
}

/**
 * Descriptors for a customer image. The full image handles a direct product
 * photo; the overlapping crops find that same photo inside a screen capture.
 * Nothing here leaves the server or calls a vision/embedding provider.
 */
export async function imageVectorsFromQueryBuffer(buffer: Buffer): Promise<number[][]> {
  const normalized = sharp(buffer, { limitInputPixels: 20_000_000 }).rotate().removeAlpha();
  const metadata = await normalized.metadata();
  if (!metadata.width || !metadata.height) throw new Error("Unsupported image.");

  const vectors = [await vectorFromImage(normalized.clone())];
  const width = metadata.width;
  const height = metadata.height;
  for (const scale of [0.92, 0.75, 0.6, 0.46, 0.34, 0.25, 0.18, 0.13, 0.09, 0.06]) {
    const cropWidth = Math.max(8, Math.round(width * scale));
    const cropHeight = Math.max(8, Math.round(height * scale));
    for (const left of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
      for (const top of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
        vectors.push(await vectorFromImage(normalized.clone().extract({
          left: Math.round((width - cropWidth) * left),
          top: Math.round((height - cropHeight) * top),
          width: cropWidth,
          height: cropHeight,
        })));
      }
    }
  }
  return vectors;
}

export async function imageVectorFromDataUrl(value: string) {
  const match = /^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(value);
  if (!match) return null;
  return imageVectorFromBuffer(Buffer.from(match[1], "base64"));
}

export function visualSimilarity(left: number[], right: number[]) {
  if (left.length !== IMAGE_VECTOR_SIZE || right.length !== IMAGE_VECTOR_SIZE)
    return 0;
  let dot = 0;
  for (let index = 0; index < IMAGE_VECTOR_SIZE; index++) dot += left[index] * right[index];
  // Cosine similarity [-1, 1], presented as a 0–1 confidence score.
  return Math.max(0, Math.min(1, (dot + 1) / 2));
}
