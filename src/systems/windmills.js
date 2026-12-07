import { createWindmill } from '../entities/windmill.js';

// The windmills of a map. Once one turns, its text (map property "text") appears.
export function createWindmills({ scene, map, grid, toast }) {
  const list = (map.windmills ?? []).map((info) => {
    const mill = createWindmill({ info, grid, onTurn: () => info.text && toast.show(info.text) });
    scene.add(mill.object);
    return mill;
  });
  return {
    list,
    update(dt) {
      for (const mill of list) mill.update(dt);
    },
  };
}
