import { cssMatrixForQuad, stageToUnit, unitToStage } from './homography.js';
import { defaultLayout, STAGE_W, STAGE_H } from './layout.js';
import { calibrationPattern, demoEffects } from './effects.js';
import { MasterClock, beep } from './audio.js';
import { Timeline, fmtTime } from './timeline.js';
import { scenes, holds, preshow, cutTime } from './scenes/index.js';
import { skyBase, SKY_ZONES } from './scenes/common.js';
import * as media from './media.js';
import { clipsFrame, preloadInOrder, CLIP_FILES, clipStats } from './fx/clips.js';
import { aspectOf, setZoneAspect } from './fx/util.js';
import { IdleMusic } from './idle-music.js';
import { makeDraggable } from './drag.js';
import { zoneHelp, stepZones, loadOffsets, saveOffsets, applyOffsets, recordOffset, guidedSteps, drawGuidedZone, drawRecheck, layoutMargins,
  PREVIEWS, previewTime } from './guided.js';
import { loadModel } from './model-store.js';

const STORAGE_KEY = 'christmas-mapping.layout.v1';

// ---------- state ----------
let layout = loadLayout();
let mode = 'calibrate';          // calibrate | test | demo | show
let testPattern = 'grid';        // grid | white | colors
let selectedId = 'wall';
let editMask = false;
let activeHandle = null;         // { zoneId, kind: 'corner'|'mask'|'move', index }
let nudgeStep = 2;
// Guided calibration (WP-09b): { steps, i, hi (active handle in the step), preview (show time) } or null; recheck =
// the show-night corner check. Hand corrections are kept as offsets over the model layout (guided.js).
let guided = null;
let recheck = false;
let offsets = loadOffsets();
let modelBase = null;            // the survey model's layout, without hand corrections (built on first use)
const baseLayout = () => (modelBase ||= defaultLayout());
const t0 = performance.now();
// Character clips load one by one from the pre-show on, in show order (pets and s03 first), so the s02 → s03 change
// never has to fetch and decode a dozen videos at once (that burst stopped the music on the iPad).
const sceneNo = (id) => (id.startsWith('pet-') ? 3 : Number(id.slice(1, 3)) || 99);
setTimeout(() => preloadInOrder([...CLIP_FILES].sort((a, b) => sceneNo(a) - sceneNo(b))), 2000);

// show state
const clock = new MasterClock();
const timeline = new Timeline(scenes, holds);
let started = false;             // false = pre-show loop
// The s00 music-box loop plays while the show isn't running (pre-show and after the finale), never during it.
const idleMusic = new IdleMusic();
window.__idleMusic = idleMusic;
for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, () => idleMusic.unlock(), { capture: true });
let holding = null;              // active hold point while looping
let releaseAt = 0;               // performance.now() ms at which the active hold lets go (0 = not counting down)
let syncTest = false;
let syncBase = 0, lastBeep = -1;
let uiTick = 0;

// ---------- DOM ----------
const stage = document.getElementById('stage');
const bg = document.getElementById('bg');
const handlesLayer = document.getElementById('handles');
const panel = document.getElementById('panel');
const zoneSelect = document.getElementById('zoneSelect');
const views = new Map(); // zoneId -> { canvas, ctx }

function loadLayout() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.version === 1) return mergeDefaults(saved);
  } catch { /* storage blocked or corrupt: fall back */ }
  return defaultLayout();
}

// Keep new default zones if the saved file predates them.
function mergeDefaults(saved) {
  const def = defaultLayout();
  const byId = new Map(saved.zones.map((z) => [z.id, z]));
  def.zones = def.zones.map((z) => (byId.has(z.id) ? { ...z, ...byId.get(z.id) } : z));
  def.audioOffsetMs = saved.audioOffsetMs ?? 0;
  return def;
}

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(layout)); } catch { /* ignore */ }
  }, 200);
}

const zoneById = (id) => layout.zones.find((z) => z.id === id);

// A gift box as one object (owner): its front and side share their near vertical edge, so the box has six points
// (moving a shared one moves both faces) and one move handle. Selected as "box1+" / "box2+".
function groupOf(id) {
  const m = /^(box\d)\+$/.exec(id || '');
  const front = m && zoneById(m[1]), side = m && zoneById(`${m[1]}Side`);
  if (!front || !side) return null;
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const fq = front.quad, sq = side.quad;
  // The side is the left face when the projector is left of the box (the usual case), else the right face.
  const left = d(fq[0], sq[1]) + d(fq[3], sq[2]) <= d(fq[1], sq[0]) + d(fq[2], sq[3]);
  const pts = left
    ? [[[side, 0]], [[side, 1], [front, 0]], [[front, 1]], [[front, 2]], [[side, 2], [front, 3]], [[side, 3]]]
    : [[[front, 0]], [[front, 1], [side, 0]], [[side, 1]], [[side, 2]], [[front, 2], [side, 3]], [[front, 3]]];
  const names = left
    ? ['top · back of side', 'top · front edge', 'top · front right', 'bottom · front right', 'bottom · front edge', 'bottom · back of side']
    : ['top · front left', 'top · front edge', 'top · back of side', 'bottom · back of side', 'bottom · front edge', 'bottom · front left'];
  return { front, side, pts, names };
}
/** The zones an id selects (one, or both faces of a gift box). */
const zonesFor = (id) => { const g = groupOf(id); return g ? [g.front, g.side] : [zoneById(id)].filter(Boolean); };
const setGroupPoint = (g, i, x, y) => { for (const [z, c] of g.pts[i]) z.quad[c] = [x, y]; };

