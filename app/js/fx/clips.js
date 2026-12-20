// Character clips (WP-04): painted cel-animation clips stored as "stacked alpha" MP4s: colour in the top half, a grey
// matte in the bottom half (tools/clip-alpha.js). Each drawn frame is rebuilt into a transparent canvas (matte → alpha)
// and composited normally, so no box ever shows behind a character, whatever the background or browser (Safari has
// no VP9 alpha; the old 'screen' blend left visible black boxes on the wall). Each clip is a muted, inline <video> that is
// kept in step with show time: it plays while the show plays and is re-seeked whenever it drifts, so pausing,
// scrubbing, Cut and frame-by-frame export all show the right frame.
//
// Sources, in order: a media-pack file with the clip's id (lets the owner swap a re-take without a deploy), then the
// committed file `assets/clips/<id>.mp4` (listed in CLIP_FILES and pre-cached by sw.js). Both are loaded as blobs:
// Safari plays <video> only from sources that answer range requests, which service-worker cache hits do not.
// A clip that is missing or still loading makes drawClip() return false, and the caller draws its code placeholder.
import * as media from '../media.js';
import { PERF } from '../perf.js';

/** Clips committed under app/assets/clips/ (others can still come from the media pack). */
export const CLIP_FILES = [
  's04-gandalf-ears', 's04-gandalf-pop', 's04-connor-tail', 's04-orion-ears', 'pet-alaska-idle', 'pet-alaska-lookup',
  'pet-alaska-talk', 'pet-connor-idle', 'pet-connor-lookup', 'pet-connor-talk', 'pet-gandalf-idle',
  'pet-gandalf-lookup', 'pet-gandalf-talk', 'pet-orion-idle', 'pet-orion-lookup', 'pet-orion-talk',
  's03-alaska-boss', 's03-alaska-nooo', 's03-gandalf-bat', 's03-gandalf-oops', 's04-alaska-tail', 's05-connor-hide',
  's05-gandalf-bells', 's07-connor-brave', 's07-connor-carry', 's07-pooh-float', 's08-gandalf-soft',
  's10-alaska-wave', 's10-connor-wave', 's10-gandalf-wave', 's10-orion-wave', 's10-santa-sleigh',
  // WP-14a
  'pet-alaska-lookloop', 'pet-connor-lookloop', 'pet-gandalf-lookloop', 'pet-orion-lookloop', 's03-gandalf-ready', 's05-connor-peek',
  's05-orion-yawn', 's07-pooh-hold', 's07-pooh-wave', 's10-santa-swoop', 's10-santa-goodnight',
  's04-nutcracker-march', 's04-gingerbread-run'   // WP-24a: the two rabbit clips were deleted (REVIEW B7)
];

/**
 * topFade for pet clips: nearly every pet clip has ear tips in its top row (measured 2026-11-18, WP-08c), so all of
 * them fade the top 4 % of the frame. Re-takes framed wider can drop it.
 */
export const EAR_FADE = 0.04;

const BASE = new URL('../../assets/clips/', import.meta.url).href;
const clips = new Map();            // id → { video, ready, failed, keyed canvas }
let playing = false;
let frameNo = 0;
// True once any clip has reported a presented frame: proves requestVideoFrameCallback works here (detached videos
// included), so "no frame yet" can be trusted to mean "not drawable yet". Never set → clips draw as before.
let rvfcSeen = false;
const PRIME_MS = 3000;
/** Running totals for tools/story-cost.js and the panel: clips keyed, ms spent keying, seeks issued. */
export const clipStats = { keys: 0, keyMs: 0, seeks: 0, gpu: () => gpuOk };

