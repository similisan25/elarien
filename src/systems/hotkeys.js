import { useItem } from './itemUse.js';
import texts from '../../data/texts.json';

export const SLOT_COUNT = 4;

// Quick keys 1-4 (design.md, section 8): each holds an item or a spell, set in the ring menu.
export function createHotkeys() {
  const slots = new Array(SLOT_COUNT).fill(null); // { kind: 'item' | 'spell', id }

  function assign(index, entry) {
    // One thing sits on one key only: take it off any other key first.
    slots.forEach((slot, i) => {
      if (slot && slot.kind === entry.kind && slot.id === entry.id) slots[i] = null;
    });
    slots[index] = { kind: entry.kind, id: entry.id };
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

  return { slots, assign, use };
}
