import * as THREE from 'three';

// Soft evening light: violet sky light from above, warm sun from the side.
export function createLights() {
  const group = new THREE.Group();
  group.add(new THREE.HemisphereLight('#ffe6f2', '#5a3a7a', 1.6));
  const sun = new THREE.DirectionalLight('#ffd2a8', 1.8);
  sun.position.set(-6, 10, 4);
  group.add(sun);
  return group;
}
