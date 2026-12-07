import * as THREE from 'three';
import { loadPixelTexture } from '../world/tileset.js';
import { createBlobShadow } from './blobShadow.js';
import templeUrl from '../../assets/ninja-adventure/Backgrounds/Tilesets/TilesetTemple.png';

// The dragon statue on its pedestal in TilesetTemple.png (320x240): 32x48 pixels at (16, 192).
const IMAGE = { width: 320, height: 240 };
const CROP = { x: 16, y: 192, width: 32, height: 48 };
export const STONE_RADIUS = 0.55;

// A song stone (Liedstein): an old dragon statue. Walking up to it saves the game.
export function createSongStone({ id, cell, grid }) {
  const texture = loadPixelTexture(templeUrl);
  texture.repeat.set(CROP.width / IMAGE.width, CROP.height / IMAGE.height);
  texture.offset.set(CROP.x / IMAGE.width, 1 - (CROP.y + CROP.height) / IMAGE.height);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, alphaTest: 0.5 }));
  sprite.center.set(0.5, 0);
  sprite.scale.set(1.3, 1.95, 1);
  const shadow = createBlobShadow(1.4);
  shadow.position.y = 0.02;
  const group = new THREE.Group();
  group.add(sprite, shadow);

  const position = group.position;
  position.set(cell[0] + 0.5, 0, cell[1] + 0.5);
  position.y = grid.surfaceHeight(position.x, position.z);

  // The cell in front of the statue (towards the camera): where the hero comes back to.
  const spot = [cell[0], cell[1] + 1];
  return { id, object: group, position, radius: STONE_RADIUS, spot, sprite };
}
