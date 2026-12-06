// Guided calibration (WP-09b): the zones generated from the room survey (stage-model.js) plus the owner's hand
// corrections, kept as small per-corner offsets so a later re-measure doesn't throw the hand work away.
// Pure helpers (offset store, steps, margins) and the projected outlines; main.js wires them to the panel.
import { stageLayout } from './scenes/stage.js';
import { envFor } from './survey.js';
import { drawWarmStar } from './scenes/star-story.js';

const OFFSETS_KEY = 'christmas-mapping.offsets.v1';
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const r2 = (v) => Math.round(v * 100) / 100;
const r4 = (v) => Math.round(v * 1e4) / 1e4;

// ---------- offsets: { zoneId: { quad: [[dx, dy] ×4] stage px, mask?: [[du, dv] …] unit coords } } ----------
export function loadOffsets() {
  try {
    const o = JSON.parse(localStorage.getItem(OFFSETS_KEY));
    if (o && typeof o === 'object' && o.zones) return o;
  } catch { /* storage blocked or corrupt: no hand corrections */ }
  return { version: 1, zones: {} };
}

export function saveOffsets(offs) {
  try { localStorage.setItem(OFFSETS_KEY, JSON.stringify(offs)); } catch { /* ignore */ }
}

/** The correction that turns the model's zone `base` into the calibrated zone `cur` (null when there is none). */
export function diffZone(base, cur) {
  if (!base || !cur) return null;
  const quad = cur.quad.map(([x, y], i) => [r2(x - base.quad[i][0]), r2(y - base.quad[i][1])]);
  const out = { quad };
  // Mask deltas only make sense point for point; an occluder's outline can change length after a re-measure.
  if (base.mask && cur.mask && base.mask.length === cur.mask.length) {
    out.mask = cur.mask.map(([u, v], i) => [r4(u - base.mask[i][0]), r4(v - base.mask[i][1])]);
  }
  const zero = quad.every(([a, b]) => !a && !b) && (!out.mask || out.mask.every(([a, b]) => !a && !b));
  return zero ? null : out;
}

/** A model layout with the hand corrections laid on top (the input layout is not changed). */
export function applyOffsets(layout, offs) {
  const zones = layout.zones.map((z) => {
    const d = offs?.zones?.[z.id];
    if (!d) return z;
    const out = { ...z };
    if (d.quad?.length === 4) out.quad = z.quad.map(([x, y], i) => [x + d.quad[i][0], y + d.quad[i][1]]);
    if (d.mask && z.mask && d.mask.length === z.mask.length) out.mask = z.mask.map(([u, v], i) => [clamp01(u + d.mask[i][0]), clamp01(v + d.mask[i][1])]);
    return out;
  });
  return { ...layout, zones };
}

/** Records (or clears) one zone's correction against the model layout. */
export function recordOffset(offs, base, cur) {
  const d = diffZone(base, cur);
  if (d) offs.zones[cur.id] = d; else delete offs.zones[cur.id];
  saveOffsets(offs);
}

// ---------- the guided steps ----------
const corners = () => [0, 1, 2, 3].map((i) => ({ kind: 'corner', index: i }));
const move = { kind: 'move', index: 0 };
const boxHandles = () => [move, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: 'gcorner', index: i }))];
/** The zones a step draws and moves (a gift box step has two). */
export const stepZones = (step) => step.zones || (step.zone ? [step.zone] : []);
// Mask points from the top down (the tree from its tip), left before right at the same height.
const maskTopDown = (z) => (z.mask || []).map(([u, v], i) => ({ u, v, i })).sort((a, b) => a.v - b.v || a.u - b.u)
  .map(({ i }) => ({ kind: 'mask', index: i }));

