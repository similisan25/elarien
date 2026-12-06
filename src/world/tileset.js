import * as THREE from 'three';

export const TILE_SIZE = 16; // pixels per tile in the asset pack

// Loads a pixel-art texture: sharp pixels, no smoothing, no mipmaps.
export function loadPixelTexture(url) {
  const texture = new THREE.TextureLoader().load(url);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// UV rectangle (0..1) of one 16x16 tile in a tileset image of the given size.
// A tiny inset avoids colour bleeding from neighbouring tiles.
export function tileUV(col, row, imageWidth, imageHeight) {
  const inset = 0.01;
  const u0 = (col * TILE_SIZE + inset) / imageWidth;
  const u1 = ((col + 1) * TILE_SIZE - inset) / imageWidth;
  const v1 = 1 - (row * TILE_SIZE + inset) / imageHeight;
  const v0 = 1 - ((row + 1) * TILE_SIZE - inset) / imageHeight;
  return { u0, u1, v0, v1 };
}
