import * as THREE from 'three';

const TOP_COLOR = '#5b2a86'; // violet
const BOTTOM_COLOR = '#f7a8c4'; // pink

// Sky as a screen-filling colour gradient: violet at the top, pink at the horizon.
export function createSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, TOP_COLOR);
  gradient.addColorStop(0.75, BOTTOM_COLOR);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Distant terrain fades into the pink of the horizon.
export const FOG_COLOR = new THREE.Color(BOTTOM_COLOR);
