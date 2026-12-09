import * as THREE from 'three';
import { runDialog, getDialog, hooks, conditionMet } from './dialogRunner.js';
import { setFlag, clearFlag, asList } from './flags.js';
import { playMusic, playSound } from '../core/audio.js';
import { showEndCard } from '../ui/endCard.js';

// All cutscenes from data/cutscenes/*.json, by id. A file holds one cutscene or a list.
const files = import.meta.glob('../../data/cutscenes/*.json', { eager: true, import: 'default' });
const scenes = {};
for (const content of Object.values(files)) {
  for (const scene of asList(content)) scenes[scene.id] = scene;
}

const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));
const WALK_TIMEOUT = 8; // seconds: nobody gets stuck forever behind a wall

// Short scripted scenes (design.md, section 11). A cutscene is a list of steps:
//   { "wait": 1 }                                 pause in seconds
//   { "camera": [x, z] | "hero" | "<npc>", "time": 1.5 }  move the camera there
//   { "say": "Text", "who": "hero" | "<npc>", "only": "ana" }  one line in the dialog box
//   any step may have "if": { "flag": "x", "notFlag": "y" }: it is skipped unless that holds
//   { "dialog": "<dialog id>", "who": "<npc>" }   a whole dialog from data/dialogs
//   { "walk": "hero" | "<npc>", "to": [x, z], "wait": false }  walk to a cell
//   { "look": "hero" | "<npc>", "at": "hero" | "<npc>" | [x, z] }
//   { "setFlag": "x" }, { "clearFlag": "x" }
//   { "music": "<track>" | "area" }              change the music ("area": back to the area's own)
//   { "give": "<item>", "count": 1 }, { "giveSpell": "<spell>" }, { "startQuest": "<quest>" }
//   { "reloadArea": true | [x, z] }              fade and build the area anew (after flags changed),
//                                                 optionally with the hero standing at a cell
//   { "hint": "Text" }                           a short hint at the top of the screen
//   { "colorWave": [x, z], "time": 3 }           colour comes back from a cell (end of the fog)
//   { "greyWave": [x, z], "time": 3 }            the fog takes the colour away
//   { "take": "<item>" }                         takes an item out of the bag (e.g. the egg)
//   { "burst": "spark" | "smoke" | "light", "at": "hero" | "<npc>" | [x, z] }  a short effect
//   { "flight": true }                           the dragon flight; goes on once it is over
//   { "flight": "epilog" }                       the calm flight with the credits (the end)
//   { "endCard": true }                          the card «Ende» after the credits
//   { "sound": "<name>" }                        plays a sound from data/audio.json
//   { "say": "…", "name": "Morvain" }             a line by someone who is no villager (e.g. a boss)
//   { "goto": "<map>", "spawn": "<spawn point>" } travel to another area (and save there)
// Actors: "hero", a companion once he is there ("fipp", "aurin") or a villager of the area.
// context() -> { area, player, companions, effects, startFlight(), travelTo(), hero: { name, portraitUrl }, reloadArea(), fogWave() }.
export function createCutscenes({ dialogBox, toast, context }) {
  let playing = false;
  let cameraTarget = null; // null: the camera follows the hero

  const has = (id) => id in scenes;

  function actor(who, ctx) {
    if (who === 'hero') return ctx.player;
    if (ctx.companions[who]) return ctx.companions[who].present ? ctx.companions[who] : null;
    return ctx.area.npcs.list.find((npc) => npc.id === who) ?? null;
  }

  // A point in the world: a cell [x, z] or someone's position.
  function pointOf(where, ctx) {
    if (Array.isArray(where)) {
      const x = where[0] + 0.5;
      const z = where[1] + 0.5;
      return new THREE.Vector3(x, ctx.area.grid.surfaceHeight(x, z), z);
    }
    return actor(where, ctx)?.position.clone() ?? null;
  }

  async function runStep(step, ctx) {
    const who = actor(step.who ?? 'hero', ctx);
    if (step.only && step.only !== ctx.player.characterId) return;
    if (step.if && !conditionMet(step.if)) return; // e.g. only after a choice in a dialog
    if (step.say === undefined) dialogBox.close(); // the box stays open only between lines
    if (step.wait !== undefined && step.walk === undefined) await wait(step.wait);
    if (step.camera !== undefined) {
      cameraTarget = step.camera === 'hero' ? null : pointOf(step.camera, ctx);
      await wait(step.time ?? 1.2);
    }
    if (step.say !== undefined) {
      const speaker = who === ctx.player ? ctx.hero : { name: step.name ?? who?.data.name, portraitUrl: who?.portraitUrl };
      await dialogBox.say(speaker.name ?? '', speaker.portraitUrl, step.say);
    }
    if (step.dialog) {
      const dialog = getDialog(step.dialog);
      if (dialog) await runDialog(dialog, { box: dialogBox, characterId: ctx.player.characterId, portraitUrl: who?.portraitUrl });
      dialogBox.close();
    }
    if (step.walk) {
      const walking = actor(step.walk, ctx)?.walkTo(step.to);
      if (walking && step.wait !== false) await Promise.race([walking, wait(WALK_TIMEOUT)]);
    }
    if (step.look) {
      const target = pointOf(step.at, ctx);
      if (target) actor(step.look, ctx)?.lookAt(target);
    }
    asList(step.setFlag).forEach(setFlag);
    asList(step.clearFlag).forEach(clearFlag);
    if (step.music) playMusic(step.music === 'area' ? ctx.area.map.music : step.music);
    if (step.give) hooks.give?.(step.give, step.count ?? 1);
    if (step.take) hooks.take?.(step.take);
    if (step.burst) {
      const at = pointOf(step.at ?? 'hero', ctx);
      if (at) ctx.effects.burst(step.burst, at, 2.4, 0.8);
    }
    if (step.hint) toast.show(step.hint);
    if (step.sound) playSound(step.sound);
    if (step.endCard) await showEndCard(ctx.hero.name);
    if (step.colorWave) await ctx.fogWave(step.colorWave, false, step.time ?? 3);
    if (step.greyWave) await ctx.fogWave(step.greyWave, true, step.time ?? 3);
    if (step.giveSpell) hooks.giveSpell?.(step.giveSpell);
    if (step.startQuest) hooks.startQuest?.(step.startQuest);
    if (step.flight) await ctx.startFlight(step.flight);
    if (step.goto) {
      await ctx.travelTo(step.goto, step.spawn);
      ctx.area = context().area;
    }
    if (step.reloadArea) {
      await ctx.reloadArea(Array.isArray(step.reloadArea) ? step.reloadArea : null);
      ctx.area = context().area; // villagers of the new build
    }
  }

  // Plays a cutscene; the promise resolves when it is over. The game is paused meanwhile.
  async function play(id) {
    const scene = scenes[id];
    if (!scene || playing) return;
    playing = true;
    const ctx = { ...context() };
    try {
      for (const step of scene.steps) {
        // A broken step is skipped: the scene must never get stuck halfway.
        await runStep(step, ctx).catch((error) => console.error(`Cutscene ${id} failed at`, step, error));
      }
    } finally {
      dialogBox.close();
      ctx.player.stopWalking();
      cameraTarget = null;
      playing = false;
    }
  }

  return { has, play, isPlaying: () => playing, cameraTarget: () => cameraTarget };
}
