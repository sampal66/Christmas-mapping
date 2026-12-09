// Right-wall strip motions (WP-13a, WP-12 P1): one calm, music-led motion per scene on the narrow strip round the
// corner, so the picture wraps the room instead of leaving plain sky there. Each draws on top of the strip's sky
// base. The strip canvas is tall and narrow with non-square pixels, so shapes are drawn through `squash` (x scaled by
// the zone's pixel aspect) to keep their proportions.
import { rgba, mix } from '../palette.js';
import { TAU, rand, clamp, easeInOutSine, glowSprite, dot, additive, zoneAspect, setZoneAspect, makeCanvas } from './util.js';
import { drawToy, TOY_NAMES } from './toys.js';
import { aurora } from './cosmos.js';

/** Pixel aspect of the zone being drawn (height-per-pixel ÷ width-per-pixel on the wall): x sizes are multiplied by it.
 * Since WP-19 the renderer sets it per zone (util.js setZoneAspect, incl. the iPad's fill-screen stretch). */
export function pixelAspect() {
  return zoneAspect();
}

function squash(ctx, x, y, k, fn) {
  // the strip corrects whole shapes here, so the per-dot correction (setZoneAspect, WP-19) is off inside
  const z = zoneAspect(); setZoneAspect(1);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, 1); fn(); ctx.restore();
  setZoneAspect(z);
}

/** s02: sparkles drifting slowly up the strip; `t` is the beat clock, so they surge a little on each beat. */
export function stripSparkleDrift(ctx, w, h, t, { alpha = 1, colors = ['gold', 'snow', 'ice'], density = 1, k = 1 } = {}) {
  const n = Math.round(26 * density);
  additive(ctx, alpha, () => {
    for (let i = 0; i < n; i++) {
      const sp = 0.035 + rand(i + 0.3) * 0.05;                         // share of the height per second
      const v = 1.05 - ((rand(i + 0.1) + t * sp) % 1) * 1.1;
      const u = 0.12 + rand(i + 0.2) * 0.8 + 0.04 * Math.sin(t * 0.5 + i);
      const tw = 0.55 + 0.45 * Math.sin(t * (1.1 + rand(i + 0.4)) + i * 2.3);
      const edge = clamp(v / 0.15) * clamp((1 - v) / 0.15);              // fade in at the bottom, out at the top
      ctx.globalAlpha = alpha * tw * edge;
      const r = h * (0.008 + rand(i + 0.5) * 0.012);
      squash(ctx, u * w, v * h, k, () => dot(ctx, glowSprite(colors[i % colors.length], 0.3), 0, 0, r));
    }
  });
}

/**
 * s03: a falling star streaks down across the strip and leaves a sparkle trail that lingers and fades.
 * age = seconds since it starts; it crosses in `dur` s, and the trail is gone `linger` s later.
 */
export function stripFallingStar(ctx, w, h, age, { alpha = 1, dur = 2.6, linger = 4, k = 1 } = {}) {
  if (age < 0 || age > dur + linger) return;
  const path = (p) => [(0.85 - 0.6 * p) * w, (0.06 + 0.78 * easeInOutSine(p) ** 1.1) * h];
  const head = clamp(age / dur);
  additive(ctx, alpha, () => {
    const sp = glowSprite('gold', 0.3), sn = glowSprite('snow', 0.3);
    for (let j = 0; j < 40; j++) {
      const p = (j / 40) * head;
      const since = age - p * dur;                                        // seconds since the head passed here
      const fade = clamp(1 - since / linger);
      if (fade <= 0) continue;
      const [x, y] = path(p);
      ctx.globalAlpha = alpha * 0.7 * fade;
      const jx = Math.sin(j * 1.9 + age * 2) * w * 0.03;
      squash(ctx, x + jx, y + since * h * 0.02, k, () => dot(ctx, j % 3 ? sp : sn, 0, 0, h * 0.007 * (0.6 + fade)));
    }
    if (head < 1) {
      const [x, y] = path(head);
      ctx.globalAlpha = alpha;
      squash(ctx, x, y, k, () => { dot(ctx, glowSprite('candle', 0.12), 0, 0, h * 0.05); dot(ctx, sn, 0, 0, h * 0.018); });
    }
  });
}

