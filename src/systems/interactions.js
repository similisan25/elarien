import { hasFlag, setFlag } from './flags.js';
import { hooks, conditionMet } from './dialogRunner.js';

const EXAMINE_RANGE = 1.6;

// What the hero can use with E right now: the closest villager or closed chest in reach,
// or something important for the story that the hero has not looked at yet.
// others: more things that block the way (e.g. song stones).
// examine: [{ things, flag, cutscene, when }]: the first time the hero presses E near one of
// these things, the cutscene plays (e.g. a thought about the first song stone) and the flag
// is set; after that they are no longer offered. when: { flag, notFlag } they need first.
export function createInteractions({ npcs, chests, others = [], examine = [] }) {
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  function examinable(player) {
    for (const entry of examine) {
      if (hasFlag(entry.flag) || !conditionMet(entry.when)) continue;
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

  // Open spots with a size (radius) block the way, so the hero never stands where the
  // lantern will be.
  const openSpots = () => examine.filter((e) => !hasFlag(e.flag) && conditionMet(e.when)).flatMap((e) => e.things.filter((t) => t.radius));
  return { nearest, blockers: () => [...npcs.list, ...chests.list, ...others, ...openSpots()] }; // npcs.list: only those present
}
