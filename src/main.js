import * as THREE from 'three';
import './ui/menu.css';
import { createRenderer } from './core/renderer.js';
import { createCameraRig } from './core/cameraRig.js';
import { handleResize } from './core/resize.js';
import { characterSheetUrl, characterFacesetUrl } from './core/characterAssets.js';
import { createSkyTexture, FOG_COLOR } from './world/sky.js';
import { createArea } from './world/area.js';
import { FIRST_MAP, hasMap } from './world/maps.js';
import { createPlayer } from './entities/player.js';
import { createEffects } from './entities/effects.js';
import { createPickupManager, rollLoot } from './systems/pickupManager.js';
import { createInventory } from './systems/inventory.js';
import { createSpellbook } from './systems/spellbook.js';
import { createMagic } from './systems/magic.js';
import { createProgression } from './systems/progression.js';
import { createHotkeys } from './systems/hotkeys.js';
import { createRewards } from './systems/rewards.js';
import { createQuestLog } from './systems/quests.js';
import { createCutscenes } from './systems/cutscenes.js';
import { collectSave, restoreHero, restoreFlags } from './systems/gameSave.js';
import { hasSave, readSave, writeSave } from './core/saveGame.js';
import { playMusic, playSound } from './core/audio.js';
import { hooks } from './systems/dialogRunner.js';
import { endInputFrame, wasPressed } from './core/input.js';
import { endMouseFrame, wasClicked } from './core/mouse.js';
import { showTitleScreen } from './ui/titleScreen.js';
import { showCharacterSelect } from './ui/characterSelect.js';
import { startPetals } from './ui/petals.js';
import { fadeThrough } from './ui/fade.js';
import { createHud } from './ui/hud.js';
import { openRingMenu } from './ui/ringMenu.js';
import { createDamageNumbers } from './ui/damageNumbers.js';
import { createDialogBox } from './ui/dialogBox.js';
import { createInteractPrompt } from './ui/interactPrompt.js';
import { createToast } from './ui/toast.js';
import { openInventoryWindow } from './ui/inventoryWindow.js';
import { openShopWindow } from './ui/shopWindow.js';
import { openPauseMenu } from './ui/pauseMenu.js';
import { openOptionsWindow } from './ui/optionsWindow.js';
import { fill } from './ui/text.js';
import characters from '../data/characters.json';
import weapons from '../data/weapons.json';
import texts from '../data/texts.json';
import shops from '../data/shops.json';
import spells from '../data/spells.json';

// Entry point: builds the world, shows title screen and character choice, runs the game loop.
const renderer = createRenderer();
const scene = new THREE.Scene();
scene.background = createSkyTexture();
scene.fog = new THREE.Fog(FOG_COLOR, 22, 45);

const rig = createCameraRig();
handleResize(renderer, rig.camera);

const effects = createEffects(scene);
const numbers = createDamageNumbers();
const toast = createToast();
const dialogBox = createDialogBox();
let inventory = createInventory(); // a fresh bag for every new game
let spellbook = createSpellbook(); // and no spells yet
const rewards = createRewards({ getInventory: () => inventory, toast });

// The area (map) the hero is in: terrain, enemies, villagers, chests, exits.
let area = null;
let magic = null; // spells and loot lying around belong to the area they are in
let pickups = null;
function loadArea(mapId) {
  area?.dispose();
  area = createArea({
    mapId,
    scene,
    effects,
    rewards,
    toast,
    dialogBox,
    onDefeated: (enemy) => {
      pickups.spawn(enemy.position, rollLoot(enemy.data.loot));
      progression?.addXp(enemy.data.xp ?? 0);
    },
    onVisit: visitSongStone,
  });
  magic?.setGrid(area.grid);
  pickups?.setGrid(area.grid);
}
loadArea(FIRST_MAP); // shown behind the title screen
area.titlePath.update(0);
rig.snapTo(area.titlePath.target);

