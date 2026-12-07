import * as THREE from 'three';
import { moveDirection } from '../core/input.js';

const SPEED = 4; // world units per second, same as the later player

// Temporary marker to test the camera: moves with WASD and floats over the ground.
// It is replaced by the real player character in step 3 (no collision here).
export function createDebugMarker(grid, start) {
  const mesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.3),
    new THREE.MeshLambertMaterial({ color: '#ffcf6b', emissive: '#a05000', emissiveIntensity: 0.4 }),
  );
  mesh.castShadow = true;
  const position = new THREE.Vector3(start[0] + 0.5, 0, start[1] + 0.5);
  position.y = grid.surfaceHeight(position.x, position.z);

  function update(dt, time) {
    const dir = moveDirection();
    position.x = THREE.MathUtils.clamp(position.x + dir.x * SPEED * dt, 0.3, grid.width - 0.3);
    position.z = THREE.MathUtils.clamp(position.z + dir.z * SPEED * dt, 0.3, grid.height - 0.3);
    // Glide smoothly up and down steps instead of jumping.
    const ground = grid.surfaceHeight(position.x, position.z);
    position.y += (ground - position.y) * (1 - Math.exp(-12 * dt));
    mesh.position.set(position.x, position.y + 0.6 + Math.sin(time * 3) * 0.08, position.z);
    mesh.rotation.y += dt * 1.5;
  }

  return { mesh, position, update };
}