function load(id) {
  const c = { video: null, ready: false, failed: false, drawn: -1, src: null, out: null, keyedAt: -1, frames: 0, priming: false };
  clips.set(id, c);
  (async () => {
    let url = null;
    try { url = await media.objectUrl(id); } catch { url = null; }
    if (!url && CLIP_FILES.includes(id)) {
      try {
        const res = await fetch(`${BASE}${id}.mp4`);
        if (res.ok) url = URL.createObjectURL(await res.blob());
      } catch { url = null; }
    }
    if (!url || typeof document === 'undefined') { c.failed = true; return; }
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    // Safari's drawImage(video) blocks the main thread (up to ~1 s, every call) while the video has no decoded frame
    // yet; with a dozen s03 clips that froze the picture at the s02 → s03 change while the music played on. So each
    // clip counts the frames the browser has really presented (requestVideoFrameCallback) and is only drawn once it
    // has one; a short muted play right after loading ("priming", one clip at a time from the pre-show) gets it there.
    if (typeof v.requestVideoFrameCallback === 'function') {
      const onFrame = () => {
        c.frames++; rvfcSeen = true;
        if (c.priming) { c.priming = false; if (c.drawn < frameNo - 1) v.pause(); }
        v.requestVideoFrameCallback(onFrame);
      };
      v.requestVideoFrameCallback(onFrame);
    }
    v.addEventListener('loadeddata', () => {
      c.ready = true;
      if (typeof v.requestVideoFrameCallback !== 'function' || c.frames) return;
      c.priming = true;
      setTimeout(() => { c.priming = false; }, PRIME_MS);
      v.play().catch(() => { c.priming = false; });
    }, { once: true });
    v.addEventListener('error', () => { c.failed = true; }, { once: true });
    // currentTime jumps to the target before the new frame is decoded: re-key once the seek has landed.
    v.addEventListener('seeked', () => { c.keyedAt = -1; });
    v.src = url;
    c.video = v;
  })();
  return c;
}

/** Starts loading clips ahead of time (call from a scene's enter()). */
export function preloadClips(ids) { for (const id of ids) if (!clips.has(id)) load(id); }

/**
 * Loads clips one after another in the background (from the pre-show on), so no scene change has to fetch and decode
 * a dozen videos at once: that burst at the s02 → s03 change is what stalled the music on the iPad. A clip a scene
 * asks for first just loads out of turn. Resolves when all are ready or failed.
 */
export async function preloadInOrder(ids) {
  for (const id of ids) {
    const c = clips.get(id) || load(id);
    const t0 = Date.now();
    const done = () => c.failed || (c.ready && !c.priming);
    while (!done() && Date.now() - t0 < 8000) await new Promise((r) => setTimeout(r, 120));
  }
}

// Test hook (tools/precheck.js): called on every drawClip() with what was asked for and, when drawn, where it landed
// (the canvas transform at the anchor plus the drawn box). Null in the app, so it costs nothing on show night.
let probe = null;
export function setClipProbe(fn) { probe = fn; }

/** True while any clip is still loading or seeking (tools/precheck.js waits on it before reading a frame). */
export function clipsBusy() {
  for (const c of clips.values()) if (!c.failed && (!c.ready || c.priming || c.video?.seeking)) return true;
  return false;
}

/** True once the clip can be drawn. */
export function clipReady(id) { return !!(clips.get(id) || load(id)).ready; }

/** Called by the render loop once per frame: whether the show clock is running. Pauses clips not drawn last frame. */
export function clipsFrame(isPlaying) {
  playing = isPlaying;
  for (const c of clips.values()) {
    if (c.ready && !c.priming && !c.video.paused && c.drawn < frameNo) c.video.pause();
  }
  frameNo++;
}

// WP-16b (21–22 fps seen in s03 on the wall): keying was most of a story frame's cost. It ran on the full video
// (≈ 600 × 1080 px) every time currentTime moved, i.e. every draw at 60 fps for 30 fps clips. Now a clip is keyed
// once per video frame (FPS: every committed clip is 30 fps), at the size it is drawn (KEY_OVER larger, rounded up to
// KEY_STEP px so an easing size doesn't re-allocate every frame), and once for all zones that draw it in a frame (the
// largest size asked for this frame or the last one).
const FPS = 30;
const keyFps = () => (PERF.clips ? FPS / 2 : FPS);      // ?perf=clips: key every other video frame ("on twos")
const KEY_STEP = 16, KEY_OVER = 1.25;

