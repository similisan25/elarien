import { useItem } from './itemUse.js';
import texts from '../../data/texts.json';
import items from '../../data/items.json';
import spells from '../../data/spells.json';

export const SLOT_COUNT = 4;

// Quick keys 1-4 (design.md, section 8): each holds an item or a spell, set in the ring menu.
// saved: what toJSON() returned earlier, or nothing for a new game.
export function createHotkeys(saved = null) {
  const slots = saved?.slots ? saved.slots.slice(0, SLOT_COUNT) : new Array(SLOT_COUNT).fill(null); // { kind, id }

  function assign(index, entry) {
    // One thing sits on one key only: take it off any other key first.
    slots.forEach((slot, i) => {
      if (slot && slot.kind === entry.kind && slot.id === entry.id) slots[i] = null;
    });
    slots[index] = { kind: entry.kind, id: entry.id };
  }

  // Something new that can be used (a potion, a spell) goes onto the first free key by
  // itself, once. After that the player decides in the ring menu.
  const seen = new Set(saved?.seen ?? []);
  function autoFill(inventory, spellbook) {
    const usable = [
      ...inventory.itemIds().filter((id) => items[id].use).map((id) => ({ kind: 'item', id })),
      ...spellbook.ids().filter((id) => spells[id].kind !== 'dragon').map((id) => ({ kind: 'spell', id })),
    ];
    for (const entry of usable) {
      const key = `${entry.kind}:${entry.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const onKey = slots.some((s) => s && s.kind === entry.kind && s.id === entry.id);
      const free = slots.indexOf(null);
      if (!onKey && free >= 0) slots[free] = entry;
    }
  }

  // Uses the thing on a key. Returns a message to show, or null.
  function use(index, { inventory, spellbook, player, numbers, magic }) {
    const slot = slots[index];
    if (!slot) return null;
    if (slot.kind === 'spell') {
      magic.cast(player, spellbook, slot.id);
      return null;
    }
    if (!inventory.has(slot.id)) return texts.hud.noneLeft;
    const result = useItem(slot.id, { inventory, player, numbers });
    return result.ok ? null : result.message;
  }

  return { slots, assign, use, autoFill, toJSON: () => ({ slots: [...slots], seen: [...seen] }) };
}
