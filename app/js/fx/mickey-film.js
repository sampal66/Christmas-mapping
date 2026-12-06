// s05 (WP-21, owner 2026-12-06: "Mickey as a sheet of stars looks bad"): Mickey as a **1928 cartoon on an old film
// screen**. A small projected screen flickers on, and the *Steamboat Willie* Mickey (public-domain 1928 design only:
// round ears, pie-cut eyes, long snout, bare hands with no gloves, shorts with two buttons, rubber-hose limbs, thin
// tail, black and white) whistles, winds up and points at the sky. One bright star leaves his fingertip and rises out
// of the frame into the real night sky (the lead-in to s06), then the screen irises shut.
//
// Drawn in code (AI image/video tools refuse Mickey, WP-04b). Projection rules (DESIGN_SYSTEM §02/§05): the film's
// "black" is a lifted charcoal with a cream rim so it never reads as a hole in the wall; the screen is warm grey, not
// white; no flicker (a slow ≤ 1.5 % lamp breath) and the pose steps at 12 fps for the period feel while everything stays
// time-based. Timing is unchanged from the swarm version, so the pets' look-ups in s05 still follow his point.
import { TAU, rand, clamp, lerp, easeInOutSine, easeOutBack, glowSprite, dot, additive } from './util.js';

export const MICKEY_TIMING = { frame: 0, on: 0.9, enter: 1.6, form: 2.4, anticipate: 7.6, point: 8.4, trail: 9.0, fade: 12.5, end: 15 };

// ---------- poses (figure units, y down, ≈ 2 units tall, he faces right) ----------
const WHISTLE = {
  head: [0.02, -0.5], tilt: 0.1,
  elbowL: [-0.36, 0.05], handL: [-0.2, 0.2],               // hands on hips
  elbowR: [0.34, 0.05], handR: [0.2, 0.2],
  footL: [-0.24, 0.86], footR: [0.26, 0.86],
  finger: 0,
};
const ANTICIPATE = {                                        // a little crouch and wind-up before the point
  ...WHISTLE, head: [-0.02, -0.44], tilt: 0.28, elbowR: [0.4, 0.14], handR: [0.28, 0.32], footL: [-0.26, 0.86], footR: [0.28, 0.86],
};
const POINT = {
  head: [0.06, -0.54], tilt: -0.34,                         // looking up at the sky
  elbowL: [-0.36, 0.05], handL: [-0.2, 0.2],
  elbowR: [0.5, -0.2], handR: [0.7, -0.62],                 // arm raised high, clear of the head
  footL: [-0.22, 0.86], footR: [0.3, 0.84],
  finger: 1,
};

function blend(a, b, k) {
  const o = {};
  for (const key of Object.keys(a)) {
    const va = a[key], vb = b[key];
    o[key] = Array.isArray(va) ? [lerp(va[0], vb[0], k), lerp(va[1], vb[1], k)] : lerp(va, vb, k);
  }
  return o;
}

function poseAt(age, T) {
  let p;
  if (age < T.anticipate) p = WHISTLE;
  else if (age < T.point) p = blend(WHISTLE, ANTICIPATE, easeInOutSine((age - T.anticipate) / (T.point - T.anticipate)));
  else p = blend(ANTICIPATE, POINT, clamp(easeOutBack(clamp((age - T.point) / 0.7))));
  // Whistling: the whole body bounces on the beat of the tune and a foot taps (rubber-hose bounce, 2 per second).
  const bob = 1 - clamp((age - T.anticipate) / 0.5);
  if (bob > 0) {
    const s = Math.sin(age * TAU), up = Math.abs(s) * 0.035 * bob;
    const lift = (q) => [q[0], q[1] - up];
    p = { ...p, head: [p.head[0] + 0.03 * s * bob, p.head[1] - up * 1.4], tilt: p.tilt + 0.12 * s * bob,
      elbowL: lift(p.elbowL), elbowR: lift(p.elbowR), handL: lift(p.handL), handR: lift(p.handR),
      footR: [p.footR[0], p.footR[1] - 0.07 * Math.max(0, Math.sin(age * TAU * 2)) * bob] };
  }
  return p;
}

// Film colours: a warm grey-scale (old print on a sepia-tinted screen). INK is lifted, never black.
const SCREEN = [222, 214, 196], INK = [46, 44, 48], MID = [128, 122, 114], CREAM = [242, 233, 210];
const col = (c, k = 1, a = 1) => `rgba(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)},${a})`;

