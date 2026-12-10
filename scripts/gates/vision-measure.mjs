#!/usr/bin/env node
/**
 * What this is: The image measuring engine the portrait gate uses. It reads real pixels.
 * Why it exists: The gate must never report a value it did not measure. This file is the only source of numbers.
 * How to use it: import { measureImage, regionStats } from "./vision-measure.mjs".
 * Next step: Run the gate; it records this file, its version and the hashes in every measured check.
 * Governance: continuity-bible framework SSOT.
 *
 * ROLE: Pixel measurement engine (PNG decode, region statistics, colour classification).
 * READS LIKE: A measuring instrument with a serial number.
 * COMPANION: check-portrait-vision.mjs, thresholds.v1.json.
 * DO NOT: Never invent a default, a fallback or an "assume on-model" value here. If pixels cannot be read, throw.
 *
 * Plain explanation for an 8th grader:
 * This file opens a picture and measures the real colour of real pixels. If it cannot open the picture,
 * it says so and stops. It never guesses a colour.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import zlib from "node:zlib";

import { fileHash } from "../../core/hash.mjs";

export const ENGINE = "bible-vision@1.1.0 (node:zlib png decoder)";

/** Thrown when a measurement cannot be taken. The gate turns this into NO_VISION_MEASUREMENTS. */
export class NoMeasurementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoMeasurementError";
  }
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Decodes an 8-bit, non-interlaced PNG into RGB pixels. True pixels only: no header trust.
 * Supports colour types 0 (grey), 2 (RGB), 4 (grey+alpha), 6 (RGBA).
 */
export function decodePng(buffer) {
  if (buffer.length < 24 || buffer[0] !== 0x89 || buffer.subarray(1, 4).toString("latin1") !== "PNG") {
    throw new NoMeasurementError("input is not a PNG file; no pixel decoder is configured for this format");
  }
  let off = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idat = [];
  while (off + 8 <= buffer.length) {
    const len = buffer.readUInt32BE(off);
    const type = buffer.subarray(off + 4, off + 8).toString("latin1");
    const body = buffer.subarray(off + 8, off + 8 + len);
    off += 12 + len;
    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      bitDepth = body[8];
      colorType = body[9];
      interlace = body[12];
    } else if (type === "IDAT") {
      idat.push(body);
    } else if (type === "IEND") {
      break;
    }
  }
  if (!width || !height) throw new NoMeasurementError("PNG has no readable header");
  if (bitDepth !== 8) throw new NoMeasurementError(`PNG bit depth ${bitDepth} is not supported; re-save as 8-bit`);
  if (interlace !== 0) throw new NoMeasurementError("interlaced PNG is not supported; re-save without interlacing");
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new NoMeasurementError(`PNG colour type ${colorType} is not supported`);

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(width * height * 3);
  const prior = Buffer.alloc(stride);
  const line = Buffer.alloc(stride);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[pos++];
    raw.copy(line, 0, pos, pos + stride);
    pos += stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? line[i - channels] : 0;
      const b = prior[i];
      const c = i >= channels ? prior[i - channels] : 0;
      let v = line[i];
      if (filter === 1) v = (v + a) & 0xff;
      else if (filter === 2) v = (v + b) & 0xff;
      else if (filter === 3) v = (v + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) v = (v + paeth(a, b, c)) & 0xff;
      else if (filter !== 0) throw new NoMeasurementError(`PNG filter ${filter} is not valid`);
      line[i] = v;
    }
    for (let x = 0; x < width; x++) {
      const s = x * channels;
      const d = (y * width + x) * 3;
      if (channels >= 3) {
        out[d] = line[s];
        out[d + 1] = line[s + 1];
        out[d + 2] = line[s + 2];
      } else {
        out[d] = out[d + 1] = out[d + 2] = line[s];
      }
    }
    line.copy(prior);
  }
  return { width, height, data: out };
}

export function sha256File(filePath) {
  return fileHash(filePath, fs).slice(7);
}

/** Reads an image from disk. Anything the decoder cannot read is a hard failure, never a guess. */
export function measureImage(imagePath) {
  if (!fs.existsSync(imagePath)) throw new NoMeasurementError(`image not found: ${imagePath}`);
  const buffer = fs.readFileSync(imagePath);
  const { width, height, data } = decodePng(buffer);
  if (width < 32 || height < 32) {
    throw new NoMeasurementError(`image is ${width}x${height}; the pixel engine needs at least 32x32 to measure`);
  }
  return {
    width,
    height,
    data,
    sha256: crypto.createHash("sha256").update(buffer).digest("hex"),
    byteLength: buffer.length
  };
}

