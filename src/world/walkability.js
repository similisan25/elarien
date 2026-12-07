// Decides where characters may walk on the terrain grid.
// Rules: not outside the map, not into water or houses/trees, and at most one height level up or down.
const MAX_STEP = 1;

export function createWalkability(grid) {
  function cellAllowed(x, z, fromLevel) {
    if (!grid.inside(x, z) || grid.groundAt(x, z) === 'w' || grid.isBlocked(x, z)) return false;
    return Math.abs(grid.levelAt(x, z) - fromLevel) <= MAX_STEP;
  }

  // Is a circle (radius r) at (px, pz) free, coming from height level fromLevel?
  function areaAllowed(px, pz, r, fromLevel) {
    for (const [ox, oz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      if (!cellAllowed(Math.floor(px + ox), Math.floor(pz + oz), fromLevel)) return false;
    }
    return true;
  }

  // Would a circle at (px, pz) bump into one of the blockers ({ position, radius })?
  // Only counts if the move brings it closer, so nobody gets stuck inside another.
  function bumps(px, pz, radius, blockers, from) {
    for (const b of blockers) {
      const min = radius + b.radius;
      const now = Math.hypot(px - b.position.x, pz - b.position.z);
      const before = Math.hypot(from.x - b.position.x, from.z - b.position.z);
      if (now < min && now < before) return true;
    }
    return false;
  }

  // Moves position by (dx, dz) as far as allowed. Each axis is tried on its own,
  // so a character slides along walls instead of getting stuck.
  // blockers: other characters that cannot be walked through (optional).
  function move(position, dx, dz, radius, blockers = []) {
    const fromLevel = grid.levelAt(Math.floor(position.x), Math.floor(position.z));
    const x = position.x + dx;
    if (areaAllowed(x, position.z, radius, fromLevel) && !bumps(x, position.z, radius, blockers, position)) position.x = x;
    const z = position.z + dz;
    if (areaAllowed(position.x, z, radius, fromLevel) && !bumps(position.x, z, radius, blockers, position)) position.z = z;
  }

  return { move };
}
