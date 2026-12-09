// Mega-tree: the tree as a 3D cone of light points, like the pixel "mega trees" of pro Christmas light shows
// (xLights / Light-O-Rama effects, Twinkly trees). Patterns are defined on the cone's surface (u = around,
// 0..1; k = height, 0 tip → 1 base) in world angle, so they wrap round the tree and turn with real depth (back
// points dimmer and smaller). Points only: the tree "eats light", so bold dots read better than washes.
import { TAU, rand, clamp, glowSprite, roundSprite } from './util.js';
import { PERF } from '../perf.js';

const coneCache = new Map();
function cone(rings) {
  let c = coneCache.get(rings);
  if (c) return c;
  const u = [], k = [];
  for (let r = 0; r < rings; r++) {
    const kk = (r + 0.6) / rings;                         // 0 = tip, 1 = base
    const n = Math.max(4, Math.round(46 * kk));          // fewer points near the tip
    for (let j = 0; j < n; j++) { u.push((j + (r % 2) * 0.5) / n); k.push(kk); }
  }
  c = { u: Float32Array.from(u), k: Float32Array.from(k), n: u.length };
  coneCache.set(rings, c);
  return c;
}

const frac = (x) => x - Math.floor(x);
const peak = (d, width) => { const x = Math.min(d, 1 - d) / width; return x >= 1 ? 0 : (1 - x * x) ** 2; };

/**
 * Patterns: (u, k, t, P, i) → [brightness 0..1, colour index]. P holds the pattern's options.
 *  twinkle   gentle random sparkle;            rings     bands climbing round the cone
 *  helix     n spiral strands winding up;      bars      rotating candy-cane / pinwheel stripes
 *  meteors   light drops falling down columns; shockwave rings spreading from a point on the surface
 *  galaxy    swirling arms from the tip;        plasma    a slowly flowing colour field;   fill  everything on
 *  climb     strands spiralling up to the tip;  wipe      colour filling base → tip;   heartbeat  lub-dub glow
 *  tipFire   the top catching gold fire (climb/wipe run once from P.t0 over P.dur: builds and payoffs)
 */
