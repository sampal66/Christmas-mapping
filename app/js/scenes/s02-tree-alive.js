// s02 · El árbol cobra vida (1:30). The opening light show: a turning 3D mega-tree of light points, with the gift
// boxes, the wall and the right strip playing as one rig with it (owner 2026-12-06: "the opening looks slow and
// static"). The tree changes look every 2 bars after the drop (every bar in the second build), each change landing
// with a wipe up the tree, a ripple across the wall and a colour hit on the boxes; a whole-room hit on the first
// peak; a blackout before the climax, then everything rushes into the star and it bursts gold.
// Flash rule (owner override 2026-12-06, DESIGN_SYSTEM §06): full-brightness hits and blackouts are allowed here;
// still at most 3 flashes per second.
import { cueSheet, beatGrid, megaTree, ornamentPops, starHalo, projectedStar, additive, easeInOutSine, boxFaces,
  wrapSweep, sparkleBurst, edgeTrace, clamp, rand } from '../fx/index.js';
import { SHOW_HUES, mix, rgba } from '../palette.js';
import { BEATMAPS } from './beatmaps.js';
import { PERF } from '../perf.js';
import { skyBase, from, beatClock, boxFace, BOX_ZONES } from './common.js';
import { stripFairyCurtain, pixelAspect } from '../fx/strip.js';
import { roomOf, treeCone, dripSparks, jumpPlan, jumpsLanded, lightJumps, baubles, ribbonShots, ribbonWrap, doveFlock,
  flakeRings } from '../fx/spills.js';

const cues = [
  { t: 0, name: 'build' },
  { t: 17.9, name: 'drop' },        // first full-band peak (0:18): whole-room hit
  { t: 35.9, name: 'spiral' },      // second build after the quiet verse: looks change every bar
  { t: 51.3, name: 'cut' },         // just before the climax (cut list: skips ≈0:35): blackout, then the rush
  { t: 55.7, name: 'star-glow' },   // loudest bar of the excerpt (0:56): the star bursts gold
  { t: 79.6, name: 'out' },         // section ends at 1:22; the mix fades here
];
// Real beat map (Carol of the Bells, USAF Band of the Rockies, ≈130 bpm 3/4): scenes/beatmaps.js.
const beats = { bpm: 130, ...BEATMAPS['s02-tree-alive'] };
const B = beatGrid(beats);
const C = cueSheet(cues, B);
const duration = 84;
const D = C.at('drop'), S = C.at('spiral'), CU = C.at('cut'), G = C.at('star-glow');
const RUSH = 2.6;                                   // the rush into the star: the last seconds of the cut
const barOf = (t) => B.at(t + 0.01).bar;
const BAR_D = barOf(D), BAR_S = barOf(S), BAR_G = barOf(G);

