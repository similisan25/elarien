import * as THREE from 'three';
import { moveDirection } from '../core/input.js';
import { createSpriteAnimator } from './spriteAnimator.js';
import { createBillboard } from './billboard.js';
import { createBlobShadow } from './blobShadow.js';

const SPEED = 4; // world units per second (design.md, section 4)
const RADIUS = 0.3; // size of the character for collisions

// The player character: pixel sprite, WASD movement, walk animation, collision.
export function createPlayer({ sheetUrl, grid, walkability, start }) {
  const group = new THREE.Group();
  const animator = createSpriteAnimator(sheetUrl);
  const sprite = createBillboard(animator.texture);
  const shadow = createBlobShadow();
  shadow.position.y = 0.02;
  group.add(sprite, shadow);

  const position = new THREE.Vector3(start[0] + 0.5, 0, start[1] + 0.5);
  position.y = grid.surfaceHeight(position.x, position.z);

  function faceDirection(dir) {
    if (Math.abs(dir.x) > Math.abs(dir.z)) animator.setDirection(dir.x > 0 ? 'right' : 'left');
    else animator.setDirection(dir.z > 0 ? 'down' : 'up');
  }

  function update(dt) {
    const dir = moveDirection();
    const moving = dir.x !== 0 || dir.z !== 0;
    if (moving) {
      faceDirection(dir);
      walkability.move(position, dir.x * SPEED * dt, dir.z * SPEED * dt, RADIUS);
    }
    animator.setWalking(moving);
    animator.update(dt);

    // Step smoothly up and down height levels instead of jumping.
    const ground = grid.surfaceHeight(position.x, position.z);
    position.y += (ground - position.y) * (1 - Math.exp(-15 * dt));
    group.position.copy(position);
  }

  return { object: group, position, update };
}