function clampRegion(region, width, height) {
  if (!Array.isArray(region) || region.length !== 4) {
    throw new NoMeasurementError(`region must be [x, y, width, height]; got ${JSON.stringify(region)}`);
  }
  const [x, y, w, h] = region.map((v) => Math.round(Number(v)));
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) {
    throw new NoMeasurementError(`region is not usable: ${JSON.stringify(region)}`);
  }
  const x0 = Math.max(0, Math.min(width - 1, x));
  const y0 = Math.max(0, Math.min(height - 1, y));
  const x1 = Math.max(x0 + 1, Math.min(width, x + w));
  const y1 = Math.max(y0 + 1, Math.min(height, y + h));
  return [x0, y0, x1 - x0, y1 - y0];
}

/** Measures one rectangle of the image: mean colour, luminance spread and gradient energy. */
export function regionStats(image, region) {
  const [x, y, w, h] = clampRegion(region, image.width, image.height);
  let sr = 0, sg = 0, sb = 0, n = 0;
  let sumL = 0, sumL2 = 0, grad = 0, gradN = 0;
  const buckets = new Map();
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      const i = (yy * image.width + xx) * 3;
      const r = image.data[i], g = image.data[i + 1], b = image.data[i + 2];
      sr += r; sg += g; sb += b; n++;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sumL += lum; sumL2 += lum * lum;
      if (xx > x) {
        const j = i - 3;
        grad += Math.abs(lum - (0.2126 * image.data[j] + 0.7152 * image.data[j + 1] + 0.0722 * image.data[j + 2]));
        gradN++;
      }
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      const bk = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
      bk.n++; bk.r += r; bk.g += g; bk.b += b;
      buckets.set(key, bk);
    }
  }
  if (!n) throw new NoMeasurementError("region has no pixels");
  const meanL = sumL / n;
  const sd = Math.sqrt(Math.max(0, sumL2 / n - meanL * meanL));
  let top = null;
  for (const bk of buckets.values()) if (!top || bk.n > top.n) top = bk;
  const mean_rgb = [sr / n, sg / n, sb / n].map((v) => Math.round(v * 100) / 100);
  return {
    region: [x, y, w, h],
    pixels: n,
    mean_rgb,
    dominant_rgb: [top.r / top.n, top.g / top.n, top.b / top.n].map((v) => Math.round(v)),
    luminance_stddev: Math.round(sd * 1000) / 1000,
    gradient_variance: Math.round((grad / Math.max(1, gradN)) * 1000) / 1000
  };
}

/**
 * Builds a 16x16 difference-free perceptual hash: box-average the image to grayscale squares,
 * then mark each square above or below the average. Deterministic and reproducible from pixels.
 */
export function perceptualHash(image, size = 16) {
  const cells = [];
  for (let gy = 0; gy < size; gy++) {
    for (let gx = 0; gx < size; gx++) {
      const x0 = Math.floor((gx * image.width) / size);
      const x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * image.width) / size));
      const y0 = Math.floor((gy * image.height) / size);
      const y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * image.height) / size));
      let sum = 0, n = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * image.width + x) * 3;
          sum += 0.2126 * image.data[i] + 0.7152 * image.data[i + 1] + 0.0722 * image.data[i + 2];
          n++;
        }
      }
      cells.push(sum / Math.max(1, n));
    }
  }
  const mean = cells.reduce((a, b) => a + b, 0) / cells.length;
  return cells.map((v) => (v >= mean ? 1 : 0));
}

