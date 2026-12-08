// The tree spills into the room (WP-23, REVIEW-2026-12-08 B1 + s01). Objects that leave one surface and travel to
// another (sparks off the branch tips, lights hopping onto the boxes, baubles orbiting the cone, doves crossing onto
// the side wall) live in stage px: the projector image, the one frame every zone shares. Each zone draws the same
// objects through its own stage → canvas map, so a dove crossing the room corner or a bauble passing in front of the
// tree stays one continuous thing. Occluding zones (tree, boxes) paint black over the wall, so an object drawn on the
// wall and not on the tree reads as "behind the tree" for free.
// Time-based only (`local` = seconds into the scene), so MP4 export and the pre-check can seek anywhere.
import { rgba } from '../palette.js';
import { TAU, rand, clamp, glowSprite, dot, additive, easeOutBack, easeOutCubic, easeInOutSine } from './util.js';
import { stageToUnitMap } from '../homography.js';
import { PERF } from '../perf.js';

const mapCache = new WeakMap();
/** stage → this canvas, re-solved only when the zone's quad changes (Calibrate edits it in place). */
function zoneMap(q) {
  const key = q.flat().join(',');
  const c = mapCache.get(q);
  if (c && c.key === key) return c.fn;
  const fn = stageToUnitMap(q);
  mapCache.set(q, { key, fn });
  return fn;
}

/**
 * The room as seen from one zone: map(x, y) → canvas px (or null), at(id, u, v) → stage px of another zone's point
 * (or null when that zone is hidden), H = wall height in stage px (the size unit), ky = canvas px per stage px.
 */
export function roomOf(env, w, h) {
  const z = env?.zone;
  if (!z?.quad || !env.stageOf) return null;
  const toU = zoneMap(z.quad);
  const q = z.quad;
  const zh = (Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) + Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1])) / 2;
  const a = env.stageOf('wall', 0.5, 0), b = env.stageOf('wall', 0.5, 1);
  return {
    w, h, id: z.id,
    ky: h / Math.max(1, zh),
    H: a && b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : zh,
    at: (id, u, v) => env.stageOf(id, u, v),
    map(x, y) { const r = toU(x, y); return r ? [r[0] * w, r[1] * h] : null; },
  };
}

const onCanvas = (R, p, m) => p && p[0] > -m && p[0] < R.w + m && p[1] > -m && p[1] < R.h + m;
/** A glow dot at stage point P, radius r in stage px. */
function glow(ctx, R, P, r, color, a, core = 0.3) {
  if (a <= 0.003) return;
  const p = R.map(P[0], P[1]);
  const rc = r * R.ky;
  if (!onCanvas(R, p, rc * 2)) return;
  ctx.globalAlpha = a;
  dot(ctx, glowSprite(color, core), p[0], p[1], rc);
}
/** A polyline/polygon of stage points mapped into the canvas. */
function path(ctx, R, pts, close = false) {
  ctx.beginPath();
  let started = false;
  for (const P of pts) {
    const p = R.map(P[0], P[1]);
    if (!p) { started = false; continue; }
    if (started) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); started = true; }
  }
  if (close) ctx.closePath();
}

/** The tree as a cone in stage px: axis(v) (v 0 tip → 1 base), half(v) half-width, edge(side, v). */
export function treeCone(R) {
  const tip = R.at('tree', 0.5, 0.03), base = R.at('tree', 0.5, 0.97);
  const bl = R.at('tree', 0.04, 0.97), br = R.at('tree', 0.96, 0.97);
  if (!tip || !base || !bl || !br) return null;
  const half = Math.hypot(br[0] - bl[0], br[1] - bl[1]) / 2;
  const axis = (v) => [tip[0] + (base[0] - tip[0]) * v, tip[1] + (base[1] - tip[1]) * v];
  const halfAt = (v) => half * clamp(v, 0, 1);
  return { tip, base, half, axis, halfAt, edge: (side, v) => { const a = axis(v); return [a[0] + side * halfAt(v), a[1]]; } };
}

