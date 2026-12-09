import { createNpc } from '../entities/npc.js';
import { pickDialog, runDialog, conditionMet } from './dialogRunner.js';
import { clearPressedKeys } from '../core/input.js';
import npcTypes from '../../data/npcs.json';

const TALK_RANGE = 1.3; // how close the player must be to talk
const HALT_RANGE = 1.8; // walking villagers wait when the player is this close

// Creates the villagers of a map and starts conversations when the player presses E.
// A villager with conditions (flag / notFlag) is only there while they hold, checked every
// frame, so someone can leave or arrive during a cutscene.
export function createNpcManager({ scene, map, grid, dialogBox }) {
  const all = (map.npcs ?? []).map((spawn) => {
    const npc = createNpc({ id: spawn.id, data: npcTypes[spawn.id], spawn, grid });
    npc.spawn = spawn;
    scene.add(npc.object);
    return npc;
  });
  let npcs = all.filter((npc) => conditionMet(npc.spawn));
  let talking = null;

  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // The villager the player could talk to right now (closest one in range), or null.
  function nearest(player) {
    let best = null;
    for (const npc of npcs) {
      const d = distance(npc.position, player.position);
      if (d <= TALK_RANGE && (!best || d < best.d)) best = { npc, d };
    }
    return best?.npc ?? null;
  }

  async function talk(npc, player) {
    const dialog = pickDialog(npc.data.dialogs, player.characterId);
    if (!dialog) return;
    talking = npc;
    npc.lookAt(player.position);
    player.lookAt(npc.position);
    try {
      await runDialog(dialog, { box: dialogBox, characterId: player.characterId, portraitUrl: npc.portraitUrl });
    } catch (error) {
      console.error(`Dialog with ${npc.id} failed`, error);
    } finally {
      // Whatever happened in the dialog (or a cutscene it started), the game must go on.
      dialogBox.close();
      clearPressedKeys(); // the E that ended the dialog must not start it again
      talking = null;
    }
  }

  return {
    get list() {
      return npcs;
    },
    isTalking: () => talking !== null,
    nearest,
    talk,
    update(dt, player) {
      npcs = all.filter((npc) => conditionMet(npc.spawn));
      all.forEach((npc) => (npc.object.visible = npcs.includes(npc)));
      for (const npc of npcs) {
        const halted = npc === talking || (player && distance(npc.position, player.position) < HALT_RANGE);
        npc.update(dt, halted);
      }
    },
  };
}
