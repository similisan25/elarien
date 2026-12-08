import * as THREE from 'three';
import { createBillboard } from './billboard.js';
import { loadPixelTexture } from '../world/tileset.js';
import { hasFlag, setFlag } from '../systems/flags.js';
import { playSound } from '../core/audio.js';
import propellerUrl from '../../assets/ninja-adventure/Backgrounds/Animated/MillPropeller/MillPropeller_A_64x64.png';

const FRAMES = 4; // the propeller strip: 4 pictures of 64 x 64 pixels
const POLE_HEIGHT = 1.7;
const SPIN_FPS = 10;

// An old windmill on a wooden post (design.md, section 6: Windstoss turns windmills).
// It stands still until a gust of wind hits it; then it turns for good and sets its flag
// (e.g. the wind blows the fog off a path). Spells treat it like a target that cannot be
// hurt: magic calls hit(0, push, 'wind').
export function createWindmill({ info, grid, onTurn }) {
  const group = new THREE.Group();
  const texture = loadPixelTexture(propellerUrl);
  texture.repeat.set(1 / FRAMES, 1);
  const pole = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, POLE_HEIGHT, 0.22),
    new THREE.MeshLambertMaterial({ color: '#7a4a2a' }),
  );
  pole.position.y = POLE_HEIGHT / 2;
  pole.castShadow = true;
  const wheel = createBillboard(texture, 1.9);
  wheel.center.set(0.5, 0.5); // turns around its middle, on top of the post
  wheel.position.y = POLE_HEIGHT;
  group.add(pole, wheel);

  const x = info.x + 0.5;
  const z = info.z + 0.5;
  const position = new THREE.Vector3(x, grid.surfaceHeight(x, z), z);
  group.position.copy(position);
  grid.block(info.x, info.z);

  let turning = hasFlag(info.setFlag);
  let time = 0;

  return {
    position,
    object: group,
    radius: 0.6,
    alive: true,
    data: {},
    hit(damage, push, source) {
      if (source !== 'wind' || turning) return 0;
      turning = true;
      setFlag(info.setFlag);
      playSound('quest');
      onTurn?.(info);
      return 0;
    },
    update(dt) {
      if (turning) time += dt;
      texture.offset.x = (Math.floor(time * SPIN_FPS) % FRAMES) / FRAMES;
    },
  };
}