/** The figure in figure units (the caller sets the transform). `ink`/`face` are CSS colours for this film frame. */
function drawFigure(ctx, p, age, T, c) {
  const { ink, mid, face, rim, lw } = c;
  const fillRim = (path) => { ctx.fillStyle = ink; ctx.fill(path); ctx.strokeStyle = rim; ctx.lineWidth = lw; ctx.stroke(path); };
  const hose = (a, m, b, wd) => {              // rubber-hose limb: one smooth thick curve, round ends
    ctx.lineCap = 'round';
    ctx.strokeStyle = rim; ctx.lineWidth = wd + 2 * lw;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(m[0], m[1], b[0], b[1]); ctx.stroke();
    ctx.strokeStyle = ink; ctx.lineWidth = wd;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(m[0], m[1], b[0], b[1]); ctx.stroke();
  };
  const ell = (x, y, rx, ry, rot = 0) => { const q = new Path2D(); q.ellipse(x, y, rx, ry, rot, 0, TAU); return q; };

  // tail: thin, curling out behind
  hose([-0.18, 0.3], [-0.55, 0.42], [-0.62, 0.14], 0.03);
  // legs (thin hoses) and big shoes
  const hipL = [-0.1, 0.42], hipR = [0.1, 0.42];
  hose(hipL, [-0.2, 0.64], p.footL, 0.07);
  hose(hipR, [0.2, 0.64], p.footR, 0.07);
  for (const [f, d] of [[p.footL, -1], [p.footR, 1]]) {
    const s = ell(f[0] + 0.07 * d + 0.04, f[1] + 0.03, 0.17, 0.085);
    ctx.fillStyle = mid; ctx.fill(s); ctx.strokeStyle = rim; ctx.lineWidth = lw; ctx.stroke(s);
  }
  // body: pear-shaped torso, shorts with two buttons
  fillRim(ell(0, 0.08, 0.2, 0.24));
  const sh = new Path2D();
  sh.moveTo(-0.22, 0.16); sh.quadraticCurveTo(-0.27, 0.46, -0.16, 0.48); sh.lineTo(0.16, 0.48);
  sh.quadraticCurveTo(0.27, 0.46, 0.22, 0.16); sh.quadraticCurveTo(0, 0.24, -0.22, 0.16); sh.closePath();
  ctx.fillStyle = mid; ctx.fill(sh); ctx.strokeStyle = rim; ctx.lineWidth = lw; ctx.stroke(sh);
  ctx.fillStyle = face;
  for (const bx of [-0.07, 0.09]) { ctx.beginPath(); ctx.ellipse(bx, 0.3, 0.035, 0.045, 0, 0, TAU); ctx.fill(); }
  // arms: shoulder → elbow → bare hand (no gloves in 1928)
  const shL = [-0.13, -0.08], shR = [0.13, -0.08];
  hose(shL, p.elbowL, p.handL, 0.06);
  hose(shR, p.elbowR, p.handR, 0.06);
  fillRim(ell(p.handL[0], p.handL[1], 0.06, 0.055));
  fillRim(ell(p.handR[0], p.handR[1], 0.06, 0.055));
  if (p.finger > 0.05) {                       // the pointing finger grows out of the raised hand
    const dx = p.handR[0] - p.elbowR[0], dy = p.handR[1] - p.elbowR[1], m = Math.hypot(dx, dy) || 1;
    const f = [p.handR[0] + (dx / m) * 0.13 * p.finger, p.handR[1] + (dy / m) * 0.13 * p.finger];
    hose(p.handR, p.handR, f, 0.035);
  }

  // head (rotates with the tilt; the ears stay round and on top, as in 1928)
  ctx.save();
  ctx.translate(p.head[0], p.head[1]); ctx.rotate(p.tilt);
  for (const [ex, ey] of [[-0.24, -0.27], [0.18, -0.31]]) fillRim(ell(ex, ey, 0.16, 0.16));
  fillRim(ell(0, 0, 0.27, 0.26));
  // the face: a cream mask over the front of the head and a long snout pointing right
  const fc = new Path2D();
  fc.moveTo(0.02, -0.17);
  fc.bezierCurveTo(0.14, -0.22, 0.24, -0.12, 0.25, -0.02);
  fc.bezierCurveTo(0.33, 0.0, 0.46, -0.02, 0.5, 0.05);
  fc.bezierCurveTo(0.52, 0.14, 0.36, 0.2, 0.2, 0.2);
  fc.bezierCurveTo(0.06, 0.22, -0.06, 0.12, -0.04, 0.0);
  fc.bezierCurveTo(-0.08, -0.08, -0.04, -0.15, 0.02, -0.17);
  fc.closePath();
  ctx.fillStyle = face; ctx.fill(fc);
  // nose at the snout tip
  ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(0.5, 0.04, 0.055, 0.042, -0.2, 0, TAU); ctx.fill();
  // pie-cut eyes: tall black ovals with a wedge cut out
  for (const [ex, cut] of [[0.06, 0.6], [0.17, 0.6]]) {
    const ey = -0.06, rx = 0.035, ry = 0.075;
    ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = face; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.ellipse(ex, ey, rx * 1.05, ry * 1.05, 0, -cut - 0.35, -cut + 0.35); ctx.closePath(); ctx.fill();
  }
  // mouth: a round "o" while whistling, a wide smile once he points
  const whistling = age < T.anticipate + 0.2;
  ctx.strokeStyle = ink; ctx.lineWidth = 0.022; ctx.lineCap = 'round';
  ctx.beginPath();
  if (whistling) ctx.ellipse(0.34, 0.13, 0.03, 0.035, 0, 0, TAU);
  else { ctx.moveTo(0.16, 0.1); ctx.quadraticCurveTo(0.3, 0.2, 0.44, 0.1); }
  ctx.stroke();
  ctx.restore();
  return { mouth: [p.head[0] + 0.34, p.head[1] + 0.12], hand: p.handR };
}

