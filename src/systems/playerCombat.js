import rules from '../../data/combat.json';
import { playSound } from '../core/audio.js';

const ARC_COS = Math.cos(((rules.attackArcDegrees / 2) * Math.PI) / 180);

// The player's fighting state: attack charge, sword swings, dodge roll, getting hurt.
// Damage = (weapon damage + level bonus) x attack multiplier x charge (design.md, sections 4 and 5).
// getWeapon() returns the weapon in hand (it can change in the inventory).
export function createPlayerCombat({ stats, getWeapon, effects, numbers, onDefeat }) {
  const state = {
    life: stats.life,
    maxLife: stats.life,
    mana: stats.mana,
    maxMana: stats.mana,
    charge: 1,
    attackTimer: 0, // > 0 while swinging
    dodgeTimer: 0, // > 0 while rolling (invulnerable)
    dodgeCooldown: 0,
    hurtTimer: 0, // > 0 after being hit (invulnerable, blinking)
    dodgeDir: { x: 0, z: 1 },
    knockback: { x: 0, z: 0 },
  };

  function update(dt) {
    state.charge = Math.min(1, state.charge + dt / rules.chargeTime);
    state.attackTimer = Math.max(0, state.attackTimer - dt);
    state.dodgeTimer = Math.max(0, state.dodgeTimer - dt);
    state.dodgeCooldown = Math.max(0, state.dodgeCooldown - dt);
    state.hurtTimer = Math.max(0, state.hurtTimer - dt);
    const damping = Math.exp(-10 * dt);
    state.knockback.x *= damping;
    state.knockback.z *= damping;
  }

  const busy = () => state.attackTimer > 0 || state.dodgeTimer > 0;

  // Swing the sword towards (dirX, dirZ) and hit every enemy inside the arc.
  function attack(position, dirX, dirZ, enemies) {
    if (busy()) return false;
    const charge = state.charge;
    const full = charge >= 1;
    state.charge = 0;
    state.attackTimer = rules.attackDuration;
    effects.slash(position, dirX, dirZ);
    playSound('swing', { pitch: 0.08 });

    for (const enemy of enemies) {
      if (!enemy.alive || enemy.hidden) continue; // hidden in the fog: the sword finds nothing
      const dx = enemy.position.x - position.x;
      const dz = enemy.position.z - position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > rules.attackRange + enemy.radius) continue;
      if (dist > 0.3 && (dx * dirX + dz * dirZ) / dist < ARC_COS) continue;
      const damage = Math.max(1, Math.round((getWeapon().damage + (state.bonusDamage ?? 0)) * stats.attack * charge));
      // A boss may take less than the full damage (armour); hit() then says how much.
      const dealt = enemy.hit(damage, full ? { x: dirX, z: dirZ } : null) ?? damage;
      if (dealt > 0) numbers.show(enemy.position, dealt, full ? 'full' : 'normal'); // 0: a pillar or a shield
    }
    return true;
  }

  // Casting a spell: a short pose like a swing; no moving meanwhile. False while busy.
  function beginCast() {
    if (busy()) return false;
    state.attackTimer = rules.castDuration;
    return true;
  }

  function dodge(dirX, dirZ) {
    if (busy() || state.dodgeCooldown > 0) return false;
    state.dodgeTimer = rules.dodge.duration;
    state.dodgeCooldown = rules.dodge.duration + rules.dodge.cooldown;
    state.dodgeDir = { x: dirX, z: dirZ };
    playSound('dodge', { pitch: 0.05 });
    return true;
  }

  const invulnerable = () => state.dodgeTimer > 0 || state.hurtTimer > 0 || state.life <= 0;

  // Called by enemies. Returns true if the hit landed.
  function takeDamage(amount, position, fromPosition) {
    if (invulnerable()) return false;
    state.life = Math.max(0, state.life - amount);
    state.hurtTimer = rules.hurtInvulnerable;
    numbers.show(position, amount, 'hurt');
    playSound('hurt', { pitch: 0.08 });
    const dx = position.x - fromPosition.x;
    const dz = position.z - fromPosition.z;
    const len = Math.hypot(dx, dz) || 1;
    const push = rules.playerKnockbackDistance * 10; // velocity that adds up to about this distance
    state.knockback = { x: (dx / len) * push, z: (dz / len) * push };
    if (state.life === 0) {
      playSound('defeat');
      onDefeat();
    }
    return true;
  }

  function reset() {
    Object.assign(state, { life: state.maxLife, mana: state.maxMana, charge: 1, attackTimer: 0, dodgeTimer: 0, hurtTimer: 0 });
    state.knockback = { x: 0, z: 0 };
  }

  // Back on your feet where you fell (cherry blossom petal): full life, a moment of safety.
  function revive(position) {
    state.life = state.maxLife;
    state.hurtTimer = rules.hurtInvulnerable * 3;
    numbers.show(position, state.maxLife, 'heal');
  }

  return { state, stats, update, attack, beginCast, dodge, takeDamage, invulnerable, busy, reset, revive, dodgeSpeed: rules.dodge.speed };
}
