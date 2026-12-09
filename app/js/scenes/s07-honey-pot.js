// s07 · El tarro de miel (1:15). Pooh floats down on his balloon; the star glows in his honey pot; he hands it down
// and Connor carries it a few steps toward the tree, looks up, and it rises from his mouth to settle above the tree
// tip (TREATMENT §04, SCRIPT §03; short carry: WP-08c).
// The star's motion is star-story.js's drawReturn: Pooh's pot and Connor's mouth are placed on its path.
import { cueSheet, loadFonts, easeInOutSine, clamp, additive, dot, glowSprite, rand } from '../fx/index.js';
import { drawReturn, RETURN_PATH, carryWalk, walkSpan } from './star-story.js';
import { stageLayout, stagePets, xfadeAlphas, drawPets, drawPetClip, preloadTracks, talk, look, act, CONNOR_MOUTH, PET_SIZE } from './stage.js';
import { preloadClips } from '../fx/clips.js';
import { BOX_ZONES, storyTower, storyTree, storyAlpha, skyBase } from './common.js';
import { stripStarPath, stripIcicles, pixelAspect } from '../fx/strip.js';

const cues = [{ t: 0, name: 'pooh-in' }, { t: 15, name: 'found' }, { t: 30, name: 'carry' }, { t: 50, name: 'fly' }, { t: 60, name: 'settle' }, { t: 71, name: 'out' }];
const C = cueSheet(cues);
const duration = 75;
const c = C.at;

const POOH = 's07-pooh-float', POOH_HOLD = 's07-pooh-hold', POOH_WAVE = 's07-pooh-wave';
// Pooh's 10 s clip floats, looks in the pot and holds it out; it starts 3 s in so the pot is held out (its last
// frame) at `found` − 2. Then (WP-14a) the hold loop (balloon bob, kind look down, mouth moving on s07-pooh-01) while
// the star is in his pot, and the wave goodbye as he floats away. Both start on the float clip's last frame; each
// clip's anchor is where the pot is in that clip's first frame, so the pot stays on the star's path through the
// changes.
const POOH_START = c('pooh-in') + 3;
const POOH_POT = { [POOH]: [0.75, 0.8], [POOH_HOLD]: [0.84, 0.786], [POOH_WAVE]: [0.872, 0.801] };
const POOH_CLIPS = [[POOH, POOH_START, false], [POOH_HOLD, c('found') - 2, true], [POOH_WAVE, c('carry') + 1, false]];
const POOH_XFADE = 0.3;
const POOH_H = 0.36;                     // share of the wall height, balloon included

const settleLook = (p, i) => look(p, c('fly') + 1 + 0.3 * i, duration);   // follow the star up to the tree tip
// Connor's walk: the carry clip's time follows the distance walked (star-story.js WALK), so the paws never skate.
const [WALK_AT] = walkSpan(C);
const WALK_EV = { ...act('s07-connor-carry', WALK_AT, c('fly'), true), time: (local) => carryWalk(local, C).clip };
const tracks = {
  // WP-24b: the cats lean out and watch the star in Pooh's pot, then follow it as Connor carries it
  gandalf: [look('gandalf', c('found') - 1, c('found') + 6.5), talk('gandalf', c('found') + 7, 2.9), look('gandalf', c('carry') + 2, c('fly')), settleLook('gandalf', 3), talk('gandalf', c('settle') + 6, 2.8)],
  alaska: [talk('alaska', c('found') + 10, 3.5), settleLook('alaska', 0)],
  orion: [look('orion', c('found') - 0.5, c('carry') + 4.5), talk('orion', c('carry') + 5, 4.5), look('orion', c('carry') + 9.5, c('fly')), settleLook('orion', 2)],
  connor: [
    act('s07-connor-brave', c('carry') + 1, c('carry') + 6),                            // s07-connor-01
    talk('connor', c('carry') + 10, 3.3),                                                // s07-connor-02
    WALK_EV,                                                                             // a few steps toward the tree
    look('connor', c('fly'), duration),                                                  // lifts his head: the star rises
  ],
};


