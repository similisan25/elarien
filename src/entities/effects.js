import * as THREE from 'three';
import slashUrl from '../../assets/ninja-adventure/FX/Attack/SlashCurved/SpriteSheet.png';
import smokeUrl from '../../assets/ninja-adventure/FX/Smoke/Smoke/SpriteSheet.png';
import sparkUrl from '../../assets/ninja-adventure/FX/Magic/Spark/SpriteSheet.png';
import lightUrl from '../../assets/ninja-adventure/FX/Magic/Circle/SpriteSheetSpark.png';
import { loadPixelTexture } from '../world/tileset.js';

// Short sprite-sheet animations (sword slash, smoke puff, spell sparkles). Sheets are horizontal strips.
const SHEETS = {
  slash: { url: slashUrl, frames: 4, fps: 16 },
  smoke: { url: smokeUrl, frames: 6, fps: 14 },
  spark: { url: sparkUrl, frames: 9, fps: 14 }, // healing sparkles
  light: { url: lightUrl, frames: 6, fps: 16 }, // light orb bursting
};
const baseTextures = {};

function frameTexture(name) {
  const sheet = SHEETS[name];
  baseTextures[name] ??= loadPixelTexture(sheet.url);
  const texture = baseTextures[name].clone(); // shares the image, own frame offset
  texture.repeat.set(1 / sheet.frames, 1);
  return texture;
}

export function createEffects(scene) {
  const active = [];
  // Load the sheets right away, so copies made later already have their image.
  for (const name of Object.keys(SHEETS)) baseTextures[name] ??= loadPixelTexture(SHEETS[name].url);

  function spawn(name, mesh, texture) {
    scene.add(mesh);
    active.push({ sheet: SHEETS[name], mesh, texture, time: 0 });
  }

  function makeMesh(texture, size) {
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
    return new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
  }

  return {
    // Curved slash lying flat in front of the attacker, turned towards the attack direction.
    slash(position, dirX, dirZ) {
      const texture = frameTexture('slash');
      const mesh = makeMesh(texture, 1.8);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.set(-Math.PI / 2, Math.atan2(-dirZ, dirX), 0);
      mesh.position.set(position.x + dirX * 0.6, position.y + 0.35, position.z + dirZ * 0.6);
      spawn('slash', mesh, texture);
    },
    // Smoke puff facing the camera, e.g. when an enemy is defeated.
    smoke(position) {
      this.burst('smoke', position, 1.4);
    },
    // Any sheet as a picture facing the camera, centred `lift` above the position.
    burst(name, position, size, lift = 0.6) {
      const texture = frameTexture(name);
      const mesh = makeMesh(texture, size);
      mesh.rotation.x = -THREE.MathUtils.degToRad(50);
      mesh.position.set(position.x, position.y + lift, position.z + 0.2);
      spawn(name, mesh, texture);
    },
    update(dt) {
      for (let i = active.length - 1; i >= 0; i--) {
        const fx = active[i];
        fx.time += dt;
        const frame = Math.floor(fx.time * fx.sheet.fps);
        if (frame >= fx.sheet.frames) {
          scene.remove(fx.mesh);
          fx.mesh.geometry.dispose();
          fx.mesh.material.dispose();
          fx.texture.dispose();
          active.splice(i, 1);
        } else {
          fx.texture.offset.x = frame / fx.sheet.frames;
        }
      }
    },
  };
}
