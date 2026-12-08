import * as THREE from 'three';
import { createSpriteAnimator, directionFromVector } from './spriteAnimator.js';
import { createBillboard } from './billboard.js';
import { createBlobShadow } from './blobShadow.js';
import { createFogOrbs } from './fogOrbs.js';
import { characterSheetUrl } from '../core/characterAssets.js';
import { hasFlag, setFlag } from '../systems/flags.js';
import { playSound } from '../core/audio.js';

const WARN = new THREE.Color('#ff6a6a'); // winding up a sword strike
const CAST = new THREE.Color('#b890ff'); // the crown gathers fog
const SHIELD = new THREE.Color('#d8d0ff'); // the crown protects him

// Morvain, the Silent Lord, the last fight (design.md, section 5).
// Phase 1: sword fight. He walks up, winds up (red) and lunges; after a strike he is open.
// Phase 2 (below data.phase2 of his life): he keeps his distance and the crown throws fog
// orbs, now and then a whole ring of them. He calls two Schemen once.
// Phase 3 (below data.phase3): the crown shields him, the sword does nothing. He sets
// data.weakFlag; the map starts a cutscene and the Liedsäulen wake up. Once the song has
// been played the cutscene sets data.endFlag and rebuilds the hall without him.
export function createMorvain({ type, data, home, grid, walkability, effects, onSummon }) {
  const group = new THREE.Group();
  const animator = createSpriteAnimator(characterSheetUrl(data.sprite));
  const sprite = createBillboard(animator.texture, data.size);
  const shadow = createBlobShadow(1.1);
  shadow.position.y = 0.02;
  group.add(sprite, shadow);

  const position = new THREE.Vector3();
  const tint = new THREE.Color(data.tint ?? '#ffffff');
  const orbs = createFogOrbs({ group, grid, data });
  const lunge = { x: 0, z: 0 };
  let state = 'sleep';
  let timer = 0;
  let clock = 0;
  let flash = 0;
  let phase = 1;
  let casts = 0;
  let castTimer = 0;
  let stuck = 0; // seconds without getting anywhere
  let detour = 0; // seconds of stepping sideways
  let side = 1;
  let summoned = false;

  const boss = {
    type, data, position, object: group, radius: 0.6, alive: true, isBoss: true, hidden: false,
    name: data.name, maxLife: data.life, life: data.life, engaged: false, hit, update, revive,
  };

  const go = (next, seconds) => {
    state = next;
    timer = seconds;
  };

  function revive() {
    position.set(home.x + 0.5, 0, home.z + 0.5);
    position.y = grid.surfaceHeight(position.x, position.z);
    group.position.copy(position);
    orbs.clear();
    // Once the pillars are awake, a new try starts right there (the hero keeps the progress).
    phase = hasFlag(data.weakFlag) ? 3 : 1;
    boss.life = phase === 3 ? Math.ceil(data.life * data.phase3) : data.life;
    Object.assign(boss, { alive: true, engaged: false });
    group.visible = true;
    summoned = phase === 3;
    go('sleep', 0);
  }
  revive();

  function enterPhase(next) {
    phase = next;
    effects.burst('smoke', position, 2.6, 0.8);
    playSound('slam', { volume: 0.6 });
    if (phase === 2 && !summoned) {
      summoned = true;
      for (const [dx, dz] of [[-3, 1], [3, 1]]) onSummon?.(data.summons, home.x + dx, home.z + dz);
    }
    if (phase === 3) {
      boss.life = Math.ceil(data.life * data.phase3);
      setFlag(data.weakFlag);
    }
    go('rest', 0.8);
  }

  function hit(damage) {
    if (!boss.alive) return 0;
    boss.engaged = true;
    if (state === 'sleep') go('walk', 0);
    if (phase === 3) {
      flash = -0.25; // the shield shimmers
      playSound('block', { pitch: 0.05 });
      return 0;
    }
    const open = state === 'rest';
    const dealt = open ? damage : Math.max(1, Math.round(damage * data.armor));
    boss.life -= dealt;
    flash = 0.15;
    playSound('hit', { pitch: 0.1, volume: open ? 1 : 0.6 });
    if (phase === 1 && boss.life <= data.life * data.phase2) enterPhase(2);
    else if (phase === 2 && boss.life <= data.life * data.phase3) enterPhase(3);
    return dealt;
  }

  // Phase 1: walk up, wind up, lunge, rest.
  function sword(dt, dx, dz, dist, step) {
    if (state === 'walk') {
      if (dist > data.reach) step(dx / dist, dz / dist, data.speed);
      else go('windup', data.windupTime);
    } else if (state === 'windup' && timer <= 0) {
      Object.assign(lunge, { x: dx / dist, z: dz / dist });
      playSound('swing', { pitch: 0.1 });
      go('lunge', data.lungeTime);
    } else if (state === 'lunge') {
      step(lunge.x, lunge.z, data.lungeSpeed);
      if (timer <= 0) go('rest', data.restTime);
    } else if (state === 'rest' && timer <= 0) {
      go('walk', 0);
    }
    return state === 'walk' || state === 'lunge';
  }

  // Phases 2 and 3: circle at a distance, then the crown throws fog.
  function crown(dt, dx, dz, dist, step) {
    if (state === 'cast') {
      if (timer > 0) return false;
      casts += 1;
      side = -side;
      const ring = phase === 3 || casts % 3 === 0;
      orbs.shoot(position, dx / dist, dz / dist, ring ? data.ringOrbs : 3, ring);
      playSound('cast', { pitch: 0.1 });
      castTimer = phase === 3 ? data.castEvery * 1.6 : data.castEvery;
      go('rest', phase === 3 ? 0.4 : data.restTime);
      return false;
    }
    if (state === 'rest' && timer > 0) return false;
    state = 'walk';
    const toward = (dist - data.keepAway) * 0.6;
    step((dx / dist) * toward - (dz / dist) * side * 0.7, (dz / dist) * toward + (dx / dist) * side * 0.7, data.speed);
    castTimer -= dt;
    if (castTimer <= 0) go('cast', data.castTime);
    return true;
  }

  function update(dt, player) {
    if (hasFlag(data.endFlag)) return;
    timer -= dt;
    clock += dt;
    flash = flash > 0 ? Math.max(0, flash - dt) : Math.min(0, flash + dt);
    const dx = player.position.x - position.x;
    const dz = player.position.z - position.z;
    const dist = Math.hypot(dx, dz) || 0.01;
    const step = (vx, vz, speed) => {
      // Stuck at a pillar? Then he steps sideways for a moment to get round it.
      if (detour > 0) [vx, vz] = [vx * 0.3 - vz * side, vz * 0.3 + vx * side];
      const before = position.clone();
      walkability.move(position, vx * speed * dt, vz * speed * dt, 0.5);
      stuck = position.distanceTo(before) < speed * dt * 0.3 ? stuck + dt : 0;
      if (stuck > 0.25 && detour <= 0) detour = 0.7;
    };
    detour -= dt;
    const heroUp = player.combat.state.life > 0;
    const called = data.wakeFlag && hasFlag(data.wakeFlag); // after his first words he comes
    if (state === 'sleep' && (dist < data.wakeRange || boss.engaged || called)) go('walk', 0);
    boss.engaged = state !== 'sleep';
    let moving = false;
    if (heroUp && state !== 'sleep') moving = phase === 1 ? sword(dt, dx, dz, dist, step) : crown(dt, dx, dz, dist, step);
    orbs.update(dt, player);

    // Touching him hurts, a lunge most of all.
    if (state !== 'sleep' && dist < 0.9) {
      player.combat.takeDamage(state === 'lunge' ? data.lungeDamage : data.damage, player.position, position);
    }
    const look = state === 'lunge' ? lunge : { x: dx, z: dz };
    animator.setDirection(directionFromVector(look.x, look.z));
    animator.setPose(state === 'windup' || state === 'lunge' || state === 'cast' ? 'attack' : moving ? 'walk' : 'idle');
    animator.update(dt);
    sprite.material.color.copy(tint);
    if (state === 'windup') sprite.material.color.lerp(WARN, 0.4 + 0.3 * Math.sin(clock * 20));
    if (state === 'cast') sprite.material.color.lerp(CAST, 0.6);
    if (phase === 3) sprite.material.color.lerp(SHIELD, 0.25 + 0.15 * Math.sin(clock * 3) - flash * 2);
    if (flash > 0) sprite.material.color.setScalar(4);
    position.y = grid.surfaceHeight(position.x, position.z);
    group.position.copy(position);
    sprite.position.y = phase === 3 ? 0.25 + Math.sin(clock * 2) * 0.1 : 0; // the crown lifts him
  }

  return boss;
}
