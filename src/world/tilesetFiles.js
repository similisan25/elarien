// The tilesets the Tiled maps refer to (maps/tilesets/*.json), by file name.
const files = import.meta.glob('../../maps/tilesets/*.json', { eager: true, import: 'default' });

const byName = {};
for (const [path, json] of Object.entries(files)) byName[path.split('/').pop().replace('.json', '')] = json;

export default byName;
