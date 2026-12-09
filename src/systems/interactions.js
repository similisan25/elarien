import { hasFlag, setFlag } from './flags.js';
import { hooks } from './dialogRunner.js';

const EXAMINE_RANGE = 1.6;

// What the hero can use with E right now: the closest villager or closed chest in reach,
// or something important for the story that the hero has not looked at yet.
// others: more things that block the way (e.g. song stones).
// examine: [{ things, flag, cutscene }]: the first time the hero presses E near one of
// these things, the cutscene plays (e.g. a thought about the first song stone) and the flag
// is set; after that they are no longer offered.
export function createInteractions({ npcs, chests, others = [], examine = [] }) {
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  function examinable(player) {
    for (const entry of examine) {
      if (hasFlag(entry.flag)) continue;
      const thing = entry.things.find((t) => distance(t.position, player.position) < EXAMINE_RANGE);
      if (!thing) continue;
      const use = () => {
        setFlag(entry.flag);
        hooks.cutscene?.(entry.cutscene);
      };
      return { position: thing.position, use };
    }
    return null;
  }

  // Returns { position, use() } or null.
  function nearest(player) {
    const npc = npcs.nearest(player);
    const chest = chests.nearest(player);
    const pickChest = chest && (!npc || distance(chest.position, player.position) < distance(npc.position, player.position));
    if (pickChest) return { position: chest.position, use: () => chests.open(chest, player) };
    if (npc) return { position: npc.position, use: () => npcs.talk(npc, player) };
    return examinable(player);
  }

  return { nearest, blockers: () => [...npcs.list, ...chests.list, ...others] }; // npcs.list: only those present
}
