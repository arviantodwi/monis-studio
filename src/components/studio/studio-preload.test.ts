import { getImageProps } from 'next/image';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { backdropImage, studioImageKey } from './studio-images';
import type { PreparedStudioImages, StudioProgress } from './studio-preload';

function browser(width: number) {
  const density = new EventTarget();
  const viewport = Object.assign(new EventTarget(), {
    innerWidth: width,
    devicePixelRatio: 1,
    location: new URL('http://localhost/studio'),
    navigator: { onLine: true },
    setTimeout,
    clearTimeout,
    matchMedia: (query: string) =>
      query.startsWith('(resolution:') ? density : { matches: viewport.innerWidth >= 1024 },
  });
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
        // Model two browser-selected candidates, both different from the src fallback.
        const candidates = this.srcset.split(', ');
        return candidates[viewport.devicePixelRatio - 1]?.split(' ')[0] || this.src;
      }
      decode() {
        return decode(this.src, this.srcset, this.sizes);
      }
    },
  );
  return { viewport, density, decode, fonts };
}

beforeEach(() => vi.resetModules());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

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

it('keeps the prepared artwork across a failed resolution upgrade and publishes the retry together', async () => {
  vi.useFakeTimers();
  const { viewport, density, decode } = browser(1024);
  const { watchStudioImages } = await import('./studio-preload');
  const wall = backdropImage('day', true);
  const props = getImageProps({ ...wall, fill: true, alt: '' }).props;
  const candidates = props.srcSet!.split(', ').map((entry) => entry.split(' ')[0]);
  const shown: PreparedStudioImages[] = [];
  const report = vi.fn((progress: StudioProgress) => {
    if (progress.status === 'ready') shown.push(progress.images);
  });
  const stop = watchStudioImages(report);
  await vi.advanceTimersByTimeAsync(0);
  const key = studioImageKey(wall);
  expect(shown[0].get(key)?.src).toBe(candidates[0]);

  const delayed = Promise.withResolvers<void>();
  decode
    .mockClear()
    .mockImplementation((src) => (src === props.src ? delayed.promise : Promise.resolve()));
  report.mockClear();
  viewport.devicePixelRatio = 2;
  density.dispatchEvent(new Event('change'));
  await vi.advanceTimersByTimeAsync(200);
  expect(decode).toHaveBeenCalledWith(props.src, props.srcSet, wall.sizes);
  delayed.reject(new Error('Connection lost'));
  await vi.advanceTimersByTimeAsync(0);
  expect(report).not.toHaveBeenCalled();

  decode.mockClear().mockResolvedValue(undefined);
  viewport.dispatchEvent(new Event('online'));
  await vi.advanceTimersByTimeAsync(200);
  expect(decode).toHaveBeenCalledTimes(1);
  expect(report).toHaveBeenCalledTimes(1);
  expect(shown[1].get(key)?.src).toBe(candidates[1]);
  expect(shown[0].get(key)?.src).toBe(candidates[0]);

  decode.mockClear();
  viewport.innerWidth = 1600;
  viewport.dispatchEvent(new Event('resize'));
  stop();
  await vi.advanceTimersByTimeAsync(200);
  expect(decode).not.toHaveBeenCalled();

  // Returning from the cart offline can still use the complete set for the old width.
  viewport.navigator.onLine = false;
  report.mockClear();
  const leave = watchStudioImages(report);
  await vi.advanceTimersByTimeAsync(200);
  expect(report).toHaveBeenCalledTimes(1);
  expect(shown.at(-1)).toBe(shown[1]);
  expect(decode).not.toHaveBeenCalled();
  leave();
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
