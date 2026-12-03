// Coral Coast Grand Prix — track and car configuration.
// The circuit is a closed Catmull-Rom spline through control points on a
// small coastal island: a long beach straight, a tight hairpin on the east
// headland, fast S-curves across the north ridge and a downhill left-hander.
export const GAME_NAME = 'Coral Coast Grand Prix';
export const LAPS = 3;
export const WORLD_W = 1280;
export const WORLD_H = 720;
export const ROAD_HALF = 52;

// Control points of the centreline (clockwise). The hairpin is the sharp
// right-hand loop at the east end; the S-curves run across the north side.
export const CONTROL_POINTS = [
  { x: 170, y: 560 }, { x: 420, y: 606 }, { x: 700, y: 612 },
  { x: 960, y: 596 }, { x: 1120, y: 540 }, { x: 1168, y: 430 },
  { x: 1100, y: 330 }, { x: 980, y: 268 }, { x: 880, y: 176 },
  { x: 720, y: 148 }, { x: 620, y: 226 }, { x: 500, y: 138 },
  { x: 330, y: 148 }, { x: 190, y: 230 }, { x: 118, y: 360 },
  { x: 128, y: 470 },
];

// Boost pads sit just after the hairpin exit, on the north straight and
// on the run down to the final corner — risk/reward: full speed to use them.
export const BOOST_FRACTIONS = [0.30, 0.58, 0.88];

export const CARS = [
  { name: 'YOU', colour: '#ff4d3d', dark: '#b81f12', accent: '#ffd23d', topSpeed: 342, accel: 235, grip: 1.0, isPlayer: true },
  { name: 'MARINA', colour: '#19c2b8', dark: '#0a6e69', accent: '#ffffff', topSpeed: 338, accel: 228, grip: 0.98 },
  { name: 'KAI', colour: '#ffc21c', dark: '#a87400', accent: '#222222', topSpeed: 346, accel: 222, grip: 0.95 },
  { name: 'SABLE', colour: '#9b5cff', dark: '#5a24b8', accent: '#7dffce', topSpeed: 334, accel: 240, grip: 1.02 },
];

// Catmull-Rom sample of the closed centreline.
export function sampleTrack(points, samplesPerSeg = 40) {
  const pts = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n], p1 = points[i];
    const p2 = points[(i + 1) % n], p3 = points[(i + 2) % n];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg, t2 = t * t, t3 = t2 * t;
      pts.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  // Cumulative distance and heading per sample.
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    a.dist = total; a.angle = Math.atan2(dy, dx);
    total += Math.hypot(dx, dy);
  }
  pts.totalLength = total;
  // Curvature per sample (angle change over neighbours) — used for kerbs,
  // AI braking and the minimap. Smoothed over a small window.
  for (let i = 0; i < pts.length; i++) {
    const a = pts[(i - 6 + pts.length) % pts.length], b = pts[(i + 6) % pts.length];
    let d = b.angle - a.angle;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    pts[i].curve = d;
  }
  return pts;
}

// Deterministic PRNG (mulberry32) so staged screenshots reproduce exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}
