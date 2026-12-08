import * as THREE from 'three';
import { createSpriteAnimator } from '../entities/spriteAnimator.js';
import { createBillboard } from '../entities/billboard.js';
import { characterSheetUrl } from '../core/characterAssets.js';
import { isDown } from '../core/input.js';

const DRAGON_SIZE = 3.4;
const MOVE_SPEED = 8; // how fast WASD moves Aurin around the screen
export const HITBOX = { dy: 1.3, radius: 0.7 }; // a circle around Aurin's body

// Aurin, grown up, with the hero on her back, seen from the side. WASD moves her inside a
// box around the camera (she flies forward by herself).
// sprite: the dragon's sheet (golden in the epilogue, if all five statues were found).
export function createAurinRider(scene, sprite = 'Dragon') {
  const group = new THREE.Group();
  const dragon = createSpriteAnimator(characterSheetUrl(sprite, 'Monster'), 4);
  dragon.setDirection('right');
  dragon.setPose('walk'); // her walking frames look like flapping wings
  const dragonSprite = createBillboard(dragon.texture, DRAGON_SIZE);
  let hero = null;
  let heroSprite = null;
  group.add(dragonSprite);
  scene.add(group);

  const position = new THREE.Vector3();
  let clock = 0;

  return {
    position,
    // The hero's own sprite sheet (Ana or Simon), sitting on Aurin's back, half hidden.
    setHero(sheetUrl) {
      if (heroSprite) group.remove(heroSprite);
      hero = createSpriteAnimator(sheetUrl);
      hero.setDirection('right');
      hero.update(0);
      heroSprite = createBillboard(hero.texture, 1.4);
      heroSprite.position.set(-0.55, 1.15, 0.2); // astride her back
      group.add(heroSprite);
    },
    reset(x, y) {
      position.set(x, y, 0);
      group.rotation.z = 0;
    },
    // bounds: { left, right, bottom, top } in world units.
    update(dt, bounds, steer = true) {
      clock += dt;
      let vx = 0;
      let vy = 0;
      if (steer) {
        if (isDown('KeyW') || isDown('ArrowUp')) vy += 1;
        if (isDown('KeyS') || isDown('ArrowDown')) vy -= 1;
        if (isDown('KeyA') || isDown('ArrowLeft')) vx -= 1;
        if (isDown('KeyD') || isDown('ArrowRight')) vx += 1;
      }
      const len = Math.hypot(vx, vy) || 1;
      position.x = THREE.MathUtils.clamp(position.x + (vx / len) * MOVE_SPEED * dt, bounds.left, bounds.right);
      position.y = THREE.MathUtils.clamp(position.y + (vy / len) * MOVE_SPEED * dt, bounds.bottom, bounds.top);
      // A slight tilt when going up or down, and a gentle bobbing.
      group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, (vy / len) * 0.18, 1 - Math.exp(-8 * dt));
      group.position.set(position.x, position.y + Math.sin(clock * 4) * 0.12, 0);
      dragon.update(dt * 0.8);
    },
    // Falling after the third hit: she tumbles down.
    fall(dt) {
      position.y -= 7 * dt;
      group.rotation.z -= 3 * dt;
      group.position.set(position.x, position.y, 0);
    },
    blink(on) {
      group.visible = on;
    },
    // Where the fire comes out: in front of her head.
    mouth: (target) => target.set(position.x + 1.4, position.y + 1.6, 0),
  };
}
