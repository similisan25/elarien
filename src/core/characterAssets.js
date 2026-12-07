// Image URLs of all character sprites in the asset pack, looked up by folder name
// (e.g. "Woman"), so data/characters.json can name a sprite without code changes.
const sheets = import.meta.glob('../../assets/ninja-adventure/Actor/Character/*/SpriteSheet.png', {
  eager: true,
  query: '?url',
  import: 'default',
});
const facesets = import.meta.glob('../../assets/ninja-adventure/Actor/Character/*/Faceset.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

function find(table, name, file) {
  const url = table[`../../assets/ninja-adventure/Actor/Character/${name}/${file}`];
  if (!url) throw new Error(`Character sprite not found: ${name}/${file}`);
  return url;
}

export const characterSheetUrl = (name) => find(sheets, name, 'SpriteSheet.png');
export const characterFacesetUrl = (name) => find(facesets, name, 'Faceset.png');
