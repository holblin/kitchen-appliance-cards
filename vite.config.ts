import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: fileURLToPath(new URL('./src/cards.ts', import.meta.url)),
      formats: ['es'],
      fileName: () => 'kitchen-appliance-cards.js',
    },
    target: 'es2022',
  },
});
