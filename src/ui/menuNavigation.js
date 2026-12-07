import { playSound } from '../core/audio.js';
// Keyboard + mouse navigation for a list of buttons (or cards).
// keysPrev/keysNext: key codes that move the focus. Disabled items are skipped.
export function createMenuNavigation(items, { keysPrev, keysNext, onConfirm, onBack }) {
  let index = items.findIndex((item) => !item.disabled);
  let active = true; // false while another window lies on top

  function focus(i) {
    index = i;
    items.forEach((item, n) => item.classList.toggle('focused', n === index));
  }

  function step(delta) {
    let i = index;
    do {
      i = (i + delta + items.length) % items.length;
    } while (items[i].disabled && i !== index);
    if (i !== index) playSound('menuMove');
    focus(i);
  }

  function confirm(i) {
    if (!items[i]?.disabled) playSound('menuOk');
    onConfirm(i);
  }

  function onKey(e) {
    if (!active) return;
    if (keysPrev.includes(e.code)) step(-1);
    else if (keysNext.includes(e.code)) step(1);
    else if (['Enter', 'NumpadEnter', 'Space', 'KeyE'].includes(e.code)) confirm(index);
    else if (e.code === 'Escape' && onBack) {
      playSound('menuBack');
      onBack();
    }
    else return;
    e.preventDefault();
  }

  items.forEach((item, n) => {
    item.addEventListener('mouseenter', () => active && !item.disabled && focus(n));
    item.addEventListener('click', () => active && !item.disabled && confirm(n));
  });
  focus(index);
  window.addEventListener('keydown', onKey);

  return {
    get index() {
      return index;
    },
    setActive(value) {
      active = value;
    },
    dispose() {
      window.removeEventListener('keydown', onKey);
    },
  };
}
