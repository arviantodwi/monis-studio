import { getImageProps } from 'next/image';
import { studioImages, type StudioImage } from '@/config/studio/studio-images';
import { desktopQuery } from '@/config/viewport';

export type PreparedStudioImages = ReadonlyMap<string, HTMLImageElement | null>;

export type StudioProgress = {
  ready: number;
  total: number;
  reloadOnRetry?: boolean;
} & (
  | { status: 'loading' | 'error' }
  | { status: 'ready'; viewport: string; images: PreparedStudioImages }
);

async function decodeImage(source: StudioImage) {
  const { props } = getImageProps({ ...source, alt: '', fill: true, loading: 'eager' });
  const image = new Image();
  if (props.sizes) image.sizes = props.sizes;
  if (props.srcSet) image.srcset = props.srcSet;
  image.src = props.src;
  await image.decode();
  // Keep the decoded candidate without letting a cached, off-screen image
  // start new Studio downloads on a different route or a narrow screen.
  if (image.srcset) {
    image.src = image.currentSrc;
    image.srcset = '';
    // Canvas consumers need the pinned request itself to be drawable.
    await image.decode();
  }
  return image;
}

async function loadStudioFonts() {
  const family = getComputedStyle(document.body).fontFamily;
  await Promise.all(
    [400, 500, 600, 700].map((weight) => document.fonts.load(`${weight} 16px ${family}`)),
  );
  return null;
}

type Resource = { key: string; load: () => Promise<HTMLImageElement | null> };
const fontKey = 'studio-fonts';
const resources: Resource[] = [
  { key: fontKey, load: loadStudioFonts },
  ...Array.from(studioImages, ([key, source]) => ({ key, load: () => decodeImage(source) })),
];

function newCache(viewport: string) {
  return {
    viewport,
    decoded: new Map<string, HTMLImageElement | null>(),
    pending: new Map<string, Promise<void>>(),
  };
}

let cache = newCache('');
// Retain the last complete set while preparing at most one replacement size.
let lastReady: Extract<StudioProgress, { status: 'ready' }> | undefined;

function viewportKey() {
  return `${window.innerWidth}x${window.innerHeight}@${window.devicePixelRatio}`;
}

function request(resource: Resource, batch: typeof cache) {
  if (batch.decoded.has(resource.key)) return;
  const pending = batch.pending.get(resource.key);
  if (pending) return pending;
  const task = resource
    .load()
    .then((result) => {
      // Across a resize the browser can select the same candidate. Preserve
      // its identity so a valid Night canvas does not need repainting.
      const previous = lastReady?.images.get(resource.key);
      batch.decoded.set(resource.key, previous && previous.src === result?.src ? previous : result);
    })
    .finally(() => {
      batch.pending.delete(resource.key);
    });
  batch.pending.set(resource.key, task);
  return task;
}

export async function prepareStudio(
  signal: AbortSignal,
  report: (progress: StudioProgress) => void,
) {
  while (!signal.aborted && window.matchMedia(desktopQuery).matches) {
    if (cache.viewport !== viewportKey()) {
      cache = newCache(viewportKey());
      if (lastReady) cache.decoded.set(fontKey, null);
    }
    const batch = cache;
    const missing = resources.filter((resource) => !batch.decoded.has(resource.key));
    const update = (status: StudioProgress['status']) => {
      const counts = { ready: batch.decoded.size, total: resources.length };
      if (status === 'ready') {
        lastReady = { ...counts, status, viewport: batch.viewport, images: batch.decoded };
        report(lastReady);
        return;
      }
      report({
        ...counts,
        status,
        // A CSS FontFace that failed stays in its error state for this document.
        reloadOnRetry: status === 'error' && !batch.decoded.has(fontKey),
      });
    };
    if (!missing.length) {
      update('ready');
      return;
    }

    update('loading');
    let next = 0;
    async function worker() {
      while (!signal.aborted && next < missing.length && batch.viewport === viewportKey()) {
        const resource = missing[next++];
        try {
          await request(resource, batch);
        } catch {
          // Leave failed resources out of the cache so Retry requests only those.
        }
        if (!signal.aborted) update('loading');
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, missing.length) }, worker));
    if (!signal.aborted && batch.viewport === viewportKey()) {
      update(batch.decoded.size === resources.length ? 'ready' : 'error');
      return;
    }
  }
}

export function watchStudioImages(report: (progress: StudioProgress) => void) {
  let displayedViewport: string | undefined;
  let observedViewport = viewportKey();
  let batch = new AbortController();
  let timer: number | undefined;
  const listeners = new AbortController();

  function load() {
    void prepareStudio(batch.signal, (progress) => {
      // Keep the complete, drawable scene on screen until its replacement is complete too.
      if (progress.status === 'ready') displayedViewport = progress.viewport;
      else if (displayedViewport) return;
      report(progress);
    });
  }

  function schedule() {
    batch.abort();
    window.clearTimeout(timer);
    if (!window.matchMedia(desktopQuery).matches || displayedViewport === viewportKey()) return;
    if (displayedViewport && !window.navigator.onLine) return;
    batch = new AbortController();
    timer = window.setTimeout(load, 150);
  }

  function resized() {
    const next = viewportKey();
    if (observedViewport === next) return;
    observedViewport = next;
    schedule();
  }

  function watchDensity() {
    const density = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    density.addEventListener(
      'change',
      () => {
        watchDensity();
        resized();
      },
      { once: true, signal: listeners.signal },
    );
  }

  window.addEventListener('resize', resized, { signal: listeners.signal });
  window.addEventListener('online', schedule, { signal: listeners.signal });
  watchDensity();
  if (lastReady && window.matchMedia(desktopQuery).matches) {
    displayedViewport = lastReady.viewport;
    report(lastReady);
    schedule();
  } else {
    load();
  }
  return () => {
    listeners.abort();
    batch.abort();
    window.clearTimeout(timer);
  };
}
