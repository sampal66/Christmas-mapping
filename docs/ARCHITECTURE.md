# Architecture — Christmas Mapping Show

> How the system is built and how the parts connect. Living document; record decisions in §07.
> Related: [PRD](PRD.md) · [DESIGN_SYSTEM](DESIGN_SYSTEM.md) · [AGENTS](AGENTS.md)

| | |
|---|---|
| **Status** | v1 — Mapper v0, timeline/audio and media pack + offline built; export designed, not yet built |
| **Last updated** | 2026-11-18 |

---

## 01 · System overview

```
 ┌──────────── content creation (cloud) ────────────┐        ┌──────────── show night (home) ────────────┐
 │ Claude cloud session ── code, scenes, docs        │        │                                            │
 │ ElevenLabs ── narration, sfx, music, char. art    │  git   │  iPad Air 5 · Safari                       │
 │ Public-domain sources ── carol recordings          │ ─────▶ │   Mapper app (GitHub Pages, offline cache) │
 │ tools/ ── smoke tests, MP4 export (headless)       │ Pages  │   + media pack (local, IndexedDB)          │
 └───────────────────────────────────────────────────┘        │      │ USB-C→HDMI          │ Bluetooth      │
                                                              │      ▼                     ▼                │
                                                              │  HAPPRUN H1 projector   Samsung soundbar    │
                                                              │      ▼                                      │
                                                              │  wall · sideboard · boxes · tree · star     │
                                                              └────────────────────────────────────────────┘
```

## 02 · Tech stack

| Layer | Choice | Why |
|---|---|---|
| App | **Vanilla HTML/CSS + ES modules**, no build step, no runtime dependencies | edit from an iPad, nothing to install, easy to host |
| Warping | **CSS `matrix3d` homography** on one `<canvas>` per zone | GPU-composited in Safari, simple, precise |
| Drawing | Canvas 2D per zone (effects, sprites, video frames) | enough for 2D animation at 1080p |
| Audio | HTML `<audio>` (one master track) + Web Audio for effect previews | the audio clock drives the show |
| Storage | `localStorage` (calibration), IndexedDB (media pack) | per-device, private, offline |
| Hosting | GitHub Pages via Actions (`.github/workflows/pages.yml`) | free; deploys `app/` from `main` |
| Tests | Playwright + preinstalled Chromium (`tools/smoke-test.js`) | headless check from cloud sessions |
| Export | Headless Chromium frame stepping + ffmpeg (planned) | deterministic 1080p MP4 backup |
| Content AI | ElevenLabs (TTS, music, sfx, image/video), via the MCP connector | one place for credits |

## 03 · Project structure

```
christmas-mapping/
├─ CLAUDE.md                 entry point for Claude sessions → docs/AGENTS.md
├─ README.md
├─ docs/
│  ├─ PRD.md                 what and why
│  ├─ DESIGN_SYSTEM.md       look, sound, safety rules
│  ├─ ARCHITECTURE.md        this file
│  ├─ AGENTS.md              rules for AI agents
│  ├─ CONTROL.md             work-package board + handoff log
│  ├─ work-packages/         one self-contained brief per WP
│  ├─ PLAN.md                timeline and room notes
│  └─ SCRIPT.md              Spanish narration + pet dialogue script with {BABY} placeholder
├─ app/                      the Mapper web app (deployed as-is)
│  ├─ index.html, style.css
│  └─ js/
│     ├─ main.js             UI, modes, handles, render loop
│     ├─ homography.js       quad ↔ rectangle math, CSS matrix3d
│     ├─ layout.js           default zones, stage size
│     ├─ effects.js          calibration pattern and demo effects
│     ├─ palette.js          DESIGN_SYSTEM §03 colour tokens (rgb/rgba/mix helpers)
│     ├─ fx/                 effect library: pure (ctx, w, h, t, opts) functions, cue sheets, beat grid,
│     │                      3D point clouds (points3d.js) and 3D fireworks (fireworks3d.js)
│     ├─ timeline.js         scene scheduler, hold points
│     ├─ audio.js            master clock (audio or silent), latency, sync beep
│     ├─ media.js            media pack (IndexedDB)
│     └─ scenes/             index.js (running order + holds) + one module per scene
│  └─ fonts/                 bundled title fonts (offline) + licences
├─ assets/                   non-personal art, PD music, sfx; CREDITS.md; layouts/
├─ tools/
│  ├─ smoke-test.js          headless app test (runs flash-check.js too)
│  ├─ flash-check.js         renders every scene; fails on > 3 flashes/s or > 50% jumps; logs render cost
│  ├─ serve.js               static server shared by the tools
│  └─ (planned) export-mp4.js
└─ .github/workflows/pages.yml
```

## 04 · Core concepts

### 4.1 Stage and zones
- **Stage:** a fixed logical canvas of **1920 × 1080** (projector native), scaled to fit the window.
- **Zone:** a region mapped onto one physical surface. Each zone owns an offscreen-sized canvas (`res`),
  drawn in its own flat coordinates, then warped onto its `quad` with a homography.
- **Draw order:** the `layout.zones` array order (bottom → top).
  - `occlude: true` fills the zone's mask black first, so light from lower zones doesn't spill onto that object.
  - `mask` is an optional polygon in unit coordinates (0..1) of the zone; drawing is clipped to it (e.g. the tree).

### 4.2 Layout file (calibration), `version: 1`
```json
{
  "version": 1,
  "audioOffsetMs": 0,
  "zones": [
    { "id": "tree", "label": "Tree", "color": "#aed581", "res": [768, 1024],
      "quad": [[185,37],[849,37],[849,1080],[185,1080]],
      "occlude": true, "mask": [[0.5,0],[0.6,0.18], "..."], "hidden": false }
  ]
}
```
- Saved to `localStorage["christmas-mapping.layout.v1"]` on every change. Exportable as `mapping-layout.json`.
- The JSON contains no personal data, so it's safe to commit as `assets/layouts/dining-room.json` after calibration.

### 4.3 Modes
| Mode | What renders | Handles |
|---|---|---|
| Calibrate | ID-coloured grid and label per zone; tree outline | corners, move, mask points; arrow nudge |
| Test | grid / white / zone colours | — |
| Demo | `demoEffects[zoneId]` placeholder effects | — |
| Show | pre-show starfield → timeline scenes synced to the clock; sync test | — |

