import spells from '../../data/spells.json';

// The spells the hero knows, and the one right click casts.
// saved: what toJSON() returned earlier, or nothing for a new game.
export function createSpellbook(saved = null) {
  const known = [...(saved?.known ?? [])];
  let selected = saved?.selected ?? null;

  return {
    // Returns true if the spell is new.
    learn(id) {
      if (!spells[id]) throw new Error(`Unknown spell: ${id}`);
      if (known.includes(id)) return false;
      known.push(id);
      selected ??= id;
      return true;
    },
    knows: (id) => known.includes(id),
    ids: () => [...known],
    select(id) {
      if (known.includes(id)) selected = id;
    },
    get selectedId() {
      return selected;
    },
    toJSON: () => ({ known: [...known], selected }),
    get selected() {
      return selected ? spells[selected] : null;
    },
  };
}