// s04 (WP-24a, REVIEW B6): a toy shelf on the side wall. Two warm wooden shelves, three toys on each; on every pop a
// toy hops off (a little jump, then it tumbles down the strip into the toy rain) and a fresh one twinkles back in 4 s
// later. `pops`: the scene's pop times (s); `beat` 0..1 makes the toys bob. Time-based: `local` = scene seconds.
const SHELF = [['nutcracker', 'giftGreen', 'train'], ['bell', 'yarn', 'honeyPot']];
export function stripToyShelf(ctx, w, h, local, { alpha = 1, pops = [], beat = 0, k = 1 } = {}) {
  if (alpha <= 0.01) return;
  const P = [...pops].sort((a, b) => a - b);
  const size = Math.min(h * 0.05, (w / k) * 0.24);
  SHELF.forEach((row, r) => {
    const y = h * (0.4 + 0.24 * r);
    // the plank and two brackets, lit softly from above
    squash(ctx, w / 2, y, k, () => {
      const pw = Math.min(w / k * 0.86, size * 4.2), th = size * 0.14;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = mix('#7a4a26', 'candle', 0.15); ctx.fillRect(-pw / 2, 0, pw, th);
      ctx.fillStyle = rgba('candle', 0.7); ctx.fillRect(-pw / 2, 0, pw, th * 0.25);
      ctx.fillStyle = mix('#5a3418', 'candle', 0.1);
      for (const s of [-0.32, 0.32]) { ctx.beginPath(); ctx.moveTo(s * pw, th); ctx.lineTo(s * pw, th + size * 0.45); ctx.lineTo(s * pw + Math.sign(s) * -size * 0.3, th); ctx.closePath(); ctx.fill(); }
      ctx.globalAlpha = 1;
    });
    row.forEach((name, i) => {
      const n = r * 3 + i;
      // the latest pop that belongs to this toy (pops are dealt round the six toys)
      let age = Infinity;
      P.forEach((t, j) => { if ((j * 4 + 1) % 6 === n && local >= t) age = local - t; });
      const x = w * (0.5 + (i - 1) * 0.26), y0 = y - size * 0.45;
      const back = clamp((age - 4) / 0.5);
      if (age < 4) {
        // hop off: up, out and down the strip, turning, fading near the bottom
        const vx = (i - 1 || 0.6) * w * 0.12, up = size * 1.4, g = h * 1.6;
        const yy = y0 - Math.sqrt(2 * g * up) * age + 0.5 * g * age * age;
        const a = alpha * clamp(1 - (yy - h * 0.85) / (h * 0.12));
        if (a > 0.01) squash(ctx, x + vx * Math.min(age, 1.2), yy, k, () => drawToy(ctx, name, 0, 0, size, age * 4 * (i - 1 || 1), a));
        if (age < 0.4) additive(ctx, alpha * (1 - age / 0.4), () => squash(ctx, x, y0, k, () => dot(ctx, glowSprite('gold', 0.3), 0, 0, size * 0.7)));
        return;
      }
      const bob = 1 + 0.04 * beat;
      squash(ctx, x, y0 - size * 0.02 * beat, k, () => drawToy(ctx, name, 0, 0, size * bob * (age === Infinity ? 1 : easeInOutSine(back)), 0, alpha));
      if (back > 0 && back < 1) additive(ctx, alpha * Math.sin(back * Math.PI), () => squash(ctx, x, y0, k, () => dot(ctx, glowSprite('snow', 0.3), 0, 0, size * 0.6)));
    });
  });
}

/**
 * s03 (WP-24a, REVIEW B6): a garland swag along the top of the side wall, with bulbs drooping from it on short wires.
 * `sway` (signed, ≈ −1..1) swings the bulbs and lifts the swag a little: the scene feeds it a damped wobble when the
 * star brushes past and when it escapes. The bulbs glow softly (no blinking).
 */
