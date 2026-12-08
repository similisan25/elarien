import * as THREE from 'three';

// Mouse position and clicks, plus the point on the ground the mouse points at.
const ndc = new THREE.Vector2();
const clicks = new Set(); // 0 = left, 2 = right; cleared every frame
const held = new Set(); // buttons held down right now
const raycaster = new THREE.Raycaster();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

window.addEventListener('mousemove', (e) => {
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
});
window.addEventListener('mousedown', (e) => {
  if (e.target.tagName === 'CANVAS') {
    clicks.add(e.button);
    held.add(e.button);
  }
});
window.addEventListener('mouseup', (e) => held.delete(e.button));
window.addEventListener('blur', () => held.clear());
window.addEventListener('contextmenu', (e) => {
  if (e.target.tagName === 'CANVAS') e.preventDefault();
});

export function wasClicked(button) {
  return clicks.has(button);
}

export function isMouseDown(button) {
  return held.has(button);
}

export function endMouseFrame() {
  clicks.clear();
}

// Where the mouse ray hits a flat plane at height y (result written into target).
export function mouseGroundPoint(camera, y, target) {
  raycaster.setFromCamera(ndc, camera);
  plane.constant = -y;
  return raycaster.ray.intersectPlane(plane, target);
}

// Where the mouse ray hits an upright plane facing the camera at depth z (the dragon flight).
const upright = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
export function mouseUprightPoint(camera, z, target) {
  raycaster.setFromCamera(ndc, camera);
  upright.constant = -z;
  return raycaster.ray.intersectPlane(upright, target);
}
