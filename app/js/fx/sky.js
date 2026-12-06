// Sky effects: the dusk starfield base, twinkling stars, layered snow and slow shooting stars.
import { rgba, mix } from '../palette.js';
import { TAU, rand, clamp, glowSprite, dot, additive, loopWave, easeInOutSine, roundSprite, zoneAspect } from './util.js';
import { starSprite, randomClass } from './stars.js';

const scaleOf = (w, h) => Math.max(0.5, Math.min(w, h) / 1080 + 0.35);

/**
 * Twinkling stars. opts: count (default ∝ area × density), seed, colors (tokens), size, alpha,
 * period (seconds: twinkle cycles divide it exactly, for seamless hold loops), area [u0, v0, u1, v1].
 */
export function twinkleStars(ctx, w, h, t, opts = {}) {
  const { seed = 1, size = 1, alpha = 1, period = 0, density = 1, area = [0, 0, 1, 1] } = opts;
  // Without explicit colours these are real night-sky stars: spectral colours, mostly faint, a few bright ones with
  // diffraction spikes. With colours (tree sparkle, decorative fields) they stay soft glow dots.
  const real = !opts.colors;
  const colors = opts.colors || [];
  const [u0, v0, u1, v1] = area;
  const count = opts.count ?? Math.round(density * (w * h * (u1 - u0) * (v1 - v0)) / 9000);
  const s = scaleOf(w, h) * size;
  additive(ctx, alpha, () => {
    for (let i = 0; i < count; i++) {
      const k = seed * 1000 + i;
      const x = (u0 + rand(k) * (u1 - u0)) * w;
      const y = (v0 + rand(k + 0.31) * (v1 - v0)) * h;
      const mag = rand(k + 0.57);
      const tw = period
        ? loopWave(t, period, 1 + Math.floor(rand(k + 0.73) * 3), rand(k + 0.91) * TAU)
        : 0.5 + 0.5 * Math.sin(t * (0.5 + rand(k + 0.73) * 1.4) + rand(k + 0.91) * TAU);
      if (real) {
        const m = mag ** 4.5;                             // brightness follows a steep power law: most stars are faint
        const bright = m > 0.55;
        const r = (bright ? 10 + 30 * (m - 0.55) / 0.45 : 2.5 + 9 * m) * s;
        ctx.globalAlpha = alpha * (0.55 + 0.45 * tw) * (0.4 + 0.6 * m);
        roundSprite(ctx, starSprite(randomClass(k + 0.13), bright), x, y, r);
        continue;
      }
      // Gentle twinkle (never below ~45%): stars shimmer, they don't blink.
      ctx.globalAlpha = alpha * (0.45 + 0.55 * tw) * (0.35 + 0.65 * mag);
      const r = (2.5 + mag * mag * 7) * s;
      dot(ctx, glowSprite(colors[i % colors.length]), x, y, r);
    }
  });
}

// Sky brightness (WP-19, owner 2026-12-06: the dusk-blue sky lit up the room and the tree; try darker for contrast).
// Only the blue fill changes: the stars keep their brightness. Pick on the wall without editing code:
//   index.html?sky=dark   (default)   ?sky=night   ?sky=black   ?sky=dusk (the old, brighter blue)
// A ?sky=… URL is also saved on this device (localStorage 'xmas.sky'), like ?perf=.
export const SKY_LEVELS = { dusk: 1, dark: 0.45, night: 0.22, black: 0 };
export const SKY = { name: 'dark', fill: SKY_LEVELS.dark };
(() => {
  let q = null;
  try { q = new URLSearchParams(globalThis.location?.search || '').get('sky'); } catch { /* not in a page */ }
  try {
    if (q && q in SKY_LEVELS) globalThis.localStorage?.setItem('xmas.sky', q);
    else q = globalThis.localStorage?.getItem('xmas.sky') || null;
  } catch { /* storage blocked: the URL still works for this visit */ }
  if (q && q in SKY_LEVELS) { SKY.name = q; SKY.fill = SKY_LEVELS[q]; }
})();

/** The dusk base every scene sits on and fades to (DESIGN_SYSTEM §02: never fade to black). */
export function duskBase(ctx, w, h, t, opts = {}) {
  const { level = 1, stars = 1, period = 0, seed = 7 } = opts;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, mix('night', 'dusk', 0.75 * level * SKY.fill));
  g.addColorStop(1, mix('night', 'dusk', level * SKY.fill));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  if (stars > 0) twinkleStars(ctx, w, h, t, { seed, density: 0.55 * stars, alpha: 0.75 * level, period });
}

