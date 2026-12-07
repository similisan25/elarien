import * as THREE from 'three';

const VIEW_ANGLE_DEG = 50; // looking down at the world from above
const DISTANCE = 20;

// Perspective camera with a fixed tilt, looking at the given target.
export function createCamera(target = new THREE.Vector3()) {
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 200);
  const angle = THREE.MathUtils.degToRad(VIEW_ANGLE_DEG);
  camera.position.set(
    target.x,
    target.y + Math.sin(angle) * DISTANCE,
    target.z + Math.cos(angle) * DISTANCE,
  );
  camera.lookAt(target);
  return camera;
}