/** The guided order (brief §2), built from the zones this layout has. */
export function guidedSteps(layout) {
  const has = (id) => layout.zones.some((z) => z.id === id && !z.hidden);
  const steps = [];
  const add = (s) => { if (has(s.zone)) steps.push(s); };
  add({ id: 'wall', zone: 'wall', title: 'Main wall corners', handles: corners,
    tip: 'Put each corner of the blue frame on the real wall corner (ceiling and side edges). Drawn outside the wall is fine: the scenes keep to the frame.' });
  add({ id: 'floor', zone: 'backdrop', title: 'Sideboard top line (the floor)', handles: () => [{ kind: 'corner', index: 3 }, { kind: 'corner', index: 2 }],
    tip: 'Move the two ends of the thick line onto the front edge of the sideboard top. The dogs stand on this line.' });
  add({ id: 'tree', zone: 'tree', title: 'Tree outline', handles: (z) => [...maskTopDown(z), move],
    tip: 'Start at the tip and work down: each point onto the edge of the real branches. Keep the outline just inside the tree.' });
  add({ id: 'star', zone: 'star', title: 'Star on the topper', handles: () => [move, ...corners()], preview: 'star',
    tip: 'Put the crosshair on the middle of the GOLD topper. Ignore any dark cut-out star behind it and the topper\'s shadow on the wall. Then use the corners to size the star to the topper.' });
  // Each gift box is one object (owner): front + side share their near vertical edge, so six points and one move.
  for (const [b, what] of [['box2', 'Big gift box'], ['box1', 'Small gift box']]) {
    const tip = b === 'box1'
      ? 'The small box may sit off-centre (toward the back-right). Move the whole box onto it first, then put each of the six points on its real corner.'
      : 'Move the whole box onto it first, then put each of the six points on its real corner (the shared edge moves both faces).';
    if (has(b) && has(`${b}Side`)) steps.push({ id: b, zone: `${b}+`, zones: [b, `${b}Side`], title: `${what} · front + side`, handles: boxHandles, tip });
    else add({ id: b, zone: b, title: `${what} · front`, handles: () => [move, ...corners()], tip });
  }
  add({ id: 'rightStrip', zone: 'rightStrip', title: 'Right-wall strip', handles: corners,
    tip: 'Corners onto the usable part of the right wall (above the table, clear of the sconce).' });
  for (const z of layout.zones.filter((o) => o.occluder && !o.hidden)) {
    add({ id: z.id, zone: z.id, title: z.label, handles: (zz) => [...maskTopDown(zz), move], occluder: true,
      tip: z.id === 'shadow' ? 'Trace the real tree shadow on the wall (light the wall white with Test if it helps). Nothing is ever drawn here: the dogs stand clear of it.'
        : z.id === 'starShadow' ? 'Trace the topper\'s shadow on the wall. Nothing is drawn here.'
          : 'Trace the shadow of this object on the wall. Nothing is drawn here.' });
  }
  steps.push({ id: 'checks', zone: null, title: 'Checks', handles: () => [],
    tip: 'Preview the scenes on the wall: the dogs must stand clear of the tree shadow and of each other.' });
  return steps;
}

// ---------- what each zone is for (shown under the zone picker, owner: "to know where to put it") ----------
const BOX_HELP = 'blacked out from the wall and lit as a present (and the snowy cottage in the story scenes); its top is where the cats sit.';
export function zoneHelp(id) {
  const help = {
    wall: 'The whole main wall: sky, snow, curtains, fireworks. Corners on the real wall corners: ceiling at the top, the side edges, down to the sideboard/floor. Everything else is drawn on top of it.',
    backdrop: 'The wall above the sideboard, from its left end to the right corner: the dogs walk here and the gift tower stands in it. Its bottom edge is the dogs\' floor: put it exactly on the front edge of the sideboard top. Top edge at the ceiling.',
    stage: 'The sideboard\'s front (drawers): only a thin footlight strip. Top edge on the front edge of the sideboard top. It is usually off (below the picture).',
    tree: 'The Christmas tree itself, lit with colour waves; it is blacked out from the wall behind it. Use Edit outline: points on the outer edge of the branches, from the tip down, just inside the tree so no light spills onto the wall.',
    star: 'The gold topper: the star escapes from here and comes back here. Aim at the GOLD topper, not a dark cut-out star behind it or its shadow on the wall; crosshair on its middle, then size it to the topper.',
    rightStrip: 'The strip of the right wall next to the corner: snow, the falling star, stockings. Corners on the clean part above the table, clear of the sconce.',
    shadow: 'Where the tree\'s shadow falls on the wall. Nothing is ever drawn here: it only keeps the dogs out of it. Trace the real shadow (Test → White makes it easy to see).',
    starShadow: 'Where the topper\'s shadow falls on the wall. Nothing is drawn here. Trace the real shadow.',
  }[id];
  if (help) return help;
  const box = /^box(\d)(Side|\+)?$/.exec(id);
  if (box) {
    const which = box[1] === '2' ? 'Big gift box (bottom)' : 'Small gift box (top)';
    if (box[2] === '+') return `${which}, front and side as one object: put the six points on its visible corners (the shared front edge, the front's right edge, the side's back edge against the wall). It is ${BOX_HELP}`;
    return `${which}, ${box[2] ? 'the side facing the projector' : 'front face'}: corners on that face's real corners. It is ${BOX_HELP} Tip: "front + side" in the list edits both faces together.`;
  }
  if (/^obstacle\d+$/.test(id)) return 'The shadow of something that stays on the sideboard (plant, letter board…). Nothing is drawn here; the dogs keep clear of it. Trace its real shadow on the wall.';
  return '';
}

