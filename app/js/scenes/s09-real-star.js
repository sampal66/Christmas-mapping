// s09 · La estrella de verdad (live hold). The projected star bows twice and fades into a soft gold halo that
// marks where the real star goes; dim starfield; the tree zone stays dark so Papá and {BABY} aren't lit in the
// face. The timeline loops [hold-start, hold-end] until the operator taps Continue (TREATMENT §05).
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

export default {
  id: 's09-real-star',
  title: 's09 · La estrella de verdad (live)',
  duration,
  cues,
  beats,
  // Offsets within the scene; index.js turns them into a timeline hold point.
  hold: { loop: [C.at('hold'), C.at('out')] },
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
      case 'tree':
        // Dark on purpose (no one lit in the face), except (WP-24b) one soft gold ring of light rising up the cone
        // toward the topper every 4 s during the hold (3 per loop pass, seamless); it fades out before the top 30 %.
        megaTree(ctx, w, h, lt, { alpha: 0.4 * easeInOutSine(prog(local, 6, 9)), size: 0.85, mask: env?.zone?.mask, gain: 0.3, layers: [
          { pattern: 'rise', params: { period: 4, width: 0.07, clear: 0.3 }, colors: ['gold', 'candle'], alpha: 1 },
        ] });
        break;
    }
  },
};
