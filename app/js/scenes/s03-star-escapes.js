// s03 · La estrella se escapa (1:15). The pets decorate (Alaska bossing, Orion grumbling), the narrator tells the
// tradition, Gandalf bats the star, it bounces off the gift tower and escapes into the sky (TREATMENT §04, SCRIPT §03).
// The star's motion is star-story.js's drawEscape; the pets (stage.js) act on the SCRIPT §03 cues around it.
// WP-24a (REVIEW C s03): from the tower top the star zig-zags round the room (wall → cottage faces → side wall → back
// to the wall) before it flies off, drawn in stage px by every zone (fx/room-story.js); the pets are on their
// look-up clips the whole time. The side wall has a garland swag whose bulbs swing as the star passes and escapes.
import { cueSheet, loadFonts, clamp } from '../fx/index.js';
import { drawEscape } from './star-story.js';
import { BOX_ZONES, storyTower, storyTree, storyAlpha, skyBase } from './common.js';
import { stripGarland, pixelAspect } from '../fx/strip.js';
import { roomOf } from '../fx/spills.js';
import { zigPath, zigStar } from '../fx/room-story.js';
import { stageLayout, storyChimney, stagePets, drawPets, preloadTracks, talk, look, act } from './stage.js';

const cues = [{ t: 0, name: 'pets-in' }, { t: 15, name: 'tradition' }, { t: 40, name: 'bat' }, { t: 50, name: 'escape' }, { t: 71, name: 'out' }];
const C = cueSheet(cues);
const duration = 75;
const c = C.at;

// Clip timeline per pet (SCRIPT §03: cue + offset, ≈ s = line length). Look-ups chain into their look-loop (WP-14a).
// The zig-zag: legs (s) from the tower top (where drawEscape drops the star at bat + 2.6) round the room.
const ZIG_T0 = c('bat') + 2.6, ZIG_LEGS = [0.9, 0.9, 1.0, 1.1, 1.4];
let zigCache = null;
function zigFor(env) {
  const S = (id, u, v) => env?.stageOf?.(id, u, v) ?? null;
  const way = [S('box1', 0.5, -0.06), S('box1', 0.2, 0.62), S('box2', 0.78, 0.45), S('rightStrip', 0.5, 0.72), S('rightStrip', 0.45, 0.28), S('wall', 0.7, 0.3)];
  if (!way[0] || !way[5]) return null;
  const key = JSON.stringify(way);
  if (zigCache?.key !== key) zigCache = { key, Z: zigPath(way, ZIG_T0, ZIG_LEGS, 0.22) };
  return zigCache.Z;
}
// the garland swings when the star brushes past it on the side wall and again as the narrator says it escaped
const swayAt = (local, Z) => [...(Z ? Z.touches.slice(2, 4) : []), c('escape')].reduce((v, t0) => {
  const a = local - t0;
  return a < 0 ? v : v + Math.sin(a * 5.5) * Math.exp(-a * 1.1);
}, 0);

const lookAll = (p, i) => look(p, c('tradition') + 11 + 0.3 * i, c('tradition') + 17);    // "its light guides Santa"
const tracks = {
  alaska: [
    act('s03-alaska-boss', c('pets-in') + 2, c('pets-in') + 8),                        // s03-alaska-01
    lookAll('alaska', 0),
    act('s03-alaska-nooo', c('bat') + 1, c('bat') + 6),                                  // s03-alaska-02
    look('alaska', c('bat') + 6, c('escape') + 17),
    talk('alaska', c('escape') + 17, 2.9),                                               // s03-alaska-03
  ],
  orion: [
    talk('orion', c('pets-in') + 9, 4.3),                                                // s03-orion-01
    lookAll('orion', 2),
    look('orion', c('bat') + 3, c('escape') + 10),
    talk('orion', c('escape') + 10, 2.8),                                                // s03-orion-02
  ],
  gandalf: [
    lookAll('gandalf', 3),
    act('s03-gandalf-ready', c('bat') - 10.5, c('bat') - 5.5),                          // eyes on the star, wiggle, swat (WP-14a)
    // s03-gandalf-01 starts at bat −5.5 on the talk loop; the bat clip's swipe lands 2.5 s in, so it starts at
    // bat −3 and the knock lands on `bat`, where drawEscape knocks the star off the tree.
    talk('gandalf', c('bat') - 5.5, 2.5),
    act('s03-gandalf-bat', c('bat') - 3, c('bat') + 3),
    look('gandalf', c('bat') + 3, c('escape') + 1),
    act('s03-gandalf-oops', c('escape') + 1, c('escape') + 7),                          // s03-gandalf-02
    talk('gandalf', c('escape') + 14, 2.8),                                              // s03-gandalf-03
  ],
  connor: [
    lookAll('connor', 1),
    look('connor', c('bat') + 3, c('escape') + 5),
    talk('connor', c('escape') + 5, 3.4),                                                // s03-connor-01 (opt)
  ],
};

export default {
  id: 's03-star-escapes',
  title: 's03 · La estrella se escapa',
  duration,
  cues,
  story: true,                 // storytelling pace: no beat grid (DESIGN_SYSTEM §06)
  zones: ['wall', 'star', ...BOX_ZONES, 'tree', 'rightStrip'],
  enter() { loadFonts(); preloadTracks(tracks); },
  draw(zoneId, ctx, w, h, t, local, env) {
    if (storyTree(zoneId, ctx, w, h, t, local, c('out'), duration, env, 1 - clamp((local - c('bat')) / 3))) return;   // WP-17: the tree breathes
    if (storyTower(zoneId, ctx, w, h, t, local, c('out'), duration)) {
      stagePets(zoneId, ctx, w, h, t, env, tracks, local, { inAt: c('pets-in'), outAt: c('out'), alpha: storyAlpha(local, c('out'), duration) })?.frames();
      const Z = zigFor(env);
      if (Z) { const R = roomOf(env, w, h); zigStar(ctx, R, local, Z, { size: R ? R.H * 0.034 : 0 }); }
      return;
    }
    const Z = zigFor(env), R = Z && roomOf(env, w, h), size = R ? R.H * 0.034 : 0;
    if (zoneId === 'rightStrip') {
      // WP-24a: a garland swag along the top of the side wall (it replaces WP-13a's falling star: the real star now
      // comes round the corner itself).
      skyBase(zoneId, ctx, w, h, t);
      stripGarland(ctx, w, h, t, { alpha: storyAlpha(local, c('out'), duration), sway: swayAt(local, Z), k: pixelAspect(env, w, h) });
      zigStar(ctx, R, local, Z, { size });
      return;
    }
    drawEscape(zoneId, ctx, w, h, t, local, env, C, () => {
      const L = stageLayout(env, w, h);
      storyChimney(ctx, L, t, storyAlpha(local, c('out'), duration));
      drawPets(ctx, L, tracks, local, { inAt: c('pets-in'), outAt: c('out') });
    }, { zig: Z });
    if (zoneId === 'wall') zigStar(ctx, R, local, Z, { size });
  },
};