/** Cosine similarity of two perceptual hashes, mapped to [-1, 1]. 1 means identical structure. */
export function hashCosine(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
    throw new NoMeasurementError("perceptual hashes are not comparable");
  }
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i] ? 1 : -1;
    const y = b[i] ? 1 : -1;
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/** Mean RGB of the darkest `fraction` of pixels in a region: the honest way to read eyes. */
export function darkestClusterMean(image, region, fraction = 0.1) {
  const [x, y, w, h] = clampRegion(region, image.width, image.height);
  const pixels = [];
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      const i = (yy * image.width + xx) * 3;
      const lum = 0.2126 * image.data[i] + 0.7152 * image.data[i + 1] + 0.0722 * image.data[i + 2];
      pixels.push([lum, image.data[i], image.data[i + 1], image.data[i + 2]]);
    }
  }
  if (!pixels.length) throw new NoMeasurementError("region has no pixels");
  pixels.sort((a, b) => a[0] - b[0]);
  const take = Math.max(1, Math.round(pixels.length * fraction));
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < take; i++) {
    r += pixels[i][1];
    g += pixels[i][2];
    b += pixels[i][3];
  }
  return [r / take, g / take, b / take].map((v) => Math.round(v * 100) / 100);
}

/** Fraction of pixels in a region that sit near any supplied skin centroid. A real statistic, not a guess. */
export function colourFraction(image, region, centroids, maxDistance = 70) {
  const [x, y, w, h] = clampRegion(region, image.width, image.height);
  const list = Object.values(centroids || {});
  if (!list.length) throw new NoMeasurementError("no colour centroids configured");
  let hits = 0, n = 0;
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      const i = (yy * image.width + xx) * 3;
      n++;
      for (const c of list) {
        if (Math.hypot(image.data[i] - c[0], image.data[i + 1] - c[1], image.data[i + 2] - c[2]) <= maxDistance) {
          hits++;
          break;
        }
      }
    }
  }
  return Math.round((hits / Math.max(1, n)) * 10000) / 10000;
}

/**
 * Finds the face box by measuring the picture.
 *
 * Why this exists: a fixed fraction of the frame only works on a tall portrait crop. On a wide
 * marketing shot the same fractions land on the background. This function asks the pixels.
 *
 * Method: cut the picture into a grid. A cell can hold a face only if enough of its pixels are skin
 * coloured AND its brightness varies (faces have eyes, brows, lips; flat walls do not). The largest
 * connected group of such cells is the face. Every limit comes from thresholds data.
 */
export function skinBox(image, centroids, options = {}) {
  const maxDistance = options.maxDistance ?? 70;
  const grid = options.grid ?? 24;
  const cellSkinMin = options.cellSkinMin ?? 0.15;
  const cellTextureMin = options.cellTextureMin ?? 4;
  const excludeLuminanceAbove = options.excludeLuminanceAbove ?? Infinity;
  const minPixelsFraction = options.minPixelsFraction ?? 0.005;
  const list = Object.values(centroids || {});
  if (!list.length) throw new NoMeasurementError("no skin centroids configured");

  const cw = image.width / grid;
  const ch = image.height / grid;
  const skinShare = new Array(grid * grid).fill(0);
  const texture = new Array(grid * grid).fill(0);

  for (let gy = 0; gy < grid; gy++) {
    const y0 = Math.floor(gy * ch);
    const y1 = Math.max(y0 + 1, Math.floor((gy + 1) * ch));
    for (let gx = 0; gx < grid; gx++) {
      const x0 = Math.floor(gx * cw);
      const x1 = Math.max(x0 + 1, Math.floor((gx + 1) * cw));
      let hits = 0;
      let n = 0;
      let sumL = 0;
      let sumL2 = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * image.width + x) * 3;
          const r = image.data[i];
          const g = image.data[i + 1];
          const b = image.data[i + 2];
          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          n++;
          sumL += lum;
          sumL2 += lum * lum;
          if ((r + g + b) / 3 > excludeLuminanceAbove) continue;
          for (const c of list) {
            if (Math.hypot(r - c[0], g - c[1], b - c[2]) <= maxDistance) {
              hits++;
              break;
            }
          }
        }
      }
      skinShare[gy * grid + gx] = hits / Math.max(1, n);
      const meanL = sumL / Math.max(1, n);
      texture[gy * grid + gx] = Math.sqrt(Math.max(0, sumL2 / Math.max(1, n) - meanL * meanL));
    }
  }

  const eligible = new Array(grid * grid).fill(false);
  for (let i = 0; i < eligible.length; i++) {
    eligible[i] = skinShare[i] >= cellSkinMin && texture[i] >= cellTextureMin;
  }
  if (!eligible.some(Boolean)) {
    throw new NoMeasurementError(
      `no face-like cells found (best skin share ${Math.max(...skinShare).toFixed(3)}, best texture ${Math.max(...texture).toFixed(1)})`
    );
  }

  // Largest connected group of eligible cells (4-neighbour flood fill).
  const seen = new Array(eligible.length).fill(false);
  let best = null;
  for (let start = 0; start < eligible.length; start++) {
    if (!eligible[start] || seen[start]) continue;
    const stack = [start];
    const group = [];
    seen[start] = true;
    while (stack.length) {
      const i = stack.pop();
      group.push(i);
      const gy = Math.floor(i / grid);
      const gx = i % grid;
      for (const [dy, dx] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const ny = gy + dy;
        const nx = gx + dx;
        if (ny < 0 || nx < 0 || ny >= grid || nx >= grid) continue;
        const j = ny * grid + nx;
        if (eligible[j] && !seen[j]) {
          seen[j] = true;
          stack.push(j);
        }
      }
    }
    if (!best || group.length > best.length) best = group;
  }

  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  let hitsSum = 0;
  for (const i of best) {
    const gy = Math.floor(i / grid);
    const gx = i % grid;
    x0 = Math.min(x0, Math.floor(gx * cw));
    x1 = Math.max(x1, Math.max(Math.floor(gx * cw) + 1, Math.floor((gx + 1) * cw)));
    y0 = Math.min(y0, Math.floor(gy * ch));
    y1 = Math.max(y1, Math.max(Math.floor(gy * ch) + 1, Math.floor((gy + 1) * ch)));
    hitsSum += skinShare[i] * (Math.floor((gx + 1) * cw) - Math.floor(gx * cw)) * (Math.floor((gy + 1) * ch) - Math.floor(gy * ch));
  }
  const w = x1 - x0;
  const h = y1 - y0;
  if (!(w > 0 && h > 0)) throw new NoMeasurementError("face cells were found but they do not form a box");
  const fraction = hitsSum / Math.max(1, w * h);
  if (fraction < minPixelsFraction) {
    throw new NoMeasurementError(`skin pixels are too sparse to call a face (density ${fraction})`);
  }
  return {
    region: [x0, y0, w, h],
    skin_fraction: Math.round(fraction * 10000) / 10000,
    cells: best.length,
    grid
  };
}

