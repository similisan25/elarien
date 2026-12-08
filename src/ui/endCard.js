import { el } from './dom.js';
import { fill } from './text.js';
import { hasFlag } from '../systems/flags.js';
import secrets from '../../data/secrets.json';
import texts from '../../data/texts.json';

const t = texts.ending;
const KEYS = ['KeyE', 'Enter', 'Space'];

// The card after the credits: «Ende», thanks and how many secrets were found.
// Resolves when the player presses E (or Enter, Space, a click); then the game goes on.
export function showEndCard(heroName) {
  const list = Object.entries(secrets).filter(([id]) => !id.startsWith('_'));
  const found = list.filter(([, s]) => hasFlag(s.flag)).length;
  const card = el(
    'div',
    { className: 'end-card' },
    el('h1', { textContent: t.title }),
    el('p', { className: 'end-thanks', textContent: fill(t.thanks, { name: heroName }) }),
    el('p', { textContent: fill(t.secrets, { n: found, total: list.length }) }),
    el('p', { textContent: t.more }),
    el('p', { className: 'end-continue', textContent: t.continue }),
  );
  document.body.append(card);
  return new Promise((resolve) => {
    const close = (event) => {
      if (event.type === 'keydown' && !KEYS.includes(event.code)) return;
      window.removeEventListener('keydown', close);
      window.removeEventListener('pointerdown', close);
      card.remove();
      resolve();
    };
    // A short pause first, so the key that ended the last line does not skip the card.
    setTimeout(() => {
      window.addEventListener('keydown', close);
      window.addEventListener('pointerdown', close);
    }, 1200);
  });
}
