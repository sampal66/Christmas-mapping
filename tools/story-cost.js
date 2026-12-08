// Story-scene render cost with the clips really playing (WP-16b). flash-check's cost table draws scenes before the clip
// videos have loaded, so it never pays for clip keying, the suspect for the 21–22 fps seen in s03 on the wall. This
// tool loads every committed clip, then plays a few windows of each story scene in real time (the videos run, so a clip
// is keyed whenever it shows a new frame, as on show night) and reports ms per frame (all zones, raster flushed) plus a
// breakdown: clip keying (count, ms) and stageLayout. Headless software raster: compare before/after, not with the iPad.
// Usage: node tools/story-cost.js [--scene s03,s05] [--frames 120] [--runs 3] [--rate 0.5] [--perf tree]
const { chromium } = require('playwright');
const { serve } = require('./serve');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt; };
const SCENES = opt('scene', 's03,s05,s07,s08,s10').split(',');
const FRAMES = Number(opt('frames', 120));
const PERF = opt('perf', '');
// Headless renders at ≈ 25–30 fps, the iPad aims at 60: playing the clips and the show clock at RATE (0.5) gives each
// clip-second as many draws as 60 fps would, so per-frame keying shows up as it would on the wall.
const RATE = Number(opt('rate', 0.5));
const RUNS = Number(opt('runs', 1));   // repeat and average (headless timings are noisy)

const PAGE = `<!doctype html><meta charset="utf-8"><title>story-cost</title>
<style>html,body{margin:0;background:#000;overflow:hidden}#stage{position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:hidden}
canvas.zone{position:absolute;left:0;top:0;transform-origin:0 0}</style><body><div id="stage"></div></body>`;

