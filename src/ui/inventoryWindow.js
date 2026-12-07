import { openItemWindow } from './itemWindow.js';
import { fill } from './text.js';
import { itemIconUrl, spellIconUrl } from '../core/itemAssets.js';
import { useItem } from '../systems/itemUse.js';
import items from '../../data/items.json';
import weapons from '../../data/weapons.json';
import spells from '../../data/spells.json';
import texts from '../../data/texts.json';

const t = texts.inventory;

// The bag (key I): items with counts, weapons and spells. E uses an item, takes a weapon
// in hand or chooses the spell for right click. (The ring menu replaces this in step 9.)
export function openInventoryWindow({ inventory, spellbook, player, numbers, onClose }) {
  function getRows() {
    const rows = [{ heading: t.items }];
    const ids = inventory.itemIds();
    if (ids.length === 0) rows.push({ note: t.empty });
    for (const id of ids) {
      const item = items[id];
      rows.push({
        kind: 'item',
        id,
        icon: itemIconUrl(item.icon),
        name: item.name,
        info: `x${inventory.count(id)}`,
        description: item.description,
        dim: !item.use,
      });
    }
    rows.push({ heading: t.weapons });
    for (const id of inventory.weaponIds()) {
      const weapon = weapons[id];
      const inHand = id === inventory.weaponId;
      rows.push({
        kind: 'weapon',
        id,
        icon: itemIconUrl(weapon.icon),
        name: weapon.name,
        info: inHand ? t.equipped : `${weapon.damage}`,
        description: `${weapon.description} (${weapon.damage})`,
      });
    }
    const known = spellbook.ids();
    if (known.length) rows.push({ heading: t.spells });
    for (const id of known) {
      const spell = spells[id];
      rows.push({
        kind: 'spell',
        id,
        icon: spellIconUrl(spell.icon),
        name: spell.name,
        info: id === spellbook.selectedId ? t.selected : fill(texts.magic.manaCost, { n: spell.mana }),
        description: `${spell.description} (${fill(texts.magic.manaCost, { n: spell.mana })})`,
      });
    }
    return rows;
  }

  function onConfirm(row) {
    if (row.kind === 'item') return useItem(row.id, { inventory, player, numbers }).message;
    if (row.kind === 'weapon' && row.id !== inventory.weaponId) {
      inventory.equip(row.id);
      return fill(t.nowEquipped, { name: weapons[row.id].name });
    }
    if (row.kind === 'spell' && row.id !== spellbook.selectedId) {
      spellbook.select(row.id);
      return fill(t.nowSelected, { name: spells[row.id].name });
    }
    return null;
  }

  return openItemWindow({
    title: t.heading,
    getRows,
    getSilver: () => inventory.silver,
    onConfirm,
    hint: t.hint,
    closeKeys: ['KeyI'],
    onClose,
  });
}
