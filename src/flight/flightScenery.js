import * as THREE from 'three';
import { loadPixelTexture } from '../world/tileset.js';
import cloudsUrl from '../../assets/ninja-adventure/FX/Particle/Clouds.png';
import houseUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetHouse.png';

// A little random number maker that gives the same numbers for the same seed, so a section
// looks the same on every try.
export function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const between = (rnd, [a, b]) => a + rnd() * (b - a);

export const WATER_Y = -1.5;

// Rows of rock needles behind the flight path (colours from the palette, near to far).
// Flat-topped rocks in the nearest row carry a house now and then (story.md: «Häuser an Klippen»).
const LAYERS = [
  { z: -12, height: [4, 11], gap: [4, 8], width: [2, 3.5], houses: true },
  { z: -22, height: [10, 22], gap: [3, 6], width: [3, 5] },
  { z: -40, height: [16, 32], gap: [4, 8], width: [5, 8] },
];

// The colours of a flight (data/flight.json: "palette"): sky from top to bottom, fog,
// light from above and below, sun, water, the three rock rows, the flat rocks.
function makeSky(colors) {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(0.55, colors[1]);
  gradient.addColorStop(0.85, colors[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 2, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// A needle shape with its foot at y = 0, one unit tall and wide (scaled per needle).
export function needleGeometry(top = 0.3) {
  const geometry = new THREE.CylinderGeometry(top / 2, 0.5, 1, 6);
  geometry.translate(0, 0.5, 0);
  return geometry;
}

function needleRows(scene, from, to, palette) {
  const rnd = seededRandom(7);
  const geometry = needleGeometry(0.25);
  const mesa = new THREE.MeshLambertMaterial({ color: palette.mesa, flatShading: true });
  const mesaGeometry = needleGeometry(0.85);
  LAYERS.forEach((layer, row) => {
    const spots = [];
    for (let x = from; x < to; x += between(rnd, layer.gap)) spots.push(x);
    const material = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
    const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    spots.forEach((x, i) => {
      const w = between(rnd, layer.width);
      const h = between(rnd, layer.height);
      matrix.makeScale(w, h - WATER_Y, w).setPosition(x, WATER_Y, layer.z + (rnd() - 0.5) * 3);
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color.set(palette.rows[row]).offsetHSL(0, 0, (rnd() - 0.5) * 0.08));
      if (layer.houses && rnd() < 0.1) {
        // A broad flat rock with a house on top, in front of the needle.
        const rock = new THREE.Mesh(mesaGeometry, mesa);
        rock.scale.set(4, h - 1 - WATER_Y, 4);
        rock.position.set(x + 2, WATER_Y, layer.z + 3);
        scene.add(rock);
        addHouse(scene, x + 2, h - 1, layer.z + 3);
      }
    });
    scene.add(mesh);
  });
}

// Houses on top of the cliffs (story.md: «Häuser an Klippen»).
let houseTexture = null;
function addHouse(scene, x, y, z) {
  houseTexture ??= loadPixelTexture(houseUrl);
  const texture = houseTexture.clone();
  texture.repeat.set(64 / 528, 48 / 368); // the orange house, top left in the tileset
  texture.offset.set(0, 1 - 48 / 368);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, alphaTest: 0.5 }));
  sprite.center.set(0.5, 0.08);
  sprite.scale.set(3, 2.25, 1);
  sprite.position.set(x, y, z + 1);
  scene.add(sprite);
}

function clouds(scene, from, to) {
  const rnd = seededRandom(3);
  const texture = loadPixelTexture(cloudsUrl);
  for (let x = from; x < to; x += 14 + rnd() * 20) {
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: 0.35 + rnd() * 0.3, depthWrite: false });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(18, 8, 1);
    sprite.position.set(x, 16 + rnd() * 8, -45 - rnd() * 15);
    scene.add(sprite);
  }
}

// The Stille Zitadelle: a dark castle over the water at the end of the flight.
function castle(scene, x) {
  const material = new THREE.MeshLambertMaterial({ color: '#2a1838', flatShading: true });
  const group = new THREE.Group();
  const box = (w, h, d, px, pz) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(px, h / 2, pz);
    group.add(mesh);
  };
  const tower = (r, h, px, pz) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), material);
    body.position.set(px, h / 2, pz);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.3, r * 3, 8), material);
    roof.position.set(px, h + r * 1.5, pz);
    group.add(body, roof);
  };
  box(26, 10, 8, 0, 0);
  box(9, 20, 9, 0, -2);
  tower(2.2, 28, 0, -2);
  for (const dx of [-13, -6, 6, 13]) tower(1.6, 15 + Math.abs(dx) * 0.2, dx, 2);
  group.position.set(x, WATER_Y, -30);
  scene.add(group);
}

// Rain: short slanted lines that fall around the camera.
function createRain(scene) {
  const count = 280;
  const positions = new Float32Array(count * 6);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const lines = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#e0d8ff', transparent: true, opacity: 0.45 }));
  lines.frustumCulled = false;
  scene.add(lines);
  const drops = Array.from({ length: count }, () => ({ x: Math.random() * 44 - 22, y: Math.random() * 24 - 4, z: Math.random() * 16 - 6 }));
  return {
    update(dt, camX, on) {
      lines.visible = on;
      if (!on) return;
      drops.forEach((d, i) => {
        d.y -= 26 * dt;
        d.x -= 7 * dt;
        if (d.y < -4) d.y += 24;
        if (d.x < -22) d.x += 44;
        positions.set([camX + d.x, d.y, d.z, camX + d.x + 0.35, d.y + 1.3, d.z], i * 6);
      });
      geometry.attributes.position.needsUpdate = true;
    },
  };
}

// Everything the flight passes: sky, water, rows of rock needles, houses, clouds, rain,
// lightning and at the end the castle. length: how far the flight goes (world units).
// palette: the colours (see makeSky); castle: false leaves the castle out (epilogue).
export function createFlightScenery(scene, length, palette, castleAtEnd = true) {
  scene.background = makeSky(palette.sky);
  scene.fog = new THREE.Fog(palette.fog, 30, 95);
  const sky = new THREE.HemisphereLight(palette.light[0], palette.light[1], 1.3);
  const sun = new THREE.DirectionalLight(palette.sun, 1.5);
  sun.position.set(-10, 20, 15);
  scene.add(sky, sun);

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(length + 200, 220),
    new THREE.MeshLambertMaterial({ color: palette.water }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(length / 2, WATER_Y, -60);
  scene.add(water);

  needleRows(scene, -40, length + 60, palette);
  clouds(scene, -60, length + 80);
  if (castleAtEnd) castle(scene, length + 16);
  const rain = createRain(scene);
  let flash = 0;

  return {
    update(dt, camX, raining) {
      rain.update(dt, camX, raining);
      flash = Math.max(0, flash - dt);
      sky.intensity = 1.3 + flash * 14;
    },
    // A bolt of lightning: the whole sky lights up for a moment.
    lightning() {
      flash = 0.18;
    },
  };
}
