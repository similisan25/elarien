import { loadPixelTexture } from '../world/tileset.js';

// Ninja Adventure character sheets: 4 columns (down, up, left, right), 7 rows.
// Rows 0-3 are the walk cycle; row 0 is also the standing pose.
const COLUMNS = 4;
const ROWS = 7;
const DIRECTION_COLUMN = { down: 0, up: 1, left: 2, right: 3 };
const WALK_ROWS = [0, 1, 2, 3];
const WALK_FPS = 8;

// Shows one frame of a sprite sheet on a texture and plays the walk animation.
export function createSpriteAnimator(sheetUrl) {
  const texture = loadPixelTexture(sheetUrl);
  texture.repeat.set(1 / COLUMNS, 1 / ROWS);

  let direction = 'down';
  let walking = false;
  let frameTime = 0;

  function showFrame(column, row) {
    texture.offset.set(column / COLUMNS, 1 - (row + 1) / ROWS);
  }

  function update(dt) {
    frameTime = walking ? frameTime + dt : 0;
    const row = walking ? WALK_ROWS[Math.floor(frameTime * WALK_FPS) % WALK_ROWS.length] : 0;
    showFrame(DIRECTION_COLUMN[direction], row);
  }

  return {
    texture,
    update,
    setDirection(dir) {
      direction = dir;
    },
    setWalking(value) {
      walking = value;
    },
  };
}
