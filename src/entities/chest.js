import * as THREE from 'three';
import { loadPixelTexture } from '../world/tileset.js';
import { createBlobShadow } from './blobShadow.js';
import chestUrl from '../../assets/ninja-adventure/Items/Treasure/LittleTreasureChest.png';

export const CHEST_RADIUS = 0.35;

// A treasure chest standing on a tile. Shows the closed or open picture.
export function createChest({ id, cell, grid, opened }) {
  const texture = loadPixelTexture(chestUrl); // 2 frames side by side: closed, open
  texture.repeat.set(0.5, 1);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, alphaTest: 0.5 }));
  sprite.center.set(0.5, 0);
  sprite.scale.set(0.8, 0.8, 1);
  const shadow = createBlobShadow(0.8);
  shadow.position.y = 0.02;
  const group = new THREE.Group();
  group.add(sprite, shadow);

  const position = group.position;
  position.set(cell[0] + 0.5, 0, cell[1] + 0.5);
  position.y = grid.surfaceHeight(position.x, position.z);

  const chest = {
    id,
    object: group,
    position,
    radius: CHEST_RADIUS,
    opened: false,
    setOpened(value) {
      chest.opened = value;
      texture.offset.x = value ? 0.5 : 0;
    },
  };
  chest.setOpened(opened);
  return chest;
}