// What a scene's draw() gets besides the canvas: its zone, and a way to find points of other zones in its own
// 0..1 coordinates (e.g. "the top of box 2, in backdrop space"), so effects can line up across zones.
function sceneEnv(z) {
  return {
    zone: z,
    // a zone point in stage px (the one shared frame: the cast's true size is set here, stageLayout)
    stageOf(id, u, v) { const o = zoneById(id); return o && !o.hidden ? unitToStage(o.quad, u, v) : null; },
    from(id, u, v) {
      const o = zoneById(id);
      if (!o || o.hidden) return null;
      const [x, y] = unitToStage(o.quad, u, v);
      return stageToUnit(z.quad, x, y);
    },
    // Occluder zones (tree shadow, obstacles: WP-09a) as polygons in this zone's unit coords, for stageLayout.
    occluders() {
      return layout.zones.filter((o) => o.occluder && !o.hidden).map((o) => (o.mask || [[0, 0], [1, 0], [1, 1], [0, 1]])
        .map(([u, v]) => { const [x, y] = unitToStage(o.quad, u, v); return stageToUnit(z.quad, x, y); }));
    },
  };
}

// Rolling frame stats for the Show panel (and the smoke test's fps check).
const perf = { frames: 0, frameMs: 0, drawMs: 0, last: 0, stallMs: 0 };
window.__perf = perf;

// ---------- build zone canvases ----------
function buildViews() {
  for (const v of views.values()) v.canvas.remove();
  views.clear();
  for (const z of layout.zones) {
    const canvas = document.createElement('canvas');
    canvas.width = z.res[0]; canvas.height = z.res[1];
    canvas.className = 'zone';
    stage.insertBefore(canvas, handlesLayer);
    views.set(z.id, { canvas, ctx: canvas.getContext('2d') });
  }
  zoneSelect.innerHTML = layout.zones.map((z) => {
    const opt = `<option value="${z.id}">${z.label}</option>`;
    // each gift box also as one object (front + side), listed just before its faces
    return groupOf(`${z.id}+`) ? `<option value="${z.id}+">${z.label.replace(' · front', ' · front + side')}</option>${opt}` : opt;
  }).join('');
  zoneSelect.value = selectedId;
  applyTransforms();
}

function applyTransforms() {
  for (const z of layout.zones) {
    const v = views.get(z.id);
    v.canvas.style.transform = cssMatrixForQuad(z.res[0], z.res[1], z.quad);
    v.canvas.style.display = z.hidden ? 'none' : '';
  }
  renderHandles();
}

// ---------- stage scaling ----------
// The iPad screen (≈ 1.44:1) is squarer than the 1920×1080 stage, and it is mirrored to the projector as it is.
// Letterboxed, a fifth of the wall's height was black bands the zones could never reach (owner, first calibration).
// "Fill" stretches the stage to the whole screen: zones are calibrated on the wall through this same transform, so a
// non-uniform scale costs nothing. Changing it (or the screen size, e.g. leaving fullscreen) moves the zones on the wall.
let scale = 1, scaleY = 1;
const FILL_KEY = 'christmas-mapping.fill.v1';
let fillScreen = (() => { try { return localStorage.getItem(FILL_KEY) !== 'off'; } catch { return true; } })();
function fitStage() {
  if (fillScreen) {
    scale = window.innerWidth / STAGE_W; scaleY = window.innerHeight / STAGE_H;
  } else {
    scale = scaleY = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  }
  stage.style.transform = `translate(-50%,-50%) scale(${scale}, ${scaleY})`;
}
window.addEventListener('resize', fitStage);

function toStage(e) {
  const r = stage.getBoundingClientRect();
  return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scaleY];
}

// ---------- handles ----------
function renderHandles() {
  handlesLayer.innerHTML = '';
  if (mode !== 'calibrate') return;
  if (recheck || guided?.preview != null) return;
  const g = groupOf(selectedId);
  const z = g ? g.front : zoneById(selectedId);
  if (!z) return;
  const add = (x, y, kind, index, cls) => {
    const el = document.createElement('div');
    el.className = `handle ${cls}`;
    if (activeHandle && activeHandle.kind === kind && activeHandle.index === index) el.classList.add('active');
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    el.style.borderColor = z.color;
    el.dataset.kind = kind; el.dataset.index = index;
    handlesLayer.appendChild(el);
  };
  const step = guided && guided.steps[guided.i];
  if (g) {
    g.pts.forEach((members, i) => add(...members[0][0].quad[members[0][1]], 'gcorner', i, ''));
    const all = [...g.front.quad, ...g.side.quad];
    add(all.reduce((a, p) => a + p[0], 0) / all.length, all.reduce((a, p) => a + p[1], 0) / all.length, 'move', 0, 'move');
    if (step) updateGuidedPoint();
  } else if (step) {
    for (const h of step.handles(z)) {
      if (h.kind === 'corner') add(...z.quad[h.index], 'corner', h.index, '');
      else if (h.kind === 'mask') add(...unitToStage(z.quad, ...z.mask[h.index]), 'mask', h.index, 'small');
      else add(z.quad.reduce((a, p) => a + p[0], 0) / 4, z.quad.reduce((a, p) => a + p[1], 0) / 4, 'move', 0, 'move');
    }
    updateGuidedPoint();
  } else if (editMask && z.mask) {
    z.mask.forEach(([u, v], i) => { const [x, y] = unitToStage(z.quad, u, v); add(x, y, 'mask', i, 'small'); });
  } else {
    z.quad.forEach(([x, y], i) => add(x, y, 'corner', i, ''));
    const cx = z.quad.reduce((s, p) => s + p[0], 0) / 4;
    const cy = z.quad.reduce((s, p) => s + p[1], 0) / 4;
    add(cx, cy, 'move', 0, 'move');
  }
}

