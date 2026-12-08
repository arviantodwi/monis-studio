import { defineConfig } from 'vite-plus';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  lint: {
    plugins: ['nextjs'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  fmt: {
    singleQuote: true,
    sortTailwindcss: {
      stylesheet: './src/app/globals.css',
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
