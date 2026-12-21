// s09 · La estrella de verdad (live hold). The projected star bows twice and fades into a soft gold halo that
// marks where the real star goes; dim starfield; the tree zone stays dark so Papá and {BABY} aren't lit in the
// face. The timeline loops [hold-start, hold-end] while a 15 s countdown fills the tree with light from the bottom up,
// then the show goes on by itself (owner 2026-12-20; the old wait-for-Continue is an option in the panel).
// Everything inside the loop repeats with a period that divides LOOP exactly, so the seam is invisible.
import { BEATMAPS } from './beatmaps.js';
import { cueSheet, beatGrid, projectedStar, starHalo, twinkleStars, megaTree, easeInOutSine, prog } from '../fx/index.js';
import { stripStarArrow, pixelAspect } from '../fx/strip.js';
import { skyBase } from './common.js';

const LOOP = 12;                            // seconds per loop pass = 6 bars of 4/4 at 120 bpm = one Twinkle melody pass
// Music (WP-15): a celesta / music-box "Twinkle, Twinkle, Little Star", 120 bpm 4/4; the mix splices it so the hold
// loops exactly one 6-bar melody pass (see MUSIC in tools/master-mix.js). LOOP must stay a whole number of bars so the
// seam is invisible; the tracked beat times are in scenes/beatmaps.js.
const beats = { bpm: 120, ...BEATMAPS['s09-real-star'] };
const B = beatGrid(beats);
const cues = [
  { t: 0, name: 'bow' },
  { t: 8, name: 'hold' },
  { t: 8, name: 'cut' },
  { t: 8 + LOOP, name: 'out' },
];
const C = cueSheet(cues, B);
const duration = 8 + LOOP + 2;

const scene = {
  id: 's09-real-star',
  title: 's09 · La estrella de verdad (live)',
  duration,
  cues,
  beats,
  // Offsets within the scene; index.js turns them into a timeline hold point.
  hold: { loop: [C.at('hold'), C.at('out')] },
  charge: null,                // real-star countdown progress 0..1 (main.js), null when no countdown runs
  zones: ['star', 'backdrop', 'rightStrip', 'wall', 'tree'],
  draw(zoneId, ctx, w, h, t, local, env) {
    // Loop-relative beat time: warp() advances exactly LOOP per loop pass, so periodic motion still lines up.
    const lt = B.warp(local) - B.warp(C.at('hold'));
    const bar = B.barPulse(local);           // once per bar: the halo breathes with the waltz
    // The sky dims from the full base to 75% during the bow, then stays put through the loop.
    const level = 1 - 0.25 * easeInOutSine(prog(local, 0, 6));
    switch (zoneId) {
      case 'star': {
        // Two gentle bows, one per bar (2 s each, TREATMENT §05), then the star melts into the halo.
        const bow = local < 4 ? Math.sin((local / 2) * Math.PI) ** 2 : 0;
        const starA = 1 - easeInOutSine(prog(local, 4, 7));
        projectedStar(ctx, w, h, t, { alpha: starA * (0.75 + 0.25 * bow), size: 0.36 * (1 + 0.07 * bow) });
        starHalo(ctx, w, h, lt, { intensity: (0.68 + 0.12 * bar) * easeInOutSine(prog(local, 4, 7.5)), pulse: 0, size: 0.48 });
        break;
      }
      case 'wall':
        skyBase(zoneId, ctx, w, h, lt, { level, period: LOOP, stars: 0.8 });
        break;
      case 'rightStrip':
        skyBase(zoneId, ctx, w, h, lt, { level, period: LOOP, stars: 0.8 });
        // WP-24b: a soft gold arrow of stars round the corner, pointing to the tree (chase every 3 s: divides LOOP)
        stripStarArrow(ctx, w, h, lt, { alpha: 0.75 * easeInOutSine(prog(local, 5, 8)), per: 3, k: pixelAspect() });
        break;
      case 'backdrop':
        twinkleStars(ctx, w, h, lt, { seed: 49, density: 0.2, alpha: 0.5 * level, period: LOOP });
        break;
      case 'tree': {
        // Mostly dark (no one lit in the face): (WP-24b) one soft gold ring of light rising up the cone every 4 s
        // (3 per loop pass, seamless), fading out before the top 30 %. Owner 2026-12-20: during the 15 s real-star
        // countdown the tree "charges": warm light fills it from the base to the tip in step with the countdown
        // (`charge`, 0..1, set by main.js), and stays full through the out to the finale. Kept soft (gain, alpha).
        const q = scene.charge ?? (local > C.at('out') ? 1 : 0);
        megaTree(ctx, w, h, lt, { alpha: 0.4 * easeInOutSine(prog(local, 6, 9)) + 0.25 * q, size: 0.85, mask: env?.zone?.mask, gain: 0.3, layers: [
          { pattern: 'rise', params: { period: 4, width: 0.07, clear: 0.3 }, colors: ['gold', 'candle'], alpha: 1 - q },
          { pattern: 'wipe', params: { t0: lt - q, dur: 1, edge: 0.1 }, colors: ['candle', 'gold'], alpha: q > 0 ? 1 : 0 },
        ] });
        break;
      }
    }
  },
};

export default scene;
