import * as THREE from 'three';
import { createRenderer } from './core/renderer.js';
import { createCameraRig } from './core/cameraRig.js';
import { handleResize } from './core/resize.js';
import { createSkyTexture, FOG_COLOR } from './world/sky.js';
import { createLights } from './world/lights.js';
import { createTerrainGrid } from './world/terrainGrid.js';
import { createTerrainMesh } from './world/terrainMesh.js';
import { createWaterMesh } from './world/waterMesh.js';
import { createDebugMarker } from './world/debugMarker.js';
import { createDebugOverlay } from './ui/debugOverlay.js';
import testMap from '../maps/test-terrain.json';

// Entry point: builds the step-2 test terrain and runs the game loop.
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

const marker = createDebugMarker(grid, testMap.start);
scene.add(marker.mesh);

const rig = createCameraRig();
rig.snapTo(marker.position);
handleResize(renderer, rig.camera);

const overlay = createDebugOverlay('WASD: Markierung bewegen');

const timer = new THREE.Timer();
renderer.setAnimationLoop((timestamp) => {
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.1);
  const time = timer.getElapsed();
  marker.update(dt, time);
  water.userData.update(dt, time);
  rig.follow(marker.position, dt);
  overlay.update(dt);
  renderer.render(scene, rig.camera);
});
