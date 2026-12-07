import items from '../../data/items.json';
import texts from '../../data/texts.json';
import { fill } from '../ui/text.js';
import { playSound } from '../core/audio.js';

const t = texts.inventory;

// Uses one item from the bag on the hero. Returns { ok, message }.
// Only items with a "use" entry in data/items.json can be used by hand.
export function useItem(id, { inventory, player, numbers }) {
  const effect = items[id]?.use;
  if (!effect || !inventory.has(id)) return { ok: false, message: t.notUsable };
  const s = player.combat.state;

  if (effect.heal) {
    if (s.life >= s.maxLife) return { ok: false, message: t.lifeFull };
    const amount = effect.heal === 'full' ? s.maxLife : effect.heal;
    const healed = Math.min(amount, s.maxLife - s.life);
    s.life += healed;
    inventory.remove(id);
    numbers.show(player.position, healed, 'heal');
    playSound('useItem');
    return { ok: true, message: fill(t.healed, { n: healed }) };
  }
  if (effect.mana) {
    if (s.mana >= s.maxMana) return { ok: false, message: t.manaFull };
    const restored = Math.min(effect.mana, s.maxMana - s.mana);
    s.mana += restored;
    inventory.remove(id);
    numbers.show(player.position, restored, 'mana');
    playSound('useItem');
    return { ok: true, message: fill(t.manaRestored, { n: restored }) };
  }
  return { ok: false, message: t.notUsable };
}
