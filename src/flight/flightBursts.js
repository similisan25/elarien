import * as THREE from 'three';
import { loadPixelTexture } from '../world/tileset.js';
import explosionUrl from '../../assets/ninja-adventure/FX/Elemental/Explosion/SpriteSheet.png';
import smokeUrl from '../../assets/ninja-adventure/FX/Smoke/Smoke/SpriteSheet.png';

const SHEETS = {
  boom: { url: explosionUrl, frames: 9, fps: 18, size: 2.6 },
  smoke: { url: smokeUrl, frames: 6, fps: 14, size: 2.2 },
};

// Short explosions and smoke puffs in the dragon flight, facing the side camera.
export function createBursts(scene) {
  const base = Object.fromEntries(Object.entries(SHEETS).map(([name, s]) => [name, loadPixelTexture(s.url)]));
  const active = [];

  function spawn(name, x, y) {
    const sheet = SHEETS[name];
    const texture = base[name].clone();
    texture.repeat.set(1 / sheet.frames, 1);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, alphaTest: 0.1, depthWrite: false }));
    sprite.scale.setScalar(sheet.size);
    sprite.position.set(x, y, 0.5);
    scene.add(sprite);
    active.push({ sprite, texture, sheet, time: 0 });
  }

  return {
    boom: (x, y) => spawn('boom', x, y),
    smoke: (x, y) => spawn('smoke', x, y),
    update(dt) {
      for (let i = active.length - 1; i >= 0; i--) {
        const fx = active[i];
        fx.time += dt;
        const frame = Math.floor(fx.time * fx.sheet.fps);
        if (frame >= fx.sheet.frames) {
          scene.remove(fx.sprite);
          fx.sprite.material.dispose();
          fx.texture.dispose();
          active.splice(i, 1);
        } else {
          fx.texture.offset.x = frame / fx.sheet.frames;
        }
      }
    },
  };
}
