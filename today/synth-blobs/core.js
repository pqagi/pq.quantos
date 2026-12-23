// Deterministic seeded PRNG, base16/32/62 codecs, tree addressing, and universal image matrix.

// Mulberry32 PRNG. Input: seed (uint32, 0..4294967295). Output: function returning float in [0, 1).
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ALPHABETS = {
  base16: "0123456789abcdef",
  base32: "0123456789ABCDEFGHJKMNPQRSTVWXYZ",
  base62: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
};

// Encode Uint8Array to base16/base32/base62 string.
// Input: bytes (Uint8Array, length >= 1), enc ("base16"|"base32"|"base62").
// Output: string using ALPHABETS[enc] with leading-zero preservation prefix "z<count>_".
function encodeBytes(bytes, enc) {
  const alpha = ALPHABETS[enc];
  const base = BigInt(alpha.length);
  let leadingZeros = 0;
  while (leadingZeros < bytes.length && bytes[leadingZeros] === 0) leadingZeros++;
  let n = 0n;
  for (let i = 0; i < bytes.length; i++) n = (n << 8n) | BigInt(bytes[i]);
  let out = "";
  while (n > 0n) {
    const r = Number(n % base);
    out = alpha[r] + out;
    n = n / base;
  }
  return leadingZeros + "_" + (out || alpha[0]);
}

// Decode base16/base32/base62 string back to Uint8Array.
// Input: str (encoded string from encodeBytes), enc ("base16"|"base32"|"base62").
// Output: Uint8Array of exact original bytes.
function decodeBytes(str, enc) {
  const alpha = ALPHABETS[enc];
  const base = BigInt(alpha.length);
  const sep = str.indexOf("_");
  const leadingZeros = parseInt(str.slice(0, sep), 10);
  const body = str.slice(sep + 1);
  let n = 0n;
  for (let i = 0; i < body.length; i++) {
    const idx = alpha.indexOf(body[i]);
    if (idx < 0) throw new Error("Invalid char " + body[i] + " for " + enc);
    n = n * base + BigInt(idx);
  }
  const tmp = [];
  while (n > 0n) {
    tmp.push(Number(n & 255n));
    n = n >> 8n;
  }
  tmp.reverse();
  const out = new Uint8Array(leadingZeros + tmp.length);
  for (let i = 0; i < tmp.length; i++) out[leadingZeros + i] = tmp[i];
  return out;
}

// Encode UTF-8 string to base16/base32/base62. Input: text (string), enc. Output: encoded string.
function encodeStr(text, enc) {
  return encodeBytes(new TextEncoder().encode(text), enc);
}

// Decode base16/base32/base62 to UTF-8 string. Input: str (encoded string), enc. Output: string.
function decodeStr(str, enc) {
  return new TextDecoder().decode(decodeBytes(str, enc));
}

// Generate deterministic synthetic blob entry for tree node index i.
// Input: seed (uint32), i (int >= 0), enc ("base16"|"base32"|"base62"), seriesRule (object).
// Output: { address, kind, raw, encoded, perturb, seriesId }.
function makeBlob(seed, i, enc, seriesRule) {
  const rng = mulberry32((seed ^ Math.imul(i + 1, 2654435761)) >>> 0);
  const kinds = ["html_syntax", "css_rule", "js_function", "js_var", "js_property"];
  const kind = kinds[i % kinds.length];
  const v1 = Math.floor(rng() * 900) + 100;
  const v2 = Math.floor(rng() * 90) + 10;
  let raw = "";
  if (kind === "html_syntax") {
    raw = `<div data-b="${i}" data-v="${v1}" onclick="window.__evHit=(window.__evHit||0)+1;this.dataset.r=window.__evHit">b${i}</div>`;
  } else if (kind === "css_rule") {
    raw = `.b${i}{--v:${v1};padding:${v2 % 8}px;}`;
  } else if (kind === "js_function") {
    raw = `(x)=>((x+${v1})^${v2})`;
  } else if (kind === "js_var") {
    raw = `${v1 * 100 + v2}`;
  } else {
    raw = `{"k":"p${i}","v":${v1}}`;
  }
  const branch = i % seriesRule.branchFactor;
  const level = Math.floor(Math.log(i + 1) / Math.log(seriesRule.branchFactor));
  const address = `${seriesRule.seriesId}/L${level}/B${branch}/N${i}`;
  const encoded = encodeStr(raw, enc);
  const perturb = (v2 % 16) + 1; // integer perturbation units in [1, 16]
  return { address, kind, raw, encoded, perturb, seriesId: seriesRule.seriesId };
}

// Pack array of blobs into a single RGBA universal image matrix canvas.
// Uses RGB channels (3 bytes/pixel) with A=255 to avoid premultiplied-alpha loss.
// Input: blobs (Array of {address, kind, encoded}), maxDim (int, default 16384).
// Output: { canvas, width, height, index: Map<address, {offset, len, kind}>, totalBytes, truncated }.
function packMatrixImage(blobs, maxDim = 16384) {
  const te = new TextEncoder();
  const chunks = [];
  const index = new Map();
  let offset = 0;
  for (const b of blobs) {
    const bytes = te.encode(b.encoded);
    index.set(b.address, { offset, len: bytes.length, kind: b.kind });
    chunks.push(bytes);
    offset += bytes.length;
  }
  const totalBytes = offset;
  const totalPixels = Math.ceil(totalBytes / 3);
  const width = Math.min(maxDim, Math.max(1, Math.ceil(Math.sqrt(totalPixels))));
  const height = Math.max(1, Math.ceil(totalPixels / width));
  const truncated = height > maxDim;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.min(height, maxDim);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const imgData = ctx.createImageData(canvas.width, canvas.height);
  const data = imgData.data;
  let bytePos = 0;
  for (const ch of chunks) {
    for (let j = 0; j < ch.length; j++) {
      const px = Math.floor(bytePos / 3);
      const chIdx = bytePos % 3;
      const baseIdx = px * 4;
      if (baseIdx + 3 >= data.length) break;
      data[baseIdx + chIdx] = ch[j];
      data[baseIdx + 3] = 255;
      bytePos++;
    }
  }
  // Ensure alpha=255 for any trailing partial pixel
  for (let p = 3; p < data.length; p += 4) data[p] = 255;
  ctx.putImageData(imgData, 0, 0);
  return { canvas, width: canvas.width, height: canvas.height, index, totalBytes, truncated };
}

// Read blob encoded string back from decoded RGBA Uint8ClampedArray by tree address.
// Input: rgba (Uint8ClampedArray), entry ({offset, len}), enc ("base16"|"base32"|"base62").
// Output: decoded raw string.
function readFromMatrixRGBA(rgba, entry, enc) {
  const bytes = new Uint8Array(entry.len);
  for (let j = 0; j < entry.len; j++) {
    const bytePos = entry.offset + j;
    const px = Math.floor(bytePos / 3);
    const chIdx = bytePos % 3;
    bytes[j] = rgba[px * 4 + chIdx];
  }
  const encodedStr = new TextDecoder().decode(bytes);
  return decodeStr(encodedStr, enc);
}

window.SynthCore = {
  mulberry32,
  ALPHABETS,
  encodeBytes,
  decodeBytes,
  encodeStr,
  decodeStr,
  makeBlob,
  packMatrixImage,
  readFromMatrixRGBA,
};