### 4.4 Timeline engine and scenes (built: WP-01 engine, WP-03 scenes)
```js
// scenes/s02-tree.js
export default {
  id: 's02-tree', start: 60.0, duration: 90.0,      // seconds on the master track
  zones: ['tree', 'star', 'wall'],
  enter(ctx) {},                                    // preload sprites
  draw(zoneId, ctx2d, w, h, t, local) {},           // t = show time, local = t - start
};
```
- **As built (WP-03):** a scene module exports `{ id, title, duration, zones, cues: [{ t, name }], enter?(), draw(zoneId,
  ctx, w, h, t, local, env) }`; `scenes/index.js` lays the starts end to end in running order, so re-timing one scene
  never moves the others by hand. `env.zone` is the zone being drawn and `env.from(otherZone, u, v)` maps a point of
  another zone into this zone's 0..1 coordinates (e.g. sparkles rising out of box 2 on the backdrop). Effects key
  off cue names through `cueSheet(cues, grid)`, so music re-timing only edits numbers. **Beat sync:** each light-show
  scene exports `beats: { bpm, perBar, offset?, times? }` and builds `beatGrid(beats)`. All motion runs on
  `grid.warp()` (a clock that surges on each beat), brightness accents use `pulse()`/`barPulse()`, progress uses
  `steps()` (one eased step per beat), and cues snap to the nearest beat. Today `bpm` is a placeholder; WP-05
  fills `times` with the real beat times of each recording (scene-local seconds), and nothing else changes. Every scene has `out`; scenes on the
  cut list have `cut` (Show panel **Cut ⏭** jumps to it). s09 declares `hold: { loop: [from, to] }`, which
  `index.js` turns into the timeline hold. s00 (pre-show) is drawn whenever the show isn't playing. Sky zones (`wall`,
  `rightStrip`) that no scene owns get the dusk starfield, never black. s10 has `options.projectedStar` (Show-panel
  checkbox, saved in `localStorage` `christmas-mapping.show.v1`) and reads one media-pack photo named `family…` to
  build the closing constellation on the device (heart-shaped fallback when it's missing).
- **Clock** (`audio.js`, `MasterClock`): `showTime = mediaTime − audioOffsetMs / 1000`. Here `audioOffsetMs` is the
  Bluetooth latency (0–500 ms) and delays the visuals. `mediaTime` comes from the `<audio>` element, or from a silent
  `performance.now()` clock when no music is loaded. Every frame, each active scene draws the
  zones it owns. Zones without an active scene render black.
- **Hold points:** `{ at: 640.0, loop: [632.0, 640.0] }`. The audio and visuals loop that segment until the
  operator taps **Continue** (live star moment).
- **Operator controls:** Play, Pause, Restart, Jump to scene, Continue (hold), audio-delay slider (±500 ms).
  A test tone and flash help set the delay by eye and ear.

### 4.5 Media pack and offline (built, M8/M9 — WP-02)
- Personal files (family photos, narration WAVs that say the baby's name, the final mix) are **never in git**
  (`.gitignore` blocks `media/`, `*.private.*`, `assets/private/`).
- They are imported on the iPad via the panel's **Media pack** section (`<input type="file" multiple>`) and stored
  by `app/js/media.js` in IndexedDB (`christmas-mapping-media`, store `files`) as Blobs keyed by logical name =
  file name without extension (`photo-1.jpg` → `photo-1`). API: `put`, `get → Blob|null`, `list`, `remove`,
  `objectUrl(name)` (cached; `null` when missing, so scenes draw a placeholder). Every call is try/catch'd and the
  panel shows a clear message when storage is blocked. The panel also shows `navigator.storage.estimate()` and asks
  for `navigator.storage.persist()` after an import.
- `master-mix`, when present, is loaded into the MasterClock at startup (and after import/delete); otherwise the
  clock runs silent. This replaces WP-01's temporary music loader.
- **Offline:** `app/sw.js` precaches the app shell (HTML, CSS, JS, manifest, icons) cache-first under a versioned
  cache name (`christmas-mapper-vN`) and deletes old caches on activate. **Bump `VERSION` in `sw.js` whenever a
  shell file changes**, or the iPad keeps the old copy. The smoke test fails if a `.html/.css/.js` file is missing
  from `SHELL`. `app/manifest.webmanifest` + icons enable "Add to Home Screen" (fullscreen, landscape).

### 4.7 Room model (built, M12)
- `app/js/stage-model.js` holds the measured stage in metres: wall, right wall, sideboard, tree (cone), star, gift
  boxes, fixtures and the projector pose and throw ratio. Data comes from [STAGE_SURVEY](STAGE_SURVEY.md).
  - **World axes:** origin = floor at the doorway jamb on the main-wall plane; x along the wall, y into the room,
    z up.
  - **Projector:** a pinhole camera, focal length = throw ratio × 1920 px, auto-aimed at the middle of the stage's
    angular extent.
  - **`layoutFromModel()`** projects each object's front plane into stage pixels and returns a normal layout:
    - zones are clipped so the handles stay inside the image
    - the tree mask is generated from the cone
    - the hidden sideboard strip starts `hidden`
  - **`coverage()`** and **`requiredThrowRatio()`** check the projector fit.
- **`layout.js` `defaultLayout()` = `layoutFromModel(loadModel())`.** Hand-written default quads are gone.
  `model-store.js` keeps the owner's edits on the device.
- **`app/model.html`** (Room model page):
  - shows a projector view, a top view and a side view
  - shows the fit (needed vs actual throw ratio) and editable numbers
  - "Use in Mapper" writes the generated zones into the saved layout
- **When the projector arrives:** enter its real distance, height and throw ratio, press "Use in Mapper", then
  fine-tune in Calibrate.
- **Limits:** front faces only (the box side faces are not zones yet). The tree and star are vertical cards facing
  the projector. Lens offset is ignored (only the field of view matters for coverage).

### 4.6 MP4 export (planned, M10)
- `tools/export-mp4.js` loads the app in headless Chromium with `?render=1&layout=<json>`. It replaces the
  clock with a deterministic frame counter (30 or 60 fps), captures each stage frame, and pipes it to ffmpeg
  with the master audio.
- Output: `show-1080p.mp4` for iPad Files playback or a USB stick in the projector.

## 05 · Data flow (show night)

1. Open the app (cached) → load the layout from `localStorage` → load the media pack from IndexedDB.
2. The operator checks calibration (Test → White) and sets the audio delay.
3. Show → Play: the audio clock starts, and scenes render into the zones.
4. At the hold point, the show loops softly until Continue. The live star moment happens.
5. Finale → end card → pre-show loop.

## 06 · Scalability and reuse
- The app is content-agnostic: new walls are just new `layout` files, and new shows are new `scenes/` folders.
- **WebGL path (future):** if Canvas 2D can't hold 60 fps on the iPad, swap per-zone canvases for a single WebGL
  renderer that does the warp in shaders (same layout file).
- **Auto-calibration (future):** project a Gray-code pattern and photograph it with the iPad camera.

## 07 · Decision log

| Date | Decision | Reason |
|---|---|---|
| 2026-11-16 | Vanilla JS, no build | iPad-only development; zero tooling |
| 2026-11-16 | CSS `matrix3d` warping instead of WebGL (for now) | simpler, GPU-composited, enough for 8 zones |
| 2026-11-16 | Audio element as master clock | sync stays correct even if frames drop |
| 2026-11-16 | Personal media in IndexedDB, not git | the repo is public |
| 2026-11-16 | GitHub Pages from `main` | free hosting for a public repo |
| 2026-11-16 | Public-domain recordings for carols | saves ElevenLabs credits; legal clarity |
| 2026-11-16 | Repo stays public (open source); personal photos and audio stay on-device | owner decision |
| 2026-11-16 | Build in work packages, one per session | keeps context windows small (AGENTS §03a) |
| 2026-11-16 | Cache-first service worker with a hand-kept, versioned shell list | show night must work with no Wi-Fi; a smoke-test check keeps the list complete |
| 2026-11-16 | `master-mix` from the media pack drives the show clock | one source of truth for the final mix; no per-session file picking |
| 2026-11-16 | Default zones are generated from a metric room model, not hand-placed | one set of measurements drives the zones, coverage checks and the projector choice; re-aiming is just new numbers |
| 2026-11-17 | Every scene exports a `cut` cue (and `out`); the operator can jump to it on the night | lets the show shrink from ≈12 to ≈10 min without breaking the story (TREATMENT §06) |
| 2026-11-17 | Scenes end on, and sit over, the dim `dusk` starfield, never pure black | the LCD projector's black glows; a night-sky base hides the rectangle (DESIGN_SYSTEM §02) |
| 2026-11-17 | s09 (live star) is built with the effects scenes in WP-03, not WP-08 | it's effects only (halo, dim sky, loop); the story WP gets lighter |
| 2026-11-17 | Scene starts are computed from durations in running order; story scenes get timed placeholders | the master timeline and cut list can be rehearsed now, and WP-08 just swaps the placeholder modules |
| 2026-11-17 | Scenes get an `env` with `from(zone, u, v)` (homography between zones) | effects line up across zones (sparkles from a box onto the backdrop, ripples from the star) and follow calibration |
| 2026-11-17 | Unowned sky zones draw the dusk starfield; the backdrop stays transparent over the wall's sky | no black gaps between scenes and no seam where the backdrop sits on the wall |
| 2026-11-17 | Glows are cached sprites/gradients with additive blending; titles are cached bitmaps | keeps hundreds of soft particles and blurred text inside the iPad frame budget |
| 2026-11-17 | Safety is tested, not eyeballed: `tools/flash-check.js` measures per-zone luminance at 20 fps | DESIGN_SYSTEM §06 limits are non-negotiable (baby and dog in the audience) |
| 2026-11-17 | Every light-show animation is driven by a per-scene beat grid (warp clock, accents, beat-stepped progress, beat-snapped cues) | owner: the show should move to the music; one `beats` entry per scene swaps placeholder tempo for the real beat map |
| 2026-11-17 | Beat motion uses a smooth speed modulation (1 ± 0.35 per beat) and soft-attack accents, not eased surges | owner: the stepped surges looked forced |
| 2026-11-17 | Stars and fireworks are 3D point clouds (`fx/points3d.js`, `fx/fireworks3d.js`): perspective projection, slow rotation, staggered curved morphs | owner wants the drone-show look; one swarm re-forming keeps transitions continuous |
| 2026-11-17 | Gift boxes stacked (small on big); the room model generates a zone per face the projector can see (`box1`/`box2` fronts, `box1Side`/`box2Side`) | owner: real box mapping uses several surfaces; from the projector (left, 1.45 m) the fronts and left sides are lit, tops are slivers |
| 2026-11-17 | The tree is a 3D cone of points with layered surface patterns (`fx/megatree.js`), mixed per point in one pass | owner wanted more dynamic tree effects; one draw per light keeps it affordable |
| 2026-11-17 | Constellations get dim star-atlas figure art (`fx/figures.js`) set back in depth, plus a nebula glow | owner: constellations looked flat and too simple |
| 2026-11-17 | Constellation art = real public-domain atlas engravings (Jamieson 1822), cut out and tinted, drawn as cards in the swarm's 3D view; star positions come from the same plates | owner wanted authentic star-atlas art; one image draw per figure is cheap |
| 2026-11-17 | Hold-loop visuals use periods that divide the loop length | the s09 loop seam is invisible (flash-check verifies it) |
| 2026-11-17 | Beat maps live in one data file, `scenes/beatmaps.js` (scene-local times, first beat = downbeat); scenes spread them into `beats` | the tap tool exports one entry, so fixing a map never touches scene code |
| 2026-11-17 | Fast or rubato pieces are tracked at the bar pulse and split evenly (`tools/beats.js --subdivide`) | tracking 170–200 bpm waltz beats directly drifts; bars are steady and land on the "one" |
| 2026-11-17 | s04 and s09 music replaced by new originals (owner); their cues and beat maps were re-derived with `tools/beats.js` and snapped to downbeats at the real section changes | the visuals stay locked to the music, and WP-11 builds on final timing |
| 2026-11-17 | On the iPad, voices and sfx are **baked into the single `master-mix`** (rendered in the cloud by WP-08 from the per-line files); per-line files exist only in the cloud/ElevenLabs | the iPad has very little storage (owner); one ≈ 12 MB file instead of ~70 clips, and one clock source |
| 2026-11-17 | Speech is one file per script line, named by its `SCRIPT.md` id (`s03-alaska-01`) and placed by WP-08 at `cue + offset`; lines that say `{BABY}` are 🔒 personal (real name typed only at generation time; audio in the media pack only) | re-takes swap one file without re-timing a scene; the real name never reaches git |
| 2026-11-17 | s04's flying objects are **code-drawn sprites baked once** into cached canvases (`fx/toys.js`) and moved by an analytic toss/bounce model (`tossSpec`/`tossAt`); they fly on the **wall** zone | no generated-art credits; one blit per object keeps ≈100 on screen cheap; any frame is reproducible (MP4 export); the wall spans the whole stage, so arcs aren't clipped at the backdrop edge |
| 2026-11-17 | The s05 Mickey (`fx/mickey-stars.js`) is a **drone-show volume**: keyframed joint poses place a fixed set of surface points per part (Fibonacci spheres/ellipsoids, thick discs, spiral tubes) each frame; no outline art (owner: drone swarm with depth) | the swarm can morph in from the film frame and keep point identity while he moves; the same pattern serves WP-11b's pet figures |
| 2026-11-17 | Story placeholders take `drawBackdrop` for finished pieces; `effects: true` makes the flash check render them | WP-08 can lift the piece into the real scene unchanged, and the safety check covers it now |
| 2026-11-17 | Recordings stay off the repo; `tools/beats.js` decodes WAV itself and other formats via the system ffmpeg | repo size and "no new dependencies"; ffmpeg is only an optional convenience for the offline tool |
| 2026-11-17 | The s06 pet star figures (`fx/pet-stars.js`) are **3D drone-swarm volumes**. A small pen writes fixed-count parts (Fibonacci ellipsoids, spiral tubes, cones, a few feature points) from keyframed poses, with markings painted per point. The drones morph in from the constellation's own cloud and back again. | Owner: every constellation figure is drone-show style with depth, not a dotted outline. Fixed counts keep each swarm's identity (as in the Mickey). Pets draw with their own crisp drone sprite (coloured core, faint halo, no white centre) at about 220–250 points, and far-side drones are dimmer. Silhouettes only, no face features. That costs about 1–2 ms each headless. | Owner: big bright dots merged into a ball of light, and faces can't read at this size. |
| 2026-11-18 | s06 constellation art is *Urania's Mirror* (1824). Each figure is cut out along a hand-traced outline. Engraved lines become soft alpha (local darkening, no threshold) plus a faint body tone, saved as 800 px grey+alpha PNGs. Star positions are read off the cards. | Owner: the Jamieson crops looked distorted (hard threshold on low-res thumbnails) and the grid was unwanted. Erasing the grid smeared the art; these cards have no grid. |
| 2026-11-18 | Character clips (`fx/clips.js`) are **stacked-alpha MP4s** (colour on top, matte below, made by `tools/clip-alpha.js` with an edge flood fill so pupils stay opaque); each drawn frame is rebuilt into a transparent canvas and composited normally. One muted inline `<video>` per clip, re-seeked to scene time on drift and re-keyed after each seek; loaded as **blobs** (media pack first, then committed `app/assets/clips/<id>.mp4`); a missing clip returns `false` and the caller draws its placeholder | owner: the first `'screen'`-blend version showed black boxes on the wall. Safari has no VP9 alpha, and H.264 plays everywhere. Blob URLs: Safari plays `<video>` only from range-capable sources (SW cache hits aren't). Time sync keeps pause/scrub/Cut/MP4 export right |
| 2026-11-18 | WP-04b clip library: pets are **one clip per pet** (WP-08 places them side by side on the ground line), all from one standing start frame per pet (¾ view, facing right; `flip` mirrors). Kinds: `idle`/`talk` loops (crossfaded seam), `lookup` and action shots **play once and hold the last frame**, `s10-*-wave` once. Mickey has **no clip**: the image provider blocked every 1928-mouse prompt, so s05 keeps the drone film screen (`mickeyStars(..., { film: true })`). Santa's sleigh rides the s10 sparkle trail in code | single-character shots stay on model; a look-up ends in a different pose, so a loop would snap back. Re-prompting a blocked cameo again would only burn credits |
| 2026-11-18 | Story stage (`scenes/stage.js`, WP-08): the pets are drawn on the **wall** zone, between the sky and the lost star (star-story's `drawEscape`/`drawReturn` take a `mid` callback), feet on the backdrop's bottom edge (kept inside the wall). Dogs on the floor left of the gift tower, cats on the tower top (left → right Alaska, Connor, Orion, Gandalf; never over the tree). **One fixed size per pet** (owner, from a family photo: Connor 1, Alaska 0.75, Orion = Gandalf 0.5), changed only for depth; Connor's height is set by s07 (his mouth meets the star's carry path). Each clip is drawn by a measured `FRAME` table (pet centre, share of frame height) from its first frame, so the pet keeps its size and spot whichever clip plays. A pet's track is `{ at, end, id, loop }` events over its idle loop, cross-faded 0.3 s. Story scenes carry `story: true` (no beat grid) | the star must stay in front of Connor's mouth and Pooh's pot, and the backdrop canvas sits above the wall. Clips are cropped to their own motion, so drawing every clip at one height made the pets change size (owner) |
| 2026-11-18 | Story polish (WP-08c, owner notes): **`topFade`** on `drawClip` (`EAR_FADE` = 4 % of the frame, baked into the keyed canvas) on every pet clip, since nearly all of them have ear tips in the top row; pets **arrive and leave in star dust** (`starDustArrive` / `starDustLeave` in `fx/bursts.js`, used by `drawPets`: arrivals 0.45 s apart, exits 0.3 s); the story scenes light the **gift tower softly** (`towerGlow` in `fx/stage.js` via `storyTower` in `scenes/common.js`: steady warm wash 0.13–0.16, faint ribbon, brighter rim on the top box; the s10 beat faces dim to it during the wave); s07's carry is **short and stride-matched**: a track event can carry `time(local)`, and Connor's walk clip time is driven by the distance walked (`WALK` / `carryWalk` in `star-story.js`: 1.0 s cycle, stride 0.70 of his height, 1.5 cycles, sine-eased 0.8 s at both ends, ending 0.5 s before `fly`); his end point follows from his height (`RETURN_PATH.end` removed) | ears were cut in the clips themselves and re-takes cost credits; pets popped in; unlit boxes made the cats float; the 20 s slide skated because move speed and stride didn't match. Driving the clip by distance keeps the paws planted even while easing |
| 2026-11-18 | **Star-swarm portraits** (`fx/portrait-swarm.js`, owner): figures are many small coloured lights placed from a picture by `tools/portrait.js` (error-diffusion stippling + relaxation; 'stipple' mode for cartoons on black, 'led' mode for photos: even coverage, each light carries the photo's colour/brightness, focus ellipses give faces more lights). Pets in s06 (≈1,100 lights each, from their start frames) replace `fx/pet-stars.js`; the s10 family portrait (≈4,900 lights, faces 6×, baby 10×) replaces the on-device photo constellation. Only points are committed (owner chose the public repo for the family portrait); the photo stays out | the owner wanted the figures to look like the cartoon art and the family to "feel like us"; a few dozen line stars could not. Lights drawn with a small white core so colours read |
| 2026-11-18 | Idle music (`idle-music.js`, WP-08b): media-pack `music-box-loop` plays whenever the show isn't running (pre-show, after the finale), 3 s fade-in through a Web Audio gain node, starts on the first tap; no file → silent | iPad Safari ignores `audio.volume` and blocks audio before a gesture; the show never drops into silence (SCRIPT §07) |
| 2026-11-18 | `tools/master-mix.js` (WP-08b): renders `master-mix.m4a` from sources kept off the repo; show times come from the app's scene files (cues snapped as the scenes snap them) and SCRIPT §03, so the mix can't drift from the visuals; per-source loudness levelling, music ducks 7 dB under speech, master −16 LUFS / −1.5 dBTP, report lists overlaps and sudden jumps | one clock source on the iPad; re-takes or re-timed cues just re-render |
| 2026-11-18 | **Show pre-check** (`tools/precheck.js`, WP-12): a headless page rebuilds the Mapper's zone canvases (default layout, CSS homography, masks, occluders) and draws every zone at exact show times; clips are paused at that time and read only once `clipsBusy()` is false. `fx/clips.js` has a test hook, `setClipProbe(fn)` (null in the app), that records every `drawClip` call (id, transform, box, alpha, held last frame). Checks: assembly, script ↔ picture, placement (body inside the zone, off the tree, feet on the floor/tower line), frozen pets, timeline, safety + render cost (runs `flash-check.js`), contact sheets. The SCRIPT §03 parser and the scene/cue table moved to `tools/show-table.js`, shared with `master-mix.js` | catches mechanical problems before the owner's review; one table means the mix, the pre-check and the app can't disagree on cue times. A probe in the real draw path tests what is actually drawn, not a copy |
| 2026-11-19 | **Right wall, curtains, perf valves** (WP-13a, WP-12 P1/P2/F4): each scene that left `rightStrip` to the sky now draws one calm motion there from `fx/strip.js` (s02 sparkle drift on the beat clock, s03 falling star at `escape`, s04 toy rain, s05 stockings swinging on `jingle`, s07 the star's path home, s08 slow aurora), shapes squashed by the zone's pixel aspect (`pixelAspect`). **Theatre curtains** (`fx/curtains.js`): the pre-show draws them closed (wall + strip only; its backdrop now stays empty so the wall shows through), s01 opens them over 4.2 s from 0.3 s, s10 closes them over 5 s from `title` + 8 s; fully open = nothing drawn. Drapes and valance are **baked once per zone size** and blitted 1:1 when closed, scaled without smoothing while moving. **`PERF`** (`js/perf.js`, all off): `portrait` (any star-swarm portrait thinned to 3,500 lights, in `portrait-swarm.js`), `toys` (s04 waves × 2/3), `fireworks` (every third non-willow s10 shell skipped); switched by `?perf=…` (saved in localStorage `xmas.perf`) | the strip was plain sky in 6 of 10 scenes; a clear start/end moment like a theatre. Redrawing the many-stop velvet gradients cost ≈ 8 ms/frame headless, the baked blit ≈ 2 ms. Valves change no timing, so the master mix and the cut list stay valid |
| 2026-11-18 | Master mix: 4×-oversampled brick-wall limiter (−2 dBFS) after the linear loudnorm | linear loudnorm misses inter-sample peaks and the AAC encode adds ≈ 0.5 dB (first real render −0.8 dBTP); now −1.5 dBTP |
| 2026-11-19 | **No still pets** (WP-14a): a track event can carry `then: { id, after, loop }` (`chain()` in `scenes/stage.js`); `look()` now chains every look-up into its seamless `pet-<p>-lookloop` after 5 s, and s05's hide chains into Connor's peek loop. Follow-on clips are generated from the **last frame** of the clip before them, and their `FRAME` row is matched to that frame (4th value: anchor y), so the pose continues on the spot. s07 Pooh: float → hold loop (`found` − 2) → wave (`carry` + 1), each with its own pot anchor. s10: the 10 s `s10-santa-swoop` replaces the sleigh loop on the trail (swells to 1.7× mid-sky; the loop is the fallback while it loads) and `s10-santa-goodnight` passes over the tree at `title`; the pets stay until `wave` + 12.6 so Orion's s10-orion-01 is spoken with them on stage (F1), on their idle loops after the 5 s wave (Orion on his talk loop) | the pre-check found pets frozen on a held last frame for up to 49 s (s08) and Pooh still while he spoke. One mechanism fixes every look-up in the show. The connector has no direct upload, so the last-frame start images are committed under `assets/characters/` and fetched by URL |
| 2026-11-19 | **Public-domain guests** (WP-14b): the four new characters are clips drawn with `drawPetClip` and their own `FRAME` rows. In s08/s10 they use `drawGuest` (`scenes/stage.js`: star-dust arrival as a 5th member, `GUEST_SIZE` relative to Connor) on the gift tower between the cats (`towerAt(0.515)`); in s04 they rise out of a box top and stand on its edge (`GUESTS` in `s04-magic-boxes.js`, sized to the wall), with the code nutcracker sprite as the fallback. Once-clips leave the stage (the Nutcracker sinks back in, the rabbit leaves in star dust, the Gingerbread Man runs out of his frame) before a last frame would freeze. The pre-check treats them like pets (placement incl. the big box's top edges, frozen frames) | toys coming alive fits s04; the tower centre is the only free spot that is never over the tree. No new pet logic: the guests need no tracks |
| 2026-11-19 | **Cottage + cow** (WP-13b): story scenes dress the tower through `storyTower` only (`cottageFace` over `towerGlow`, ribbon off), so the light-show scenes keep the gift look untouched. Each face's windows/door live in one `COTTAGE` table in face 0..1 units (faces are physical squares). The chimney is drawn on the wall (box zones can't draw above themselves) at `CHIMNEY_AT`, clear of the cats (0.27, 0.76) and the guests' spot (0.515). The s06 cow is a `portraitSwarm` from an original SVG in the §05 character style, timed in the quiet section after the last ride so it never competes with a ride or the beat map. |
| 2026-11-20 | **Every character gets its own space** (WP-16, owner: Alaska stood behind Connor's tail): `stageLayout` no longer places Alaska relative to Connor. Each clip has a `REACH` row (widest matte extent left/right of its anchor over all frames, measured at 10 fps, in character heights), and slots are laid out with `row()` from those reaches: floor = Alaska, Connor between the tree's right edge (cone line in the tree zone) and the big box, packed toward the box, gaps ≤ 0.15 Connor heights; tower = Orion, guest spot (`L.guest`: s08 Velveteen, s10 rabbit), Gandalf, chimney (`L.chimney`) via `towerRow()`, whose end characters may hang a head/tail past the tower's ends with their feet ≥ 0.3 of their height inside. s07 lays its own tower (Alaska, Orion, Gandalf) out from its tracks with `towerRow`; it has no room for the chimney, so s07 drops it. `tools/precheck.js` 3c fails on any two characters whose matte boxes (from the clip probe's new `matte` field) overlap > 3 % of the smaller one at cue + 1 s | the old slot tucked Alaska into Connor's tail; idle-only widths ignored the wider talk/wave/carry clips. Default layout spare: floor ≈ 30 px, tower ≈ 33 px. Gandalf's s03 clips (bat, ready) don't count toward his tower reach: in s03 the guest spot between the cats is empty |
| 2026-11-22 | **Setup flow + occluders** (WP-09a, owner's first projector test: the tree shadow covered the dogs' floor): the Room model page gets a card-by-card **Setup** (`setup-view.js`): phase A finds the projector spot (rough room → `rankSpots` over a grid of tripod spots/lens heights inside `limits` → projected wall guides: border, level grid, stage target, predicted shadow → Lock spot → throw ratio from the measured frame width), phase B surveys from that spot with the tape (lens, wall, sideboard, `obstacles`, tree, right wall, boxes) and ends in a report with box suggestions (`suggestBoxes`). The model casts the tree cone, the star and each obstacle from the lens (`shadows()` in `stage-model.js`) and adds them to the layout as **occluder zones** (`shadow`, `starShadow`, `obstacleN`: bounding-box quad + polygon mask, `occluder: true`, nothing drawn outside Calibrate). Scenes see them through a new `env.occluders()` (main.js, precheck); `stageLayout` cuts them out of the floor band (floor line up one Connor height) and packs the dogs into the rightmost free stretch that fits. All analysis (`survey.js`) runs `layoutFromModel → stageLayout`, so the report is what the show will do. Setup progress is kept in `christmas-mapping.setup.v1`; export/import is one JSON (model + progress, measurements only) | in projector pixels the shadow on the wall is exactly the occluder's outline, so the same polygon both explains the wall and steers the layout. The default model leaves the dogs only ≈ 3 cm clear of the shadow at spot B; a 5 cm tree error (the tape is ±10 cm on the tree) puts them in it, which matches the wall test. Raising the lens to 1.70 m (30 cm left) gives ≈ 12 cm and a fitting throw. Star and tree stay separate occluders: one hull of both widened the floor shadow by ≈ 6 cm |
| 2026-11-20 | **Solid cross-fades** (WP-16, owner: pets "dim out softly" at times): a clip change drew the outgoing clip at 1 − e and the incoming at e, which covers only 1 − e(1 − e) (measured 78 % half-way), so the sky showed through each pet for ≈ 0.3 s at every talk/look/act change. `xfadeAlphas(e)` in `scenes/stage.js`: incoming (on top) fades in over the first half, outgoing (under it) fades out over the second half; used by `drawPet` and s07's Pooh | measured ≥ 100 % coverage through the whole fade; no extra canvas or cost |
| 2026-12-06 | **Guided calibration as offsets** (WP-09b): Calibrate gets **Guided ▶** (`guided.js` + main.js): one tap rebuilds the layout from the saved survey (`layoutFromModel`) with the hand corrections laid on top, then 12-ish steps in a fixed order (wall corners → backdrop bottom edge = the dogs' floor line → tree mask points from the tip → star (s03's warm star drawn, crosshair at the surveyed topper) → box2 front/side → box1 front/side (move-whole first: the small box may sit off-centre) → right strip → each occluder) → checks. Each step draws only its zone as a thick `#00e5ff` outline and shows only that step's handles, with big nudge/point buttons. Every hand edit (guided or free-form) is stored as a **per-corner delta over the model layout** in `christmas-mapping.offsets.v1` (quad: stage px; mask: unit coords, only when the point count still matches); Room model → *Use in Mapper* applies them, *Reset zone* drops them. Checks: `stageLayout` floor/tower margins of the calibrated layout and a 4-moment preview strip (s03/s05/s07/s10, the show paused at cue + 1–3 s, occluders dashed red). **Quick re-check**: corner markers + star only, with a shift-everything pad for a knocked tripod. Show: Play hides the panel by default (*Hide these controls…* option) | the survey gets the zones close but not exact; offsets keep the hand work when the owner re-measures, and the guided order goes from the big reference (the wall) to the details. A paused show frame on the real wall is a truer preview than thumbnails, and costs no extra rendering code |
| 2026-12-06 | **Owner touch-ups on the wall** (WP-09b): the Mapper panel and the Setup card (while the guides are projected) are **draggable by their title bar** (`drag.js`, position kept per device); each gift box can be edited as **one object** (`boxN+` in the zone list and in Guided: front + side share their near edge → 6 points + 1 move, stored as the two face zones, so scenes and offsets are unchanged); `zoneHelp(id)` gives a one-line "what it is / where it goes" under the zone picker and in Guided | the iPad mirrors the panel onto the wall, and closing/reopening the guides for each change was slow; editing two faces separately left a seam on the shared edge |
| 2026-12-06 | **Stage fills the screen** (owner photo: black bands above and below on the wall): `fitStage` scales the 1920×1080 stage non-uniformly to the whole window (`christmas-mapping.fill.v1`, default on; off = the old letterbox). Play, Guided and Quick re-check enter fullscreen so calibration and show use the same screen size | the iPad (≈ 1.44:1) is mirrored to the projector as is; letterboxing wasted ≈ 19 % of the wall's height. Zones are hand-calibrated through the same transform, so stretching is free. The model (`layoutFromModel`) still assumes stage = projector frame; with mirroring the iPad picture is pillarboxed inside it, so model zones need Guided fixes (or a mirroring margin in the model later) |
| 2026-12-06 | **Round points of light on every zone** (WP-19, owner: snow and stars looked vertically stretched): one canvas pixel is rarely square on the wall (the zone's quad, plus the iPad's non-uniform fill-screen scale). The renderer (main.js, precheck) calls `setZoneAspect(aspectOf(z, scale, scaleY))` before each zone; `dot()` / `roundSprite()` (util.js) narrow or widen each sprite about its centre; the lost star's spikes too. Positions and shapes are untouched (a constellation keeps its layout). The strip's own `squash` turns the per-dot correction off inside. Pet clips are not corrected (sizes and REACH stay as measured). | the wall zone is ≈ 1.29 on the default layout, ×1.24 more on the iPad; a global was the only way to fix every effect at once |
| 2026-12-06 | **Pre-check on the real wall + darker sky** (WP-19): `precheck.js --layout <export>` merges the Mapper's exported layout over the defaults (same as main.js `mergeDefaults`) and names it in the report; a negative floor/tower spare is flagged. `SKY` (fx/sky.js, `?sky=dusk|dark|night|black`, saved on the device as `xmas.sky`) scales only the blue fill of `duskBase`; default `dark` (0.45). | owner: the hand-calibrated wall differs from the default; the dusk blue lit the room and the tree |
| 2026-12-08 | **Music watchdog + background clip loading** (owner: the show got stuck at s02 → s03 every time and Play had to be pressed again): s03's `enter()` asked for ≈ 12 clip videos at once, and the iPad stopped the master `<audio>`. Now `preloadInOrder()` (fx/clips.js) loads all committed clips **one at a time from the pre-show on**, in show order, and `MasterClock.tick()` (called every show frame) restarts the music if it is paused or its time has not moved for 1.5 s while the show means to play (at most once a second; the count shows in the panel's fps line). **Continue** on the s09 hold starts a 15 s countdown to place the real star (a second tap goes on at once). |
| 2026-12-08 | **One true size for the cast** (owner: Alaska on the roof was smaller than the cats). Three causes: the windows scaled cats *up* to fill the opening; each box face computed "Connor's height" in its own px from a homography extrapolated far outside the face (25–77 px instead of ≈ 160 stage px, then clamped); and a pet higher up the wall comes out smaller on the wall. Now `stageLayout` fixes Connor's height once in **stage px** (`Hs`, from the backdrop via the new `env.stageOf()`, floor kept inside the wall as before), and `sizeAt(x, y)` turns it into the zone's px at each slot (`fit` on every floor/roof/window slot). Sizes: Connor 1, Alaska 0.75, cats 0.5 (PET_SIZE), never stretched to an opening. s04's close-up peek clips and guests are sized from the same H (head/tail measured against each pet's idle clip). `precheck --sizes` prints every character's body height per scene and zone. |
| 2026-12-08 | **Story-scene frame rate: clip keying on the GPU, once per video frame, at the drawn size** (WP-16b, 21–22 fps seen in s03 on the wall). Measured with the clips really playing (`tools/story-cost.js`; flash-check's cost table draws before the videos load): keying was ≈ 55 % of a story frame. It keyed the full video (≈ 600 × 1080) on the CPU every draw (currentTime moves every frame, so 60×/s for 30 fps clips) and read it back with getImageData. Now `fx/clips.js` keys once per video frame (`FPS` 30), once for all zones drawing that clip, at the drawn size (× 1.25, rounded up to 16 px); the matte → alpha step runs on the GPU (an SVG colour-matrix canvas filter draws the matte's red as alpha, the colour is drawn `source-in`, the edge fades are a cached mask drawn `destination-in`), so nothing is read back. The GPU path self-tests once on a tiny frame and falls back to the CPU keyer (now at drawn size too); the panel's fps line says `clips GPU` or `clips CPU`. `?perf=clips` keys at 15 fps ("on twos"). Headless before → after, ms/frame avg (keying ms): s03 38.6 → 25.1 (21.9 → 9.9), s05 42.9 → 32.0 (24.0 → 14.3), s07 33.7 → 26.0 (17.2 → 10.5), s08 46.4 → 34.5 (23.8 → 13.9), s10 wave 55.7 → 42.1 (27.1 → 16.2); with `?perf=clips` 20–33 ms. Stills before/after: mean pixel difference 0.05/255 | headless can't show the main iPad win (no readback; its software video decode is ≈ 3.5 ms per key on its own). `stageLayout` costs 0.04 ms a call, so it is not cached (a cache would need invalidating on every calibration edit). Re-seeks: the 0.15 s drift threshold while playing was already > 1 frame; unchanged |
| 2026-12-08 | **Objects that travel the room live in stage px** (WP-23, s01/s02 spills: sparks, hops, baubles, ribbons, doves, snowflake rings, settling snow; `fx/spills.js`). Each zone draws the same objects through its own stage → canvas map (`roomOf(env)`, `homography.stageToUnitMap`, solved once per quad). An object drawn on the wall but not on the tree reads as behind the tree, because the tree zone occludes; baubles in front of the cone are drawn on both. | A dove crossing the room corner or a bauble orbiting the tree stays one continuous thing on any calibration; no per-zone choreography to keep in sync |

| 2026-12-08 | **A shell's look and its sound are separate** (WP-25, s10). Each `FIREWORKS` entry keeps `snd` (the WP-17b type the mix keys its crackle/willow tail on) while `type` is free to become a palm, kamuro, horsetail, dahlia, pistil, star or snowflake. `SHELLS` (the mix's timetable) is built from `snd`, so it stayed byte-identical (81 shells) and the owner's mixed `master-mix.m4a` is still in sync. Burst light (`burstLight(local)`, memoised per frame) is one shared sum that the boxes, tree, side wall and smoke read. | New shapes without a re-render or credits; looks chosen to fit their existing sound (crackle → palm/kamuro/glitter, willow → horsetail/kamuro) |
| 2026-12-08 | **Bows, not lids; story touches in stage px** (WP-24a). s04's lid code is gone: each box face's bow (`fx/bows.js`) unties on the POPS, flies up and dissolves into stars, and the face's ribbon cross slackens (`boxFaces({ ribbonLevel })`) until a new bow ties itself. The s03 zig-zag star, the s05 spotlight and projector beam (`fx/room-story.js`) are drawn by every zone they cross, like WP-23's spills; never on the backdrop zone, which overlaps the wall (light would draw twice). Dog spots for the spotlight come from the wall's layout (cached by the wall zone). Clips aren't frame-held to fake a pose (a playing video would seek back and forth): the s04 finale bow is timed to the clips' own motion. | A box-shaped replacement for the lids (REVIEW B2 ★a); one object across the room corner and the box faces. |
| 2026-12-09 | **The Great Bear drawn in code; side-wall dots without squash** (WP-24b). s06's filler is Ursa Major (`fx/great-bear.js`): a constellation shape for the swarm (via `cloudGroup`, offset left/up so the tipped figure clears the cottage roof) plus its engraved figure drawn once into a canvas in the atlas-card style (the *Urania's Mirror* plate couldn't be fetched; a cut-out `ursaMajor.png` can replace `bearArt()` later). The tip is the view's `rotZ`, so stars, card and label turn together; the stardust stream is time-based grains from the Dipper's lip (projected anchor) to `stageLayout().towerAt()` on the wall. `COW`/`COW_MOON` deleted. `fitBox` is exported from `fx/lines.js` so other figures can hit a `constellation()`'s real star positions. Strip dots use plain `dot()` (it corrects the zone's pixel aspect itself); `squash` is only for shapes. `stagePets` takes `room` (window-light factor) and `closedDoor`; the megaTree `rise` pattern keeps the top 30 % of the tree dark (s09 topper and faces). |
| 2026-12-20 | **Clips are drawn only after a presented frame; the render loop can't die** (owner: the picture froze at s02 → s03, music kept going). Safari's `drawImage(video)` waits on the main thread (≈ 1 s per call) for a video with no decoded frame, and s03 is the first scene to draw clips. `fx/clips.js` counts frames via `requestVideoFrameCallback` and skips a clip (placeholder) until it has one; each clip is primed with a short muted play after loading. If rVFC never fires in a browser, the guard stays off (old behaviour). `main.js` wraps each frame so `requestAnimationFrame` is always called, and the perf label reports the longest stall while the show plays. |
| 2026-12-20 | **The real-star hold runs itself** (owner: no extra action to continue). By default, as soon as the show enters s09's hold window, `main.js` starts the 15 s countdown (`CONTINUE_GRACE`) and releases the hold when it ends; the music keeps looping meanwhile. Progress is handed to the scene as `s09.charge` (0..1), and the tree's `wipe` layer fills base → tip in step, staying full through the out. *Go now* still skips the wait; the show option `manualHold` (*Real star: wait for my Continue*, default off) brings back the open-ended wait, where the first Continue starts the countdown. |

## Changelog
- **2026-12-20** — s09 hold: auto 15 s countdown + tree charge by default (§07).
- **2026-12-20** — s02 → s03 freeze fix: clips wait for a presented frame; robust render loop (§07).
- **2026-12-09** — WP-24b: the Great Bear in code, strip dots without squash, `stagePets` room/closedDoor, tree `rise` (§07).
- **2026-12-08** — WP-24a: bows replace the s04 lids; s03/s05 room touches in stage px (§07).
- **2026-12-08** — WP-25: shell look vs sound split in s10 (§07).
- **2026-12-08** — WP-23: travelling objects in stage px (`fx/spills.js`, `stageToUnitMap`) (§07).
- **2026-12-08** — WP-16b: story-scene frame rate (GPU clip keying, once per video frame, drawn size; `?perf=clips`) (§07).
- **2026-12-08** — One true size for the cast (`Hs`, `sizeAt`, `env.stageOf`, `precheck --sizes`) (§07).
- **2026-12-08** — Owner fixes: music watchdog, background clip loading, 15 s Continue countdown (§07).
- **2026-12-06** — WP-19: per-zone pixel aspect for points of light, `precheck --layout`, `?sky=` (§07).
- **2026-12-06** — WP-09b follow-up: draggable panel and floating Setup card, gift box as one object, zone help (§07).
- **2026-12-06** — WP-09b: guided calibration, hand corrections as offsets over the model, quick re-check, auto-hide on Play (§07); default small box 35 cm (built boxes, BOX_SPECS v2).
- **2026-11-22** — WP-09a: Setup flow, spot ranking, occluder zones (tree/star shadow, obstacles), `env.occluders()` (§07).
- **2026-11-20** — WP-16: solid clip cross-fades (`xfadeAlphas`) (§07).
- **2026-11-20** — WP-16: pet slots laid out from measured clip reach (`REACH`, `row`, `towerRow`); precheck overlap check (§07).
- **2026-11-19** — WP-13b: story-scene cottage and the s06 cow swarm (§07).
- **2026-11-19** — WP-14b: public-domain guests (`drawGuest`, s04 `GUESTS`) (§07).
- **2026-11-19** — WP-14a: `then` / `chain()` follow-on clips, look-loops, Pooh hold/wave, Santa swoop/goodnight, s10 pets stay for Orion (§07).
- **2026-11-19** — WP-13a: right-wall strip motions, theatre curtains, `PERF` valves (§07).
- **2026-11-18** — WP-12: show pre-check, clip probe hook, shared show table (§07).
- **2026-11-18** — WP-08b: master-mix peak limiter (§07).
- **2026-11-18** — WP-08c: ear fade, star-dust entrances, story tower glow, distance-driven walk (§07).
- **2026-11-18** — Star-swarm portraits, idle music, master-mix tool (§07).
- **2026-11-18** — WP-08: story stage helper, fixed pet sizes, per-clip framing table (§07).
- **2026-11-18** — WP-04b: clip library conventions, no Mickey clip, sleigh in s10 (§07).
- **2026-11-18** — WP-04 fix: stacked-alpha clips replace the screen blend (§07).
- **2026-11-18** — WP-04: character clip layer (`fx/clips.js`) decision (§07).
- **2026-11-18** — WP-11c: atlas art from *Urania's Mirror* (§07).
- **2026-11-17** — WP-11b: pet star figures (`fx/pet-stars.js`) as 3D drone swarms with crisp drone sprites (§07).
- **2026-11-17** — WP-11 quality pass: `edgeRunners`, `cloudSnowflake`, `sparkFountain` (s01, s10).
- **2026-11-17** — WP-11: toys sprites + toss model, star Mickey, placeholder `drawBackdrop` (§07).
- **2026-11-17** — WP-06: master-mix carries voices + sfx on the iPad (storage) (§07).
- **2026-11-17** — WP-06: new s04/s09 music re-timed (§07).
- **2026-11-17** — WP-06: speech files per script line, personal lines off-repo (§07); SCRIPT.md exists.
- **2026-11-17** — WP-05: beat maps in `scenes/beatmaps.js`, `tools/beats.js`, `beats.html` tap tool (§07).
- **2026-11-17** — WP-03 owner notes 3: stacked box tower with side faces, mega-tree, constellation figures (§07).
- **2026-11-17** — WP-03 owner notes: smooth beat feel; 3D point-cloud swarm and fireworks (§03, §07).
- **2026-11-17** — WP-03 (owner note): §4.4 beat grid for all light-show scenes; §07 decision.
- **2026-11-17** — WP-03: §03 fx/, palette, fonts, flash-check; §4.4 scene interface as built (cues, env, holds, placeholders); §07 decisions.
- **2026-11-17** — §07: `cut` cues, `dusk` base instead of black, s09 moves to WP-03 (WP-10 treatment).
- **2026-11-16** — §4.7 room model (stage-model.js, model.html); default zones are generated from it.
- **2026-11-16** — WP-02: media pack (IndexedDB) and offline service worker built; §4.5 updated.
- **2026-11-16** — WP-01: clock/timeline/holds built; Show mode documented.
- **2026-11-16** — v1: documented Mapper v0 as built; designed timeline, media pack and export.
