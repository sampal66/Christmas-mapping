// Gift bows that untie (WP-24a, REVIEW-2026-12-08 B2 ★a: the replacement for the s04 lids, which looked odd).
// Each box face carries its ribbon cross (boxFaces) and a big bow. On a pop cue the bow unties: its two ribbon ends
// spring loose and fall away, the bow flies up sparkling and dissolves into stars, then a fresh bow ties itself again
// a few seconds later. Box-shaped, so there is no floating geometry to look wrong.
// The bow lives in STAGE px (like fx/spills.js), so the same bow is drawn by every zone it crosses: a bow leaving the
// big box passes over the small box's face and on up the wall as one object. Pure function of `local` (seekable).
import { rgba, mix } from '../palette.js';
import { TAU, rand, clamp, glowSprite, dot, additive, easeOutCubic, easeOutBack, easeInOutSine } from './util.js';

const FLY = 1.35;          // s: the bow's climb
const DISSOLVE = [1.05, 1.9];
const RETIE = 3.0;         // s after the pop: a new bow ties itself
const LOOP_N = 18;

/**
 * Where a bow is in its cycle at `local`, given its pop times: age since the latest pop (Infinity before the first),
 * tie (0..1: scale of the resting bow), ribbon (0..1: how much of the face's ribbon cross is tied).
 */
export function bowPhase(local, pops) {
  let age = Infinity;
  for (const p of pops) if (local >= p) age = Math.min(age, local - p);
  if (age === Infinity) return { age, tie: 1, ribbon: 1 };
  const re = clamp((age - RETIE) / 0.55);
  return { age, tie: re > 0 ? easeOutBack(re) : 0, ribbon: Math.max(0.3 + 0.7 * clamp(1 - age / 0.35), re) };
}

// Shape in bow units (s = half the bow's width), knot at (0, 0), y down.
function loopPts(side) {
  const pts = [];
  for (let i = 0; i <= LOOP_N; i++) {
    const q = (i / LOOP_N) * TAU;
    pts.push([side * 0.52 * (1 - Math.cos(q)), -0.34 * Math.sin(q) - 0.2 * (1 - Math.cos(q))]);
  }
  return pts;
}
const LOOPS = [loopPts(-1), loopPts(1)];
function tailPts(side, ang, len) {
  // a ribbon end with a V-notch, hanging at `ang` from straight down (radians, outward)
  const dx = Math.sin(ang) * side, dy = Math.cos(ang), nx = dy, ny = -dx, wd = 0.13;
  const e = [dx * len, dy * len];
  return [[nx * wd * 0.6, ny * wd * 0.6], [e[0] + nx * wd, e[1] + ny * wd], [e[0] - dx * 0.12, e[1] - dy * 0.12],
    [e[0] - nx * wd, e[1] - ny * wd], [-nx * wd * 0.6, -ny * wd * 0.6]];
}

/** Draws a polygon of bow-space points through (P, s, rot) and the zone map. False when it is off this canvas. */
function shape(ctx, R, pts, P, s, rot, sx = 1) {
  const c = Math.cos(rot), n = Math.sin(rot);
  ctx.beginPath();
  let ok = false;
  for (let i = 0; i < pts.length; i++) {
    const x = pts[i][0] * s * sx, y = pts[i][1] * s;
    const p = R.map(P[0] + x * c - y * n, P[1] + x * n + y * c);
    if (!p) return false;
    if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
    if (p[0] > -200 && p[0] < R.w + 200 && p[1] > -200 && p[1] < R.h + 200) ok = true;
  }
  ctx.closePath();
  return ok;
}

function bowBody(ctx, R, P, s, rot, { color, alpha, flap = 1, tails = null }) {
  if (alpha <= 0.01 || s <= 0.5) return;
  const fill = mix('gold', color, 0.25), rim = mix('gold', 'snow', 0.55);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.5, s * 0.06 * R.ky);
  ctx.strokeStyle = rim;
  if (tails) for (const [side, ang, len] of tails) {
    if (shape(ctx, R, tailPts(side, ang, len), P, s, rot)) { ctx.fillStyle = mix('gold', color, 0.45); ctx.fill(); ctx.stroke(); }
  }
  for (const L of LOOPS) {
    if (!shape(ctx, R, L, P, s, rot, flap)) continue;
    ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
    // the loop's inner fold, so it reads as a ribbon loop, not a petal
    if (shape(ctx, R, L, [P[0], P[1] - s * 0.04], s * 0.55, rot, flap * 1.25)) { ctx.fillStyle = 'rgba(70,30,20,0.45)'; ctx.fill(); }
  }
  ctx.restore();
  // the knot, and a soft glow so it reads as light on the wall
  const p = R.map(P[0], P[1]);
  if (!p) return;
  additive(ctx, alpha, () => {
    ctx.globalAlpha = alpha * 0.5; dot(ctx, glowSprite(color, 0.25), p[0], p[1], s * 1.1 * R.ky);
    ctx.globalAlpha = alpha; dot(ctx, glowSprite('snow', 0.35), p[0], p[1], s * 0.2 * R.ky);
  });
}

