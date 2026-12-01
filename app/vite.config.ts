import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const dataDir = fileURLToPath(new URL('../data', import.meta.url));

export default defineConfig({
  plugins: [react()],
  // data/ contient course/*.json et media/* : servis en dev, copiés au build.
  publicDir: dataDir,
  server: {
    port: 5173,
    // host: true -> accessible depuis la tablette sur le réseau local.
    host: true,
  },
  build: {
    target: 'es2022',
  },
});
