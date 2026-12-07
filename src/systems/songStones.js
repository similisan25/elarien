import { createSongStone } from '../entities/songStone.js';

const TOUCH_RANGE = 1.3; // this close to a stone counts as visiting it
const LEAVE_RANGE = 2.2; // must walk this far away before the stone reacts again

// Song stones of a map (save points, design.md, section 14). Visiting one calls
// onVisit(stone) once; it reacts again after the hero has walked away.
export function createSongStones({ scene, map, grid, onVisit }) {
  const stones = (map.songStones ?? []).map((spawn) => {
    const stone = createSongStone({ id: spawn.id, cell: [spawn.x, spawn.z], grid });
    scene.add(stone.object);
    return stone;
  });
  const near = new Set();
  let time = 0;

  return {
    list: stones,
    update(dt, player) {
      time += dt;
      for (const stone of stones) {
        // A faint shimmer, so the stones look alive.
        stone.sprite.material.color.setScalar(1 + 0.12 * Math.sin(time * 2.5));
        if (!player || player.combat.state.life <= 0) continue;
        const d = Math.hypot(stone.position.x - player.position.x, stone.position.z - player.position.z);
        if (d < TOUCH_RANGE && !near.has(stone)) {
          near.add(stone);
          onVisit(stone);
        } else if (d > LEAVE_RANGE) {
          near.delete(stone);
        }
      }
    },
    // After loading: the hero stands at a stone already, so it should not save again at once.
    markNear(player) {
      near.clear();
      for (const stone of stones) {
        if (Math.hypot(stone.position.x - player.position.x, stone.position.z - player.position.z) < LEAVE_RANGE) near.add(stone);
      }
    },
  };
}
