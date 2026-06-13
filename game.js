const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI elements
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const finalScoreEl = document.getElementById('final-score');
const highScoreEl = document.getElementById('high-score');
const startScreen = document.getElementById('start-screen');
const gameoverScreen = document.getElementById('gameover-screen');

// ── Game State ──────────────────────────────────────────────
let state = 'idle'; // idle | playing | dead
let score = 0;
let highScore = 0;
let lives = 3;
let frame = 0;
let speed = 3;
let invincible = 0; // frames of invincibility after hit

// ── Player ──────────────────────────────────────────────────
const player = {
  x: 120,
  y: 200,
  w: 60,
  h: 28,
  vy: 0,
  gravity: 0.35,
  thrust: -6.5,
};

const keys = {};
window.addEventListener('keydown', e => keys[e.key] = true);
window.addEventListener('keyup',   e => keys[e.key] = false);

// ── Clouds ───────────────────────────────────────────────────
const clouds = [];
function spawnCloud() {
  clouds.push({
    x: canvas.width + 50,
    y: Math.random() * canvas.height * 0.7,
    w: 80 + Math.random() * 100,
    h: 30 + Math.random() * 30,
    spd: 0.6 + Math.random() * 0.8,
    alpha: 0.3 + Math.random() * 0.4,
  });
}
for (let i = 0; i < 6; i++) {
  spawnCloud();
  clouds[clouds.length - 1].x = Math.random() * canvas.width;
}

// ── Obstacles ────────────────────────────────────────────────
const obstacles = [];
const OBS_TYPES = ['bird', 'rock', 'plane'];
function spawnObstacle() {
  const type = OBS_TYPES[Math.floor(Math.random() * OBS_TYPES.length)];
  const h = type === 'rock' ? 40 + Math.random() * 30 : 30;
  obstacles.push({
    x: canvas.width + 20,
    y: 50 + Math.random() * (canvas.height - 120),
    w: type === 'rock' ? 35 : 45,
    h,
    type,
    spd: speed + Math.random() * 1.5,
    flap: 0,
  });
}

// ── Particles ─────────────────────────────────────────────────
const particles = [];
function burst(x, y, color, n = 12) {
  for (let i = 0; i < n; i++) {
    const angle = (Math.PI * 2 / n) * i + Math.random() * 0.5;
    const spd = 2 + Math.random() * 3;
    particles.push({ x, y, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd,
      life: 1, decay: 0.03 + Math.random() * 0.03, r: 3 + Math.random() * 4, color });
  }
}

// ── Stars ─────────────────────────────────────────────────────
const stars = Array.from({ length: 60 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * canvas.height * 0.55,
  r: Math.random() * 1.5,
  twinkle: Math.random() * Math.PI * 2,
}));

