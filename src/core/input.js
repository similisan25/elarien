// Keyboard state: which keys are held, and which were pressed this frame.
// Keys are physical key codes, e.g. 'KeyW' or 'Space'.
const held = new Set();
const pressed = new Set();

window.addEventListener('keydown', (e) => {
  if (!e.repeat) pressed.add(e.code);
  held.add(e.code);
  if (e.code === 'Space' || e.code === 'Tab') e.preventDefault(); // no page scroll, no focus jump
});
window.addEventListener('keyup', (e) => held.delete(e.code));
window.addEventListener('blur', () => held.clear());

export function isDown(code) {
  return held.has(code);
}

// True only in the frame in which the key went down.
export function wasPressed(code) {
  return pressed.has(code);
}

// Call once at the end of every frame.
export function endInputFrame() {
  pressed.clear();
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

// Forget keys pressed this frame, e.g. when a window closes, so the same key
// press does not also act in the game (closing with I would reopen it at once).
export function clearPressedKeys() {
  pressed.clear();
}