const BULBS = ['cranberry', 'gold', 'ice', 'rose', 'pine', 'gold', 'cranberry'];
export function stripGarland(ctx, w, h, t, { alpha = 1, sway = 0, k = 1 } = {}) {
  if (alpha <= 0.01) return;
  const y0 = h * 0.07, sag = h * (0.06 - 0.008 * sway);
  const at = (u) => {
    // two scallops across the strip, hooked at both edges and in the middle
    const s = (u * 2) % 1;
    return [u * w, y0 + sag * Math.sin(Math.PI * s) + h * 0.012 * Math.sin(u * 9 + t * 0.4)];
  };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const line = (wd, col) => {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const [x, y] = at(i / 40); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.stroke();
  };
  line(h * 0.03, mix('pine', '#0b1a10', 0.45));
  line(h * 0.018, rgba('pine', 0.9));
  ctx.setLineDash([h * 0.004, h * 0.009]); line(h * 0.026, mix('pine', 'snow', 0.35, 0.6)); ctx.setLineDash([]);
  ctx.restore();
  // hooks (tiny gold glints) and the bulbs
  additive(ctx, alpha, () => {
    const sg = glowSprite('gold', 0.3);
    for (const u of [0, 0.5, 1]) { const [x, y] = at(u); squash(ctx, Math.min(w - 2, Math.max(2, x)), y, k, () => dot(ctx, sg, 0, 0, h * 0.01)); }
    for (let i = 0; i < 12; i++) { const [x, y] = at((i + 0.5) / 12); ctx.globalAlpha = alpha * (0.35 + 0.25 * Math.sin(t * 1.3 + i * 2.1)); squash(ctx, x, y - h * 0.006, k, () => dot(ctx, sg, 0, 0, h * 0.005)); }
  });
  BULBS.forEach((col, i) => {
    const u = (i + 0.5) / BULBS.length, [x, y] = at(u);
    const len = h * (0.025 + 0.012 * (i % 2));
    const ang = sway * 0.55 * Math.cos(i * 1.7) + 0.05 * Math.sin(t * 0.9 + i);
    squash(ctx, x, y, k, () => {
      ctx.save();
      ctx.rotate(ang);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = mix('pine', 'snow', 0.2, 0.8); ctx.lineWidth = h * 0.002;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, len); ctx.stroke();
      ctx.fillStyle = mix('gold', '#4a3a20', 0.4); ctx.fillRect(-h * 0.005, len - h * 0.002, h * 0.01, h * 0.008);
      const r = h * 0.011;
      ctx.beginPath(); ctx.ellipse(0, len + h * 0.006 + r, r * 0.8, r * 1.1, 0, 0, TAU);
      ctx.fillStyle = mix(col, 'snow', 0.15); ctx.fill();
      additive(ctx, alpha * (0.75 + 0.25 * Math.sin(t * 0.7 + i)), () => dot(ctx, glowSprite(col, 0.25), 0, len + h * 0.006 + r, r * 3));
      ctx.restore();
    });
  });
}

/** s04: a soft rain of small toys sliding slowly down the strip, turning gently. `level` 0..1 sets how many fall. */
export function stripToyRain(ctx, w, h, t, { alpha = 1, level = 1, k = 1 } = {}) {
  const n = Math.round(9 * level);
  for (let i = 0; i < n; i++) {
    const sp = 0.07 + rand(i + 0.7) * 0.05;
    const v = ((rand(i + 0.1) + t * sp) % 1) * 1.2 - 0.1;
    const u = 0.2 + rand(i + 0.2) * 0.6 + 0.06 * Math.sin(t * 0.6 + i * 1.7);
    const size = h * (0.045 + rand(i + 0.3) * 0.02);
    const name = TOY_NAMES[Math.floor(rand(i + 0.4) * TOY_NAMES.length)];
    squash(ctx, u * w, v * h, k, () => drawToy(ctx, name, 0, 0, size, Math.sin(t * 0.8 + i) * 0.5, alpha));
  }
}

/** One stocking hanging from (0, 0), about `s` px tall, toe pointing right; drawn in the current transform. */
function stocking(ctx, s, color, alpha) {
  const L = s, W = s * 0.38;
  ctx.beginPath();
  ctx.moveTo(-W / 2, s * 0.16);
  ctx.lineTo(-W / 2, L * 0.78);
  ctx.quadraticCurveTo(-W / 2, L, W * 0.1, L);                     // heel
  ctx.lineTo(W * 0.9, L);
  ctx.quadraticCurveTo(W * 1.25, L * 0.86, W * 0.75, L * 0.72);     // toe
  ctx.lineTo(W / 2, L * 0.72);
  ctx.lineTo(W / 2, s * 0.16);
  ctx.closePath();
  ctx.fillStyle = rgba(color, 0.8 * alpha); ctx.fill();
  ctx.strokeStyle = rgba('gold', 0.5 * alpha); ctx.lineWidth = Math.max(1.5, s * 0.025); ctx.stroke();
  // white cuff and a loop to hang it by
  ctx.fillStyle = rgba('snow', 0.85 * alpha);
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-W * 0.6, 0, W * 1.2, s * 0.18, s * 0.05); else ctx.rect(-W * 0.6, 0, W * 1.2, s * 0.18);
  ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, s * 0.04, 0, TAU); ctx.strokeStyle = rgba('gold', 0.8 * alpha); ctx.stroke();
}

/**
 * s05: stockings hanging from two garlands that sway gently, and swing harder (then settle) when the jingle plays.
 * jingle = seconds since the jingle cue (negative before it).
 */
