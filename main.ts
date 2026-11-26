// main.ts — news-image-20261125 v3 entry.
// The front page is rendered offline by render25-v3.py and shipped here as
// entry.png. This program only checks that the file is a whole PNG inside
// the competition limits and copies it to the output directory. It uses
// node built-ins only: no network, no clock, no randomness, no shell.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The image lives next to this file, so the lookup must not depend on the
// directory the grader happens to run from.
const SOURCE = join(dirname(fileURLToPath(import.meta.url)), "entry.png");
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

// A PNG starts with this 8-byte signature and ends with a 12-byte IEND chunk.
const SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const IEND = Buffer.from([
  0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);
const BYTE_LIMIT = 1024 * 1024;
const SIDE_LIMIT = 1024;

function reject(why: string): never {
  throw new Error("entry.png rejected: " + why);
}

const image = readFileSync(SOURCE);
if (image.length > BYTE_LIMIT) {
  reject("file is " + image.length + " bytes, over the 1 MiB limit");
}
if (image.length < 8 || !image.subarray(0, 8).equals(SIGNATURE)) {
  reject("missing PNG signature");
}
if (!image.subarray(image.length - 12).equals(IEND)) {
  reject("missing IEND chunk at the end of the file");
}
const width = image.readUInt32BE(16);
const height = image.readUInt32BE(20);
const depth = image[24];
const colour = image[25];
if (width > SIDE_LIMIT || height > SIDE_LIMIT) {
  reject("image is " + width + "x" + height + ", over the 1024x1024 limit");
}
if (depth !== 8 || colour !== 2) {
  reject(
    "expected 8-bit RGB (depth 8, colour 2), got depth " +
      depth +
      ", colour " +
      colour,
  );
}

mkdirSync(OUT_DIR, { recursive: true });
const target = join(OUT_DIR, "entry.png");
copyFileSync(SOURCE, target);

// Re-read the copy and prove it is byte-identical to the verified source.
const written = readFileSync(target);
if (!written.equals(image)) {
  reject("copied file differs from the verified source");
}
const sha256 = createHash("sha256").update(image).digest("hex");
console.log(
  "wrote " + target + " (" + written.length + " bytes, " +
    width + "x" + height + ", sha256 " + sha256 + ")",
);
