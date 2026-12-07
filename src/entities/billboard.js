import * as THREE from 'three';

// Pixel picture of a character, standing on the ground with its feet at the origin.
// It always lies flat towards the screen, so it never looks skewed at the screen edges,
// and it is drawn at the depth of its feet, so walls behind it never cut into it.
export function createBillboard(texture, width = 1) {
  const material = new THREE.SpriteMaterial({ map: texture, alphaTest: 0.5 });
  const sprite = new THREE.Sprite(material);
  sprite.center.set(0.5, 0); // anchor at the bottom middle (the feet)
  sprite.scale.set(width, width, 1);
  return sprite;
}
