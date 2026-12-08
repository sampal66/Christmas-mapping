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