/**
 * Maps a fractional box inside the face box to pixel coordinates.
 * Fractions are relative to the face: 0 is its left/top edge, 1 is its right/bottom edge.
 * Values outside 0..1 are allowed so a hair band can sit above the forehead.
 */
export function boxInside(faceRegion, fractionBox) {
  const [fx, fy, fw, fh] = faceRegion;
  const [x, y, w, h] = fractionBox.map(Number);
  return [Math.round(fx + x * fw), Math.round(fy + y * fh), Math.round(w * fw), Math.round(h * fh)];
}


/** Fraction of bits that differ between two perceptual hashes. 0 means identical, 1 means opposite. */
export function hammingDistance(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length === 0) {
    throw new NoMeasurementError("perceptual hashes are not comparable");
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    if (Boolean(a[i]) !== Boolean(b[i])) diff++;
  }
  return Math.round((diff / a.length) * 10000) / 10000;
}

/**
 * Perceptual hash of one box inside a picture.
 *
 * Why this exists: hashing the whole frame compares backgrounds and crops, not faces. Two pictures of
 * one person in different frames score as strangers. Hashing the face box compares the face.
 */
export function perceptualHashRegion(image, region, size = 16) {
  const [x, y, w, h] = clampRegion(region, image.width, image.height);
  const cells = [];
  for (let gy = 0; gy < size; gy++) {
    const y0 = y + Math.floor((gy * h) / size);
    const y1 = y + Math.max(Math.floor((gy * h) / size) + 1, Math.floor(((gy + 1) * h) / size));
    for (let gx = 0; gx < size; gx++) {
      const x0 = x + Math.floor((gx * w) / size);
      const x1 = x + Math.max(Math.floor((gx * w) / size) + 1, Math.floor(((gx + 1) * w) / size));
      let sum = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * image.width + xx) * 3;
          sum += 0.2126 * image.data[i] + 0.7152 * image.data[i + 1] + 0.0722 * image.data[i + 2];
          n++;
        }
      }
      cells.push(sum / Math.max(1, n));
    }
  }
  const mean = cells.reduce((a, b) => a + b, 0) / cells.length;
  return cells.map((v) => (v >= mean ? 1 : 0));
}
