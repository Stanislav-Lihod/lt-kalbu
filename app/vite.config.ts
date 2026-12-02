import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const dataDir = fileURLToPath(new URL('../data', import.meta.url));

export default defineConfig({
  plugins: [react()],

  publicDir: dataDir,
  server: {
    port: 5173,

    host: true,
  },
  build: {
    target: 'es2022',
  },
});
