import { createEnemy } from '../entities/enemy.js';
import enemyTypes from '../../data/enemies.json';

// Creates the enemies listed in a map, updates them and brings them back after a while.
// onDefeated(enemy): called once when an enemy falls (e.g. to drop its loot).
export function createEnemyManager({ scene, map, grid, walkability, effects, onDefeated }) {
  const enemies = (map.enemies ?? []).map((spawn) => {
    const enemy = createEnemy({
      type: spawn.type,
      data: enemyTypes[spawn.type],
      home: { x: spawn.x, z: spawn.z },
      grid,
      walkability,
      effects,
      onDefeated,
    });
    scene.add(enemy.object);
    return enemy;
  });

  return {
    list: enemies,
    update(dt, player) {
      for (const enemy of enemies) {
        if (enemy.alive) {
          enemy.update(dt, player);
        } else {
          enemy.respawnTimer -= dt;
          if (enemy.respawnTimer <= 0) enemy.revive();
        }
      }
    },
    reviveAll() {
      enemies.forEach((enemy) => enemy.revive());
    },
  };
}
