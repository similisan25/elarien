import { el } from './dom.js';

const SHOW_TIME = 2400; // milliseconds

// Short messages at the top of the screen ("Heilelixier erhalten.").
// kind: 'info' (default), 'silver' or 'warn' (only changes the colour).
export function createToast() {
  const layer = el('div', { className: 'toast-layer' });
  document.body.appendChild(layer);

  return {
    show(message, kind = 'info') {
      const node = el('div', { className: `toast toast-${kind}`, textContent: message });
      layer.appendChild(node);
      while (layer.children.length > 4) layer.firstChild.remove();
      setTimeout(() => node.classList.add('toast-out'), SHOW_TIME);
      setTimeout(() => node.remove(), SHOW_TIME + 400);
    },
  };
}
