import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

// Music and sound files are many megabytes. This plugin makes a small module
// "virtual:audio-files" that imports only the files listed in data/audio.json,
// so unused tracks never end up in the build.
function audioFiles() {
  const id = 'virtual:audio-files';
  const list = new URL('./data/audio.json', import.meta.url);
  return {
    name: 'elarien-audio-files',
    resolveId: (source) => (source === id ? `\0${id}` : null),
    load(source) {
      if (source !== `\0${id}`) return null;
      this.addWatchFile(list.pathname);
      const audio = JSON.parse(readFileSync(list, 'utf8'));
      const files = new Set([
        ...Object.values(audio.music),
        ...Object.values(audio.sounds).map((s) => s.file),
      ]);
      const lines = [...files].map((file, i) => `import f${i} from ${JSON.stringify(`/assets/ninja-adventure/${file}?url`)};`);
      const table = [...files].map((file, i) => `  ${JSON.stringify(file)}: f${i},`);
      return `${lines.join('\n')}\nexport default {\n${table.join('\n')}\n};\n`;
    },
  };
}

export default defineConfig({
  base: '/elarien/',
  // Assets are imported from /assets in code, so only used files end up in the build.
  publicDir: false,
  plugins: [audioFiles()],
  build: {
    chunkSizeWarningLimit: 1000, // Three.js alone is ~500 kB
    // Keep images as separate files: the game can look up any character sprite by name,
    // and inlining all of them into the code would make the page much slower to load.
    assetsInlineLimit: 0,
  },
});
