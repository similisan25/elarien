// Decides where characters may walk on the terrain grid.
// Rules: not outside the map, not into water, and at most one height level up or down.
const MAX_STEP = 1;

export function createWalkability(grid) {
  function cellAllowed(x, z, fromLevel) {
    if (!grid.inside(x, z) || grid.groundAt(x, z) === 'w') return false;
    return Math.abs(grid.levelAt(x, z) - fromLevel) <= MAX_STEP;
  }

  // Is a circle (radius r) at (px, pz) free, coming from height level fromLevel?
  function areaAllowed(px, pz, r, fromLevel) {
    for (const [ox, oz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      if (!cellAllowed(Math.floor(px + ox), Math.floor(pz + oz), fromLevel)) return false;
    }
    return true;
  }

  // Moves position by (dx, dz) as far as allowed. Each axis is tried on its own,
  // so a character slides along walls instead of getting stuck.
  function move(position, dx, dz, radius) {
    const fromLevel = grid.levelAt(Math.floor(position.x), Math.floor(position.z));
    if (areaAllowed(position.x + dx, position.z, radius, fromLevel)) position.x += dx;
    if (areaAllowed(position.x, position.z + dz, radius, fromLevel)) position.z += dz;
  }

  return { move };
}
