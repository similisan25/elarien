import * as THREE from 'three';
import { createStripAnimator } from './spriteAnimator.js';
import { createBillboard } from './billboard.js';
import { createBlobShadow } from './blobShadow.js';
import { characterSheetUrl } from '../core/characterAssets.js';
import { playSound } from '../core/audio.js';

const WARN = new THREE.Color('#ff6a6a'); // crouching: about to leap
const DAZED = new THREE.Color('#fff2a0'); // caught by light

// Graufang, the shadow wolf, boss of act 2 (design.md, section 5). He circles the hero,
// crouches (he trembles: get ready to roll) and leaps. After a leap he is tired for a moment:
// now the sword really hurts him. Every few leaps he vanishes in the fog and comes back
// behind the hero. A light orb finds him in the fog: he is dazed and easy to hit.
// At half life he calls two Schemen and vanishes more often.
export function createShadowWolf({ type, data, home, grid, walkability, effects, onDefeated, onSummon }) {
  const group = new THREE.Group();
  // A dark dog from the animal sprites, seen from the side: mirrored when he runs left.
  const animator = createStripAnimator(characterSheetUrl(data.animal, 'Animal', data.sheet), data.frames);
  const sprite = createBillboard(animator.texture, data.size);
  sprite.material.transparent = true;
  sprite.material.alphaTest = 0.05; // so he can fade into the fog
  const shadow = createBlobShadow(1.3);
  shadow.position.y = 0.02;
  group.add(sprite, shadow);

  const position = new THREE.Vector3();
  const tint = new THREE.Color(data.tint ?? '#ffffff');
  const leapDir = { x: 0, z: 0 };
  let state = 'sleep';
  let timer = 0;
  let clock = 0;
  let flash = 0;
  let fade = 1; // 1 = fully visible, 0 = gone in the fog
  let leaps = 0;
  let side = 1;
  let summoned = false;

  const boss = {
    type, data, position, object: group, radius: 0.8, alive: true, isBoss: true,
    name: data.name, maxLife: data.life, life: data.life, engaged: false, hit, update, revive,
    get hidden() {
      return state === 'hidden';
    },
  };

  function revive() {
    position.set(home.x + 0.5, 0, home.z + 0.5);
    position.y = grid.surfaceHeight(position.x, position.z);
    group.position.copy(position);
    Object.assign(boss, { life: data.life, alive: true, engaged: false });
    group.visible = true;
    state = 'sleep';
    fade = 1;
    leaps = 0;
    summoned = false;
  }
  revive();

  const go = (next, seconds) => {
    state = next;
    timer = seconds;
  };
  const tired = () => state === 'rest' || state === 'dazed';

  // Hidden in the fog only light finds him; tired he takes full damage, else much less.
  function hit(damage, push, source) {
    if (!boss.alive) return 0;
    if (state === 'hidden') {
      if (source !== 'light') return 0;
      fade = 1;
      go('dazed', data.dazeTime);
      effects.burst('light', position, 2, 0.5);
    }
    if (state === 'sleep') go('stalk', data.stalkTime);
    boss.engaged = true;
    const dealt = tired() ? damage : Math.max(1, Math.round(damage * data.armor));
    boss.life -= dealt;
    flash = 0.15;
    playSound('hit', { pitch: 0.1, volume: tired() ? 1 : 0.5 });
    if (!summoned && boss.life <= data.life / 2) {
      summoned = true;
      for (const [dx, dz] of [[-2, 2], [2, 2]]) onSummon?.(data.summons, home.x + dx, home.z + dz);
    }
    if (boss.life <= 0) {
      boss.alive = false;
      group.visible = false;
      for (let i = 0; i < 4; i++) {
        effects.burst('smoke', { x: position.x + (Math.random() - 0.5) * 2, y: position.y, z: position.z + (Math.random() - 0.5) * 2 }, 2, 0.8);
      }
      playSound('enemyDefeated');
      onDefeated?.(boss);
    }
    return dealt;
  }

  // A free spot right behind the hero (or beside him, if a wall is in the way).
  function spotBehind(player) {
    const f = player.getFacing();
    const here = grid.levelAt(Math.floor(player.position.x), Math.floor(player.position.z));
    for (const [ax, az] of [[-f.x, -f.z], [f.z, -f.x], [-f.z, f.x], [f.x, f.z]]) {
      const x = player.position.x + ax * 2.2;
      const z = player.position.z + az * 2.2;
      if (grid.levelAt(Math.floor(x), Math.floor(z)) === here && !grid.isBlocked(Math.floor(x), Math.floor(z))) return { x, z };
    }
    return { x: player.position.x, z: player.position.z + 2 };
  }

  function think(dt, player, dx, dz, dist) {
    const step = (vx, vz, speed) => walkability.move(position, vx * speed * dt, vz * speed * dt, 0.6);
    let moving = false;
    if (state === 'sleep') {
      if (dist < data.wakeRange) go('stalk', data.stalkTime);
      boss.engaged = state !== 'sleep';
    } else if (state === 'stalk') {
      // Circles the hero at a distance, coming a bit closer or going back.
      const toward = (dist - data.stalkDistance) * 0.8;
      step((dx / dist) * toward - (dz / dist) * side, (dz / dist) * toward + (dx / dist) * side, data.speed);
      moving = true;
      if (timer <= 0) go('crouch', data.crouchTime);
    } else if (state === 'crouch') {
      sprite.position.x = Math.sin(clock * 60) * 0.05;
      fade = Math.min(1, fade + dt * 2);
      leapDir.x = dx / dist;
      leapDir.z = dz / dist;
      if (timer <= 0) {
        sprite.position.x = 0;
        playSound('dodge', { pitch: 0.1 });
        go('leap', data.leapTime);
      }
    } else if (state === 'leap') {
      step(leapDir.x, leapDir.z, data.leapSpeed);
      moving = true;
      if (timer <= 0) go('rest', data.restTime);
    } else if (state === 'rest' || state === 'dazed') {
      if (timer <= 0) {
        leaps += 1;
        side = -side;
        const vanishAfter = summoned ? 1 : data.leapsBeforeVanish;
        if (leaps >= vanishAfter) go('vanish', 0.5);
        else go('stalk', data.stalkTime);
      }
    } else if (state === 'vanish') {
      fade = Math.max(0, timer / 0.5);
      if (timer <= 0) {
        effects.smoke(position);
        leaps = 0;
        go('hidden', data.hideTime);
      }
    } else if (state === 'hidden') {
      fade = 0;
      if (timer <= 0) {
        Object.assign(position, spotBehind(player));
        effects.smoke(position);
        fade = 0.45; // half seen: he is about to leap from behind
        go('crouch', data.ambushTime);
      }
    }
    const lookX = state === 'leap' ? leapDir.x : dx;
    if (Math.abs(lookX) > 0.1) sprite.scale.x = Math.sign(lookX) * data.size; // the picture looks right
    return moving;
  }

  function update(dt, player) {
    timer -= dt;
    clock += dt;
    flash = Math.max(0, flash - dt);
    const dx = player.position.x - position.x;
    const dz = player.position.z - position.z;
    const dist = Math.hypot(dx, dz) || 0.01;
    const moving = player.combat.state.life > 0 && think(dt, player, dx, dz, dist);
    animator.update(moving ? dt * 4 : dt); // runs: the legs move faster
    // Touching him hurts, most of all when he leaps.
    if (state !== 'hidden' && state !== 'sleep' && dist < 1.0) {
      player.combat.takeDamage(state === 'leap' ? data.leapDamage : data.damage, player.position, position);
    }
    sprite.material.opacity = fade;
    shadow.visible = fade > 0.3;
    sprite.material.color.copy(tint);
    if (state === 'crouch') sprite.material.color.lerp(WARN, 0.4 + 0.3 * Math.sin(clock * 20));
    if (state === 'dazed') sprite.material.color.lerp(DAZED, 0.5);
    if (flash > 0) sprite.material.color.setScalar(4);
    position.y = grid.surfaceHeight(position.x, position.z);
    group.position.copy(position);
    sprite.position.y = state === 'leap' ? Math.sin((1 - timer / data.leapTime) * Math.PI) * 0.6 : 0;
  }

  return boss;
}
