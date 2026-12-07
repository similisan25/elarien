import * as THREE from 'three';
import { createSpriteAnimator, directionFromVector } from './spriteAnimator.js';
import { createBillboard } from './billboard.js';
import { createBlobShadow } from './blobShadow.js';
import { characterSheetUrl } from '../core/characterAssets.js';
import rules from '../../data/combat.json';
import { playSound } from '../core/audio.js';

const RADIUS = 0.3;

// One enemy. Simple behaviour (design.md, section 5):
// roam around home -> notice the player -> chase and attack -> back off briefly.
export function createEnemy({ type, data, home, grid, walkability, effects, onDefeated }) {
  const group = new THREE.Group();
  const animator = createSpriteAnimator(characterSheetUrl(data.sprite, 'Monster'), 4);
  const sprite = createBillboard(animator.texture, 0.9);
  const tint = new THREE.Color(data.tint ?? '#ffffff');
  sprite.material.color.copy(tint);
  const shadow = createBlobShadow(0.7);
  shadow.position.y = 0.02;
  group.add(sprite, shadow);

  const position = new THREE.Vector3();
  const velocity = { x: 0, z: 0 };
  const knockback = { x: 0, z: 0 };
  const enemy = { type, data, position, radius: RADIUS, alive: true, object: group, hit, update, revive };

  let life = data.life;
  let state = 'roam';
  let stateTimer = 0;
  let flashTimer = 0;
  let roamTarget = null;

  function revive() {
    position.set(home.x + 0.5, 0, home.z + 0.5);
    position.y = grid.surfaceHeight(position.x, position.z);
    life = data.life;
    state = 'roam';
    enemy.alive = true;
    group.visible = true;
  }
  revive();

  function hit(damage, push) {
    if (!enemy.alive) return;
    life -= damage;
    flashTimer = 0.15;
    if (damage > 0) playSound('hit', { pitch: 0.1 });
    if (push) {
      const speed = rules.knockbackDistance * 10 * (push.strength ?? 1);
      knockback.x = push.x * speed;
      knockback.z = push.z * speed;
    }
    state = 'stunned';
    stateTimer = 0.3;
    if (life <= 0) {
      enemy.alive = false;
      group.visible = false;
      effects.smoke(position);
      playSound('enemyDefeated', { pitch: 0.1 });
      enemy.respawnTimer = data.respawnTime;
      onDefeated?.(enemy);
    }
  }

  function moveTowards(tx, tz, speed) {
    const dx = tx - position.x;
    const dz = tz - position.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return 0;
    velocity.x = (dx / len) * speed;
    velocity.z = (dz / len) * speed;
    return len;
  }

  function think(dt, player) {
    velocity.x = velocity.z = 0;
    stateTimer -= dt;
    const toPlayer = Math.hypot(player.position.x - position.x, player.position.z - position.z);

    if (state === 'stunned') {
      if (stateTimer <= 0) state = 'chase';
    } else if (state === 'retreat') {
      moveTowards(2 * position.x - player.position.x, 2 * position.z - player.position.z, data.speed);
      if (stateTimer <= 0) state = 'chase';
    } else if (toPlayer < data.detectRange && player.combat.state.life > 0) {
      state = 'chase';
      moveTowards(player.position.x, player.position.z, data.speed);
      if (toPlayer < data.attackRange) {
        player.combat.takeDamage(data.damage, player.position, position);
        state = 'retreat';
        stateTimer = data.retreatTime;
      }
    } else {
      // Roam: walk slowly to random spots near home, with short pauses.
      state = 'roam';
      if (!roamTarget || stateTimer <= 0) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * data.roamRadius;
        roamTarget = { x: home.x + 0.5 + Math.cos(a) * r, z: home.z + 0.5 + Math.sin(a) * r };
        stateTimer = 2 + Math.random() * 2;
      }
      moveTowards(roamTarget.x, roamTarget.z, data.speed * 0.5);
    }
  }

  function update(dt, player) {
    if (!enemy.alive) return;
    think(dt, player);
    const damping = Math.exp(-10 * dt);
    knockback.x *= damping;
    knockback.z *= damping;
    walkability.move(position, (velocity.x + knockback.x) * dt, (velocity.z + knockback.z) * dt, RADIUS);

    const moving = velocity.x !== 0 || velocity.z !== 0;
    if (moving) animator.setDirection(directionFromVector(velocity.x, velocity.z));
    animator.setPose(moving ? 'walk' : 'idle');
    animator.update(dt);

    flashTimer = Math.max(0, flashTimer - dt);
    // Flash bright white when hit.
    if (flashTimer > 0) sprite.material.color.setScalar(4);
    else sprite.material.color.copy(tint);

    const ground = grid.surfaceHeight(position.x, position.z);
    position.y += (ground - position.y) * (1 - Math.exp(-15 * dt));
    // Schemen float a little.
    group.position.set(position.x, position.y + Math.sin(performance.now() / 300 + home.x) * 0.05, position.z);
  }

  return enemy;
}
