import * as THREE from 'three';
import { loadPixelTexture } from '../world/tileset.js';
import { playSound } from '../core/audio.js';
import fireballUrl from '../../assets/ninja-adventure/FX/Projectile/Fireball.png';

const FRAMES = 4; // Fireball.png: 4 pictures of 16 x 16 pixels

// Drachenfeuer (data/spells.json, kind "dragon"): while the left mouse button is held,
// Aurin spits fireballs towards the mouse. fire: the fire block of data/flight.json.
export function createDragonFire({ scene, fire, flightSpeed, hazards, bursts }) {
  const base = loadPixelTexture(fireballUrl);
  const balls = [];
  let cooldown = 0;

  function remove(i) {
    scene.remove(balls[i].sprite);
    balls[i].sprite.material.dispose();
    balls[i].texture.dispose();
    balls.splice(i, 1);
  }

  return {
    // from: Aurin's mouth, aim: the point under the mouse (both in the flight plane).
    update(dt, shooting, from, aim) {
      cooldown -= dt;
      if (shooting && cooldown <= 0) {
        cooldown = fire.cooldown;
        const dx = aim.x - from.x;
        const dy = aim.y - from.y;
        const len = Math.hypot(dx, dy) || 1;
        const texture = base.clone();
        texture.repeat.set(1 / FRAMES, 1);
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, alphaTest: 0.1 }));
        sprite.scale.setScalar(1.3);
        sprite.material.rotation = Math.atan2(dy, dx);
        scene.add(sprite);
        // Fire flies forward with the flight, so it never falls behind.
        balls.push({ sprite, texture, x: from.x, y: from.y, vx: (dx / len) * fire.speed + flightSpeed, vy: (dy / len) * fire.speed, way: 0, t: 0 });
        playSound('fire', { pitch: 0.15 });
      }
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        b.t += dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.way += fire.speed * dt;
        b.texture.offset.x = (Math.floor(b.t * 12) % FRAMES) / FRAMES;
        b.sprite.position.set(b.x, b.y, 0.2);
        if (hazards.burn(b.x, b.y, fire.damage)) {
          bursts.boom(b.x, b.y);
          playSound('boom', { pitch: 0.15, volume: 0.6 });
          remove(i);
        } else if (b.way > fire.range) remove(i);
      }
    },
    clear() {
      while (balls.length) remove(balls.length - 1);
    },
  };
}
