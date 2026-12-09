// Turns a map made with the Tiled editor (JSON export) into the game's map format.
// Layers (design.md, section 10):
//   ground   – tile layer, each tile has the property "ground" (g = grass, p = path, w = water,
//              f = stone floor in a house, m = wooden house wall)
//   height   – tile layer, each tile has the property "level" (0-9, 0.5 world units each)
//   objects  – object layer: chests, song stones, windmills, decorations (trees, houses, rocks)
//   entities – object layer: start, spawn points, enemies, villagers, exits, triggers
// Objects are told apart by their class (Tiled: "Class", older versions "Type").
// Every object may have the conditions "flag" / "notFlag": it only exists while they hold.
import editorTilesets from './tilesetFiles.js';

const TILE = 16; // pixels per tile in Tiled
const GID_MASK = 0x1fffffff; // Tiled stores flip flags in the top bits of a tile number

const propsOf = (thing) => Object.fromEntries((thing.properties ?? []).map((p) => [p.name, p.value]));
const fileName = (path) => path.split('/').pop().replace(/\.\w+$/, '');

// Every tile number (gid) of the map -> its properties.
function tileProperties(json) {
  const table = new Map();
  for (const ref of json.tilesets ?? []) {
    const set = ref.source ? editorTilesets[fileName(ref.source)] : ref;
    if (!set) throw new Error(`Tiled map: tileset ${ref.source} not found in maps/tilesets`);
    for (const tile of set.tiles ?? []) table.set(ref.firstgid + tile.id, propsOf(tile));
  }
  return table;
}

function tileLayer(json, name) {
  const layer = json.layers.find((l) => l.type === 'tilelayer' && l.name === name);
  if (!layer) throw new Error(`Tiled map: layer "${name}" is missing`);
  if (!Array.isArray(layer.data)) throw new Error(`Tiled map: layer "${name}" must be saved as CSV`);
  return layer.data;
}

// Reads one tile layer into rows of single characters, e.g. ["gggpp", ...].
function layerRows(json, name, read, fallback) {
  const data = tileLayer(json, name);
  const props = tileProperties(json);
  const rows = [];
  for (let z = 0; z < json.height; z++) {
    let row = '';
    for (let x = 0; x < json.width; x++) {
      const value = read(props.get(data[z * json.width + x] & GID_MASK));
      row += value ?? fallback;
    }
    rows.push(row);
  }
  return rows;
}

const cellOf = (o) => [Math.floor(o.x / TILE), Math.floor(o.y / TILE)];
const rectOf = (o) => ({ x: o.x / TILE, z: o.y / TILE, w: o.width / TILE, h: o.height / TILE });

// "19,13 24,13 24,14" -> [[19,13],[24,13],[24,14]]
const parsePath = (text) => (text ? text.trim().split(/\s+/).map((pair) => pair.split(',').map(Number)) : undefined);

export function readTiledMap(json, id) {
  if (json.infinite) throw new Error(`Tiled map ${id}: infinite maps are not supported`);
  const map = {
    id,
    name: propsOf(json).name ?? id,
    music: propsOf(json).music ?? null, // a track from data/audio.json
    // Night while the flag "night" is set and "nightEnd" is not (e.g. the prolog's night).
    night: propsOf(json).night ?? null,
    nightEnd: propsOf(json).nightEnd ?? null,
    nightMusic: propsOf(json).nightMusic ?? null, // played instead of "music" at night
    dark: propsOf(json).dark === true, // always night light (caves)
    indoor: propsOf(json).indoor === true, // inside a house: dark around the room, warm light
    mood: propsOf(json).mood ?? null, // light colour, e.g. "moor" (violet sunset)
    // In the fog of forgetting (grey) while the flag "fog" is set (or always, without it)
    // and "fogEnd" is not (e.g. until the song stone is freed).
    fog: propsOf(json).fog ?? null,
    fogEnd: propsOf(json).fogEnd ?? null,
    // A fuller piece once a flag is set (e.g. after a song stone was freed).
    musicAfter: propsOf(json).musicAfter ?? null,
    musicAfterFlag: propsOf(json).musicAfterFlag ?? null,
    width: json.width,
    height: json.height,
    heights: layerRows(json, 'height', (p) => p?.level, '1'),
    ground: layerRows(json, 'ground', (p) => p?.ground, 'g'),
    start: null,
    spawns: {},
    enemies: [],
    npcs: [],
    chests: [],
    songStones: [],
    exits: [],
    triggers: [],
    decorations: [],
    windmills: [],
    spots: [],
  };

  const objects = json.layers.filter((l) => l.type === 'objectgroup').flatMap((l) => l.objects);
  for (const o of objects) {
    const kind = (o.type || o.class || '').toLowerCase();
    const props = propsOf(o);
    const [x, z] = cellOf(o);
    const when = { flag: props.flag, notFlag: props.notFlag };
    if (kind === 'start') map.start = [x, z];
    else if (kind === 'spawn') map.spawns[o.name] = [x, z];
    else if (kind === 'enemy') {
      // respawn: false = stays defeated; group: when all of a group are defeated, the flag "besiegt_<group>" is set.
      map.enemies.push({ type: o.name, x, z, ...when, respawn: props.respawn !== false, group: props.group });
    } else if (kind === 'npc') map.npcs.push({ id: o.name, x, z, ...when, path: parsePath(props.path) });
    else if (kind === 'chest') map.chests.push({ id: o.name, x, z, ...when });
    else if (kind === 'songstone') map.songStones.push({ id: o.name, x, z, ...when });
    else if (kind === 'deco') map.decorations.push({ type: o.name, x, z, ...when });
    // A place to use with E (e.g. where a lantern belongs): sets "setFlag", then plays "cutscene".
    else if (kind === 'spot') map.spots.push({ id: o.name, x, z, ...when, setFlag: props.setFlag, cutscene: props.cutscene });
    else if (kind === 'windmill') {
      // Turns once a gust of wind hits it: sets the flag "setFlag" and shows "text".
      map.windmills.push({ id: o.name, x, z, setFlag: props.setFlag, text: props.text });
    }
    else if (kind === 'exit') {
      // A rectangle: walking into it leads to the spawn point "spawn" of the map "to".
      // With flag / notFlag the way is closed until they hold; blockedText says why.
      map.exits.push({ ...rectOf(o), to: props.to, spawn: props.spawn, ...when, blockedText: props.blockedText });
    } else if (kind === 'trigger') {
      // A rectangle: stepping in sets flags and/or starts a cutscene (see systems/triggers.js).
      const { setFlag, cutscene, flag, notFlag } = props;
      map.triggers.push({ name: o.name, ...rectOf(o), setFlag, cutscene, flag, notFlag });
    }
  }
  map.start ??= Object.values(map.spawns)[0] ?? [Math.floor(map.width / 2), Math.floor(map.height / 2)];
  return map;
}
