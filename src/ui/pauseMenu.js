import { el } from './dom.js';
import { clearPressedKeys } from '../core/input.js';
import texts from '../../data/texts.json';
import { playSound } from '../core/audio.js';

const t = texts.pause;

// Pause menu (Esc, design.md, section 11): the game stands still and the quest log shows
// the current task of every quest in one sentence. entries: [{ title, task, done }].
// onOptions: called after the menu closed itself to open the options window instead.
// secrets: how many secrets were found, e.g. "2 von 5 gefunden".
export function openPauseMenu({ entries, secrets, onClose, onOptions }) {
  const closeButton = el('button', { className: 'menu-button item-window-close', textContent: 'X', title: 'Schliessen' });
  const resume = el('button', { className: 'menu-button pause-resume', textContent: t.resume });
  const optionsButton = el('button', { className: 'menu-button pause-resume', textContent: t.options });
  const open = entries.filter((q) => !q.done);
  const done = entries.filter((q) => q.done);
  const quest = (q) =>
    el('div', { className: `quest-entry${q.done ? ' dim' : ''}` },
      el('div', { className: 'quest-title', textContent: q.title }),
      el('div', { className: 'quest-task', textContent: q.task }));

  const panel = el(
    'div',
    { className: 'panel item-window pause-menu' },
    el('div', { className: 'item-window-top' }, el('h2', { className: 'item-window-title', textContent: t.heading }), closeButton),
    el('div', { className: 'item-section', textContent: t.tasks }),
    ...(open.length ? open.map(quest) : [el('div', { className: 'item-note', textContent: t.none })]),
    ...(done.length ? [el('div', { className: 'item-section', textContent: t.done }), ...done.map(quest)] : []),
    ...(secrets ? [el('div', { className: 'item-section', textContent: t.secrets }), el('div', { className: 'item-note', textContent: secrets })] : []),
    el('div', { className: 'pause-buttons' }, resume, optionsButton),
    el('div', { className: 'item-window-hint', textContent: t.hint }),
  );
  const layer = el('div', { className: 'item-window-layer' }, panel);
  document.body.appendChild(layer);

  function close() {
    playSound('menuBack');
    window.removeEventListener('keydown', onKey);
    layer.remove();
    clearPressedKeys(); // the Esc that closed the menu must not open it again
    onClose?.();
  }

  function onKey(e) {
    if (e.repeat) return;
    if (['Escape', 'Enter', 'NumpadEnter'].includes(e.code)) {
      e.preventDefault();
      close();
    }
  }

  closeButton.addEventListener('click', close);
  resume.addEventListener('click', close);
  optionsButton.addEventListener('click', () => {
    close();
    onOptions?.();
  });
  // Wait one tick so the key that opened the menu does not close it at once.
  setTimeout(() => window.addEventListener('keydown', onKey), 0);
  return { close };
}
