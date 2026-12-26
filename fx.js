// RENT'S DUE: small movements that make things feel good. Nothing in here changes the rules.
const CALM = matchMedia('(prefers-reduced-motion: reduce)');
const POOL = Array.from({ length: 140 }, () => ({ life: 0 })); // reused, so bursts never pile up
let brush = null, lastFrame = 0, drawing = false;

// How each kind looks and moves. Speeds are in pixels per second.
const BURSTS = {
  coin:     { n: 12, speed: [160, 330], up: 190, fall: 900, life: [0.55, 0.85], size: [6, 9] },
  heart:    { n: 9, speed: [40, 120], up: 130, fall: -30, life: [0.7, 1.1], size: [7, 12] },
  star:     { n: 10, speed: [90, 210], up: 110, fall: 380, life: [0.5, 0.8], size: [5, 9] },
  dust:     { n: 8, speed: [30, 95], up: 16, fall: -20, life: [0.3, 0.5], size: [5, 10] },
  confetti: { n: 90, speed: [180, 620], up: 420, fall: 620, life: [1.4, 2.6], size: [6, 11] },
};
const CONFETTI = ['#FFA630', '#159A9C', '#EF6351', '#FFC93C', '#5DB7E8', '#FFFFFF'];

function burst(kind, x, y, share = 1) {
  if (CALM.matches) return;
  const b = BURSTS[kind];
  if (!brush) {
    const canvas = document.createElement('canvas');
    canvas.id = 'fx';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    brush = canvas.getContext('2d');
  }
  let left = Math.round(b.n * share);
  POOL.forEach(p => {
    if (p.life > 0 || left < 1) return;
    left--;
    const angle = Math.random() * Math.PI * 2, speed = b.speed[0] + Math.random() * (b.speed[1] - b.speed[0]);
    const life = b.life[0] + Math.random() * (b.life[1] - b.life[0]);
    Object.assign(p, { kind, x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * 0.6 - b.up, life, total: life, spin: Math.random() * 6, turn: 4 + Math.random() * 8, size: b.size[0] + Math.random() * (b.size[1] - b.size[0]), colour: CONFETTI[Math.floor(Math.random() * CONFETTI.length)] });
  });
  if (!drawing) { drawing = true; lastFrame = performance.now(); requestAnimationFrame(paint); }
}
const burstOn = (kind, el, share) => { if (!el) return; const r = el.getBoundingClientRect(); burst(kind, r.left + r.width / 2, r.top + r.height / 2, share); };

function paint(now) {
  const step = Math.min(0.04, (now - lastFrame) / 1000), canvas = brush.canvas, sharp = devicePixelRatio || 1;
  lastFrame = now;
  if (canvas.width !== Math.round(innerWidth * sharp) || canvas.height !== Math.round(innerHeight * sharp)) { canvas.width = Math.round(innerWidth * sharp); canvas.height = Math.round(innerHeight * sharp); }
  brush.setTransform(sharp, 0, 0, sharp, 0, 0);
  brush.clearRect(0, 0, innerWidth, innerHeight);
  let alive = 0;
  POOL.forEach(p => {
    if (p.life <= 0) return;
    p.life -= step;
    if (p.life <= 0) return;
    alive++;
    p.vy += BURSTS[p.kind].fall * step;
    p.vx *= 1 - 1.6 * step;
    p.x += p.vx * step;
    p.y += p.vy * step;
    p.spin += p.turn * step;
    brush.save();
    brush.globalAlpha = Math.min(1, p.life / p.total * 2.5);
    brush.translate(p.x, p.y);
    PAINT[p.kind](p);
    brush.restore();
  });
  if (alive) requestAnimationFrame(paint);
  else { drawing = false; brush.clearRect(0, 0, innerWidth, innerHeight); }
}
const HEART_PATH = new Path2D('M0 6C-8 0 -9 -4 -7 -7C-5 -10 -1 -9 0 -6C1 -9 5 -10 7 -7C9 -4 8 0 0 6Z');
const STAR_PATH = new Path2D('M0 -9L2.500 -2.500L9 0L2.500 2.500L0 9L-2.500 2.500L-9 0L-2.500 -2.500Z');
const PAINT = {
  coin: p => { brush.scale(Math.max(0.15, Math.abs(Math.cos(p.spin))), 1); disc(p.size, '#B57F12'); disc(p.size * 0.82, '#FFC93C'); disc(p.size * 0.45, '#FFE38A'); },
  heart: p => { brush.scale(p.size / 8, p.size / 8); brush.fillStyle = '#EF4B5F'; brush.fill(HEART_PATH); },
  star: p => { brush.rotate(p.spin * 0.4); brush.scale(p.size / 8, p.size / 8); brush.fillStyle = '#FFD766'; brush.fill(STAR_PATH); },
  dust: p => { brush.globalAlpha *= 0.5; disc(p.size * (1.6 - p.life / p.total), '#FFFFFF'); },
  confetti: p => { brush.rotate(p.spin * 0.5); brush.scale(1, Math.cos(p.spin)); brush.fillStyle = p.colour; brush.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); },
};
function disc(r, colour) { brush.fillStyle = colour; brush.beginPath(); brush.arc(0, 0, r, 0, Math.PI * 2); brush.fill(); }

// Restarts a CSS animation by adding its class again.
function kick(el, name) {
  if (!el) return;
  el.classList.remove(name);
  void el.getBoundingClientRect();
  el.classList.add(name);
  el.addEventListener('animationend', () => el.classList.remove(name), { once: true });
}
const shake = () => kick(document.getElementById('game'), 'shake');
const flashPlace = id => document.querySelectorAll(`.place[data-loc="${id}"]`).forEach(el => kick(el, 'arrive'));