/** Pooh's pot on the wall (px) and his presence at `local`: drifts down, bobs, holds still with the star, floats off. */
function poohAt(w, h, local, env) {
  const pot = env?.from?.('backdrop', ...RETURN_PATH.pot) || [0.53 + RETURN_PATH.pot[0] * 0.47, RETURN_PATH.pot[1]];
  const enter = easeInOutSine(clamp((local - c('pooh-in') - 0.5) / 5));
  const leave = easeInOutSine(clamp((local - c('carry') - 2) / 7));
  const still = clamp((local - c('found') + 2) / 2) * (1 - clamp((local - c('carry')) / 2));  // no bob while it holds the star
  const bob = (1 - still) * Math.sin(local * 1.3) * 0.012 * h;
  const y = pot[1] * h - (1 - enter) * 0.55 * h - leave * 0.7 * h + bob;
  const x = pot[0] * w + leave * 0.06 * w + (1 - still) * Math.sin(local * 0.7) * 0.004 * w;
  return { x, y, enter, leave, alpha: enter * (1 - leave) };
}

// WP-24b: a honey-gold light trail behind Pooh's balloon: drops of honey light shed from under the balloon every
// DRIP s, each left where the balloon was when it fell, then sinking slowly, twinkling and fading; brighter while he
// drifts (so it trails his path in and away), a gentle drip while he holds still. Time-based: every drop's place is a
// function of its own release time.
const BALLOON = [-0.085, -0.13];          // under the balloon (its knot) from the pot, in wall heights
const DRIP = 0.12, DRIP_LIFE = 2.6;
function honeyTrail(ctx, w, h, local, env) {
  additive(ctx, 1, () => {
    const g = glowSprite('gold', 0.3), cnd = glowSprite('candle', 0.2);
    const now = poohAt(w, h, local, env).alpha;
    for (let n = Math.floor((local - DRIP_LIFE) / DRIP) + 1; n * DRIP <= local; n++) {
      const at = n * DRIP, age = local - at, P = poohAt(w, h, at, env), N = poohAt(w, h, at + 0.1, env);
      const speed = Math.hypot(N.x - P.x, N.y - P.y) / (0.1 * h);         // wall heights per second
      const a = Math.min(P.alpha, now) * (0.35 + 0.65 * clamp(speed * 5)) * (1 - age / DRIP_LIFE) * clamp(age / 0.2);
      if (a <= 0.01) continue;
      const s = rand(n * 1.93), x = P.x + BALLOON[0] * h + (s - 0.5) * 0.02 * h + Math.sin(age * 1.6 + n) * 0.004 * h;
      const y = P.y + BALLOON[1] * h + age * 0.045 * h;
      ctx.globalAlpha = a * (0.6 + 0.4 * Math.sin(age * 7 + n));
      dot(ctx, s < 0.65 ? g : cnd, x, y, h * (0.006 + 0.006 * rand(n * 3.1)));
    }
  });
}

/** Pooh: drifts down from above the wall, bobs on his balloon, holds still while the star is in his pot, floats off. */
function drawPooh(ctx, L, w, h, local, env) {
  const { x, y, enter, leave, alpha } = poohAt(w, h, local, env);
  if (enter <= 0 || leave >= 1) return;
  honeyTrail(ctx, w, h, local, env);
  const PL = { ...L, H: POOH_H * h };
  let i = 0;
  while (i + 1 < POOH_CLIPS.length && local >= POOH_CLIPS[i + 1][1]) i++;
  const one = ([id, at, loop], a) => drawPetClip(ctx, PL, 'pooh', id, local - at, { x, y, anchor: POOH_POT[id], alpha: a, loop });
  const k = i > 0 ? clamp((local - POOH_CLIPS[i][1]) / POOH_XFADE) : 1;
  const [a, b] = xfadeAlphas(k, alpha);                      // no see-through dip half-way (stage.js)
  if (k < 1) one(POOH_CLIPS[i - 1], a);
  // a clip that hasn't loaded yet keeps the previous one on screen rather than leaving a gap
  if (!one(POOH_CLIPS[i], b) && i > 0 && k >= 1) one(POOH_CLIPS[i - 1], alpha);
}

