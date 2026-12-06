// s10 · Gran final (1:30), visuals only. Santa's sleigh clip (WP-04b) rides the sparkle trail; the pets wave goodbye from
// their stage slots at `wave` (WP-08, scenes/stage.js), gone before `cut`.
// A warm ripple from the lit star, footlights burst, a sparkle trail where the sleigh will fly, soft fireworks,
// then the stars gather into the family portrait (a star-swarm portrait from one family photo: family-portrait.js) and
// "¡Feliz Navidad!". Fades to the starfield (TREATMENT §04).
import { cueSheet, beatGrid, megaTree, firework3d, sparkleBurst, footlights, boxFaces, towerGlow, cottageFace, wrapSweep, snowfall,
  starHalo, projectedStar, loadFonts, portraitSwarm,
  cloudScatter, cloudSphere, cloudText, formation, renderCloud, sweepColors,
  glowSprite, dot, additive, glowStroke, easeInOutSine, clamp, rand, sparkFountain } from '../fx/index.js';
import { SHOW_HUES } from '../palette.js';
import { BEATMAPS } from './beatmaps.js';
import { FAMILY_PORTRAIT } from './family-portrait.js';
import { drawClip, preloadClips } from '../fx/clips.js';
import { skyBase, stripSnow, from, beatClock, boxFace, BOX_ZONES } from './common.js';
import { stageLayout, stagePets, drawPets, drawGuest, preloadTracks, act, talk, PETS, aspectFix } from './stage.js';
import { curtains, curtainOpen } from '../fx/curtains.js';
import { PERF } from '../perf.js';

const cues = [
  // Stretched (×1.3) to the whole Jingle Bells track (ends ≈1:51) so the music is never cut mid-phrase.
  { t: 0, name: 'ripple' },
  { t: 13, name: 'sleigh' },
  { t: 28.5, name: 'fireworks' },
  { t: 65, name: 'wave' },
  { t: 72.5, name: 'cut' },
  { t: 78, name: 'family-constellation' },
  { t: 93.5, name: 'title' },
  { t: 109, name: 'out' },
];
// Real beat map (Jingle Bells, USAF Band of Mid-America, 159 bpm 4/4): scenes/beatmaps.js.
const beats = { bpm: 159, ...BEATMAPS['s10-finale'] };
const B = beatGrid(beats);
const C = cueSheet(cues, B);
const duration = 116;

