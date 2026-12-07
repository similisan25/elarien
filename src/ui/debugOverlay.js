// Small info box in the top-left corner: frames per second, a control hint and
// optional extra info (getInfo returns a line of text, e.g. the player's life).
export function createDebugOverlay(hint, getInfo = () => '') {
  const box = document.createElement('div');
  Object.assign(box.style, {
    position: 'fixed',
    top: '8px',
    left: '8px',
    padding: '4px 8px',
    font: '12px monospace',
    color: '#fff',
    background: 'rgba(40, 20, 60, 0.6)',
    borderRadius: '4px',
    pointerEvents: 'none',
    whiteSpace: 'pre',
  });
  document.body.appendChild(box);

  let frames = 0;
  let elapsed = 0;
  box.textContent = hint;

  return {
    update(dt) {
      frames++;
      elapsed += dt;
      if (elapsed >= 0.5) {
        box.textContent = `${Math.round(frames / elapsed)} fps\n${hint}\n${getInfo()}`;
        frames = 0;
        elapsed = 0;
      }
    },
  };
}
