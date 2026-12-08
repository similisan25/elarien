import { createChest } from '../entities/chest.js';
import { hasFlag, setFlag } from './flags.js';
import chestContents from '../../data/chests.json';
import items from '../../data/items.json';
import texts from '../../data/texts.json';
import { fill } from '../ui/text.js';
import { playSound } from '../core/audio.js';

const OPEN_RANGE = 1.2;

// Treasure chests of a map. Contents come from data/chests.json; an opened chest
// stays open (remembered as the flag "chest_<id>").
export function createChestManager({ scene, map, grid, rewards, toast }) {
  const flagOf = (id) => `chest_${id}`;
  const chests = (map.chests ?? []).map((spawn) => {
    const chest = createChest({ id: spawn.id, cell: [spawn.x, spawn.z], grid, opened: hasFlag(flagOf(spawn.id)) });
    scene.add(chest.object);
    return chest;
  });

  // The closed chest right in front of the hero, or null.
  function nearest(player) {
    let best = null;
    for (const chest of chests) {
      if (chest.opened) continue;
      const d = Math.hypot(chest.position.x - player.position.x, chest.position.z - player.position.z);
      if (d <= OPEN_RANGE && (!best || d < best.d)) best = { chest, d };
    }
    return best?.chest ?? null;
  }

  function open(chest, player) {
    player.lookAt(chest.position);
    const contents = chestContents[chest.id]?.contents ?? [];
    // Nothing gets lost: if something would not fit into the bag, the chest stays shut.
    const tooMuch = contents.find((gift) => !rewards.fits(gift));
    if (tooMuch) {
      toast.show(fill(texts.pickup.chestFull, { name: items[tooMuch.item].name }), 'warn');
      return;
    }
    chest.setOpened(true);
    playSound('chest');
    setFlag(flagOf(chest.id));
    if (contents.length === 0) toast.show(texts.pickup.chestEmpty);
    contents.forEach((gift) => rewards.give(gift));
  }

  // After loading or a new game: show each chest as the flags say.
  function refresh() {
    chests.forEach((chest) => chest.setOpened(hasFlag(flagOf(chest.id))));
  }

  return { list: chests, nearest, open, refresh };
}
