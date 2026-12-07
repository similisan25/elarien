import * as THREE from 'three';

// Slow round trip over the map, shown behind the title screen.
export function createTitleCameraPath(grid) {
  const target = new THREE.Vector3();
  const cx = grid.width / 2;
  const cz = grid.height / 2;
  return {
    target,
    update(time) {
      const a = time * 0.05;
      target.set(cx + Math.cos(a) * grid.width * 0.25, 1, cz + Math.sin(a) * grid.height * 0.2);
    },
  };
}
