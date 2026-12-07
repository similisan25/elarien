import { el } from './dom.js';
import { createMenuNavigation } from './menuNavigation.js';
import texts from '../../data/texts.json';

// Title screen with the game name and the main menu.
// Calls onNewGame() or onContinue(); "Fortsetzen" only works when a saved game exists.
export function showTitleScreen({ onNewGame, onContinue, canContinue }) {
  const t = texts.menu;
  const buttons = [
    el('button', { className: 'menu-button', textContent: t.newGame }),
    el('button', { className: 'menu-button', textContent: t.continue, disabled: !canContinue }),
    el('button', { className: 'menu-button', textContent: t.options, disabled: true, title: t.comingSoon }),
  ];
  const root = el(
    'div',
    { className: 'screen title-screen' },
    el('h1', { className: 'game-title', textContent: texts.title }),
    el('p', { className: 'game-subtitle', textContent: texts.subtitle }),
    el('div', { className: 'panel menu-list' }, ...buttons),
  );
  document.body.appendChild(root);

  const nav = createMenuNavigation(buttons, {
    keysPrev: ['KeyW', 'ArrowUp'],
    keysNext: ['KeyS', 'ArrowDown'],
    onConfirm: (i) => {
      if (i > 1 || buttons[i].disabled) return;
      close();
      if (i === 0) onNewGame();
      else onContinue();
    },
  });

  function close() {
    nav.dispose();
    root.remove();
  }
  return { close };
}
