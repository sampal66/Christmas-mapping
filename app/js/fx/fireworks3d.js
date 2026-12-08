// 3D fireworks made of points: shells burst as true spheres, tilted rings or drooping willows, seen through a
// perspective camera and turning slightly, so they read as objects in the sky (drone-show / real-firework look).
// Safety (DESIGN_SYSTEM §06): the bloom ramps in over 0.4 s and fades over ≥ 2.5 s; no strobe, no flash.
import { TAU, rand, clamp, glowSprite, easeInOutSine, roundSprite, makeCanvas } from './util.js';

const dirCache = new Map();
/** Shapes that face the room (a spun flat shape goes edge-on and reads as a line). */
const FLAT = new Set(['heart', 'star', 'snowflake']);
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
    } else if (type === 'star') {                                  // WP-25: a five-point star facing the room
      const q = (i / n) * 10, k = Math.floor(q), f = q - k;
      const v = (j) => { const a = -Math.PI / 2 + (j * Math.PI) / 5, r = j % 2 ? 0.42 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; };
      const [ax, ay] = v(k), [bx, by] = v(k + 1);
      x = ax + (bx - ax) * f; y = ay + (by - ay) * f; z = 0;
    } else if (type === 'snowflake') {                             // WP-25: six arms, each with a pair of branches
      const arm = i % 6, j = Math.floor(i / 6), per = Math.max(1, Math.floor(n / 6));
      const a0 = (arm / 6) * TAU - Math.PI / 2, s = j / per;
      let px, py;
      if (s < 0.6) { px = s / 0.6; py = 0; }                       // the arm
      else {                                                       // the branches, from 0.55 of the arm, at ±50°
        const b = (s - 0.6) / 0.4, side = j % 2 ? 1 : -1, L = 0.32 * (b * 2 % 1 + 0.15);
        px = 0.55 + Math.cos(0.87) * L; py = side * Math.sin(0.87) * L;
      }
      x = Math.cos(a0) * px - Math.sin(a0) * py; y = Math.sin(a0) * px + Math.cos(a0) * py; z = 0;
    } else if (type === 'palm') {                                  // WP-25: a few heavy arms thrown up and out
      const a = (i / n) * TAU + seed, up = 0.35 + rand(seed + i) * 0.35;
      x = Math.cos(a) * Math.sqrt(1 - up * up); y = -up; z = Math.sin(a) * Math.sqrt(1 - up * up);
    } else if (type === 'horsetail') {                             // WP-25: a small cap thrown upward, then it falls
      const yy = -(0.25 + 0.75 * (i + 0.5) / n), r = Math.sqrt(1 - yy * yy), a = i * ga + seed;
      x = Math.cos(a) * r; y = yy; z = Math.sin(a) * r;
    } else {
      const yy = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - yy * yy), a = i * ga + seed;
      x = Math.cos(a) * r; y = yy; z = Math.sin(a) * r;
    }
    const sp = FLAT.has(type) || type === 'ring' || type === 'palm' ? 1 : 0.88 + rand(seed + i) * 0.24;
    d.set([x * sp, y * sp, z * sp], i * 3);
  }
  dirCache.set(key, d);
  return d;
}

// Per shell type (WP-25): life (s after the burst), gravity (share of min(w, h) per s²), drag (how fast the burst
// slows), trail samples, star size, a forced star count, which direction set, and the core shell of a pistil / double.
const KIND = {
  peony: {}, double: { core: 0.55 }, crossette: {}, ring: {}, heart: { grav: 0.05 },
  willow: { life: 4.2, grav: 0.22 },
  chrysanthemum: { life: 3.8, grav: 0.11, trails: 4 },
  glitter: { life: 3.8, grav: 0.11 },
  palm: { life: 3.6, grav: 0.19, trails: 8, size: 1.9, count: 7, gap: 0.06 },
  kamuro: { life: 5.2, grav: 0.15, drag: 4.4, trails: 3, size: 1.1, dirs: 'peony' },
  dahlia: { life: 3.6, grav: 0.08, trails: 6, size: 1.6, count: 30, gap: 0.05, dirs: 'peony' },
  pistil: { core: 0.36, coreCount: 1.2, dirs: 'peony' },
  horsetail: { life: 4.4, grav: 0.36, drag: 2.6, trails: 7, size: 1.05, gap: 0.07 },
  star: { life: 3.4, grav: 0.04 }, snowflake: { life: 3.6, grav: 0.035 },
};
const DIRS = { double: 'peony', chrysanthemum: 'peony', crossette: 'peony', glitter: 'peony' };