/**
 * One gift bow at stage point P (the knot), half-width s (stage px), given its pops and `local`. lift: the stage
 * height the bow climbs when it flies (≈ the wall height × 0.4). wob: the box's jolt (adds a stage-px nudge).
 * seed varies the flight. Draw it from every zone it can cross; R = roomOf(env, w, h).
 */
export function giftBow(ctx, R, local, { P, s, pops, color = 'rose', lift, wob = 0, seed = 1, alpha = 1 }) {
  if (!R || !P || alpha <= 0.01) return;
  const { age, tie } = bowPhase(local, pops);
  const Q = [P[0] + wob * s * 0.25, P[1] - Math.abs(wob) * s * 0.15];
  const restTails = [[-1, 0.38, 0.95], [1, 0.38, 0.95]];
  // the resting bow (or the new one tying itself after a pop): breathes a little
  if (tie > 0) bowBody(ctx, R, Q, s * tie, 0.04 * Math.sin(local * 1.3 + seed) + 0.06 * wob, { color, alpha, flap: 1 + 0.03 * Math.sin(local * 2.1 + seed), tails: restTails });
  if (age === Infinity || age > DISSOLVE[1] + 0.9) return;
  // the ribbon ends spring loose (a damped whip outward) and fall away, staying where the bow was tied
  if (age < 1.1) {
    const sp = 1 - Math.exp(-6 * age) * Math.cos(14 * age);
    const fall = clamp((age - 0.35) / 0.75);
    const T = [[-1, 0.38 + 1.25 * sp, 0.95 + 0.25 * sp], [1, 0.38 + 1.15 * sp, 0.95 + 0.25 * sp]];
    ctx.save();
    ctx.globalAlpha *= alpha * (1 - fall);
    ctx.lineWidth = Math.max(1.5, s * 0.06 * R.ky); ctx.strokeStyle = mix('gold', 'snow', 0.55); ctx.lineJoin = 'round';
    for (const [side, ang, len] of T) {
      if (!shape(ctx, R, tailPts(side, ang, len), [Q[0], Q[1] + fall * fall * s * 1.4], s, 0)) continue;
      ctx.fillStyle = mix('gold', color, 0.35); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  // the bow flies up, flapping and swaying, with a glitter trail, then dissolves into stars
  const fa = clamp((age - 0.12) / FLY);
  const path = (a) => {
    const k = easeOutCubic(clamp((a - 0.12) / FLY));
    return [Q[0] + Math.sin(a * 4.2 + seed) * s * 0.5 * k + (rand(seed) - 0.5) * s * 1.5 * k, Q[1] - lift * k];
  };
  const B = path(age);
  const swell = age < 0.2 ? 1 + 0.18 * Math.sin((age / 0.2) * Math.PI) : 1 + 0.25 * fa;
  const gone = clamp((age - DISSOLVE[0]) / (DISSOLVE[1] - DISSOLVE[0]));
  bowBody(ctx, R, B, s * swell * (1 - 0.4 * gone), 0.35 * Math.sin(age * 6 + seed) * (1 - fa * 0.5),
    { color, alpha: alpha * (1 - easeInOutSine(gone)), flap: 0.75 + 0.25 * Math.cos(age * 13) });
  additive(ctx, alpha, () => {
    const sg = glowSprite('gold', 0.3), sn = glowSprite('snow', 0.35);
    for (let j = 1; j <= 7 && age < DISSOLVE[1]; j++) {             // glitter trail
      const p = R.map(...path(Math.max(0, age - j * 0.07)));
      if (!p) continue;
      ctx.globalAlpha = alpha * 0.55 * (1 - j / 8) * (1 - gone);
      dot(ctx, j % 2 ? sg : sn, p[0] + Math.sin(j * 2.3) * s * 0.2 * R.ky, p[1], s * (0.16 - j * 0.012) * R.ky);
    }
    if (age < DISSOLVE[0]) return;
    const d = age - DISSOLVE[0];                                    // the stars it turns into
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * TAU + rand(seed + i) * 0.5, r = s * (0.4 + 2.2 * easeOutCubic(clamp(d / 1.4))) * (0.6 + 0.6 * rand(seed + i + 0.3));
      const tw = 0.6 + 0.4 * Math.sin(local * 9 + i * 1.7);
      const a = alpha * tw * clamp(d / 0.2) * clamp(1 - (d - 0.6) / 1.2);
      if (a <= 0.01) continue;
      const p = R.map(B[0] + Math.cos(ang) * r, B[1] + Math.sin(ang) * r - d * s * 0.4);
      if (!p) continue;
      ctx.globalAlpha = a;
      dot(ctx, i % 3 ? sg : sn, p[0], p[1], s * 0.14 * R.ky);
      if (i % 4 === 0) { ctx.globalAlpha = a * 0.4; dot(ctx, glowSprite(color, 0.2), p[0], p[1], s * 0.35 * R.ky); }
    }
  });
}

/** The ribbon-cross level for boxFaces while its bow is untied (the ribbon slackens, then is tied again). */
export const ribbonLevel = (local, pops) => bowPhase(local, pops).ribbon;
