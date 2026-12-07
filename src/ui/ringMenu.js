import * as THREE from 'three';
import { el } from './dom.js';
import { fill } from './text.js';
import { clearPressedKeys } from '../core/input.js';
import { itemIconUrl, spellIconUrl } from '../core/itemAssets.js';
import { useItem } from '../systems/itemUse.js';
import items from '../../data/items.json';
import spells from '../../data/spells.json';
import weapons from '../../data/weapons.json';
import texts from '../../data/texts.json';
import { playSound } from '../core/audio.js';

const t = texts.ring;
const RINGS = ['items', 'spells', 'weapons'];
const RADIUS = 110; // pixels from the hero to the icons
const HOTKEY_CODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4'];
const memory = { ring: 0, turn: [0, 0, 0] }; // reopen where the player left off

// Entries of one ring: { kind, id, name, icon, description, info }.
function entriesOf(ring, { inventory, spellbook }) {
  if (ring === 'items') {
    return inventory.itemIds().map((id) => ({ ...items[id], kind: 'item', id, icon: itemIconUrl(items[id].icon),
      info: fill(t.count, { n: inventory.count(id) }) }));
  }
  if (ring === 'spells') {
    return spellbook.ids().map((id) => ({ ...spells[id], kind: 'spell', id, icon: spellIconUrl(spells[id].icon),
      info: `${fill(texts.magic.manaCost, { n: spells[id].mana })}${id === spellbook.selectedId ? `, ${texts.inventory.selected}` : ''}` }));
  }
  return inventory.weaponIds().map((id) => ({ ...weapons[id], kind: 'weapon', id, icon: itemIconUrl(weapons[id].icon),
    info: id === inventory.weaponId ? texts.inventory.equipped : `${weapons[id].damage}` }));
}

