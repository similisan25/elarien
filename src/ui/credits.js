import { el } from './dom.js';
import credits from '../../data/credits.json';

// The closing credits (data/credits.json): white text that rolls slowly up over the
// epilogue flight. roll(heroName) returns a promise that resolves when the last line is gone.
export function createCredits() {
  const list = el('div', { className: 'credits-roll' });
  const root = el('div', { className: 'credits' }, list);
  root.hidden = true;
  document.body.append(root);

  return {
    roll(heroName) {
      list.replaceChildren(
        el('h1', { className: 'credits-title', textContent: credits.title }),
        ...credits.blocks.map((block) =>
          el(
            'div',
            { className: 'credits-block' },
            block.heading ? el('h2', { textContent: block.heading }) : '',
            ...block.lines.map((line) => el('p', { textContent: line.replace('{hero}', heroName) })),
          ),
        ),
      );
      list.style.animationDuration = `${credits.seconds}s`;
      list.classList.remove('rolling');
      root.hidden = false;
      void list.offsetWidth; // restart the animation
      list.classList.add('rolling');
      return new Promise((resolve) => {
        list.addEventListener(
          'animationend',
          () => {
            root.hidden = true;
            resolve();
          },
          { once: true },
        );
      });
    },
  };
}
