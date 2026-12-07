// Cherry blossom petals drifting across the screen (title screen decoration).
const COUNT = 40;
const COLORS = ['#ffd1e3', '#ffb7d2', '#ffe6f0', '#f9a8c8'];
const GOLD = ['#ffe27a', '#ffd04a', '#fff1b0', '#f5b93a'];

export function startPetals() {
  const canvas = document.createElement('canvas');
  canvas.className = 'petals';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  let palette = COLORS;
  const spawn = (anywhere) => ({
    x: Math.random() * canvas.width,
    y: anywhere ? Math.random() * canvas.height : -10,
    size: 4 + Math.floor(Math.random() * 4),
    speed: 30 + Math.random() * 40,
    drift: 20 + Math.random() * 30,
    phase: Math.random() * Math.PI * 2,
    color: palette[Math.floor(Math.random() * palette.length)],
  });
  const petals = Array.from({ length: COUNT }, () => spawn(true));

  let running = true;
  let last = performance.now();
  function frame(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of petals) {
      p.y += p.speed * dt;
      p.phase += dt * 2;
      p.x += (p.drift * Math.sin(p.phase) + 25) * dt;
      if (p.y > canvas.height + 10 || p.x > canvas.width + 10) Object.assign(p, spawn(false));
      ctx.fillStyle = p.color;
      // Square "pixel" petals, two blocks for a little shape.
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size * 2, p.size);
      ctx.fillRect(Math.round(p.x) + p.size, Math.round(p.y) + p.size, p.size, p.size);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    // Secret title code: all petals turn golden.
    golden() {
      palette = GOLD;
      petals.forEach((p) => (p.color = GOLD[Math.floor(Math.random() * GOLD.length)]));
    },
    stop() {
      running = false;
      window.removeEventListener('resize', resize);
      canvas.remove();
    },
  };
}