// The fade ramp of the old CPU keyer, as alpha: rows at the top and columns at each side ramp to transparent.
const rampAt = (i, n) => ((i + 0.5) / n) ** 1.5;

// GPU keying (WP-16b): the matte half is drawn through an SVG colour-matrix filter that turns its red channel into
// alpha, then the colour half is drawn 'source-in' over it, so no pixel ever comes back to the CPU (the readback is
// what stalls a frame on the iPad). Canvas filters are fairly new in Safari, so the path checks itself once on a tiny
// test frame and the CPU keyer below is used if the result is wrong (or filters are missing).
const MATTE_FILTER = 'url(#clip-matte-alpha)';
let gpuOk = null;
function gpuKeying() {
  if (gpuOk !== null) return gpuOk;
  gpuOk = false;
  if (new URLSearchParams(globalThis.location?.search || '').get('keyer') === 'cpu') return false;   // tools: compare paths
  try {
    if (!document.getElementById('clip-matte-alpha')) {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
      svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      svg.innerHTML = '<filter id="clip-matte-alpha" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1">'
        + '<feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0"/></filter>';
      document.body.appendChild(svg);
    }
    // test frame: colour (200, 100, 50) over a 50 % grey matte → expect that colour at alpha ≈ 128
    const t = document.createElement('canvas'); t.width = 2; t.height = 4;
    const tc = t.getContext('2d');
    tc.fillStyle = 'rgb(200,100,50)'; tc.fillRect(0, 0, 2, 2);
    tc.fillStyle = 'rgb(128,128,128)'; tc.fillRect(0, 2, 2, 2);
    const o = document.createElement('canvas'); o.width = 2; o.height = 2;
    keyGpu(o.getContext('2d', { willReadFrequently: true }), t, 2, 2, 2, 2, 0);
    const [r, g, b, al] = o.getContext('2d', { willReadFrequently: true }).getImageData(1, 1, 1, 1).data;
    gpuOk = Math.abs(al - 128) <= 4 && Math.abs(r - 200) <= 8 && Math.abs(g - 100) <= 8 && Math.abs(b - 50) <= 8;
  } catch { gpuOk = false; }
  return gpuOk;
}