export function stripStockings(ctx, w, h, t, { alpha = 1, jingle = -1, k = 1 } = {}) {
  if (alpha <= 0.01) return;
  const kick = jingle >= 0 ? Math.exp(-jingle / 2.2) * clamp(jingle / 0.4) : 0;
  const rows = [
    { v: 0.14, items: [[0.3, 'cranberry'], [0.72, 'pine']] },
    { v: 0.5, items: [[0.22, 'plum'], [0.62, 'cranberry']] },
  ];
  rows.forEach((row, r) => {
    // the garland: a soft gold swag with tiny lights
    const y0 = row.v * h, sag = h * 0.04;
    ctx.beginPath(); ctx.moveTo(0, y0); ctx.quadraticCurveTo(w / 2, y0 + sag * 2, w, y0);
    ctx.strokeStyle = mix('night', 'pine', 0.55, alpha); ctx.lineWidth = Math.max(3, h * 0.008); ctx.stroke();
    additive(ctx, alpha * 0.8, () => {
      for (let i = 0; i <= 6; i++) {
        const u = i / 6, y = y0 + sag * 4 * u * (1 - u);
        ctx.globalAlpha = alpha * 0.8 * (0.6 + 0.4 * Math.sin(t * 1.2 + i * 1.7 + r));
        squash(ctx, u * w, y, k, () => dot(ctx, glowSprite(i % 2 ? 'gold' : 'candle', 0.3), 0, 0, h * 0.008));
      }
    });
    row.items.forEach(([u, color], i) => {
      const y = y0 + sag * 4 * u * (1 - u);
      const ph = i * 1.3 + r * 2.1;
      const ang = 0.05 * Math.sin(t * 0.9 + ph) + 0.35 * kick * Math.sin(jingle * 5.2 + ph);
      ctx.save(); ctx.translate(u * w, y); ctx.scale(k, 1); ctx.rotate(ang);
      stocking(ctx, h * 0.17, color, alpha);
      ctx.restore();
    });
  });
}

/**
 * s07: the star's path home: a dotted trail of small lights curving down the strip toward the corner (and the tree
 * beyond it). `fill` 0..1 lights it from the top; once full, a soft spark glides along it every few seconds.
 */
export function stripStarPath(ctx, w, h, t, { alpha = 1, fill = 1, k = 1 } = {}) {
  if (alpha <= 0.01 || fill <= 0) return;
  const path = (p) => [(0.82 - 0.76 * p + 0.18 * Math.sin(p * Math.PI * 1.5)) * w, (0.08 + 0.62 * p) * h];
  const N = 22;
  additive(ctx, alpha, () => {
    const g = glowSprite('gold', 0.3);
    for (let i = 0; i < N; i++) {
      const p = i / (N - 1);
      const on = clamp((fill * 1.15 - p) / 0.15);
      if (on <= 0) continue;
      const [x, y] = path(p);
      ctx.globalAlpha = alpha * on * (0.6 + 0.2 * Math.sin(t * 1.4 + i * 0.9));
      squash(ctx, x, y, k, () => dot(ctx, g, 0, 0, h * 0.009));
    }
    if (fill >= 1) {
      const p = ((t / 6) % 1);
      const [x, y] = path(p);
      ctx.globalAlpha = alpha * Math.sin(Math.PI * p);
      squash(ctx, x, y, k, () => { dot(ctx, glowSprite('candle', 0.15), 0, 0, h * 0.03); dot(ctx, glowSprite('snow', 0.3), 0, 0, h * 0.01); });
    }
  });
}

/** s08: a slow aurora curtain filling the strip. */
export function stripAurora(ctx, w, h, t, { alpha = 1 } = {}) {
  aurora(ctx, w, h, t * 0.5, { alpha, colors: ['pine', 'ice', 'plum'], top: 0.04, height: 0.62, area: [0, 1] });
}

/**
 * s02 (WP-23): a fairy-light curtain: strands hanging from a swag along the top, bulbs chasing down them on the beat
 * in the tree's colours. `beats` = beats elapsed (beat-grid count + phase); `level` 0..1 brightness.
 */
