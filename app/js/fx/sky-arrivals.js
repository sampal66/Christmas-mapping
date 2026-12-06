// Night-sky arrivals and exits (WP-22, owner 2026-12-06: "all transitions of stars look the same and some use a kind
// of galaxy figure"). Each is built from something you really see in a winter night sky, never a spiral:
//   meteorArrive         a shooting star streaks in on a diagonal and lands where the character appears
//   twinkleArrive        a few nearby sky stars brighten and drift together into the character
//   constellationArrive  4–6 stars appear round the character, thin ice lines join them, then it fills in
//   flurryArrive         a gust of snow passes and leaves the character behind (and takes it away: flurryLeave)
//   risingStarLeave      the character dims to one star that rises and joins the sky
// All share one signature: (ctx, t, { x, y (the character's centre, px), size (its height, px), width, t0, dur,
// alpha, seed, spark (sparkle radius, px) }). Glows are soft swells (≤ 1 per transition), never flashes (§06).
// cometTail draws the tapered tail of a moving star from its recent positions (the lost star, s03/s07).
import { rgba } from '../palette.js';
import { rand, clamp, glowSprite, dot, additive, easeInOutSine, easeOutCubic } from './util.js';

const soft = (q) => Math.sin(Math.PI * clamp(q));

/** A shooting star from the upper sky (left or right by seed) to (x, y), then one soft glow as it touches down. */
export function meteorArrive(ctx, t, opts = {}) {
  const { x = 0, y = 0, size = 100, t0 = 0, dur = 1.2, alpha = 1, seed = 1, spark = size * 0.03 } = opts;
  const p = (t - t0) / dur;
  if (p <= 0 || p >= 1.5 || alpha <= 0.01) return;
  const dir = rand(seed * 7.1) < 0.5 ? -1 : 1;
  const sx = x + dir * size * 2.2, sy = y - size * 2.4;
  const q = easeOutCubic(clamp(p / 0.6));                  // fast in, eases as it lands
  const hx = sx + (x - sx) * q, hy = sy + (y - sy) * q;
  const tail = size * 1.1 * (1 - 0.7 * q);
  const len = Math.hypot(x - sx, y - sy), ux = (sx - x) / len, uy = (sy - y) / len;
  additive(ctx, alpha, () => {
    if (p < 0.75) {
      const fa = clamp(p * 8) * (1 - clamp((p - 0.6) / 0.15));
      const g = ctx.createLinearGradient(hx, hy, hx + ux * tail, hy + uy * tail);
      g.addColorStop(0, rgba('snow', 0.9 * fa)); g.addColorStop(0.3, rgba('candle', 0.45 * fa)); g.addColorStop(1, rgba('candle', 0));
      ctx.strokeStyle = g; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, spark * 0.9);
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + ux * tail, hy + uy * tail); ctx.stroke();
      ctx.globalAlpha = alpha * fa;
      dot(ctx, glowSprite('snow', 0.35), hx, hy, spark * 2.2);
    }
    const sw = soft((p - 0.55) / 0.7);                     // touchdown: one soft swell, a few settling sparks
    if (sw > 0) {
      ctx.globalAlpha = alpha * 0.3 * sw; dot(ctx, glowSprite('gold', 0.3), x, y, size * 0.55);
      for (let j = 0; j < 7; j++) {
        const a = rand(seed * 3 + j) * Math.PI, r = size * 0.35 * clamp((p - 0.6) / 0.6);
        ctx.globalAlpha = alpha * 0.8 * sw;
        dot(ctx, glowSprite(j % 3 ? 'gold' : 'snow', 0.3), x + Math.cos(a) * r * dir, y - Math.sin(a) * r * 0.5, spark * 0.8);
      }
    }
  });
}

