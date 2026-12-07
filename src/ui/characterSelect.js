import { el } from './dom.js';
import { createMenuNavigation } from './menuNavigation.js';
import { createSpritePreview } from './spritePreview.js';
import { characterSheetUrl } from '../core/characterAssets.js';
import characters from '../../data/characters.json';
import texts from '../../data/texts.json';

// Highest values in the game at the start, used to scale the stat bars.
const STAT_MAX = { life: 150, mana: 50, attack: 1.5, magic: 1.5 }; // full bars: Ana

function statRow(label, value, max) {
  const fill = el('div');
  fill.style.width = `${Math.round((value / max) * 100)}%`;
  return el('div', { className: 'stat-row' }, el('span', { textContent: label }), el('div', { className: 'stat-bar' }, fill));
}

function createCard(character) {
  const t = texts.characterSelect;
  const preview = createSpritePreview(characterSheetUrl(character.sprite));
  const s = character.stats;
  const card = el(
    'div',
    { className: 'panel character-card' },
    preview.canvas,
    el('div', { className: 'card-name', textContent: character.name }),
    el('div', { className: 'card-role', textContent: character.role }),
    el('div', { className: 'card-text', textContent: character.description }),
    statRow(t.life, s.life, STAT_MAX.life),
    statRow(t.mana, s.mana, STAT_MAX.mana),
    statRow(t.attack, s.attack, STAT_MAX.attack),
    statRow(t.magic, s.magic, STAT_MAX.magic),
  );
  return { card, preview };
}

// Lets the player choose Ana or Simon. Calls onChoose(id) or onBack().
export function showCharacterSelect({ onChoose, onBack }) {
  const t = texts.characterSelect;
  const ids = Object.keys(characters);
  const cards = ids.map((id) => createCard(characters[id]));
  const root = el(
    'div',
    { className: 'screen select-screen' },
    el('h2', { className: 'heading', textContent: t.heading }),
    el('div', { className: 'card-row' }, ...cards.map((c) => c.card)),
    el('div', { className: 'hint', textContent: t.hint }),
  );
  document.body.appendChild(root);

  // The focused character walks on the spot.
  const observer = new MutationObserver(() => {
    cards.forEach((c) => c.preview.setWalking(c.card.classList.contains('focused')));
  });
  cards.forEach((c) => observer.observe(c.card, { attributes: true, attributeFilter: ['class'] }));

  const nav = createMenuNavigation(
    cards.map((c) => c.card),
    {
      keysPrev: ['KeyA', 'ArrowLeft'],
      keysNext: ['KeyD', 'ArrowRight'],
      onConfirm: (i) => {
        close();
        onChoose(ids[i]);
      },
      onBack: () => {
        close();
        onBack();
      },
    },
  );
  cards.forEach((c) => c.preview.setWalking(c.card.classList.contains('focused')));

  function close() {
    nav.dispose();
    observer.disconnect();
    cards.forEach((c) => c.preview.stop());
    root.remove();
  }
}