magic = createMagic({ scene, grid: area.grid, effects, numbers, toast });
pickups = createPickupManager({ scene, grid: area.grid, rewards });
const prompt = createInteractPrompt();

// Dialogs can hand out things and open the shop window.
hooks.give = (id, count) => rewards.give(weapons[id] ? { weapon: id } : { item: id, count });
hooks.openShop = (id) => openShopWindow({ shop: shops[id], inventory });
hooks.giveSpell = (id) => {
  if (spellbook.learn(id)) toast.show(fill(texts.magic.learned, { name: spells[id].name }));
};
const quests = createQuestLog({ toast });
hooks.startQuest = (id) => quests.start(id);
const cutscenes = createCutscenes({
  dialogBox,
  context: () => {
    const character = characters[player.characterId];
    return { area, player, hero: { name: character.name, portraitUrl: characterFacesetUrl(character.sprite) } };
  },
});
hooks.cutscene = (id) => cutscenes.play(id);

let player = null; // created after the character choice
let progression = null;
let hotkeys = null;
let hud = null;
let menu = null; // the open ring menu, inventory window or pause menu, if any
let saveSpot = null; // cell of the last song stone: where the hero comes back after a defeat
let petals = startPetals();

function openTitle() {
  playMusic('titel');
  showTitleScreen({ onNewGame: openCharacterSelect, onContinue: continueGame, canContinue: hasSave() });
}

function openCharacterSelect() {
  showCharacterSelect({ onChoose: startGame, onBack: openTitle });
}

function continueGame() {
  const saved = readSave();
  if (saved) startGame(saved.characterId, saved);
  else openTitle();
}

function saveGame() {
  const data = collectSave({ characterId: player.characterId, mapId: area.id, spot: saveSpot, player, inventory, spellbook, hotkeys });
  return writeSave(data);
}

function visitSongStone(stone) {
  const s = player.combat.state;
  s.mana = s.maxMana;
  saveSpot = stone.spot;
  effects.burst('spark', stone.position, 2.4, 1.2);
  playSound('save');
  const ok = saveGame();
  toast.show(ok ? texts.save.saved : texts.save.failed, ok ? 'info' : 'warn');
}

// Walking into an exit: fade out, build the next area, place the hero at its spawn point.
// The entrance becomes the place to come back to after a defeat, and the game is saved.
let travelling = false;
function travel(exit) {
  if (!hasMap(exit.to)) {
    console.warn(`Exit leads to unknown map "${exit.to}"`);
    return;
  }
  travelling = true;
  fadeThrough(() => {
    loadArea(exit.to);
    playMusic(area.map.music);
    saveSpot = area.spawnCell(exit.spawn);
    player.enterWorld(area.grid, area.walkability, saveSpot);
    area.songStones.markNear(player);
    rig.snapTo(player.position);
    if (!saveGame()) toast.show(texts.save.failed, 'warn');
  }).then(() => {
    travelling = false;
    toast.show(area.map.name);
  });
}

// Starts a new game, or continues a saved one (saved = what readSave() returned).
function startGame(characterId, saved = null) {
  fadeThrough(() => {
    petals.stop();
    const character = characters[characterId];
    restoreFlags(saved);
    inventory = createInventory(saved?.inventory);
    spellbook = createSpellbook(saved?.spells);
    const mapId = hasMap(saved?.mapId) ? saved.mapId : FIRST_MAP;
    saveSpot = mapId === saved?.mapId ? saved.spot ?? null : null;
    loadArea(mapId); // built anew, so chests show the loaded flags
    playMusic(area.map.music);
    quests.sync();
    player = createPlayer({
      sheetUrl: characterSheetUrl(character.sprite),
      stats: character.stats,
      getWeapon: () => inventory.weapon,
      grid: area.grid,
      walkability: area.walkability,
      start: saveSpot ?? area.map.start,
      effects,
      numbers,
      onDefeat,
    });
    player.characterId = characterId;
    scene.add(player.object);
    rig.snapTo(player.position);
    progression = createProgression(player.combat, {
      onLevelUp: (level) => {
        toast.show(fill(texts.hud.levelUp, { n: level }));
        playSound('levelUp');
        effects.burst('spark', player.position, 2.2, 0.6);
      },
    });
    if (saved) restoreHero(player, saved);
    hotkeys = createHotkeys(saved?.hotkeys);
    area.songStones.markNear(player);
    hud = createHud({ characterName: character.name, player, inventory, spellbook, hotkeys, progression });
  });
}

