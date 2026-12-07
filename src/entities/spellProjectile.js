import * as THREE from 'three';
import { loadPixelTexture } from '../world/tileset.js';
import orbUrl from '../../assets/ninja-adventure/FX/Magic/Circle/SpriteSheetSpark.png';
import windUrl from '../../assets/ninja-adventure/FX/Magic/Spirit/SpriteSheet.png';

// Looks of flying spells: a sprite-sheet strip and the frames that loop.
const LOOKS = {
  orb: { url: orbUrl, frames: 6, loop: [2, 3, 4], fps: 10, size: 0.9 },
  gust: { url: windUrl, frames: 5, loop: [0, 1, 2, 3, 4], fps: 14, size: 1.3 },
};
const HEIGHT = 0.55; // flies at about chest height

// A spell flying in a straight line (light orb, gust of wind).
export function createSpellProjectile(kind, from, dirX, dirZ) {
  const look = LOOKS[kind];
  const texture = loadPixelTexture(look.url);
  texture.repeat.set(1 / look.frames, 1);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(look.size, look.size, 1);
  const group = new THREE.Group();
  group.add(sprite);
  group.position.set(from.x + dirX * 0.5, from.y + HEIGHT, from.z + dirZ * 0.5);

  let time = 0;
  return {
    object: group,
    position: group.position,
    dir: { x: dirX, z: dirZ },
    travelled: 0,
    hitEnemies: new Set(),
    animate(dt) {
      time += dt;
      const frame = look.loop[Math.floor(time * look.fps) % look.loop.length];
      texture.offset.x = frame / look.frames;
    },
    dispose() {
      texture.dispose();
      sprite.material.dispose();
    },
  };
}
