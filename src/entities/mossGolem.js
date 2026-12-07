import * as THREE from 'three';
import { createBillboard } from './billboard.js';
import { createBlobShadow } from './blobShadow.js';
import { loadPixelTexture } from '../world/tileset.js';
import { playSound } from '../core/audio.js';
import idleUrl from '../../assets/ninja-adventure/Actor/Boss/GiantBamboo/Idle.png';
import walkUrl from '../../assets/ninja-adventure/Actor/Boss/GiantBamboo/Walk.png';
import attackUrl from '../../assets/ninja-adventure/Actor/Boss/GiantBamboo/Attack.png';
import hitUrl from '../../assets/ninja-adventure/Actor/Boss/GiantBamboo/Hit.png';

// Animation strips of the boss sprite: frames side by side, 62 x 62 pixels each.
const STRIPS = {
  idle: { url: idleUrl, frames: 6, fps: 6 },
  walk: { url: walkUrl, frames: 12, fps: 10 },
  attack: { url: attackUrl, frames: 5, fps: 0 }, // frames chosen by hand: 0-1 wind up, 1 and 3 glow
  hit: { url: hitUrl, frames: 4, fps: 12 },
};

// Moosgolem, the boss of act 1 (design.md, section 5): walks slowly towards the hero,
// raises his arms and slams the ground. A shock wave rolls outwards: dodge it (space) or
// stand far away. After each slam his glowing top is his weak spot for a moment: only
// then the sword really hurts him. At half life he calls two Pilzlinge.
export function createMossGolem({ type, data, home, grid, walkability, effects, onDefeated, onSummon }) {
  const group = new THREE.Group();
  const textures = Object.fromEntries(
    Object.entries(STRIPS).map(([name, strip]) => {
      const texture = loadPixelTexture(strip.url);
      texture.repeat.set(1 / strip.frames, 1);
      return [name, texture];
    }),
  );
  const sprite = createBillboard(textures.idle, data.size);
  const shadow = createBlobShadow(1.8);
  shadow.position.y = 0.02;
  group.add(sprite, shadow);

  // The shock wave: a flat ring on the ground that grows.
  const wave = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1, 48),
    new THREE.MeshBasicMaterial({ color: '#b8ff7a', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }),
  );
  wave.rotation.x = -Math.PI / 2;
  wave.visible = false;

  const position = new THREE.Vector3();
  const tint = new THREE.Color(data.tint ?? '#ffffff');
  const boss = {
    type, data, position, object: group, radius: 0.9, alive: true, isBoss: true,
    name: data.name, maxLife: data.life, life: data.life, engaged: false, hit, update, revive,
  };
  let state = 'sleep';
  let timer = 0;
  let animTime = 0;
  let flash = 0;
  let waveRadius = -1; // < 0: no wave rolling
  let waveHit = false;
  let summoned = false;

  function revive() {
    position.set(home.x + 0.5, 0, home.z + 0.5);
    position.y = grid.surfaceHeight(position.x, position.z);
    boss.life = data.life;
    boss.alive = true;
    boss.engaged = false;
    group.visible = true;
    state = 'sleep';
    waveRadius = -1;
    wave.visible = false;
    summoned = false;
  }
  revive();

  function show(strip, frame) {
    const info = STRIPS[strip];
    sprite.material.map = textures[strip];
    textures[strip].offset.x = (frame % info.frames) / info.frames;
  }

  // Returns the damage really taken: little, unless the weak spot glows.
  function hit(damage) {
    if (!boss.alive || damage <= 0) return 0;
    const dealt = state === 'weak' ? damage : Math.max(1, Math.round(damage * data.armor));
    boss.life -= dealt;
    flash = 0.15;
    boss.engaged = true;
    if (state === 'sleep') state = 'walk';
    playSound('hit', { pitch: 0.1, volume: state === 'weak' ? 1 : 0.5 });
    if (!summoned && boss.life <= data.life / 2) {
      summoned = true;
      for (const [dx, dz] of [[-2, 1], [2, 1]]) onSummon?.(data.summons, home.x + dx, home.z + dz);
    }
    if (boss.life <= 0) {
      boss.alive = false;
      group.visible = false;
      wave.visible = false;
      for (let i = 0; i < 4; i++) {
        effects.burst('smoke', { x: position.x + (Math.random() - 0.5) * 2, y: position.y, z: position.z + (Math.random() - 0.5) * 2 }, 2.2, 0.8);
      }
      playSound('enemyDefeated');
      onDefeated?.(boss);
    }
    return dealt;
  }

  function update(dt, player) {
    if (!wave.parent) group.parent?.add(wave); // the wave lies on the ground, not on the boss
    timer -= dt;
    animTime += dt;
    flash = Math.max(0, flash - dt);
    const dx = player.position.x - position.x;
    const dz = player.position.z - position.z;
    const dist = Math.hypot(dx, dz);
    const heroUp = player.combat.state.life > 0;

    if (state === 'sleep') {
      show('idle', Math.floor(animTime * STRIPS.idle.fps));
      if (heroUp && dist < data.wakeRange) {
        state = 'walk';
        boss.engaged = true;
      }
    } else if (state === 'walk') {
      show('walk', Math.floor(animTime * STRIPS.walk.fps));
      if (heroUp && dist > data.slamRange) {
        walkability.move(position, (dx / dist) * data.speed * dt, (dz / dist) * data.speed * dt, 0.8);
      } else if (heroUp && timer <= 0) {
        state = 'windup';
        timer = data.windupTime;
      }
    } else if (state === 'windup') {
      show('attack', timer > data.windupTime / 2 ? 0 : 1);
      sprite.position.x = Math.sin(animTime * 60) * 0.05; // trembling before the slam
      if (timer <= 0) {
        sprite.position.x = 0;
        state = 'weak';
        timer = data.weakTime;
        waveRadius = 0.5;
        waveHit = false;
        playSound('slam');
      }
    } else if (state === 'weak') {
      show('attack', Math.floor(animTime * 4) % 2 ? 1 : 3); // glowing top: hit now!
      if (timer <= 0) {
        state = 'walk';
        timer = data.restTime;
      }
    }

    // The rolling shock wave hurts the hero once if it passes under him (a dodge roll saves him).
    if (waveRadius >= 0) {
      waveRadius += data.waveSpeed * dt;
      wave.visible = true;
      wave.scale.setScalar(waveRadius);
      wave.position.set(position.x, position.y + 0.05, position.z);
      wave.material.opacity = 0.7 * (1 - waveRadius / data.waveRange);
      if (!waveHit && Math.abs(dist - waveRadius) < 0.4) {
        waveHit = player.combat.takeDamage(data.waveDamage, player.position, position);
      }
      if (waveRadius > data.waveRange) {
        waveRadius = -1;
        wave.visible = false;
      }
    }
    // Walking into him hurts too.
    if (heroUp && dist < 1.1) player.combat.takeDamage(data.damage, player.position, position);

    sprite.material.color.copy(tint);
    if (flash > 0) sprite.material.color.setScalar(4);
    position.y = grid.surfaceHeight(position.x, position.z);
    group.position.copy(position);
  }

  return boss;
}
