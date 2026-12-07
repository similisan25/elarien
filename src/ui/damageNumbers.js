import * as THREE from 'three';
import { el } from './dom.js';

// Numbers that rise above a target and fade out (damage, healing).
export const NUMBER_COLORS = {
  normal: '#ffffff',
  full: '#ffe04a',
  heal: '#6cff7a',
  hurt: '#ff7a7a',
  mana: '#7ac8ff',
  silver: '#e4ecf8',
};
const LIFETIME = 0.9;
const projected = new THREE.Vector3();

export function createDamageNumbers() {
  const layer = el('div', { className: 'damage-layer' });
  document.body.appendChild(layer);
  const active = [];

  return {
    show(position, value, kind = 'normal') {
      const node = el('div', { className: 'damage-number', textContent: String(value) });
      node.style.color = NUMBER_COLORS[kind];
      layer.appendChild(node);
      active.push({ node, position: position.clone().setY(position.y + 1.4), time: 0 });
    },
    update(dt, camera) {
      for (let i = active.length - 1; i >= 0; i--) {
        const n = active[i];
        n.time += dt;
        if (n.time >= LIFETIME) {
          n.node.remove();
          active.splice(i, 1);
          continue;
        }
        projected.copy(n.position).setY(n.position.y + n.time * 0.8).project(camera);
        const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;
        n.node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        n.node.style.opacity = String(Math.min(1, (LIFETIME - n.time) * 4));
      }
    },
  };
}
