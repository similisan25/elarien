import * as THREE from 'three';
import { createSpriteAnimator, directionFromVector } from './spriteAnimator.js';
import { createBillboard } from './billboard.js';
import { createBlobShadow } from './blobShadow.js';
import { characterSheetUrl, characterFacesetUrl } from '../core/characterAssets.js';

const SPEED = 1.5;
const PAUSE = 1.2; // seconds of rest at each path point
export const NPC_RADIUS = 0.35;

// A villager: stands still or walks back and forth along a short path of cells.
// Stops and turns towards the player while talking.
export function createNpc({ id, data, spawn, grid }) {
  const group = new THREE.Group();
  const animator = createSpriteAnimator(characterSheetUrl(data.sprite));
  const sprite = createBillboard(animator.texture);
  const shadow = createBlobShadow();
  shadow.position.y = 0.02;
  group.add(sprite, shadow);

  const path = (spawn.path ?? []).map(([x, z]) => ({ x: x + 0.5, z: z + 0.5 }));
  const position = new THREE.Vector3(spawn.x + 0.5, 0, spawn.z + 0.5);
  position.y = grid.surfaceHeight(position.x, position.z);
  let target = 0;
  let pause = PAUSE;

  const npc = {
    id,
    data,
    position,
    radius: NPC_RADIUS,
    object: group,
    portraitUrl: characterFacesetUrl(data.sprite),
    lookAt(point) {
      animator.setDirection(directionFromVector(point.x - position.x, point.z - position.z));
    },
    // halted: true while talking or while the player stands close by.
    update(dt, halted) {
      let moving = false;
      if (!halted && path.length > 1) {
        if (pause > 0) {
          pause -= dt;
        } else {
          const goal = path[target];
          const dx = goal.x - position.x;
          const dz = goal.z - position.z;
          const dist = Math.hypot(dx, dz);
          const step = SPEED * dt;
          if (dist <= step) {
            position.x = goal.x;
            position.z = goal.z;
            target = (target + 1) % path.length;
            pause = PAUSE;
          } else {
            position.x += (dx / dist) * step;
            position.z += (dz / dist) * step;
            animator.setDirection(directionFromVector(dx, dz));
            moving = true;
          }
        }
      }
      animator.setPose(moving ? 'walk' : 'idle');
      animator.update(dt);
      const ground = grid.surfaceHeight(position.x, position.z);
      position.y += (ground - position.y) * (1 - Math.exp(-15 * dt));
      group.position.copy(position);
    },
  };
  return npc;
}