// ── Draw Helpers ──────────────────────────────────────────────
function drawPlane(x, y, w, h, ghost) {
  const alpha = ghost ? 0.4 + 0.3 * Math.sin(frame * 0.3) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Body
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.4, y + h * 0.5, w * 0.42, h * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nose cone
  ctx.fillStyle = '#c0d8f0';
  ctx.beginPath();
  ctx.moveTo(x + w, y + h * 0.5);
  ctx.lineTo(x + w * 0.62, y + h * 0.3);
  ctx.lineTo(x + w * 0.62, y + h * 0.7);
  ctx.closePath();
  ctx.fill();

  // Top wing
  ctx.fillStyle = '#5599dd';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.45, y + h * 0.3);
  ctx.lineTo(x + w * 0.6, y - h * 0.5);
  ctx.lineTo(x + w * 0.2, y + h * 0.2);
  ctx.closePath();
  ctx.fill();

  // Bottom wing
  ctx.fillStyle = '#3377bb';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.45, y + h * 0.7);
  ctx.lineTo(x + w * 0.6, y + h * 1.5);
  ctx.lineTo(x + w * 0.2, y + h * 0.8);
  ctx.closePath();
  ctx.fill();

  // Tail fin
  ctx.fillStyle = '#5599dd';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.1, y + h * 0.35);
  ctx.lineTo(x - w * 0.05, y - h * 0.15);
  ctx.lineTo(x + w * 0.15, y + h * 0.35);
  ctx.closePath();
  ctx.fill();

  // Engine glow
  ctx.shadowBlur = 12;
  ctx.shadowColor = '#ff8833';
  ctx.fillStyle = '#ff6600';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.05, y + h * 0.5, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Window
  ctx.fillStyle = '#00d4ff';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.62, y + h * 0.45, 5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBird(x, y, w, h, flap) {
  ctx.fillStyle = '#ff4444';
  const wingY = Math.sin(flap * 0.2) * 6;
  // Body
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.5, w * 0.35, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wings
  ctx.fillStyle = '#cc2222';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y + h * 0.4);
  ctx.lineTo(x + w * 0.15, y + h * 0.1 - wingY);
  ctx.lineTo(x + w * 0.5, y + h * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y + h * 0.4);
  ctx.lineTo(x + w * 0.85, y + h * 0.1 + wingY);
  ctx.lineTo(x + w * 0.5, y + h * 0.55);
  ctx.closePath();
  ctx.fill();
  // Beak
  ctx.fillStyle = '#ffaa00';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.85, y + h * 0.45);
  ctx.lineTo(x + w, y + h * 0.5);
  ctx.lineTo(x + w * 0.85, y + h * 0.55);
  ctx.closePath();
  ctx.fill();
}

function drawRock(x, y, w, h) {
  ctx.fillStyle = '#778899';
  ctx.shadowBlur = 6;
  ctx.shadowColor = '#334455';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, y);
  ctx.lineTo(x + w * 0.8, y + h * 0.1);
  ctx.lineTo(x + w, y + h * 0.5);
  ctx.lineTo(x + w * 0.75, y + h);
  ctx.lineTo(x + w * 0.1, y + h);
  ctx.lineTo(x, y + h * 0.6);
  ctx.lineTo(x + w * 0.1, y + h * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // highlight
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, y + h * 0.05);
  ctx.lineTo(x + w * 0.6, y + h * 0.08);
  ctx.lineTo(x + w * 0.5, y + h * 0.35);
  ctx.lineTo(x + w * 0.2, y + h * 0.2);
  ctx.closePath();
  ctx.fill();
}

