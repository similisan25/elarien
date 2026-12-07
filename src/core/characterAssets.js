// Image URLs of all character and monster sprites in the asset pack, looked up by
// folder name (e.g. "Woman"), so JSON data can name a sprite without code changes.
const sheets = import.meta.glob('../../assets/ninja-adventure/Actor/{Character,Monster}/*/SpriteSheet.png', {
  eager: true,
  query: '?url',
  import: 'default',
});
const facesets = import.meta.glob('../../assets/ninja-adventure/Actor/Character/*/Faceset.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

function find(table, folder, name, file) {
  const url = table[`../../assets/ninja-adventure/Actor/${folder}/${name}/${file}`];
  if (!url) throw new Error(`Sprite not found: ${folder}/${name}/${file}`);
  return url;
}

// folder: 'Character' (default) or 'Monster'
export const characterSheetUrl = (name, folder = 'Character') => find(sheets, folder, name, 'SpriteSheet.png');
export const characterFacesetUrl = (name) => find(facesets, 'Character', name, 'Faceset.png');
