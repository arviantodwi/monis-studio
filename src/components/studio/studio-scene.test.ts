import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vite-plus/test';
import { StudioBackdrop } from './studio-scene';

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
