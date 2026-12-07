import * as THREE from 'three';

// A floating, spinning cube to check that rendering and the game loop work.
export function createTestCube(position) {
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.8, 0.8),
    new THREE.MeshLambertMaterial({ color: '#ffcf6b', emissive: '#7a3b00', emissiveIntensity: 0.3 }),
  );
  const baseY = position.y + 1.2;
  cube.position.set(position.x, baseY, position.z);

  cube.userData.update = (dt, time) => {
    cube.rotation.x += dt * 0.7;
    cube.rotation.y += dt * 1.1;
    cube.position.y = baseY + Math.sin(time * 2) * 0.15;
  };
  return cube;
}