const fadeMasks = new Map();
/** A tw × th canvas whose alpha is the fade ramp (1 inside), for 'destination-in'. */
function fadeMask(tw, th, fade) {
  const key = `${tw}x${th}x${fade}`;
  let m = fadeMasks.get(key);
  if (m) return m;
  if (fadeMasks.size > 64) fadeMasks.clear();
  m = document.createElement('canvas'); m.width = tw; m.height = th;
  const img = new ImageData(tw, th), d = img.data;
  const rows = Math.min(th, Math.round(fade * th)), cols = Math.min(tw >> 1, Math.round(fade * tw));
  for (let y = 0; y < th; y++) {
    const ky = y < rows ? rampAt(y, rows) : 1;
    for (let x = 0; x < tw; x++) {
      const kx = x < cols ? rampAt(x, cols) : tw - 1 - x < cols ? rampAt(tw - 1 - x, cols) : 1;
      const i = (y * tw + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 255 * ky * kx;
    }
  }
  m.getContext('2d').putImageData(img, 0, 0);
  fadeMasks.set(key, m);
  return m;
}

function keyGpu(o, src, vw, vh, tw, th, fade) {
  o.save();
  o.imageSmoothingQuality = 'high';
  o.globalCompositeOperation = 'copy';
  o.filter = MATTE_FILTER;
  o.drawImage(src, 0, vh, vw, vh, 0, 0, tw, th);           // alpha ← matte (the halves scaled separately: no bleed)
  o.filter = 'none';
  o.globalCompositeOperation = 'source-in';
  o.drawImage(src, 0, 0, vw, vh, 0, 0, tw, th);            // colour, kept where the matte is
  if (fade > 0) { o.globalCompositeOperation = 'destination-in'; o.drawImage(fadeMask(tw, th, fade), 0, 0); }
  o.restore();
}

function keyCpu(c, v, vw, vh, tw, th, fade) {
  if (!c.src || c.src.width !== tw || c.src.height !== th * 2) { c.src = document.createElement('canvas'); c.src.width = tw; c.src.height = th * 2; }
  // Not willReadFrequently: that keeps the canvas on the CPU, so the whole video frame would be read back and scaled
  // there; on a GPU canvas the video is scaled down first and only the small result is read back.
  const sctx = c.src.getContext('2d');
  sctx.imageSmoothingQuality = 'high';
  sctx.clearRect(0, 0, tw, th * 2);
  sctx.drawImage(v, 0, 0, vw, vh, 0, 0, tw, th);
  sctx.drawImage(v, 0, vh, vw, vh, 0, th, tw, th);
  const d = sctx.getImageData(0, 0, tw, th * 2).data, n = tw * th * 4;
  const d32 = new Uint32Array(d.buffer, d.byteOffset, n >> 1), m = n >> 2;
  // alpha ← matte's red channel, same pixel one half below (RGBA bytes = little-endian 0xAABBGGRR)
  for (let i = 0; i < m; i++) d32[i] = (d32[i] & 0x00ffffff) | ((d32[i + m] & 0xff) << 24);
  // Soft top edge: the generated clips cut some ear tips at the frame's top row, so the top rows ramp to
  // transparent and the cut reads as a soft tip instead of a flat line.
  const rows = Math.min(th, Math.round(fade * th));
  for (let y = 0; y < rows; y++) {
    const k = rampAt(y, rows);
    for (let i = y * tw * 4 + 3, e = i + tw * 4; i < e; i += 4) d[i] *= k;
  }
  // WP-19: the same soft ramp on the left and right edges (a paw or tail cut by the video's side read as a hard
  // vertical line on the wall, e.g. Gandalf's pop in s04).
  const cols = Math.min(tw >> 1, Math.round(fade * tw));
  for (let x = 0; x < cols; x++) {
    const k = rampAt(x, cols);
    for (let i = x * 4 + 3, j = (tw - 1 - x) * 4 + 3; i < n; i += tw * 4, j += tw * 4) { d[i] *= k; d[j] *= k; }
  }
  c.out.getContext('2d').putImageData(new ImageData(d.subarray(0, n), tw, th), 0, 0);
}

/**
 * The clip's current frame as a transparent canvas: colour (top half of the video) with the matte (bottom half) as
 * alpha, `need` px tall (the drawn height on the canvas, in device px). Rebuilt only on a new video frame or size, so a
 * paused clip costs nothing.
 */
function keyed(c, fade, need) {
  const v = c.video;
  const vw = v.videoWidth, vh = v.videoHeight >> 1;
  if (c.needAt !== frameNo) { c.lastNeed = c.needAt === frameNo - 1 ? c.need : 0; c.need = 0; c.needAt = frameNo; }
  c.need = Math.max(c.need, need);
  const th = Math.min(vh, Math.ceil(Math.max(c.need, c.lastNeed) * KEY_OVER / KEY_STEP) * KEY_STEP);
  const tw = Math.max(1, Math.round(vw * th / vh));
  if (!c.out || c.out.height !== th || c.out.width !== tw) {
    c.out = document.createElement('canvas'); c.out.width = tw; c.out.height = th;
    c.keyedAt = -1;
  }
  if (c.fade !== fade) { c.fade = fade; c.keyedAt = -1; }
  const fi = Math.round(v.currentTime * keyFps());
  if (c.keyedAt === fi || v.seeking) return c.keyedAt >= 0 || v.seeking ? c.out : null;
  const k0 = performance.now();
  try {
    if (gpuKeying()) keyGpu(c.out.getContext('2d'), v, vw, vh, tw, th, fade);
    else keyCpu(c, v, vw, vh, tw, th, fade);
    c.keyedAt = fi; c.keyN = (c.keyN || 0) + 1;
    clipStats.keys++; clipStats.keyMs += performance.now() - k0;
  } catch { return c.keyedAt >= 0 ? c.out : null; }
  return c.out;
}

/** Test hook only: [x0, y0, x1, y1] of the keyed frame's opaque pixels (alpha > 50 %), in frame px; null if empty. */
function matteBox(c, frame) {
  if (c.matteAt === c.keyN && c.matte !== undefined) return c.matte;
  const { width: w, height: h } = frame;
  const d = frame.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3] > 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  c.matteAt = c.keyN;
  c.matte = x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
  return c.matte;
}

