// Coral Coast Grand Prix — main loop, race states and staged screenshots.
import { GAME_NAME, LAPS, WORLD_W, WORLD_H, CONTROL_POINTS, CARS, sampleTrack, mulberry32, clamp } from './config.js';
import { createInput } from './input.js';
import { createCar, stepCar, collideCars } from './physics.js';
import { aiInput } from './ai.js';
import { buildScenery, drawTrack, drawSkids, drawCar, drawParticles, drawSpeedLines } from './render.js';
import { createHud, fmtTime } from './hud.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const track = sampleTrack(CONTROL_POINTS);
const scenery = buildScenery(track);
const input = createInput();
const hud = createHud(track);
const audio = createAudio();

const state = { phase: 'title', message: '', countdown: 0, raceTime: 0, time: 0 };
let cars = [], skids = [], particles = [];
let player = null;

function resetRace() {
  cars = CARS.map((cfg, i) => createCar(cfg, track, i));
  player = cars[0];
  skids = []; particles = [];
  state.raceTime = 0; state.countdown = 3.6;
  for (const c of cars) { c.lapStart = 0; }
}

function addSkid(car) {
  const back = 14, side = 7;
  const a = car.angle + car.driftAngle;
  for (const s of [-side, side]) {
    const x = car.x - Math.cos(a) * back + Math.cos(a + Math.PI / 2) * s;
    const y = car.y - Math.sin(a) * back + Math.sin(a + Math.PI / 2) * s;
    skids.push({ x1: x, y1: y, x2: x - Math.cos(a) * 6, y2: y - Math.sin(a) * 6, w: 3.5 });
  }
  if (skids.length > 900) skids.splice(0, skids.length - 900);
  if (Math.random() < 0.5) particles.push({
    x: car.x - Math.cos(a) * 14, y: car.y - Math.sin(a) * 14,
    vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30,
    life: 0.6, maxLife: 0.6, size: 5 + Math.random() * 5, colour: '#dfe6ea',
  });
}

const events = {
  onLap(car) {
    if (car.cfg.isPlayer) {
      state.message = car.lap <= LAPS ? `LAP ${car.lap}` : '';
      setTimeout(() => { if (state.message.startsWith('LAP')) state.message = ''; }, 1400);
    }
  },
  onFinish(car) {
    if (car.cfg.isPlayer) { audio.finish(); showResults(); }
  },
  onBoost(car) {
    if (car.cfg.isPlayer) audio.boost();
    for (let i = 0; i < 14; i++) particles.push({
      x: car.x, y: car.y, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160,
      life: 0.5, maxLife: 0.5, size: 3 + Math.random() * 4, colour: '#00e5ff',
    });
  },
  onSkid(car) { addSkid(car); },
};

function updatePlaces() {
  const order = [...cars].sort((a, b) => b.progress - a.progress);
  order.forEach((c, i) => { c.place = i + 1; });
}

function startCountdown() {
  state.phase = 'countdown';
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('results-screen').classList.add('hidden');
  resetRace();
  state.message = '3';
  audio.unlock(); audio.count(false);
}

function showResults() {
  state.phase = 'finished';
  state.message = '';
  const order = [...cars].sort((a, b) => (a.finishedAt ?? 9999) - (b.finishedAt ?? 9999) || b.progress - a.progress);
  // Final place comes from finish order, not track progress.
  order.forEach((c, i) => { c.place = i + 1; });
  const title = document.getElementById('results-title');
  title.textContent = player.place === 1 ? 'YOU WIN!' : `P${player.place} — RACE OVER`;
  document.getElementById('results-sub').textContent =
    player.place === 1 ? 'Champion of the Coral Coast!' : 'The island keeps its crown — for now.';
  document.getElementById('results-table').innerHTML = order.map((c, i) =>
    `<div>${i + 1}. <b>${c.cfg.name}</b> — ${fmtTime(c.finishedAt ?? c.totalTime)} · best lap ${fmtTime(c.bestLap)}</div>`
  ).join('');
  document.getElementById('results-screen').classList.remove('hidden');
}

function step(dt) {
  state.time += dt;
  if (state.frozen) return;
  if (input.consumeMute()) { const m = audio.toggleMute(); state.message = m ? 'MUTED' : ''; }
  if (input.consumeRestart() && state.phase !== 'title') { startCountdown(); return; }
  if (input.consumePause() && (state.phase === 'racing' || state.phase === 'paused')) {
    state.phase = state.phase === 'paused' ? 'racing' : 'paused';
    state.message = state.phase === 'paused' ? 'PAUSED' : '';
    return;
  }
  if (state.phase === 'title') {
    if (input.consumeEnter()) startCountdown();
    return;
  }
  if (state.phase === 'paused' || state.phase === 'finished') return;
  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const n = Math.ceil(state.countdown - 0.6);
    const msg = state.countdown <= 0.6 ? 'GO!' : String(Math.max(1, n));
    if (msg !== state.message) { state.message = msg; audio.count(msg === 'GO!'); }
    if (state.countdown <= 0) { state.phase = 'racing'; state.message = 'GO!'; setTimeout(() => { if (state.message === 'GO!') state.message = ''; }, 800); }
    return;
  }
  // Racing.
  state.raceTime += dt;
  for (const c of cars) c.totalTime = state.raceTime;
  stepCar(player, input.state, dt, track, state.raceTime, events);
  for (let i = 1; i < cars.length; i++) {
    stepCar(cars[i], aiInput(cars[i], track, player, dt), dt, track, state.raceTime, events);
  }
  for (let i = 0; i < cars.length; i++)
    for (let j = i + 1; j < cars.length; j++) collideCars(cars[i], cars[j]);
  updatePlaces();
  audio.engine(player.speed, player.drifting);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  particles = particles.filter((p) => p.life > 0);
}

