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
  // Independent scanlines between the generator's control points. Find the
  // strongest edge on each line, regardless of the change in lighting.
  const landmarks = [
    { name: 'door jamb', x: 450, y: 552, axis: 'x', radius: 7 },
    { name: 'rear wall seam', x: 925, y: 650, axis: 'y', radius: 6 },
    { name: 'right wall', x: 1098, y: 405, axis: 'x', radius: 12 },
    { name: 'floor below the step', x: 1225, y: 731, axis: 'y', radius: 7 },
    { name: 'ottoman crest', x: 237, y: 666, axis: 'y', radius: 7 },
  ];
  for (const theme of ['day', 'night'] as const) {
    const file = new URL(`../../../public${photos[theme].room}`, import.meta.url);
    const { data, info }: { data: Buffer; info: { width: number; height: number } } = await sharp(
      fileURLToPath(file),
    )
      .greyscale()
      .blur(1)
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
        for (let j = -4; j <= 4; j++) {
          const p = center + j * across;
          gradient += data[p + along] - data[p - along];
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
