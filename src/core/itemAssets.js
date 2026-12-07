// Item pictures from the asset pack, looked up by their path below Items/
// (e.g. "Potion/LifePot.png"), so data files can name them.
const files = import.meta.glob(
  [
    '../../assets/ninja-adventure/Items/{Potion,Treasure,Object,Resource,Other}/*.png',
    '../../assets/ninja-adventure/Items/WeaponCharacter/*/Sprite.png',
  ],
  { eager: true, import: 'default', query: '?url' },
);

const byPath = {};
for (const [file, url] of Object.entries(files)) {
  byPath[file.split('/Items/')[1]] = url;
}

export function itemIconUrl(path) {
  const url = byPath[path];
  if (!url) console.warn(`[items] missing icon ${path}`);
  return url ?? '';
}
