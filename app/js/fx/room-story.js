// Story touches that travel round the room (WP-24a, REVIEW-2026-12-08 Part C s03 + s05): the escaping star zig-zags
// wall → cottage faces → side wall, a searching spotlight sweeps the room and stops on each pet, and a film
// projector's beam crosses from the side wall to Mickey's screen. Like fx/spills.js, each lives in STAGE px and every
// zone draws it through its own map (roomOf), so it stays one object across the room corner and the box faces.
// Time-based only (`local` = seconds into the scene).
import { rgba } from '../palette.js';
import { clamp, glowSprite, dot, additive, easeInOutSine, makeCanvas, rand, TAU } from './util.js';

const lerp2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
function arc(a, b, lift, k) {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - lift];
  return lerp2(lerp2(a, m, k), lerp2(m, b, k), k);
}

/**
 * A zig-zag path through stage points `way`, leaving way[0] at t0, `seg` seconds per leg (array or number), each leg
 * a little hop (lift = share of the leg's length). Returns { at(l) → stage point | null, end, touches: [t...] }.
 */
export function zigPath(way, t0, seg = 1, lift = 0.18) {
  const pts = way.filter(Boolean);
  const legs = [];
  let t = t0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const d = Array.isArray(seg) ? seg[i] ?? seg[seg.length - 1] : seg;
    legs.push({ a: pts[i], b: pts[i + 1], t0: t, t1: t + d, lift: lift * Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) });
    t += d;
  }
  return {
    start: t0,
    end: t,
    last: pts[pts.length - 1],
    touches: legs.map((g) => g.t1).slice(0, -1),
    at(l) {
      if (!legs.length || l < t0 || l > t) return null;
      const g = legs.find((q) => l <= q.t1) || legs[legs.length - 1];
      return arc(g.a, g.b, g.lift, easeInOutSine(clamp((l - g.t0) / (g.t1 - g.t0))));
    },
  };
}

/** The lost star bouncing along a zigPath: a gold head, a comet trail, a soft puff of sparkles where it touches. */
export function zigStar(ctx, R, local, Z, { size, alpha = 1 } = {}) {
  if (!R || alpha <= 0.01 || local < Z.start || local > Z.end + 0.9) return;
  const head = Z.at(local);
  additive(ctx, alpha, () => {
    const sg = glowSprite('gold', 0.3), sn = glowSprite('snow', 0.35), sc = glowSprite('candle', 0.12);
    for (let j = 14; j >= 1; j--) {
      const P = Z.at(local - j * 0.045);
      const p = P && R.map(P[0], P[1]);
      if (!p) continue;
      ctx.globalAlpha = alpha * 0.7 * (1 - j / 15);
      dot(ctx, j % 3 ? sg : sn, p[0], p[1], size * (0.45 - j * 0.022) * R.ky);
    }
    for (const tt of Z.touches) {
      const a = local - tt;
      if (a < 0 || a > 0.9) continue;
      const P = Z.at(tt), p = P && R.map(P[0], P[1]);
      if (!p) continue;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * TAU + tt, r = size * (0.4 + 2.2 * a);
        ctx.globalAlpha = alpha * 0.8 * (1 - a / 0.9);
        dot(ctx, i % 2 ? sg : sn, p[0] + Math.cos(ang) * r * R.ky, p[1] + Math.sin(ang) * r * R.ky - a * size * R.ky, size * 0.12 * R.ky);
      }
      ctx.globalAlpha = alpha * 0.5 * (1 - a / 0.9);
      dot(ctx, sg, p[0], p[1], size * 1.6 * R.ky);
    }
    const p = head && R.map(head[0], head[1]);
    if (!p) return;
    ctx.globalAlpha = alpha;
    dot(ctx, sc, p[0], p[1], size * 1.4 * R.ky);
    dot(ctx, sn, p[0], p[1], size * 0.45 * R.ky);
  });
}

// ---------- s05: the searching spotlight ----------
let poolSprite = null;
function pool() {
  // a soft warm disc with a slightly brighter rim, drawn small and scaled up (full-size gradients cost in raster)
  if (poolSprite) return poolSprite;
  const n = 128, c = makeCanvas(n, n), g = c.getContext('2d');
  const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, rgba('candle', 0.55)); gr.addColorStop(0.72, rgba('candle', 0.42)); gr.addColorStop(0.86, rgba('gold', 0.5));
  gr.addColorStop(1, rgba('gold', 0));
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  poolSprite = c;
  return c;
}

/**
 * Where the spotlight is at `local`: stops [{ at, until, P (stage), r (stage px) }] in time order. Between stops it
 * sweeps (easeInOutSine) with a little searching wobble; before the first and after the last it fades.
 */
