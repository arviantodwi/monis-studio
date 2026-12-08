import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const src = fileURLToPath(new URL('..', import.meta.url));

// Lower numbers may be imported by higher ones, never the other way around.
const layers = {
  config: 0,
  lib: 1,
  state: 2,
  hooks: 3,
  components: 4,
  app: 5,
} as const;

type Layer = keyof typeof layers;

function filesUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [path];
  });
}

function sourceFiles(directory: string): string[] {
  return filesUnder(directory).filter((path) => /\.(?:[cm]?[jt]sx?)$/.test(path));
}

function isTest(path: string) {
  return /\.test\.[jt]sx?$/.test(path);
}

function layerOf(path: string): Layer | null {
  const [top] = relative(src, path).split(sep);
  return top in layers ? (top as Layer) : null;
}

function importsOf(path: string) {
  const source = readFileSync(path, 'utf8');
  return [...source.matchAll(/(?:from\s+|import\s*\(|vi\.mock\()\s*['"]([^'"]+)['"]/g)].map(
    (match) => match[1],
  );
}

function targetPath(file: string, specifier: string) {
  if (specifier.startsWith('@/')) return join(src, specifier.slice(2));
  if (specifier.startsWith('.')) return resolve(dirname(file), specifier);
  return null;
}

const offenders = filesUnder(join(src, 'components'))
  .filter((path) => !path.endsWith('.tsx') && !isTest(path))
  .map((path) => relative(src, path))
  .sort();

const reverseImports: string[] = [];
for (const file of sourceFiles(src).filter((path) => !isTest(path))) {
  const from = layerOf(file);
  if (!from) continue;
  for (const specifier of importsOf(file)) {
    const target = targetPath(file, specifier);
    const to = target && layerOf(target);
    if (to && layers[to] > layers[from]) {
      reverseImports.push(`${relative(src, file)} -> ${specifier} (${to} above ${from})`);
    }
  }
}

const runtimeImports: string[] = [];
const runtimeFree: Partial<Record<Layer, RegExp>> = {
  config: /^(?:react|react-dom|jotai|next)(?:\/|$)/,
  lib: /^(?:react|react-dom|jotai)(?:\/|$)/,
};
for (const file of sourceFiles(src).filter((path) => !isTest(path))) {
  const layer = layerOf(file);
  const forbidden = layer && runtimeFree[layer];
  if (!forbidden) continue;
  for (const specifier of importsOf(file)) {
    if (forbidden.test(specifier)) {
      runtimeImports.push(`${relative(src, file)} -> ${specifier} (${layer})`);
    }
  }
}

describe('source architecture', () => {
  it('keeps components to JSX and component tests', () => {
    expect(
      offenders,
      `Move non-component files out of src/components:\n${offenders.join('\n')}`,
    ).toEqual([]);
  });

  it('imports only downward: config <- lib <- state <- hooks <- components <- app', () => {
    expect(
      reverseImports,
      `Higher layers must not be imported by lower ones:\n${reverseImports.join('\n')}`,
    ).toEqual([]);
  });

  it('keeps config and lib free of React and Jotai', () => {
    expect(
      runtimeImports,
      `Config and lib must stay runtime-free:\n${runtimeImports.join('\n')}`,
    ).toEqual([]);
  });
});
