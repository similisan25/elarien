import { openItemWindow } from './itemWindow.js';
import { fill } from './text.js';
import { itemIconUrl } from '../core/itemAssets.js';
import { useItem } from '../systems/itemUse.js';
import items from '../../data/items.json';
import weapons from '../../data/weapons.json';
import texts from '../../data/texts.json';

const t = texts.inventory;

// The bag (key I): items with counts, and weapons. E uses an item or takes a weapon in hand.
export function openInventoryWindow({ inventory, player, numbers, onClose }) {
  function getRows() {
    const rows = [{ heading: t.items }];
    const ids = inventory.itemIds();
    if (ids.length === 0) rows.push({ name: t.empty, icon: '', dim: true, description: '' });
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
    return rows;
  }

  function onConfirm(row) {
    if (row.kind === 'item') return useItem(row.id, { inventory, player, numbers }).message;
    if (row.kind === 'weapon' && row.id !== inventory.weaponId) {
      inventory.equip(row.id);
      return fill(t.nowEquipped, { name: weapons[row.id].name });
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