// Fireworks (WP-17b): a real display's story, each bloom landing on a beat across open sky (left edge and right
// half; the tree is in between): single shells every second beat → pairs on the downbeats → volleys → a quiet hang
// with a heart for the tender bars → a barrage with gold willow canopies → the gold crown on the last downbeat, then
// the sky clears for the pets' wave. Every shell rises from behind the tree or the gift tower (lx) with a trail.
// SHELLS (below) is the timetable tools/master-mix.js places the firework sounds from, so sound and picture can't drift.
const RISE = 1.0;
const FIREWORKS = [];
{
  const f0 = B.at(C.at('fireworks')).n + 2, fEnd = B.at(C.at('wave') - 2).n;
  const span = fEnd - f0;
  const TYPES = ['peony', 'chrysanthemum', 'ring', 'double', 'crossette', 'glitter'];
  const shell = (n, i, o = {}) => {
    const left = o.left ?? rand(i + 0.1) < 0.25;
    const type = o.type ?? TYPES[i % TYPES.length];
    const x = o.x ?? (left ? 0.03 + rand(i + 0.2) * 0.12 : 0.56 + rand(i + 0.3) * 0.38);
    FIREWORKS.push({
      t0: B.time(n) - RISE, rise: RISE, seed: i, x,
      lx: x < 0.5 ? 0.3 + rand(i + 0.8) * 0.12 : 0.8 + rand(i + 0.9) * 0.12,   // behind the tree / the boxes
      y: o.y ?? 0.12 + rand(i + 0.4) * 0.3,
      color: o.color ?? SHOW_HUES[i % SHOW_HUES.length],
      radius: o.radius ?? 0.14 + rand(i + 0.5) * 0.08,
      type,
      tilt: 1.0 + rand(i + 0.6) * 0.45,                 // ring seen as a tilted ellipse, never edge-on
      color2: o.color2 ?? (type === 'glitter' ? 'gold' : i % 4 === 3 ? 'candle' : 'snow'),
      count: o.count ?? (type === 'chrysanthemum' ? 70 : 90),
      ...(type === 'willow' && !o.color ? { color: 'gold', color2: 'candle' } : {}),
    });
  };
  let i = 0;
  for (let n = f0; n < fEnd - 2 * B.perBar; n++) {
    const k = (n - f0) / span, down = (n % B.perBar) === 0, beat = n % B.perBar;
    if (k < 0.25) { if (n % 2 === 0) shell(n, i++, { radius: (down ? 0.2 : 0.14) + rand(i) * 0.06, type: ['peony', 'chrysanthemum', 'ring'][i % 3] }); }
    else if (k < 0.5) {                                                  // pairs
      if (down) { shell(n, i++, { left: true, radius: 0.18 }); shell(n, i++, { left: false, radius: 0.24 }); }
      else if (beat === 2) shell(n, i++);
    } else if (k < 0.58) {                                               // volleys
      if (down) [0.62, 0.78, 0.92].forEach((x, j) => shell(n, i++, { x, y: 0.14 + 0.08 * (j % 2), radius: 0.17 }));
      else shell(n, i++, { radius: 0.15 });
    } else if (k < 0.68) {                                               // the quiet hang
      if (down && !FIREWORKS.some((f) => f.type === 'heart')) shell(n, i++, { x: 0.74, y: 0.22, type: 'heart', color: 'rose', color2: 'gold', radius: 0.2, count: 110 });
      else if (down) shell(n, i++, { type: 'glitter', radius: 0.18 });
    } else {                                                             // the barrage
      shell(n, i++, { radius: 0.15 + rand(i) * 0.08 });
      if (down) [0.6, 0.75, 0.9].forEach((x, j) => shell(n, i++, { x, y: 0.16 + 0.05 * j, type: 'willow', radius: 0.2, count: 70 }));
    }
  }
  // The crown: five gold willows across the sky on the last downbeat, hanging as the music turns.
  const crown = fEnd - 2 * B.perBar;
  [0.08, 0.58, 0.7, 0.82, 0.94].forEach((x, j) => shell(crown, i++, { x, y: 0.14 + (j % 2) * 0.06, type: 'willow', radius: 0.26, count: 90, color: 'gold', color2: 'candle' }));
  FIREWORKS.slice(-5).forEach((f) => { f.crown = true; });
}
// PERF.fireworks valve (WP-13a, off by default): every third non-willow shell can be skipped; the willow canopies, the
// heart and the crown stay, so the display still builds.
FIREWORKS.forEach((f, i) => { f.lite = f.type !== 'willow' && f.type !== 'heart' && i % 3 === 2; });
/** WP-17b: the shell timetable in scene seconds (launch, burst = launch + rise), for the firework sounds. */
export const SHELLS = FIREWORKS.map((f) => ({ launch: f.t0, burst: f.t0 + f.rise, type: f.type, size: f.radius, x: f.x, crown: !!f.crown, lite: f.lite }));
// Gold spark fountains on the floor line (between the tree and the tower, and at the far left) under the volleys.
const FOUNTAINS = (() => {
  const a = C.at('fireworks'), z = C.at('wave') - 2, k = (q) => B.quantize(a + (z - a) * q);
  return [{ x: 0.52, t0: k(0.3), t1: z, seed: 3 }, { x: 0.6, t0: k(0.3), t1: z, seed: 7 }, { x: 0.06, t0: k(0.65), t1: z, seed: 11 }];
})();

// Family portrait (owner, 2026-11-18): a star-swarm portrait of Papá, Mamá and the baby, made from one family photo
// with tools/portrait.js (only the light points are in the repo). It forms out of the swarm, sways, then holds
// still facing the room, and flies back into the swarm, which writes the greeting.
const PORTRAIT = { x: 0.73, y: 0.275, size: 0.27 };
const PORTRAIT_OUT = 1.5;
const CURTAIN_AFTER_TITLE = 8;     // s after `title` when the curtains start to close (closed by `out`)          // s after `title` when the portrait is back in the swarm