/**
 * Layered snow (far layers small and slow, near layers bigger, faster, softer). opts: density, layers,
 * wind (px/s drift scale), alpha, color, seed.
 */
export function snowfall(ctx, w, h, t, opts = {}) {
  const { density = 1, layers = 3, wind = 0.3, alpha = 1, color = 'snow', seed = 3 } = opts;
  const s = scaleOf(w, h);
  const base = (w * h) / 11000 * density;
  const sprite = glowSprite(color, 0.35);
  additive(ctx, alpha, () => {
    for (let l = 0; l < layers; l++) {
      const depth = (l + 1) / layers;                    // 0..1, near = 1
      const n = Math.round(base * (1.3 - depth * 0.8));
      const speed = (25 + 70 * depth) * s;
      const r0 = (2 + 6 * depth) * s;
      ctx.globalAlpha = alpha * (0.35 + 0.5 * depth);
      for (let i = 0; i < n; i++) {
        const k = seed * 777 + l * 101 + i;
        const sway = Math.sin(t * (0.4 + rand(k) * 0.6) + rand(k + 0.2) * TAU) * 18 * s * depth;
        const x = ((rand(k + 0.4) * w + t * wind * speed + sway) % w + w) % w;
        const y = (rand(k + 0.6) * (h + 40) + t * speed * (0.8 + rand(k + 0.8) * 0.4)) % (h + 40) - 20;
        dot(ctx, sprite, x, y, r0 * (0.7 + rand(k + 0.9) * 0.6));
      }
    }
  });
}

/**
 * Slow shooting stars: one every `every` seconds at a seeded position, gliding for `dur` seconds with a
 * fading trail. Small and soft, so they read as wonder, not flashes.
 */
export function shootingStars(ctx, w, h, t, opts = {}) {
  const { every = 5, dur = 1.6, seed = 11, color = 'snow', alpha = 1, area = [0, 0, 1, 0.6] } = opts;
  const n = Math.floor(t / every);
  const local = t - n * every;
  if (local > dur || t < 0) return;
  const k = seed * 31 + n;
  const p = easeInOutSine(local / dur);
  const [u0, v0, u1, v1] = area;
  const x0 = (u0 + rand(k) * (u1 - u0)) * w, y0 = (v0 + rand(k + 0.3) * (v1 - v0)) * h;
  const dir = rand(k + 0.5) < 0.5 ? -1 : 1;
  const len = Math.min(w, h) * 0.35;
  const x = x0 + dir * p * len, y = y0 + p * len * 0.45;
  const fade = Math.sin(Math.PI * clamp(local / dur));
  const tail = len * 0.35;
  const grad = ctx.createLinearGradient(x, y, x - dir * tail, y - tail * 0.45);
  grad.addColorStop(0, rgba(color, 0.9 * fade * alpha));
  grad.addColorStop(1, rgba(color, 0));
  additive(ctx, 1, () => {
    ctx.strokeStyle = grad; ctx.lineWidth = Math.max(3, Math.min(w, h) / 220); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dir * tail, y - tail * 0.45); ctx.stroke();
    ctx.globalAlpha = fade * alpha;
    dot(ctx, glowSprite(color), x, y, Math.min(w, h) / 45);
  });
}

/**
 * Soft nebula glow: a few large, faint colour clouds drifting very slowly behind the stars, giving the sky depth.
 * Gradients are limited to each cloud's bounding box to stay cheap. opts: alpha, colors, area [u0, v0, u1, v1].
 */
export function nebula(ctx, w, h, t, opts = {}) {
  const { alpha = 1, colors = ['plum', 'ice'], area = [0.5, 0, 1, 0.8], seed = 23 } = opts;
  if (alpha <= 0.002) return;
  const [u0, v0, u1, v1] = area;
  const op = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = 'lighter';
  colors.forEach((c, i) => {
    const k = seed + i * 7;
    const x = (u0 + (u1 - u0) * (0.2 + 0.6 * rand(k)) + 0.03 * Math.sin(t * 0.03 + k)) * w;
    const y = (v0 + (v1 - v0) * (0.2 + 0.6 * rand(k + 0.5)) + 0.03 * Math.cos(t * 0.025 + k)) * h;
    const R = Math.min(w, h) * (0.28 + 0.12 * rand(k + 0.9));
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, rgba(c, 0.09 * alpha));
    g.addColorStop(0.5, rgba(c, 0.04 * alpha));
    g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
  });
  ctx.globalCompositeOperation = op;
}
