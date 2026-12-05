import assert from "node:assert/strict";
import sharp from "sharp";
import {
  imageVectorFromBuffer,
  imageVectorsFromQueryBuffer,
  visualSimilarity,
} from "../dist/shared/image-vectors.js";

const dressSvg = Buffer.from(`<svg width="160" height="200" xmlns="http://www.w3.org/2000/svg"><rect width="160" height="200" fill="#f8f5ef"/><path d="M34 180 L48 64 L78 32 L112 64 L128 180 Z" fill="#c61d36"/><circle cx="80" cy="43" r="15" fill="#f2b99a"/></svg>`);
const bagSvg = Buffer.from(`<svg width="160" height="200" xmlns="http://www.w3.org/2000/svg"><rect width="160" height="200" fill="#dceaf4"/><rect x="28" y="82" width="104" height="86" rx="13" fill="#153d70"/><path d="M53 83 V58 Q80 24 107 58 V83" stroke="#153d70" stroke-width="16" fill="none"/></svg>`);

const dress = await sharp(dressSvg).png().toBuffer();
const bag = await sharp(bagSvg).png().toBuffer();
const screenshot = await sharp({
  create: { width: 1000, height: 800, channels: 3, background: "#d9e0e7" },
}).composite([{ input: dress, left: 400, top: 210 }]).png().toBuffer();

const catalogVector = await imageVectorFromBuffer(dress);
const unrelatedCatalogVector = await imageVectorFromBuffer(bag);
const screenshotVectors = await imageVectorsFromQueryBuffer(screenshot);
assert.equal(screenshotVectors.length, 361, "screenshot crop count must remain bounded");
const screenshotScore = Math.max(...screenshotVectors.map((query) => visualSimilarity(query, catalogVector)));
assert.ok(screenshotScore >= 0.69, `expected screenshot match >= 0.69, got ${screenshotScore}`);

const unrelatedScore = Math.max(...screenshotVectors.map((query) => visualSimilarity(query, unrelatedCatalogVector)));
assert.ok(screenshotScore - unrelatedScore >= 0.03, "correct product must lead an unrelated product by the production margin");
console.log(`Image vectors: screenshot ${Math.round(screenshotScore * 100)}%, unrelated ${Math.round(unrelatedScore * 100)}%.`);