// WP-24b: the cats lean toward the star in their windows: right (toward Pooh's pot) while he holds it, then left as
// Connor carries it toward the tree, back upright as it flies. In units of the cat's height.
function catLean(local) {
  const toPot = easeInOutSine(clamp((local - c('found') + 1.5) / 1.5)) * (1 - easeInOutSine(clamp((local - c('carry')) / 2)));
  const toTree = easeInOutSine(clamp((local - c('carry') - 2) / 3)) * (1 - easeInOutSine(clamp((local - c('fly') - 1) / 2)));
  return 0.1 * (toPot - toTree);
}
const leaned = (SL, local) => {
  const d = catLean(local) * SL.H * 0.5 * SL.k;              // cats are ½ Connor (PET_SIZE)
  const out = {};
  for (const p of ['orion', 'gandalf']) if (SL.slot[p]) out[p] = { x: SL.slot[p].x + d };
  return out;
};

export default {
  id: 's07-honey-pot',
  title: 's07 · El tarro de miel',
  duration,
  cues,
  story: true,
  zones: ['wall', 'star', ...BOX_ZONES, 'tree', 'rightStrip'],
  enter() { loadFonts(); preloadTracks(tracks); preloadClips([POOH, POOH_HOLD, POOH_WAVE]); },
  draw(zoneId, ctx, w, h, t, local, env) {
    if (storyTree(zoneId, ctx, w, h, t, local, c('out'), duration, env, clamp((local - c('fly')) / (c('settle') + 2 - c('fly'))))) return;   // WP-17: the tree breathes
    if (storyTower(zoneId, ctx, w, h, t, local, c('out'), duration)) {
      // WP-20: the cats watch from their windows; Alaska stands on the roof (wall zone, below)
      stagePets(zoneId, ctx, w, h, t, env, tracks, local, { inAt: c('found') - 4, outAt: c('out'), override: (SL) => ({ ...leaned(SL, local), alaska: SL.onRoof() }), alpha: storyAlpha(local, c('out'), duration) })?.frames();
      return;
    }
    if (zoneId === 'rightStrip') {
      // WP-13a: the star's path home lights up round the corner while it is found and carried, then guides it in.
      skyBase(zoneId, ctx, w, h, t);
      const a = easeInOutSine(clamp((local - c('found')) / 3)) * (1 - easeInOutSine(clamp((local - c('settle') - 4) / (c('out') - c('settle') - 4))));
      stripStarPath(ctx, w, h, t, { alpha: a, fill: clamp((local - c('found') - 3) / (c('fly') - c('found') - 3)), k: pixelAspect(env, w, h) });
      // WP-24b: icicle lights dripping along the top
      stripIcicles(ctx, w, h, t, { alpha: storyAlpha(local, c('out'), duration) * easeInOutSine(clamp(local / 4)), k: pixelAspect(env, w, h) });
      return;
    }
    const L = zoneId === 'wall' ? stageLayout(env, w, h) : null;
    const unit = L ? L.H * L.k * PET_SIZE.connor : undefined;
    drawReturn(zoneId, ctx, w, h, t, local, env, C, () => {
      // WP-20: the cats are in the cottage windows (box zones above); Alaska keeps watch from its roof, clear of Connor.
      drawPooh(ctx, L, w, h, local, env);
      // Connor faces left (toward the tree) all scene, his mouth on the star's path: at PAW, then a few steps
      // toward the tree.
      const P = (v) => { const q = env?.from?.('backdrop', ...v) || [0.53 + v[0] * 0.47, v[1]]; return [q[0] * w, q[1] * h]; };
      const mouthX = P(RETURN_PATH.paw)[0] - carryWalk(local, C).d * unit;
      const alaska = L.onRoof();
      drawPets(ctx, L, tracks, local, {
        inAt: c('found') - 4, outAt: c('out'),
        override: {
          connor: { x: mouthX + CONNOR_MOUTH * L.H * L.k * PET_SIZE.connor, flip: true },
          ...(alaska && { alaska }),
        },
      });
    }, { unit });
  },
};