/**
 * opts: t0 (launch), x, y (burst point, 0..1), color, color2, radius (share of min(w, h)), rise (s),
 * type ('peony' | 'ring' | 'willow' | 'double' | WP-17b: 'chrysanthemum' long trailing tips | 'heart' | 'crossette'
 * stars that split in four | 'glitter' sparkling crackle tail | WP-25: 'palm' thick trunk + drooping gold arms |
 * 'kamuro' dense gold crown that hangs and drips | 'dahlia' few thick two-colour petals | 'pistil' peony with a
 * contrasting core | 'horsetail' falls straight down | 'star', 'snowflake' pattern shells facing the room),
 * tilt (ring tilt, radians), spin, alpha, seed, count,
 * lx (launch point x, 0..1: the shell rises from behind the tree or the boxes, curving to its burst point).
 */
export function firework3d(ctx, w, h, t, opts = {}) {
  const { t0 = 0, x = 0.5, y = 0.35, color = 'gold', color2 = 'snow', radius = 0.2, rise = 1.0, type = 'peony',
    tilt = 1.1, spin = 0.25, alpha = 1, seed = 1, lx = x } = opts;
  const K = KIND[type] || KIND.peony;
  const life = K.life ?? 3.2;
  const count = K.count ?? opts.count ?? 80;
  const age = t - t0;
  if (age < 0 || age > rise + life) return;
  const m = Math.min(w, h);
  const bx = x * w, by = y * h;
  const op = ctx.globalCompositeOperation, ga = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter';
  if (age < rise) {
    // WP-17b: the shell climbing from behind the tree or the boxes: a bright ember slowing as it rises (it leaves
    // fast, decelerates), a fading spark trail along its curved path, and a faint warm smoke glow at the launch point.
    // WP-25: a palm climbs on a thick gold trunk (a longer, wider trail).
    const pos = (q) => { const e = 1 - (1 - q) ** 2; return [(lx + (x - lx) * e) * w, h + 10 - (h + 10 - by) * e]; };
    const palm = type === 'palm', J = palm ? 18 : 9, sz = palm ? 0.013 : 0.008;
    const q = age / rise, s = glowSprite(palm ? 'gold' : color2 === 'snow' ? 'candle' : color2, 0.3);
    for (let j = 0; j < J; j++) {
      const [ex, ey] = pos(Math.max(0, q - j * 0.035));
      ctx.globalAlpha = ga * alpha * 0.75 * (1 - j / J) ** 1.4;
      roundSprite(ctx, s, ex + (j ? Math.sin(j * 2.1 + seed) * m * 0.002 : 0), ey, m * sz * (1 - j / (J * 1.35)));
    }
    if (q < 0.5) { ctx.globalAlpha = ga * alpha * 0.18 * (1 - q * 2); roundSprite(ctx, glowSprite('candle', 0.12), lx * w, h - m * 0.02, m * 0.05); }
    ctx.globalCompositeOperation = op; ctx.globalAlpha = ga;
    return;
  }
  const a = age - rise;
  const bloom = easeInOutSine(clamp(a / 0.4));
  const fade = 1 - easeInOutSine(clamp((a - 0.5) / (life - 0.5)));
  const shells = K.core ? [[1, color, count], [K.core, color2, Math.round(count * (K.coreCount ?? 0.6))]] : [[1, color, count]];
  const R = radius * m;
  const grav = (K.grav ?? 0.07) * m, drag = K.drag ?? 3.2;
  const trails = K.trails ?? 1, gap = K.gap ?? 0.08, size = K.size ?? 1;
  const split = type === 'crossette' ? 0.75 : Infinity;  // crossette stars break in four at 0.75 s
  const flat = FLAT.has(type);
  // Rings and pattern shells keep facing the audience; spheres can turn freely. Pattern shells turn slowly in their
  // own plane instead (a snowflake drifting round).
  const rot = type === 'ring' || flat ? (rand(seed) - 0.5) * (flat ? 0.5 : 0.7) + 0.08 * a : spin * a + rand(seed) * TAU;
  const roll = flat && type !== 'heart' ? (rand(seed + 3) - 0.5) * 0.6 + 0.12 * a : 0;
  const [sr, cr] = [Math.sin(rot), Math.cos(rot)], [sl, cl] = [Math.sin(roll), Math.cos(roll)];
  const dist = 3;
  for (const [scaleR, col, n] of shells) {
    const dirs = shellDirs(K.dirs ?? DIRS[type] ?? type, n, seed, tilt);
    const sCore = glowSprite(col, 0.3), sAlt = glowSprite(color2, 0.3);
    // Samples along each point's path give it a tail (motion trail); long-trail shells fade it out towards the end.
    for (let k = trails; k >= 0; k--) {
      const ak = Math.max(0, a - k * gap);
      const ex = 1 - Math.exp(-drag * ak);               // fast burst, air drag slows it
      const kf = k ? (trails > 1 ? 0.55 * (1 - k / (trails + 1)) : 0.3) : 1;
      for (let i = 0; i < n; i++) {
        let dx = dirs[i * 3], dy = dirs[i * 3 + 1], dz = dirs[i * 3 + 2];
        if (roll) { const rx = dx * cl - dy * sl; dy = dx * sl + dy * cl; dx = rx; }
        const rx = dx * cr + dz * sr; dz = -dx * sr + dz * cr; dx = rx;   // slow spin about the vertical axis
        const f = dist / (dist + dz * 0.9);
        const px = bx + dx * R * scaleR * ex * f;
        const py = by + dy * R * scaleR * ex * f + grav * ak * ak;
        const depth = clamp(0.4 + 0.6 * (f - 0.75) / 0.5);
        const r = m * (k ? 0.006 : 0.0095) * f * size * (k && trails > 1 ? 1 - 0.5 * k / trails : 1);
        if (ak > split) {                                   // crossette: four smaller stars fly apart from each one
          const sa = ak - split, d = m * 0.04 * (1 - Math.exp(-4 * sa));
          ctx.globalAlpha = ga * alpha * fade * depth * kf * 0.8;
          for (let c = 0; c < 4; c++) roundSprite(ctx, sAlt, px + Math.cos(c * 1.571 + i) * d, py + Math.sin(c * 1.571 + i) * d, r * 0.7);
          continue;
        }
        let tw = 1;                                         // glitter / kamuro: the stars sparkle as they fall (soft, ≈ 6 Hz per star)
        if ((type === 'glitter' || type === 'kamuro') && a > 0.8) tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(ak * 38 + i * 2.7)) ** 3;
        ctx.globalAlpha = ga * alpha * bloom * fade * depth * kf * tw;
        const sp = type === 'dahlia' ? (i % 2 ? sAlt : sCore) : type === 'kamuro' || type === 'palm' || K.core ? sCore : i % 4 === 0 ? sAlt : sCore;
        roundSprite(ctx, sp, px, py, r);
      }
    }
  }
  ctx.globalCompositeOperation = op; ctx.globalAlpha = ga;
}

