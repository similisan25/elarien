import { el } from './dom.js';
import { createMenuNavigation } from './menuNavigation.js';
import { playSound } from '../core/audio.js';

const CHARS_PER_SECOND = 45;
const ADVANCE_KEYS = ['KeyE', 'Enter', 'NumpadEnter', 'Space'];

// Dialog window at the bottom of the screen: name, portrait, text that appears letter
// by letter, and optional answers. Click or E shows the full text / goes on.
export function createDialogBox() {
  const name = el('div', { className: 'dialog-name' });
  const portrait = el('img', { className: 'dialog-portrait', alt: '' });
  const text = el('div', { className: 'dialog-text' });
  const choiceList = el('div', { className: 'dialog-choices' });
  const more = el('div', { className: 'dialog-more', textContent: 'E' });
  const box = el('div', { className: 'dialog-box' }, name, portrait, text, more, choiceList);
  // Full-screen layer: catches clicks so they never reach the game (no sword swings).
  const layer = el('div', { className: 'dialog-layer' }, box);

  let open = false;
  let pending = null; // ends the line that is waiting for a key (see close)

  function say(speaker, portraitUrl, message, choices) {
    if (!open) {
      document.body.appendChild(layer);
      open = true;
    }
    name.textContent = speaker;
    box.classList.toggle('with-portrait', Boolean(portraitUrl));
    if (portraitUrl) portrait.src = portraitUrl;
    choiceList.replaceChildren();
    more.hidden = true;
    text.textContent = '';

    return new Promise((resolve) => {
      let shown = 0;
      let blipped = 0; // a soft "voice" blip every few letters
      let typing = true;
      let nav = null; // keyboard choice of answers
      const start = performance.now();
      const timer = setInterval(() => {
        shown = Math.min(message.length, Math.floor(((performance.now() - start) / 1000) * CHARS_PER_SECOND));
        text.textContent = message.slice(0, shown);
        if (shown - blipped >= 3) {
          blipped = shown;
          playSound('type', { pitch: 0.15 });
        }
        if (shown >= message.length) finishTyping();
      }, 16);

      function finishTyping() {
        clearInterval(timer);
        typing = false;
        text.textContent = message;
        if (choices?.length) showChoices();
        else more.hidden = false;
      }

      function showChoices() {
        const buttons = choices.map((c) => el('button', { className: 'dialog-choice', textContent: c }));
        choiceList.replaceChildren(...buttons);
        nav = createMenuNavigation(buttons, {
          keysPrev: ['KeyW', 'ArrowUp'],
          keysNext: ['KeyS', 'ArrowDown'],
          onConfirm: (i) => done(i),
        });
      }

      function advance() {
        if (typing) finishTyping();
        else if (!choices?.length) done(null);
      }
      function onKey(e) {
        if (!ADVANCE_KEYS.includes(e.code) || e.repeat) return;
        e.preventDefault();
        advance();
      }
      function onClick(e) {
        if (!e.target.classList.contains('dialog-choice')) advance();
      }
      function done(result) {
        if (pending !== done) return;
        pending = null;
        clearInterval(timer);
        nav?.dispose();
        window.removeEventListener('keydown', onKey);
        layer.removeEventListener('click', onClick);
        resolve(result);
      }
      pending?.(null); // a line still waiting is over
      pending = done;
      // Wait one tick so the key that opened the dialog does not skip the first line.
      setTimeout(() => {
        if (pending !== done) return; // already over (the box was closed)
        window.addEventListener('keydown', onKey);
        layer.addEventListener('click', onClick);
      }, 0);
    });
  }

  return {
    say,
    close() {
      // A line must never wait for a key while the box is hidden: that would freeze the game.
      pending?.(null);
      layer.remove();
      open = false;
    },
    isOpen: () => open,
  };
}
