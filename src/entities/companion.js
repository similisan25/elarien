import * as THREE from 'three';
import { createSpriteAnimator, directionFromVector } from './spriteAnimator.js';
import { createBillboard } from './billboard.js';
import { createBlobShadow } from './blobShadow.js';
import { characterSheetUrl, characterFacesetUrl } from '../core/characterAssets.js';
import { hasFlag, setFlag } from '../systems/flags.js';
import npcTypes from '../../data/npcs.json';

const FOLLOW_DISTANCE = 1.4; // he stays this close behind the hero
const TELEPORT_DISTANCE = 8; // too far behind (e.g. after a door): he simply appears
const FLOAT = 0.35;
const IDLE_TIME = 25; // seconds of standing still before Fipp gets impatient

// Fipp, the little forest spirit (story.md): once freed (flag "fipp_befreit") he floats
// after the hero everywhere and can speak in cutscenes (actor "fipp"). When the hero stands
// still for a long time, he says something cheeky (a secret: flag "fipp_gewartet").
export function createCompanion({ scene, toast }) {
  const data = npcTypes.fipp;
  const group = new THREE.Group();
  const animator = createSpriteAnimator(characterSheetUrl(data.sprite));
  const sprite = createBillboard(animator.texture);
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

  // paused: in a dialog, menu or cutscene; that is not waiting.
  function watchIdle(dt, player, paused) {
    const moved = lastHero.distanceToSquared(player.position) > 1e-6;
    lastHero.copy(player.position);
    idle = paused || moved ? 0 : idle + dt;
    if (idle < IDLE_TIME) return;
    idle = 0;
    toast.show(`${data.name}: «${data.idleLines[lineIndex % data.idleLines.length]}»`);
    lineIndex += 1;
    setFlag('fipp_gewartet');
  }

  function placeNear(player) {
    position.set(player.position.x - 0.8, player.position.y, player.position.z + 0.6);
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
    id: 'fipp',
    data,
    position,
    object: group,
    portraitUrl: characterFacesetUrl(data.sprite),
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
      const present = hasFlag('fipp_befreit') && Boolean(player);
      if (present && !companion.present) placeNear(player);
      companion.present = present;
      group.visible = present;
      if (!present || !grid) return;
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
        const speed = dist > 3 ? 6 : 3.5;
        moving = moveTowards(player.position, speed, dt, FOLLOW_DISTANCE);
      }
      animator.setPose(moving ? 'walk' : 'idle');
      animator.update(dt);
      const ground = grid.surfaceHeight(position.x, position.z);
      position.y += (ground - position.y) * (1 - Math.exp(-10 * dt));
      group.position.copy(position);
      sprite.position.y = FLOAT + Math.sin(time * 3) * 0.08;
    },
  };
  return companion;
}