// ---------- build: sparks drip off the branch tips ----------
/** Warm sparks dropping off the cone's edges onto the wall (`keep(tb)` 0..1 = share of sparks born at tb). */
export function dripSparks(ctx, R, T, local, { from = 0, to = Infinity, rate = 14, life = 2.6, keep = () => 1, alpha = 1, colors = ['gold', 'candle', 'snow'] } = {}) {
  if (!T || alpha <= 0) return;
  const dt = 1 / rate, H = R.H;
  const i1 = Math.floor((Math.min(local, to) - from) / dt), i0 = Math.max(0, Math.floor((local - life - from) / dt));
  additive(ctx, 1, () => {
    for (let i = i0; i <= i1; i++) {
      const tb = from + i * dt, age = local - tb;
      if (age < 0 || age > life || rand(i * 1.37 + 0.11) > keep(tb)) continue;
      const side = i % 2 ? 1 : -1, v = 0.2 + 0.75 * rand(i + 0.23);
      const [x0, y0] = T.edge(side * 1.02, v);
      const vx = side * (0.015 + 0.05 * rand(i + 0.31)) * H;
      const P = [x0 + vx * age, y0 - 0.03 * H * age + 0.11 * H * age * age];
      const fade = Math.min(1, age / 0.12) * (1 - age / life) ** 1.4;
      const tw = 0.65 + 0.35 * Math.sin(local * (9 + 5 * rand(i + 0.4)) + i);
      const c = colors[i % colors.length], r = H * (0.011 + 0.009 * rand(i + 0.5));
      glow(ctx, R, P, r, c, alpha * fade * tw);
      if (!PERF.spills) glow(ctx, R, [P[0] - vx * 0.06, P[1] - (0.22 * H * age - 0.03 * H) * 0.06], r * 0.7, c, alpha * fade * 0.5);
    }
  });
}

// ---------- build: lights hop from the tree onto the boxes' top edges ----------
const JUMP_FLIGHT = 0.75;
const planCache = new WeakMap();
/** The hops: one every `every` beats from `from` to `to`, alternating box2 (bottom) and box1 (top). */
export function jumpPlan(B, from, to, every = 2) {
  const key = `${from}|${to}|${every}`;
  const c = planCache.get(B);
  if (c && c.key === key) return c.plan;
  const plan = [];
  for (let n = B.at(from).n + 1, k = 0; ; n += every, k++) {
    const t0 = B.time(n);
    if (t0 + JUMP_FLIGHT > to) break;
    plan.push({ t0, box: k % 2 ? 'box1' : 'box2', u: 0.12 + 0.76 * rand(k + 0.7), v: 0.3 + 0.5 * rand(k + 0.9), k });
  }
  planCache.set(B, { key, plan });
  return plan;
}
/** Share (0..1) of a box's hops that have landed by `local`. */
export function jumpsLanded(plan, box, local) {
  let n = 0, all = 0;
  for (const j of plan) if (j.box === box) { all++; if (local >= j.t0 + JUMP_FLIGHT) n++; }
  return all ? n / all : 0;
}
export function lightJumps(ctx, R, T, local, plan, { alpha = 1, color = 'gold' } = {}) {
  if (!T || alpha <= 0) return;
  const H = R.H;
  additive(ctx, 1, () => {
    for (const j of plan) {
      const age = local - j.t0;
      if (age < 0 || age > JUMP_FLIGHT + 0.6) continue;
      const P1 = R.at(j.box, j.u, 0);
      if (!P1) continue;
      const side = Math.sign(P1[0] - T.axis(j.v)[0]) || 1;
      const P0 = T.edge(side, j.v);
      const at = (k) => { const e = easeInOutSine(k); return [P0[0] + (P1[0] - P0[0]) * e, P0[1] + (P1[1] - P0[1]) * e - 4 * k * (1 - k) * 0.22 * H]; };
      if (age <= JUMP_FLIGHT) {
        const k = age / JUMP_FLIGHT;
        for (let s = 4; s >= 0; s--) glow(ctx, R, at(Math.max(0, k - s * 0.035)), H * (0.016 - s * 0.0025), s ? color : 'snow', alpha * (1 - s * 0.18));
      } else {
        // the landing: a soft bloom on the box edge
        const a = (age - JUMP_FLIGHT) / 0.6;
        glow(ctx, R, P1, H * (0.03 + 0.05 * a), color, alpha * (1 - a) ** 2, 0.2);
      }
    }
  });
}

