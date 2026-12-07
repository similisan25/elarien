import * as THREE from 'three';

// Soft evening light: violet sky light from above, warm sun from the side with soft shadows.
// night: dim blue moonlight instead.
export function createLights(center, size, night = false) {
  const group = new THREE.Group();
  group.add(night ? new THREE.HemisphereLight('#7a8cff', '#1a1030', 0.7) : new THREE.HemisphereLight('#ffe6f2', '#5a3a7a', 1.5));

  const sun = night ? new THREE.DirectionalLight('#9fb4ff', 0.9) : new THREE.DirectionalLight('#ffd2a8', 2.0);
  sun.position.set(center.x - 16, 20, center.z + 8); // from the front-left, so cliffs facing the camera are lit
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const half = size / 2 + 4;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 60 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  group.add(sun, sun.target);
  return group;
}