let dragStart = null;
handlesLayer.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.handle');
  if (!el) return;
  e.preventDefault();
  el.setPointerCapture(e.pointerId);
  activeHandle = { zoneId: selectedId, kind: el.dataset.kind, index: Number(el.dataset.index) };
  dragStart = { p: toStage(e), quads: new Map(zonesFor(selectedId).map((z) => [z.id, z.quad.map((q) => [...q])])) };
  renderHandles();
});

handlesLayer.addEventListener('pointermove', (e) => {
  if (!activeHandle || !dragStart || e.buttons === 0) return;
  moveActive(toStage(e), dragStart);
});

handlesLayer.addEventListener('pointerup', () => { if (dragStart && activeHandle) editedAll(activeHandle.zoneId); dragStart = null; save(); });
const editedAll = (id) => zonesFor(id).forEach((z) => edited(z.id));

// Every hand edit is also kept as an offset over the survey model, so "Use in Mapper" after a re-measure keeps it.
function edited(zoneId) {
  const base = baseLayout().zones.find((z) => z.id === zoneId);
  if (base) recordOffset(offsets, base, zoneById(zoneId));
}

function moveActive([x, y], start) {
  const z = zoneById(activeHandle.zoneId);
  if (activeHandle.kind === 'gcorner') {
    setGroupPoint(groupOf(activeHandle.zoneId), activeHandle.index, x, y);
  } else if (activeHandle.kind === 'move') {
    const dx = x - start.p[0], dy = y - start.p[1];
    for (const [id, q] of start.quads) zoneById(id).quad = q.map(([qx, qy]) => [qx + dx, qy + dy]);
  } else if (activeHandle.kind === 'corner') {
    z.quad[activeHandle.index] = [x, y];
  } else if (activeHandle.kind === 'mask') {
    const [u, v] = stageToUnit(z.quad, x, y);
    z.mask[activeHandle.index] = [Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))];
  }
  applyTransforms();
}

// Arrow nudging for precise alignment (buttons on the panel or keyboard).
function nudge(dx, dy) {
  if (!activeHandle) return;
  const z = zoneById(activeHandle.zoneId);
  if (activeHandle.kind === 'gcorner') {
    const g = groupOf(activeHandle.zoneId), [zz, c] = g.pts[activeHandle.index][0];
    setGroupPoint(g, activeHandle.index, zz.quad[c][0] + dx * nudgeStep, zz.quad[c][1] + dy * nudgeStep);
  } else if (activeHandle.kind === 'move') {
    for (const o of zonesFor(activeHandle.zoneId)) o.quad = o.quad.map(([x, y]) => [x + dx * nudgeStep, y + dy * nudgeStep]);
  } else if (activeHandle.kind === 'corner') {
    const [x, y] = z.quad[activeHandle.index];
    z.quad[activeHandle.index] = [x + dx * nudgeStep, y + dy * nudgeStep];
  } else if (activeHandle.kind === 'mask') {
    const [x, y] = unitToStage(z.quad, ...z.mask[activeHandle.index]);
    const [u, v] = stageToUnit(z.quad, x + dx * nudgeStep, y + dy * nudgeStep);
    z.mask[activeHandle.index] = [Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))];
  }
  editedAll(activeHandle.zoneId);
  applyTransforms(); save();
}

// ---------- render loop ----------
function maskPath(ctx, z) {
  const [w, h] = z.res;
  ctx.beginPath();
  z.mask.forEach(([u, v], i) => (i ? ctx.lineTo(u * w, v * h) : ctx.moveTo(u * w, v * h)));
  ctx.closePath();
}

function updateShow() {
  if (!started) return;
  let st = clock.showTime;
  if (clock.playing) {
    // Once a hold is reached it stays active (looping) until Continue releases it.
    if (!holding) holding = timeline.holdAt(st);
    // Owner (2026-12-20): by default the real-star moment needs no tap. As soon as the hold window starts, the 15 s
    // countdown runs (the tree fills with light from the bottom up, s09) and the show then goes on by itself.
    if (!holding && !manualHold()) holding = timeline.holds.find((h) => !timeline.released.has(h.id) && st >= h.loop[0] && st < h.at) || null;
    if (holding && !releaseAt && !manualHold()) releaseAt = performance.now() + CONTINUE_GRACE * 1000;
    if (holdScene) holdScene.charge = holding && releaseAt ? clamp01(1 - (releaseAt - performance.now()) / (CONTINUE_GRACE * 1000)) : null;
    if (holding && releaseAt && performance.now() >= releaseAt) { releaseHold(); st = clock.showTime; }
    if (holding && st >= holding.loop[1]) { clock.seek(holding.loop[0]); st = holding.loop[0]; }
    if (st >= timeline.duration) { stopShow(); return; }
  }
  return st;
}

