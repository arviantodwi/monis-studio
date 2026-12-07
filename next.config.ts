import type { NextConfig } from 'next';
import { cutoutSearch } from './src/components/studio/cutout-source.mjs';

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  images: {
    localPatterns: [
      { pathname: '**', search: '' },
      { pathname: '/studio/**/*.png', search: cutoutSearch },
    ],
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
