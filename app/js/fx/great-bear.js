// s06 (WP-24b, REVIEW-2026-12-08 B3 ★a): the Great Bear. Ursa Major as a constellation shape for the swarm
// (points3d cloudConstellation) plus its figure as engraved light lines in the manner of the *Urania's Mirror* plate
// (Sidney Hall, 1824: the bear walking left, the Big Dipper in its back, the handle as its long tail). The plate itself
// couldn't be fetched in the build session, so the figure is drawn in code once, in the same white-line style as the
// other atlas cards (fx/atlas.js); its stars are the real ones (Dubhe … Alkaid, Muscida, Talitha, Alula).
import { rgb } from '../palette.js';
import { TAU, rand, clamp, easeInOutSine, glowSprite, dot, additive, makeCanvas } from './util.js';

// u, v in the card (0..1, v down), magnitude 0..1. Bear faces left; the bowl sits in its back, opening up.
// 0 Dubhe α · 1 Merak β · 2 Phecda γ · 3 Megrez δ · 4 Alioth ε · 5 Mizar ζ · 6 Alkaid η · 7 Muscida ο · 8 υ · 9 θ
// 10 Talitha ι · 11 κ · 12 χ · 13 Alula ν · 14 ξ
export const URSA_MAJOR = {
  aspect: 1.8,
  stars: [[0.5, 0.3, 1], [0.5, 0.48, 0.8], [0.64, 0.5, 0.8], [0.63, 0.33, 0.55], [0.74, 0.3, 1], [0.84, 0.235, 0.9],
    [0.96, 0.29, 0.95], [0.07, 0.31, 0.45], [0.22, 0.3, 0.5], [0.28, 0.5, 0.5], [0.33, 0.9, 0.5], [0.25, 0.91, 0.4],
    [0.66, 0.64, 0.45], [0.74, 0.9, 0.5], [0.67, 0.92, 0.45]],
  lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6], [0, 8], [8, 7], [8, 9], [9, 10], [9, 11], [2, 12], [12, 13], [12, 14]],
  spec: ['K', 'A', 'A', 'A', 'A', 'A', 'B', 'G', 'F', 'F', 'A', 'A', 'K', 'K', 'G'],
};
/** The Dipper's lip (Megrez) and its bowl, as star indices: the stardust pours from here once the bear tips. */
export const DIPPER = { lip: 3, bowl: [0, 1, 2, 3] };

// The silhouette, clockwise from the nose (card u, v), smoothed into curves; plus engraved details.
const OUTLINE = [[0.03, 0.31], [0.08, 0.25], [0.14, 0.2], [0.165, 0.13], [0.2, 0.12], [0.215, 0.18], [0.28, 0.19], [0.38, 0.155],
  [0.5, 0.2], [0.62, 0.235], [0.69, 0.255], [0.75, 0.25], [0.85, 0.2], [0.94, 0.24], [0.99, 0.29], [0.95, 0.31], [0.85, 0.28],
  [0.76, 0.34], [0.74, 0.44], [0.76, 0.62], [0.77, 0.86], [0.79, 0.95], [0.64, 0.96], [0.655, 0.8], [0.6, 0.64], [0.47, 0.64],
  [0.39, 0.67], [0.375, 0.9], [0.37, 0.96], [0.21, 0.96], [0.235, 0.72], [0.215, 0.54], [0.165, 0.44], [0.1, 0.4], [0.05, 0.36]];
const DETAILS = [
  [[0.17, 0.17], [0.19, 0.15], [0.2, 0.19]],                       // inner ear
  [[0.63, 0.66], [0.66, 0.75], [0.7, 0.92]],                        // far hind leg
  [[0.29, 0.68], [0.3, 0.8], [0.31, 0.94]],                         // far foreleg
  [[0.04, 0.33], [0.09, 0.335]],                                    // mouth
  [[0.24, 0.24], [0.27, 0.36], [0.255, 0.48]],                      // shoulder
  [[0.6, 0.29], [0.66, 0.4], [0.68, 0.55]],                         // haunch
];
const CLAWS = [[0.22, 0.96], [0.37, 0.96], [0.64, 0.96], [0.79, 0.95]];

function smoothPath(g, pts, W, H, closed) {
  const P = (i) => pts[closed ? (i + pts.length) % pts.length : Math.max(0, Math.min(pts.length - 1, i))];
  g.moveTo(P(0)[0] * W, P(0)[1] * H);
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    g.bezierCurveTo((p1[0] + (p2[0] - p0[0]) / 6) * W, (p1[1] + (p2[1] - p0[1]) / 6) * H,
      (p2[0] - (p3[0] - p1[0]) / 6) * W, (p2[1] - (p3[1] - p1[1]) / 6) * H, p2[0] * W, p2[1] * H);
  }
}

