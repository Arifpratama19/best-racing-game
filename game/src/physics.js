// Car physics: arcade handling with braking, drift, boost and collisions.
// Speed is in world px/s; the HUD converts it to km/h (x0.62).
import { clamp, angleDiff, ROAD_HALF, BOOST_FRACTIONS } from './config.js';

export function createCar(cfg, track, gridSlot) {
  const start = track[0];
  const behind = gridSlot * 34;
  const lateral = (gridSlot % 2 === 0 ? -20 : 20);
  const nx = Math.cos(start.angle + Math.PI / 2), ny = Math.sin(start.angle + Math.PI / 2);
  const backX = Math.cos(start.angle), backY = Math.sin(start.angle);
  return {
    cfg, x: start.x - backX * behind + nx * lateral, y: start.y - backY * behind + ny * lateral,
    angle: start.angle, speed: 0, driftAngle: 0, drifting: false,
    trackIndex: 0, progress: -behind, lap: 1, finished: false,
    lapStart: 0, lapTimes: [], bestLap: null, totalTime: 0,
    boost: 0, boostCooldown: 0, offTrack: false, skidTimer: 0,
    finishedAt: null, place: gridSlot + 1,
  };
}

// Nearest centreline sample, searched in a window around the last index so
// it stays O(1) and never jumps across the track.
export function nearestIndex(car, track) {
  const n = track.length;
  let best = car.trackIndex, bestD = Infinity;
  for (let k = -24; k <= 24; k++) {
    const i = (car.trackIndex + k + n) % n;
    const dx = track[i].x - car.x, dy = track[i].y - car.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

export function stepCar(car, input, dt, track, raceTime, events) {
  const cfg = car.cfg;
  const near = nearestIndex(car, track);
  const prevIndex = car.trackIndex;
  car.trackIndex = near.index;
  car.offTrack = near.dist > ROAD_HALF - 4;
  const sample = track[near.index];

  // Lap detection: index wraps from the end of the spline back to 0.
  if (prevIndex > track.length - 60 && near.index < 60 && !car.finished) {
    const lapTime = raceTime - car.lapStart;
    if (car.lap > 0 && lapTime > 5) {
      car.lapTimes.push(lapTime);
      if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
      car.lapStart = raceTime;
      car.lap += 1;
      if (events) events.onLap(car, car.lap);
      if (car.lap > 3) { car.finished = true; car.finishedAt = raceTime; if (events) events.onFinish(car); }
    }
  }

  // Steering: sharper at low speed, and the drift key trades grip for angle.
  const spd = Math.abs(car.speed);
  const steerAuthority = clamp(spd / 90, 0, 1) * (1 - clamp(spd / 420, 0, 0.45));
  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  car.drifting = input.drift && spd > 150 && steer !== 0;
  const turnRate = (car.drifting ? 3.4 : 2.5) * steerAuthority * cfg.grip;
  car.angle += steer * turnRate * dt * (car.speed < 0 ? -1 : 1);
  if (car.drifting) car.driftAngle = clamp(car.driftAngle + steer * 2.2 * dt, -0.55, 0.55);
  else car.driftAngle *= Math.pow(0.02, dt);

  // Throttle / brake / reverse. Braking early into a corner is rewarded:
  // grip is full below ~200 px/s and falls off as speed rises in a turn.
  const top = cfg.topSpeed * (car.boost > 0 ? 1.28 : 1);
  if (input.up) car.speed += cfg.accel * dt * (car.speed < top ? 1 : 0.25);
  if (input.down) car.speed -= (car.speed > 20 ? 420 : 170) * dt;
  // Drag + rolling resistance; grass and sand punish running wide.
  let drag = 0.35 + (car.offTrack ? 1.9 : 0);
  if (car.drifting) drag += 0.55;
  car.speed -= car.speed * drag * dt;
  if (!input.up && !input.down) car.speed -= car.speed * 0.25 * dt;
  car.speed = clamp(car.speed, -90, top + 40);
  if (Math.abs(car.speed) < 4 && !input.up && !input.down) car.speed = 0;

  // Boost pads: crossing one at speed gives a 1.6 s surge.
  car.boostCooldown = Math.max(0, car.boostCooldown - dt);
  if (car.boostCooldown <= 0) {
    for (const f of BOOST_FRACTIONS) {
      const padIndex = Math.floor(f * track.length);
      if (Math.abs(near.index - padIndex) < 5 && near.dist < ROAD_HALF) {
        car.boost = 1.6; car.boostCooldown = 4;
        if (events) events.onBoost(car);
        break;
      }
    }
  }
  car.boost = Math.max(0, car.boost - dt);

  // Move along the car's heading, with drift sliding it sideways.
  const heading = car.angle + car.driftAngle * 0.7;
  car.x += Math.cos(heading) * car.speed * dt;
  car.y += Math.sin(heading) * car.speed * dt;
  // Soft world boundary: the island is surrounded by sea, not a void.
  car.x = clamp(car.x, 16, 1264); car.y = clamp(car.y, 16, 704);

  // Skid marks + smoke while drifting or braking hard at speed.
  car.skidTimer -= dt;
  const skidding = car.drifting || (input.down && spd > 200);
  if (skidding && car.skidTimer <= 0) {
    car.skidTimer = 0.03;
    if (events) events.onSkid(car);
  }
  // Progress along the track (for position / rubber-banding).
  const idx = near.index;
  const lapBase = (car.lap - 1) * track.totalLength;
  car.progress = lapBase + track[idx].dist;
  if (car.finished) car.progress += 1e6 - (car.finishedAt || 0) * 10;
}

// Soft circle collision between two cars: push apart, swap a little speed.
export function collideCars(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = 30;
  if (d === 0 || d >= min) return;
  const push = (min - d) / 2;
  const nx = dx / d, ny = dy / d;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  const avg = (a.speed + b.speed) / 2;
  a.speed = avg * 0.96; b.speed = avg * 0.96;
}

export function kmh(car) { return Math.round(Math.abs(car.speed) * 0.62); }
