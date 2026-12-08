import * as THREE from 'three';
import { createSpriteAnimator } from '../entities/spriteAnimator.js';
import { characterSheetUrl } from '../core/characterAssets.js';
import { needleGeometry, WATER_Y } from './flightScenery.js';
import { HITBOX } from './aurinRider.js';

const CEILING = 17; // hanging needles come down from up here
const GAP = 5.2; // the opening between a needle below and one above
const rockGeometry = needleGeometry(0.2);
// Dark stone, so the needles in Aurin's way stand out against the pink rocks behind.
const rockMaterial = new THREE.MeshLambertMaterial({ color: '#4a3258', emissive: '#1a0c22', flatShading: true });

// Does Aurin's body circle touch a needle? The needle is thick at its foot and thin at its
// point, so the test uses its width at the height of Aurin's body (a little forgiving).
function touches(rider, rock) {
  const cx = rider.position.x + 0.2;
  const cy = rider.position.y + HITBOX.dy;
  const ny = THREE.MathUtils.clamp(cy, rock.y0, rock.y1);
  const along = (ny - rock.footY) / (rock.tipY - rock.footY); // 0 at the foot, 1 at the point
  const half = rock.width * THREE.MathUtils.lerp(0.5, 0.1, along) * 0.85;
  const nx = THREE.MathUtils.clamp(cx, rock.x - half, rock.x + half);
  return Math.hypot(cx - nx, cy - ny) < HITBOX.radius;
}

// Rock needles in Aurin's way and the Nebelwesen (design.md, section 12).
// data: the enemy block of data/flight.json; speed: how fast the flight moves forward.
export function createHazards({ scene, data, speed, bursts }) {
  const rocks = [];
  const enemies = [];

  function addNeedle(x, width, from, to, hanging) {
    const mesh = new THREE.Mesh(rockGeometry, rockMaterial);
    mesh.scale.set(width, to - from, width);
    if (hanging) {
      mesh.rotation.z = Math.PI; // upside down: the point looks down
      mesh.position.set(x, to, 0);
    } else {
      mesh.position.set(x, from, 0);
    }
    scene.add(mesh);
    rocks.push({
      mesh, x, width, y0: from, y1: to,
      footY: hanging ? to : from, tipY: hanging ? from : to,
      x0: x - width * 0.3, x1: x + width * 0.3, // rough box for fireballs
    });
  }

  // A needle from below, from above, or both with a gap to fly through.
  function spawnRock(rnd, x) {
    const width = 1.6 + rnd() * 1.2;
    const kind = rnd();
    if (kind < 0.38) addNeedle(x, width, WATER_Y, 2 + rnd() * 5, false);
    else if (kind < 0.7) addNeedle(x, width, 4 + rnd() * 5, CEILING, true);
    else {
      const middle = 2.6 + rnd() * 6;
      addNeedle(x, width, WATER_Y, middle - GAP / 2, false);
      addNeedle(x, width, middle + GAP / 2, CEILING, true);
    }
  }

  function spawnEnemy(rnd, x, pattern) {
    const animator = createSpriteAnimator(characterSheetUrl(data.sprite, 'Monster'), 4);
    animator.setDirection('left');
    animator.setPose('walk');
    const material = new THREE.SpriteMaterial({ map: animator.texture, transparent: true, opacity: data.opacity, alphaTest: 0.05, color: data.tint });
    const sprite = new THREE.Sprite(material);
    sprite.scale.setScalar(data.size);
    scene.add(sprite);
    const y = 1 + rnd() * 9;
    enemies.push({ sprite, animator, pattern, x, y, baseY: y, t: rnd() * 6, life: data.life, flash: 0 });
  }

  function removeEnemy(i) {
    scene.remove(enemies[i].sprite);
    enemies[i].sprite.material.dispose();
    enemies.splice(i, 1);
  }

  // Moves everything; returns true if Aurin touched a needle or an enemy.
  function update(dt, camX, rider) {
    let hit = false;
    for (let i = rocks.length - 1; i >= 0; i--) {
      const rock = rocks[i];
      if (rock.x1 < camX - 24) {
        scene.remove(rock.mesh);
        rocks.splice(i, 1);
      } else if (touches(rider, rock)) hit = true;
    }
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.t += dt;
      e.x += (speed - data.speed) * dt; // they drift towards Aurin
      if (e.pattern === 'wave') e.y = e.baseY + Math.sin(e.t * 2.2) * 2.2;
      if (e.pattern === 'swoop' && e.x - rider.position.x < 11) {
        e.y += THREE.MathUtils.clamp(rider.position.y + HITBOX.dy - e.y, -1, 1) * 3 * dt;
      }
      e.flash = Math.max(0, e.flash - dt);
      e.sprite.material.color.set(data.tint);
      if (e.flash > 0) e.sprite.material.color.setScalar(4);
      e.sprite.position.set(e.x, e.y, 0.1);
      e.animator.update(dt);
      if (e.x < camX - 22) removeEnemy(i);
      else if (Math.hypot(rider.position.x + 0.2 - e.x, rider.position.y + HITBOX.dy - e.y) < HITBOX.radius + data.size * 0.3) {
        bursts.smoke(e.x, e.y);
        removeEnemy(i);
        hit = true;
      }
    }
    return hit;
  }

  // A fireball at (x, y): hurts the Nebelwesen it touches, bursts on rocks. True if used up.
  function burn(x, y, damage) {
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (Math.hypot(e.x - x, e.y - y) > data.size * 0.45) continue;
      e.life -= damage;
      e.flash = 0.12;
      if (e.life <= 0) {
        bursts.boom(e.x, e.y);
        removeEnemy(i);
      }
      return true;
    }
    return rocks.some((r) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1);
  }

  function clear() {
    while (enemies.length) removeEnemy(enemies.length - 1);
    rocks.forEach((r) => scene.remove(r.mesh));
    rocks.length = 0;
  }

  return { spawnRock, spawnEnemy, update, burn, clear };
}
