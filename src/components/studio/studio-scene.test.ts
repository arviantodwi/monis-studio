import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vite-plus/test';
import { StudioBackdrop } from './studio-scene';
import photos from './room-photos.json';

it('keeps both photo layers out of pointer hit testing and native image drags in either view', () => {
  for (const deskView of [false, true]) {
    for (const theme of ['day', 'night'] as const) {
      const html = renderToStaticMarkup(
        createElement(StudioBackdrop, { deskView, theme, wide: true }),
      );
      const backdrop = html.match(/<div\b[^>]*>/)?.[0];
      expect(backdrop).toContain('pointer-events-none');
      const photos = html.match(/<img\b[^>]*>/g) ?? [];
      expect(photos).toHaveLength(2);
      for (const photo of photos) expect(photo).toContain('draggable="false"');
    }
  }
});

it('keeps the photographed doorway, wall, floor and ottoman on the Day landmarks', async () => {
  const load = createRequire(import.meta.url);
  const sharp = createRequire(load.resolve('next/package.json'))('sharp');
  // Independent scanlines on the updated WebPs. Find the strongest edge on
  // each line, regardless of the change in lighting.
  const landmarks = [
    { name: 'door jamb', x: 900, y: 1104, axis: 'x', radius: 14 },
    { name: 'rear wall seam', x: 1850, y: 1300, axis: 'y', radius: 12 },
    { name: 'right wall', x: 2196, y: 810, axis: 'x', radius: 20 },
    { name: 'floor below the step', x: 2450, y: 1462, axis: 'y', radius: 13 },
    { name: 'ottoman crest', x: 474, y: 1332, axis: 'y', radius: 12 },
    { name: 'switch plate', x: 2294, y: 798, axis: 'x', radius: 14 },
  ];
  for (const theme of ['day', 'night'] as const) {
    const wall = new URL(`../../../public${photos[theme].wall}`, import.meta.url);
    expect(await sharp(fileURLToPath(wall)).metadata()).toMatchObject(photos.wallNative);
    const file = new URL(`../../../public${photos[theme].room}`, import.meta.url);
    const { data, info }: { data: Buffer; info: { width: number; height: number } } = await sharp(
      fileURLToPath(file),
    )
      .greyscale()
      .blur(2)
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual([photos.native.width, photos.native.height]);
    for (const { name, x, y, axis, radius } of landmarks) {
      const along = axis === 'x' ? 1 : info.width;
      const across = axis === 'x' ? info.width : 1;
      let strongest = -1;
      let offset = 0;
      for (let i = -radius; i <= radius; i++) {
        const center = y * info.width + x + i * along;
        let gradient = 0;
        for (let j = -8; j <= 8; j++) {
          const p = center + j * across;
          gradient += data[p + 2 * along] - data[p - 2 * along];
        }
        if (Math.abs(gradient) > strongest) {
          strongest = Math.abs(gradient);
          offset = i;
        }
      }
      expect(Math.abs(offset), `${theme}: ${name}`).toBeLessThanOrEqual(2);
    }
  }
});
