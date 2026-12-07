// Canvas that plays a character's walk animation (facing down), large and pixel-sharp.
const FRAME = 16;
const WALK_ROWS = [0, 1, 2, 3];

export function createSpritePreview(sheetUrl, scale = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = FRAME * scale;
  const ctx = canvas.getContext('2d');
  const image = new Image();
  image.src = sheetUrl;

  let running = true;
  let walking = false;
  function draw(time) {
    if (!running) return;
    const row = walking ? WALK_ROWS[Math.floor(time / 125) % WALK_ROWS.length] : 0;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (image.complete) {
      ctx.drawImage(image, 0, row * FRAME, FRAME, FRAME, 0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  return {
    canvas,
    setWalking(value) {
      walking = value;
    },
    stop() {
      running = false;
    },
  };
}
