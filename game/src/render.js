// Rendering: ocean, island, asphalt, kerbs, cars, particles, skid marks.
import { WORLD_W, WORLD_H, ROAD_HALF, BOOST_FRACTIONS, mulberry32 } from './config.js';

export function buildScenery(track, seed = 20261203) {
  const rng = mulberry32(seed);
  const palms = [], rocks = [], flowers = [];
  for (let i = 0; i < 90; i++) {
    const x = 30 + rng() * (WORLD_W - 60), y = 30 + rng() * (WORLD_H - 60);
    let onRoad = false, nearRoad = false;
    for (let s = 0; s < track.length; s += 6) {
      const d = Math.hypot(track[s].x - x, track[s].y - y);
      if (d < ROAD_HALF + 14) onRoad = true;
      if (d < ROAD_HALF + 46) nearRoad = true;
    }
    if (onRoad) continue;
    if (nearRoad && rng() < 0.5) continue;
    const r = rng();
    if (r < 0.55) palms.push({ x, y, s: 0.8 + rng() * 0.5, lean: rng() * 6.28 });
    else if (r < 0.8) rocks.push({ x, y, s: 0.6 + rng() * 0.7 });
    else flowers.push({ x, y, c: ['#ff6b9d', '#ffd23d', '#ffffff'][Math.floor(rng() * 3)] });
  }
  return { palms, rocks, flowers };
}

function tracePath(ctx, track) {
  ctx.beginPath();
  ctx.moveTo(track[0].x, track[0].y);
  for (let i = 1; i < track.length; i++) ctx.lineTo(track[i].x, track[i].y);
  ctx.closePath();
}

