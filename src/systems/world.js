import { createArea } from '../world/area.js';
import { hasMap } from '../world/maps.js';
import { createCompanion } from '../entities/companion.js';
import { conditionMet } from './dialogRunner.js';
import { playMusic } from '../core/audio.js';
import { fadeThrough } from '../ui/fade.js';
import { createBossBar } from '../ui/bossBar.js';
import { el } from '../ui/dom.js';

// The world the hero walks in: the current area (map), changing areas through exits,
// Fipp the companion, the boss life bar and the dark of night.
// onArea(area): called after every new build, e.g. so spells know the new terrain.
export function createWorld({ scene, rig, areaOptions, toast, onArea }) {
  const companion = createCompanion({ scene });
  const bossBar = createBossBar();
  const nightTint = el('div', { className: 'night-tint' });
  nightTint.hidden = true;
  document.body.prepend(nightTint); // first: under every window and the HUD

  let area = null;
  let travelling = false;

  function load(mapId) {
    area?.dispose();
    area = createArea({ mapId, scene, ...areaOptions });
    nightTint.hidden = !area.night;
    onArea(area);
    return area;
  }

  // Puts the hero (and Fipp) into the current area at a cell.
  function place(player, cell) {
    player.enterWorld(area.grid, area.walkability, cell);
    companion.enterWorld(area.grid, player);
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
      load(area.id);
      playMusic(area.map.music);
      place(player, cell);
    });
  }

  return {
    get area() {
      return area;
    },
    companion,
    load,
    place,
    travel,
    reload,
    isTravelling: () => travelling,
    update(dt, player) {
      companion.update(dt, player);
      const boss = player ? area.enemies.list.find((e) => e.isBoss && e.alive && e.engaged) : null;
      bossBar.update(boss ?? null);
    },
  };
}