// ---------- drop: baubles burst out and orbit the tree in 3D ----------
const BAUBLE_COLORS = ['cranberry', 'gold', 'ice', 'pine', 'rose', 'plum'];
export const BAUBLES = 12;
/**
 * Bauble i at `local`: { P (stage px), z (-1 back … 1 front), r, color, a } or null. They burst out at `out`, orbit
 * on the beat clock (`spin` = beat-warped seconds since `out`), slow to a hang after `hangAfter` s of spin, and fly
 * home one per beat from `home` (B = beat grid).
 */
function bauble(i, T, H, local, spin, { out, home, B, hangAfter = 9 }) {
  if (local < out) return null;
  const v = 0.2 + 0.62 * (i / (BAUBLES - 1)) + 0.04 * (rand(i + 0.1) - 0.5);
  const rf = 1.3 + 0.5 * rand(i + 0.2), phase = i * 2.39996;
  const k = clamp((local - out) / 0.9), burst = easeOutBack(k);
  const theta = phase + 0.9 * Math.min(spin, hangAfter) + 0.25 * Math.max(0, spin - hangAfter);
  const [ax, ay] = T.axis(v), hw = T.halfAt(v) + 0.06 * H;
  const rad = hw * (0.25 + (rf - 0.25) * burst);
  const z = Math.cos(theta);
  let P = [ax + rad * Math.sin(theta), ay + 0.04 * H * z - 0.012 * H * Math.sin(spin * 1.7 + i)];
  let r = H * 0.021 * (1 + 0.22 * z), a = 0.62 + 0.38 * (z + 1) / 2;
  const th = home == null ? Infinity : B.time(B.at(home).n + i);
  if (local >= th) {
    // the flight home: from where it was to the cone's surface, shrinking into the branches
    const f = clamp((local - th) / 0.55);
    if (f >= 1) return null;
    const e = easeOutCubic(f), Q = [ax + hw * 0.4 * Math.sin(theta), ay];
    P = [P[0] + (Q[0] - P[0]) * e, P[1] + (Q[1] - P[1]) * e - 0.06 * H * Math.sin(Math.PI * f)];
    r *= 1 - 0.6 * e; a *= 1 - f * f;
  }
  return { P, z, r, a, color: BAUBLE_COLORS[i % BAUBLE_COLORS.length], i };
}
/** Draws the baubles, back to front. `front` = only those in front of the cone (the tree zone draws just those). */
export function baubles(ctx, R, T, local, { out, home = null, B, spin = 0, twinkle = 0, alpha = 1, front = false } = {}) {
  if (!T || alpha <= 0 || local < out) return;
  const list = [];
  for (let i = 0; i < BAUBLES; i++) {
    const b = bauble(i, T, R.H, local, spin, { out, home, B });
    if (b && (!front || b.z > 0.05)) list.push(b);
  }
  list.sort((p, q) => p.z - q.z);
  const beatN = B.at(local).n;
  additive(ctx, 1, () => {
    for (const b of list) {
      // each beat lights a third of them a little brighter, so they twinkle round the tree in turn
      const tw = 0.8 + 0.2 * twinkle * ((b.i + beatN) % 3 === 0 ? 1 : 0.3);
      const a = alpha * b.a * tw;
      if (!PERF.spills) glow(ctx, R, b.P, b.r * 2.4, b.color, a * 0.6, 0.15);
      glow(ctx, R, b.P, b.r * 1.25, b.color, a, 0.55);
      glow(ctx, R, [b.P[0] - b.r * 0.35, b.P[1] - b.r * 0.4], b.r * 0.5, 'snow', a * 0.9, 0.4);
    }
    // the burst itself: a shell of sparks from the cone on the downbeat
    const age = local - out;
    if (age < 1) {
      for (let i = 0; i < 24; i++) {
        const v = 0.15 + 0.75 * rand(i + 0.6), ang = rand(i + 0.8) * TAU, d = T.halfAt(v) + 0.25 * R.H * easeOutCubic(age);
        const [ax, ay] = T.axis(v);
        glow(ctx, R, [ax + Math.cos(ang) * d, ay + Math.sin(ang) * d * 0.6], R.H * 0.008, i % 2 ? 'snow' : 'gold', alpha * (1 - age) ** 2);
      }
    }
  });
}

