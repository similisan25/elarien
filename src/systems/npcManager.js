import { createNpc } from '../entities/npc.js';
import { pickDialog, runDialog } from './dialogRunner.js';
import { clearPressedKeys } from '../core/input.js';
import npcTypes from '../../data/npcs.json';

const TALK_RANGE = 1.3; // how close the player must be to talk
const HALT_RANGE = 1.8; // walking villagers wait when the player is this close

// Creates the villagers of a map and starts conversations when the player presses E.
export function createNpcManager({ scene, map, grid, dialogBox }) {
  const npcs = (map.npcs ?? []).map((spawn) => {
    const npc = createNpc({ id: spawn.id, data: npcTypes[spawn.id], spawn, grid });
    scene.add(npc.object);
    return npc;
  });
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
    await runDialog(dialog, { box: dialogBox, characterId: player.characterId, portraitUrl: npc.portraitUrl });
    dialogBox.close();
    clearPressedKeys(); // the E that ended the dialog must not start it again
    talking = null;
  }

  return {
    list: npcs,
    isTalking: () => talking !== null,
    nearest,
    talk,
    update(dt, player) {
      for (const npc of npcs) {
        const halted = npc === talking || (player && distance(npc.position, player.position) < HALT_RANGE);
        npc.update(dt, halted);
      }
    },
  };
}
