import { readTiledMap } from './tiledMap.js';

// All areas of the game: every Tiled map in maps/*.json. The file name is the map id.
const files = import.meta.glob('../../maps/*.json', { eager: true, import: 'default' });

const maps = {};
for (const [path, json] of Object.entries(files)) {
  const id = path.split('/').pop().replace('.json', '');
  maps[id] = json;
}

export const FIRST_MAP = 'test-terrain'; // where a new game begins

export const hasMap = (id) => id in maps;

// The map in the game's own format (see tiledMap.js).
export function getMap(id) {
  if (!maps[id]) throw new Error(`Unknown map: ${id}`);
  return readTiledMap(maps[id], id);
}
