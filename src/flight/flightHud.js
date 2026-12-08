import { el } from '../ui/dom.js';
import { fill } from '../ui/text.js';
import heartUrl from '../../assets/ninja-adventure/Ui/Receptacle/IconHeart.png';
import texts from '../../data/texts.json';

const t = texts.flight;

// What the screen shows during the dragon flight: Aurin's hearts, how far it is to the
// castle, the name of each section, the controls and a white flash for lightning.
// The game's own HUD is hidden meanwhile (body class "in-flight", see menu.css).
export function createFlightHud(lives) {
  const hearts = Array.from({ length: lives }, () => el('img', { className: 'flight-heart', src: heartUrl, alt: '' }));
  const marker = el('div', { className: 'flight-marker' });
  const title = el('div', { className: 'flight-title' });
  const note = el('div', { className: 'flight-note' });
  const flash = el('div', { className: 'flight-flash' });
  const root = el(
    'div',
    { className: 'flight-hud' },
    flash,
    el('div', { className: 'flight-hearts panel' }, ...hearts),
    el('div', { className: 'flight-track' }, marker, el('div', { className: 'flight-goal' })),
    title,
    note,
    el('div', { className: 'flight-hint', textContent: t.hint }),
  );
  root.hidden = true;
  document.body.append(root);
  let titleTime = 0;
  let noteTime = 0;
  let flashTime = 0;

  return {
    show(on) {
      root.hidden = !on;
      document.body.classList.toggle('in-flight', on);
    },
    // A section begins: its name in large letters for a few seconds.
    section(index, total, name) {
      title.innerHTML = '';
      title.append(el('small', { textContent: fill(t.section, { n: index + 1, total }) }), el('span', { textContent: name }));
      titleTime = 3;
    },
    note(text) {
      note.textContent = text;
      noteTime = 2;
    },
    lightning() {
      flashTime = 0.15;
    },
    // left: hearts left; progress: 0 at the start, 1 at the castle.
    update(dt, left, progress) {
      hearts.forEach((h, i) => h.classList.toggle('lost', i >= left));
      marker.style.left = `${Math.min(1, progress) * 100}%`;
      titleTime -= dt;
      noteTime -= dt;
      flashTime -= dt;
      title.style.opacity = Math.max(0, Math.min(1, titleTime));
      note.style.opacity = Math.max(0, Math.min(1, noteTime));
      flash.style.opacity = Math.max(0, flashTime / 0.15) * 0.7;
    },
  };
}
