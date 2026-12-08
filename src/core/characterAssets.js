// Image URLs of all character and monster sprites in the asset pack, looked up by
// folder name (e.g. "Woman"), so JSON data can name a sprite without code changes.
const sheets = import.meta.glob('../../assets/ninja-adventure/Actor/{Character/*/SpriteSheet,Monster/*/*,Animal/*/*}.png', {
  eager: true,
  query: '?url',
  import: 'default',
});
const facesets = import.meta.glob('../../assets/ninja-adventure/Actor/{Character,Animal,Monster}/*/Faceset.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

function find(table, folder, name, file) {
  const url = table[`../../assets/ninja-adventure/Actor/${folder}/${name}/${file}`];
  if (!url) throw new Error(`Sprite not found: ${folder}/${name}/${file}`);
  return url;
}

// folder: 'Character' (default), 'Monster' or 'Animal'; file: some sheets are named differently.
export const characterSheetUrl = (name, folder = 'Character', file = 'SpriteSheet.png') => find(sheets, folder, name, file);
export const characterFacesetUrl = (name, folder = 'Character') => find(facesets, folder, name, 'Faceset.png');
