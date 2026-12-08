import * as THREE from 'three';

const geometry = new THREE.SphereGeometry(0.2, 10, 8);

// Fog orbs from Morvain's crown: they fly straight and burst at walls, at the end of their
// range or on the hero. data: orbSpeed, orbRange, orbDamage, orbColor.
// group: the boss's group; the orbs are added next to it, so they fly on their own.
export function createFogOrbs({ group, grid, data }) {
  const material = new THREE.MeshBasicMaterial({ color: data.orbColor ?? '#c8c0e0', transparent: true, opacity: 0.85 });
  const orbs = [];

  function add(from, dx, dz) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(from.x, from.y + 0.8, from.z);
    group.parent?.add(mesh);
    orbs.push({ mesh, dx, dz, travelled: 0 });
  }

  function remove(i) {
    orbs[i].mesh.removeFromParent();
    orbs.splice(i, 1);
  }

  return {
    // count orbs towards (dx, dz), fanned out a little; ring: all around instead.
    shoot(from, dx, dz, count, ring) {
      const base = Math.atan2(dz, dx);
      for (let i = 0; i < count; i++) {
        const angle = ring ? base + (i / count) * Math.PI * 2 : base + (i - (count - 1) / 2) * 0.3;
        add(from, Math.cos(angle), Math.sin(angle));
      }
    },
    update(dt, player) {
      for (let i = orbs.length - 1; i >= 0; i--) {
        const orb = orbs[i];
        const step = data.orbSpeed * dt;
        const p = orb.mesh.position;
        p.x += orb.dx * step;
        p.z += orb.dz * step;
        orb.travelled += step;
        const hitHero = Math.hypot(player.position.x - p.x, player.position.z - p.z) < 0.5;
        if (hitHero) player.combat.takeDamage(data.orbDamage, player.position, p);
        if (hitHero || orb.travelled > data.orbRange || grid.surfaceHeight(p.x, p.z) > p.y) remove(i);
      }
    },
    clear() {
      while (orbs.length) remove(orbs.length - 1);
    },
  };
}
