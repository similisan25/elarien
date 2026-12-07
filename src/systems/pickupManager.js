import { createPickup, animateCoins, fitPickupToImage } from '../entities/pickup.js';
import { playSound } from '../core/audio.js';

const COLLECT_RANGE = 0.5;
const MAGNET_RANGE = 1.6; // close pickups fly towards the hero
const MAGNET_SPEED = 6;
const HOP_TIME = 0.45; // seconds of the little jump out of a defeated enemy
const LIFETIME = 25; // seconds before an untouched pickup disappears
const BLINK_TIME = 5;

// Rolls what an enemy leaves behind, from its "loot" entry in data/enemies.json.
export function rollLoot(loot) {
  if (!loot) return [];
  const drops = [];
  if (loot.silver && Math.random() < (loot.silverChance ?? 1)) {
    const [min, max] = loot.silver;
    drops.push({ silver: min + Math.floor(Math.random() * (max - min + 1)) });
  }
  for (const entry of loot.items ?? []) {
    if (Math.random() < entry.chance) drops.push({ item: entry.item, count: entry.count ?? 1 });
  }
  return drops;
}

// Things lying around in the world: they hop out of enemies, wait, and are picked up
// when the hero walks over them.
export function createPickupManager({ scene, grid, rewards }) {
  const pickups = [];

  function spawn(position, drops) {
    for (const drop of drops) {
      const pickup = createPickup(drop, position);
      scene.add(pickup.object);
      pickups.push(pickup);
    }
  }

  function removeAt(i) {
    scene.remove(pickups[i].object);
    pickups.splice(i, 1);
  }

  function update(dt, player) {
    animateCoins(dt);
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      fitPickupToImage(p);
      p.age += dt;
      if (p.age > LIFETIME) {
        removeAt(i);
        continue;
      }
      const pos = p.position;
      let lift = 0;
      if (p.age < HOP_TIME) {
        pos.x += p.velocity.x * dt;
        pos.z += p.velocity.z * dt;
        const k = p.age / HOP_TIME;
        lift = Math.sin(k * Math.PI) * 0.6;
      } else if (player && player.combat.state.life > 0 && rewards.canTake(p.drop)) {
        const dx = player.position.x - pos.x;
        const dz = player.position.z - pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < COLLECT_RANGE) {
          rewards.give(p.drop);
          playSound('pickup', { pitch: 0.1 });
          removeAt(i);
          continue;
        }
        if (dist < MAGNET_RANGE) {
          const step = Math.min(dist, MAGNET_SPEED * dt);
          pos.x += (dx / dist) * step;
          pos.z += (dz / dist) * step;
        }
      }
      pos.y = grid.surfaceHeight(pos.x, pos.z);
      p.sprite.position.y = lift + 0.05 + Math.sin(p.age * 4) * 0.04;
      const left = LIFETIME - p.age;
      p.object.visible = left > BLINK_TIME || Math.floor(left * 8) % 2 === 0;
    }
  }

  function clear() {
    while (pickups.length) removeAt(pickups.length - 1);
  }

  // Another area: things left lying around are gone.
  function setGrid(newGrid) {
    clear();
    grid = newGrid;
  }

  return { spawn, update, clear, setGrid, list: pickups };
}
