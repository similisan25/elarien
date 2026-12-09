import * as THREE from 'three';
import { createSpriteAnimator, createStripAnimator, directionFromVector } from './spriteAnimator.js';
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
  // Animals (data.animal) have a small sheet of a few frames instead of a character sheet.
  const animator = data.animal
    ? createStripAnimator(characterSheetUrl(data.animal, 'Animal', data.sheet), data.frames)
    : createSpriteAnimator(characterSheetUrl(data.sprite), data.rows ?? 7);
  const sprite = createBillboard(animator.texture);
  // Ghostly figures (e.g. the Grey Lady): pale colour, half see-through.
  if (data.tint) sprite.material.color.set(data.tint);
  if (data.opacity) Object.assign(sprite.material, { transparent: true, opacity: data.opacity, alphaTest: 0.05 });
  const shadow = createBlobShadow();
  shadow.position.y = 0.02;
  group.add(sprite, shadow);

  const path = (spawn.path ?? []).map(([x, z]) => ({ x: x + 0.5, z: z + 0.5 }));
  const position = new THREE.Vector3(spawn.x + 0.5, 0, spawn.z + 0.5);
  position.y = grid.surfaceHeight(position.x, position.z);
  let target = 0;
  let pause = PAUSE;
  let scripted = null; // cutscenes: { x, z, done } the villager walks to, even while halted

  // One step towards a goal; false once it is reached.
  function walkTowards(goal, dt) {
    const dx = goal.x - position.x;
    const dz = goal.z - position.z;
    const dist = Math.hypot(dx, dz);
    const step = SPEED * dt;
    if (dist <= step) {
      position.x = goal.x;
      position.z = goal.z;
      return false;
    }
    position.x += (dx / dist) * step;
    position.z += (dz / dist) * step;
    animator.setDirection(directionFromVector(dx, dz));
    return true;
  }

  const npc = {
    id,
    data,
    position,
    radius: NPC_RADIUS,
    object: group,
    portraitUrl: data.animal ? characterFacesetUrl(data.animal, 'Animal') : characterFacesetUrl(data.sprite),
    // Cutscenes: walk to the middle of a cell. The promise resolves on arrival.
    walkTo(cell) {
      scripted?.done();
      return new Promise((done) => {
        scripted = { x: cell[0] + 0.5, z: cell[1] + 0.5, done };
      });
    },
    lookAt(point) {
      animator.setDirection(directionFromVector(point.x - position.x, point.z - position.z));
    },
    // halted: true while talking or while the player stands close by.
    update(dt, halted) {
      let moving = false;
      if (scripted) {
        moving = walkTowards(scripted, dt);
        if (!moving) {
          scripted.done();
          scripted = null;
        }
      } else if (!halted && path.length > 1) {
        if (pause > 0) {
          pause -= dt;
        } else {
          moving = walkTowards(path[target], dt);
          if (!moving) {
            target = (target + 1) % path.length;
            pause = PAUSE;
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