function drawPalm(ctx, p) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.s, p.s);
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -12, 8, -18); ctx.stroke();
  ctx.strokeStyle = '#2fae5f'; ctx.lineWidth = 3.5;
  for (let k = 0; k < 6; k++) {
    const a = p.lean + (k / 6) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(8, -18);
    ctx.quadraticCurveTo(8 + Math.cos(a) * 12, -18 + Math.sin(a) * 8 - 4, 8 + Math.cos(a) * 18, -18 + Math.sin(a) * 12 + 4);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.arc(6, -16, 2.5, 0, 7); ctx.arc(11, -14, 2.5, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawTrack(ctx, track, scenery, time) {
  // Ocean + island.
  const sea = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  sea.addColorStop(0, '#0e7fb8'); sea.addColorStop(0.5, '#1293c9'); sea.addColorStop(1, '#0a6a9e');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  // Animated wave sparkles.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 + time * 12) % (WORLD_W + 80)) - 40;
    const y = 24 + ((i * 97) % (WORLD_H - 48));
    ctx.fillRect(x, y, 14 + (i % 3) * 6, 2);
  }
  // Sand beach ring around the island, then grass.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(640, 380, 640, 350, 0, 0, Math.PI * 2); ctx.fillStyle = '#f2d492'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(640, 380, 612, 324, 0, 0, Math.PI * 2); ctx.fillStyle = '#58b368'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(640, 380, 596, 310, 0, 0, Math.PI * 2); ctx.fillStyle = '#4da85e'; ctx.fill();
  ctx.restore();
  // Mown grass stripes in the infield.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(640, 380, 596, 310, 0, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = -40; y < WORLD_H + 40; y += 56) ctx.fillRect(0, y, WORLD_W, 28);
  ctx.restore();

  // Asphalt: wide dark stroke along the centreline.
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  tracePath(ctx, track);
  ctx.strokeStyle = '#33363d'; ctx.lineWidth = ROAD_HALF * 2 + 8; ctx.stroke();
  tracePath(ctx, track);
  ctx.strokeStyle = '#3f434c'; ctx.lineWidth = ROAD_HALF * 2; ctx.stroke();
  // Edge lines.
  tracePath(ctx, track);
  ctx.strokeStyle = '#f5f2e8'; ctx.lineWidth = 3; ctx.setLineDash([]);
  ctx.stroke();
  // Centre dashes.
  tracePath(ctx, track);
  ctx.strokeStyle = 'rgba(245,242,232,0.55)'; ctx.lineWidth = 3;
  ctx.setLineDash([18, 26]); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Red/white kerbs where the road bends hardest.
  ctx.save();
  for (let i = 0; i < track.length; i += 4) {
    if (Math.abs(track[i].curve) < 0.16) continue;
    const p = track[i], a = p.angle;
    const nx = Math.cos(a + Math.PI / 2), ny = Math.sin(a + Math.PI / 2);
    const seg = Math.floor(i / 4) % 2 === 0;
    ctx.strokeStyle = seg ? '#e63946' : '#f5f2e8';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(p.x + nx * (ROAD_HALF + 2), p.y + ny * (ROAD_HALF + 2));
    ctx.lineTo(p.x + nx * (ROAD_HALF + 2) + Math.cos(a) * 9, p.y + ny * (ROAD_HALF + 2) + Math.sin(a) * 9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x - nx * (ROAD_HALF + 2), p.y - ny * (ROAD_HALF + 2));
    ctx.lineTo(p.x - nx * (ROAD_HALF + 2) + Math.cos(a) * 9, p.y - ny * (ROAD_HALF + 2) + Math.sin(a) * 9);
    ctx.stroke();
  }
  ctx.restore();

  // Boost pads: glowing cyan chevrons across the road.
  for (const f of BOOST_FRACTIONS) {
    const idx = Math.floor(f * track.length);
    const p = track[idx], a = p.angle;
    const pulse = 0.65 + 0.35 * Math.sin(time * 5 + f * 20);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
    ctx.fillStyle = `rgba(0,229,255,${0.55 * pulse})`;
    for (const off of [-14, 2]) {
      ctx.beginPath();
      ctx.moveTo(off - 8, -34); ctx.lineTo(off + 8, -34); ctx.lineTo(off + 16, 0);
      ctx.lineTo(off + 8, 34); ctx.lineTo(off - 8, 34); ctx.lineTo(off, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // Start / finish line: checkered band across the road at sample 0.
  const s0 = track[0], a0 = s0.angle;
  ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(a0);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#ffffff';
      ctx.fillRect(-14 + r * 14, -ROAD_HALF + c * (ROAD_HALF * 2 / 8), 14, ROAD_HALF * 2 / 8);
    }
  }
  ctx.restore();
  // "START" painted on the road just past the line.
  ctx.save(); ctx.translate(s0.x + Math.cos(a0) * 34, s0.y + Math.sin(a0) * 34); ctx.rotate(a0);
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center'; ctx.fillText('START', 0, 7); ctx.restore();

  // Scenery: palms, rocks, flowers.
  for (const r of scenery.rocks) {
    ctx.fillStyle = '#9aa0a6'; ctx.beginPath(); ctx.ellipse(r.x, r.y, 9 * r.s, 6 * r.s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#c8ccd0'; ctx.beginPath(); ctx.ellipse(r.x - 2, r.y - 2, 5 * r.s, 3 * r.s, 0, 0, 7); ctx.fill();
  }
  for (const f of scenery.flowers) {
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 3, 0, 7); ctx.fill();
  }
  for (const p of scenery.palms) drawPalm(ctx, p);
  // A little lighthouse on the east headland, and a beach umbrella west.
  ctx.save(); ctx.translate(1205, 470);
  ctx.fillStyle = '#e63946'; ctx.fillRect(-6, -34, 12, 34);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-6, -24, 12, 8);
  ctx.fillStyle = '#222'; ctx.fillRect(-8, -40, 16, 7);
  ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(0, -42, 4, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawSkids(ctx, skids) {
  ctx.save(); ctx.strokeStyle = 'rgba(20,20,24,0.5)'; ctx.lineCap = 'round';
  for (const s of skids) {
    ctx.lineWidth = s.w;
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
  }
  ctx.restore();
}

export function drawCar(ctx, car, time) {
  ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.angle + car.driftAngle);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(2, 3, 17, 10, 0, 0, 7); ctx.fill();
  const c = car.cfg;
  // Body: distinct silhouette per car — nose, cockpit, rear wing.
  ctx.fillStyle = c.dark;
  ctx.fillRect(-17, -8, 34, 16); // chassis
  ctx.fillStyle = c.colour;
  ctx.beginPath();
  ctx.moveTo(18, 0); ctx.lineTo(12, -8); ctx.lineTo(-12, -9); ctx.lineTo(-17, -6);
  ctx.lineTo(-17, 6); ctx.lineTo(-12, 9); ctx.lineTo(12, 8); ctx.closePath(); ctx.fill();
  // Rear wing + front splitter.
  ctx.fillStyle = c.dark; ctx.fillRect(-19, -11, 4, 22);
  ctx.fillStyle = c.accent; ctx.fillRect(-19, -11, 4, 3); ctx.fillRect(-19, 8, 4, 3);
  // Cockpit + driver helmet.
  ctx.fillStyle = '#1d2733'; ctx.beginPath(); ctx.ellipse(-1, 0, 7, 5.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(1, 0, 3.4, 0, 7); ctx.fill();
  // Number / stripe.
  ctx.fillStyle = c.accent; ctx.fillRect(6, -1.5, 7, 3);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center';
  if (car.cfg.isPlayer) ctx.fillText('1', -9, 3);
  // Boost flame.
  if (car.boost > 0) {
    const fl = 10 + Math.sin(time * 40) * 5;
    ctx.fillStyle = '#ffb703'; ctx.beginPath();
    ctx.moveTo(-19, -5); ctx.lineTo(-19 - fl, 0); ctx.lineTo(-19, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#00e5ff'; ctx.beginPath();
    ctx.moveTo(-19, -3); ctx.lineTo(-19 - fl * 0.6, 0); ctx.lineTo(-19, 3); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Player marker arrow so YOU are always findable.
  if (car.cfg.isPlayer) {
    ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.angle + car.driftAngle);
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(6, -14); ctx.lineTo(-6, -14); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawSpeedLines(ctx, car) {
  if (Math.abs(car.speed) < 240) return;
  const n = Math.floor((Math.abs(car.speed) - 240) / 30);
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < n; i++) {
    const a = car.angle + Math.PI + (Math.sin(i * 7.3) * 0.5);
    const r = 46 + (i % 4) * 12;
    const x = car.x + Math.cos(a) * r, y = car.y + Math.sin(a) * r;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(car.angle) * -18, y + Math.sin(car.angle) * -18); ctx.stroke();
  }
  ctx.restore();
}
