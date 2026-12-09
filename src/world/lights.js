import * as THREE from 'three';

// Soft evening light: violet sky light from above, warm sun from the side with soft shadows.
// night: dim blue moonlight instead. mood "moor": a violet sunset (Nebelmoor), "indoor": inside a house.
const MOODS = {
  day: { sky: ['#ffe6f2', '#5a3a7a', 1.5], sun: ['#ffd2a8', 2.0] },
  night: { sky: ['#7a8cff', '#1a1030', 0.7], sun: ['#9fb4ff', 0.9] },
  moor: { sky: ['#d8b0ff', '#3a1a5a', 1.35], sun: ['#ff9cc8', 1.7] },
  indoor: { sky: ['#ffe2c0', '#4a2a1a', 1.6], sun: ['#ffc890', 1.6] }, // warm lamp light in a house
};

export function createLights(center, size, night = false, mood = null) {
  const group = new THREE.Group();
  const light = MOODS[night ? 'night' : mood] ?? MOODS.day;
  group.add(new THREE.HemisphereLight(...light.sky));

  const sun = new THREE.DirectionalLight(...light.sun);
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
