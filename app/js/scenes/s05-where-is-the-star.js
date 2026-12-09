// s05 · ¿Dónde está la estrella? (1:00). Alaska regroups the team, a soft jingle spooks Connor (he lies flat, paws
// over his eyes), Gandalf hears Santa's bells, then the old film flickers on and Mickey
// (fx/mickey-film.js, WP-21: a 1928 cartoon on an old film screen; no Mickey clip exists) whistles and points up:
// everyone looks up (TREATMENT §04, SCRIPT §03).
// WP-24a (REVIEW C s05): while the team searches, a spotlight sweeps the room and stops on each pet as it acts (Alaska
// regrouping, Orion's yawn, a look round the side wall, Connor hiding, Gandalf's bells), then fades.
// When the film starts, a projector beam crosses from the side wall to Mickey's screen. Both in stage px
// (fx/room-story.js), drawn by every zone they cross.
import { cueSheet, loadFonts, mickeyFilm, MICKEY_TIMING } from '../fx/index.js';
import { skyBase, BOX_ZONES, storyTower, storyTree, storyAlpha } from './common.js';
import { easeInOutSine, clamp } from '../fx/util.js';
import { stripStockings, pixelAspect } from '../fx/strip.js';
import { stageLayout, storyChimney, stagePets, drawPets, preloadTracks, talk, look, act, chain, PET_SIZE } from './stage.js';
import { roomOf } from '../fx/spills.js';
import { searchLight, projectorBeam } from '../fx/room-story.js';
import { stageSpot } from '../fx/stage.js';
import { unitToStage } from '../homography.js';

const cues = [{ t: 0, name: 'regroup' }, { t: 15, name: 'jingle' }, { t: 30, name: 'mickey-in' }, { t: 45, name: 'mickey-out' }, { t: 45, name: 'cut' }, { t: 56, name: 'out' }];
const C = cueSheet(cues);
const duration = 60;
const c = C.at;

// Mickey points up MICKEY_TIMING.point seconds after mickey-in; the pets follow his finger (staggered).
const point = c('mickey-in') + MICKEY_TIMING.point;
const up = (p, i) => look(p, point + 0.6 + 0.25 * i, c('mickey-out') + 2);
const tracks = {
  alaska: [
    talk('alaska', c('regroup') + 1, 5.0),                                               // s05-alaska-01
    talk('alaska', c('jingle') + 11, 3.1),                                               // s05-alaska-02
    up('alaska', 0),
    talk('alaska', c('mickey-out') + 2, 5.6),                                            // s05-alaska-03
  ],
  orion: [
    act('s05-orion-yawn', c('regroup') + 6, c('regroup') + 11),                          // s05-orion-01: eye-roll + yawn (WP-14a)
    up('orion', 2),
    talk('orion', c('mickey-out') + 8, 2.5),                                             // s05-orion-02 (opt)
  ],
  connor: [
    chain(act('s05-connor-hide', c('jingle') + 2, point + 0.6), 's05-connor-peek', 5),  // s05-connor-01: stays down, peeking (WP-14a)
    up('connor', 1),
  ],
  gandalf: [
    act('s05-gandalf-bells', c('jingle') + 7, c('jingle') + 12.5),                      // s05-gandalf-01
    up('gandalf', 3),
  ],
};

