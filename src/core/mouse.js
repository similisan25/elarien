import * as THREE from 'three';

// Mouse position and clicks, plus the point on the ground the mouse points at.
const ndc = new THREE.Vector2();
const clicks = new Set(); // 0 = left, 2 = right; cleared every frame
const raycaster = new THREE.Raycaster();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

window.addEventListener('mousemove', (e) => {
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
});
window.addEventListener('mousedown', (e) => {
  if (e.target.tagName === 'CANVAS') clicks.add(e.button);
});
window.addEventListener('contextmenu', (e) => {
  if (e.target.tagName === 'CANVAS') e.preventDefault();
});

export function wasClicked(button) {
  return clicks.has(button);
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
