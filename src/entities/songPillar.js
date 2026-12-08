import * as THREE from 'three';
import { hasFlag, setFlag } from '../systems/flags.js';
import { playSound } from '../core/audio.js';

const HEIGHT = 2.2;
const DARK = new THREE.Color('#6c6878');
const LIT = new THREE.Color('#ffd86a');

// A Liedsäule in Morvain's throne hall (design.md, section 5: phase 3 of the last fight).
// The sword rings it like a bell, but only once Morvain's crown has made him unbeatable
// (flag data.activeFlag): then it lights up and sings its note. Lit, it counts as
// "defeated", so when all pillars of its group are lit the flag besiegt_<group> is set.
// Lit pillars stay lit (respawn: false in the map), even if the hero falls.
export function createSongPillar({ type, data, home, grid, effects, onDefeated }) {
  const group = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: '#8a8698', flatShading: true });
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, HEIGHT, 8), stone);
  column.position.y = HEIGHT / 2;
  column.castShadow = true;
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32),
    new THREE.MeshLambertMaterial({ color: DARK, emissive: '#000000', flatShading: true }),
  );
  crystal.position.y = HEIGHT + 0.45;
  group.add(column, crystal);

  const x = home.x + 0.5;
  const z = home.z + 0.5;
  const position = new THREE.Vector3(x, grid.surfaceHeight(x, z), z);
  group.position.copy(position);
  grid.block(home.x, home.z);

  // Each pillar sings its own note (data.notes: playback rates), picked by where it stands.
  const notes = data.notes ?? [1];
  const note = notes[(home.x + home.z) % notes.length];
  let clock = 0;
  let ring = 0; // a short wobble after each strike

  const pillar = {
    type, data, position, object: group, radius: 0.5, alive: true, hit, update, revive() {},
    hidden: false,
  };

  // Lit pillars keep their own flag, so they are still lit when the hero comes back.
  const litFlag = `saeule_${home.x}_${home.z}`;

  function light(quiet = false) {
    pillar.alive = false; // counts as done; the pillar itself stays
    crystal.material.color.copy(LIT);
    crystal.material.emissive.set('#a06a10');
    if (quiet) return;
    setFlag(litFlag);
    effects.burst('light', { x, y: position.y + HEIGHT, z }, 2.2, 0.6);
    playSound('note', { rate: note });
    onDefeated?.(pillar);
  }

  if (hasFlag(litFlag)) light(true);

  function hit() {
    ring = 0.4;
    if (!pillar.alive) return 0;
    if (!hasFlag(data.activeFlag)) {
      playSound('block', { pitch: 0.05, volume: 0.5 }); // a dull knock: it stays silent
      return 0;
    }
    light();
    return 0;
  }

  function update(dt) {
    clock += dt;
    ring = Math.max(0, ring - dt);
    crystal.rotation.y += dt * (pillar.alive ? 0.6 : 2);
    crystal.position.y = HEIGHT + 0.45 + Math.sin(clock * 2) * 0.06;
    column.position.x = Math.sin(clock * 60) * ring * 0.06;
    // Waiting to be rung: the crystal glows softly once the fight has come to the pillars.
    if (pillar.alive && hasFlag(data.activeFlag)) {
      crystal.material.emissive.setRGB(0.25 + Math.sin(clock * 4) * 0.15, 0.18, 0.3);
    }
  }

  return pillar;
}
