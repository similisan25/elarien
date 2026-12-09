import items from '../../data/items.json';
import weapons from '../../data/weapons.json';
import texts from '../../data/texts.json';
import { fill } from '../ui/text.js';
import { MAX_STACK } from './inventory.js';
import { hasFlag, setFlag } from './flags.js';
import { hooks } from './dialogRunner.js';

const t = texts.pickup;

// Hands things to the hero (from the ground, chests or dialogs) and says so on screen.
// A gift is { silver: n } or { item: id, count: n } or { weapon: id }.
// getInventory() returns the bag of the current game.
export function createRewards({ getInventory, toast }) {
  // Is there room for at least one of it?
  function canTake(gift) {
    const inventory = getInventory();
    if (gift.item) return inventory.count(gift.item) < MAX_STACK;
    return true;
  }

  // Is there room for all of it?
  function fits(gift) {
    if (!gift.item) return true;
    return getInventory().count(gift.item) + (gift.count ?? 1) <= MAX_STACK;
  }

  // Returns true if everything fitted into the bag.
  function give(gift) {
    const inventory = getInventory();
    if (gift.silver !== undefined) {
      inventory.addSilver(gift.silver);
      toast.show(fill(t.silver, { n: gift.silver }), 'silver');
      return true;
    }
    if (gift.weapon) {
      inventory.addWeapon(gift.weapon);
      if (weapons[gift.weapon].damage > inventory.weapon.damage) inventory.equip(gift.weapon);
      toast.show(fill(t.weapon, { name: weapons[gift.weapon].name }));
      return true;
    }
    const count = gift.count ?? 1;
    const name = items[gift.item].name;
    const fitted = inventory.add(gift.item, count);
    if (fitted > 0) toast.show(fill(fitted > 1 ? t.itemCount : t.item, { count: fitted, name }));
    // Important things get a short thought the first time (items.json: firstCutscene).
    const first = items[gift.item].firstCutscene;
    if (fitted > 0 && first && !hasFlag(first)) {
      setFlag(first);
      hooks.cutscene?.(first);
    }
    if (fitted < count) toast.show(fill(t.full, { name }), 'warn');
    return fitted === count;
  }

  return { give, canTake, fits };
}
