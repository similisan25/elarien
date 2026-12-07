import * as THREE from 'three';
import { el } from './dom.js';

const projected = new THREE.Vector3();

// Small "E" bubble above whatever the player can talk to right now.
export function createInteractPrompt() {
  const node = el('div', { className: 'interact-prompt', textContent: 'E' });
  node.hidden = true;
  document.body.appendChild(node);

  return {
    // position: world position of the target's feet, or null to hide.
    update(position, camera) {
      node.hidden = !position;
      if (!position) return;
      projected.set(position.x, position.y + 1.9, position.z).project(camera);
      const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;
      node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    },
  };
}