const artCache = new Map();
/** The bear's engraved figure as a tinted canvas for points3d drawCard (drawn once per colour). */
export function bearArt(color = 'ice') {
  if (artCache.has(color)) return artCache.get(color);
  if (typeof document === 'undefined' && typeof OffscreenCanvas === 'undefined') return null;
  const W = 800, H = Math.round(W / URSA_MAJOR.aspect);
  const c = makeCanvas(W, H), g = c.getContext('2d');
  const [r, gg, b] = rgb(color), ink = (a) => `rgba(${r},${gg},${b},${a})`;
  g.lineCap = 'round'; g.lineJoin = 'round';
  // a faint body tone, like the other cards
  g.beginPath(); smoothPath(g, OUTLINE, W, H, true); g.closePath();
  g.fillStyle = ink(0.07); g.fill();
  // fur hatching: short engraved strokes along the back and down the legs (deterministic)
  g.save(); g.clip();
  g.strokeStyle = ink(0.22); g.lineWidth = 1.6;
  for (let i = 0; i < 70; i++) {
    const u = 0.08 + 0.7 * rand(i * 2.3 + 1), v = 0.2 + 0.72 * rand(i * 4.1 + 2), a = 1.1 + 0.5 * rand(i + 9);
    g.beginPath(); g.moveTo(u * W, v * H); g.lineTo(u * W + Math.cos(a) * 14, v * H + Math.sin(a) * 14); g.stroke();
  }
  g.restore();
  g.shadowColor = ink(0.8); g.shadowBlur = 6;
  g.strokeStyle = ink(0.95); g.lineWidth = 3.2;
  g.beginPath(); smoothPath(g, OUTLINE, W, H, true); g.closePath(); g.stroke();
  g.lineWidth = 2;
  for (const d of DETAILS) { g.beginPath(); smoothPath(g, d, W, H, false); g.stroke(); }
  for (const [u, v] of CLAWS) for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo((u + j * 0.012) * W, v * H - 4); g.lineTo((u + j * 0.012 - 0.006) * W, v * H + 3); g.stroke(); }
  g.fillStyle = ink(0.95); g.beginPath(); g.arc(0.105 * W, 0.27 * H, 3.2, 0, TAU); g.fill();   // eye
  artCache.set(color, c);
  return c;
}

/**
 * The tipped Dipper pours a stream of stardust: grains leave the lip (wall px `from`), arc out and fall to `to` (the
 * cottage roof), twinkling, and land as tiny settling glints. age: seconds since the pour began; `flow(t)` 0..1 (t: launch time) thins the
 * stream in and out. Time-based only (each grain's path is a function of its own launch time).
 */
export function stardustPour(ctx, from, to, age, { flow = () => 1, alpha = 1, size = 10, count = 90, life = 2.2 } = {}) {
  if (alpha <= 0.01 || age < 0 || !from || !to) return;
  const rate = count / life;
  const dx = to[0] - from[0], dy = to[1] - from[1];
  additive(ctx, alpha, () => {
    const gs = glowSprite('gold', 0.35), ws = glowSprite('snow', 0.4);
    const n0 = Math.max(0, Math.floor((age - life) * rate)), n1 = Math.floor(age * rate);
    for (let i = n0; i <= n1; i++) {
      const born = i / rate, a = age - born;
      if (a < 0 || a > life) continue;
      const f = flow(born);
      if (f <= 0.02) continue;
      const q = a / life, s = rand(i * 1.37);
      // out of the lip first (a little forward), then a falling curve that fans as it drops
      const spread = (s - 0.5) * 0.18 * q;
      const x = from[0] + dx * (q + spread) + Math.sin(q * 3.1) * size * 2.2 * (1 - q);
      const y = from[1] + dy * q * q - size * 2.5 * Math.sin(Math.PI * q) * (1 - q);
      const tw = 0.55 + 0.45 * Math.sin(a * 9 + i);
      ctx.globalAlpha = alpha * f * tw * (q < 0.08 ? q / 0.08 : 1) * (q > 0.9 ? (1 - q) / 0.1 : 1);
      dot(ctx, s < 0.7 ? gs : ws, x, y, size * (0.5 + 0.6 * rand(i * 2.9)));
    }
    // where it lands: a soft glow pooling on the roof
    const pool = clamp(age / 1.5) * flow(age - life);
    if (pool > 0.02) { ctx.globalAlpha = alpha * 0.55 * pool; dot(ctx, glowSprite('candle', 0.2), to[0], to[1], size * 5); }
  });
}

/** 0..1 → eased bump: in over `a` s, out over `b` s, between t0 and t1 (for stream flow). */
export const pourFlow = (t0, t1, a = 0.8, b = 1.2) => (t) => easeInOutSine(clamp((t - t0) / a)) * (1 - easeInOutSine(clamp((t - t1 + b) / b)));
