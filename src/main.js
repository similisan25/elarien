import * as THREE from 'three';
import './ui/menu.css';
import { createRenderer } from './core/renderer.js';
import { createCameraRig } from './core/cameraRig.js';
import { handleResize } from './core/resize.js';
import { characterSheetUrl } from './core/characterAssets.js';
import { createSkyTexture, FOG_COLOR } from './world/sky.js';
import { createLights } from './world/lights.js';
import { createTerrainGrid } from './world/terrainGrid.js';
import { createTerrainMesh } from './world/terrainMesh.js';
import { createWaterMesh } from './world/waterMesh.js';
import { createWalkability } from './world/walkability.js';
import { createTitleCameraPath } from './world/titleCameraPath.js';
import { createPlayer } from './entities/player.js';
import { createEffects } from './entities/effects.js';
import { createEnemyManager } from './systems/enemyManager.js';
import { createNpcManager } from './systems/npcManager.js';
import { endInputFrame, wasPressed } from './core/input.js';
import { endMouseFrame } from './core/mouse.js';
import { showTitleScreen } from './ui/titleScreen.js';
import { showCharacterSelect } from './ui/characterSelect.js';
import { startPetals } from './ui/petals.js';
import { fadeThrough } from './ui/fade.js';
import { createDebugOverlay } from './ui/debugOverlay.js';
import { createDamageNumbers } from './ui/damageNumbers.js';
import { createDialogBox } from './ui/dialogBox.js';
import { createInteractPrompt } from './ui/interactPrompt.js';
import characters from '../data/characters.json';
import weapons from '../data/weapons.json';
import texts from '../data/texts.json';
import testMap from '../maps/test-terrain.json';

// Entry point: builds the world, shows title screen and character choice, runs the game loop.
const renderer = createRenderer();
const scene = new THREE.Scene();
scene.background = createSkyTexture();
scene.fog = new THREE.Fog(FOG_COLOR, 22, 45);

const grid = createTerrainGrid(testMap);
const walkability = createWalkability(grid);
const center = new THREE.Vector3(grid.width / 2, 0, grid.height / 2);
scene.add(createLights(center, Math.max(grid.width, grid.height)));
scene.add(createTerrainMesh(grid));
const water = createWaterMesh(grid);
scene.add(water);

const rig = createCameraRig();
const titlePath = createTitleCameraPath(grid);
titlePath.update(0);
rig.snapTo(titlePath.target);
handleResize(renderer, rig.camera);

const effects = createEffects(scene);
const numbers = createDamageNumbers();
const enemies = createEnemyManager({ scene, map: testMap, grid, walkability, effects });
const npcs = createNpcManager({ scene, map: testMap, grid, dialogBox: createDialogBox() });
const prompt = createInteractPrompt();

let player = null; // created after the character choice
let overlay = null;
let petals = startPetals();

function openTitle() {
  showTitleScreen({ onNewGame: openCharacterSelect });
}

function openCharacterSelect() {
  showCharacterSelect({ onChoose: startGame, onBack: openTitle });
}

function startGame(characterId) {
  fadeThrough(() => {
    petals.stop();
    const character = characters[characterId];
    player = createPlayer({
      sheetUrl: characterSheetUrl(character.sprite),
      stats: character.stats,
      weapon: weapons.odrans_klinge,
      grid,
      walkability,
      start: testMap.start,
      effects,
      numbers,
      onDefeat,
    });
    player.characterId = characterId;
    scene.add(player.object);
    rig.snapTo(player.position);
    const life = player.combat.state;
    overlay = createDebugOverlay(texts.controlsHint, () => `${texts.lifeLabel} ${life.life}/${life.maxLife}`);
  });
}

// Gentle defeat for now: back to the start with full life (saving comes in step 10).
function onDefeat() {
  setTimeout(() => {
    fadeThrough(() => {
      player.respawn(testMap.start);
      enemies.reviveAll();
      rig.snapTo(player.position);
    });
  }, 600);
}

openTitle();

const timer = new THREE.Timer();
renderer.setAnimationLoop((timestamp) => {
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.1);
  const time = timer.getElapsed();
  water.userData.update(dt, time);
  effects.update(dt);
  if (player) {
    // While talking the game stands still.
    if (!npcs.isTalking()) {
      player.update(dt, enemies.list, npcs.list);
      enemies.update(dt, player);
      const partner = player.combat.state.life > 0 ? npcs.nearest(player) : null;
      if (partner && wasPressed('KeyE')) npcs.talk(partner, player);
      prompt.update(npcs.isTalking() ? null : partner?.position, rig.camera);
    } else {
      prompt.update(null, rig.camera);
    }
    npcs.update(dt, player);
    rig.follow(player.position, dt);
    overlay.update(dt);
  } else {
    npcs.update(dt, null);
    titlePath.update(time);
    rig.follow(titlePath.target, dt);
  }
  numbers.update(dt, rig.camera);
  renderer.render(scene, rig.camera);
  endInputFrame();
  endMouseFrame();
});
