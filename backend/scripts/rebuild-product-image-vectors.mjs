import { closeDb, connectDb } from "../dist/shared/db.js";
import { imageVectorFromDataUrl } from "../dist/shared/image-vectors.js";

let indexed = 0;
let skipped = 0;
try {
  const db = await connectDb();
  const cursor = db.collection("products").find({
    $or: [
      { imageVectors: { $exists: false } },
      { imageVectors: { $size: 0 } },
    ],
  });
  for await (const product of cursor) {
    const vectors = (
      await Promise.all((Array.isArray(product.images) ? product.images : []).map(imageVectorFromDataUrl))
    ).filter(Boolean);
    if (!vectors.length) {
      skipped++;
      continue;
    }
    await db.collection("products").updateOne(
      { _id: product._id },
      { $set: { imageVectors: vectors } },
    );
    indexed++;
  }
  console.log(`Product image vectors ready: ${indexed} indexed, ${skipped} skipped.`);
} catch {
  console.error("Image-vector reindex failed. Check MongoDB and catalog image configuration.");
  process.exitCode = 1;
} finally {
  await closeDb();
}
