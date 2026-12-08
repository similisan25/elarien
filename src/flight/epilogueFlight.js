import * as THREE from 'three';
import { createFlightScenery } from './flightScenery.js';
import { createAurinRider } from './aurinRider.js';
import { createCredits } from '../ui/credits.js';
import { playMusic, playSound } from '../core/audio.js';
import { fadeThrough } from '../ui/fade.js';
import data from '../../data/flight.json';
import credits from '../../data/credits.json';
import npcs from '../../data/npcs.json';
import { hasFlag } from '../systems/flags.js';

const CAMERA = { y: 6, distance: 22, fov: 50 };
const BOX = { left: -13, right: 6, bottom: 1, top: 11 };

// The epilogue (story.md): a calm flight with Aurin over the coloured world while the
// credits roll. Nothing to dodge; WASD still lets her glide around. Built the first time
// it is played. play() resolves when the credits are over.
export function createEpilogueFlight({ renderer }) {
  const { speed, palette } = data.epilogue;
  let world = null;
  let active = false;
  let camX = 0;

  function build() {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(CAMERA.fov, window.innerWidth / window.innerHeight, 0.5, 200);
    const length = credits.seconds * speed + 40;
    const scenery = createFlightScenery(scene, length, palette, false);
    const { aurin } = npcs;
    const rider = createAurinRider(scene, aurin.goldFlags.every(hasFlag) ? aurin.goldSprite : aurin.sprite);
    return { scene, camera, scenery, rider, credits: createCredits() };
  }

  return {
    isActive: () => active,
    play(heroSheetUrl, heroName) {
      world ??= build();
      world.rider.setHero(heroSheetUrl);
      camX = 0;
      world.rider.reset(-5, 5);
      active = true;
      document.body.classList.add('in-flight');
      playMusic('abspann');
      playSound('wings');
      return world.credits.roll(heroName).then(
        () =>
          new Promise((resolve) => {
            fadeThrough(() => {
              active = false;
              document.body.classList.remove('in-flight');
              resolve();
            });
          }),
      );
    },
    update(dt) {
      const { scene, camera, scenery, rider } = world;
      camX += speed * dt;
      rider.position.x += speed * dt;
      rider.update(dt, { left: camX + BOX.left, right: camX + BOX.right, bottom: BOX.bottom, top: BOX.top });
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      camera.position.set(camX, CAMERA.y + Math.sin(camX * 0.02) * 0.6, CAMERA.distance);
      camera.lookAt(camX, CAMERA.y, 0);
      scenery.update(dt, camX, false);
      renderer.render(scene, camera);
    },
  };
}