/** A whistled note in the film's ink: an oval head, a stem and (for `flag`) a flag. */
function note(ctx, x, y, s, a, flag, ink) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineWidth = s * 0.12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.32, s * 0.22, -0.4, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + s * 0.28, y); ctx.lineTo(x + s * 0.28, y - s * 1.2);
  if (flag) ctx.quadraticCurveTo(x + s * 0.7, y - s * 0.9, x + s * 0.6, y - s * 0.55);
  ctx.stroke(); ctx.restore();
}

/**
 * Draw the film-screen Mickey. age: seconds since `mickey-in`. opts: x, y (screen centre on the zone, 0..1), size
 * (share of min(w, h)), alpha, timing (override MICKEY_TIMING).
 */
export function mickeyFilm(ctx, w, h, t, age, opts = {}) {
  const T = { ...MICKEY_TIMING, ...(opts.timing || {}) };
  const { x = 0.5, y = 0.6, size = 0.2, alpha = 1 } = opts;
  if (age < 0 || age > T.end || alpha <= 0.01) return;
  const S = Math.min(w, h) * size;
  const SW = 2.3 * S, SH = 1.8 * S;
  // keep the whole screen (and its frame) inside the zone: a cut-off film edge looks like a mistake on the wall
  const cx = clamp(x * w, SW / 2 + 0.03 * w, w - SW / 2 - 0.03 * w), cy = clamp(y * h, SH / 2 + 0.03 * h, h - SH / 2 - 0.03 * h);
  const frame = Math.floor(age * 12);                         // the projector's 12 fps film frame
  const fa = frame / 12;

  // The screen opens as an iris from its centre (on), and shuts the same way (fade → end); never a hard cut.
  const open = easeInOutSine(clamp((age - T.frame) / T.on)), shut = easeInOutSine(clamp((age - T.fade) / (T.end - T.fade - 0.6)));
  const iris = open * (1 - shut);
  if (iris <= 0.005) return;
  // a film-gate wobble per film frame (tiny)
  // DESIGN_SYSTEM §05: no flicker on Mickey's film, only a slow lamp breath (≤ 1.5 %), never per frame
  const flick = 0.985 + 0.015 * Math.sin(age * 1.1) * Math.sin(age * 0.7);
  const wob = (rand(frame * 7.1) - 0.5) * S * 0.008;
  const k = flick * (0.75 + 0.25 * open);                    // the lamp warms up as it opens

  ctx.save();
  ctx.globalAlpha = alpha;
  // a soft halo of spill light round the screen, then the screen itself inside a sepia frame
  const halo = ctx.createRadialGradient(cx, cy, SH * 0.4, cx, cy, SW * 0.9);
  halo.addColorStop(0, col(SCREEN, 0.18 * k, 0.5 * iris)); halo.addColorStop(1, col(SCREEN, 0, 0));
  ctx.fillStyle = halo; ctx.fillRect(cx - SW, cy - SW, 2 * SW, 2 * SW);

  ctx.beginPath();
  const R = Math.hypot(SW, SH) * 0.5 * iris;
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.clip();
  ctx.beginPath(); ctx.roundRect(cx - SW / 2, cy - SH / 2, SW, SH, S * 0.08); ctx.clip();
  // the print: warm grey with a vignette (old lens), slightly brighter at the centre
  const g = ctx.createRadialGradient(cx, cy - SH * 0.1, SH * 0.1, cx, cy, SW * 0.62);
  g.addColorStop(0, col(SCREEN, 0.86 * k)); g.addColorStop(0.7, col(SCREEN, 0.7 * k)); g.addColorStop(1, col(SCREEN, 0.34 * k));
  ctx.fillStyle = g; ctx.fillRect(cx - SW / 2, cy - SH / 2, SW, SH);

  // Mickey walks in from the left on his first steps, then stands and whistles.
  const enter = easeInOutSine(clamp((fa - T.enter) / (T.form - T.enter)));
  if (fa >= T.enter) {
    const u = SH * 0.42;                                     // figure unit → px (he is ≈ 0.84 screen heights tall)
    const walk = (1 - enter) * SW * 0.7;
    const step = enter < 1 ? Math.abs(Math.sin(fa * TAU * 1.5)) * 0.04 : 0;
    const pose = poseAt(fa, T);
    ctx.save();
    ctx.translate(cx - SW * 0.08 - walk, cy + SH * 0.06 + wob - step * u);
    ctx.scale(u, u);
    const colours = { ink: col(INK, k), mid: col(MID, k), face: col(CREAM, 0.95 * k), rim: col(CREAM, 0.55 * k, 0.8), lw: 0.018 };
    const A = drawFigure(ctx, pose, fa, T, colours);
    ctx.restore();
    // whistled notes float up from his mouth (in the film's ink)
    const na = clamp((fa - T.form) / 0.6) * (1 - clamp((fa - T.anticipate) / 0.6));
    if (na > 0.01) {
      const mx = cx - SW * 0.08 + A.mouth[0] * u, my = cy + SH * 0.06 + A.mouth[1] * u;
      for (let j = 0; j < 3; j++) {
        const a = (fa * 0.8 + j / 3) % 1;
        note(ctx, mx + S * (0.12 + 0.45 * a) + Math.sin(a * 6 + j) * S * 0.04, my - S * 0.75 * a, S * 0.11, Math.sin(a * Math.PI) * na, j % 2, col(INK, k));
      }
    }
  }
  // dust and hairs: a few dark specks per film frame, a scratch now and then
  ctx.fillStyle = col(INK, 0.9, 0.5);
  for (let j = 0; j < 3; j++) {
    if (rand(frame * 13 + j) > 0.55) continue;
    ctx.beginPath(); ctx.arc(cx + (rand(frame * 5 + j) - 0.5) * SW, cy + (rand(frame * 11 + j) - 0.5) * SH, S * 0.006 * (1 + rand(frame + j)), 0, TAU); ctx.fill();
  }
  if (rand(frame * 2.7) < 0.25) {
    ctx.strokeStyle = col(SCREEN, 1.05, 0.25); ctx.lineWidth = Math.max(1, S * 0.004);
    const sx = cx + (rand(frame * 4.4) - 0.5) * SW;
    ctx.beginPath(); ctx.moveTo(sx, cy - SH / 2); ctx.lineTo(sx + S * 0.01, cy + SH / 2); ctx.stroke();
  }
  ctx.restore();

  // the frame round the screen (old cinema: a thin sepia moulding), drawn outside the clip
  if (iris > 0.98) {
    ctx.save(); ctx.globalAlpha = alpha * (1 - shut);
    ctx.strokeStyle = 'rgba(233,211,168,0.55)'; ctx.lineWidth = Math.max(3, S * 0.025);
    ctx.beginPath(); ctx.roundRect(cx - SW / 2 - S * 0.03, cy - SH / 2 - S * 0.03, SW + S * 0.06, SH + S * 0.06, S * 0.1); ctx.stroke();
    ctx.restore();
  }

  // The star: once he points, one bright star leaves his fingertip and rises out of the film into the night sky.
  const tr = age - T.trail;
  if (tr > 0) {
    const u = SH * 0.42;
    const pose = poseAt(T.point + 1.5, T);
    const dx = pose.handR[0] - pose.elbowR[0], dy = pose.handR[1] - pose.elbowR[1], m = Math.hypot(dx, dy) || 1;
    const tip = [cx - SW * 0.08 + (pose.handR[0] + (dx / m) * 0.15) * u, cy + SH * 0.06 + (pose.handR[1] + (dy / m) * 0.15) * u];
    const e = easeInOutSine(clamp(tr / 3.6));
    const sx = tip[0] + e * S * 0.5, sy = lerp(tip[1], Math.max(h * 0.06, tip[1] - h * 0.6), e);
    const a = alpha * clamp(tr / 0.4) * (1 - 0.35 * clamp((tr - 3.6) / 2));
    additive(ctx, a, () => {
      const r = Math.max(4, S * 0.05);
      // a short sparkling tail behind it
      const sp = glowSprite('snow', 0.3);
      for (let j = 1; j <= 8; j++) {
        const q = clamp(e - j * 0.025);
        const qx = tip[0] + q * S * 0.5, qy = lerp(tip[1], Math.max(h * 0.06, tip[1] - h * 0.6), q);
        ctx.globalAlpha = a * (1 - j / 9) * 0.6;
        dot(ctx, sp, qx + Math.sin(j * 2.1 + t * 3) * r * 0.3, qy, r * (1 - j / 10));
      }
      ctx.globalAlpha = a;
      dot(ctx, glowSprite('gold', 0.22), sx, sy, r * 3.2);
      dot(ctx, glowSprite('snow', 0.4), sx, sy, r * 1.1);
    });
  }
}
