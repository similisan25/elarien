import * as THREE from 'three';

const WIDTH = 0.8;
const HEIGHT = 0.1;
const CAMERA_TILT = THREE.MathUtils.degToRad(50);

// Small bar under a character that shows how far the attack is charged (0..1).
export function createChargeBar() {
  const group = new THREE.Group();
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDTH + 0.06, HEIGHT + 0.06),
    new THREE.MeshBasicMaterial({ color: '#2a1030', depthTest: false }),
  );
  const fillGeometry = new THREE.PlaneGeometry(WIDTH, HEIGHT);
  fillGeometry.translate(WIDTH / 2, 0, 0); // grows from the left
  const fillMaterial = new THREE.MeshBasicMaterial({ color: '#8fd3ff', depthTest: false });
  const fill = new THREE.Mesh(fillGeometry, fillMaterial);
  fill.position.set(-WIDTH / 2, 0, 0.001);
  back.renderOrder = 10;
  fill.renderOrder = 11;
  group.add(back, fill);
  group.rotation.x = -CAMERA_TILT; // face the camera
  group.position.set(0, 0.05, 0.55); // just in front of the feet

  return {
    object: group,
    set(charge) {
      fill.scale.x = Math.max(charge, 0.001);
      fillMaterial.color.set(charge >= 1 ? '#ffe04a' : '#8fd3ff');
    },
  };
}
