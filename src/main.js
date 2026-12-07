import * as THREE from 'three';
import { createRenderer } from './core/renderer.js';
import { createCameraRig } from './core/cameraRig.js';
import { handleResize } from './core/resize.js';
import { createSkyTexture, FOG_COLOR } from './world/sky.js';
import { createLights } from './world/lights.js';
import { createTerrainGrid } from './world/terrainGrid.js';
import { createTerrainMesh } from './world/terrainMesh.js';
import { createWaterMesh } from './world/waterMesh.js';
import { createWalkability } from './world/walkability.js';
import { createPlayer } from './entities/player.js';
import { createDebugOverlay } from './ui/debugOverlay.js';
import testMap from '../maps/test-terrain.json';
// Placeholder look until the character choice (Ana/Simon) in step 4.
import playerSheetUrl from '../assets/ninja-adventure/Actor/Character/Boy/SpriteSheet.png';

// Entry point: builds the test terrain with the player and runs the game loop.
const renderer = createRenderer();
const scene = new THREE.Scene();
scene.background = createSkyTexture();
scene.fog = new THREE.Fog(FOG_COLOR, 22, 45);

const grid = createTerrainGrid(testMap);
const center = new THREE.Vector3(grid.width / 2, 0, grid.height / 2);
scene.add(createLights(center, Math.max(grid.width, grid.height)));
scene.add(createTerrainMesh(grid));
const water = createWaterMesh(grid);
scene.add(water);

const player = createPlayer({
  sheetUrl: playerSheetUrl,
  grid,
  walkability: createWalkability(grid),
  start: testMap.start,
});
scene.add(player.object);

const rig = createCameraRig();
rig.snapTo(player.position);
handleResize(renderer, rig.camera);

const overlay = createDebugOverlay('WASD: laufen');

const timer = new THREE.Timer();
renderer.setAnimationLoop((timestamp) => {
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.1);
  const time = timer.getElapsed();
  player.update(dt);
  water.userData.update(dt, time);
  rig.follow(player.position, dt);
  overlay.update(dt);
  renderer.render(scene, rig.camera);
});