// ---------- projected outlines ----------
const HI = '#00e5ff';      // high contrast on a white wall and on the dark tree

/** One guided step's zone: a thick high-contrast outline only (brief: each step shows only its zone). */
export function drawGuidedZone(ctx, w, h, z, step, t) {
  const lw = Math.max(6, Math.min(w, h) / 40);
  if (step.preview === 'star') {
    drawWarmStar('star', ctx, w, h, t, 20);
    ctx.strokeStyle = HI; ctx.lineWidth = Math.max(3, w / 90);
    ctx.beginPath(); ctx.moveTo(w / 2, h * 0.3); ctx.lineTo(w / 2, h * 0.7); ctx.moveTo(w * 0.3, h / 2); ctx.lineTo(w * 0.7, h / 2); ctx.stroke();
    ctx.setLineDash([w / 20, w / 30]); ctx.lineWidth = Math.max(2, w / 120); ctx.strokeRect(1, 1, w - 2, h - 2); ctx.setLineDash([]);
    return;
  }
  ctx.strokeStyle = HI;
  if (z.mask) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    z.mask.forEach(([u, v], i) => (i ? ctx.lineTo(u * w, v * h) : ctx.moveTo(u * w, v * h)));
    ctx.closePath();
    if (step.occluder) { ctx.setLineDash([lw * 3, lw * 2]); }
    ctx.stroke(); ctx.setLineDash([]);
    return;
  }
  if (step.id === 'floor') {
    ctx.globalAlpha = 0.35; ctx.lineWidth = lw / 3; ctx.strokeRect(0, 0, w, h); ctx.globalAlpha = 1;
    ctx.lineWidth = lw * 1.6;
    ctx.beginPath(); ctx.moveTo(0, h - lw * 0.8); ctx.lineTo(w, h - lw * 0.8); ctx.stroke();
    return;
  }
  ctx.lineWidth = lw; ctx.strokeRect(lw / 2, lw / 2, w - lw, h - lw);
}

/** Show-night quick re-check: crosshairs on the wall and box corners (in the zone's own canvas) and the star. */
export function drawRecheck(ctx, w, h, z, t) {
  if (z.id === 'star') { drawWarmStar('star', ctx, w, h, t, 20); return; }
  const big = z.id === 'wall';
  if (!big && !/^box\d$/.test(z.id) && z.id !== 'backdrop') return;
  ctx.strokeStyle = z.id === 'backdrop' ? '#ffd54f' : HI;
  const arm = big ? 90 : Math.min(w, h) * 0.22;
  ctx.lineWidth = big ? 8 : Math.max(4, w / 50);
  const pts = z.id === 'backdrop' ? [[0, h], [w, h]] : [[0, 0], [w, 0], [w, h], [0, h]];
  for (const [x, y] of pts) {
    const sx = x ? -1 : 1, sy = y ? -1 : 1;
    ctx.beginPath(); ctx.moveTo(x, y + sy * arm); ctx.lineTo(x, y); ctx.lineTo(x + sx * arm, y); ctx.stroke();
  }
}

// ---------- checks after calibration ----------
/** Floor and tower margins of the calibrated layout (as in the WP-09a report), in px and cm. */
export function layoutMargins(layout, wallWidthM) {
  const wall = layout.zones.find((z) => z.id === 'wall');
  const L = stageLayout(envFor(layout, wall), wall.res[0], wall.res[1]);
  const pxPerCm = wall.res[0] / (wallWidthM * 100);
  return {
    floorPx: Math.round(L.margin.floor), towerPx: Math.round(L.margin.tower),
    floorCm: L.margin.floor / pxPerCm, towerCm: L.margin.tower / pxPerCm,
    blocked: L.blocked.length,
  };
}

/** Scene moments for the preview strip (scene id prefix, cue, seconds after it, what to look at). */
export const PREVIEWS = [
  { scene: 's03', cue: 'tradition', after: 1, label: 's03 dogs', look: 'dogs on the floor, clear of the tree shadow' },
  { scene: 's05', cue: 'jingle', after: 1, label: 's05', look: 'pets regrouped, nobody in the shadow' },
  { scene: 's07', cue: 'settle', after: 1, label: 's07 tower', look: 'cats on the gift tower, star on the topper' },
  { scene: 's10', cue: 'wave', after: 3, label: 's10 wave', look: 'everyone waving, not overlapping' },
];

/** Show time of a preview moment, or null when the scene isn't in this build. */
export function previewTime(scenes, p) {
  const s = scenes.find((x) => x.id.startsWith(p.scene));
  const c = s?.cues?.find((q) => q.name === p.cue);
  return s && c ? s.start + c.t + p.after : null;
}