function renderFrame(now) {
  const drawStart = performance.now();
  const t = (now - t0) / 1000;
  const showT = mode === 'show' ? updateShow() : undefined;
  let syncFlash = false;
  if (syncTest) {
    const raw = (now - syncBase) / 1000;
    if (Math.floor(raw) !== lastBeep) { lastBeep = Math.floor(raw); beep(); }
    const vis = raw - layout.audioOffsetMs / 1000;
    syncFlash = vis >= 0 && vis % 1 < 0.12;
  }
  for (const z of layout.zones) {
    if (z.hidden) continue;
    const { ctx } = views.get(z.id);
    const [w, h] = z.res;
    setZoneAspect(aspectOf(z, scale, scaleY));      // WP-19: points of light land round on the wall (every draw path)
    // Guided calibration: only the current step's zone, as a high-contrast outline; the quick re-check: markers only.
    if (mode === 'calibrate' && (guided || recheck)) {
      ctx.clearRect(0, 0, w, h);
      const step = guided?.steps[guided.i];
      if (recheck) drawRecheck(ctx, w, h, z, t);
      else if (step && stepZones(step).includes(z.id)) drawGuidedZone(ctx, w, h, z, step, t);
      continue;
    }
    // Occluders (tree shadow, obstacles) only steer the layout: nothing is drawn in them outside Calibrate (the
    // guided scene preview outlines them in red so the owner can see the dogs stand clear).
    if (z.occluder && mode !== 'calibrate') {
      ctx.clearRect(0, 0, w, h);
      if (guided?.preview != null && z.mask) {
        maskPath(ctx, z); ctx.setLineDash([24, 16]); ctx.strokeStyle = '#ff5c6c'; ctx.lineWidth = 5; ctx.stroke(); ctx.setLineDash([]);
      }
      continue;
    }
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (z.mask) { maskPath(ctx, z); ctx.clip(); }
    if (z.occlude) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); }
    if (mode === 'calibrate') {
      calibrationPattern(ctx, w, h, z, zonesFor(selectedId).includes(z));
    } else if (mode === 'test') {
      if (testPattern === 'white') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
      else if (testPattern === 'colors') { ctx.fillStyle = z.color; ctx.fillRect(0, 0, w, h); }
      else calibrationPattern(ctx, w, h, z, false);
    } else if (mode === 'show') {
      if (syncTest) {
        if (syncFlash && (z.id === 'star' || z.id === 'backdrop')) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
      } else if (!started) {
        if (preshow.zones.includes(z.id)) {
          try { preshow.draw(z.id, ctx, w, h, t, t, sceneEnv(z)); }
          catch (e) { console.error('pre-show draw failed', e); }
        }
      } else {
        const scene = timeline.sceneFor(z.id, showT);
        if (scene) {
          timeline.enterIfNeeded(scene);
          try { scene.draw(z.id, ctx, w, h, showT, showT - scene.start, sceneEnv(z)); }
          catch (e) { console.error(`scene ${scene.id} draw failed`, e); }
        } else if (SKY_ZONES.includes(z.id)) {
          skyBase(z.id, ctx, w, h, showT);                 // sky zones never go black between scenes
        }
      }
    } else if (demoEffects[z.id]) {
      demoEffects[z.id](ctx, w, h, t);
    }
    ctx.restore();
    if (mode === 'calibrate' && z.mask) {
      maskPath(ctx, z); ctx.strokeStyle = z.color; ctx.lineWidth = 4; ctx.stroke();
    }
  }
  if (mode === 'show' && started) clock.tick(now);           // restarts the music if the iPad stopped it on its own
  clipsFrame(mode === 'show' && started && clock.playing);   // character clips follow the show clock
  idleMusic.update(mode === 'show' && !started && !syncTest);
  if (perf.last) {
    const k = 0.05;                                        // exponential moving average
    perf.frameMs += ((now - perf.last) - perf.frameMs) * k;
    perf.drawMs += ((performance.now() - drawStart) - perf.drawMs) * k;
  }
  // Longest frame gap while the show plays (shown in the panel): a frozen picture on the wall shows up here.
  if (perf.last && mode === 'show' && started && clock.playing) perf.stallMs = Math.max(perf.stallMs, now - perf.last);
  perf.last = now; perf.frames++;
  if (mode === 'show' && ++uiTick % 6 === 0) updateShowUI(showT);
}

// The next frame is requested whatever happens in this one: an uncaught error would otherwise end the loop for good,
// freezing the picture while the music (its own element) plays on.
function frame(now) {
  try { renderFrame(now); } catch (e) { console.error('frame failed', e); }
  requestAnimationFrame(frame);
}

// ---------- show controls ----------
const $ = (id) => document.getElementById(id);

function stopShow() {
  clock.pause(); clock.seek(0); timeline.reset();
  started = false; holding = null; releaseAt = 0; updateShowUI(0);
}

async function togglePlay() {
  if (syncTest) toggleSync(false);
  // WP-18: Start show works from any mode (it sits above the mode buttons); calibration/guided give way to the show.
  if (mode !== 'show') { if (guided || recheck) exitGuided(); setMode('show'); }
  if (clock.playing) { clock.pause(); }
  else {
    if (!started) { timeline.reset(); clock.seek(0); started = true; perf.stallMs = 0; }
    // The iPad mirrors to the projector: the panel would be on the wall (first test: on the right wall).
    if (autoHide()) toggleUI(false);
    // Fullscreen hides the iPad's clock and battery on the wall; it needs this tap, so it goes before any await.
    if (autoFull()) enterFullscreen();
    await clock.play();
  }
  updateShowUI(clock.showTime);
}

function jumpTo(t) {
  timeline.reset(); timeline.releaseBefore(t);
  clock.seek(t); started = true; holding = null; releaseAt = 0;
  updateShowUI(t);
}

function jumpToCut() {
  if (!started) return;
  const c = cutTime(timeline.sceneAt(clock.showTime));
  if (c !== null && c > clock.showTime) jumpTo(c);
}

// Owner (2026-12-08): Continue gives 15 s to put the real star on the tree before the show moves on; the loop keeps
// playing meanwhile and the panel counts down. A second tap goes on at once.
const CONTINUE_GRACE = 15;
function continueHold() {
  if (!holding) return;
  if (!releaseAt) { releaseAt = performance.now() + CONTINUE_GRACE * 1000; updateShowUI(clock.showTime); return; }
  releaseHold();
}
function releaseHold() {
  if (!holding) return;
  timeline.released.add(holding.id);
  clock.seek(holding.at); holding = null; releaseAt = 0;
}

