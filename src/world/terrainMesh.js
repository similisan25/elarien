import * as THREE from 'three';
import { QuadBuilder } from './quadBuilder.js';
import { LEVEL_HEIGHT } from './terrainGrid.js';
import { TILESETS, GROUND_TILES, CLIFF_TILE } from './terrainTiles.js';
import { loadPixelTexture, tileUV } from './tileset.js';

const EDGE_BOTTOM = -1.5; // the map edge shows cliffs down to here (diorama look)

// The four side directions: neighbour offset and how to build the wall quad.
const SIDES = [
  { dx: 1, dz: 0, normal: [1, 0, 0], quad: (x, z, y0, y1) => [[x + 1, y0, z + 1], [x + 1, y0, z], [x + 1, y1, z], [x + 1, y1, z + 1]] },
  { dx: -1, dz: 0, normal: [-1, 0, 0], quad: (x, z, y0, y1) => [[x, y0, z], [x, y0, z + 1], [x, y1, z + 1], [x, y1, z]] },
  { dx: 0, dz: 1, normal: [0, 0, 1], quad: (x, z, y0, y1) => [[x, y0, z + 1], [x + 1, y0, z + 1], [x + 1, y1, z + 1], [x, y1, z + 1]] },
  { dx: 0, dz: -1, normal: [0, 0, -1], quad: (x, z, y0, y1) => [[x + 1, y0, z], [x, y0, z], [x, y1, z], [x + 1, y1, z]] },
];

function pickTile(list, x, z) {
  return list[(x * 73 + z * 151) % list.length];
}

// Builds the block landscape. Only faces that can be seen are created.
export function createTerrainMesh(grid) {
  const floor = TILESETS.floor;
  const relief = TILESETS.relief;
  const cliff = tileUV(CLIFF_TILE[0], CLIFF_TILE[1], relief.width, relief.height);
  const halfV = (cliff.v1 - cliff.v0) / 2;
  const tops = new QuadBuilder();
  const walls = new QuadBuilder();

  for (let z = 0; z < grid.height; z++) {
    for (let x = 0; x < grid.width; x++) {
      const y = grid.topY(x, z);
      const [col, row] = pickTile(GROUND_TILES[grid.groundAt(x, z)], x, z);
      tops.add(
        [[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y, z], [x, y, z]],
        [0, 1, 0],
        tileUV(col, row, floor.width, floor.height),
      );

      for (const side of SIDES) {
        const neighbour = grid.levelAt(x + side.dx, z + side.dz);
        const bottom = neighbour === null ? EDGE_BOTTOM : neighbour * LEVEL_HEIGHT;
        // One quad per half-unit step; each shows half of the cliff tile.
        for (let y1 = y, k = 0; y1 > bottom + 0.001; y1 -= LEVEL_HEIGHT, k++) {
          const y0 = Math.max(y1 - LEVEL_HEIGHT, bottom);
          const vTop = k % 2 === 0 ? cliff.v1 : cliff.v1 - halfV;
          const vBottom = vTop - halfV * ((y1 - y0) / LEVEL_HEIGHT);
          walls.add(side.quad(x, z, y0, y1), side.normal, { ...cliff, v0: vBottom, v1: vTop });
        }
      }
    }
  }

  const group = new THREE.Group();
  const topMesh = new THREE.Mesh(tops.build(), new THREE.MeshLambertMaterial({ map: loadPixelTexture(floor.url) }));
  const wallMesh = new THREE.Mesh(walls.build(), new THREE.MeshLambertMaterial({ map: loadPixelTexture(relief.url) }));
  for (const mesh of [topMesh, wallMesh]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
