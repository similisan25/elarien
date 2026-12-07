// Keyboard + mouse navigation for a list of buttons (or cards).
// keysPrev/keysNext: key codes that move the focus. Disabled items are skipped.
export function createMenuNavigation(items, { keysPrev, keysNext, onConfirm, onBack }) {
  let index = items.findIndex((item) => !item.disabled);

  function focus(i) {
    index = i;
    items.forEach((item, n) => item.classList.toggle('focused', n === index));
  }

  function step(delta) {
    let i = index;
    do {
      i = (i + delta + items.length) % items.length;
    } while (items[i].disabled && i !== index);
    focus(i);
  }

  function onKey(e) {
    if (keysPrev.includes(e.code)) step(-1);
    else if (keysNext.includes(e.code)) step(1);
    else if (['Enter', 'NumpadEnter', 'Space', 'KeyE'].includes(e.code)) onConfirm(index);
    else if (e.code === 'Escape' && onBack) onBack();
    else return;
    e.preventDefault();
  }

  items.forEach((item, n) => {
    item.addEventListener('mouseenter', () => !item.disabled && focus(n));
    item.addEventListener('click', () => !item.disabled && onConfirm(n));
  });
  focus(index);
  window.addEventListener('keydown', onKey);

  return {
    get index() {
      return index;
    },
    dispose() {
      window.removeEventListener('keydown', onKey);
    },
  };
}