export const TREE_PATTERNS = {
  twinkle: (u, k, t, P, i) => [0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * (1.2 + rand(i) * 2.2) + rand(i + 0.5) * TAU)) ** 3, Math.floor(rand(i + 0.7) * 97)],
  rings: (u, k, t, P) => { const d = frac(k * (P.count ?? 4) + t * (P.speed ?? 0.5)); return [peak(d, P.width ?? 0.22), Math.floor(k * (P.count ?? 4) + t * (P.speed ?? 0.5))]; },
  helix: (u, k, t, P) => { const n = P.count ?? 3; const d = frac(u * n + k * (P.turns ?? 3) - t * (P.speed ?? 0.4)); return [peak(d, P.width ?? 0.18), Math.floor(u * n + k * (P.turns ?? 3) - t * (P.speed ?? 0.4))]; },
  bars: (u, k, t, P) => {
    const n = P.count ?? 6; const x = (u + k * (P.twist ?? 0.35)) * n - t * (P.speed ?? 0.6);
    const d = frac(x); return [d < 0.5 ? 0.3 + 0.7 * Math.sin(d * 2 * Math.PI) ** 0.5 : 0.06, Math.floor(x)];
  },
  meteors: (u, k, t, P, i) => {
    const cols = P.count ?? 18; const c = Math.floor(u * cols);
    const sp = 0.35 + rand(c + 0.1) * 0.35; const head = frac(t * sp * (P.speed ?? 1) + rand(c + 0.3)) * 1.5 - 0.25;
    const d = head - k; const tail = P.tail ?? 0.28;
    return [d < 0 || d > tail ? 0 : (1 - d / tail) ** 2, c];
  },
  shockwave: (u, k, t, P) => {
    const age = t - (P.t0 ?? 0); if (age < 0) return [0, 0];
    const du = Math.min(Math.abs(u - (P.u0 ?? 0)), 1 - Math.abs(u - (P.u0 ?? 0))) * TAU * 0.5 * k;
    const d = Math.hypot(du, k - (P.k0 ?? 0)); const R = age * (P.speed ?? 0.6);
    const x = (d - R) / (P.width ?? 0.08); return [Math.exp(-x * x) * clamp(1 - age / (P.life ?? 2.2)), 0];
  },
  galaxy: (u, k, t, P) => { const n = P.count ?? 3; const d = frac(u * n + Math.log(0.15 + k) * (P.twist ?? 2.2) - t * (P.speed ?? 0.3)); return [0.15 + 0.85 * peak(d, 0.3), Math.floor(u * n + Math.log(0.15 + k) * (P.twist ?? 2.2) - t * (P.speed ?? 0.3))]; },
  plasma: (u, k, t, P) => {
    const a = u * TAU, s = Math.sin(a * 2 + t * 0.7) + Math.sin(k * 7 - t * 0.9) + Math.sin(a + k * 5 + t * 0.5);
    return [0.55 + 0.45 * (0.5 + 0.5 * Math.sin(s * 1.5)), Math.floor((s + 3) * (P.bands ?? 1.2))];
  },
  fill: () => [1, 0],
  // WP-17: moves with a beginning and an end (P.t0, P.dur, in pattern time), for builds and payoffs.
  // climb: n strands spiral up from the base to the tip, a bright head with a trail below it.
  climb: (u, k, t, P) => {
    const q = (t - (P.t0 ?? 0)) / (P.dur ?? 3.5); if (q < 0 || q > 1.25) return [0, 0];
    const head = 1.05 - 1.15 * Math.min(1, q), n = P.count ?? 2;
    const d = frac(u * n + k * (P.turns ?? 2.5)); const on = peak(d, P.width ?? 0.14);
    const behind = k - head, tail = P.tail ?? 0.45;
    if (behind < 0 || behind > tail) return [0, 0];
    return [on * (1 - behind / tail) ** 1.5 * (q > 1 ? 1 - (q - 1) / 0.25 : 1), Math.floor(u * n + k * (P.turns ?? 2.5))];
  },
  // wipe: colour fills the tree from the base up (soft edge), then stays lit (fade it with the layer's alpha).
  wipe: (u, k, t, P) => {
    const q = clamp((t - (P.t0 ?? 0)) / (P.dur ?? 0.9)); if (q <= 0) return [0, 0];
    const front = 1.08 - 1.16 * q, x = (k - front) / (P.edge ?? 0.08);
    return [x >= 1 ? 1 : x <= 0 ? 0 : x * x * (3 - 2 * x), P.color ?? 0];
  },
  // rise (WP-24b, s09): one soft ring climbing from the base toward the tip every P.period s, fading out before the
  // top P.clear of the tree (the topper, where the real star goes, and the faces of whoever is placing it stay dark).
  rise: (u, k, t, P) => {
    const front = 1.05 - 1.1 * frac(t / (P.period ?? 4)), d = (k - front) / (P.width ?? 0.07);
    const clear = P.clear ?? 0.3, fade = clamp((k - clear) / 0.2) * clamp((1.05 - k) / 0.15);
    return [Math.exp(-d * d) * fade, 0];
  },
  // heartbeat: the whole tree glows lub-dub (P.period s per beat), warmest low down: the tender bars.
  heartbeat: (u, k, t, P) => {
    const ph = frac(t / (P.period ?? 1)), g = (c) => Math.exp(-(((ph - c) / 0.06) ** 2));
    return [(P.floor ?? 0.2) + (1 - (P.floor ?? 0.2)) * (g(0.02) + 0.65 * g(0.24) + g(1.02)) * (0.55 + 0.45 * k), k > 0.6 ? 1 : 0];
  },
  // tipFire: the top of the tree catches gold fire on the big moments (P.reach: share of the height).
  tipFire: (u, k, t, P, i) => {
    const r = P.reach ?? 0.3; if (k > r) return [0, 0];
    return [(1 - k / r) ** 1.3 * (0.8 + 0.2 * Math.sin(t * 5 + rand(i) * TAU)), k < r * 0.4 ? 0 : 1];
  },
};

