import { loadPixelTexture } from '../world/tileset.js';

// Ninja Adventure sheets: 4 columns (down, up, left, right).
// Characters have 7 rows (0-3 walk, 4 attack, 5 jump), monsters 4 rows (walk).
// A few small sheets (old woman, child) have only 2 rows: they walk with those two.
const COLUMNS = 4;
const DIRECTION_COLUMN = { down: 0, up: 1, left: 2, right: 3 };
const WALK_ROWS = [0, 1, 2, 3];
const POSE_ROW = { attack: 4, dodge: 5 };
const WALK_FPS = 8;

// Shows one frame of a sprite sheet on a texture and plays the walk animation.
export function createSpriteAnimator(sheetUrl, rows = 7) {
  const texture = loadPixelTexture(sheetUrl);
  texture.repeat.set(1 / COLUMNS, 1 / rows);

  let direction = 'down';
  let pose = 'idle'; // idle, walk, attack, dodge
  let frameTime = 0;

  function update(dt) {
    frameTime = pose === 'walk' ? frameTime + dt : 0;
    let row = 0;
    if (pose === 'walk') {
      const walkRows = WALK_ROWS.filter((r) => r < rows);
      row = walkRows[Math.floor(frameTime * WALK_FPS) % walkRows.length];
    }
    else if (POSE_ROW[pose] !== undefined && POSE_ROW[pose] < rows) row = POSE_ROW[pose];
    texture.offset.set(DIRECTION_COLUMN[direction] / COLUMNS, 1 - (row + 1) / rows);
  }

  return {
    texture,
    update,
    setDirection(dir) {
      direction = dir;
    },
    setPose(value) {
      pose = value;
    },
  };
}

// Picks one of the four sprite directions for a movement or aim vector.
export function directionFromVector(x, z) {
  if (Math.abs(x) > Math.abs(z)) return x > 0 ? 'right' : 'left';
  return z > 0 ? 'down' : 'up';
}

// A small animal sheet: a few frames side by side, all facing the viewer (e.g. the cow).
// Same use as createSpriteAnimator; it simply flips between its frames.
export function createStripAnimator(sheetUrl, frames) {
  const texture = loadPixelTexture(sheetUrl);
  texture.repeat.set(1 / frames, 1);
  let time = Math.random() * 3;
  return {
    texture,
    update(dt) {
      time += dt;
      texture.offset.set(Math.floor(time * 1.5) % frames / frames, 0);
    },
    setDirection() {},
    setPose() {},
  };
}