/**
 * WP-25 · Ground mine: a fan of comets fired up from the floor line (x, y in 0..1), arcing and burning out in about
 * 2 s. Comets are small and fade in over 0.15 s, so a mine never flashes.
 */
export function groundMine(ctx, w, h, t, { t0 = 0, x = 0.5, y = 1, color = 'gold', n = 7, spread = 0.55, height = 0.45, life = 2.0, seed = 1, alpha = 1 } = {}) {
  const a = t - t0;
  if (a < 0 || a > life) return;
  const m = Math.min(w, h), g = 2.2 * h;                     // px/s²
  const v0 = Math.sqrt(2 * g * height * h);
  const s = glowSprite(color, 0.35), sw = glowSprite('candle', 0.3);
  const fade = clamp(a / 0.15) * (1 - easeInOutSine(clamp((a - life * 0.45) / (life * 0.55))));
  const op = ctx.globalCompositeOperation, ga = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter';
  for (let j = 0; j < n; j++) {
    const th = -Math.PI / 2 + (n > 1 ? (j / (n - 1) - 0.5) * 2 * spread : 0) + (rand(seed + j) - 0.5) * 0.1;
    const v = v0 * (0.85 + rand(seed + j * 3) * 0.3), vx = Math.cos(th) * v, vy = Math.sin(th) * v;
    for (let k = 6; k >= 0; k--) {
      const ak = Math.max(0, a - k * 0.045);
      const px = x * w + vx * ak, py = y * h + vy * ak + 0.5 * g * ak * ak;
      ctx.globalAlpha = ga * alpha * fade * (k ? 0.5 * (1 - k / 7) : 1);
      roundSprite(ctx, k ? sw : s, px, py, m * (k ? 0.006 : 0.009) * (1 - k / 10));
    }
  }
  ctx.globalCompositeOperation = op; ctx.globalAlpha = ga;
}