/** Six sky stars round the character twinkle up, then drift in to it and melt into its outline. */
export function twinkleArrive(ctx, t, opts = {}) {
  const { x = 0, y = 0, size = 100, width = size, t0 = 0, dur = 1.4, alpha = 1, seed = 1, spark = size * 0.03, count = 6 } = opts;
  const p = (t - t0) / dur;
  if (p <= 0 || p >= 1.3 || alpha <= 0.01) return;
  additive(ctx, alpha, () => {
    for (let j = 0; j < count; j++) {
      const a = (j / count) * Math.PI * 2 + rand(seed + j) * 0.8;
      const r0 = 0.9 + 0.5 * rand(seed * 5 + j);
      const ox = x + Math.cos(a) * width * 0.8 * r0, oy = y + Math.sin(a) * size * 0.75 * r0 - size * 0.2;
      const tw = clamp(p / 0.35) * (0.75 + 0.25 * Math.sin(t * 9 + j * 2));   // brighten, twinkling
      const d = easeInOutSine(clamp((p - 0.3) / 0.55));                         // then drift together
      const tx = x + (rand(seed * 11 + j) - 0.5) * width * 0.5, ty = y + (rand(seed * 13 + j) - 0.5) * size * 0.5;
      ctx.globalAlpha = alpha * tw * (1 - clamp((p - 0.8) / 0.4));
      dot(ctx, glowSprite(j % 2 ? 'snow' : 'gold', 0.35), ox + (tx - ox) * d, oy + (ty - oy) * d, spark * (1.3 - 0.4 * d));
    }
    const sw = soft((p - 0.7) / 0.6);
    if (sw > 0) { ctx.globalAlpha = alpha * 0.22 * sw; dot(ctx, glowSprite('candle', 0.3), x, y, size * 0.5); }
  });
}

/** 5 stars on the character's outline appear one by one, ice lines join them, and the figure fills in. */
export function constellationArrive(ctx, t, opts = {}) {
  const { x = 0, y = 0, size = 100, width = size, t0 = 0, dur = 1.6, alpha = 1, seed = 1, spark = size * 0.03 } = opts;
  const p = (t - t0) / dur;
  if (p <= 0 || p >= 1.3 || alpha <= 0.01) return;
  const n = 5;
  const pts = Array.from({ length: n }, (_, j) => {
    const a = -Math.PI / 2 + (j / n) * Math.PI * 2 + (rand(seed * 3 + j) - 0.5) * 0.5;
    const r = 0.3 + 0.2 * rand(seed * 9 + j);                // irregular, like a real asterism
    return [x + Math.cos(a) * width * r * 1.1, y + Math.sin(a) * size * r];
  });
  const out = 1 - clamp((p - 0.85) / 0.45);
  additive(ctx, alpha, () => {
    ctx.lineWidth = Math.max(1.5, spark * 0.35); ctx.lineCap = 'round';
    for (let j = 0; j < n - 1; j++) {                       // an open chain: line j → j+1 once both stars are lit
      const lj = clamp((p - 0.15 - j * 0.1) / 0.18);
      if (lj <= 0) continue;
      const [ax, ay] = pts[j], [bx, by] = pts[(j + 1) % n];
      ctx.strokeStyle = rgba('ice', 0.55 * out);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + (bx - ax) * lj, ay + (by - ay) * lj); ctx.stroke();
    }
    pts.forEach(([px, py], j) => {
      const a = clamp((p - j * 0.1) / 0.12);
      if (a <= 0) return;
      ctx.globalAlpha = alpha * a * out * (0.8 + 0.2 * Math.sin(t * 6 + j));
      dot(ctx, glowSprite(j ? 'snow' : 'gold', 0.35), px, py, spark * 1.3);
    });
  });
}