function drawEnemyPlane(x, y, w, h) {
  ctx.fillStyle = '#cc3333';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.4, y + h * 0.5, w * 0.42, h * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#aa1111';
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.5);
  ctx.lineTo(x + w * 0.38, y + h * 0.3);
  ctx.lineTo(x + w * 0.38, y + h * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff6666';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.45, y + h * 0.3);
  ctx.lineTo(x + w * 0.6, y - h * 0.5);
  ctx.lineTo(x + w * 0.2, y + h * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w * 0.45, y + h * 0.7);
  ctx.lineTo(x + w * 0.6, y + h * 1.5);
  ctx.lineTo(x + w * 0.2, y + h * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff3333';
  ctx.shadowBlur = 12;
  ctx.shadowColor = '#ff0000';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.95, y + h * 0.5, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawCloud(c) {
  ctx.save();
  ctx.globalAlpha = c.alpha;
  ctx.fillStyle = '#cce8ff';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, c.w * 0.5, c.h * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(c.x + c.w * 0.3, c.y - c.h * 0.1, c.w * 0.35, c.h * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(c.x - c.w * 0.3, c.y + c.h * 0.05, c.w * 0.3, c.h * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ── Collision ─────────────────────────────────────────────────
function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh, pad = 8) {
  return ax + pad < bx + bw - pad &&
         ax + aw - pad > bx + pad &&
         ay + pad < by + bh - pad &&
         ay + ah - pad > by + pad;
}

// ── Main Loop ─────────────────────────────────────────────────
function update() {
  if (state !== 'playing') return;
  frame++;

  // Speed ramp
  speed = 3 + score * 0.003;

  // Player physics
  const up = keys['ArrowUp'] || keys['w'] || keys['W'];
  if (up) player.vy = player.thrust;
  player.vy += player.gravity;
  player.vy = Math.max(-8, Math.min(player.vy, 10));
  player.y += player.vy;

  // Boundary
  if (player.y < 0) { player.y = 0; player.vy = 0; }
  if (player.y + player.h > canvas.height) { player.y = canvas.height - player.h; player.vy = 0; hitPlayer(); }

  // Clouds
  if (frame % 90 === 0) spawnCloud();
  for (let i = clouds.length - 1; i >= 0; i--) {
    clouds[i].x -= clouds[i].spd;
    if (clouds[i].x < -200) clouds.splice(i, 1);
  }

  // Stars twinkle
  stars.forEach(s => s.twinkle += 0.04);

  // Obstacles
  const spawnRate = Math.max(60, 130 - score * 0.05);
  if (frame % Math.floor(spawnRate) === 0) spawnObstacle();
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.x -= o.spd;
    o.flap++;
    if (o.x + o.w < 0) {
      obstacles.splice(i, 1);
      score += 10;
      scoreEl.textContent = score;
      continue;
    }
    if (invincible === 0 && rectsOverlap(player.x, player.y, player.w, player.h, o.x, o.y, o.w, o.h)) {
      burst(player.x + player.w / 2, player.y + player.h / 2, '#ff6600');
      obstacles.splice(i, 1);
      hitPlayer();
    }
  }

  // Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.1;
    p.life -= p.decay;
    if (p.life <= 0) particles.splice(i, 1);
  }

  if (invincible > 0) invincible--;

  // Increase score over time
  if (frame % 6 === 0) {
    score++;
    scoreEl.textContent = score;
  }
}

function hitPlayer() {
  lives--;
  livesEl.textContent = lives;
  invincible = 90;
  if (lives <= 0) endGame();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#0d1b3e');
  sky.addColorStop(0.5, '#1a3a6b');
  sky.addColorStop(1, '#2d6a8f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Stars
  stars.forEach(s => {
    ctx.save();
    ctx.globalAlpha = 0.4 + 0.4 * Math.sin(s.twinkle);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Sun / Moon glow
  ctx.save();
  ctx.globalAlpha = 0.15;
  const glow = ctx.createRadialGradient(680, 60, 0, 680, 60, 90);
  glow.addColorStop(0, '#ffffaa');
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(590, 0, 180, 150);
  ctx.restore();

  // Clouds
  clouds.forEach(drawCloud);

  // Obstacles
  obstacles.forEach(o => {
    if (o.type === 'bird') drawBird(o.x, o.y, o.w, o.h, o.flap);
    else if (o.type === 'rock') drawRock(o.x, o.y, o.w, o.h);
    else drawEnemyPlane(o.x, o.y, o.w, o.h);
  });

  // Engine trail
  if (state === 'playing') {
    const trail = ctx.createLinearGradient(player.x - 40, 0, player.x, 0);
    trail.addColorStop(0, 'transparent');
    trail.addColorStop(1, 'rgba(255,140,0,0.6)');
    ctx.fillStyle = trail;
    ctx.fillRect(player.x - 40, player.y + player.h * 0.4, 40, 8);
  }

  // Player
  if (state === 'playing') {
    drawPlane(player.x, player.y, player.w, player.h, invincible > 0);
  }

  // Particles
  particles.forEach(p => {
    ctx.save();
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

// ── Game Control ──────────────────────────────────────────────
function startGame() {
  state = 'playing';
  score = 0;
  lives = 3;
  frame = 0;
  speed = 3;
  invincible = 0;
  player.y = canvas.height / 2;
  player.vy = 0;
  obstacles.length = 0;
  particles.length = 0;
  scoreEl.textContent = '0';
  livesEl.textContent = '3';
  startScreen.classList.add('hidden');
  gameoverScreen.classList.add('hidden');
}

function endGame() {
  state = 'idle';
  if (score > highScore) highScore = score;
  finalScoreEl.textContent = score;
  highScoreEl.textContent = highScore;
  gameoverScreen.classList.remove('hidden');
}

document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

// Also allow Enter key to start
window.addEventListener('keydown', e => {
  if (e.key === 'Enter' && state === 'idle') startGame();
});

loop();
