import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Run with the directory containing the original Pencil image fills.
const source = process.argv[2];
if (!source) {
  throw new Error(
    'Usage: node scripts/build-deskview-assets.mjs <Pencil asset folder> [--backgrounds-only | --raw-furniture]',
  );
}
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve('next/package.json'))('sharp');
const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const output = path.join(publicDir, 'studio/deskview');
await mkdir(output, { recursive: true });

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

// The shipped PNGs have hand-cleaned edges and openings. Import raw furniture
// only when explicitly replacing those masters with new Pencil source art.
if (process.argv.includes('--raw-furniture') && !process.argv.includes('--backgrounds-only')) {
  await copyFile(path.join(source, 'image-19.png'), path.join(output, 'oak.png'));
  await copyFile(path.join(source, 'image-20.png'), path.join(output, 'chalk.png'));
  await sharp(path.join(source, '34_4_K_Gaming_Monitor_7_3f6b2ba627 (1).png'))
    .extract({ left: 62, top: 205, width: 796, height: 509 })
    .png()
    .toFile(path.join(output, 'curved-monitor.png'));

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
}

const photos = JSON.parse(
  await readFile(new URL('../src/components/studio/room-photos.json', import.meta.url), 'utf8'),
);

// Paired [Day, original Night] pixels in the 1376 × 768 fills. Across each
// column, match the sill or rear wall seam and a foreground landmark (ottoman,
// rug or lower step). Pin the outer frame so the correction leaves no gaps.
const nightColumns = [
  { x: [0, 0], seam: [674, 677], foreground: [722, 726] },
  { x: [107, 110], seam: [647, 652.5], foreground: [701, 705] },
  { x: [240, 243], seam: [623.4, 627.8], foreground: [666, 669] },
  { x: [351, 354.5], seam: [603.4, 607.4], foreground: [704, 707.5] },
  { x: [450, 454], seam: [585.8, 589.1], foreground: [671, 674] },
  { x: [502, 507.5], seam: [585.4, 587.7], foreground: [657, 659.5] },
  { x: [1097, 1106], seam: [675.9, 681], foreground: [707.6, 711.7] },
  { x: [1164, 1172], seam: [686, 691], foreground: [719.6, 723.4] },
  { x: [1375, 1375], seam: [726, 728.6], foreground: [757.3, 759.6] },
];

function mix(a, b, t) {
  return a + (b - a) * t;
}

// Bilinear sampling from the RGB source, including its last row and column.
function sample(data, info, x, y, pixels, dest) {
  const left = Math.min(Math.floor(x), info.width - 2);
  const top = Math.min(Math.floor(y), info.height - 2);
  const dx = x - left;
  const dy = y - top;
  const first = (top * info.width + left) * 3;
  const second = first + info.width * 3;
  for (let c = 0; c < 3; c++) {
    const upper = mix(data[first + c], data[first + 3 + c], dx);
    const lower = mix(data[second + c], data[second + 3 + c], dx);
    pixels[dest + c] = Math.round(mix(upper, lower, dy));
  }
}

function alignNight(data, info) {
  const pixels = Buffer.alloc(data.length);
  let column = 1;
  for (let x = 0; x < info.width; x++) {
    if (x > nightColumns[column].x[0]) column++;
    const left = nightColumns[column - 1];
    const right = nightColumns[column];
    const t = (x - left.x[0]) / (right.x[0] - left.x[0]);
    const sourceX = mix(left.x[1], right.x[1], t);
    const rows = [
      [0, 0],
      [32, 31], // Top of the door frame
      [395, 395], // Light switch
      left.seam.map((v, i) => mix(v, right.seam[i], t)),
      left.foreground.map((v, i) => mix(v, right.foreground[i], t)),
      [info.height - 1, info.height - 1],
    ];
    let row = 1;
    for (let y = 0; y < info.height; y++) {
      if (y > rows[row][0]) row++;
      const [from, sourceFrom] = rows[row - 1];
      const [to, sourceTo] = rows[row];
      const sourceY = mix(sourceFrom, sourceTo, (y - from) / (to - from));
      sample(data, info, sourceX, sourceY, pixels, (y * info.width + x) * 3);
    }
  }
  return pixels;
}

// Inverse perspective map from a frontal wall rectangle to the four corners
// of the Day wall, in Pencil guide coordinates. Both photos now share this crop.
function deskViewWall(data, info) {
  const left = 501,
    right = 1075;
  const topLeft = 146,
    topRight = 94;
  const bottomLeft = 566,
    bottomRight = 652;
  const scale = info.width / photos.guide.width;
  const offsetY = (info.height - photos.guide.height * scale) / 2;
  const { width, height } = photos.wallNative;
  const pixels = Buffer.alloc(width * height * 3);
  const ratio = (bottomLeft - topLeft) / (bottomRight - topRight);
  for (let x = 0; x < width; x++) {
    const u = (x + 0.5) / width;
    const weight = (u * ratio) / (1 - u + u * ratio);
    const sx = (left + weight * (right - left)) * scale;
    const top = topLeft + weight * (topRight - topLeft);
    const bottom = bottomLeft + weight * (bottomRight - bottomLeft);
    for (let y = 0; y < height; y++) {
      const sy = (top + ((y + 0.5) / height) * (bottom - top)) * scale + offsetY;
      sample(data, info, sx, sy, pixels, (y * width + x) * 3);
    }
  }
  return sharp(pixels, { raw: { width, height, channels: 3 } }).webp({ quality: 93 });
}

// Pencil image fills T9rUmM (Day) and VgC5a (Night).
for (const [theme, file] of [
  ['day', 'image1.jpeg'],
  ['night', 'image2.jpeg'],
]) {
  const original = path.join(source, file);
  const { data, info } = await sharp(original)
    .toColourspace('srgb')
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.width !== 1376 || info.height !== 768) {
    throw new Error(`The original alignment points require 1376 × 768 Pencil fills: ${file}.`);
  }
  const roomPath = path.join(publicDir, photos[theme].room);
  const pixels = theme === 'night' ? alignNight(data, info) : data;
  await sharp(pixels, { raw: info })
    .resize(photos.native.width, photos.native.height)
    .webp({ quality: 95, smartSubsample: true })
    .toFile(roomPath);
  await deskViewWall(pixels, info).toFile(path.join(publicDir, photos[theme].wall));
}
