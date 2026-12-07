// Reads a terrain map (heights + ground types) and answers questions about it.
// Cell (x, z) covers the world area x..x+1, z..z+1.
export const LEVEL_HEIGHT = 0.5; // world units per height level
export const WATER_DEPTH = 0.15; // water surface sits this far below the next level

export function createTerrainGrid(map) {
  const { width, height } = map;
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;

  const levelAt = (x, z) => (inside(x, z) ? Number(map.heights[z][x]) : null);
  const groundAt = (x, z) => (inside(x, z) ? map.ground[z][x] : null);
  // Cells covered by houses, trees or rocks (filled in by the decorations).
  const blocked = new Set();
  const block = (x, z) => blocked.add(`${x},${z}`);
  const isBlocked = (x, z) => blocked.has(`${x},${z}`);
  const topY = (x, z) => levelAt(x, z) * LEVEL_HEIGHT;

  // Height of the walkable surface at a world position (water counts as its surface).
  function surfaceHeight(wx, wz) {
    const x = Math.floor(wx);
    const z = Math.floor(wz);
    if (!inside(x, z)) return 0;
    const y = topY(x, z);
    return groundAt(x, z) === 'w' ? y + LEVEL_HEIGHT - WATER_DEPTH : y;
  }

  return { width, height, inside, levelAt, groundAt, topY, surfaceHeight, block, isBlocked };
}
