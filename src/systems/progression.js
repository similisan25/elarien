import levels from '../../data/levels.json';

export const MAX_LEVEL = levels.xpForLevel.length - 1;

// Experience and levels (design.md, section 4): defeated enemies give experience points.
// Each new level: +10 life, +4 mana, +1 sword damage and full healing.
// xpForLevel[n] = total experience needed to reach level n.
export function createProgression(combat, { onLevelUp } = {}) {
  const s = combat.state;
  s.level = 1;
  s.xp = 0;
  s.bonusDamage = 0;

  function addXp(amount) {
    s.xp += amount;
    while (s.level < MAX_LEVEL && s.xp >= levels.xpForLevel[s.level + 1]) {
      s.level += 1;
      s.maxLife += levels.perLevel.life;
      s.maxMana += levels.perLevel.mana;
      s.bonusDamage += levels.perLevel.damage;
      s.life = s.maxLife;
      s.mana = s.maxMana;
      onLevelUp?.(s.level);
    }
  }

  // Share of the way to the next level, 0..1 (1 at the highest level).
  function progress() {
    if (s.level >= MAX_LEVEL) return 1;
    const from = levels.xpForLevel[s.level];
    const to = levels.xpForLevel[s.level + 1];
    return (s.xp - from) / (to - from);
  }

  return { addXp, progress };
}
