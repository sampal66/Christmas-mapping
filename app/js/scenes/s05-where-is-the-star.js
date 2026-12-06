// s05 · ¿Dónde está la estrella? (1:00). Alaska regroups the team, a soft jingle spooks Connor (he lies flat, paws
// over his eyes), Gandalf hears Santa's bells, then the old film flickers on and Mickey
// (fx/mickey-film.js, WP-21: a 1928 cartoon on an old film screen; no Mickey clip exists) whistles and points up:
// everyone looks up (TREATMENT §04, SCRIPT §03).
import { cueSheet, loadFonts, mickeyFilm, MICKEY_TIMING } from '../fx/index.js';
import { skyBase, BOX_ZONES, storyTower, storyTree, storyAlpha } from './common.js';
import { easeInOutSine, clamp } from '../fx/util.js';
import { stripStockings, pixelAspect } from '../fx/strip.js';
import { stageLayout, storyChimney, stagePets, drawPets, preloadTracks, talk, look, act, chain } from './stage.js';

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
      return;
    }
    if (zoneId === 'backdrop') {
      mickeyFilm(ctx, w, h, t, local - c('mickey-in'), { x: 0.26, y: 0.5, size: 0.21 });
      return;
    }
    if (zoneId === 'rightStrip') {
      // WP-13a: stockings hang round the corner and swing when the jingle spooks Connor, then settle.
      skyBase(zoneId, ctx, w, h, t);
      const a = easeInOutSine(clamp(local / 3)) * (1 - easeInOutSine(clamp((local - c('out')) / (duration - c('out')))));
      stripStockings(ctx, w, h, t, { alpha: a, jingle: local - c('jingle'), k: pixelAspect(env, w, h) });
      return;
    }
    if (zoneId !== 'wall') return;
    skyBase(zoneId, ctx, w, h, t);
    const L = stageLayout(env, w, h);
    storyChimney(ctx, L, t, storyAlpha(local, c('out'), duration));
    drawPets(ctx, L, tracks, local, { inAt: c('regroup'), outAt: c('out') });
  },
};