export function stripFairyCurtain(ctx, w, h, t, beats, { alpha = 1, level = 1, colors = ['gold', 'snow', 'ice'], strands = 6, k = 1 } = {}) {
  if (alpha <= 0) return;
  const sprite = colors.map((c) => glowSprite(c, 0.35));
  const r = Math.min(h * 0.0085, (w / strands) * 0.3 / k);
  additive(ctx, alpha, () => {
    for (let j = 0; j < strands; j++) {
      const u0 = (j + 0.5) / strands, len = 0.62 + 0.3 * rand(j + 0.4), m = Math.round(len * 22);
      const sw = 0.012 * Math.sin(t * 0.7 + j * 1.9);
      // a faint wire so the strands read as hanging lights, not loose dots
      ctx.globalAlpha = alpha * 0.08 * level;
      ctx.strokeStyle = rgba('candle', 1); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(u0 * w, 0.03 * h); ctx.lineTo((u0 + sw) * w, (0.03 + len) * h); ctx.stroke();
      for (let i = 0; i < m; i++) {
        const v = 0.04 + (i / m) * len, u = u0 + sw * (i / m);
        // a wave of light runs down every strand, one per two beats, each strand a little behind the last
        const ph = ((beats * 0.5 - i / 7 - j * 0.13) % 1 + 1) % 1;
        const chase = Math.max(0, Math.cos(ph * TAU)) ** 4;
        ctx.globalAlpha = alpha * level * (0.22 + 0.78 * chase) * (0.85 + 0.15 * Math.sin(t * 3 + i * 2.1 + j));
        dot(ctx, sprite[(i + j) % sprite.length], u * w, v * h, r * (1 + 0.5 * chase));
      }
    }
    // the swag the strands hang from
    ctx.globalAlpha = alpha * level * 0.5;
    for (let i = 0; i <= 24; i++) {
      const u = i / 24, v = 0.02 + 0.018 * Math.abs(Math.sin(u * Math.PI * strands));
      dot(ctx, sprite[i % sprite.length], u * w, v * h, r * 0.8);
    }
  });
}

// Frost ferns: branches growing in from each corner of the window, built once in window units (width 1, height WIN_H);
// each segment carries the growth time `s` (0..1) at which it is fully drawn.
const WIN_H = 1.45;
let frostSegs = null;
function frost() {
  if (frostSegs) return frostSegs;
  frostSegs = [];
  let seed = 1;
  const grow = (x, y, a, len, depth, s0, s1) => {
    const n = 4, step = len / n;
    let px = x, py = y;
    for (let i = 0; i < n; i++) {
      const nx = px + Math.cos(a) * step, ny = py + Math.sin(a) * step;
      const sa = s0 + (s1 - s0) * (i / n), sb = s0 + (s1 - s0) * ((i + 1) / n);
      frostSegs.push([px, py, nx, ny, sa, sb, depth]);
      if (depth < 3) for (const sgn of [-1, 1]) grow(nx, ny, a + sgn * (0.9 + 0.3 * rand(seed++)), len * (0.42 - 0.08 * i * 0.25), depth + 1, sb, Math.min(1, sb + (s1 - s0) * 0.6));
      px = nx; py = ny;
      a += 0.15 * (rand(seed++) - 0.5);
    }
  };
  const corners = [[0, 0, 0.75], [1, 0, Math.PI - 0.75], [1, WIN_H, Math.PI + 0.75], [0, WIN_H, -0.75]];
  for (const [x, y, a] of corners) for (const d of [-0.35, 0.35]) grow(x, y, a + d, 0.42, 1, 0, 0.6);
  return frostSegs;
}
/** Window geometry in a strip canvas (true units: the window is `ww` height-px wide). */
function windowBox(w, h, k) {
  const ww = Math.min((w * 0.74) / k, (h * 0.58) / WIN_H);
  const x0 = w / 2 - (ww * k) / 2, y0 = h * 0.2;
  return { ww, X: (u) => x0 + u * ww * k, Y: (v) => y0 + v * ww };
}
// The glass (sky, moon, frost, frame) only changes while the frost grows, so it is painted once per frost step into
// an offscreen canvas and stamped each frame; only the falling snow is drawn live (WP-23 render cost).
let glassCache = null;
function glass(w, h, k, frostK) {
  const fk = Math.round(clamp(frostK) * 40) / 40;
  const key = `${w}x${h}|${k.toFixed(3)}|${fk}|${zoneAspect().toFixed(3)}`;
  if (glassCache?.key === key) return glassCache.c;
  const c = glassCache?.c?.width === w && glassCache.c.height === h ? glassCache.c : makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const { ww, X, Y } = windowBox(w, h, k), wh = ww * WIN_H, rr = ww * 0.06;
  const pane = () => { ctx.beginPath(); ctx.roundRect(X(0), Y(0), ww * k, wh, [rr * k * 3, rr * k * 3, rr, rr]); };
  ctx.save();
  pane(); ctx.clip();
  const g = ctx.createLinearGradient(0, Y(0), 0, Y(WIN_H));
  g.addColorStop(0, rgba('dusk', 0.9)); g.addColorStop(1, rgba('plum', 0.18));
  ctx.fillStyle = g; ctx.fillRect(X(0), Y(0), ww * k, wh);
  additive(ctx, 1, () => {
    // the moon behind the glass
    const mx = X(0.66), my = Y(0.32), mr = ww * 0.15;
    ctx.globalAlpha = 0.7; dot(ctx, glowSprite('sepia', 0.25), mx, my, mr * 2.8);
    squash(ctx, mx, my, k, () => {
      const mg = ctx.createRadialGradient(-mr * 0.3, -mr * 0.3, 0, 0, 0, mr);
      mg.addColorStop(0, rgba('snow', 1)); mg.addColorStop(1, rgba('sepia', 0.85));
      ctx.globalAlpha = 1; ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(0, 0, mr, 0, TAU); ctx.fill();
    });
    // frost creeping in from the corners: a soft haze and the ferns themselves (one stroke per branch depth)
    if (fk > 0) {
      for (const [cu, cv] of [[0, 0], [1, 0], [1, WIN_H], [0, WIN_H]]) {
        ctx.globalAlpha = 0.35 * fk; dot(ctx, glowSprite('ice', 0.05), X(cu), Y(cv), ww * 0.55 * fk);
      }
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgba('snow', 0.85);
      for (let d = 1; d <= 3; d++) {
        ctx.beginPath();
        for (const [xa, ya, xb, yb, sa, sb, dd] of frost()) {
          if (dd !== d || fk <= sa) continue;
          const f = clamp((fk - sa) / Math.max(1e-3, sb - sa));
          ctx.moveTo(X(xa), Y(ya)); ctx.lineTo(X(xa + (xb - xa) * f), Y(ya + (yb - ya) * f));
        }
        ctx.globalAlpha = 0.75 - 0.15 * d;
        ctx.lineWidth = Math.max(1, ww * (0.016 - 0.004 * d));
        ctx.stroke();
      }
    }
  });
  ctx.restore();
  // the frame: warm light round the glass, the cross bars and the sill
  additive(ctx, 1, () => {
    ctx.strokeStyle = rgba('candle', 0.3); ctx.lineWidth = ww * 0.09; pane(); ctx.stroke();
    ctx.strokeStyle = rgba('candle', 0.95); ctx.lineWidth = ww * 0.028; pane(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(0.5), Y(0)); ctx.lineTo(X(0.5), Y(WIN_H)); ctx.moveTo(X(0), Y(0.62)); ctx.lineTo(X(1), Y(0.62));
    ctx.lineWidth = ww * 0.022; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(-0.08), Y(WIN_H) + ww * 0.04); ctx.lineTo(X(1.08), Y(WIN_H) + ww * 0.04);
    ctx.strokeStyle = rgba('candle', 0.8); ctx.lineWidth = ww * 0.035; ctx.stroke();
  });
  glassCache = { key, c };
  return c;
}
/**
 * s01 (WP-23): a frosted window on the side wall: night sky, the moon, snow falling outside; frost draws itself
 * across the glass as `frostK` goes 0 → 1. `show` 0..1 fades the whole window in.
 */