/**
 * WP-25 · Gold waterfall: a curtain of sparks pouring from the top edge (y0) across the zone, from t0 for dur s.
 * It pours in over 0.8 s and dries up over 1.5 s; each spark falls `len` of the height and dims as it goes.
 */
export function waterfall(ctx, w, h, t, { t0 = 0, dur = 3, y0 = 0, len = 0.42, cols = 44, color = 'gold', seed = 5, alpha = 1, lite = false } = {}) {
  const a = t - t0, lifeS = 1.5;
  if (a < 0 || a > dur + 1.5 + lifeS) return;
  const m = Math.min(w, h), g = (2 * len * h) / (lifeS * lifeS);
  const per = lite ? 0.2 : 0.12;
  const s = glowSprite(color, 0.35), s2 = glowSprite('candle', 0.3);
  const op = ctx.globalCompositeOperation, ga = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter';
  for (let c = 0; c < cols; c++) {
    const cx = ((c + 0.5 + (rand(seed + c) - 0.5) * 0.6) / cols) * w, off = rand(seed + c * 7) * per;
    for (let k = Math.floor((a - lifeS - off) / per); k * per + off <= a; k++) {
      const ts = k * per + off;
      if (ts < 0) continue;
      const sa = a - ts;
      if (sa > lifeS) continue;
      // the curtain's strength at the moment this spark left the edge
      const flow = easeInOutSine(clamp(ts / 0.8)) * (1 - easeInOutSine(clamp((ts - dur) / 1.5)));
      if (flow <= 0.01) continue;
      const py = y0 * h + 0.5 * g * sa * sa, px = cx + Math.sin(sa * 4 + c) * m * 0.003;
      ctx.globalAlpha = ga * alpha * flow * (1 - sa / lifeS) ** 0.8;
      roundSprite(ctx, (c + k) % 3 ? s : s2, px, py, m * 0.0075 * (1 - 0.4 * sa / lifeS));
    }
  }
  ctx.globalCompositeOperation = op; ctx.globalAlpha = ga;
}

/**
 * WP-25 · Smoke haze: a few large, faint clouds that drift slowly sideways and rise, lit by the bursts (`light` =
 * [r, g, b] 0..255 and level 0..1). level (0..1) is how much smoke has built up.
 */
let hazeCanvas = null;
export function smokeHaze(ctx, w, h, t, { level = 0, light = null, lit = 0, alpha = 1, seed = 2 } = {}) {
  if (level <= 0.01) return;
  // Drawn at 1/8 size and scaled up: the clouds are soft blurs anyway, and full-size radial gradients over the whole
  // wall are expensive in software raster.
  const sw = Math.max(8, Math.ceil(w / 8)), sh = Math.max(8, Math.ceil(h / 8));
  if (!hazeCanvas || hazeCanvas.width !== sw || hazeCanvas.height !== sh) hazeCanvas = makeCanvas(sw, sh);
  const g2 = hazeCanvas.getContext('2d');
  g2.globalCompositeOperation = 'source-over';
  g2.clearRect(0, 0, sw, sh);
  g2.globalCompositeOperation = 'lighter';
  const [r, g, b] = light || [200, 200, 210];
  // the haze takes the burst colour a little; between bursts it is a dim grey-blue
  const mix = (c0, c1) => Math.round(c0 + (c1 - c0) * Math.min(1, lit));
  const k = alpha * level * (0.035 + 0.05 * lit);
  const c0 = `rgba(${mix(120, r)},${mix(125, g)},${mix(140, b)},${k})`;
  for (let i = 0; i < 7; i++) {
    const cx = ((rand(seed + i) + t * (0.004 + rand(seed + i * 3) * 0.006)) % 1.3 - 0.15) * sw;
    const cy = (0.2 + rand(seed + i * 5) * 0.45 - (t * 0.002) % 0.1) * sh;
    const R = (0.22 + rand(seed + i * 7) * 0.18) * Math.min(sw * 0.6, sh * 1.2);
    const grd = g2.createRadialGradient(cx, cy, 0, cx, cy, R);
    grd.addColorStop(0, c0);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g2.fillStyle = grd;
    g2.fillRect(cx - R, cy - R, R * 2, R * 2);
  }
  const op = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(hazeCanvas, 0, 0, w, h);
  ctx.globalCompositeOperation = op;
}
