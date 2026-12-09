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
import { createDecorations } from './decorations.js';
import { conditionMet } from '../systems/dialogRunner.js';
import { hasFlag } from '../systems/flags.js';
import { createTriggers } from '../systems/triggers.js';
import { createWindmills } from '../systems/windmills.js';

// One area of the world (design.md, section 10): terrain, water, light, enemies,
// villagers, chests, song stones, exits and triggers of one map. Everything sits in one group,
// so leaving the area removes it all at once (dispose).
// Things with conditions (flag / notFlag) are only built while these hold; villagers check
// them all the time, so they can come and go during a cutscene.
export function createArea({ mapId, scene, effects, rewards, toast, dialogBox, onDefeated, onVisit }) {
  const fullMap = getMap(mapId);
  const present = (list) => list.filter((thing) => conditionMet(thing));
  const map = {
    ...fullMap,
    enemies: present(fullMap.enemies),
    chests: present(fullMap.chests),
    songStones: present(fullMap.songStones),
    decorations: present(fullMap.decorations),
  };
  const night = map.dark || Boolean(map.night && hasFlag(map.night) && !hasFlag(map.nightEnd));
  const fogged = Boolean(map.fogEnd && !hasFlag(map.fogEnd) && (!map.fog || hasFlag(map.fog)));
  if (map.musicAfter && hasFlag(map.musicAfterFlag)) map.music = map.musicAfter;
  if (night && map.nightMusic) map.music = map.nightMusic;
  const root = new THREE.Group();
  const grid = createTerrainGrid(map);
  const walkability = createWalkability(grid);
  const center = new THREE.Vector3(grid.width / 2, 0, grid.height / 2);
  root.add(createLights(center, Math.max(grid.width, grid.height), night, map.mood));
  root.add(createDecorations(map, grid));
  root.add(createTerrainMesh(grid));
  const water = createWaterMesh(grid);
  root.add(water);

  const enemies = createEnemyManager({ scene: root, map, grid, walkability, effects, onDefeated });
  const npcs = createNpcManager({ scene: root, map, grid, dialogBox });
  const chests = createChestManager({ scene: root, map, grid, rewards, toast });
  // Song stones save the game and fill up mana (design.md, sections 6 and 14).
  const songStones = createSongStones({ scene: root, map, grid, onVisit });
  const windmills = createWindmills({ scene: root, map, grid, toast });
  // The first song stone the hero looks at (E) gets a thought about what it does.
  const examine = [{ things: songStones.list, flag: 'liedstein_erklaert', cutscene: 'liedstein_erklaerung' }];
  // Spots of the map (e.g. where Mira's lanterns belong): usable while their conditions hold.
  for (const spot of map.spots ?? []) {
    const position = new THREE.Vector3(spot.x + 0.5, grid.surfaceHeight(spot.x + 0.5, spot.z + 0.5), spot.z + 0.5);
    examine.push({ things: [{ position, radius: 0.4 }], flag: spot.setFlag, cutscene: spot.cutscene, when: spot });
  }
  const interactions = createInteractions({ npcs, chests, others: songStones.list, examine });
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
    night,
    fogged,
    grid,
    walkability,
    water,
    enemies,
    npcs,
    chests,
    songStones,
    windmills,
    // What spells can touch: enemies and windmills.
    spellTargets: () => [...enemies.list, ...windmills.list],
    interactions,
    exits: createExits(map),
    triggers: createTriggers(map),
    titlePath: createTitleCameraPath(grid),
    // The cell where the hero arrives: a named spawn point, else the map's start.
    spawnCell: (name) => map.spawns[name] ?? map.start,
    dispose,
  };
}
