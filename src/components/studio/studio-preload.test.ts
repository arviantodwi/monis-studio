import { getImageProps } from 'next/image';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { backdropImage } from './studio-images';
import type { StudioProgress } from './studio-preload';

function browser(width: number) {
  const viewport = {
    innerWidth: width,
    devicePixelRatio: 1,
    location: new URL('http://localhost/studio'),
    matchMedia: () => ({ matches: viewport.innerWidth >= 1024 }),
  };
  const decode = vi
    .fn<(src: string, srcset: string, sizes: string) => Promise<void>>()
    .mockResolvedValue(undefined);
  const fonts = vi.fn<(font: string) => Promise<FontFace[]>>().mockResolvedValue([]);
  vi.stubGlobal('window', viewport);
  vi.stubGlobal('document', { body: {}, fonts: { load: fonts } });
  vi.stubGlobal('getComputedStyle', () => ({ fontFamily: 'Schibsted Grotesk' }));
  vi.stubGlobal(
    'Image',
    class {
      src = '';
      sizes = '';
      srcset = '';
      get currentSrc() {
        return this.src;
      }
      decode() {
        return decode(this.src, this.srcset, this.sizes);
      }
    },
  );
  return { viewport, decode, fonts };
}

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

it('waits for a delayed Desk View wall to decode, retries only the failure, and reuses a ready scene', async () => {
  const { decode, fonts } = browser(1440);
  const { prepareStudio } = await import('./studio-preload');
  const wall = getImageProps({
    ...backdropImage('night', true),
    fill: true,
    alt: '',
    loading: 'eager',
  }).props;
  const delayed = Promise.withResolvers<void>();
  decode.mockImplementation((src) => (src === wall.src ? delayed.promise : Promise.resolve()));
  const report = vi.fn<(progress: StudioProgress) => void>();
  const { signal } = new AbortController();
  const loading = prepareStudio(signal, report);
  await vi.waitFor(() => {
    const state = report.mock.lastCall?.[0];
    expect(state?.status).toBe('loading');
    expect(state?.ready).toBe(state!.total - 1);
  });
  expect(decode).toHaveBeenCalledWith(wall.src, wall.srcSet, '100vw');
  delayed.reject(new Error('Image unavailable'));
  await loading;
  expect(report.mock.lastCall?.[0]).toMatchObject({ status: 'error', reloadOnRetry: false });

  decode.mockClear().mockResolvedValue(undefined);
  fonts.mockClear();
  await prepareStudio(signal, report);
  expect(decode).toHaveBeenCalledTimes(1);
  expect(decode).toHaveBeenCalledWith(wall.src, wall.srcSet, '100vw');
  expect(fonts).not.toHaveBeenCalled();
  expect(report.mock.lastCall?.[0].status).toBe('ready');

  decode.mockClear();
  report.mockClear();
  await prepareStudio(signal, report);
  expect(decode).not.toHaveBeenCalled();
  expect(report).toHaveBeenCalledTimes(1);
  expect(report.mock.lastCall?.[0].status).toBe('ready');
});

it('holds the workspace for its fonts and offers a fresh document for a failed font face', async () => {
  const { fonts } = browser(1280);
  const { prepareStudio } = await import('./studio-preload');
  const delayed = Promise.withResolvers<FontFace[]>();
  fonts.mockReturnValue(delayed.promise);
  const report = vi.fn<(progress: StudioProgress) => void>();
  const loading = prepareStudio(new AbortController().signal, report);
  await vi.waitFor(() => {
    const state = report.mock.lastCall?.[0];
    expect(state?.status).toBe('loading');
    expect(state?.ready).toBe(state!.total - 1);
  });
  delayed.reject(new Error('Font unavailable'));
  await loading;
  expect(report.mock.lastCall?.[0]).toMatchObject({ status: 'error', reloadOnRetry: true });
});

it('skips narrow screens and stops scheduling work when navigation abandons the workspace', async () => {
  const { viewport, decode, fonts } = browser(1023);
  const { prepareStudio } = await import('./studio-preload');
  const controller = new AbortController();
  const report = vi.fn<(progress: StudioProgress) => void>();
  await prepareStudio(controller.signal, report);
  expect(decode).not.toHaveBeenCalled();
  expect(fonts).not.toHaveBeenCalled();

  viewport.innerWidth = 1024;
  const delayed = Promise.withResolvers<void>();
  decode.mockReturnValue(delayed.promise);
  const loading = prepareStudio(controller.signal, report);
  const started = decode.mock.calls.length;
  expect(started).toBeGreaterThan(0);
  controller.abort();
  report.mockClear();
  delayed.resolve();
  await loading;
  expect(decode).toHaveBeenCalledTimes(started);
  expect(report).not.toHaveBeenCalled();
});
