import { el } from './dom.js';
import { createMenuNavigation } from './menuNavigation.js';
import texts from '../../data/texts.json';

// Title screen with the game name and the main menu.
// Calls onNewGame() when "Neues Spiel" is chosen.
export function showTitleScreen({ onNewGame }) {
  const t = texts.menu;
  const buttons = [
    el('button', { className: 'menu-button', textContent: t.newGame }),
    el('button', { className: 'menu-button', textContent: t.continue, disabled: true, title: t.comingSoon }),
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
      if (i !== 0) return;
      close();
      onNewGame();
    },
  });

  function close() {
    nav.dispose();
    root.remove();
  }
  return { close };
}
