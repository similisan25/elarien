import * as THREE from 'three';

export const VIEW_ANGLE_DEG = 50; // fixed tilt: looking down at the world from above
const DISTANCE = 16; // distance from the camera to the followed point
const FOLLOW_SPEED = 4; // higher = camera catches up faster

// Perspective camera with a fixed angle that smoothly follows a target point.
// The camera never rotates, so sprites can always face the same way.
export function createCameraRig() {
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 200);
  const angle = THREE.MathUtils.degToRad(VIEW_ANGLE_DEG);
  const offset = new THREE.Vector3(0, Math.sin(angle) * DISTANCE, Math.cos(angle) * DISTANCE);
  const focus = new THREE.Vector3();

  function apply() {
    camera.position.copy(focus).add(offset);
    camera.lookAt(focus);
  }

  return {
    camera,
    // Jump straight to the target (e.g. at the start or after a map change).
    snapTo(target) {
      focus.copy(target);
      apply();
    },
    // Move a part of the way towards the target each frame (frame-rate independent).
    follow(target, dt) {
      focus.lerp(target, 1 - Math.exp(-FOLLOW_SPEED * dt));
      apply();
    },
  };
}