// A cherry blossom petal in the bag brings the hero back on the spot.
// Otherwise gentle defeat: back at the last song stone (or the start) with full life, nothing lost.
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
      player.respawn(saveSpot ?? area.map.start);
      area.enemies.reviveAll();
      magic.clear();
      rig.snapTo(player.position);
    });
  }, 600);
}

// One frame of normal play: the hero, enemies, spells, exits, triggers and menu keys.
function play(dt) {
  const { enemies, interactions } = area;
  player.update(dt, enemies.list, interactions.blockers());
  enemies.update(dt, player);
  pickups.update(dt, player);
  magic.update(dt, enemies.list);
  const alive = player.combat.state.life > 0;
  const target = alive ? interactions.nearest(player) : null;
  if (target && wasPressed('KeyE')) target.use();
  if (alive && wasClicked(2)) magic.cast(player, spellbook);
  const exit = alive ? area.exits.check(player) : null;
  const trigger = alive && !exit ? area.triggers.check(player) : null;
  if (exit) travel(exit);
  else if (trigger?.cutscene) cutscenes.play(trigger.cutscene);
  for (let i = 0; alive && i < 4; i++) {
    if (!wasPressed(`Digit${i + 1}`)) continue;
    const message = hotkeys.use(i, { inventory, spellbook, player, numbers, magic });
    if (message) toast.show(message, 'warn');
  }
  const closeMenu = () => (menu = null);
  if (alive && wasPressed('KeyR')) {
    menu = openRingMenu({ inventory, spellbook, hotkeys, player, numbers, camera: rig.camera, onClose: closeMenu });
  } else if (alive && wasPressed('KeyI')) {
    menu = openInventoryWindow({ inventory, spellbook, player, numbers, onClose: closeMenu });
  } else if (wasPressed('Escape')) {
    const onOptions = () => (menu = openOptionsWindow({ onClose: closeMenu }));
    menu = openPauseMenu({ entries: quests.entries(), onClose: closeMenu, onOptions });
  }
  prompt.update(area.npcs.isTalking() || menu ? null : target?.position, rig.camera);
}

openTitle();

const timer = new THREE.Timer();
renderer.setAnimationLoop((timestamp) => {
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.1);
  const time = timer.getElapsed();
  area.water.userData.update(dt, time);
  effects.update(dt);
  const { npcs, songStones, interactions } = area;
  if (player) {
    // While talking, in a menu, in a cutscene or changing areas the game stands still.
    const scripted = cutscenes.isPlaying();
    const paused = scripted || npcs.isTalking() || menu !== null || travelling;
    if (!paused) play(dt);
    else prompt.update(null, rig.camera);
    if (scripted) player.update(dt, [], interactions.blockers(), true);
    npcs.update(dt, player);
    songStones.update(dt, paused ? null : player);
    rig.follow(cutscenes.cameraTarget() ?? player.position, dt);
    quests.update();
    hotkeys.autoFill(inventory, spellbook);
    hud.update({ hideBottom: paused });
  } else {
    npcs.update(dt, null);
    songStones.update(dt, null);
    area.titlePath.update(time);
    rig.follow(area.titlePath.target, dt);
  }
  numbers.update(dt, rig.camera);
  renderer.render(scene, rig.camera);
  endInputFrame();
  endMouseFrame();
});