// ---------- drop: light ribbons shoot from the tree to the boxes ----------
/** Two ribbons of light from the tree to the box tops, `local - t0` s after they leave (on the wall). */
export function ribbonShots(ctx, R, T, local, { t0, colors = ['gold', 'rose'], alpha = 1 } = {}) {
  const age = local - t0;
  if (!T || alpha <= 0 || age < 0 || age > 2) return;
  const H = R.H;
  const targets = [['box1', 0.5, 0], ['box2', 0.85, 0]];
  ctx.lineCap = 'round';
  additive(ctx, 1, () => {
    targets.forEach(([id, u, v], n) => {
      const P1 = R.at(id, u, v);
      if (!P1) return;
      const P0 = T.edge(Math.sign(P1[0] - T.axis(0.4)[0]) || 1, 0.35 + 0.25 * n);
      const C = [(P0[0] + P1[0]) / 2, Math.min(P0[1], P1[1]) - 0.3 * H];
      const head = easeOutCubic(clamp(age / 0.5)), tail = easeInOutSine(clamp((age - 0.3) / 0.9));
      if (head - tail < 0.01) return;
      const pt = (s, off) => {
        const x = (1 - s) ** 2 * P0[0] + 2 * (1 - s) * s * C[0] + s * s * P1[0];
        const y = (1 - s) ** 2 * P0[1] + 2 * (1 - s) * s * C[1] + s * s * P1[1];
        return [x, y + off * Math.sin(s * 14 - age * 10 + n)];
      };
      for (const [sgn, c] of [[1, colors[n % colors.length]], [-1, 'snow']]) {
        const pts = [];
        for (let k = 0; k <= 24; k++) pts.push(pt(tail + (head - tail) * (k / 24), sgn * 0.012 * H));
        path(ctx, R, pts);
        ctx.globalAlpha = alpha * (1 - clamp((age - 1.3) / 0.7));
        ctx.strokeStyle = rgba(c, 0.35); ctx.lineWidth = Math.max(2, 0.018 * H * R.ky); ctx.stroke();
        ctx.strokeStyle = rgba(c, 0.95); ctx.lineWidth = Math.max(1.5, 0.006 * H * R.ky); ctx.stroke();
      }
      glow(ctx, R, pt(head, 0), H * 0.03, 'snow', alpha * (1 - clamp((age - 0.5) / 0.4)));
    });
  });
}
/**
 * The ribbon wrapping a box face (drawn in the face's own canvas): two diagonal bands that draw on from the top
 * corner where the shot landed, then glow softly; `p` 0..1 draw-on, `level` hold brightness.
 */
export function ribbonWrap(ctx, w, h, p, { color = 'gold', level = 0.6, alpha = 1, shimmer = 0, side = false } = {}) {
  if (p <= 0 || alpha <= 0) return;
  const bands = side ? [[[0, 0.15], [1, 0.75]]] : [[[0.15, 0], [1, 0.85]], [[0.85, 0], [0, 0.85]]];
  ctx.lineCap = 'round';
  additive(ctx, alpha, () => {
    for (const [[x0, y0], [x1, y1]] of bands) {
      const k = clamp(p);
      const ax = x0 * w, ay = y0 * h, bx = (x0 + (x1 - x0) * k) * w, by = (y0 + (y1 - y0) * k) * h;
      ctx.globalAlpha = alpha * (k < 1 ? 1 : level);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
      ctx.strokeStyle = rgba(color, 0.35); ctx.lineWidth = Math.min(w, h) * 0.13; ctx.stroke();
      ctx.strokeStyle = rgba(color, 0.9); ctx.lineWidth = Math.min(w, h) * 0.05; ctx.stroke();
      ctx.strokeStyle = rgba('snow', 0.8); ctx.lineWidth = Math.min(w, h) * 0.012; ctx.stroke();
      // a highlight sliding along the band
      const s = k < 1 ? k : (shimmer % 1);
      ctx.globalAlpha = alpha * (k < 1 ? 1 : 0.7 * level);
      dot(ctx, glowSprite('snow', 0.3), (x0 + (x1 - x0) * s) * w, (y0 + (y1 - y0) * s) * h, Math.min(w, h) * 0.1);
    }
  });
}

