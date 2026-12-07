import * as THREE from 'three';
import { moveDirection, wasPressed } from '../core/input.js';
import { wasClicked } from '../core/mouse.js';
import { createSpriteAnimator, directionFromVector } from './spriteAnimator.js';
import { createBillboard } from './billboard.js';
import { createBlobShadow } from './blobShadow.js';
import { createChargeBar } from './chargeBar.js';
import { createPlayerCombat } from '../systems/playerCombat.js';

const SPEED = 4; // world units per second (design.md, section 4)
const RADIUS = 0.3; // size of the character for collisions
// The player character: sprite, WASD movement, sword attack (left click), dodge roll (space).
// Like Secret of Mana, the sword always swings in the direction the hero is facing.
export function createPlayer({ sheetUrl, stats, getWeapon, grid, walkability, start, effects, numbers, onDefeat }) {
  let world = { grid, walkability }; // the area the hero walks in (changes at area exits)
  const group = new THREE.Group();
  const animator = createSpriteAnimator(sheetUrl);
  const sprite = createBillboard(animator.texture);
  const shadow = createBlobShadow();
  shadow.position.y = 0.02;
  const chargeBar = createChargeBar();
  group.add(sprite, shadow, chargeBar.object);

  const combat = createPlayerCombat({ stats, getWeapon, effects, numbers, onDefeat });
  const position = new THREE.Vector3();
  let facing = { x: 0, z: 1 };

  function placeAt(cell) {
    position.set(cell[0] + 0.5, 0, cell[1] + 0.5);
    position.y = world.grid.surfaceHeight(position.x, position.z);
  }
  placeAt(start);

  // blockers: villagers the player cannot walk through.
  function update(dt, enemies, blockers = []) {
    combat.update(dt);
    const s = combat.state;
    const dir = moveDirection();
    const moving = dir.x !== 0 || dir.z !== 0;
    if (moving && !combat.busy()) facing = { x: dir.x, z: dir.z };

    if (wasClicked(0)) combat.attack(position, facing.x, facing.z, enemies);
    if (wasPressed('Space')) combat.dodge(facing.x, facing.z);

    let vx = s.knockback.x;
    let vz = s.knockback.z;
    if (s.dodgeTimer > 0) {
      vx += s.dodgeDir.x * combat.dodgeSpeed;
      vz += s.dodgeDir.z * combat.dodgeSpeed;
    } else if (s.attackTimer === 0 && moving) {
      vx += dir.x * SPEED;
      vz += dir.z * SPEED;
    }
    world.walkability.move(position, vx * dt, vz * dt, RADIUS, blockers);

    animator.setDirection(directionFromVector(facing.x, facing.z));
    if (s.dodgeTimer > 0) animator.setPose('dodge');
    else if (s.attackTimer > 0) animator.setPose('attack');
    else animator.setPose(moving ? 'walk' : 'idle');
    animator.update(dt);

    // Blink while invulnerable after a hit.
    sprite.visible = s.hurtTimer === 0 || Math.floor(s.hurtTimer * 15) % 2 === 0;
    chargeBar.set(s.charge);

    // Step smoothly up and down height levels instead of jumping.
    const ground = world.grid.surfaceHeight(position.x, position.z);
    position.y += (ground - position.y) * (1 - Math.exp(-15 * dt));
    group.position.copy(position);
  }

  // Turn towards a point (e.g. the villager you talk to).
  function lookAt(point) {
    const dx = point.x - position.x;
    const dz = point.z - position.z;
    const len = Math.hypot(dx, dz) || 1;
    facing = { x: dx / len, z: dz / len };
    animator.setDirection(directionFromVector(facing.x, facing.z));
    animator.setPose('idle');
    animator.update(0);
  }

  // Moves the hero into another area, standing on the given cell.
  function enterWorld(newGrid, newWalkability, cell) {
    world = { grid: newGrid, walkability: newWalkability };
    placeAt(cell);
    group.position.copy(position);
  }

  function respawn(cell) {
    placeAt(cell);
    combat.reset();
  }

  // Cherry blossom petal: stand up again on the spot.
  function revive() {
    combat.revive(position);
  }

  return { object: group, position, combat, update, respawn, revive, enterWorld, lookAt, getFacing: () => facing };
}