/**
 * Draws a clip's frame at `time` seconds into the clip.
 * opts: x, y (anchor point, px), h (drawn height, px), anchor [ax, ay] (0..1 of the drawn box, default bottom
 * centre), alpha, loop (wrap time instead of holding the last frame), flip (mirror left-right),
 * crop [u0, v0, u1, v1] (part of the video to draw, 0..1), rotate (radians about the anchor), topFade (share of the
 * frame height faded to transparent at the top, for clips whose ears touch the frame's top edge; 0 = none).
 * Returns false (draws nothing) when the clip isn't available, so the caller can draw its fallback.
 */
export function drawClip(ctx, id, time, opts = {}) {
  const c = clips.get(id) || load(id);
  if (!c.ready || c.failed) { probe?.({ id, time, drawn: false, failed: c.failed }); return false; }
  const v = c.video;
  const dur = v.duration || 0;
  if (!(dur > 0) || !v.videoWidth) return false;
  const { x = 0, y = 0, h = 100, anchor = [0.5, 1], alpha = 1, loop = false, flip = false, crop = [0, 0, 1, 1], rotate = 0, topFade = 0 } = opts;
  if (alpha <= 0.01) return true;
  const ct = loop ? ((time % dur) + dur) % dur : Math.min(Math.max(time, 0), dur - 0.04);
  c.drawn = frameNo;
  if (v.loop !== loop) v.loop = loop;
  const moving = playing && (loop || time < dur);
  if (Math.abs(v.currentTime - ct) > (moving ? 0.15 : 0.02) && !v.seeking) {
    clipStats.seeks++;
    try { v.currentTime = ct; } catch { /* not seekable yet */ }
  }
  if (moving && v.paused) v.play().catch(() => {});
  else if (!moving && !v.paused) v.pause();
  if (rvfcSeen && !c.frames) { probe?.({ id, time, drawn: false }); return false; }   // no frame yet: see load()

  const [u0, v0, u1, v1] = crop;
  // drawn height of the whole frame in device px (the canvas transform's larger axis scale covers ctx.scale(k, 1))
  const m = ctx.getTransform();
  const need = h / (v1 - v0) * Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
  const frame = keyed(c, topFade, need);
  if (!frame) { probe?.({ id, time, drawn: false }); return false; }
  const fw = frame.width, fh = frame.height;
  const sw = (u1 - u0) * fw, sh = (v1 - v0) * fh;
  const dh = h, dw = h * ((u1 - u0) * v.videoWidth) / ((v1 - v0) * (v.videoHeight >> 1));
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  if (rotate) ctx.rotate(rotate);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(frame, u0 * fw, v0 * fh, sw, sh, -anchor[0] * dw, -anchor[1] * dh, dw, dh);
  if (probe) {
    // the matte's bounding box in the drawn box's coordinates (WP-16 overlap check): test-only, so the scan is fine here
    const mb = matteBox(c, frame), sx = dw / sw, sy = dh / sh, ox = -anchor[0] * dw - u0 * fw * sx, oy = -anchor[1] * dh - v0 * fh * sy;
    probe({ id, time: ct, drawn: true, held: !loop && time >= dur - 0.04, m: ctx.getTransform(), box: [-anchor[0] * dw, -anchor[1] * dh, dw, dh], alpha: ctx.globalAlpha, anchor, canvas: ctx.canvas,
      matte: mb && [ox + mb[0] * sx, oy + mb[1] * sy, (mb[2] - mb[0]) * sx, (mb[3] - mb[1]) * sy] });
  }
  ctx.restore();
  return true;
}
