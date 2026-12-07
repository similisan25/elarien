import * as THREE from 'three';

// Special ways of fighting for some enemies (design.md, section 5), used by enemy.js.
// me: { data, position, velocity, moveTowards(x, z, speed), effects, grid, group }.
// A move has: hidden (cannot be hit or touch the hero), chase(dt, player, toPlayer),
// lift(clock) (height above the ground) and optionally update, calm, reset, clear.

// Moorkriecher (data.behavior "dive"): chases the hero for a while, then dives into the
// mud. Only his shadow shows where he swims; he comes up again right next to the hero.
export function diveMove(me) {
  const { data } = me;
  let down = false;
  let timer = data.upTime;

  function surface(dive) {
    down = dive;
    timer = dive ? data.diveTime : data.upTime;
    me.effects.smoke(me.position);
  }

  return {
    get hidden() {
      return down;
    },
    chase(dt, player, toPlayer) {
      timer -= dt;
      me.moveTowards(player.position.x, player.position.z, down ? data.diveSpeed : data.speed);
      if (!down && timer <= 0 && toPlayer > 1.5) surface(true);
      else if (down && (timer <= 0 || toPlayer < 0.8)) surface(false);
    },
    calm() {
      if (down) surface(false);
    },
    reset() {
      down = false;
      timer = data.upTime;
    },
    lift: (clock) => Math.sin(clock * 3) * 0.04,
  };
}

const orbGeometry = new THREE.SphereGeometry(0.13, 10, 8);

// Irrlicht (data.behavior "wisp"): never comes close. Flees when the hero gets near,
// floats around him and shoots small glowing orbs now and then.
export function wispMove(me) {
  const { data } = me;
  const material = new THREE.MeshBasicMaterial({ color: data.shotColor ?? '#bfe8ff' });
  const orbs = [];
  let cooldown = data.shootTime;
  let side = Math.random() < 0.5 ? 1 : -1;

  function shoot(dx, dz) {
    const mesh = new THREE.Mesh(orbGeometry, material);
    mesh.position.set(me.position.x, me.position.y + 0.6, me.position.z);
    me.group.parent?.add(mesh);
    orbs.push({ mesh, dx, dz, travelled: 0 });
  }

  function remove(i) {
    orbs[i].mesh.removeFromParent();
    orbs.splice(i, 1);
  }

  return {
    hidden: false,
    chase(dt, player, toPlayer) {
      const dx = (player.position.x - me.position.x) / toPlayer;
      const dz = (player.position.z - me.position.z) / toPlayer;
      const speed = data.speed;
      if (toPlayer < data.fleeRange) {
        me.velocity.x = -dx * speed * 1.3;
        me.velocity.z = -dz * speed * 1.3;
      } else {
        me.velocity.x = -dz * side * speed * 0.6; // circles around the hero
        me.velocity.z = dx * side * speed * 0.6;
      }
      cooldown -= dt;
      if (cooldown <= 0) {
        cooldown = data.shootTime;
        side = -side;
        shoot(dx, dz);
      }
    },
    // Orbs fly straight on; they burst at walls, at the end of their range or on the hero.
    update(dt, player) {
      for (let i = orbs.length - 1; i >= 0; i--) {
        const orb = orbs[i];
        const step = data.shotSpeed * dt;
        orb.mesh.position.x += orb.dx * step;
        orb.mesh.position.z += orb.dz * step;
        orb.travelled += step;
        const p = orb.mesh.position;
        const hitHero = Math.hypot(player.position.x - p.x, player.position.z - p.z) < 0.45;
        if (hitHero) player.combat.takeDamage(data.shotDamage, player.position, p);
        if (hitHero || orb.travelled > data.shotRange || me.grid.surfaceHeight(p.x, p.z) > p.y) remove(i);
      }
    },
    clear() {
      while (orbs.length) remove(orbs.length - 1);
    },
    lift: (clock) => 0.55 + Math.sin(clock * 2.5) * 0.15,
  };
}

export const MOVES = { dive: diveMove, wisp: wispMove };
