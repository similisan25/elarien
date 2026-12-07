import { conditionMet } from './dialogRunner.js';
import { setFlag, asList } from './flags.js';

// Triggers of a map (Tiled class "trigger", design.md, section 10): rectangles that do
// something when the hero steps into them: set flags and/or start a cutscene.
// Properties: setFlag, cutscene, and the conditions flag / notFlag (as in dialogs).
// A trigger reacts again only after the hero has left it.
export function createTriggers(map) {
  const triggers = map.triggers ?? [];
  const inside = new Set();

  const contains = (t, p) => p.x >= t.x && p.x <= t.x + t.w && p.z >= t.z && p.z <= t.z + t.h;

  return {
    list: triggers,
    // Returns the trigger the hero just stepped into (its flags are already set), or null.
    check(player) {
      let fired = null;
      for (const trigger of triggers) {
        if (!contains(trigger, player.position)) {
          inside.delete(trigger);
          continue;
        }
        if (inside.has(trigger) || fired) continue;
        // Not ready yet: checked again next frame, so it can fire while the hero stands inside
        // (e.g. right after a boss falls).
        if (!conditionMet(trigger, player.characterId)) continue;
        inside.add(trigger);
        asList(trigger.setFlag).forEach(setFlag);
        fired = trigger;
      }
      return fired;
    },
  };
}
