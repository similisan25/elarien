// Remembers which keys are currently held down (by physical key code, e.g. 'KeyW').
const held = new Set();

window.addEventListener('keydown', (e) => held.add(e.code));
window.addEventListener('keyup', (e) => held.delete(e.code));
window.addEventListener('blur', () => held.clear());

export function isDown(code) {
  return held.has(code);
}

// Movement direction from WASD as { x, z }, length 1 (or 0 when no key is held).
export function moveDirection() {
  let x = 0;
  let z = 0;
  if (isDown('KeyW')) z -= 1;
  if (isDown('KeyS')) z += 1;
  if (isDown('KeyA')) x -= 1;
  if (isDown('KeyD')) x += 1;
  const length = Math.hypot(x, z) || 1;
  return { x: x / length, z: z / length };
}