function toggleSync(on = !syncTest) {
  syncTest = on;
  if (on) { clock.pause(); syncBase = performance.now(); lastBeep = -1; beep(); }
  $('syncBtn').classList.toggle('on', on);
}

function updateShowUI(st = 0) {
  $('playBtn').textContent = clock.playing ? '❚❚ Pause' : (started && clock.showTime > 0 ? '▶ Resume show' : '▶ Start show');
  $('playBtn').classList.toggle('on', clock.playing);
  $('continueBtn').disabled = !holding;
  const cur0 = started ? timeline.sceneAt(st) : null;
  const cut = cutTime(cur0);
  $('cutBtn').disabled = holding || cut === null || cut <= st;
  if (uiTick % 30 === 0) $('perfLabel').textContent = `${Math.round(1000 / (perf.frameMs || 16.7))} fps · draw ${perf.drawMs.toFixed(1)} ms${clipStats.gpu() === null ? '' : ` · clips ${clipStats.gpu() ? 'GPU' : 'CPU'}`}${clock.recoveries ? ` · music restarted ×${clock.recoveries}` : ''}${perf.stallMs > 250 ? ` · longest stall ${(perf.stallMs / 1000).toFixed(1)} s` : ''}`;
  $('continueBtn').classList.toggle('on', !!holding);
  $('timeLabel').textContent = started ? `${fmtTime(st)} / ${fmtTime(timeline.duration)}` : `pre-show · ${fmtTime(timeline.duration)}`;
  if (!seeking) $('seekBar').value = started ? String(st / timeline.duration) : '0';
  const cur = started ? timeline.sceneAt(st) : null;
  const left = releaseAt ? Math.max(0, Math.ceil((releaseAt - performance.now()) / 1000)) : 0;
  $('continueBtn').textContent = releaseAt ? `Go now ▶▶ (${left} s)` : 'Continue ▶▶';
  $('sceneLabel').textContent = holding
    ? (releaseAt ? `⭐ Put the real star on: the show goes on in ${left} s…` : '⏸ Waiting for Continue…')
    : (cur ? cur.title || cur.id : '');
}

// Live-moment fallback (TREATMENT §05): project the star in the finale if the real one couldn't go on.
const SHOW_KEY = 'christmas-mapping.show.v1';
const finale = scenes.find((s) => s.options && 'projectedStar' in s.options);
function showOptions() {
  try { return JSON.parse(localStorage.getItem(SHOW_KEY) || '{}') || {}; } catch { return {}; }
}
function saveShowOption(k, v) {
  try { localStorage.setItem(SHOW_KEY, JSON.stringify({ ...showOptions(), [k]: v })); } catch { /* private mode: not persisted */ }
}
function setProjectedStar(on) {
  if (finale) finale.options.projectedStar = !!on;
  saveShowOption('projectedStar', !!on);
}
const autoHide = () => showOptions().autoHide !== false;
const autoFull = () => showOptions().autoFull !== false;
const manualHold = () => showOptions().manualHold === true;
const holdScene = scenes.find((s) => s.hold);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
function loadShowOptions() {
  const o = showOptions();
  if (finale) finale.options.projectedStar = !!o.projectedStar;
  $('projStar').checked = !!o.projectedStar;
  $('autoHide').checked = o.autoHide !== false;
  $('autoFull').checked = o.autoFull !== false;
  $('manualHold').checked = o.manualHold === true;
}

let seeking = false;
function buildShowPanel() {
  loadShowOptions();
  $('sceneSelect').innerHTML = '<option value="">Jump to scene…</option>' +
    timeline.scenes.map((s) => `<option value="${s.start}">${fmtTime(s.start)} · ${s.title || s.id}</option>`).join('');
  $('delayRange').value = String(layout.audioOffsetMs);
  $('delayValue').textContent = `${layout.audioOffsetMs} ms`;
  clock.latencyMs = layout.audioOffsetMs;
}