// Ring menu (key R, design.md, section 8): the game pauses and the things you carry circle
// around the hero, one ring each for items, spells and weapons.
export function openRingMenu({ inventory, spellbook, hotkeys, player, numbers, camera, onClose }) {
  const title = el('div', { className: 'ring-title' });
  const circle = el('div', { className: 'ring-circle' });
  const name = el('div', { className: 'ring-name' });
  const description = el('div', { className: 'ring-description' });
  const message = el('div', { className: 'ring-message' });
  const closeButton = el('button', { className: 'menu-button item-window-close ring-close', textContent: 'X' });
  const info = el('div', { className: 'ring-info panel' }, name, description, message, el('div', { className: 'ring-hint', textContent: t.hint }));
  const layer = el('div', { className: 'ring-layer' }, title, circle, info, closeButton);
  document.body.appendChild(layer);

  // Centre the ring on the hero.
  const p = new THREE.Vector3(player.position.x, player.position.y + 0.6, player.position.z).project(camera);
  const cx = (p.x * 0.5 + 0.5) * window.innerWidth;
  const cy = (-p.y * 0.5 + 0.5) * window.innerHeight;
  circle.style.left = `${cx}px`;
  circle.style.top = `${cy}px`;
  title.style.left = `${cx}px`;
  title.style.top = `${cy + RADIUS + 40}px`; // ring name below the ring

  let entries = [];
  let nodes = [];
  const ringName = () => RINGS[memory.ring];
  const selectedIndex = () => (entries.length ? ((memory.turn[memory.ring] % entries.length) + entries.length) % entries.length : -1);

  function build() {
    entries = entriesOf(ringName(), { inventory, spellbook });
    title.textContent = t.rings[ringName()];
    nodes = entries.map((entry, i) => {
      const node = el('div', { className: 'ring-icon' }, el('img', { src: entry.icon, alt: '' }));
      node.addEventListener('click', () => {
        if (i === selectedIndex()) confirm();
        else rotateTo(i);
      });
      return node;
    });
    circle.replaceChildren(...nodes);
    if (!entries.length) circle.append(el('div', { className: 'ring-empty', textContent: t.empty }));
    place();
  }

  // Icon i sits at its angle minus the turn; the chosen one is at the top.
  function place() {
    const n = entries.length;
    const turn = memory.turn[memory.ring];
    nodes.forEach((node, i) => {
      const angle = ((i - turn) * 360) / n - 90;
      node.style.transform = `rotate(${angle}deg) translate(${RADIUS}px) rotate(${-angle}deg)`;
      node.classList.toggle('selected', i === selectedIndex());
    });
    const entry = entries[selectedIndex()];
    name.textContent = entry ? `${entry.name}  (${entry.info})` : '';
    description.textContent = entry?.description ?? '';
  }

  function rotate(delta) {
    if (!entries.length) return;
    memory.turn[memory.ring] += delta;
    playSound('menuMove');
    message.textContent = '';
    place();
  }

  function rotateTo(i) {
    const n = entries.length;
    let delta = i - selectedIndex();
    if (delta > n / 2) delta -= n;
    if (delta < -n / 2) delta += n;
    rotate(delta);
  }

  function switchRing(delta) {
    memory.ring = (memory.ring + delta + RINGS.length) % RINGS.length;
    playSound('menuMove');
    message.textContent = '';
    build();
  }

  function confirm() {
    const entry = entries[selectedIndex()];
    if (!entry) return;
    if (entry.kind !== 'item') playSound('menuOk'); // items make their own sound when used
    if (entry.kind === 'item') message.textContent = useItem(entry.id, { inventory, player, numbers }).message;
    if (entry.kind === 'spell') {
      spellbook.select(entry.id);
      message.textContent = fill(texts.inventory.nowSelected, { name: entry.name });
    }
    if (entry.kind === 'weapon') {
      inventory.equip(entry.id);
      message.textContent = fill(texts.inventory.nowEquipped, { name: entry.name });
    }
    const keep = memory.turn[memory.ring];
    build(); // counts may have changed (or an item is used up)
    memory.turn[memory.ring] = keep;
    place();
  }

  function assign(slotIndex) {
    const entry = entries[selectedIndex()];
    if (!entry) return;
    if (entry.kind === 'weapon') {
      message.textContent = t.notAssignable;
      return;
    }
    hotkeys.assign(slotIndex, entry);
    message.textContent = fill(t.assigned, { name: entry.name, n: slotIndex + 1 });
  }

  function close() {
    playSound('menuBack');
    window.removeEventListener('keydown', onKey);
    layer.removeEventListener('wheel', onWheel);
    layer.remove();
    clearPressedKeys();
    onClose?.();
  }

  function onKey(e) {
    if (['KeyA', 'ArrowLeft'].includes(e.code)) rotate(-1);
    else if (['KeyD', 'ArrowRight'].includes(e.code)) rotate(1);
    else if (e.repeat) return;
    else if (['KeyW', 'ArrowUp'].includes(e.code)) switchRing(-1);
    else if (['KeyS', 'ArrowDown'].includes(e.code)) switchRing(1);
    else if (['KeyE', 'Enter', 'NumpadEnter', 'Space'].includes(e.code)) confirm();
    else if (HOTKEY_CODES.includes(e.code)) assign(HOTKEY_CODES.indexOf(e.code));
    else if (['KeyR', 'Escape'].includes(e.code)) close();
    else return;
    e.preventDefault();
  }

  let wheelRest = 0;
  function onWheel(e) {
    e.preventDefault();
    wheelRest += e.deltaY;
    if (Math.abs(wheelRest) < 40) return;
    rotate(Math.sign(wheelRest));
    wheelRest = 0;
  }

  closeButton.addEventListener('click', close);
  layer.addEventListener('wheel', onWheel, { passive: false });
  build();
  // Wait one tick so the R that opened the menu does not close it at once.
  setTimeout(() => window.addEventListener('keydown', onKey), 0);
  return { close };
}
