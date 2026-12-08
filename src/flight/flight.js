import * as THREE from 'three';
import { createFlightScenery, seededRandom } from './flightScenery.js';
import { createAurinRider } from './aurinRider.js';
import { createHazards } from './flightHazards.js';
import { createDragonFire } from './dragonFire.js';
import { createBursts } from './flightBursts.js';
import { createFlightHud } from './flightHud.js';
import { createEpilogueFlight } from './epilogueFlight.js';
import { isMouseDown, mouseUprightPoint } from '../core/mouse.js';
import { playMusic, playSound } from '../core/audio.js';
import { fadeThrough } from '../ui/fade.js';
import data from '../../data/flight.json';
import texts from '../../data/texts.json';

const CAMERA = { y: 5.5, distance: 21, fov: 50 };
const BOX = { left: -13, right: 8, bottom: 0, top: 10.5 }; // where Aurin can fly, around the camera
const SPAWN_AHEAD = 24; // new needles and enemies appear this far right of the camera
const QUIET_END = 4; // the last seconds before the castle stay free

// The dragon flight (design.md, section 12): its own little world with its own scene and
// camera. Aurin flies to the right by herself; WASD dodges, the mouse aims the fire.
// Three hits and the current section starts again. play() resolves at the castle.
export function createFlight({ renderer }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, window.innerWidth / window.innerHeight, 0.5, 200);
  const starts = []; // where each section begins (world x)
  let length = 0;
  for (const s of data.sections) {
    starts.push(length);
    length += s.seconds * data.speed;
  }

  const scenery = createFlightScenery(scene, length, data.palette);
  const bursts = createBursts(scene);
  const rider = createAurinRider(scene);
  const hazards = createHazards({ scene, data: data.enemy, speed: data.speed, bursts });
  const fire = createDragonFire({ scene, fire: data.fire, flightSpeed: data.speed, hazards, bursts });
  const hud = createFlightHud(data.lives);
  const epilogue = createEpilogueFlight({ renderer }); // the calm flight at the very end
  const aim = new THREE.Vector3();
  const mouth = new THREE.Vector3();

  let active = false;
  let finish = null; // resolves play()
  let state = 'fly'; // fly, falling, fading, done
  let index = 0; // current section
  let camX = 0;
  let lives = data.lives;
  let hurt = 0;
  let shake = 0;
  let rnd = null;
  let rockTimer = 0;
  let enemyTimer = 0;
  let thunderTimer = 5;

  function startSection(i) {
    index = i;
    const section = data.sections[i];
    hazards.clear();
    fire.clear();
    camX = starts[i];
    rider.reset(camX - 6, 5);
    lives = data.lives;
    hurt = 0;
    rnd = seededRandom(section.seed);
    rockTimer = 1.5;
    enemyTimer = 2.5;
    state = 'fly';
    hud.section(i, data.sections.length, section.name);
  }

  function spawn(dt, section) {
    const left = (starts[index] + section.seconds * data.speed - camX) / data.speed;
    if (left < QUIET_END) return;
    rockTimer -= dt;
    enemyTimer -= dt;
    if (rockTimer <= 0) {
      rockTimer = section.rockEvery * (0.75 + rnd() * 0.5);
      hazards.spawnRock(rnd, camX + SPAWN_AHEAD);
    }
    if (enemyTimer <= 0) {
      enemyTimer = section.enemyEvery * (0.7 + rnd() * 0.6);
      hazards.spawnEnemy(rnd, camX + SPAWN_AHEAD, section.patterns[Math.floor(rnd() * section.patterns.length)]);
    }
  }

  function takeHit() {
    lives -= 1;
    hurt = data.hurtTime;
    shake = 0.35;
    playSound('hurt');
    if (lives <= 0) {
      state = 'falling';
      hud.note(texts.flight.fall);
    } else hud.note(texts.flight.hit);
  }

  function end() {
    state = 'done';
    fadeThrough(() => {
      active = false;
      hud.show(false);
      hazards.clear();
      fire.clear();
      finish?.();
    });
  }

  function fly(dt) {
    const section = data.sections[index];
    camX += data.speed * dt;
    const bounds = { left: camX + BOX.left, right: camX + BOX.right, bottom: BOX.bottom, top: BOX.top };
    rider.position.x += data.speed * dt; // she keeps her place on the screen
    rider.update(dt, bounds);
    spawn(dt, section);
    mouseUprightPoint(camera, 0, aim);
    fire.update(dt, isMouseDown(0), rider.mouth(mouth), aim);
    hurt = Math.max(0, hurt - dt);
    if (hazards.update(dt, camX, rider) && hurt <= 0) takeHit();
    rider.blink(hurt <= 0 || Math.floor(hurt * 12) % 2 === 0);
    if (section.rain) {
      thunderTimer -= dt;
      if (thunderTimer <= 0) {
        thunderTimer = 4 + Math.random() * 6;
        scenery.lightning();
        hud.lightning();
        playSound('thunder', { pitch: 0.1 });
      }
    }
    if (index + 1 < starts.length && camX >= starts[index + 1]) startSection(index + 1);
    else if (camX >= length) end();
  }

  return {
    isActive: () => active || epilogue.isActive(),
    // Starts the flight; heroSheetUrl: the sprite sheet of Ana or Simon.
    // mode "epilog": the calm flight with the credits instead (heroName shows in them).
    play(heroSheetUrl, mode, heroName) {
      if (mode === 'epilog') return epilogue.play(heroSheetUrl, heroName);
      rider.setHero(heroSheetUrl);
      active = true;
      hud.show(true);
      playMusic('flug');
      playSound('wings');
      startSection(0);
      return new Promise((resolve) => {
        finish = resolve;
      });
    },
    update(dt) {
      if (epilogue.isActive()) return epilogue.update(dt);
      if (state === 'fly') fly(dt);
      else if (state === 'falling') {
        rider.fall(dt);
        if (rider.position.y < -3) {
          state = 'fading';
          fadeThrough(() => startSection(index));
        }
      }
      shake = Math.max(0, shake - dt);
      const wobble = shake > 0 ? (Math.random() - 0.5) * shake : 0;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      camera.position.set(camX + wobble, CAMERA.y + wobble, CAMERA.distance);
      camera.lookAt(camX, CAMERA.y, 0);
      scenery.update(dt, camX, data.sections[index].rain && state !== 'done');
      bursts.update(dt);
      hud.update(dt, lives, camX / length);
      renderer.render(scene, camera);
    },
  };
}