$('playBtn').addEventListener('click', togglePlay);
// WP-18: the panel's folding sections stay as the owner left them (all closed by default), so it fits without scrolling.
const FOLD_KEY = 'christmas-mapping.ui.v1';
(() => {
  let open = {};
  try { open = JSON.parse(localStorage.getItem(FOLD_KEY) || '{}').open || {}; } catch { /* default: all closed */ }
  document.querySelectorAll('#panel details.fold').forEach((d) => {
    d.open = !!open[d.id];
    d.addEventListener('toggle', () => {
      open[d.id] = d.open;
      try { localStorage.setItem(FOLD_KEY, JSON.stringify({ open })); } catch { /* private mode: not kept */ }
    });
  });
})();
$('restartBtn').addEventListener('click', () => { const wasPlaying = clock.playing; stopShow(); if (wasPlaying) togglePlay(); });
$('continueBtn').addEventListener('click', continueHold);
$('cutBtn').addEventListener('click', jumpToCut);
$('projStar').addEventListener('change', (e) => { setProjectedStar(e.target.checked); });
$('autoHide').addEventListener('change', (e) => { saveShowOption('autoHide', e.target.checked); });
$('autoFull').addEventListener('change', (e) => { saveShowOption('autoFull', e.target.checked); });
$('manualHold').addEventListener('change', (e) => { saveShowOption('manualHold', e.target.checked); });
$('fillScreen').checked = fillScreen;
$('fillScreen').addEventListener('change', (e) => {
  fillScreen = e.target.checked;
  try { localStorage.setItem(FILL_KEY, fillScreen ? 'on' : 'off'); } catch { /* ignore */ }
  fitStage(); renderHandles();
});
$('syncBtn').addEventListener('click', () => toggleSync());
$('sceneSelect').addEventListener('change', (e) => { if (e.target.value !== '') jumpTo(Number(e.target.value)); e.target.value = ''; });
// Scene ticks under the seek bar, so the operator can land on a scene start by eye.
$('seekBar').style.backgroundImage = `linear-gradient(90deg, ${scenes.map((s) => {
  const x = (100 * s.start / timeline.duration).toFixed(2);
  return `transparent ${x}%, #ffd34d88 ${x}%, #ffd34d88 calc(${x}% + 2px), transparent calc(${x}% + 2px)`;
}).join(', ')})`;
$('seekBar').addEventListener('input', () => { seeking = true; });
$('seekBar').addEventListener('change', (e) => { seeking = false; jumpTo(Number(e.target.value) * timeline.duration); });
$('delayRange').addEventListener('input', (e) => {
  layout.audioOffsetMs = Number(e.target.value);
  clock.latencyMs = layout.audioOffsetMs;
  $('delayValue').textContent = `${layout.audioOffsetMs} ms`;
  save();
});

// ---------- media pack ----------
// Private files live in IndexedDB on this device (see media.js); scenes fetch them with media.objectUrl(name).
async function renderMediaList() {
  const items = await media.list();
  const ul = $('mediaList');
  ul.replaceChildren(...items.map(({ name, size }) => {
    const li = document.createElement('li');
    li.dataset.name = name;
    const label = document.createElement('span');
    label.textContent = `${name} · ${media.fmtBytes(size)}`;
    const del = document.createElement('button');
    del.textContent = 'Delete';
    del.addEventListener('click', async () => {
      if (!confirm(`Delete "${name}" from this device?`)) return;
      try { await media.remove(name); } catch (err) { alert(err.message); }
      if (name === 'master-mix') loadMasterMix();
      if (name === 'music-box-loop') idleMusic.load();
      renderMediaList();
    });
    li.append(label, del);
    return li;
  }));
  if (!items.length) ul.innerHTML = '<li class="hint">No files yet.</li>';
  const est = await media.storageEstimate();
  $('mediaStatus').textContent = est
    ? `Storage used: ${media.fmtBytes(est.usage)} of ${media.fmtBytes(est.quota)}`
    : 'Storage used: unknown on this browser';
}

// The final mix drives the show clock when present; otherwise the clock runs silent.
async function loadMasterMix() {
  const url = await media.objectUrl('master-mix');
  if (!url) { $('musicName').textContent = 'No master-mix in the media pack: silent clock'; return; }
  stopShow(); clock.load(url);
  $('musicName').textContent = 'Music: master-mix (media pack)';
}

$('mediaFiles').addEventListener('change', async (e) => {
  const files = [...e.target.files];
  e.target.value = '';
  let failed = '';
  for (const f of files) {
    try { await media.put(media.logicalName(f.name), f); } catch (err) { failed = err.message; }
  }
  media.persist();
  await renderMediaList();
  if (failed) $('mediaStatus').textContent = failed;
  if (files.some((f) => media.logicalName(f.name) === 'master-mix')) loadMasterMix();
  if (files.some((f) => media.logicalName(f.name) === 'music-box-loop')) idleMusic.load();
});

async function initMedia() {
  try { await media.check(); } catch (err) { $('mediaStatus').textContent = err.message; return; }
  await renderMediaList();
  loadMasterMix();
  idleMusic.load();
}

// ---------- panel ----------
function setMode(m) {
  mode = m;
  document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === m));
  const g = !!(guided || recheck);
  document.getElementById('calibTools').hidden = m !== 'calibrate' || g;
  document.getElementById('guidedTools').hidden = !g;
  document.getElementById('testTools').hidden = m !== 'test';
  document.getElementById('showTools').hidden = m !== 'show' || g;
  if (m === 'show') updateShowUI(started ? clock.showTime : 0);
  if (m !== 'show') { if (clock.playing) clock.pause(); if (syncTest) toggleSync(false); }
  renderHandles();
}

document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { if (guided || recheck) exitGuided(); setMode(b.dataset.mode); }));
document.querySelectorAll('[data-pattern]').forEach((b) => b.addEventListener('click', () => {
  testPattern = b.dataset.pattern;
  document.querySelectorAll('[data-pattern]').forEach((x) => x.classList.toggle('on', x === b));
}));

zoneSelect.addEventListener('change', () => {
  selectedId = zoneSelect.value; activeHandle = null; editMask = false;
  document.getElementById('maskBtn').classList.remove('on');
  document.getElementById('maskBtn').hidden = !zoneById(selectedId)?.mask;
  document.getElementById('hideZone').checked = !!zonesFor(selectedId)[0]?.hidden;
  showZoneHelp();
  renderHandles();
});
function showZoneHelp() { $('zoneHelp').textContent = zoneHelp(selectedId); }

document.getElementById('maskBtn').addEventListener('click', (e) => {
  editMask = !editMask; activeHandle = null;
  e.currentTarget.classList.toggle('on', editMask);
  renderHandles();
});

document.getElementById('hideZone').addEventListener('change', (e) => {
  for (const z of zonesFor(selectedId)) z.hidden = e.target.checked;
  applyTransforms(); save();
});

document.querySelectorAll('[data-nudge]').forEach((b) => b.addEventListener('click', () => {
  const [dx, dy] = b.dataset.nudge.split(',').map(Number); nudge(dx, dy);
}));
document.getElementById('stepSel').addEventListener('change', (e) => { nudgeStep = Number(e.target.value); });

document.getElementById('resetZone').addEventListener('click', () => {
  const sel = zonesFor(selectedId);
  if (!sel.length || !confirm(`Reset "${zoneSelect.selectedOptions[0]?.textContent}" to its default position?`)) return;
  const defs = defaultLayout().zones;
  for (const z of sel) {
    const def = defs.find((d) => d.id === z.id);
    if (def) Object.assign(z, { quad: def.quad, mask: def.mask });
    delete offsets.zones[z.id];
  }
  saveOffsets(offsets);
  activeHandle = null; applyTransforms(); save();
});

document.getElementById('exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(layout, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'mapping-layout.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

document.getElementById('importFile').addEventListener('change', async (e) => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.version !== 1) throw new Error('unknown version');
    layout = mergeDefaults(data); buildViews(); save();
  } catch (err) { alert(`Could not import: ${err.message}`); }
  e.target.value = '';
});

document.getElementById('photoFile').addEventListener('change', (e) => {
  const file = e.target.files[0]; if (!file) return;
  bg.style.backgroundImage = `url(${URL.createObjectURL(file)})`;
  bg.hidden = false;
  document.getElementById('photoOpacity').disabled = false;
});
document.getElementById('photoOpacity').addEventListener('input', (e) => { bg.style.opacity = e.target.value; });
document.getElementById('photoClear').addEventListener('click', () => { bg.hidden = true; bg.style.backgroundImage = ''; });

function enterFullscreen() {
  if (document.fullscreenElement || document.webkitFullscreenElement) return;
  const el = document.documentElement;
  // A refusal (home-screen app, no gesture, headless) just leaves the page as it is.
  try { (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {}); } catch { /* ignore */ }
}
document.getElementById('fullscreenBtn').addEventListener('click', enterFullscreen);

function toggleUI(force) {
  const show = force ?? panel.hidden;
  panel.hidden = !show;
  document.body.classList.toggle('ui-hidden', !show);
}
document.getElementById('hideUI').addEventListener('click', () => toggleUI(false));
document.getElementById('hotCorner').addEventListener('click', () => toggleUI(true));

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  const map = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (map[e.key]) { e.preventDefault(); nudge(...map[e.key]); }
  if (e.key === 'h') toggleUI();
  if ('1234'.includes(e.key) && (guided || recheck)) exitGuided();
  if (e.key === '1') setMode('calibrate');
  if (e.key === '2') setMode('test');
  if (e.key === '3') setMode('demo');
  if (e.key === '4') setMode('show');
  if (mode === 'show' && e.key === ' ') { e.preventDefault(); togglePlay(); }
  if (mode === 'show' && e.key === 'c') continueHold();
});

// ---------- guided calibration (WP-09b) ----------
const clone = (o) => JSON.parse(JSON.stringify(o));
const gStepNow = () => guided && guided.steps[guided.i];
const gHandles = () => { const st = gStepNow(); const z = st?.zone && (zoneById(st.zone) || groupOf(st.zone)); return z ? st.handles(z) : []; };
const CORNER = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];

function startGuided() {
  enterFullscreen();               // calibrate at the show's screen size: the stage fills the screen
  if (!confirm('Build the zones from the room survey (Room model → Setup) and fix them zone by zone? Corrections you made before are kept.')) return;
  modelBase = defaultLayout();                     // fresh: the survey may have changed since this page loaded
  const old = layout;
  const hidden = Object.fromEntries(old.zones.map((z) => [z.id, z.hidden]));
  layout = clone(applyOffsets(modelBase, offsets));
  layout.audioOffsetMs = old.audioOffsetMs ?? 0;
  for (const z of layout.zones) if (z.id in hidden && !z.occluder) z.hidden = hidden[z.id];
  buildViews(); save();
  recheck = false;
  guided = { steps: guidedSteps(layout), i: 0, hi: 0, preview: null };
  setMode('calibrate');
  goStep(0);
}

function goStep(i) {
  if (guided.preview != null) stopPreview();
  guided.i = Math.max(0, Math.min(guided.steps.length - 1, i));
  const st = gStepNow();
  editMask = false; activeHandle = null; guided.hi = 0;
  if (st.zone) {
    selectedId = st.zone; zoneSelect.value = st.zone;
    const h = gHandles()[0];
    if (h) activeHandle = { zoneId: st.zone, ...h };
  }
  $('gTitle').textContent = st.title;
  $('gCount').textContent = ` ${guided.i + 1} / ${guided.steps.length}`;
  $('gTip').textContent = st.tip;
  $('gHelp').textContent = st.zone ? zoneHelp(st.zone) : '';
  $('gEdit').hidden = !st.zone;
  $('gChecks').hidden = st.id !== 'checks';
  $('gRecheck').hidden = true;
  $('gBack').hidden = false;
  $('gBack').disabled = guided.i === 0;
  $('gOk').textContent = st.id === 'checks' ? 'Done ✓' : 'Looks right ✓';
  if (st.id === 'checks') renderChecks();
  renderHandles();
}

function updateGuidedPoint() {
  const hs = gHandles();
  if (!activeHandle) { $('gPoint').textContent = ''; return; }
  const k = hs.findIndex((h) => h.kind === activeHandle.kind && h.index === activeHandle.index);
  if (k >= 0) guided.hi = k;
  const h = hs[guided.hi];
  $('gPoint').textContent = !h ? '' : h.kind === 'move' ? (h && groupOf(gStepNow().zone) ? 'whole box' : 'whole zone')
    : h.kind === 'gcorner' ? groupOf(gStepNow().zone).names[h.index]
      : h.kind === 'corner' ? CORNER[h.index] : `point ${hs.filter((x) => x.kind === 'mask').indexOf(h) + 1}${guided.hi === 0 ? ' (tip)' : ''}`;
}

function stepPoint(d) {
  const hs = gHandles();
  if (!hs.length) return;
  guided.hi = (guided.hi + d + hs.length) % hs.length;
  activeHandle = { zoneId: gStepNow().zone, ...hs[guided.hi] };
  renderHandles();
}

function renderChecks() {
  const cm = (v) => `${v >= 0 ? '' : '−'}${Math.abs(v).toFixed(1)} cm`;
  const cls = (v) => (v < 0 ? 'bad' : v < 2 ? 'warnc' : 'ok');
  let m;
  try { m = layoutMargins(layout, loadModel().room.wallWidth); } catch (err) { console.error(err); }
  const n = Object.keys(offsets.zones).length;
  $('gMargins').innerHTML = m ? [
    `<li class="${cls(m.floorCm)}">Floor (dogs): ${m.floorPx} px spare ≈ ${cm(m.floorCm)}${m.floorCm < 0 ? ': the dogs don’t fit clear of the shadow' : ''}</li>`,
    `<li class="${cls(m.towerCm)}">Tower (cats, guest, chimney): ${m.towerPx} px spare ≈ ${cm(m.towerCm)}</li>`,
    `<li>Shadow / obstacle zones on the floor line: ${m.blocked}</li>`,
    `<li>Hand corrections kept over the model: ${n} zone${n === 1 ? '' : 's'}</li>`,
  ].join('') : '<li class="bad">Could not lay out the stage (see console)</li>';
  const box = $('gPreviews');
  box.replaceChildren(...PREVIEWS.map((p) => {
    const b = document.createElement('button');
    b.textContent = p.label;
    const t = previewTime(timeline.scenes, p);
    b.disabled = t === null;
    b.addEventListener('click', () => {
      box.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      startPreview(t, p);
    });
    return b;
  }));
  $('gLook').textContent = 'Tap a scene to freeze it on the wall (red dashes = the shadow zones).';
}

// Freezes a scene moment on the wall with the calibrated layout (show mode, paused).
function startPreview(t, p) {
  guided.preview = t;
  activeHandle = null;
  setMode('show');
  jumpTo(t);
  $('gLook').textContent = `${fmtTime(t)} · look for: ${p.look}`;
  renderHandles();
}

function stopPreview() {
  guided.preview = null;
  stopShow();
  setMode('calibrate');
  $('gPreviews')?.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
}

function exitGuided() {
  if (guided?.preview != null) stopPreview();
  guided = null; recheck = false; activeHandle = null;
  setMode('calibrate');
}

// Show night: just the corner markers and the star; a knocked tripod is fixed by shifting everything together.
function startRecheck() {
  enterFullscreen();
  if (guided) exitGuided();
  recheck = true; activeHandle = null;
  setMode('calibrate');
  $('gTitle').textContent = 'Quick re-check';
  $('gCount').textContent = '';
  $('gTip').textContent = 'Each corner marker should sit on its real corner (wall, sideboard ends, boxes) and the star on the gold topper (not the dark cut-out star behind it). If one zone is off on its own, use Guided and redo just that step.';
  $('gEdit').hidden = true; $('gChecks').hidden = true; $('gRecheck').hidden = false;
  $('gBack').hidden = true;
  $('gOk').textContent = 'All in place ✓';
}

function shiftAll(dx, dy) {
  const base = baseLayout();
  for (const z of layout.zones) {
    z.quad = z.quad.map(([x, y]) => [x + dx, y + dy]);
    const b = base.zones.find((o) => o.id === z.id);
    if (b) recordOffset(offsets, b, z);
  }
  applyTransforms(); save();
}

$('guidedBtn').addEventListener('click', startGuided);
$('recheckBtn').addEventListener('click', startRecheck);
$('gPrevPt').addEventListener('click', () => stepPoint(-1));
$('gNextPt').addEventListener('click', () => stepPoint(1));
document.querySelectorAll('[data-gnudge]').forEach((b) => b.addEventListener('click', () => {
  const [dx, dy] = b.dataset.gnudge.split(',').map(Number);
  const keep = nudgeStep; nudgeStep = Number($('gStep').value); nudge(dx, dy); nudgeStep = keep;
}));
document.querySelectorAll('[data-gshift]').forEach((b) => b.addEventListener('click', () => {
  const [dx, dy] = b.dataset.gshift.split(',').map(Number); shiftAll(dx * 4, dy * 4);
}));
$('gResetZone').addEventListener('click', () => {
  const st = gStepNow(); if (!st?.zone) return;
  for (const z of zonesFor(st.zone)) {
    const def = baseLayout().zones.find((d) => d.id === z.id);
    if (def) Object.assign(z, clone({ quad: def.quad, mask: def.mask }));
    delete offsets.zones[z.id];
  }
  saveOffsets(offsets);
  applyTransforms(); save(); goStep(guided.i);
});
$('gSkip').addEventListener('click', () => goStep(guided.i + 1));
$('gBack').addEventListener('click', () => goStep(guided.i - 1));
$('gOk').addEventListener('click', () => {
  if (recheck) { exitGuided(); return; }
  if (gStepNow().id === 'checks') exitGuided(); else goStep(guided.i + 1);
});
$('gExit').addEventListener('click', exitGuided);
$('gSide').addEventListener('click', () => { panelDrag.reset(); panel.classList.toggle('left'); });
// The panel is mirrored onto the wall: drag it by its title bar out of the way of the zone being calibrated.
const panelDrag = makeDraggable(panel, panel.querySelector('header'), 'christmas-mapping.panel-pos.v1');
panelDrag.load();

// ---------- go ----------
fitStage();
buildViews();
buildShowPanel();
setMode('calibrate');
document.getElementById('maskBtn').hidden = !zoneById(selectedId).mask;
showZoneHelp();
requestAnimationFrame(frame);
initMedia();

// Offline: cache the app shell (sw.js). Service workers need https or localhost.
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service worker not registered', err));
}