// The tree's looks, one per change. Each also gives the boxes (box) and the wall their colours.
const LOOKS = [
  { pattern: 'bars', params: { count: 6, twist: 0.45, speed: 0.9 }, colors: ['cranberry', 'snow', 'pine', 'snow'], box: ['cranberry', 'pine'] },
  { pattern: 'rings', params: { count: 4, speed: -0.9, width: 0.22 }, colors: ['gold', 'cranberry', 'pine', 'ice'], box: ['gold', 'cranberry'] },
  { pattern: 'helix', params: { count: 3, turns: 2.5, speed: 0.8, width: 0.16 }, colors: ['rose', 'gold', 'ice', 'pine', 'plum', 'cranberry'], box: ['rose', 'plum'] },
  { pattern: 'galaxy', params: { count: 3, twist: 2.4, speed: 0.7 }, colors: ['plum', 'ice', 'gold'], box: ['plum', 'ice'] },
  { pattern: 'meteors', params: { count: 30, speed: 1.6, tail: 0.5 }, colors: ['ice', 'snow', 'gold'], box: ['ice', 'gold'] },
  { pattern: 'plasma', colors: ['pine', 'cranberry', 'gold', 'snow'], box: ['pine', 'gold'] },
];
/** The look running at `local` (show sections only): { look, prev, t0 (its start), x (cross-fade 0..1), age, first }. */
function lookAt(local) {
  if (local < D || local >= CU) return null;
  const bar = barOf(local);
  const pair = Math.floor((Math.min(bar, BAR_S) - BAR_D) / 2);
  const i = bar < BAR_S ? pair : Math.floor((BAR_S - BAR_D) / 2) + (bar - BAR_S);
  const startBar = bar < BAR_S ? BAR_D + 2 * pair : bar;
  const t0 = Math.max(D, B.time(startBar * B.perBar));
  return { look: LOOKS[i % LOOKS.length], prev: LOOKS[(i + LOOKS.length - 1) % LOOKS.length], t0,
    x: clamp((local - t0) / 0.25), age: local - t0, first: t0 <= D + 0.1 };
}
/** A hit: instant rise, then a decay over `len` s (one flash). */
const hit = (local, t0, len = 0.9) => (local < t0 || local > t0 + len ? 0 : (1 - (local - t0) / len) ** 2);
/** 1 in the show, down to 0.08 in the blackout that opens the cut (lifted again by the rush and the burst). */
const blackout = (local) => (local < CU || local >= G ? 1 : 1 - 0.92 * clamp((local - CU) / 0.35));
const rushQ = (local) => clamp((local - (G - RUSH)) / RUSH);
const BOX_COLORS = { box1: ['plum', 'rose'], box2: ['cranberry', 'gold'] };
// WP-23 (REVIEW-2026-12-08 B1): the tree throws its magic into the room on the song's arc.
const BAR_LEN = B.perBar * B.beatLen;
const JUMPS = jumpPlan(B, 4, D, 2);                 // build: lights hop from the tree onto the box edges
const FLAKES = [0, 4, 8, 12].map((n) => G + n * BAR_LEN);   // star-glow: a ring of snowflakes every 4 bars
const WRAP_AT = D + 0.45;                            // the ribbons reach the boxes
/** The spills shared by every zone that shows the room (wall, side wall, tree): one set of objects in stage px. */
function spills(ctx, R, T, local, A, { dark, rq, pulse, star, front = false, wall = false }) {
  if (!R || !T) return;
  const lit = A * Math.max(dark, 0.2 + 0.8 * rq);
  if (wall) {
    dripSparks(ctx, R, T, local, { to: D, keep: (tb) => 0.25 + 0.75 * C.prog(tb, 'build', 'drop'), alpha: A * 0.9 });
    lightJumps(ctx, R, T, local, JUMPS, { alpha: A });
    ribbonShots(ctx, R, T, local, { t0: D, colors: ['gold', 'rose'], alpha: A });
  }
  baubles(ctx, R, T, local, { out: D, home: G, B, spin: B.warp(local) - B.warp(D), twinkle: pulse, alpha: lit, front });
  doveFlock(ctx, R, T, local, { t0: S, leave: G - RUSH, gone: G, star, alpha: lit });
  if (!front) flakeRings(ctx, R, local, { at: star, times: FLAKES, alpha: A });
}
/** The drop's room wash: a soft fill in the running look's colour (changes with the look: ≤ 1 per bar).
 *  washColor → (alpha) => css colour, or null when there is no wash. */
const washAlpha = (A, bar) => A * 0.1 * (0.85 + 0.15 * bar);
function washColor(L, A, bar, local) {
  if (!L || local >= CU || A <= 0) return null;
  const c0 = L.look.colors[0];
  return (a) => (L.first ? rgba(c0, a) : mix(L.prev.colors[0], c0, L.x, a));
}
function wash(ctx, w, h, L, A, bar, local) {
  const wc = washColor(L, A, bar, local);
  if (!wc) return;
  additive(ctx, washAlpha(A, bar), () => { ctx.fillStyle = wc(1); ctx.fillRect(0, 0, w, h); });
}

