// 3D fireworks made of points: shells burst as true spheres, tilted rings or drooping willows, seen through a
// perspective camera and turning slightly, so they read as objects in the sky (drone-show / real-firework look).
// Safety (DESIGN_SYSTEM §06): the bloom ramps in over 0.4 s and fades over ≥ 2.5 s; no strobe, no flash.
import { TAU, rand, clamp, glowSprite, easeInOutSine, roundSprite } from './util.js';

const dirCache = new Map();
function shellDirs(type, n, seed, tilt) {
  const key = `${type}|${n}|${seed}|${tilt}`;
  let d = dirCache.get(key);
  if (d) return d;
  d = new Float32Array(n * 3);
  const ga = Math.PI * (3 - Math.sqrt(5));
  const [st, ct] = [Math.sin(tilt), Math.cos(tilt)];
  for (let i = 0; i < n; i++) {
    let x, y, z;
    if (type === 'ring') {
      const a = (i / n) * TAU;
      x = Math.cos(a); y = 0; z = Math.sin(a);
      const y2 = y * ct - z * st; z = y * st + z * ct; y = y2;     // tilt the ring towards the audience
    } else if (type === 'heart') {                                 // WP-17b: a heart facing the room (the tender bar)
      const a = (i / n) * TAU;
      x = 16 * Math.sin(a) ** 3 / 17; y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17; z = 0;
    } else {
      const yy = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - yy * yy), a = i * ga + seed;
      x = Math.cos(a) * r; y = yy; z = Math.sin(a) * r;
    }
    const sp = type === 'ring' || type === 'heart' ? 1 : 0.88 + rand(seed + i) * 0.24;
    d.set([x * sp, y * sp, z * sp], i * 3);
  }
  dirCache.set(key, d);
  return d;
}

/**
 * opts: t0 (launch), x, y (burst point, 0..1), color, color2, radius (share of min(w, h)), rise (s),
 * type ('peony' | 'ring' | 'willow' | 'double' | WP-17b: 'chrysanthemum' long trailing tips | 'heart' | 'crossette'
 * stars that split in four | 'glitter' sparkling crackle tail), tilt (ring tilt, radians), spin, alpha, seed, count,
 * lx (launch point x, 0..1: the shell rises from behind the tree or the boxes, curving to its burst point).
 */
export function firework3d(ctx, w, h, t, opts = {}) {
  const { t0 = 0, x = 0.5, y = 0.35, color = 'gold', color2 = 'snow', radius = 0.2, rise = 1.0, type = 'peony',
    tilt = 1.1, spin = 0.25, alpha = 1, seed = 1, count = 80, lx = x } = opts;
  const life = type === 'willow' ? 4.2 : type === 'glitter' || type === 'chrysanthemum' ? 3.8 : 3.2;
  const age = t - t0;
  if (age < 0 || age > rise + life) return;
  const m = Math.min(w, h);
  const bx = x * w, by = y * h;
  const op = ctx.globalCompositeOperation, ga = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter';
  if (age < rise) {
    // WP-17b: the shell climbing from behind the tree or the boxes: a bright ember slowing as it rises (it leaves
    // fast, decelerates), a fading spark trail along its curved path, and a faint warm smoke glow at the launch point.
    const pos = (q) => { const e = 1 - (1 - q) ** 2; return [(lx + (x - lx) * e) * w, h + 10 - (h + 10 - by) * e]; };
    const q = age / rise, s = glowSprite(color2 === 'snow' ? 'candle' : color2, 0.3);
    for (let j = 0; j < 9; j++) {
      const [ex, ey] = pos(Math.max(0, q - j * 0.035));
      ctx.globalAlpha = ga * alpha * 0.75 * (1 - j / 9) ** 1.4;
      roundSprite(ctx, s, ex + (j ? Math.sin(j * 2.1 + seed) * m * 0.002 : 0), ey, m * 0.008 * (1 - j / 12));
    }
    if (q < 0.5) { ctx.globalAlpha = ga * alpha * 0.18 * (1 - q * 2); roundSprite(ctx, glowSprite('candle', 0.12), lx * w, h - m * 0.02, m * 0.05); }
    ctx.globalCompositeOperation = op; ctx.globalAlpha = ga;
    return;
  }
  const a = age - rise;
  const bloom = easeInOutSine(clamp(a / 0.4));
  const fade = 1 - easeInOutSine(clamp((a - 0.5) / (life - 0.5)));
  const shells = type === 'double' ? [[1, color], [0.55, color2]] : [[1, color]];
  const R = radius * m;
  const grav = (type === 'willow' ? 0.22 : type === 'chrysanthemum' || type === 'glitter' ? 0.11 : 0.07) * m;
  const trails = type === 'chrysanthemum' ? 4 : 1;      // long trailing tips
  const split = type === 'crossette' ? 0.75 : Infinity;  // crossette stars break in four at 0.75 s
  // Rings keep facing the audience (a spun ring goes edge-on and reads as a line); spheres can turn freely.
  const rot = type === 'ring' ? (rand(seed) - 0.5) * 0.7 + 0.08 * a : spin * a + rand(seed) * TAU;
  const [sr, cr] = [Math.sin(rot), Math.cos(rot)];
  const dist = 3;
  for (const [scaleR, col] of shells) {
    const dirs = shellDirs(type === 'double' || type === 'chrysanthemum' || type === 'crossette' || type === 'glitter' ? 'peony' : type, count, seed, tilt);
    const sCore = glowSprite(col, 0.3), sAlt = glowSprite(color2, 0.3);
    // Two samples along each point's path give it a short tail (motion trail).
    for (let k = trails; k >= 0; k--) {
      const ak = Math.max(0, a - k * 0.08);
      const ex = 1 - Math.exp(-3.2 * ak);               // fast burst, air drag slows it
      for (let i = 0; i < count; i++) {
        let dx = dirs[i * 3], dy = dirs[i * 3 + 1], dz = dirs[i * 3 + 2];
        const rx = dx * cr + dz * sr; dz = -dx * sr + dz * cr; dx = rx;   // slow spin about the vertical axis
        const f = dist / (dist + dz * 0.9);
        const px = bx + dx * R * scaleR * ex * f;
        const py = by + dy * R * scaleR * ex * f + grav * ak * ak;
        const depth = clamp(0.4 + 0.6 * (f - 0.75) / 0.5);
        const r = m * (k ? 0.006 : 0.0095) * f;
        const kf = k ? 0.3 / (trails > 1 ? 0.6 + k * 0.4 : 1) : 1;
        if (ak > split) {                                   // crossette: four smaller stars fly apart from each one
          const sa = ak - split, d = m * 0.04 * (1 - Math.exp(-4 * sa));
          ctx.globalAlpha = ga * alpha * fade * depth * kf * 0.8;
          for (let c = 0; c < 4; c++) roundSprite(ctx, sAlt, px + Math.cos(c * 1.571 + i) * d, py + Math.sin(c * 1.571 + i) * d, r * 0.7);
          continue;
        }
        let tw = 1;                                         // glitter: the stars sparkle as they fall (soft, ≈ 6 Hz per star)
        if (type === 'glitter' && a > 0.8) tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(ak * 38 + i * 2.7)) ** 3;
        ctx.globalAlpha = ga * alpha * bloom * fade * depth * kf * tw;
        const sp = i % 4 === 0 ? sAlt : sCore;
        roundSprite(ctx, sp, px, py, r);
      }
    }
  }
  ctx.globalCompositeOperation = op; ctx.globalAlpha = ga;
}
