import * as THREE from 'three';
import { createSpriteAnimator, directionFromVector } from './spriteAnimator.js';
import { createBillboard } from './billboard.js';
import { createBlobShadow } from './blobShadow.js';
import { characterSheetUrl, characterFacesetUrl } from '../core/characterAssets.js';
import { hasFlag, setFlag } from '../systems/flags.js';
import npcTypes from '../../data/npcs.json';

const TELEPORT_DISTANCE = 8; // too far behind (e.g. after a door): he simply appears
const IDLE_TIME = 25; // seconds of standing still before Fipp gets impatient

// A friend who follows the hero everywhere once the flag "joinFlag" (data/npcs.json) is set
// and can speak in cutscenes (actor = his id): Fipp, the little forest spirit (story.md),
// floats after the hero; Aurin, the young dragon, walks. When the hero stands still for a
// long time, Fipp says something cheeky ("idleLines"; a secret: flag "idleFlag").
export function createCompanion({ scene, toast, id }) {
  const data = npcTypes[id];
  const folder = data.folder ?? 'Character';
  const followDistance = data.followDistance ?? 1.4;
  const group = new THREE.Group();
  let animator = createSpriteAnimator(characterSheetUrl(data.sprite, folder), folder === 'Monster' ? 4 : 7);
  const sprite = createBillboard(animator.texture);
  let golden = false;
  const shadow = createBlobShadow(0.6);
  group.add(sprite, shadow);
  group.visible = false;
  scene.add(group);

  const position = new THREE.Vector3();
  let grid = null;
  let time = 0;
  let scripted = null;
  let idle = 0;
  let lineIndex = 0;
  const lastHero = new THREE.Vector3();
  const slot = new THREE.Vector3();
  const slotSide = Math.sign(data.side ?? -1) * followDistance * 0.8; // left or right of the hero
  let catchingUp = false;

  // paused: in a dialog, menu or cutscene; that is not waiting.
  function watchIdle(dt, player, paused) {
    const moved = lastHero.distanceToSquared(player.position) > 1e-6;
    lastHero.copy(player.position);
    idle = paused || moved ? 0 : idle + dt;
    if (idle < IDLE_TIME || !data.idleLines) return;
    idle = 0;
    toast.show(`${data.name}: «${data.idleLines[lineIndex % data.idleLines.length]}»`);
    lineIndex += 1;
    setFlag(data.idleFlag);
  }

  function placeNear(player) {
    position.set(player.position.x + slotSide, player.position.y, player.position.z - 0.35);
  }

  // One step towards a point; false once there.
  function moveTowards(goal, speed, dt, stopAt = 0) {
    const dx = goal.x - position.x;
    const dz = goal.z - position.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= stopAt + speed * dt) return false;
    position.x += (dx / dist) * speed * dt;
    position.z += (dz / dist) * speed * dt;
    animator.setDirection(directionFromVector(dx, dz));
    return true;
  }

  const companion = {
    id,
    data,
    position,
    object: group,
    portraitUrl: characterFacesetUrl(data.sprite, folder),
    present: false,
    // A new area: Fipp arrives next to the hero.
    enterWorld(newGrid, player) {
      grid = newGrid;
      if (player) placeNear(player);
    },
    walkTo(cell) {
      scripted?.done();
      return new Promise((done) => {
        scripted = { x: cell[0] + 0.5, z: cell[1] + 0.5, done };
      });
    },
    lookAt(point) {
      animator.setDirection(directionFromVector(point.x - position.x, point.z - position.z));
    },
    update(dt, player, paused) {
      const present = hasFlag(data.joinFlag) && Boolean(player);
      if (present && !companion.present) placeNear(player);
      companion.present = present;
      group.visible = present;
      if (!present || !grid) return;
      // Aurin grows when she takes in a song (flag "grownFlag").
      const size = data.grownFlag && hasFlag(data.grownFlag) ? data.grownSize : 1;
      // All five dragon statues found (flags "goldFlags"): Aurin turns golden ("goldSprite").
      if (!golden && data.goldFlags?.every(hasFlag)) {
        golden = true;
        animator = createSpriteAnimator(characterSheetUrl(data.goldSprite, folder), folder === 'Monster' ? 4 : 7);
        sprite.material.map = animator.texture;
        if (data.goldText) toast?.show(data.goldText);
      }
      sprite.scale.set(size, size, 1);
      time += dt;
      watchIdle(dt, player, paused);
      let moving = false;
      if (scripted) {
        moving = moveTowards(scripted, 2.5, dt);
        if (!moving) {
          scripted.done();
          scripted = null;
        }
      } else {
        const dist = position.distanceTo(player.position);
        if (dist > TELEPORT_DISTANCE) placeNear(player);
        // A spot beside the hero and a little behind (further from the camera), so the
        // companion never stands in front of the hero. Moves only once the spot is a bit away.
        slot.set(player.position.x + slotSide, 0, player.position.z - 0.35);
        const fromSlot = Math.hypot(slot.x - position.x, slot.z - position.z);
        if (fromSlot > 1) catchingUp = true;
        const speed = dist > 3 ? 6 : 3.5;
        moving = catchingUp && moveTowards(slot, speed, dt, 0.15);
        if (!moving) catchingUp = false;
      }
      animator.setPose(moving ? 'walk' : 'idle');
      animator.update(dt);
      const ground = grid.surfaceHeight(position.x, position.z);
      position.y += (ground - position.y) * (1 - Math.exp(-10 * dt));
      group.position.copy(position);
      const float = data.float ?? 0.35;
      sprite.position.y = float > 0 ? float + Math.sin(time * 3) * 0.08 : 0;
    },
  };
  return companion;
}