function render() {
  drawTrack(ctx, track, scenery, state.time);
  drawSkids(ctx, skids);
  drawParticles(ctx, particles);
  // Draw AI first, player last so YOU stay on top.
  for (const c of cars) if (!c.cfg.isPlayer) drawCar(ctx, c, state.time);
  drawSpeedLines(ctx, player);
  drawCar(ctx, player, state.time);
  hud.update(state, player, cars, state.raceTime);
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  step(dt);
  render();
  requestAnimationFrame(frame);
}

document.getElementById('start-btn').addEventListener('click', () => { audio.unlock(); startCountdown(); });
document.getElementById('again-btn').addEventListener('click', () => startCountdown());
canvas.addEventListener('pointerdown', () => audio.unlock());

// ---- Staged, seeded screenshots (?shot=start|race|drift|finish) ----
function applyShot(shot) {
  const rng = mulberry32(shot === 'drift' ? 77 : shot === 'race' ? 42 : 7);
  resetRace();
  if (shot === 'start') {
    state.phase = 'title';
    document.getElementById('title-screen').classList.remove('hidden');
    return;
  }
  document.getElementById('title-screen').classList.add('hidden');
  if (shot === 'race' || shot === 'drift') state.frozen = true;
  if (shot === 'race') {
    state.phase = 'racing'; state.raceTime = 58.4;
    const spots = [0.36, 0.375, 0.35, 0.39];
    cars.forEach((c, i) => placeOnTrack(c, spots[i], 250 + rng() * 60));
    player.lap = 2; player.lapStart = 31.2; player.bestLap = 27.104;
    state.message = '';
  } else if (shot === 'drift') {
    state.phase = 'racing'; state.raceTime = 24.7;
    // Hairpin is near progress 0.20 of the spline.
    placeOnTrack(player, 0.205, 265);
    player.angle = track[player.trackIndex].angle + 0.35;
    player.driftAngle = 0.5; player.drifting = true;
    placeOnTrack(cars[1], 0.19, 240); placeOnTrack(cars[2], 0.215, 230); placeOnTrack(cars[3], 0.18, 225);
    player.lap = 1; player.lapStart = 0; player.bestLap = null;
    // Pre-drawn skid marks through the hairpin.
    for (let k = 0; k < 46; k++) {
      const idx = (Math.floor(0.175 * track.length) + k * 2) % track.length;
      const p = track[idx];
      skids.push({ x1: p.x - 8, y1: p.y - 6, x2: p.x + 4, y2: p.y + 2, w: 4 });
      skids.push({ x1: p.x + 8, y1: p.y + 6, x2: p.x + 16, y2: p.y + 10, w: 4 });
    }
    for (let i = 0; i < 12; i++) particles.push({
      x: player.x - 20 + rng() * 30, y: player.y - 10 + rng() * 20,
      vx: 0, vy: 0, life: 0.6, maxLife: 0.6, size: 6 + rng() * 6, colour: '#dfe6ea',
    });
    state.message = '';
  } else if (shot === 'finish') {
    state.phase = 'finished'; state.raceTime = 92.481;
    cars.forEach((c, i) => {
      placeOnTrack(c, 0.02 + i * 0.004, 0);
      c.finished = true; c.finishedAt = 92.481 + i * 2.317; c.lap = 4;
      c.lapTimes = [29.4 + i, 30.1 + i, 28.9 + i]; c.bestLap = 28.9 + i;
    });
    player.finishedAt = 92.481; player.totalTime = 92.481;
    updatePlaces(); player.place = 1;
    showResults();
    return;
  }
  updatePlaces();
}

function placeOnTrack(car, fraction, speed) {
  const idx = Math.floor(fraction * track.length) % track.length;
  const p = track[idx];
  car.trackIndex = idx; car.angle = p.angle; car.speed = speed;
  car.x = p.x; car.y = p.y;
  car.progress = (car.lap - 1) * track.totalLength + p.dist;
}

resetRace();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShot(shot);
// Debug handle for automated play-testing (read-only state).
window.__ccgp = { cars, track, state, get player() { return player; } };
requestAnimationFrame(frame);
