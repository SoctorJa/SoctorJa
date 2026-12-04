import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const outDir = path.join(process.cwd(), "public", "icons");
fs.mkdirSync(outDir, { recursive: true });

function chunk(tag, data) {
  const body = Buffer.concat([Buffer.from(tag), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body) >>> 0);
  return Buffer.concat([len, body, crc]);
}

function writePng(file, size, draw) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = draw(x + 0.5, y + 0.5, size);
      const i = row + 1 + x * 4;
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
      raw[i + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  fs.writeFileSync(file, png);
}

function cover(d) {
  return Math.max(0, Math.min(1, 0.5 - d));
}

function paint(x, y, size, maskable) {
  const cx = size / 2;
  const cy = size / 2;
  const bg = [14, 20, 28, 255];
  let radius = size * 0.22;
  let scale = 1;
  if (maskable) {
    radius = 0;
    scale = 0.72;
  }
  const dx = Math.abs(x - cx) - (size / 2 - radius);
  const dy = Math.abs(y - cy) - (size / 2 - radius);
  const outside = Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - radius;
  if (!maskable && outside > 1.2) return [0, 0, 0, 0];
  const px = cx + (x - cx) / scale;
  const py = cy + (y - cy) / scale;
  const eye = size * 0.16;
  const left = cover(Math.hypot((px - cx + eye * 0.85) / (eye * 0.38), (py - cy) / (eye * 1.15)) - 1) ;
  const right = cover(Math.hypot((px - cx - eye * 0.85) / (eye * 0.38), (py - cy) / (eye * 1.15)) - 1);
  const face = cover(Math.hypot(px - cx, py - cy) - size * 0.28);
  const dot = cover(Math.hypot(px - (cx + size * 0.2), py - (cy + size * 0.18)) - size * 0.045);
  let r = bg[0];
  let g = bg[1];
  let b = bg[2];
  let a = maskable ? 255 : Math.round(255 * cover(outside));
  const faceA = face;
  r = r * (1 - faceA) + 244 * faceA;
  g = g * (1 - faceA) + 247 * faceA;
  b = b * (1 - faceA) + 251 * faceA;
  const eyes = Math.max(left, right);
  r = r * (1 - eyes) + 20 * eyes;
  g = g * (1 - eyes) + 24 * eyes;
  b = b * (1 - eyes) + 31 * eyes;
  const live = dot * (1 - eyes);
  r = r * (1 - live) + 34 * live;
  g = g * (1 - live) + 197 * live;
  b = b * (1 - live) + 94 * live;
  return [Math.round(r), Math.round(g), Math.round(b), a];
}

writePng(path.join(outDir, "icon-192.png"), 192, (x, y, s) => paint(x, y, s, false));
writePng(path.join(outDir, "icon-512.png"), 512, (x, y, s) => paint(x, y, s, false));
writePng(path.join(outDir, "icon-maskable-512.png"), 512, (x, y, s) => paint(x, y, s, true));
writePng(path.join(outDir, "apple-touch-icon.png"), 180, (x, y, s) => paint(x, y, s, true));
writePng(path.join(process.cwd(), "app", "icon.png"), 32, (x, y, s) => paint(x, y, s, true));
console.log("icons written");
