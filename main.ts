// main.ts — news-image-20261125 entry, version 2.
// Writes the pre-rendered front page (entry.png) into MAKEFUN_OUTPUT_DIR
// after checking it is a whole PNG inside the competition limits.
// The image path is resolved against this file, never against the working
// directory, so the entry works wherever the grader runs it from.
// No network, no randomness, no shell: only node built-ins.
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(HERE, "entry.png");

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const IEND_TAIL = Buffer.from([
  0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);
const MAX_BYTES = 1024 * 1024;
const MAX_SIDE = 1024;

function fail(message: string): never {
  throw new Error("entry.png rejected: " + message);
}

const bytes = readFileSync(SOURCE);
if (bytes.length > MAX_BYTES) {
  fail("file is " + bytes.length + " bytes, over the 1 MiB limit");
}
if (bytes.length < 8 || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
  fail("missing PNG signature");
}
if (!bytes.subarray(bytes.length - 12).equals(IEND_TAIL)) {
  fail("missing IEND chunk at the end of the file");
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
const bitDepth = bytes[24];
const colourType = bytes[25];
if (width > MAX_SIDE || height > MAX_SIDE) {
  fail("image is " + width + "x" + height + ", over the 1024x1024 limit");
}
if (bitDepth !== 8 || colourType !== 2) {
  fail("expected 8-bit RGB (depth 8, colour 2), got depth " + bitDepth + ", colour " + colourType);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");
copyFileSync(SOURCE, outPath);

const written = statSync(outPath).size;
const sha256 = createHash("sha256").update(bytes).digest("hex");
// Prove the copy is byte-identical to the verified source.
const copied = readFileSync(outPath);
if (!copied.equals(bytes)) {
  fail("copied file differs from the verified source");
}
console.log("wrote " + outPath + " (" + written + " bytes, " + width + "x" + height + ", sha256 " + sha256 + ")");
