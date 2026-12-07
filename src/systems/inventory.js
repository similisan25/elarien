import items from '../../data/items.json';
import weapons from '../../data/weapons.json';

export const MAX_STACK = 9; // at most 9 of each item (design.md, section 7)

// What the hero carries: items with counts, silver coins, weapons and the weapon in hand.
// saved: what toJSON() returned earlier (from a saved game), or nothing for a new bag.
export function createInventory(saved = null) {
  const counts = { ...(saved?.counts ?? {}) }; // item id -> count
  const ownedWeapons = [...(saved?.weapons ?? ['odrans_klinge'])];
  let equipped = saved?.equipped ?? ownedWeapons[0];
  let silver = saved?.silver ?? 0;
  const listeners = [];
  const changed = () => listeners.forEach((fn) => fn());

  // Adds up to `amount` of an item; returns how many fitted into the bag.
  function add(id, amount = 1) {
    if (!items[id]) throw new Error(`Unknown item: ${id}`);
    const fitted = Math.max(0, Math.min(amount, MAX_STACK - count(id)));
    if (fitted > 0) {
      counts[id] = count(id) + fitted;
      changed();
    }
    return fitted;
  }

  function remove(id, amount = 1) {
    if (count(id) < amount) return false;
    counts[id] -= amount;
    if (counts[id] === 0) delete counts[id];
    changed();
    return true;
  }

  function count(id) {
    return counts[id] ?? 0;
  }

  function addSilver(amount) {
    silver += amount;
    changed();
  }

  function spendSilver(amount) {
    if (silver < amount) return false;
    silver -= amount;
    changed();
    return true;
  }

  function addWeapon(id) {
    if (!weapons[id]) throw new Error(`Unknown weapon: ${id}`);
    if (!ownedWeapons.includes(id)) ownedWeapons.push(id);
    changed();
  }

  function equip(id) {
    if (!ownedWeapons.includes(id)) return false;
    equipped = id;
    changed();
    return true;
  }

  return {
    add,
    remove,
    count,
    has: (id) => count(id) > 0,
    // Item ids in the order of data/items.json (stable list in the windows).
    itemIds: () => Object.keys(items).filter((id) => count(id) > 0),
    get silver() {
      return silver;
    },
    addSilver,
    spendSilver,
    weaponIds: () => [...ownedWeapons],
    hasWeapon: (id) => ownedWeapons.includes(id),
    addWeapon,
    equip,
    get weaponId() {
      return equipped;
    },
    get weapon() {
      return weapons[equipped];
    },
    onChange: (fn) => listeners.push(fn),
    toJSON: () => ({ counts: { ...counts }, weapons: [...ownedWeapons], equipped, silver }),
  };
}
