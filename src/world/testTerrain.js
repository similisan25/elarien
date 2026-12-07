import * as THREE from 'three';
import floorUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetFloor.png';
import { loadPixelTexture, tileUV } from './tileset.js';

// Test ground for step 1: grass blocks on two height levels.
const IMAGE_W = 352;
const IMAGE_H = 417;
const LEVEL_HEIGHT = 0.5; // world units per height level
const GRID = 14;

const GRASS_TOPS = [[11, 12], [11, 12], [11, 12], [12, 12], [13, 12], [15, 12]];
const DIRT_SIDE = [17, 10];

// BoxGeometry faces: +x, -x, +y (top), -y (bottom), +z, -z; 4 vertices each.
function makeBlockGeometry(height, topTile) {
  const geometry = new THREE.BoxGeometry(1, height, 1);
  const uv = geometry.attributes.uv;
  const top = tileUV(topTile[0], topTile[1], IMAGE_W, IMAGE_H);
  const side = tileUV(DIRT_SIDE[0], DIRT_SIDE[1], IMAGE_W, IMAGE_H);
  for (let face = 0; face < 6; face++) {
    const isTop = face === 2;
    const r = isTop ? top : side;
    // Side faces only show as much of the tile as the block is tall (no stretching).
    const vSpan = isTop || face === 3 ? 1 : height;
    for (let i = 0; i < 4; i++) {
      const idx = face * 4 + i;
      const u = uv.getX(idx);
      const v = uv.getY(idx);
      uv.setXY(idx, r.u0 + u * (r.u1 - r.u0), r.v1 - (1 - v) * vSpan * (r.v1 - r.v0));
    }
  }
  return geometry;
}

// Height level per cell: a raised plateau and a small hill on level 1.
function levelAt(x, z) {
  const plateau = x >= 7 && x <= 11 && z >= 2 && z <= 6;
  const hill = x >= 2 && x <= 4 && z >= 8 && z <= 10;
  return plateau || hill ? 1 : 0;
}

export function createTestTerrain() {
  const material = new THREE.MeshLambertMaterial({ map: loadPixelTexture(floorUrl) });
  const geometryCache = new Map();
  const group = new THREE.Group();
  const offset = (GRID - 1) / 2;

  for (let x = 0; x < GRID; x++) {
    for (let z = 0; z < GRID; z++) {
      const height = (levelAt(x, z) + 1) * LEVEL_HEIGHT;
      const topIndex = (x * 7 + z * 13) % GRASS_TOPS.length;
      const key = `${height}:${topIndex}`;
      if (!geometryCache.has(key)) {
        geometryCache.set(key, makeBlockGeometry(height, GRASS_TOPS[topIndex]));
      }
      const block = new THREE.Mesh(geometryCache.get(key), material);
      block.position.set(x - offset, height / 2, z - offset);
      group.add(block);
    }
  }
  return group;
}

// World position on top of the plateau, used to place the test cube.
export const PLATEAU_CENTER = new THREE.Vector3(9 - (GRID - 1) / 2, 2 * LEVEL_HEIGHT, 4 - (GRID - 1) / 2);
