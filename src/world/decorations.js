import * as THREE from 'three';
import { QuadBuilder } from './quadBuilder.js';
import { loadPixelTexture, TILE_SIZE } from './tileset.js';
import { VIEW_ANGLE_DEG } from '../core/cameraRig.js';
import natureUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetNature.png';
import houseUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetHouse.png';
import decorations from '../../data/decorations.json';

const SHEETS = {
  nature: { url: natureUrl, width: 384, height: 336 },
  house: { url: houseUrl, width: 528, height: 368 },
};

// Trees, houses, rocks of a map (Tiled class "deco", design.md, section 10).
// Each one is a flat picture that leans back like the camera looks, so it looks upright
// on the screen, like the character sprites. All pictures of one tileset are merged into
// one model. The cells under their feet ("block" in data/decorations.json) cannot be entered.
export function createDecorations(map, grid) {
  const group = new THREE.Group();
  const builders = {};
  const angle = THREE.MathUtils.degToRad(VIEW_ANGLE_DEG);
  const up = [0, Math.cos(angle), -Math.sin(angle)]; // leaning back, facing the camera
  const normal = [0, Math.sin(angle), Math.cos(angle)];

  for (const spot of map.decorations ?? []) {
    const deco = decorations[spot.type];
    if (!deco) {
      console.warn(`Unknown decoration "${spot.type}"`);
      continue;
    }
    const sheet = SHEETS[deco.sheet];
    const w = deco.w / TILE_SIZE;
    const h = deco.h / TILE_SIZE;
    const cx = spot.x + 0.5;
    const cz = spot.z + 0.8; // feet a bit in front of the cell centre, so the trunk stands on it
    const y = grid.surfaceHeight(spot.x + 0.5, spot.z + 0.5);
    const at = (sx, sy) => [cx + sx, y + up[1] * sy, cz + up[2] * sy];
    const uv = {
      u0: deco.x / sheet.width,
      u1: (deco.x + deco.w) / sheet.width,
      v0: 1 - (deco.y + deco.h) / sheet.height,
      v1: 1 - deco.y / sheet.height,
    };
    builders[deco.sheet] ??= new QuadBuilder();
    builders[deco.sheet].add([at(-w / 2, 0), at(w / 2, 0), at(w / 2, h), at(-w / 2, h)], normal, uv);

    // Cells that cannot be entered: "block" wide, centred, and reaching back from the feet.
    const [bw, bh] = deco.block ?? [0, 0];
    for (let dz = 0; dz < bh; dz++) {
      for (let dx = 0; dx < bw; dx++) grid.block(spot.x - Math.floor((bw - 1) / 2) + dx, spot.z - dz);
    }
  }

  for (const [name, builder] of Object.entries(builders)) {
    const texture = loadPixelTexture(SHEETS[name].url);
    const material = new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(builder.build(), material);
    mesh.castShadow = true;
    // Shadows follow the picture's outline, not the whole rectangle.
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: texture, alphaTest: 0.5 });
    group.add(mesh);
  }
  return group;
}
