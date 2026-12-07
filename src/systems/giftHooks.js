import { hooks } from './dialogRunner.js';
import { openShopWindow } from '../ui/shopWindow.js';
import { fill } from '../ui/text.js';
import weapons from '../../data/weapons.json';
import shops from '../../data/shops.json';
import spells from '../../data/spells.json';
import texts from '../../data/texts.json';

// Lets dialogs and cutscenes hand out items, weapons and spells and open the shop window.
// getInventory / getSpellbook: the current ones (a new game makes new ones).
export function connectGiftHooks({ rewards, toast, getInventory, getSpellbook }) {
  hooks.give = (id, count) => rewards.give(weapons[id] ? { weapon: id } : { item: id, count });
  hooks.take = (id) => getInventory().remove(id);
  hooks.openShop = (id) => openShopWindow({ shop: shops[id], inventory: getInventory() });
  hooks.giveSpell = (id) => {
    if (getSpellbook().learn(id)) toast.show(fill(texts.magic.learned, { name: spells[id].name }));
  };
}
