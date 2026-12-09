import * as THREE from 'three';
import { QuadBuilder } from './quadBuilder.js';
import { loadPixelTexture, TILE_SIZE } from './tileset.js';
import { VIEW_ANGLE_DEG } from '../core/cameraRig.js';
import natureUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetNature.png';
import houseUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetHouse.png';
import templeUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetTemple.png';
import elementUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetElement.png';
import bedUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/tileset_bed.png';
import eggUrl from '../../assets/ninja-adventure/Items/Food/SeedLargeWhite.png';
import bookUrl from '../../assets/ninja-adventure/Items/Object/Book.png';
import decorations from '../../data/decorations.json';

// How far in front of its foot (towards the camera) a picture is drawn, in world units.
const DEPTH_NUDGE = 0.35;

// Draws every picture at the depth of its foot, like the figures (entities/billboard.js):
// a step or a hill next to a tree no longer cuts a piece out of its crown or trunk.
function drawAtFootDepth(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 foot;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        {
          vec4 footView = modelViewMatrix * vec4( foot, 1.0 );
          footView.z += ${DEPTH_NUDGE.toFixed(2)};
          vec4 footClip = projectionMatrix * footView;
          gl_Position.z = footClip.z / footClip.w * gl_Position.w;
        }`,
      );
  };
  material.customProgramCacheKey = () => 'decoration-foot-depth';
}

const SHEETS = {
  nature: { url: natureUrl, width: 384, height: 336 },
  house: { url: houseUrl, width: 528, height: 368 },
  temple: { url: templeUrl, width: 320, height: 240 }, // pillars, statues and gates of the citadel
  element: { url: elementUrl, width: 256, height: 240 }, // small things: lanterns, furniture
  bed: { url: bedUrl, width: 224, height: 192 }, // beds inside the houses
  egg: { url: eggUrl, width: 14, height: 13 }, // the humming stone egg of the prologue
  book: { url: bookUrl, width: 16, height: 16 }, // the diary in the tower
};

// Trees, houses, rocks of a map (Tiled class "deco", design.md, section 10).
// Each one is a flat picture that leans back like the camera looks, so it looks upright
// on the screen, like the character sprites. All pictures of one tileset are merged into
// one model. The cells under their feet ("block" in data/decorations.json) cannot be entered.
export function createDecorations(map, grid) {
  const group = new THREE.Group();
  const builders = {};
  const feet = {}; // per sheet: the foot point of every corner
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
    const scale = deco.scale ?? 1; // small pictures (e.g. the egg) can be drawn larger
    const w = (deco.w / TILE_SIZE) * scale;
    const h = (deco.h / TILE_SIZE) * scale;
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
    feet[deco.sheet] ??= [];
    for (let i = 0; i < 4; i++) feet[deco.sheet].push(cx, y, cz);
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
    drawAtFootDepth(material);
    const geometry = builder.build();
    geometry.setAttribute('foot', new THREE.Float32BufferAttribute(feet[name], 3));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    // Shadows follow the picture's outline, not the whole rectangle.
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: texture, alphaTest: 0.5 });
    group.add(mesh);
  }
  return group;
}