export default {
  id: 's02-tree-alive',
  title: 's02 · El árbol cobra vida',
  duration,
  cues,
  beats,
  zones: ['tree', 'star', 'wall', 'rightStrip', ...BOX_ZONES],
  draw(zoneId, ctx, w, h, t, local, env) {
    const A = 1 - easeInOutSine(C.prog(local, 'out', duration));
    const build = C.prog(local, 'build', 'drop');
    const drop = C.prog(local, 'drop', { after: 1.5 });
    const glow = B.steps(local, G, 9);
    const { bt, soft, pulse, bar } = beatClock(B, t - local, local);
    const L = lookAt(local);
    const dark = blackout(local), rq = rushQ(local);
    const hitD = hit(local, D, 1.1), hitG = hit(local, G, 1.4);
    const change = L && !L.first ? hit(local, L.t0, 0.7) : 0;     // each look change lands on a downbeat
    const room = roomOf(env, w, h), T = room && treeCone(room);
    const star = room && room.at('star', 0.5, 0.5);
    if (zoneId === 'tree') {
      const lt = bt - (t - local);
      const spin = lt * (local < D ? 0.3 : local < S ? 0.7 : 0.9);
      const barsLen = 2 * B.perBar * B.beatLen;
      const layers = [
        // build: twinkle + rising rings, brighter bar by bar; strands climb through the last 2 bars into the drop
        { pattern: 'twinkle', colors: ['gold', 'snow', 'ice'], alpha: local < D ? 0.4 + 0.5 * build : 0.4 * dark + 0.45 * glow },
        { pattern: 'rings', params: { count: 3, speed: -0.45, width: 0.25 }, colors: ['gold', 'cranberry', 'pine', 'ice'], alpha: local < D ? (0.25 + 0.75 * build) * (0.75 + 0.25 * bar) : 0 },
        { pattern: 'climb', t: local, params: { t0: D - barsLen, dur: barsLen, count: 3, turns: 2.4 }, colors: ['gold', 'snow', 'rose'], alpha: local < D + 0.6 ? 1 : 0 },
        // the drop: the whole tree hits full white, a gold shockwave from the tip, then the first look takes over
        { pattern: 'fill', colors: ['snow'], alpha: hitD },
        { pattern: 'shockwave', t: local, params: { t0: D, u0: 0, k0: 0, speed: 0.9, width: 0.09, life: 1.6 }, colors: ['gold'], alpha: 1 },
        // the climax: strands rush up into the star, the tree goes full gold, then flowing gold plasma
        { pattern: 'climb', t: local, params: { t0: G - RUSH, dur: RUSH, count: 4, turns: 2.2, tail: 0.6 }, colors: ['gold', 'candle', 'snow'], alpha: local > G - RUSH && local < G + 0.8 ? 1 : 0 },
        { pattern: 'fill', colors: ['gold'], alpha: hitG },
        { pattern: 'plasma', colors: ['gold', 'candle', 'gold', 'snow'], alpha: glow * (0.75 + 0.25 * bar) },
        { pattern: 'tipFire', params: { reach: 0.3 }, colors: ['gold', 'candle'], alpha: Math.max(rq * 0.9, glow * 0.8) },
      ];
      if (L) {
        // the running look (cross-fades from the last one in 0.25 s), punchier on the downbeat; a wipe up the tree
        // and a shockwave from the tip on every change
        const k = dark * (0.75 + 0.25 * bar) * (0.9 + 0.1 * pulse);
        layers.push({ ...L.look, alpha: k * L.x });
        if (!L.first) {
          if (L.x < 1) layers.push({ ...L.prev, alpha: k * (1 - L.x) });
          layers.push({ pattern: 'wipe', t: local, params: { t0: L.t0, dur: 0.45 }, colors: [L.look.colors[0]], alpha: 0.7 * (1 - clamp(L.age / 0.9)) });
          layers.push({ pattern: 'shockwave', t: local, params: { t0: L.t0, u0: 0, k0: 0, speed: 0.9, width: 0.07, life: 1.6 }, colors: ['snow'], alpha: 0.8 });
        }
      }
      // after the star's burst: a ring down the tree every 2 bars
      if (local >= G) {
        const t0 = B.time((BAR_G + 2 * Math.floor((barOf(local) - BAR_G) / 2)) * B.perBar);
        layers.push({ pattern: 'shockwave', t: local, params: { t0, u0: 0, k0: 0, speed: 0.7, width: 0.08, life: 2 }, colors: ['snow'], alpha: 0.6 });
      }
      megaTree(ctx, w, h, lt, { layers, spin, alpha: A, mask: env?.zone?.mask, gain: 0.35, size: 1.1 });
      if (L) ornamentPops(ctx, w, h, local, { grid: B, from: D, every: 2, perBeat: 1, alpha: 0.7 * A * drop });
      // baubles in front of the cone, and the doves lifting off the tip (the wall draws the rest: the tree hides it)
      spills(ctx, room, T, local, A, { dark, rq, pulse, star, front: true });
    } else if (zoneId === 'star') {
      // the star "inhales" over the 2 beats before the drop (shrinks, dims), then breathes out with the hit
      const inh = local < D ? clamp((local - (D - 2 * B.beatLen)) / (2 * B.beatLen)) ** 2 : 0;
      const before = local < G ? (0.4 + 0.2 * drop) * dark : 0;
      projectedStar(ctx, w, h, bt, { alpha: A * Math.min(1, Math.max(0.15, before + 0.8 * rq + glow + 0.5 * hitD)) * (0.85 + 0.15 * pulse) * (1 - 0.4 * inh),
        spin: 1 + 3 * rq, size: 0.36 * (1 - 0.3 * inh + 0.25 * hitD) });
      starHalo(ctx, w, h, t, { intensity: A * Math.max(glow * (0.75 + 0.25 * bar), 0.6 * rq, hitG), pulse: 0, size: 0.5 + 0.3 * hitG });
      sparkleBurst(ctx, w, h, local, { t0: G, x: 0.5, y: 0.5, count: 60, colors: ['gold', 'candle', 'snow'], spread: 0.6, duration: 2.2, alpha: A });
    } else if (zoneId === 'rightStrip') {
      skyBase(zoneId, ctx, w, h, soft);
      const col = L ? L.look.colors[0] : 'gold';
      wash(ctx, w, h, L, A, bar, local);
      // the fairy-light curtain chases the beat in the tree's colours (WP-23, B6); the doves fly through it
      const { n: bn, phase: bp } = B.at(local);
      stripFairyCurtain(ctx, w, h, bt, bn + bp, { alpha: A, level: (0.35 + 0.4 * build + 0.4 * drop * dark + 0.3 * glow) * (0.9 + 0.1 * bar),
        colors: glow > 0.5 ? ['gold', 'candle', 'snow'] : L ? L.look.colors.slice(0, 3) : ['gold', 'snow', 'ice'], strands: PERF.spills ? 4 : 6, k: pixelAspect(env, w, h) });
      spills(ctx, room, T, local, A, { dark, rq, pulse, star });
      roomHit(ctx, w, h, A, hitD, hitG, change, col);
    } else if (zoneId === 'wall') {
      skyBase(zoneId, ctx, w, h, soft);
      const [x, y] = from(env, 'tree', 0.5, 0.6, [0.3, 0.6]);
      const cx = x * w, cy = y * h;
      // Coloured echo round the tree: one show hue per bar after the drop (much stronger now), gold at the glow.
      const { bar: barN, barPhase } = B.at(local);
      const sweep = local >= D && glow === 0;
      const f = Math.min(1, barPhase * 3) ** 0.5;
      const [ca, cb, k2] = sweep ? [SHOW_HUES[barN % SHOW_HUES.length], SHOW_HUES[(barN + 1) % SHOW_HUES.length], f] : ['gold', 'gold', 0];
      const R = Math.min(w, h) * (0.55 + 0.25 * drop * dark);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, mix(ca, cb, k2, 0.9));
      const ka = A * (0.12 + 0.12 * build + 0.2 * drop * dark + 0.15 * glow) * (0.7 + 0.3 * bar);
      // the drop's room wash rides on the same fill (its outer colour), so the wall pays for one full-size fill, not two
      const wc = washColor(L, A, bar, local);
      g.addColorStop(1, wc ? wc(Math.min(1, washAlpha(A, bar) / Math.max(ka, 1e-3))) : mix(ca, cb, k2, 0));
      additive(ctx, ka, () => { ctx.fillStyle = g; if (wc) ctx.fillRect(0, 0, w, h); else ctx.fillRect(cx - R, cy - R, R * 2, R * 2); });
      // a ripple across the wall from the tree on the drop and on every look change
      ripple(ctx, w, h, cx, cy, local - D, 'gold', A * 1.2);
      if (L && !L.first) ripple(ctx, w, h, cx, cy, L.age, L.look.colors[0], A);
      // the rush: sparks from all over the wall fly into the star; then the star bursts over the wall
      const [sx, sy] = from(env, 'star', 0.5, 0.5, [0.3, 0.2]);
      if (rq > 0 && rq < 1) rush(ctx, w, h, sx * w, sy * h, rq, A);
      sparkleBurst(ctx, w, h, local, { t0: G, x: sx, y: sy, count: 90, colors: ['gold', 'candle', 'snow'], spread: 0.55, gravity: 0.2, duration: 2.6, alpha: A });
      ripple(ctx, w, h, sx * w, sy * h, local - G, 'gold', A * 1.4);
      spills(ctx, room, T, local, A, { dark, rq, pulse, star, wall: true });
      roomHit(ctx, w, h, A, hitD, hitG, change * 0.5, L ? L.look.colors[0] : 'gold', [sx * w, sy * h]);
    } else {
      const fc = boxFace(zoneId);
      if (!fc) return;
      // The boxes join the show: dim breathing cells in the build, then the running look's colours on the beat,
      // light sweeping round the tower every bar, a colour hit on each look change, dark in the blackout, a glow
      // climbing the tower in the rush, full gold at the star's burst.
      const cols = L ? L.look.box : glow > 0 ? ['gold', 'candle'] : BOX_COLORS[fc.box];
      boxFaces(ctx, w, h, local, { beats: B, colors: cols, grid: 2, face: fc.face, mode: glow > 0 || hitD > 0 ? 'all' : 'cells',
        level: A * (local < D ? 0.2 + 0.45 * build : local < CU ? 0.85 : glow > 0 ? 0.8 + 0.2 * bar : 0.08),
        seed: (fc.top ? 1 : 2) + (fc.face === 'side' ? 10 : 0) });
      if (L || glow > 0) {
        const per = (local < S && L ? 2 : 1) * B.perBar * B.beatLen;
        const age = ((local - D) % per) / per;
        wrapSweep(ctx, w, h, local, { p: fc.top ? -0.3 + age * 2.6 : 2.3 - age * 2.6, face: fc.face, color: fc.top ? 'snow' : 'gold', alpha: A * 0.8 });
      }
      // build: each light that hops over from the tree leaves the box's edges glowing a little more
      if (local < D + 1.5) {
        const lv = jumpsLanded(JUMPS, fc.box, local) * (1 - drop);
        if (lv > 0) edgeTrace(ctx, w, h, bt, { progress: 1, color: 'gold', alpha: A * 0.8 * lv * (fc.face === 'side' ? 0.75 : 1) });
      }
      // the drop's ribbon of light lands and wraps the box, then glows on in the look's colour
      ribbonWrap(ctx, w, h, (local - WRAP_AT) / 0.6, { color: glow > 0 ? 'gold' : cols[0], side: fc.face === 'side',
        level: (local < CU ? 0.55 : glow > 0 ? 0.45 : 0.06) * (0.8 + 0.2 * bar), shimmer: (local - WRAP_AT) / BAR_LEN, alpha: A });
      if (rq > 0 && rq < 1) {
        // bottom box first, then the top box: light climbs the tower towards the star
        const q = clamp(rq * 2 - (fc.top ? 1 : 0)), yy = h * (1.2 - 1.5 * q);
        const g = ctx.createLinearGradient(0, yy - h * 0.35, 0, yy + h * 0.2);
        g.addColorStop(0, rgba('gold', 0)); g.addColorStop(0.6, rgba('candle', 0.9)); g.addColorStop(1, rgba('gold', 0));
        additive(ctx, A * (fc.face === 'side' ? 0.7 : 1), () => { ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); });
      }
      roomHit(ctx, w, h, A * (fc.face === 'side' ? 0.75 : 1), hitD, hitG, change, cols[0]);
    }
  },
};