async function run({ ids, frames, rate }) {
  const SPAN = { s10: [63, 78] };      // s10: the pets arrive just before `wave` (≈ 65 s) and leave at wave + 12.6
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { this.playbackRate = rate; this.defaultPlaybackRate = rate; return play.call(this); };
  const { scenes } = await import('/js/scenes/index.js');
  const { defaultLayout } = await import('/js/layout.js');
  const { cssMatrixForQuad, stageToUnit, unitToStage } = await import('/js/homography.js');
  const { skyBase, SKY_ZONES } = await import('/js/scenes/common.js');
  const { clipsBusy, clipsFrame, preloadClips, CLIP_FILES, clipStats } = await import('/js/fx/clips.js');
  const { stageLayout } = await import('/js/scenes/stage.js');
  const { aspectOf, setZoneAspect } = await import('/js/fx/util.js');
  preloadClips(CLIP_FILES);
  for (const until = performance.now() + 30000; clipsBusy() && performance.now() < until;) await new Promise((r) => setTimeout(r, 50));
  const layout = defaultLayout();
  const byId = Object.fromEntries(layout.zones.map((z) => [z.id, z]));
  const views = layout.zones.map((z) => {
    const c = document.createElement('canvas');
    c.width = z.res[0]; c.height = z.res[1]; c.className = 'zone';
    c.style.transform = cssMatrixForQuad(z.res[0], z.res[1], z.quad);
    document.getElementById('stage').appendChild(c);
    return { z, ctx: c.getContext('2d') };
  });
  const env = (z) => ({
    zone: z,
    stageOf(id, u, v) { const o = byId[id]; return o ? unitToStage(o.quad, u, v) : null; },
    from(id, u, v) { const o = byId[id]; if (!o) return null; const [x, y] = unitToStage(o.quad, u, v); return stageToUnit(z.quad, x, y); },
    occluders: () => layout.zones.filter((o) => o.occluder).map((o) => o.mask.map(([u, v]) => { const [x, y] = unitToStage(o.quad, u, v); return stageToUnit(z.quad, x, y); })),
  });
  const raf = () => new Promise((r) => requestAnimationFrame(r));
  const out = [];
  for (const id of ids) {
    const scene = scenes.find((s) => s.id.startsWith(id));
    scene.enter?.();
    const mine = views.filter((v) => scene.zones.includes(v.z.id));
    const draw = (local) => {
      for (const { z, ctx } of mine) {
        const [w, h] = z.res;
        ctx.clearRect(0, 0, w, h);
        setZoneAspect(aspectOf(z));
        ctx.save();
        scene.draw(z.id, ctx, w, h, scene.start + local, local, env(z));
        ctx.restore();
      }
      for (const { ctx } of mine) ctx.getImageData(0, 0, 1, 1);
    };
    // windows spread over the story part (skip the very start: arrivals); s10's story part is the pets' wave
    const [a, b] = SPAN[id] || [0, scene.duration];
    const starts = [0.15, 0.4, 0.65, 0.85].map((f) => a + f * (b - a));
    let sum = 0, n = 0, worst = 0, showS = 0;
    const acc = { keys: 0, keyMs: 0, seeks: 0 };
    for (const s0 of starts) {
      // settle: seek every clip to the window start, then play in real time
      clipsFrame(false); draw(s0);
      for (const until = performance.now() + 3000; clipsBusy() && performance.now() < until;) await new Promise((r) => setTimeout(r, 20));
      const k0 = { ...clipStats };
      const tStart = performance.now();
      let local = s0;
      for (let i = 0; i < frames / starts.length; i++) {
        await raf();
        local = s0 + rate * (performance.now() - tStart) / 1000;
        clipsFrame(true);
        const f0 = performance.now();
        draw(local);
        const ms = performance.now() - f0;
        sum += ms; n++; worst = Math.max(worst, ms);
      }
      clipsFrame(false);
      showS += local - s0;
      for (const k in acc) acc[k] += clipStats[k] - k0[k];
    }
    // stageLayout alone, for the wall zone (it runs once per stage zone per frame)
    const wall = byId.wall;
    const L0 = performance.now();
    for (let i = 0; i < 200; i++) stageLayout(env(wall), wall.res[0], wall.res[1]);
    const layoutMs = (performance.now() - L0) / 200;
    out.push({ id: scene.id.slice(0, 3), avg: sum / n, worst, keys: acc.keys / n, keyMs: acc.keyMs / n,
      keysPerS: acc.keys / showS, seeks: acc.seeks / showS, layoutMs });
  }
  return { rows: out, gpu: clipStats.gpu?.() };
}

(async () => {
  const server = await serve({ '/story-cost.html': PAGE });
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  let rows = null, gpu = null;
  for (let i = 0; i < RUNS; i++) {
    await page.goto(`${base}/story-cost.html${PERF ? `?perf=${PERF}` : ''}`);
    const { rows: r, gpu: g } = await page.evaluate(run, { ids: SCENES, frames: FRAMES, rate: RATE });
    gpu = g;
    rows = rows ? rows.map((o, j) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? v + r[j][k] : v]))) : r;
  }
  rows = rows.map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? v / RUNS : v])));
  console.log(`scene  ms/frame avg  worst   keys/frame  key ms/frame  keys/show-s  seeks/show-s  stageLayout ms (wall, 1 call)   [rate ${RATE}; keyer ${gpu ? 'GPU' : 'CPU'}]`);
  for (const r of rows) {
    console.log(`${r.id.padEnd(6)} ${r.avg.toFixed(1).padStart(8)}  ${r.worst.toFixed(1).padStart(8)}  ${r.keys.toFixed(2).padStart(9)}  ${r.keyMs.toFixed(1).padStart(11)}  ${r.keysPerS.toFixed(0).padStart(10)}  ${r.seeks.toFixed(2).padStart(11)}  ${r.layoutMs.toFixed(3).padStart(10)}`);
  }
  if (errs.length) console.log('page errors:', errs.slice(0, 5).join(' | '));
  await browser.close();
  server.close();
})();
