import { el } from './dom.js';
import { clearPressedKeys } from '../core/input.js';
import { playSound } from '../core/audio.js';

const CONFIRM_KEYS = ['KeyE', 'Enter', 'NumpadEnter', 'Space'];

// A wooden window with a list of things (inventory, shop). The game pauses while it is open.
// getRows() -> [{ heading } | { note } | { icon, name, info, description, dim }], rebuilt after each action.
// onConfirm(row) may return a message shown at the bottom.
// closeKeys: extra keys that close the window besides Esc (e.g. 'KeyI').
export function openItemWindow({ title, getRows, getSilver, onConfirm, hint, closeKeys = [], onClose }) {
  const silver = el('div', { className: 'item-window-silver' });
  const closeButton = el('button', { className: 'menu-button item-window-close', textContent: 'X', title: 'Schliessen' });
  closeButton.addEventListener('click', () => close());
  const list = el('div', { className: 'item-list' });
  const description = el('div', { className: 'item-description' });
  const message = el('div', { className: 'item-message' });
  const panel = el(
    'div',
    { className: 'panel item-window' },
    el('div', { className: 'item-window-top' }, el('h2', { className: 'item-window-title', textContent: title }), silver, closeButton),
    list,
    description,
    message,
    el('div', { className: 'item-window-hint', textContent: hint }),
  );
  // Full-screen layer: clicks never reach the game behind it.
  const layer = el('div', { className: 'item-window-layer' }, panel);
  document.body.appendChild(layer);

  let rows = [];
  let nodes = [];
  let index = 0;
  const selectable = () => rows.map((r, i) => (r.heading || r.note ? -1 : i)).filter((i) => i >= 0);

  function render() {
    rows = getRows();
    silver.replaceChildren(el('span', { className: 'coin-icon' }), String(getSilver()));
    nodes = rows.map((row, i) => {
      if (row.heading) return el('div', { className: 'item-section', textContent: row.heading });
      if (row.note) return el('div', { className: 'item-note', textContent: row.note });
      const node = el(
        'div',
        { className: `item-row${row.dim ? ' dim' : ''}` },
        el('img', { className: 'item-icon', src: row.icon, alt: '' }),
        el('span', { className: 'item-name', textContent: row.name }),
        el('span', { className: 'item-info', textContent: row.info ?? '' }),
      );
      node.addEventListener('mouseenter', () => focus(i));
      node.addEventListener('click', () => {
        focus(i);
        confirm();
      });
      return node;
    });
    list.replaceChildren(...nodes);
    const valid = selectable();
    if (!valid.includes(index)) index = valid[0] ?? -1;
    focus(index);
  }

  function focus(i) {
    index = i;
    nodes.forEach((node, n) => node.classList.toggle('focused', n === index));
    description.textContent = rows[index]?.description ?? '';
    nodes[index]?.scrollIntoView({ block: 'nearest' });
  }

  function step(delta) {
    const valid = selectable();
    if (!valid.length) return;
    const at = valid.indexOf(index);
    focus(valid[(at + delta + valid.length) % valid.length]);
    playSound('menuMove');
    message.textContent = '';
  }

  function confirm() {
    if (index < 0) return;
    playSound('menuOk');
    const result = onConfirm(rows[index]);
    message.textContent = result ?? '';
    render();
  }

  function close() {
    playSound('menuBack');
    window.removeEventListener('keydown', onKey);
    layer.remove();
    clearPressedKeys();
    onClose?.();
  }

  function onKey(e) {
    if (e.repeat && !['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(e.code)) return;
    if (['KeyW', 'ArrowUp'].includes(e.code)) step(-1);
    else if (['KeyS', 'ArrowDown'].includes(e.code)) step(1);
    else if (CONFIRM_KEYS.includes(e.code)) confirm();
    else if (e.code === 'Escape' || closeKeys.includes(e.code)) close();
    else return;
    e.preventDefault();
  }

  render();
  // Wait one tick so the key that opened the window does not act inside it.
  setTimeout(() => window.addEventListener('keydown', onKey), 0);
  return { close, refresh: render };
}
