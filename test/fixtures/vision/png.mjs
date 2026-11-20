/**
 * What this is: Builds real PNG files for the vision gate tests, pixel by pixel.
 * Why it exists: The gate measures pixels; tests must give it pixels, not hand-written answers.
 * How to use it: import { writePng, portrait } from "./png.mjs"; writePng(file, w, h, portrait({...})).
 * Next step: Run node --test test/check-portrait-vision.test.mjs.
 * Governance: continuity-bible framework SSOT.
 *
 * Plain explanation for an 8th grader:
 * This file draws small test pictures and saves them as real PNG files, so the gate has something honest to measure.
 */

import fs from "node:fs";
import zlib from "node:zlib";

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** Writes an 8-bit RGB PNG. paint(x, y) returns [r, g, b]. */
export function writePng(filePath, width, height, paint) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    raw[pos++] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const [r, g, b] = paint(x, y);
      raw[pos++] = r & 0xff;
      raw[pos++] = g & 0xff;
      raw[pos++] = b & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0))
  ]);
  fs.writeFileSync(filePath, png);
  return png;
}

function insideEllipse(x, y, cx, cy, rx, ry) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

/**
 * Draws a portrait-like picture: skin face, textured hair band, two eyes, optional gold hoop,
 * optional stubble noise in the lower face. Every pixel is written; nothing is faked later.
 */
export function portrait({
  width = 256,
  height = 256,
  skin = [90, 58, 42],
  hair = [20, 20, 20],
  eye = [45, 28, 18],
  hoop = false,
  stubble = false,
  stripePhase = 0,
  faceScale = 1,
  background = [232, 232, 238]
} = {}) {
  const cx = 0.5 * width;
  const cy = 0.48 * height;
  const rx = 0.22 * width * faceScale;
  const ry = 0.28 * height * faceScale;
  return (x, y) => {
    const fx = x / width;
    const fy = y / height;

    // Gold hoop earring sits left of the cheek region so it does not tint the skin patch.
    if (hoop && insideEllipse(x, y, 0.22 * width, 0.55 * height, 0.04 * width, 0.04 * height)) {
      return [212, 175, 55];
    }

    // Hair band across the top: alternating stripes create real texture gradient energy.
    if (fy >= 0.02 && fy <= 0.2 && Math.abs(fx - 0.5) <= 0.25) {
      const band = Math.floor((x + stripePhase) / 2) % 2 === 0 ? 18 : -18;
      return hair.map((v) => Math.max(0, Math.min(255, v + band)));
    }

    if (insideEllipse(x, y, cx, cy, rx, ry)) {
      // Eyes: two dark discs inside the eye band.
      if (insideEllipse(x, y, 0.42 * width, 0.38 * height, 0.05 * width, 0.035 * height)) return eye;
      if (insideEllipse(x, y, 0.58 * width, 0.38 * height, 0.05 * width, 0.035 * height)) return eye;

      if (stubble && fy >= 0.62 && fy <= 0.8) {
        const dot = (x * 37 + y * 17) % 11;
        if (dot < 4) return skin.map((v) => Math.max(0, v - 55));
      }
      return skin;
    }
    return background;
  };
}