// WP-17: the cone fitted to the calibrated tree mask, so every pattern fills it tip to bottom corners. For each
// ring height, the mask's left/right edge at that height (scanline), the apex at the mask's top point.
const spanCache = new Map();
function maskFit(mask, rings) {
  const key = rings + JSON.stringify(mask);
  let f = spanCache.get(key);
  if (f) return f;
  const top = Math.min(...mask.map((p) => p[1])), bot = Math.max(...mask.map((p) => p[1]));
  const apexX = mask.find((p) => p[1] === top)[0];
  const span = (y) => {
    const xs = [];
    for (let i = 0; i < mask.length; i++) {
      const [ax, ay] = mask[i], [bx, by] = mask[(i + 1) % mask.length];
      if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
    return xs.length >= 2 ? [Math.min(...xs), Math.max(...xs)] : [apexX, apexX];
  };
  const rows = [];
  for (let r = 0; r < rings; r++) {
    const kk = (r + 0.6) / rings, y = top + kk * (bot - top);
    const [l, rr] = span(Math.min(bot - 1e-4, y));
    rows.push({ y, mid: (l + rr) / 2, half: Math.max(0, (rr - l) / 2 - 0.012) });   // a hair inside the edge
  }
  f = { rows };
  if (spanCache.size > 32) spanCache.clear();
  spanCache.set(key, f);
  return f;
}

/**
 * Draw the mega-tree. Either one pattern (opts.pattern, params, colors, alpha) or several at once in `layers`
 * ([{ pattern, params, colors, alpha }]): the layers are mixed per point in a single pass (brightness adds up,
 * the strongest layer gives the colour), so each light is drawn once however many patterns are running.
 * Shared opts: spin (radians: the tree's rotation), alpha, size (point scale), rings (density),
 * apex [u, v] and baseHalfWidth (cone in zone coordinates; matches the default tree mask), or mask (the tree zone's
 * calibrated outline, zone units: the cone is fitted to it row by row, WP-17), gain (brightness boost of the back
 * and the dim points, 0..1).
 */
export function megaTree(ctx, w, h, t, opts = {}) {
  const { spin = 0, alpha = 1, apex = [0.5, 0.03], baseHalfWidth = 0.47, mask = null, gain = 0 } = opts;
  // PERF.tree valve: ≈ half the lights, each a little larger
  const rings = PERF.tree ? Math.round((opts.rings ?? 26) * 0.7) : (opts.rings ?? 26), size = (opts.size ?? 1) * (PERF.tree ? 1.25 : 1);
  const fit = mask && mask.length >= 3 ? maskFit(mask, rings) : null;
  const layers = (opts.layers || [{ pattern: opts.pattern, params: opts.params, colors: opts.colors, alpha: 1 }])
    .filter((L) => (L.alpha ?? 1) > 0.002)
    .map((L) => ({ fn: TREE_PATTERNS[L.pattern] || TREE_PATTERNS.twinkle, params: L.params || {}, colors: L.colors || ['gold', 'snow'], a: L.alpha ?? 1, t: L.t ?? t }));
  if (alpha <= 0.002 || !layers.length) return;
  const C = cone(rings);
  const base = Math.max(5, w / 70) * size;
  const buckets = new Map();
  for (let i = 0; i < C.n; i++) {
    const k = C.k[i];
    const ang = C.u[i] * TAU + spin;
    const uw = frac(ang / TAU);                          // pattern coordinates turn with the tree
    let b = 0, best = 0, tok = null;
    for (const L of layers) {
      const [v, ci] = L.fn(uw, k, L.t, L.params, i);
      const c = v * L.a;
      if (c <= 0.01) continue;
      b += c;
      if (c > best) { best = c; tok = L.colors[((ci % L.colors.length) + L.colors.length) % L.colors.length]; }
    }
    if (b <= 0.02) continue;
    if (b > 1) b = 1;
    const front = 0.5 + 0.5 * Math.cos(ang);             // 1 = facing the audience
    const row = fit && fit.rows[Math.min(fit.rows.length - 1, Math.round(k * rings - 0.6))];
    const x = (row ? row.mid + Math.sin(ang) * row.half : apex[0] + Math.sin(ang) * baseHalfWidth * k) * w;
    const y = (row ? row.y : apex[1] + k * (1 - apex[1])) * h;
    let arr = buckets.get(tok);
    if (!arr) buckets.set(tok, (arr = []));
    arr.push(x, y, base * (0.65 + 0.45 * front) * (0.8 + 0.4 * b), Math.min(1, (b + gain * 0.25 * (1 - b)) * (0.18 + gain * 0.2 + (0.82 - gain * 0.2) * front)));
  }
  const op = ctx.globalCompositeOperation, ga = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter';
  for (const [tk, arr] of buckets) {
    const sprite = glowSprite(tk, 0.3);
    for (let j = 0; j < arr.length; j += 4) {
      const r = arr[j + 2] * 1.7;
      ctx.globalAlpha = ga * alpha * arr[j + 3];
      roundSprite(ctx, sprite, arr[j], arr[j + 1], r);
    }
  }
  ctx.globalCompositeOperation = op;
  ctx.globalAlpha = ga;
}