export function stripFrostWindow(ctx, w, h, t, { alpha = 1, show = 1, frostK = 0, snow = 1, k = 1 } = {}) {
  const a = alpha * show;
  if (a <= 0) return;
  const img = glass(w, h, k, frostK);
  const { ww, X, Y } = windowBox(w, h, k);
  additive(ctx, a, () => {
    ctx.drawImage(img, 0, 0);
    // snow falling outside, kept inside the glass
    const fl = glowSprite('snow', 0.4);
    for (let i = 0; i < 46; i++) {
      const sp = 0.05 + 0.07 * rand(i + 0.2);
      const v = 0.03 + ((rand(i + 0.1) + t * sp) % 1) * (WIN_H - 0.06), u = 0.04 + 0.92 * ((rand(i + 0.3) + 0.03 * Math.sin(t * 0.8 + i) + 1) % 1);
      ctx.globalAlpha = a * snow * (0.4 + 0.5 * rand(i + 0.5));
      dot(ctx, fl, X(u), Y(v), ww * (0.012 + 0.012 * rand(i + 0.6)));
    }
  });
}

/**
 * s06 (WP-24b): a tall telescope silhouette on its tripod at the foot of the strip, tilted up toward the wall's sky;
 * its lens catches a slow glint now and then (one soft swell every `every` s: far under the flash limit).
 */
