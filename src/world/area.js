import * as THREE from 'three';
import { createLights } from './lights.js';
import { createTerrainGrid } from './terrainGrid.js';
import { createTerrainMesh } from './terrainMesh.js';
import { createWaterMesh } from './waterMesh.js';
import { createWalkability } from './walkability.js';
import { createTitleCameraPath } from './titleCameraPath.js';
import { getMap } from './maps.js';
import { createEnemyManager } from '../systems/enemyManager.js';
import { createNpcManager } from '../systems/npcManager.js';
import { createChestManager } from '../systems/chestManager.js';
import { createSongStones } from '../systems/songStones.js';
import { createInteractions } from '../systems/interactions.js';
import { createExits } from '../systems/exits.js';
import { createTriggers } from '../systems/triggers.js';

// One area of the world (design.md, section 10): terrain, water, light, enemies,
// villagers, chests, song stones, exits and triggers of one map. Everything sits in one group,
// so leaving the area removes it all at once (dispose).
export function createArea({ mapId, scene, effects, rewards, toast, dialogBox, onDefeated, onVisit }) {
  const map = getMap(mapId);
  const root = new THREE.Group();
  const grid = createTerrainGrid(map);
  const walkability = createWalkability(grid);
  const center = new THREE.Vector3(grid.width / 2, 0, grid.height / 2);
  root.add(createLights(center, Math.max(grid.width, grid.height)));
  root.add(createTerrainMesh(grid));
  const water = createWaterMesh(grid);
  root.add(water);

  const enemies = createEnemyManager({ scene: root, map, grid, walkability, effects, onDefeated });
  const npcs = createNpcManager({ scene: root, map, grid, dialogBox });
  const chests = createChestManager({ scene: root, map, grid, rewards, toast });
  // Song stones save the game and fill up mana (design.md, sections 6 and 14).
  const songStones = createSongStones({ scene: root, map, grid, onVisit });
  const interactions = createInteractions({ npcs, chests, others: songStones.list });
  scene.add(root);

  // Frees the terrain models on the graphics card and takes the area out of the scene.
  function dispose() {
    scene.remove(root);
    root.traverse((thing) => {
      if (thing.isMesh) thing.geometry.dispose();
    });
  }

  return {
    id: mapId,
    map,
    grid,
    walkability,
    water,
    enemies,
    npcs,
    chests,
    songStones,
    interactions,
    exits: createExits(map),
    triggers: createTriggers(map),
    titlePath: createTitleCameraPath(grid),
    // The cell where the hero arrives: a named spawn point, else the map's start.
    spawnCell: (name) => map.spawns[name] ?? map.start,
    dispose,
  };
}
