import { openItemWindow } from './itemWindow.js';
import { fill } from './text.js';
import { itemIconUrl } from '../core/itemAssets.js';
import { MAX_STACK } from '../systems/inventory.js';
import items from '../../data/items.json';
import weapons from '../../data/weapons.json';
import texts from '../../data/texts.json';

const t = texts.shop;

// A shop from data/shops.json: buy items and weapons for silver. Resolves when closed.
export function openShopWindow({ shop, inventory }) {
  const goods = shop.goods.map((id) => (items[id] ? { kind: 'item', id, data: items[id] } : { kind: 'weapon', id, data: weapons[id] }));

  function getRows() {
    return goods.map((good) => {
      const owned = good.kind === 'item' ? inventory.count(good.id) : null;
      const hasWeapon = good.kind === 'weapon' && inventory.hasWeapon(good.id);
      const info = good.kind === 'weapon' ? `${good.data.damage}` : fill(t.owned, { n: owned });
      return {
        ...good,
        icon: itemIconUrl(good.data.icon),
        name: good.data.name,
        info: hasWeapon ? t.alreadyOwned : `${fill(t.price, { n: good.data.price })}`,
        description: `${good.data.description} ${hasWeapon ? '' : `(${info})`}`.trim(),
        dim: hasWeapon || inventory.silver < good.data.price,
      };
    });
  }

  function onConfirm(row) {
    if (row.kind === 'weapon' && inventory.hasWeapon(row.id)) return t.alreadyOwned;
    if (row.kind === 'item' && inventory.count(row.id) >= MAX_STACK) return t.full;
    if (!inventory.spendSilver(row.data.price)) return t.tooPoor;
    if (row.kind === 'item') {
      inventory.add(row.id);
    } else {
      inventory.addWeapon(row.id);
      if (row.data.damage > inventory.weapon.damage) inventory.equip(row.id); // new blade in hand
    }
    return fill(t.bought, { name: row.data.name });
  }

  return new Promise((resolve) => {
    openItemWindow({
      title: shop.name,
      getRows,
      getSilver: () => inventory.silver,
      onConfirm,
      hint: t.hint,
      onClose: resolve,
    });
  });
}