// The closing swarm (drone-show style): sparks rise and gather into the family constellation as a turning 3D
// figure, then re-form as "¡Feliz Navidad!" written in points.
const N = 820;
// Above the gift tower (its top is at v ≈ 0.52).
const SWARM = { cx: 0.72, cy: 0.27, scale: 0.21 };
let seq = null, seqFonts = false;
const fontsReady = () => typeof document === 'undefined' || !document.fonts || document.fonts.status === 'loaded';
function sequence() {
  if (seq && (seqFonts || !fontsReady())) return seq;
  seqFonts = fontsReady();
  const sparks = cloudScatter(N, { w: 3.2, h: 0.6, d: 1.4, seed: 91 });
  for (let i = 0; i < N; i++) sparks.p[i * 3 + 1] += 1.9;      // start below the formation, rising into it
  // while the portrait shows, the swarm waits as a small glowing ball at its centre (the portrait forms out of it)
  const fam = cloudSphere(N, { size: 0.12, seed: 93 });
  seq = [
    { at: 0, cloud: sparks },
    { at: C.at('family-constellation'), cloud: fam, dur: 6.5 },
    { at: C.at('title'), cloud: cloudText('¡Feliz Navidad!', N, { size: 1.6 }), dur: 4.5 },
  ];
  return seq;
}

// Santa (WP-14a): a 10 s close swoop rides the sparkle trail for "¡Miren! ¡Es Santa!" (it starts on the same start
// frame as the old in-place sleigh loop, which stays as the fallback while it loads), and a goodnight wave over the
// tree under the last "¡Feliz Navidad!". Sizes and anchors are matched to the sleigh loop's first frame, so the sleigh
// is the same size in all three at scale 1 (rows: frame-height factor, anchor).
const SLEIGH = 's10-santa-sleigh', SWOOP = 's10-santa-swoop', GOODNIGHT = 's10-santa-goodnight';
const SANTA = { [SLEIGH]: [1, [0.08, 0.62]], [SWOOP]: [1 / 0.965, [0.059, 0.678]], [GOODNIGHT]: [1 / 1.084, [0.059, 0.672]] };
const SLEIGH_H = 0.15;                   // the sleigh loop's frame height, share of the wall height
const NIGHT_AT = 0.3, NIGHT_LEN = 5.5;   // goodnight pass: s after `title`, s long
// The pets' wave: each arrives (a night-sky arrival, WP-22) just before `wave`, waves (staggered 0.3 s, left → right), stays on
// stage while Orion says s10-orion-01 (wave +8, 4.5 s: his arc pays off with the pets there, WP-12 R4 / F1), then
// leaves (rising star / snow gust) as the family portrait starts forming.
const PETS_OUT = C.at('wave') + 12.6;
// WP-14b: a small rabbit in a blue jacket (after Beatrix Potter, 1902; never named on screen) waves with them from
// the gift tower between the cats, after the pets' staggered waves, then leaves before his wave clip
// would freeze on its last frame.
const RABBIT = 's10-rabbit-wave', RABBIT_AT = C.at('wave') + 1.2, RABBIT_OUT = RABBIT_AT + 5.4;
const PETS_GONE = PETS_OUT + 3.5;        // last pet's dissolve + rising sparkles done
// After the 5 s wave each pet breathes on its idle loop (never a held last frame); Orion talks on his line.
const WAVES = Object.fromEntries(PETS.map((p, i) => [p, [act(`s10-${p}-wave`, C.at('wave') + 0.3 * i, C.at('wave') + 0.3 * i + 5)]]));
WAVES.orion.push(talk('orion', C.at('wave') + 8, 4.5));                                 // s10-orion-01

/**
 * Draws the sleigh clip with the back of the sleigh on the trail's head (path(k), k = 0..1 across the sky), tilted
 * a little along the arc. Fades in and out at the sky's edges. Nothing is drawn while the clip is missing: the
 * sparkle trail alone carries the moment then.
 */
function sleigh(ctx, w, h, path, k, age, alpha, { id = SWOOP, scale = 1, edge = 0.06 } = {}) {
  const [x0, y0] = path(Math.max(0, k - 0.01)), [x1, y1] = path(Math.min(1, k + 0.01));
  const [x, y] = path(k);
  const fade = clamp(Math.min(k / edge, (1 - k) / edge));
  const tilt = clamp(Math.atan2(y1 - y0, x1 - x0), -0.3, 0.3) * 0.6;
  const draw = (cid, loop) => {
    const [f, anchor] = SANTA[cid];
    return drawClip(ctx, cid, age, { x, y, h: h * SLEIGH_H * scale * f, anchor, alpha: alpha * fade, loop, rotate: tilt });
  };
  if (!draw(id, false)) draw(SLEIGH, true);
}

