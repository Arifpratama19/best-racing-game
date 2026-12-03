// AI opponents: each follows the racing line with its own handling, brakes
// for corners by reading curvature ahead, and rubber-bands so the field
// stays close for the whole race — never a lonely procession.
import { clamp, angleDiff } from './config.js';

export function aiInput(car, track, player, dt) {
  const n = track.length;
  const look = 16 + Math.floor(Math.abs(car.speed) / 22);
  const target = track[(car.trackIndex + look) % n];
  const desired = Math.atan2(target.y - car.y, target.x - car.x);
  const diff = angleDiff(desired, car.angle);
  // Corner speed: scan curvature ahead and cap speed through the bend.
  let maxCurve = 0;
  for (let k = 4; k < 44; k += 4) {
    maxCurve = Math.max(maxCurve, Math.abs(track[(car.trackIndex + k) % n].curve));
  }
  let cornerSpeed = 360;
  if (maxCurve > 0.35) cornerSpeed = 185;
  else if (maxCurve > 0.22) cornerSpeed = 245;
  else if (maxCurve > 0.12) cornerSpeed = 300;
  // Rubber-banding: the AI gains ~12% when it trails the player, loses ~10%
  // when it leads by a lot, so the pack stays within a few seconds.
  let band = 1;
  if (player && !player.finished) {
    const gap = player.progress - car.progress;
    if (gap > 250) band = 1.12;
    else if (gap > 120) band = 1.06;
    else if (gap < -350) band = 0.90;
    else if (gap < -180) band = 0.95;
  }
  const targetSpeed = cornerSpeed * band;
  // Small per-car wobble so the three AI lines are not identical.
  const wobble = Math.sin(car.progress * 0.01 + car.cfg.topSpeed) * 0.08;
  return {
    up: car.speed < targetSpeed,
    down: car.speed > targetSpeed + 25,
    left: diff < -0.06 + wobble,
    right: diff > 0.06 + wobble,
    drift: Math.abs(diff) > 0.55 && car.speed > 220,
  };
}
