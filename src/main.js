import * as THREE from 'three';
import { createRenderer } from './core/renderer.js';
import { createCamera } from './core/camera.js';
import { handleResize } from './core/resize.js';
import { createSkyTexture, FOG_COLOR } from './world/sky.js';
import { createLights } from './world/lights.js';
import { createTestTerrain, PLATEAU_CENTER } from './world/testTerrain.js';
import { createTestCube } from './world/testCube.js';

// Entry point: builds the step-1 test scene and runs the game loop.
const renderer = createRenderer();
const scene = new THREE.Scene();
scene.background = createSkyTexture();
scene.fog = new THREE.Fog(FOG_COLOR, 20, 40);

const camera = createCamera(new THREE.Vector3(0, 0, 1));
handleResize(renderer, camera);

scene.add(createLights());
scene.add(createTestTerrain());

const cube = createTestCube(PLATEAU_CENTER);
scene.add(cube);

const timer = new THREE.Timer();
renderer.setAnimationLoop((timestamp) => {
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.1);
  cube.userData.update(dt, timer.getElapsed());
  renderer.render(scene, camera);
});
