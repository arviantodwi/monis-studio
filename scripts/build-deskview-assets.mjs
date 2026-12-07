import { copyFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Run with the directory containing the original Pencil image fills.
const source = process.argv[2];
if (!source) throw new Error('Usage: node scripts/build-deskview-assets.mjs <Pencil asset folder>');
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve('next/package.json'))('sharp');
const studio = fileURLToPath(new URL('../public/studio/', import.meta.url));
const output = path.join(studio, 'deskview');
await mkdir(output, { recursive: true });

await copyFile(path.join(source, 'image-19.png'), path.join(output, 'oak.png'));
await copyFile(path.join(source, 'image-20.png'), path.join(output, 'chalk.png'));
await sharp(path.join(source, '34_4_K_Gaming_Monitor_7_3f6b2ba627 (1).png'))
  .extract({ left: 62, top: 205, width: 796, height: 509 })
  .png()
  .toFile(path.join(output, 'curved-monitor.png'));

// Crop 55% of the back shell's native height, then mask off the arm tips
// alongside it. The front-view hit box is just this visible piece.
async function backrest(file, name, width, backHeight, outline) {
  const height = Math.ceil((backHeight * 55) / 100);
  const mask = Buffer.from(
    `<svg width="${width}" height="${height}"><polygon fill="white" points="${outline}"/></svg>`,
  );
  const back = await sharp(path.join(source, file))
    .extract({ left: 0, top: 0, width, height })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
  await sharp(back).trim({ threshold: 0 }).png().toFile(path.join(output, name));
}

await backrest(
  'image-21.png',
  'mesh-chair.png',
  725,
  780,
  '0,0 498,0 498,440 104,440 100,389 0,389',
);
await backrest(
  'image-22.png',
  'upholstered-chair.png',
  843,
  755,
  '0,0 573,0 573,381 555,381 559,395 562,405 566,420 55,420 46,364 0,364',
);

// Inverse perspective map from a frontal wall rectangle to the four corners
// of the photographed wall. Its vertical edges are parallel in each photo.
// Sample only plaster, above the sloping seam; no floor pixels are stretched.
async function wall(file, name, left, right, topLeft, topRight, bottomLeft, bottomRight) {
  const { data, info } = await sharp(path.join(studio, file))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const width = 750,
    height = 485;
  const pixels = Buffer.alloc(width * height * 3);
  const ratio = (bottomLeft - topLeft) / (bottomRight - topRight);
  for (let x = 0; x < width; x++) {
    const u = (x + 0.5) / width;
    const weight = (u * ratio) / (1 - u + u * ratio);
    const sx = left + weight * (right - left);
    const top = topLeft + weight * (topRight - topLeft);
    const bottom = bottomLeft + weight * (bottomRight - bottomLeft);
    const ix = Math.floor(sx),
      dx = sx - ix;
    for (let y = 0; y < height; y++) {
      const sy = top + ((y + 0.5) / height) * (bottom - top);
      const iy = Math.floor(sy),
        dy = sy - iy;
      for (let c = 0; c < 3; c++) {
        const a = (iy * info.width + ix) * 3 + c;
        const b = a + info.width * 3;
        const upper = data[a] + dx * (data[a + 3] - data[a]);
        const lower = data[b] + dx * (data[b + 3] - data[b]);
        pixels[(y * width + x) * 3 + c] = Math.round(upper + dy * (lower - upper));
      }
    }
  }
  await sharp(pixels, { raw: { width, height, channels: 3 } })
    .webp({ quality: 93 })
    .toFile(path.join(output, name));
}

await wall('image-1.png', 'wall-day.webp', 501, 1075, 146, 94, 566, 652);
await wall('image-2.png', 'wall-night.webp', 504, 1085, 148, 96, 569, 655);
