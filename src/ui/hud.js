import { el } from './dom.js';
import { itemIconUrl, spellIconUrl } from '../core/itemAssets.js';
import heartUrl from '../../assets/ninja-adventure/Ui/Receptacle/IconHeart.png';
import mouseRightUrl from '../../assets/ninja-adventure/Ui/Input/Mouse/MouseButtonRight.png';
import key1 from '../../assets/ninja-adventure/Ui/Input/Keyboard/Key1.png';
import key2 from '../../assets/ninja-adventure/Ui/Input/Keyboard/Key2.png';
import key3 from '../../assets/ninja-adventure/Ui/Input/Keyboard/Key3.png';
import key4 from '../../assets/ninja-adventure/Ui/Input/Keyboard/Key4.png';
import items from '../../data/items.json';
import spells from '../../data/spells.json';
import texts from '../../data/texts.json';
import { createSoundButton } from './soundButton.js';

const KEY_ICONS = [key1, key2, key3, key4];

function bar(kind, iconUrl) {
  const fill = el('div', { className: 'hud-bar-fill' });
  const label = el('span', { className: 'hud-bar-label' });
  const row = el(
    'div',
    { className: `hud-bar-row hud-${kind}` },
    el('img', { className: 'hud-bar-icon', src: iconUrl, alt: '' }),
    el('div', { className: 'hud-bar' }, fill),
    label,
  );
  return { row, set: (value, max) => ((fill.style.width = `${(100 * value) / max}%`), (label.textContent = `${value}/${max}`)) };
}

function slot(keyUrl) {
  const icon = el('img', { className: 'hud-slot-icon', alt: '' });
  const count = el('span', { className: 'hud-slot-count' });
  const node = el('div', { className: 'hud-slot' }, icon, count, el('img', { className: 'hud-slot-key', src: keyUrl, alt: '' }));
  return {
    node,
    // entry: { kind, id } or null
    set(entry, inventory) {
      const data = entry && (entry.kind === 'item' ? items[entry.id] : spells[entry.id]);
      icon.hidden = !data;
      if (data) icon.src = entry.kind === 'item' ? itemIconUrl(data.icon) : spellIconUrl(data.icon);
      const n = entry?.kind === 'item' ? inventory.count(entry.id) : null;
      count.textContent = n === null ? '' : String(n);
      node.classList.toggle('empty', n === 0);
    },
  };
}

// The on-screen display (design.md, section 8): life, mana and level top left, silver top
// right with the sound on/off button below, quick keys 1-4 and the right-click spell at the bottom, a control hint bottom left.
export function createHud({ characterName, player, inventory, spellbook, hotkeys, progression }) {
  const s = player.combat.state;
  const level = el('span', { className: 'hud-level' });
  const life = bar('life', heartUrl);
  const mana = bar('mana', itemIconUrl(items.mana_tropfen.icon));
  const xpFill = el('div', { className: 'hud-xp-fill' });
  const status = el(
    'div',
    { className: 'hud-status panel' },
    el('div', { className: 'hud-name' }, el('span', { textContent: characterName }), level),
    life.row,
    mana.row,
    el('div', { className: 'hud-xp' }, xpFill),
  );
  const silverText = el('span');
  const silver = el('div', { className: 'hud-silver panel' }, el('span', { className: 'coin-icon' }), silverText);
  const slots = KEY_ICONS.map(slot);
  const castSlot = slot(mouseRightUrl);
  castSlot.node.classList.add('hud-cast');
  const hotbar = el('div', { className: 'hud-hotbar' }, ...slots.map((x) => x.node), castSlot.node);
  const hint = el('div', { className: 'hud-hint', textContent: texts.controlsHint });
  const root = el('div', { className: 'hud' }, status, silver, createSoundButton(), hotbar, hint);
  document.body.appendChild(root);

  let last = '';
  return {
    // Redraws only when something shown has changed.
    update({ hideBottom = false } = {}) {
      const key = JSON.stringify([s.life, s.maxLife, s.mana, s.maxMana, s.level, s.xp, inventory.silver,
        hotkeys.slots, hotkeys.slots.map((e) => e?.kind === 'item' && inventory.count(e.id)), spellbook.selectedId, hideBottom]);
      if (key === last) return;
      last = key;
      level.textContent = `${texts.levelLabel} ${s.level}`;
      life.set(s.life, s.maxLife);
      mana.set(s.mana, s.maxMana);
      xpFill.style.width = `${100 * progression.progress()}%`;
      silverText.textContent = String(inventory.silver);
      slots.forEach((x, i) => x.set(hotkeys.slots[i], inventory));
      castSlot.set(spellbook.selectedId ? { kind: 'spell', id: spellbook.selectedId } : null, inventory);
      hotbar.hidden = hideBottom;
      hint.hidden = hideBottom;
    },
    remove: () => root.remove(),
  };
}
