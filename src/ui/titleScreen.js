import { el } from './dom.js';
import { createMenuNavigation } from './menuNavigation.js';
import { openOptionsWindow } from './optionsWindow.js';
import texts from '../../data/texts.json';

// Title screen with the game name and the main menu.
// Calls onNewGame() or onContinue(); "Fortsetzen" only works when a saved game exists.
// "Optionen" opens the volume settings on top of the title screen.
// Secret (docs/secrets.md): typing F I P P calls onSecret() once.
export function showTitleScreen({ onNewGame, onContinue, canContinue, onSecret }) {
  const t = texts.menu;
  const buttons = [
    el('button', { className: 'menu-button', textContent: t.newGame }),
    el('button', { className: 'menu-button', textContent: t.continue, disabled: !canContinue }),
    el('button', { className: 'menu-button', textContent: t.options }),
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
      if (buttons[i].disabled) return;
      if (i === 2) {
        // The menu must not react to keys while the options window is open.
        nav.setActive(false);
        openOptionsWindow({ onClose: () => setTimeout(() => nav.setActive(true), 0) });
        return;
      }
      close();
      if (i === 0) onNewGame();
      else onContinue();
    },
  });

  const subtitle = root.querySelector('.game-subtitle');
  let typed = '';
  function onKey(e) {
    typed = (typed + e.code.replace('Key', '')).slice(-4);
    if (typed !== 'FIPP') return;
    window.removeEventListener('keydown', onKey);
    subtitle.textContent = texts.secrets.titleCode;
    subtitle.classList.add('golden');
    onSecret?.();
  }
  window.addEventListener('keydown', onKey);

  function close() {
    window.removeEventListener('keydown', onKey);
    nav.dispose();
    root.remove();
  }
  return { close };
}