export function stripTelescope(ctx, w, h, t, { alpha = 1, every = 6.5, k = 1 } = {}) {
  if (alpha <= 0.01) return;
  const u = h * 0.01, base = [w * 0.62, h * 0.93], head = [w * 0.6, h * 0.66];
  const tilt = -0.95;                                       // radians: up and to the left (toward the wall)
  ctx.save();
  ctx.globalAlpha = alpha;
  const body = mix('night', 'ice', 0.12), rim = rgba('ice', 0.45);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // tripod legs (straight down, so the squash only needs the x of each foot)
  ctx.strokeStyle = body; ctx.lineWidth = u * 0.9;
  for (const dx of [-1, 0.15, 1]) {
    ctx.beginPath(); ctx.moveTo(head[0], head[1]); ctx.lineTo(base[0] + dx * u * 6 * k, base[1]); ctx.stroke();
  }
  ctx.strokeStyle = rim; ctx.lineWidth = u * 0.25;
  ctx.beginPath(); ctx.moveTo(head[0] + u * 0.3 * k, head[1]); ctx.lineTo(base[0] + u * 6.3 * k, base[1]); ctx.stroke();
  squash(ctx, head[0], head[1], k, () => {
    ctx.rotate(tilt);
    // the tube: wider at the lens end, a dew cap, the eyepiece and the finder scope
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(-u * 7, -u * 0.9); ctx.lineTo(u * 15, -u * 1.5); ctx.lineTo(u * 15, u * 1.5); ctx.lineTo(-u * 7, u * 0.9); ctx.closePath(); ctx.fill();
    ctx.fillRect(u * 15, -u * 1.8, u * 3, u * 3.6);
    ctx.fillRect(-u * 9, -u * 0.5, u * 2.2, u * 1);
    ctx.fillRect(u * 4, -u * 2.4, u * 5, u * 0.7);
    ctx.strokeStyle = rim; ctx.lineWidth = u * 0.22;
    ctx.beginPath(); ctx.moveTo(-u * 7, -u * 0.9); ctx.lineTo(u * 15, -u * 1.5); ctx.lineTo(u * 18, -u * 1.8); ctx.stroke();
    ctx.fillStyle = mix('night', 'ice', 0.25); ctx.beginPath(); ctx.arc(0, 0, u * 0.9, 0, TAU); ctx.fill();   // the mount
  });
  ctx.restore();
  // the lens: a faint steady sheen and a slow glint swelling and fading (sin² over 1.6 s of every `every` s)
  const lens = [head[0] + Math.cos(tilt) * u * 18 * k, head[1] + Math.sin(tilt) * u * 18];
  const ph = ((t % every) + every) % every, glint = ph < 1.6 ? Math.sin(Math.PI * ph / 1.6) ** 2 : 0;
  additive(ctx, alpha, () => {
    ctx.globalAlpha = alpha * (0.35 + 0.65 * glint);
    squash(ctx, lens[0], lens[1], k, () => {
      dot(ctx, glowSprite('ice', 0.25), 0, 0, u * (2.5 + 3 * glint));
      if (glint > 0.05) {
        ctx.globalAlpha = alpha * glint * 0.8;
        ctx.fillStyle = rgba('snow', 1);
        for (const a of [0, Math.PI / 2]) { ctx.save(); ctx.rotate(a + 0.3); ctx.fillRect(-u * 7 * glint, -u * 0.08, u * 14 * glint, u * 0.16); ctx.restore(); }
      }
    });
  });
}

/**
 * s07 (WP-24b): icicle lights along the top of the strip: a fringe of icy drops of different lengths, a light running
 * down each one in turn, and now and then a drop of light falling from a tip and fading.
 */
export function stripIcicles(ctx, w, h, t, { alpha = 1, n = 9, k = 1 } = {}) {
  if (alpha <= 0.01) return;
  const top = h * 0.035;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = rgba('ice', 0.5); ctx.lineWidth = h * 0.003;
  ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(w, top); ctx.stroke();      // the wire
  ctx.restore();
  additive(ctx, alpha, () => {
    const ice = glowSprite('ice', 0.3), snow = glowSprite('snow', 0.4);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n * w, len = h * (0.05 + 0.07 * rand(i * 3.7 + 1));
      // the icicle itself: a column of small faint lights
      for (let j = 0; j < 6; j++) {
        const y = top + len * (j / 5);
        ctx.globalAlpha = alpha * 0.28 * (1 - j / 8);
        dot(ctx, ice, x, y, h * (0.006 - 0.0007 * j));
      }
      // the running light: down the icicle once every `per` s, each icicle on its own phase
      const per = 2.4 + rand(i + 20) * 1.6, q = (((t + rand(i + 7) * per) % per) + per) % per / per;
      if (q < 0.7) {
        const p = q / 0.7;
        ctx.globalAlpha = alpha * Math.sin(Math.PI * p) * 0.9;
        dot(ctx, snow, x, top + len * p, h * 0.007);
      } else {
        // the drip: falls a little way below the tip, fading
        const p = (q - 0.7) / 0.3;
        ctx.globalAlpha = alpha * (1 - p) * 0.7;
        dot(ctx, ice, x, top + len + h * 0.08 * p * p, h * 0.005);
      }
    }
  });
}

