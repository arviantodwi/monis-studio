import { defineConfig } from 'vite-plus';

export default defineConfig({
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
});
