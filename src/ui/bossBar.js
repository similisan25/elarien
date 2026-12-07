import { el } from './dom.js';

// Life bar of a boss at the top of the screen, shown while the fight is on.
export function createBossBar() {
  const name = el('div', { className: 'boss-name' });
  const fill = el('div', { className: 'boss-fill' });
  const root = el('div', { className: 'boss-bar' }, name, el('div', { className: 'boss-track' }, fill));
  root.hidden = true;
  document.body.appendChild(root);

  return {
    // boss: the boss being fought, or null.
    update(boss) {
      root.hidden = !boss;
      if (!boss) return;
      name.textContent = boss.name;
      fill.style.width = `${Math.max(0, (100 * boss.life) / boss.maxLife)}%`;
    },
  };
}