// ---------- spiral: a flock of light doves ----------
export const DOVES = 9;
const DOVE_FLIGHT = 9.5, DOVE_GAP = 0.2;
/** Catmull-Rom through stage points; s 0..1 over the whole path. */
function spline(pts, s) {
  const n = pts.length - 1, f = clamp(s) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  const c = (a, b, cc, d) => 0.5 * (2 * b + (-a + cc) * k + (2 * a - 5 * b + 4 * cc - d) * k * k + (-a + 3 * b - 3 * cc + d) * k * k * k);
  return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
}
/** Where dove i lands: six along the top box's top edge, three on the bottom box's exposed shoulder. */
function perchOf(R, i) {
  return i < 6 ? R.at('box1', 0.12 + 0.76 * (i / 5), 0) : R.at('box2', 0.8 + 0.08 * (i - 6), 0);
}
/** The common route (stage px): off the tip, a loop across the wall, round the corner onto the side wall, back. */
function doveRoute(R, T) {
  const w = (u, v) => R.at('wall', u, v), s = (u, v) => R.at('rightStrip', u, v);
  const pts = [T.tip, [T.tip[0], T.tip[1] - 0.12 * R.H], w(0.2, 0.12), w(0.1, 0.35), w(0.22, 0.52), w(0.42, 0.3), w(0.68, 0.1), w(0.9, 0.16)];
  const strip = [s(0.5, 0.12), s(0.62, 0.38), s(0.4, 0.62)].filter(Boolean);
  return [...pts, ...strip].filter(Boolean);
}
/**
 * The flock: lifts off at `t0`, flies the route in a loose V, lands on the box tops, perches; at `leave` they lift
 * again and fly into the star (`star` stage px), gone by `gone`. `zone` 'tree' draws only the first seconds (lift-off).
 */
