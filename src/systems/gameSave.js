import { flagList, setAllFlags, clearAllFlags } from './flags.js';

// Fields of the hero's fighting state that a save keeps.
const STATE_FIELDS = ['life', 'maxLife', 'mana', 'maxMana', 'level', 'xp', 'bonusDamage'];

// Collects everything a save needs into one plain object.
// spot: the cell [x, z] where the hero continues (in front of the last song stone).
export function collectSave({ characterId, mapId, spot, player, inventory, spellbook, hotkeys }) {
  const s = player.combat.state;
  return {
    characterId,
    mapId,
    spot,
    hero: Object.fromEntries(STATE_FIELDS.map((f) => [f, s[f]])),
    inventory: inventory.toJSON(),
    spells: spellbook.toJSON(),
    hotkeys: hotkeys.toJSON(),
    flags: flagList(),
  };
}

// Puts the hero's saved values back (after the player and its progression exist).
export function restoreHero(player, saved) {
  Object.assign(player.combat.state, saved.hero);
}

// Flags for a new game (none) or a loaded one.
export function restoreFlags(saved) {
  if (saved) setAllFlags(saved.flags);
  else clearAllFlags();
}
