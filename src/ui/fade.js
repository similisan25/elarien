import { el } from './dom.js';

// Black overlay for smooth transitions between screens.
const overlay = el('div', { className: 'fade' });
document.body.appendChild(overlay);

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Fades to black, runs the callback while the screen is dark, then fades back in.
export async function fadeThrough(callback) {
  overlay.classList.add('visible');
  await wait(650);
  await callback();
  overlay.classList.remove('visible');
  await wait(650);
}
