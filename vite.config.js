import { defineConfig } from 'vite';

export default defineConfig({
  base: '/elarien/',
  // Assets are imported from /assets in code, so only used files end up in the build.
  publicDir: false,
  build: { chunkSizeWarningLimit: 1000 }, // Three.js alone is ~500 kB
});