/** The whole-room hits: white-gold at the drop, gold at the star's burst (radial from `at`, else flat), a colour hit
 *  on each look change. */
function roomHit(ctx, w, h, A, hitD, hitG, change, color, at = null) {
  const fillHit = (c, a) => additive(ctx, A * a, () => {
    if (at) {
      const g = ctx.createRadialGradient(at[0], at[1], 0, at[0], at[1], Math.hypot(w, h));
      g.addColorStop(0, rgba(c, 1)); g.addColorStop(0.5, rgba(c, 0.5)); g.addColorStop(1, rgba(c, 0.15));
      ctx.fillStyle = g;
    } else ctx.fillStyle = rgba(c, 0.85);
    ctx.fillRect(0, 0, w, h);
  });
  if (hitD > 0) fillHit('candle', 0.75 * hitD);
  if (hitG > 0) fillHit('gold', 0.8 * hitG);
  if (change > 0) fillHit(color, 0.35 * change);
}
/** A ring of light spreading from (cx, cy) over 1.6 s, `age` s after it started. */
function ripple(ctx, w, h, cx, cy, age, color, alpha) {
  if (age < 0 || age > 1.6 || alpha <= 0) return;
  const r = Math.hypot(w, h) * 0.75 * (age / 1.6) ** 0.7;
  additive(ctx, alpha * (1 - age / 1.6) ** 1.5, () => {
    ctx.beginPath(); ctx.arc(cx, cy, Math.max(1, r), 0, Math.PI * 2);
    ctx.strokeStyle = rgba(color, 0.25); ctx.lineWidth = Math.min(w, h) * 0.09; ctx.stroke();
    ctx.strokeStyle = rgba(color, 0.7); ctx.lineWidth = Math.min(w, h) * 0.025; ctx.stroke();
  });
}
/** Sparks from all over the wall fly into the star (q 0..1 through the rush). */
function rush(ctx, w, h, sx, sy, q, alpha) {
  additive(ctx, alpha, () => {
    ctx.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const delay = rand(i + 0.2) * 0.35, k = clamp((q - delay) / (1 - delay));
      if (k <= 0 || k >= 1) continue;
      const e = k * k, x0 = rand(i) * w, y0 = rand(i + 0.5) * h, e0 = Math.max(0, e - 0.08);
      ctx.strokeStyle = rgba(i % 3 ? 'gold' : 'snow', 0.6 * Math.sin(k * Math.PI));
      ctx.lineWidth = Math.min(w, h) * (0.006 + 0.01 * k);
      ctx.beginPath(); ctx.moveTo(x0 + (sx - x0) * e0, y0 + (sy - y0) * e0); ctx.lineTo(x0 + (sx - x0) * e, y0 + (sy - y0) * e); ctx.stroke();
    }
  });
}
