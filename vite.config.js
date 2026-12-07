import { defineConfig } from 'vite';

export default defineConfig({
  base: '/elarien/',
  // Assets are imported from /assets in code, so only used files end up in the build.
  publicDir: false,
  build: {
    chunkSizeWarningLimit: 1000, // Three.js alone is ~500 kB
    // Keep images as separate files: the game can look up any character sprite by name,
    // and inlining all of them into the code would make the page much slower to load.
    assetsInlineLimit: 0,
  },
});
