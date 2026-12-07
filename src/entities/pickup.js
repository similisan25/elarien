import * as THREE from 'three';
import { loadPixelTexture } from '../world/tileset.js';
import { itemIconUrl } from '../core/itemAssets.js';
import { createBlobShadow } from './blobShadow.js';
import silverCoinUrl from '../../assets/custom/SilverCoin.png';
import items from '../../data/items.json';

const COIN_FRAMES = 4;
const textures = {};

function textureFor(url) {
  textures[url] ??= loadPixelTexture(url);
  return textures[url];
}

// The spinning silver coin texture is shared by all coins: one strip of 4 frames.
const coinTexture = textureFor(silverCoinUrl);
coinTexture.repeat.set(1 / COIN_FRAMES, 1);
let coinTime = 0;

export function animateCoins(dt) {
  coinTime += dt;
  coinTexture.offset.x = (Math.floor(coinTime * 8) % COIN_FRAMES) / COIN_FRAMES;
}

// Something lying on the ground that the hero can pick up: silver or an item.
// drop: { silver: n } or { item: id, count: n }
export function createPickup(drop, position) {
  const isSilver = drop.silver !== undefined;
  const material = new THREE.SpriteMaterial({
    map: isSilver ? coinTexture : textureFor(itemIconUrl(items[drop.item].icon)),
    alphaTest: 0.5,
  });
  const sprite = new THREE.Sprite(material);
  sprite.center.set(0.5, 0);
  const shadow = createBlobShadow(0.4);
  shadow.position.y = 0.02;
  const group = new THREE.Group();
  group.add(sprite, shadow);
  group.position.copy(position);

  return {
    drop,
    object: group,
    position: group.position,
    sprite,
    frames: isSilver ? COIN_FRAMES : 1,
    age: 0,
    // Hop out of the defeated enemy in a small arc, then bob gently.
    velocity: { x: (Math.random() - 0.5) * 3, z: (Math.random() - 0.5) * 3 },
  };
}

// Size the picture by its pixels (16 pixels = 1 tile), once the image has loaded.
export function fitPickupToImage(pickup) {
  const image = pickup.sprite.material.map.image;
  if (pickup.fitted || !image?.width) return;
  const scale = 0.06; // world units per image pixel (a bit larger than the tiles, easier to see)
  pickup.sprite.scale.set((image.width / pickup.frames) * scale, image.height * scale, 1);
  pickup.fitted = true;
}
