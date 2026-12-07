import * as THREE from 'three';
import { QuadBuilder } from './quadBuilder.js';
import { LEVEL_HEIGHT, WATER_DEPTH } from './terrainGrid.js';
import { TILESETS, WATER_TILE } from './terrainTiles.js';
import { loadPixelTexture, tileUV } from './tileset.js';

// Semi-transparent water surfaces on all water cells, gently moving up and down.
export function createWaterMesh(grid) {
  const set = TILESETS.water;
  const uv = tileUV(WATER_TILE[0], WATER_TILE[1], set.width, set.height);
  const quads = new QuadBuilder();

  for (let z = 0; z < grid.height; z++) {
    for (let x = 0; x < grid.width; x++) {
      if (grid.groundAt(x, z) !== 'w') continue;
      const y = grid.topY(x, z) + LEVEL_HEIGHT - WATER_DEPTH;
      quads.add([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y, z], [x, y, z]], [0, 1, 0], uv);
    }
  }

  const material = new THREE.MeshLambertMaterial({
    map: loadPixelTexture(set.url),
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(quads.build(), material);
  mesh.receiveShadow = true;
  mesh.userData.update = (dt, time) => {
    mesh.position.y = Math.sin(time * 1.5) * 0.02;
  };
  return mesh;
}
