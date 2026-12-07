import * as THREE from 'three';

let sharedTexture = null;

// Soft round texture, created once and shared by all shadows.
function shadowTexture() {
  if (sharedTexture) return sharedTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(16, 16, 2, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(30, 10, 40, 0.55)');
  gradient.addColorStop(1, 'rgba(30, 10, 40, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);
  sharedTexture = new THREE.CanvasTexture(canvas);
  return sharedTexture;
}

// Dark oval on the ground under a character, so it looks grounded.
export function createBlobShadow(size = 0.8) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size * 0.6),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}
