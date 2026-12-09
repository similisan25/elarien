import * as THREE from 'three';
import { createArea } from '../world/area.js';
import { hasMap } from '../world/maps.js';
import { createCompanion } from '../entities/companion.js';
import { conditionMet } from './dialogRunner.js';
import { playMusic } from '../core/audio.js';
import { fadeThrough } from '../ui/fade.js';
import { createBossBar } from '../ui/bossBar.js';
import { createFogEffect } from '../core/fogEffect.js';
import { createSecrets } from './secrets.js';
import { el } from '../ui/dom.js';

// The world the hero walks in: the current area (map), changing areas through exits,
// the companions (Fipp, later Aurin), the boss life bar, the dark of night and the grey fog of forgetting.
// onArea(area): called after every new build, e.g. so spells know the new terrain.
export function createWorld({ renderer, scene, rig, areaOptions, toast, onArea }) {
  const fog = createFogEffect(renderer);
  const companions = { fipp: createCompanion({ scene, toast, id: 'fipp' }), aurin: createCompanion({ scene, toast, id: 'aurin' }) };
  const secrets = createSecrets({ toast });
  const bossBar = createBossBar();
  const nightTint = el('div', { className: 'night-tint' });
  nightTint.hidden = true;
  document.body.prepend(nightTint); // first: under every window and the HUD

  let area = null;
  const sky = scene.background;
  const caveDark = new THREE.Color('#0b0a12'); // caves (map property "dark") have no sky
  let travelling = false;

  // keepFog: a cutscene rebuilds the area and lets a wave change the colour itself.
  function load(mapId, keepFog = false) {
    area?.dispose();
    area = createArea({ mapId, scene, ...areaOptions });
    nightTint.hidden = !area.night;
    scene.background = area.map.dark || area.map.indoor ? caveDark : sky;
    if (!keepFog) fog.setGrey(area.fogged);
    onArea(area);
    return area;
  }

  // Puts the hero (and Fipp) into the current area at a cell.
  function place(player, cell) {
    player.enterWorld(area.grid, area.walkability, cell);
    for (const friend of Object.values(companions)) friend.enterWorld(area.grid, player);
    area.songStones.markNear(player);
    rig.snapTo(player.position);
  }

  // Walking into an exit: fade out, build the next area, place the hero at its spawn point.
  // Returns the cell where the hero arrived (or null), through the promise.
  function travel(exit, player) {
    if (!conditionMet(exit)) {
      area.exits.disarm();
      if (exit.blockedText) toast.show(exit.blockedText);
      return null;
    }
    if (!hasMap(exit.to)) {
      console.warn(`Exit leads to unknown map "${exit.to}"`);
      return null;
    }
    travelling = true;
    let cell = null;
    return fadeThrough(() => {
      load(exit.to);
      playMusic(area.map.music);
      cell = area.spawnCell(exit.spawn);
      place(player, cell);
    }).then(() => {
      travelling = false;
      toast.show(area.map.name);
      return cell;
    });
  }

  // Builds the same area anew (e.g. after a cutscene changed flags). The hero stays where
  // he is, or stands at the given cell.
  function reload(player, at = null) {
    const cell = at ?? [Math.floor(player.position.x), Math.floor(player.position.z)];
    return fadeThrough(() => {
      load(area.id, true);
      playMusic(area.map.music);
      place(player, cell);
    });
  }

  return {
    get area() {
      return area;
    },
    companions,
    secrets,
    load,
    place,
    travel,
    reload,
    isTravelling: () => travelling,
    // Colour comes back (or goes) in a circle from a cell [x, z]; resolves when done.
    fogWave(cell, toGrey, seconds) {
      const x = cell[0] + 0.5;
      const z = cell[1] + 0.5;
      return fog.wave(new THREE.Vector3(x, area.grid.surfaceHeight(x, z), z), toGrey, seconds);
    },
    render(camera, dt) {
      fog.render(scene, camera, dt);
    },
    // paused: the game stands still (dialog, menu, cutscene).
    update(dt, player, paused) {
      for (const friend of Object.values(companions)) friend.update(dt, player, paused);
      if (player) secrets.update();
      const boss = player ? area.enemies.list.find((e) => e.isBoss && e.alive && e.engaged) : null;
      bossBar.update(boss ?? null);
    },
  };
}