/**
 * s08 (WP-24b): a row of lit candles on a sill low on the strip: warm, slow flames (gentle sway, no flicker faster
 * than ≈1 Hz), wax drips and a soft pool of light on the sill.
 */
export function stripCandles(ctx, w, h, t, { alpha = 1, k = 1 } = {}) {
  if (alpha <= 0.01) return;
  const sill = h * 0.8, u = h * 0.01;
  const CANDLES = [[0.2, 7], [0.38, 10], [0.56, 6], [0.74, 9], [0.9, 5.5]];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = mix('sepia', '#140d08', 0.6); ctx.fillRect(0, sill, w, u * 1.4);
  ctx.fillStyle = rgba('snow', 0.18); ctx.fillRect(0, sill, w, u * 0.3);
  for (const [x, ht] of CANDLES) {
    squash(ctx, x * w, sill, k, () => {
      ctx.fillStyle = mix('snow', 'candle', 0.25, 0.85);
      ctx.fillRect(-u * 1.1, -u * ht, u * 2.2, u * ht);
      ctx.fillStyle = mix('snow', 'candle', 0.1, 0.6);
      ctx.fillRect(-u * 1.1, -u * ht, u * 0.5, u * ht * 0.4);     // a wax drip
      ctx.strokeStyle = rgba('night', 0.8); ctx.lineWidth = u * 0.15;
      ctx.beginPath(); ctx.moveTo(0, -u * ht); ctx.lineTo(0, -u * (ht + 0.5)); ctx.stroke();
    });
  }
  ctx.restore();
  additive(ctx, alpha, () => {
    ctx.globalAlpha = alpha * 0.35;
    dot(ctx, glowSprite('candle', 0.15), w * 0.55, sill, h * 0.08);
    CANDLES.forEach(([x, ht], i) => {
      const sway = Math.sin(t * 0.9 + i * 1.3) * 0.12 + Math.sin(t * 1.7 + i) * 0.05;
      const fy = sill - u * (ht + 1.4);
      squash(ctx, x * w, fy, k, () => {
        ctx.globalAlpha = alpha * (0.85 + 0.15 * Math.sin(t * 1.1 + i * 2));
        dot(ctx, glowSprite('candle', 0.2), 0, 0, u * 4.5);
        ctx.save(); ctx.rotate(sway);
        ctx.fillStyle = rgba('gold', 0.9);
        ctx.beginPath(); ctx.moveTo(0, -u * 1.5); ctx.quadraticCurveTo(u * 0.7, -u * 0.2, 0, u * 0.6); ctx.quadraticCurveTo(-u * 0.7, -u * 0.2, 0, -u * 1.5); ctx.fill();
        ctx.fillStyle = rgba('snow', 0.9);
        ctx.beginPath(); ctx.ellipse(0, u * 0.1, u * 0.25, u * 0.45, 0, 0, TAU); ctx.fill();
        ctx.restore();
      });
    });
  });
}

/**
 * s09 (WP-24b): a soft gold arrow of stars on the strip pointing left, round the corner to the tree, while the
 * operator puts the real star on; a gentle light chases along it toward the point every `per` s (per must divide the
 * hold loop, so the seam stays invisible).
 */
export function stripStarArrow(ctx, w, h, t, { alpha = 1, per = 3, k = 1 } = {}) {
  if (alpha <= 0.01) return;
  const cy = h * 0.42, tip = [w * 0.12, cy], tail = w * 0.9, arm = w * 0.32;
  const pts = [];
  for (let i = 0; i <= 7; i++) pts.push([tail - (tail - tip[0]) * (i / 7), cy, i / 7]);                 // shaft
  for (let i = 1; i <= 3; i++) for (const s of [-1, 1]) pts.push([tip[0] + arm * (i / 3), cy + s * arm * 0.6 * (i / 3) / k, 1 - i / 9]);   // head
  const q = (((t / per) % 1) + 1) % 1;
  additive(ctx, alpha, () => {
    const g = glowSprite('gold', 0.3);
    for (const [x, y, p] of pts) {
      const chase = Math.exp(-(((p - q * 1.2 + 0.1) / 0.12) ** 2));
      ctx.globalAlpha = alpha * (0.4 + 0.5 * chase);
      dot(ctx, g, x, y, h * (0.008 + 0.004 * chase));
    }
  });
}