export default {
  id: 's10-finale',
  title: 's10 · Gran final',
  duration,
  cues,
  beats,
  // Live-moment fallback (TREATMENT §05): show the projected star if the real one isn't on the tree.
  options: { projectedStar: false },
  zones: ['wall', 'rightStrip', 'backdrop', 'stage', ...BOX_ZONES, 'tree', 'star'],
  enter() { loadFonts(); sequence(); preloadClips([SLEIGH, SWOOP, GOODNIGHT, RABBIT]); preloadTracks(WAVES); },
  draw(zoneId, ctx, w, h, t, local, env) {
    const A = 1 - easeInOutSine(C.prog(local, 'out', duration));
    const fw = C.env(local, 'fireworks', 'wave', 2, 3);
    const fam = B.steps(local, C.at('family-constellation'), 20);
    const { bt, soft, pulse, bar } = beatClock(B, t - local, local);
    switch (zoneId) {
      case 'wall': {
        skyBase(zoneId, ctx, w, h, soft);
        // Warm ripple rings spreading from the star, one on each of the first two downbeats.
        const [sx, sy] = from(env, 'star', 0.5, 0.5, [0.33, 0.17]);
        for (let r = 0; r < 2; r++) {
          const p = clamp((local - B.time(r * B.perBar)) / 5);
          if (p <= 0 || p >= 1) continue;
          ctx.beginPath(); ctx.arc(sx * w, sy * h, easeInOutSine(p) * w * 0.7, 0, Math.PI * 2);
          additive(ctx, A * (1 - p) * 0.7, () => glowStroke(ctx, 'candle', 10));
        }
        // Santa's sleigh (WP-04b clip, an in-place flying loop) arcs across the sky, a sparkle trail behind it.
        const sp = C.prog(local, 'sleigh', { after: 9 });
        if (sp > 0 && sp < 1) {
          const path = (k) => [(-0.05 + k * 1.1) * w, (0.42 - Math.sin(k * Math.PI) * 0.3) * h];
          // the close pass: the sleigh swells as it comes nearest, mid-sky
          sleigh(ctx, w, h, path, sp, local - C.at('sleigh'), A, { scale: 1.25 + 0.45 * Math.sin(sp * Math.PI) });
          for (let j = 0; j < 26; j++) {
            const k = sp - j * 0.012;
            if (k < 0) break;
            const [x, y] = path(k);
            additive(ctx, A * (1 - j / 26), () => dot(ctx, glowSprite(j % 3 ? 'gold' : 'snow', 0.3), x, y + Math.sin(j * 1.7 + bt * 3) * 6, (j ? 12 : 26 + 10 * pulse) * (1 - j / 40)));
          }
        }
        for (const f of FOUNTAINS) sparkFountain(ctx, w, h, local, { ...f, y: 0.97, height: 0.3, alpha: 0.85 * A, surge: pulse });
        for (const f of FIREWORKS) if (!(PERF.fireworks && f.lite)) firework3d(ctx, w, h, local, { ...f, alpha: A });
        snowfall(ctx, w, h, soft, { density: 0.5 * B.steps(local, C.at('wave'), 8), alpha: A });
        if (local > C.at('wave') - 2.5 && local < PETS_GONE) {
          const L = stageLayout(env, w, h);
          drawPets(ctx, L, WAVES, local, { inAt: C.at('wave') - 2.2, outAt: PETS_OUT, via: { alaska: ['twinkle', 'rise'] } });   // WP-22
          drawGuest(ctx, L, 'rabbit', RABBIT, local, { ...L.guest, flip: true, inAt: C.at('wave') - 2.2, outAt: RABBIT_OUT, at: RABBIT_AT });
        }
        // The family portrait: forms out of the swarm, holds still facing the room, flies back for the greeting.
        const famAt = C.at('family-constellation'), pEnd = C.at('title') + PORTRAIT_OUT - famAt;
        if (local > famAt && local < famAt + pEnd) {
          // undo the wall canvas's non-square pixels so the faces keep their proportions
          const k = aspectFix(env, w, h);
          ctx.save(); ctx.translate(PORTRAIT.x * w, 0); ctx.scale(k, 1); ctx.translate(-PORTRAIT.x * w, 0);
          portraitSwarm(ctx, w, h, bt, local - famAt, { data: FAMILY_PORTRAIT, ...PORTRAIT, alpha: A, end: pEnd, hold: [3.5, pEnd - 2.5],
            source: { cloud: formation(local, sequence()), cx: SWARM.cx, cy: SWARM.cy, scale: SWARM.scale } });
          ctx.restore();
        }
        // The swarm: sparks gather, hand over to the portrait, then spell the greeting.
        const handOff = clamp((local - famAt) / 2.5) * (1 - clamp((local - C.at('title') + 0.5) / 2));
        if (fam > 0 && handOff < 0.99) {
          const text = local >= C.at('title');
          const settle = text ? C.prog(local, 'title', { after: 4.5 }) : 0;
          renderCloud(ctx, w, h, bt, formation(local, sequence()), {
            ...SWARM,
            // the figure turns gently; the words face the audience once formed
            rotY: (0.42 * Math.sin(bt * 0.2)) * (1 - settle) + 0.08 * Math.sin(bt * 0.3) * settle,
            rotX: 0.1 * Math.sin(bt * 0.14) * (1 - settle),
            color: text ? sweepColors(['gold', 'gold', 'snow', 'candle'], bt, 0.1, 0.35) : sweepColors(['gold', 'candle', 'rose', 'gold'], bt, 0.08),
            alpha: A * Math.min(1, fam * 4) * (1 - handOff) * (0.9 + 0.1 * bar),
            size: text ? 0.85 : 1,
          });
        }
        // Santa's goodnight (WP-14a): one slow pass over the tree, left of the greeting, waving once.
        const gk = (local - C.at('title') - NIGHT_AT) / NIGHT_LEN;
        if (gk > 0 && gk < 1) {
          const night = (k) => [(0.06 + k * 0.42) * w, (0.13 - Math.sin(k * Math.PI) * 0.06) * h];
          sleigh(ctx, w, h, night, gk, local - C.at('title') - NIGHT_AT, A, { id: GOODNIGHT, edge: 0.15 });
        }
        break;
      }
      case 'rightStrip':
        skyBase(zoneId, ctx, w, h, soft);
        stripSnow(ctx, w, h, soft, 0.4 + 0.4 * B.steps(local, C.at('wave'), 8), A);
        break;
      case 'backdrop':
        // Gold sparkle snow behind the pets' wave (WP-08).
        snowfall(ctx, w, h, soft, { color: 'gold', density: 0.25 * C.env(local, 'wave', 'title', 2, 3), layers: 2, alpha: A });
        break;
      case 'stage':
        footlights(ctx, w, h, bt, { warm: A * (0.85 + 0.15 * pulse), chase: 0.5 + 0.4 * C.env(local, 'ripple', 'sleigh', 0.5, 4), speed: 2 / B.beatLen });
        break;
      case 'box1': case 'box1Side': case 'box2': case 'box2Side': {
        const f = boxFace(zoneId);
        // During the pets' wave the beat faces dim to the story scenes' soft tower glow (WP-08c), so the cats stand
        // on a lit gift tower without it pulling focus.
        const wv = C.env(local, C.at('wave') - 2.5, PETS_OUT + 1, 2, 2);
        boxFaces(ctx, w, h, local, { beats: B, shift: f.top ? 0 : B.beatLen / 2, mode: fw > 0.5 ? 'all' : 'cells', face: f.face,
          colors: f.top ? ['plum', 'rose'] : ['cranberry', 'gold'], level: A * (0.4 + 0.4 * fw) * (1 - 0.5 * fam) * (1 - 0.75 * wv), seed: f.top ? 5 : 6 });
        towerGlow(ctx, w, h, t, { face: f.face, top: f.top, level: f.top ? 0.16 : 0.13, alpha: A * wv });
        // WP-17: the boxes answer the tree: through the fireworks a light sweep runs round the tower on every bar,
        // half a bar after the tree's tip flares (side → front on the top box, the other way on the bottom one).
        const fwOn = C.env(local, C.at('fireworks'), C.at('wave') - 2, 0.5, 1.5);
        if (fwOn > 0) {
          const age = (B.at(local).barPhase + 0.5) % 1;
          wrapSweep(ctx, w, h, local, { p: f.top ? -0.3 + age * 2.6 : 2.3 - age * 2.6, face: f.face, color: f.top ? 'rose' : 'gold', alpha: 0.55 * A * fwOn * (1 - wv) });
        }
        // WP-20: the cottage opens for the wave: the cats in their windows, the rabbit in the door.
        cottageFace(ctx, w, h, t, { box: f.box, face: f.face, alpha: A * wv, stage: true });
        if (wv > 0) {
          const SL = stagePets(zoneId, ctx, w, h, t, env, WAVES, local, { inAt: C.at('wave') - 2.2, outAt: PETS_OUT, alpha: A * wv });
          if (SL) drawGuest(ctx, SL, 'rabbit', RABBIT, local, { ...SL.guest, here: zoneId, flip: true, inAt: C.at('wave') - 2.2, outAt: RABBIT_OUT, at: RABBIT_AT });
          SL?.frames();
        }
        break;
      }
      case 'tree': {
        // Mega-tree: a warm shockwave rolls down from the lit star on the first two downbeats, then a rainbow helix
        // turns through the fireworks; quiet gold plasma under the family constellation.
        const lt = bt - (t - local), spin = lt * 0.45;
        // WP-17: a climb into the fireworks, the tip on fire through them (brighter on each bar), a heartbeat under
        // the family constellation, and a gold wipe as the greeting is spelt.
        const FW = C.at('fireworks'), TI = C.at('title');
        megaTree(ctx, w, h, lt, { spin, alpha: A, mask: env?.zone?.mask, gain: 0.35, layers: [
          { pattern: 'climb', t: local, params: { t0: FW - 4, dur: 4, count: 3, turns: 2.5 }, colors: ['gold', 'snow', 'rose'], alpha: 1 },
          { pattern: 'tipFire', params: { reach: 0.3 }, colors: ['gold', 'candle'], alpha: C.env(local, FW, C.at('wave') - 2, 0.5, 2) * (0.6 + 0.4 * bar) },
          { pattern: 'heartbeat', t: local, params: { period: B.beatLen * B.perBar, floor: 0.2 }, colors: ['rose', 'candle'], alpha: 0.35 * fam },
          { pattern: 'wipe', t: local, params: { t0: TI, dur: 2 }, colors: ['gold'], alpha: 0.55 * (1 - C.prog(local, TI + 4, TI + 9)) },
          ...[0, 1].map((j) => ({ pattern: 'shockwave', t: local, params: { t0: B.time(j * B.perBar), u0: 0, k0: 0, speed: 0.55, width: 0.09, life: 2.6 }, colors: ['candle'] })),
          { pattern: 'helix', params: { count: 4, turns: 2, speed: 0.4, width: 0.15 }, colors: ['gold', 'cranberry', 'pine', 'ice', 'plum', 'rose'], alpha: C.prog(local, 2, 5) * (1 - 0.8 * fam) * (0.85 + 0.15 * pulse) },
          { pattern: 'twinkle', colors: ['gold', 'snow'], alpha: 0.55 },
          { pattern: 'plasma', colors: ['gold', 'candle', 'gold', 'rose'], alpha: 0.45 * fam * (0.8 + 0.2 * bar) },
        ] });
        break;
      }
      case 'star': {
        const on = this.options.projectedStar;
        if (on) projectedStar(ctx, w, h, bt, { alpha: A * (0.85 + 0.15 * pulse), spin: 1 });
        starHalo(ctx, w, h, t, { intensity: A * (on ? 0.7 : 0.38) * (0.8 + 0.25 * bar), pulse: 0, size: 0.5 });
        sparkleBurst(ctx, w, h, local, { t0: 0.2, count: 26, spread: 0.7, colors: ['gold', 'candle', 'snow'], duration: 2.4, alpha: A });
        break;
      }
    }
    // Theatre curtains (WP-13a): they close once the greeting has been read, before the fade to the pre-show.
    if (zoneId === 'wall' || zoneId === 'rightStrip') {
      curtains(ctx, w, h, t, { open: curtainOpen(local, { closeAt: C.at('title') + CURTAIN_AFTER_TITLE, dur: 5 }), zone: zoneId === 'wall' ? 'wall' : 'strip' });
    }
  },
};