/** A gust of snow sweeps across the character's place (dir ±1); dense as it passes the middle. */
export function flurryArrive(ctx, t, opts = {}) {
  const { x = 0, y = 0, size = 100, width = size, t0 = 0, dur = 1.4, alpha = 1, seed = 1, spark = size * 0.03, dir = 1, count = 40 } = opts;
  const p = (t - t0) / dur;
  if (p <= 0 || p >= 1 || alpha <= 0.01) return;
  const span = Math.max(width, size) * 2.2;
  const snow = glowSprite('snow', 0.4);
  additive(ctx, alpha, () => {
    for (let j = 0; j < count; j++) {
      const lag = rand(seed * 7 + j) * 0.35;
      const q = clamp((p - lag) / 0.65);
      if (q <= 0 || q >= 1) continue;
      const fx = x + dir * (q - 0.5) * span + Math.sin(q * 9 + j) * size * 0.04;
      const fy = y + (rand(seed * 3 + j) - 0.5) * size * 1.1 + Math.sin(q * 6 + j * 1.3) * size * 0.08 - q * size * 0.1;
      ctx.globalAlpha = alpha * 0.85 * soft(q);
      dot(ctx, snow, fx, fy, spark * (0.5 + 0.7 * rand(seed + j * 2.1)));
    }
  });
}
/** The snow gust that takes the character away (the same flurry, from the other side). */
export function flurryLeave(ctx, t, opts = {}) { flurryArrive(ctx, t, { ...opts, dir: -(opts.dir ?? 1), seed: (opts.seed ?? 1) + 4 }); }

/** The character dims to one star that rises, twinkling, and becomes a small sky star. */
export function risingStarLeave(ctx, t, opts = {}) {
  const { x = 0, y = 0, size = 100, t0 = 0, dur = 1.8, alpha = 1, seed = 1, spark = size * 0.03 } = opts;
  const p = (t - t0) / dur;
  if (p <= 0 || p >= 1.4 || alpha <= 0.01) return;
  const gather = clamp(p / 0.3), rise = easeInOutSine(clamp((p - 0.25) / 0.85));
  const sx = x + Math.sin(rise * 2.2 + seed) * size * 0.15, sy = y - rise * size * 2.2;
  additive(ctx, alpha, () => {
    for (let j = 1; j <= 6 && rise > 0; j++) {             // a faint, short trail of dust under it
      const rj = Math.max(0, rise - j * 0.03);
      ctx.globalAlpha = alpha * 0.35 * (1 - j / 7) * (1 - clamp((p - 1) / 0.4));
      dot(ctx, glowSprite('gold', 0.3), x + Math.sin(rj * 2.2 + seed) * size * 0.15, y - rj * size * 2.2, spark * 0.7);
    }
    const a = gather * (1 - 0.55 * clamp((p - 0.9) / 0.5)) * (0.85 + 0.15 * Math.sin(t * 7 + seed));
    ctx.globalAlpha = alpha * a;
    dot(ctx, glowSprite('snow', 0.35), sx, sy, spark * (1.6 - 0.6 * rise));
    if (p < 0.5) { ctx.globalAlpha = alpha * 0.2 * soft(p / 0.5); dot(ctx, glowSprite('candle', 0.3), x, y, size * 0.4); }
  });
}

/** A comet's tapered tail along pts (head first, older positions after), for a travelling star. */
export function cometTail(ctx, pts, { width = 8, alpha = 1, color = 'candle' } = {}) {
  if (pts.length < 2 || alpha <= 0.01) return;
  additive(ctx, 1, () => {
    ctx.lineCap = 'round';
    for (let i = 1; i < pts.length; i++) {
      const k = 1 - i / pts.length;
      ctx.strokeStyle = rgba(i < 3 ? 'snow' : color, alpha * 0.7 * k * k);
      ctx.lineWidth = Math.max(1, width * k);
      ctx.beginPath(); ctx.moveTo(...pts[i - 1]); ctx.lineTo(...pts[i]); ctx.stroke();
    }
  });
}

/** Arrivals and exits by name, for scenes/stage.js. */
export const ARRIVE = { meteor: meteorArrive, twinkle: twinkleArrive, constellation: constellationArrive, flurry: flurryArrive };
export const LEAVE = { rise: risingStarLeave, flurry: flurryLeave };
