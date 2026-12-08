import { createEnemy } from '../entities/enemy.js';
import { createMossGolem } from '../entities/mossGolem.js';
import { createShadowWolf } from '../entities/shadowWolf.js';
import { createMorvain } from '../entities/morvain.js';
import { createSongPillar } from '../entities/songPillar.js';
import { setFlag } from './flags.js';
import enemyTypes from '../../data/enemies.json';

// Special makers by data.boss (the Liedsäulen are not bosses, but need their own maker too).
const BOSSES = { mossGolem: createMossGolem, shadowWolf: createShadowWolf, morvain: createMorvain, songPillar: createSongPillar };

// Creates the enemies listed in a map, updates them and brings them back after a while.
// onDefeated(enemy): called once when an enemy falls (e.g. to drop its loot).
// Spawn options from the map: respawn: false (stays defeated), group: when every enemy of
// a group is defeated, the flag "besiegt_<group>" is set (e.g. to go on with the story).
export function createEnemyManager({ scene, map, grid, walkability, effects, onDefeated }) {
  const enemies = [];

  function defeated(enemy) {
    onDefeated?.(enemy);
    const { group } = enemy.spawn;
    if (group && enemies.every((e) => e.spawn.group !== group || !e.alive)) setFlag(`besiegt_${group}`);
  }

  // Adds an enemy at a cell, e.g. from the map or called in by a boss.
  function spawn(spawnInfo) {
    const data = enemyTypes[spawnInfo.type];
    if (!data) return console.warn(`Unknown enemy "${spawnInfo.type}"`);
    const make = BOSSES[data.boss] ?? createEnemy;
    const enemy = make({
      type: spawnInfo.type,
      data,
      home: { x: spawnInfo.x, z: spawnInfo.z },
      grid,
      walkability,
      effects,
      onDefeated: defeated,
      onSummon: (type, x, z) => spawn({ type, x, z, respawn: false, summoned: true }),
    });
    enemy.spawn = spawnInfo;
    scene.add(enemy.object);
    enemies.push(enemy);
    return enemy;
  }
  (map.enemies ?? []).forEach(spawn);

  const comesBack = (enemy) => enemy.spawn.respawn !== false;

  return {
    list: enemies,
    spawn,
    update(dt, player) {
      for (const enemy of enemies) {
        if (enemy.alive) {
          enemy.update(dt, player);
        } else if (comesBack(enemy)) {
          enemy.respawnTimer -= dt;
          if (enemy.respawnTimer <= 0) enemy.revive();
        }
      }
    },
    // After a defeat of the hero: enemies that come back stand at home again, a boss heals.
    reviveAll() {
      enemies.filter((e) => comesBack(e) || (e.isBoss && e.alive)).forEach((e) => e.revive());
      for (let i = enemies.length - 1; i >= 0; i--) {
        // Helpers a boss called in are gone again.
        if (enemies[i].spawn.summoned) {
          scene.remove(enemies[i].object);
          enemies.splice(i, 1);
        }
      }
    },
  };
}
