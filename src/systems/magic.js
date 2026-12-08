import * as THREE from 'three';
import { createSpellProjectile } from '../entities/spellProjectile.js';
import texts from '../../data/texts.json';
import spells from '../../data/spells.json';
import { playSound } from '../core/audio.js';

const t = texts.magic;
const HIT_RADIUS = 0.6; // how close a flying spell must come to an enemy
const GUST_RADIUS = 0.9;

// Casting spells (design.md, section 6): right click casts the selected spell in the
// direction the hero faces. Mana does not refill by itself.
export function createMagic({ scene, grid, effects, numbers, toast }) {
  const flying = [];
  // One light for the newest light orb. It always exists (intensity 0 when unused),
  // so adding an orb never makes the renderer rebuild its shaders.
  const orbLight = new THREE.PointLight(0xffe6a0, 0, 5, 1.5);
  scene.add(orbLight);
  let litOrb = null;

  // Tries to cast the selected spell. Shows a short message when it cannot.
  // spellId: cast this spell instead of the selected one (quick keys 1-4).
  function cast(player, spellbook, spellId = spellbook.selectedId) {
    const spell = spellId ? spells[spellId] : null;
    const s = player.combat.state;
    if (!spell) return toast.show(t.noSpell, 'warn');
    if (spell.kind === 'dragon') return toast.show(t.dragonOnly, 'warn');
    if (s.mana < spell.mana) {
      playSound('noMana');
      return toast.show(t.noMana, 'warn');
    }
    if (spell.kind === 'heal' && s.life >= s.maxLife) return toast.show(t.lifeFull, 'warn');
    if (!player.combat.beginCast()) return;
    s.mana -= spell.mana;
    playSound({ heal: 'heal', gust: 'gust' }[spell.kind] ?? 'cast', { pitch: 0.05 });

    const power = player.combat.stats.magic; // Ana 1.2x, Simon 0.8x
    const facing = player.getFacing();
    if (spell.kind === 'heal') {
      const amount = Math.round((s.maxLife * spell.healPercent * power) / 100);
      const healed = Math.min(amount, s.maxLife - s.life);
      s.life += healed;
      numbers.show(player.position, healed, 'heal');
      effects.burst('spark', player.position, 2.2, 0.6);
    } else {
      const projectile = createSpellProjectile(spell.kind, player.position, facing.x, facing.z);
      projectile.spell = spell;
      projectile.damage = Math.max(1, Math.round((spell.damage ?? 0) * power));
      scene.add(projectile.object);
      flying.push(projectile);
      if (spell.kind === 'orb') litOrb = projectile;
    }
  }

  function remove(i) {
    const p = flying[i];
    scene.remove(p.object);
    p.dispose();
    flying.splice(i, 1);
    if (p === litOrb) litOrb = null;
  }

  // Light orb: hurts enemies that fear light and bursts. Gust: pushes every enemy it passes
  // and turns windmills (they are targets too). The third argument tells what hit them,
  // e.g. light shows Graufang when he hides in the fog.
  function touch(p, enemy) {
    const dir = { x: p.dir.x, z: p.dir.z };
    if (p.spell.kind === 'orb') {
      if (!enemy.data[p.spell.hurts]) return false;
      const dealt = enemy.hit(p.damage, dir, 'light') ?? p.damage;
      numbers.show(enemy.position, dealt, 'full');
      return true; // the orb is used up
    }
    if (p.hitEnemies.has(enemy) || enemy.hidden) return false;
    p.hitEnemies.add(enemy);
    enemy.hit(0, { ...dir, strength: p.spell.push }, 'wind');
    return false;
  }

  // targets: the enemies and windmills of the area.
  function update(dt, enemies) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const p = flying[i];
      const step = p.spell.speed * dt;
      p.position.x += p.dir.x * step;
      p.position.z += p.dir.z * step;
      p.travelled += step;
      p.animate(dt);
      // Stops at the end of its range and at walls taller than its flying height.
      let done = p.travelled >= p.spell.range || grid.surfaceHeight(p.position.x, p.position.z) > p.position.y;
      const radius = p.spell.kind === 'gust' ? GUST_RADIUS : HIT_RADIUS;
      for (const enemy of enemies) {
        if (done || !enemy.alive) continue;
        const d = Math.hypot(enemy.position.x - p.position.x, enemy.position.z - p.position.z);
        if (d < radius + enemy.radius && touch(p, enemy)) done = true;
      }
      if (done) {
        if (p.spell.kind === 'orb') effects.burst('light', p.position, 1.4, 0);
        remove(i);
      }
    }
    orbLight.intensity = litOrb ? 6 : 0;
    if (litOrb) orbLight.position.copy(litOrb.position);
  }

  function clear() {
    while (flying.length) remove(flying.length - 1);
  }

  // Another area: clear flying spells and use its terrain.
  function setGrid(newGrid) {
    clear();
    grid = newGrid;
  }

  return { cast, update, clear, setGrid };
}
