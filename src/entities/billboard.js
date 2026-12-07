import * as THREE from 'three';

// The camera looks down at 50°, which squashes upright pictures.
// Stretching them by this factor makes sprites look like their pixel art again.
const CAMERA_TILT_DEG = 50;
const HEIGHT_FIX = 1 / Math.cos(THREE.MathUtils.degToRad(CAMERA_TILT_DEG));

// Upright picture standing on the ground (feet at the origin), facing the camera.
// The camera never rotates, so the picture never needs to turn.
export function createBillboard(texture, width = 1) {
  const geometry = new THREE.PlaneGeometry(width, width * HEIGHT_FIX);
  geometry.translate(0, (width * HEIGHT_FIX) / 2, 0);
  const material = new THREE.MeshLambertMaterial({
    map: texture,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}