export function spotAt(local, stops) {
  if (!stops.length) return null;
  let i = stops.findIndex((s) => local < s.until);
  if (i < 0) return null;
  const s = stops[i];
  if (local >= s.at) {
    const settle = clamp((local - s.at) / 0.6);
    const jit = (1 - settle) * 0.12 * s.r;
    return { P: [s.P[0] + Math.sin(local * 9) * jit, s.P[1] + Math.cos(local * 7) * jit * 0.6], r: s.r, on: s };
  }
  if (i === 0) return null;
  const p = stops[i - 1], k = easeInOutSine(clamp((local - p.until) / (s.at - p.until)));
  const P = lerp2(p.P, s.P, k);
  const wob = Math.sin(k * Math.PI) * 0.25 * (p.r + s.r);
  return { P: [P[0], P[1] - wob], r: p.r + (s.r - p.r) * k, on: null };
}

/** The searching spotlight: a warm pool on whatever it lands on, with a faint beam from the ceiling corner `from`. */
export function searchLight(ctx, R, local, stops, { from, alpha = 1 } = {}) {
  if (!R || alpha <= 0.01) return;
  const S = spotAt(local, stops);
  if (!S) return;
  const first = stops[0], last = stops[stops.length - 1];
  const a = alpha * clamp((local - first.at + 0.8) / 0.8) * clamp((last.until + 0.8 - local) / 0.8);
  if (a <= 0.01) return;
  const p = R.map(S.P[0], S.P[1]);
  if (!p) return;
  additive(ctx, a, () => {
    if (from) {
      // the beam: a thin soft wedge from the lamp to the pool's edges
      const f = R.map(from[0], from[1]), dx = S.P[0] - from[0], dy = S.P[1] - from[1], d = Math.hypot(dx, dy) || 1;
      const e1 = R.map(S.P[0] - (dy / d) * S.r * 0.9, S.P[1] + (dx / d) * S.r * 0.9), e2 = R.map(S.P[0] + (dy / d) * S.r * 0.9, S.P[1] - (dx / d) * S.r * 0.9);
      if (f && e1 && e2) {
        ctx.globalAlpha = a * 0.09;
        ctx.fillStyle = rgba('candle', 1);
        ctx.beginPath(); ctx.moveTo(f[0], f[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.closePath(); ctx.fill();
      }
    }
    ctx.globalAlpha = a;
    const r = S.r * R.ky;
    ctx.drawImage(pool(), p[0] - r, p[1] - r, r * 2, r * 2);
  });
}

// ---------- s05: the film projector's beam ----------
let beamSprite = null;
function beam() {
  // a cone (narrow at x = 0, full height at x = 1), brightest at the lens and along its axis
  if (beamSprite) return beamSprite;
  const W = 128, H = 64, c = makeCanvas(W, H), g = c.getContext('2d');
  for (let x = 0; x < W; x++) {
    const k = x / (W - 1), half = (0.06 + 0.44 * k) * H;
    const gr = g.createLinearGradient(0, H / 2 - half, 0, H / 2 + half);
    const a = 0.5 * (1 - 0.65 * k);
    gr.addColorStop(0, rgba('candle', 0)); gr.addColorStop(0.5, rgba('snow', a)); gr.addColorStop(1, rgba('candle', 0));
    g.fillStyle = gr; g.fillRect(x, H / 2 - half, 1, half * 2);
  }
  beamSprite = c;
  return c;
}

/**
 * A projector beam from stage point `from` (the lens) to `to` (the screen centre), `half` = the screen's half-height
 * (stage px). `flick` 0..1: the beam's gentle lamp breath (no flicker: DESIGN_SYSTEM §06). Dust motes drift in it.
 */
export function projectorBeam(ctx, R, t, { from, to, half, alpha = 1, flick = 0 }) {
  if (!R || !from || !to || alpha <= 0.01) return;
  const f = R.map(from[0], from[1]), e = R.map(to[0], to[1]);
  if (!f || !e) return;
  // the zone map is near-affine over the beam's length; place the cone with a 2-D transform from lens to screen
  const n = R.map(to[0], to[1] - half);
  const len = Math.hypot(e[0] - f[0], e[1] - f[1]), ang = Math.atan2(e[1] - f[1], e[0] - f[0]);
  const hh = n ? Math.hypot(n[0] - e[0], n[1] - e[1]) : half * R.ky;
  additive(ctx, alpha * (0.92 + 0.08 * flick), () => {
    ctx.save();
    ctx.translate(f[0], f[1]); ctx.rotate(ang);
    ctx.drawImage(beam(), 0, -hh, len, hh * 2);
    ctx.restore();
    // the lamp glow at the lens and dust in the light
    ctx.globalAlpha = alpha;
    dot(ctx, glowSprite('candle', 0.2), f[0], f[1], hh * 0.35);
    const sp = glowSprite('snow', 0.4);
    for (let i = 0; i < 18; i++) {
      const k = (rand(i + 0.1) + t * 0.015 * (0.5 + rand(i + 0.2))) % 1;
      const off = (rand(i + 0.3) - 0.5) * 2 * (0.06 + 0.44 * k) * 0.8 + 0.03 * Math.sin(t * 0.7 + i);
      const P = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + off * half];
      const p = R.map(P[0], P[1]);
      if (!p) continue;
      ctx.globalAlpha = alpha * 0.5 * (0.5 + 0.5 * Math.sin(t * 2 + i * 1.3)) * (1 - k * 0.5);
      dot(ctx, sp, p[0], p[1], half * R.ky * 0.018);
    }
  });
}