// ---------- the spotlight and the projector beam (stage px) ----------
// The dogs' spots come from the wall's own layout (stageLayout is per zone), cached by the wall zone; the cats stand in
// the cottage windows, whose places every zone can read (stageSpot). Until the wall has drawn once, rough guesses.
let dogSpots = null, screen = null;
function cacheDogs(env, L, w, h) {
  const q = env?.zone?.quad;
  if (!q) return;
  const head = (p) => { const sl = L.slot[p], y = sl.y - L.H * sl.fit * PET_SIZE[p] * 0.55; return unitToStage(q, sl.x / w, y / h); };
  dogSpots = { alaska: head('alaska'), connor: head('connor') };
}
function windowAt(env, name) {
  const s = stageSpot(name);
  if (!s) return null;
  const [u0, v0, u1, v1] = s.rect;
  return env.stageOf?.(s.face === 'side' ? `${s.box}Side` : s.box, (u0 + u1) / 2, (v0 + v1) / 2) ?? null;
}
function spotStops(env, R) {
  const S = (id, u, v) => env.stageOf?.(id, u, v) ?? null;
  const H = R.H, dogs = dogSpots || { alaska: S('backdrop', 0.2, 0.82), connor: S('backdrop', 0.42, 0.8) };
  const stops = [
    { at: c('regroup') + 1.5, until: c('regroup') + 6.2, P: dogs.alaska, r: 0.11 * H },        // Alaska regroups the team
    { at: c('regroup') + 7.2, until: c('regroup') + 11.4, P: windowAt(env, 'orion'), r: 0.08 * H },   // Orion's yawn
    { at: c('regroup') + 12.8, until: c('jingle') + 0.4, P: S('rightStrip', 0.5, 0.55), r: 0.09 * H },  // a look round the side wall
    { at: c('jingle') + 1.8, until: c('jingle') + 6.4, P: dogs.connor, r: 0.13 * H },          // Connor, spooked, hides
    { at: c('jingle') + 7.4, until: c('jingle') + 12.6, P: windowAt(env, 'gandalf'), r: 0.08 * H },   // Gandalf hears the bells
  ];
  return stops.filter((s) => s.P);
}
function filmScreen(env, w, h) {
  // the screen as mickeyFilm places it (x 0.26, y 0.5, size 0.21, clamped inside the backdrop zone)
  const S = Math.min(w, h) * FILM.size, SW = 2.3 * S, SH = 1.8 * S;
  const cx = clamp(FILM.x * w, SW / 2 + 0.03 * w, w - SW / 2 - 0.03 * w), cy = clamp(FILM.y * h, SH / 2 + 0.03 * h, h - SH / 2 - 0.03 * h);
  const to = env.stageOf?.('backdrop', cx / w, cy / h), top = env.stageOf?.('backdrop', cx / w, (cy - SH * 0.42) / h);
  if (to && top) screen = { to, half: Math.hypot(top[0] - to[0], top[1] - to[1]) };
}
const FILM = { x: 0.26, y: 0.5, size: 0.21 };
const T = MICKEY_TIMING;
function roomTouches(ctx, w, h, t, local, env) {
  const R = roomOf(env, w, h);
  if (!R) return;
  searchLight(ctx, R, local, spotStops(env, R), { from: env.stageOf?.('wall', 0.98, 0.01) });
  const age = local - c('mickey-in');
  const iris = easeInOutSine(clamp((age - T.frame) / T.on)) * (1 - easeInOutSine(clamp((age - T.fade) / (T.end - T.fade - 0.6))));
  if (iris <= 0.005) return;
  const sc = screen || { to: env.stageOf?.('backdrop', 0.27, 0.5), half: 0.08 * R.H };
  projectorBeam(ctx, R, t, { from: env.stageOf?.('rightStrip', 0.5, 0.22), to: sc.to, half: sc.half, alpha: 0.85 * iris, flick: Math.sin(t * 1.3) });
}

export default {
  id: 's05-where-is-the-star',
  title: 's05 · ¿Dónde está la estrella?',
  duration,
  cues,
  story: true,
  zones: ['backdrop', 'wall', ...BOX_ZONES, 'tree', 'rightStrip'],
  enter() { loadFonts(); preloadTracks(tracks); },
  draw(zoneId, ctx, w, h, t, local, env) {
    // WP-13b: the window beside Connor flickers while he hides, then settles as he peeks out.
    const flicker = easeInOutSine(clamp((local - c('jingle') - 2) / 1.5)) * (1 - easeInOutSine(clamp((local - point - 0.6) / 3)));
    if (storyTree(zoneId, ctx, w, h, t, local, c('out'), duration, env, 0)) return;   // WP-17: the tree breathes
    if (storyTower(zoneId, ctx, w, h, t, local, c('out'), duration, { flicker })) {
      stagePets(zoneId, ctx, w, h, t, env, tracks, local, { inAt: c('regroup'), outAt: c('out'), alpha: storyAlpha(local, c('out'), duration) })?.frames();
      roomTouches(ctx, w, h, t, local, env);
      return;
    }
    if (zoneId === 'backdrop') {
      filmScreen(env, w, h);           // no room touches here: the backdrop overlaps the wall, so they'd draw twice
      mickeyFilm(ctx, w, h, t, local - c('mickey-in'), FILM);
      return;
    }
    if (zoneId === 'rightStrip') {
      // WP-13a: stockings hang round the corner and swing when the jingle spooks Connor, then settle.
      skyBase(zoneId, ctx, w, h, t);
      const a = easeInOutSine(clamp(local / 3)) * (1 - easeInOutSine(clamp((local - c('out')) / (duration - c('out')))));
      stripStockings(ctx, w, h, t, { alpha: a, jingle: local - c('jingle'), k: pixelAspect(env, w, h) });
      roomTouches(ctx, w, h, t, local, env);
      return;
    }
    if (zoneId !== 'wall') return;
    skyBase(zoneId, ctx, w, h, t);
    const L = stageLayout(env, w, h);
    cacheDogs(env, L, w, h);
    storyChimney(ctx, L, t, storyAlpha(local, c('out'), duration));
    drawPets(ctx, L, tracks, local, { inAt: c('regroup'), outAt: c('out') });
    roomTouches(ctx, w, h, t, local, env);
  },
};