export function doveFlock(ctx, R, T, local, { t0, leave = Infinity, gone = Infinity, star = null, alpha = 1, color = 'snow' } = {}) {
  if (!T || alpha <= 0 || local < t0 || local > gone) return;
  const route = doveRoute(R, T), H = R.H;
  additive(ctx, 1, () => {
    for (let i = 0; i < DOVES; i++) {
      const start = t0 + i * DOVE_GAP, perch = perchOf(R, i);
      if (local < start || !perch) continue;
      const pts = [...route, [perch[0], perch[1] - 0.25 * H], [perch[0], perch[1] - 0.02 * H]];
      const s = clamp((local - start) / DOVE_FLIGHT), e = 0.4 * s + 0.6 * easeInOutSine(s);
      const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.035 * H * Math.sin(Math.PI * Math.min(1, e * 1.15));
      const pos = (q) => { const a = spline(pts, q), b = spline(pts, Math.min(1, q + 0.004)); const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] - (b[1] - a[1]) / d * off, a[1] + (b[0] - a[0]) / d * off, (b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
      let [x, y, dx, dy] = pos(e), flap, fade = Math.min(1, (local - start) / 0.3);
      if (s >= 1) { dx = i % 2 ? 1 : -1; dy = 0; flap = -0.85 + 0.1 * Math.sin(local * 2 + i); y += 0.004 * H * Math.sin(local * 1.4 + i); }
      else flap = Math.sin(local * TAU * 2.6 + i * 1.3);
      if (local > leave && star) {
        // the rush: they lift off the boxes together and stream into the star
        const k = clamp((local - leave - i * 0.08) / Math.max(0.3, gone - leave - 0.4)), ek = k * k;
        const c = [(x + star[0]) / 2, Math.min(y, star[1]) - 0.15 * H];
        const nx = (1 - ek) ** 2 * x + 2 * (1 - ek) * ek * c[0] + ek * ek * star[0];
        const ny = (1 - ek) ** 2 * y + 2 * (1 - ek) * ek * c[1] + ek * ek * star[1];
        dx = nx - x; dy = ny - y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        x = nx; y = ny; flap = Math.sin(local * TAU * 3.2 + i); fade *= 1 - ek * ek;
      }
      if (s < 1 && !PERF.spills) for (let k = 1; k <= 4; k++) { const [tx, ty] = pos(Math.max(0, e - k * 0.006)); glow(ctx, R, [tx, ty], H * (0.009 - k * 0.0013), 'gold', alpha * fade * (0.6 - k * 0.12)); }
      dove(ctx, R, x, y, dx, dy, flap, H * 0.075, color, alpha * fade);
    }
  });
}
/** One dove (stage px), heading (dx, dy), wing beat `flap` (-1 down … 1 up), wingspan ≈ S. */
function dove(ctx, R, x, y, dx, dy, flap, S, color, a) {
  if (a <= 0.003) return;
  // keep the back up: a dove flying left is mirrored, not flown upside down
  const flip = dx < 0 ? -1 : 1;
  const fx = dx * flip, fy = dy * flip;
  const P = ([u, v]) => [x + (u * fx - v * fy) * S * flip, y + (u * fy + v * fx) * S];
  const body = [[0.5, -0.02], [0.46, -0.09], [0.36, -0.11], [0.26, -0.07], [0.05, -0.1], [-0.25, -0.07], [-0.5, -0.14],
    [-0.62, -0.1], [-0.58, 0.03], [-0.3, 0.08], [0.05, 0.1], [0.3, 0.06], [0.42, 0.03]];
  // a broad wing: leading edge curving out to the tip, then a scalloped trailing edge of flight feathers
  const wing = (f, back) => {
    const tip = [-0.12 - back + 0.06 * Math.abs(f), -0.08 - 0.62 * f], root0 = [0.18 - back, -0.05], root1 = [-0.26 - back, -0.05];
    const pts = [root0];
    for (let k = 1; k <= 4; k++) { const q = k / 4; pts.push([root0[0] + (tip[0] - root0[0]) * q + 0.1 * Math.sin(Math.PI * q), root0[1] + (tip[1] - root0[1]) * q]); }
    for (let k = 1; k <= 5; k++) { const q = k / 5, zig = k % 2 ? 0.05 : 0; pts.push([tip[0] + (root1[0] - tip[0]) * q - zig, tip[1] + (root1[1] - tip[1]) * q + zig * Math.sign(f || 1)]); }
    return pts;
  };
  glow(ctx, R, [x, y], S * 0.55, 'gold', a * 0.55, 0.12);
  ctx.globalAlpha = a * 0.5;
  path(ctx, R, wing(flap * 0.8 - 0.15, 0.1).map(P), true); ctx.fillStyle = rgba('ice', 0.85); ctx.fill();
  ctx.globalAlpha = a;
  path(ctx, R, body.map(P), true); ctx.fillStyle = rgba(color, 0.95); ctx.fill();
  path(ctx, R, wing(flap, 0).map(P), true); ctx.fillStyle = rgba(color, 0.92); ctx.fill();
  glow(ctx, R, P([0.42, -0.01]), S * 0.1, 'snow', a, 0.5);
}

// ---------- star-glow: a ring of snowflakes from the star ----------
/** Rings of snowflakes released from `at` (stage px) at each time in `times`, spreading out and drifting down. */
export function flakeRings(ctx, R, local, { at, times, n = 20, alpha = 1, life = 14 } = {}) {
  if (!at || alpha <= 0) return;
  const H = R.H;
  ctx.lineCap = 'round';
  additive(ctx, 1, () => {
    times.forEach((t0, ring) => {
      if (ring && PERF.spills) return;
      const age = local - t0;
      if (age < 0 || age > life) return;
      const m = ring ? Math.round(n * 0.6) : n;
      for (let i = 0; i < m; i++) {
        const k = ring * 100 + i, ang = (i / m) * TAU + ring * 0.4 + 0.15 * rand(k + 0.1);
        const v = (0.35 + 0.45 * rand(k + 0.2)) * H, tau = 1.3, d = v * tau * (1 - Math.exp(-age / tau));
        const x = at[0] + Math.cos(ang) * d + 0.03 * H * Math.sin(age * 0.9 + k);
        const y = at[1] + Math.sin(ang) * d * 0.8 + 0.045 * H * age;
        const fade = Math.min(1, age / 0.3) * clamp((life - age) / 3);
        flake(ctx, R, x, y, H * (0.016 + 0.01 * rand(k + 0.3)), age * 0.4 * (rand(k) - 0.5) + k, alpha * fade);
      }
    });
  });
}
function flake(ctx, R, x, y, s, rot, a) {
  if (a <= 0.003) return;
  glow(ctx, R, [x, y], s * 1.4, 'ice', a * 0.5, 0.2);
  ctx.globalAlpha = a;
  ctx.strokeStyle = rgba('snow', 0.9);
  ctx.lineWidth = Math.max(1, s * 0.12 * R.ky);
  ctx.beginPath();
  for (let j = 0; j < 6; j++) {
    const c = Math.cos(rot + j * TAU / 6), sn = Math.sin(rot + j * TAU / 6);
    const seg = (u0, v0, u1, v1) => {
      const p = R.map(x + (u0 * c - v0 * sn) * s, y + (u0 * sn + v0 * c) * s), q = R.map(x + (u1 * c - v1 * sn) * s, y + (u1 * sn + v1 * c) * s);
      if (p && q) { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
    };
    seg(0, 0, 1, 0); seg(0.55, 0, 0.8, 0.22); seg(0.55, 0, 0.8, -0.22);
  }
  ctx.stroke();
}

// ---------- s01: the first snow settles on the box tops and the floor line ----------
/** A lumpy drift of snow sitting on the top edges of the boxes and the floor line; `depth` 0..1 grows it. */
export function snowSettle(ctx, R, local, { depth = 1, alpha = 1 } = {}) {
  if (depth <= 0 || alpha <= 0) return;
  const H = R.H;
  const edges = [['box1', 0, 0, 1, 0, 1], ['box1Side', 0, 0, 1, 0, 1], ['box2', 0, 0, 1, 0, 2], ['box2Side', 0, 0, 1, 0, 2]];
  const floor = R.at('stage', 0, 0) ? ['stage', 0, 0, 1, 0, 3] : ['wall', 0, 0.995, 1, 0.995, 3];
  additive(ctx, 1, () => {
    for (const [id, u0, v0, u1, v1, seed] of [...edges, floor]) {
      if (!R.at(id, u0, v0)) continue;
      const N = id === floor[0] ? 60 : 16, top = [], base = [];
      for (let k = 0; k <= N; k++) {
        const s = k / N, P = R.at(id, u0 + (u1 - u0) * s, v0 + (v1 - v0) * s);
        if (!P) continue;
        const lump = 0.7 + 0.3 * Math.sin(s * 23 + seed * 5) * Math.sin(s * 7 + seed);
        const th = depth * H * 0.02 * lump * Math.sin(Math.PI * s) ** 0.25 * (id === floor[0] ? 1.4 : 1);
        base.push(P); top.push([P[0], P[1] - th]);
      }
      if (top.length < 2) continue;
      path(ctx, R, [...top, ...base.reverse()], true);
      ctx.globalAlpha = alpha * 0.7; ctx.fillStyle = rgba('snow', 0.55); ctx.fill();
      path(ctx, R, top);
      ctx.globalAlpha = alpha * 0.8; ctx.strokeStyle = rgba('snow', 0.85); ctx.lineWidth = Math.max(1.5, 0.004 * H * R.ky); ctx.stroke();
      // glints that catch the light
      for (let g = 0; g < top.length; g += 3) {
        const tw = Math.sin(local * (1.3 + rand(seed * 50 + g)) + g * 1.7);
        if (tw > 0.6) glow(ctx, R, top[g], H * 0.006, 'snow', alpha * (tw - 0.6) * 2.2, 0.5);
      }
    }
  });
}
