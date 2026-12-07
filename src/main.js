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
import { createChestManager } from './systems/chestManager.js';
import { createPickupManager, rollLoot } from './systems/pickupManager.js';
import { createInventory } from './systems/inventory.js';
import { createSpellbook } from './systems/spellbook.js';
import { createMagic } from './systems/magic.js';
import { createRewards } from './systems/rewards.js';
import { createInteractions } from './systems/interactions.js';
import { hooks } from './systems/dialogRunner.js';
import { endInputFrame, wasPressed } from './core/input.js';
import { endMouseFrame, wasClicked } from './core/mouse.js';
import { showTitleScreen } from './ui/titleScreen.js';
import { showCharacterSelect } from './ui/characterSelect.js';
import { startPetals } from './ui/petals.js';
import { fadeThrough } from './ui/fade.js';
import { createDebugOverlay } from './ui/debugOverlay.js';
import { createDamageNumbers } from './ui/damageNumbers.js';
import { createDialogBox } from './ui/dialogBox.js';
import { createInteractPrompt } from './ui/interactPrompt.js';
import { createToast } from './ui/toast.js';
import { openInventoryWindow } from './ui/inventoryWindow.js';
import { openShopWindow } from './ui/shopWindow.js';
import { fill } from './ui/text.js';
import characters from '../data/characters.json';
import weapons from '../data/weapons.json';
import texts from '../data/texts.json';
import shops from '../data/shops.json';
import spells from '../data/spells.json';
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
const toast = createToast();
let inventory = createInventory(); // a fresh bag for every new game
let spellbook = createSpellbook(); // and no spells yet
const magic = createMagic({ scene, grid, effects, numbers, toast });
const rewards = createRewards({ getInventory: () => inventory, toast });
const pickups = createPickupManager({ scene, grid, rewards });
const enemies = createEnemyManager({
  scene,
  map: testMap,
  grid,
  walkability,
  effects,
  onDefeated: (enemy) => pickups.spawn(enemy.position, rollLoot(enemy.data.loot)),
});
const npcs = createNpcManager({ scene, map: testMap, grid, dialogBox: createDialogBox() });
const chests = createChestManager({ scene, map: testMap, grid, rewards, toast });
const interactions = createInteractions({ npcs, chests });
const prompt = createInteractPrompt();

// Dialogs can hand out things and open the shop window.
hooks.give = (id, count) => rewards.give(weapons[id] ? { weapon: id } : { item: id, count });
hooks.openShop = (id) => openShopWindow({ shop: shops[id], inventory });
hooks.giveSpell = (id) => {
  if (spellbook.learn(id)) toast.show(fill(texts.magic.learned, { name: spells[id].name }));
};

let player = null; // created after the character choice
let overlay = null;
let bag = null; // the open inventory window, if any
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
    inventory = createInventory();
    spellbook = createSpellbook();
    chests.refresh();
    player = createPlayer({
      sheetUrl: characterSheetUrl(character.sprite),
      stats: character.stats,
      getWeapon: () => inventory.weapon,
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
    const s = player.combat.state;
    overlay = createDebugOverlay(
      texts.controlsHint,
      () =>
        `${texts.lifeLabel} ${s.life}/${s.maxLife}   ${texts.manaLabel} ${s.mana}/${s.maxMana}   ` +
        `${texts.silverLabel} ${inventory.silver}   ${texts.spellLabel}: ${spellbook.selected?.name ?? texts.noSpell}`,
    );
  });
}

// A cherry blossom petal in the bag brings the hero back on the spot.
// Otherwise, gentle defeat for now: back to the start with full life (saving comes in step 10).
function onDefeat() {
  if (inventory.has('kirschbluetenblatt')) {
    setTimeout(() => {
      inventory.remove('kirschbluetenblatt');
      player.revive();
      toast.show(texts.pickup.revived);
    }, 700);
    return;
  }
  setTimeout(() => {
    fadeThrough(() => {
      player.respawn(testMap.start);
      enemies.reviveAll();
      magic.clear();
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
    // While talking or looking into the bag the game stands still.
    if (!npcs.isTalking() && !bag) {
      player.update(dt, enemies.list, interactions.blockers());
      enemies.update(dt, player);
      pickups.update(dt, player);
      magic.update(dt, enemies.list);
      const alive = player.combat.state.life > 0;
      const target = alive ? interactions.nearest(player) : null;
      if (target && wasPressed('KeyE')) target.use();
      if (alive && wasClicked(2)) magic.cast(player, spellbook);
      if (alive && wasPressed('KeyI')) {
        bag = openInventoryWindow({ inventory, spellbook, player, numbers, onClose: () => (bag = null) });
      }
      prompt.update(npcs.isTalking() || bag ? null : target?.position, rig.camera);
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
