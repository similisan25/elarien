import { el } from './dom.js';
import { clearPressedKeys } from '../core/input.js';
import { options, setOption } from '../core/options.js';
import { playSound } from '../core/audio.js';
import texts from '../../data/texts.json';

const t = texts.options;
const STEPS = 10; // volume in tenths

// Options window: volume of music and sound effects, each 0-10 (design.md, section 13).
// W/S choose, A/D or the -/+ buttons change, Esc/X closes. Settings are kept in the browser.
export function openOptionsWindow({ onClose }) {
  const settings = ['music', 'sounds'];
  let index = 0;
  const rows = settings.map((name, i) => {
    const blocks = Array.from({ length: STEPS }, () => el('span', { className: 'volume-block' }));
    const minus = el('button', { className: 'menu-button volume-button', textContent: '-' });
    const plus = el('button', { className: 'menu-button volume-button', textContent: '+' });
    minus.addEventListener('click', () => change(i, -1));
    plus.addEventListener('click', () => change(i, 1));
    const row = el('div', { className: 'options-row' },
      el('span', { className: 'options-label', textContent: t[name] }),
      minus, el('span', { className: 'volume-bar' }, ...blocks), plus);
    row.addEventListener('mouseenter', () => focus(i));
    return { name, row, blocks };
  });

  const closeButton = el('button', { className: 'menu-button item-window-close', textContent: 'X', title: 'Schliessen' });
  closeButton.addEventListener('click', () => close());
  const panel = el('div', { className: 'panel item-window options-window' },
    el('div', { className: 'item-window-top' }, el('h2', { className: 'item-window-title', textContent: t.heading }), closeButton),
    ...rows.map((r) => r.row),
    el('div', { className: 'item-window-hint', textContent: t.hint }));
  const layer = el('div', { className: 'item-window-layer' }, panel);
  document.body.appendChild(layer);

  function show() {
    rows.forEach((r, i) => {
      const level = Math.round(options[r.name] * STEPS);
      r.blocks.forEach((b, n) => b.classList.toggle('on', n < level));
      r.row.classList.toggle('focused', i === index);
    });
  }

  function focus(i) {
    index = i;
    show();
  }

  function change(i, delta) {
    const name = settings[i];
    const level = Math.max(0, Math.min(STEPS, Math.round(options[name] * STEPS) + delta));
    setOption(name, level / STEPS);
    focus(i);
    playSound('menuMove'); // so the effect volume can be heard right away
  }

  function close() {
    playSound('menuBack');
    window.removeEventListener('keydown', onKey);
    layer.remove();
    clearPressedKeys();
    onClose?.();
  }

  function onKey(e) {
    if (['KeyW', 'ArrowUp'].includes(e.code)) focus((index + settings.length - 1) % settings.length);
    else if (['KeyS', 'ArrowDown'].includes(e.code)) focus((index + 1) % settings.length);
    else if (['KeyA', 'ArrowLeft'].includes(e.code)) change(index, -1);
    else if (['KeyD', 'ArrowRight'].includes(e.code)) change(index, 1);
    else if (!e.repeat && ['Escape', 'Enter', 'NumpadEnter'].includes(e.code)) close();
    else return;
    e.preventDefault();
  }

  show();
  setTimeout(() => window.addEventListener('keydown', onKey), 0);
  return { close };
}
