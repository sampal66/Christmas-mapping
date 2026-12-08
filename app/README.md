# Christmas Mapper (v0)

A browser-based projection-mapping tool for the iPad. It has no build step: plain HTML, CSS and ES modules.

- **Calibrate**: pick a zone, then drag its 4 corners onto the real object (wall, backdrop, sideboard front,
  gift boxes, tree, star, right-wall strip). The tree also has an editable outline ("Edit outline").
  Tap a handle, then use the arrows for 1/2/10 px nudges. Changes save automatically on the device.
  - **Guided ▶** (WP-09b, after Room model → Setup): one tap builds the zones from the saved survey, then walks zone by
    zone: wall corners → sideboard top line (the dogs' floor) → tree outline from the tip → star on the gold topper →
    big box front/side → small box front/side → right-wall strip → tree/star shadows and obstacles → **Checks**. Each
    step projects only that zone (cyan outline). Use **◀ Point / Point ▶** to pick a handle (or tap it), the big arrows to
    nudge (1/4/16 px), **Looks right ✓** for the next step, **⇄ Panel side** if the panel covers the zone.
    Corrections are kept as small offsets over the model: re-measuring in the Room model and pressing *Use in Mapper*
    keeps them; **Reset zone** drops them. **Checks** shows the floor/tower margins and freezes four scene moments on
    the wall (s03 dogs, s05, s07 tower, s10 wave; red dashes = shadow zones).
  - **Move the panel**: drag it by its title bar (⠿) anywhere on the screen; it remembers the spot. Under the zone
    picker a short note says what each zone is for and where its corners go.
  - **Gift boxes as one object**: pick *Gift box N · front + side*: six points (the shared front edge moves both faces)
    and one move handle. The single faces are still in the list.
  - **Quick re-check** (show night, 1 minute): only the corner markers and the star. If everything moved together
    (tripod knocked), shift it all back with the arrows; if one zone is off, redo that step in Guided.
- **Test**: grid / full white / per-zone colours, for checking coverage and light spill.
- **Demo**: placeholder effects (snow, stars, tree colour waves, gift boxes, edge chase, star glow) to prove the pipeline.
- **Rehearsal / show-night checklist:** [docs/REHEARSAL.md](../docs/REHEARSAL.md) (projector focus on the gold topper, keystone off, iPad, quick re-check, sound level).
- **Show night (WP-18):** open the app in a **Safari tab** (the home-screen icon can't go fullscreen) and tap the big
  **▶ Start show** at the top of the panel: one tap plays the show (from any mode) and goes fullscreen. Don't scroll
  the page: a swipe exits fullscreen. Everything else is folded away (*Show controls*, Media pack, Room photo,
  Layout file, Screen); the folds remember how you left them.
- **Show**: Start show/Pause, Continue + Cut (always visible), and under *Show controls*: Restart, seek bar, jump to scene, **Continue** (releases a hold point), **Bluetooth audio
  delay** slider with a **sync test** (beep + flash once a second: move the slider until they match), and
  music from `master-mix` in the media pack (silent clock when it's missing). **Play hides the controls** (the iPad
  mirrors to the projector, so the panel would be on the wall); tap the top-left corner to bring them back, or untick
  *Hide these controls when the show plays*. Play also goes **fullscreen** (hides the iPad clock, battery and address bar; option *Go fullscreen when the show plays*). Fullscreen ends when you leave Safari: press Play or **Fullscreen** again. It shows a pre-show starfield until Play. Keys: `4` Show, space
  play/pause, `c` continue.
- **Media pack**: add private files (family photos, narration, the final mix) from the Files app. The picker has no type filter: iPad Safari turned `accept="image/*,audio/*"` into a photo picker and greyed out `.m4a` files in Files. Each is stored
  under its name without the extension (`photo-1.jpg` → `photo-1`). Expected names: `master-mix` (the show soundtrack) and
  `music-box-loop` (pre-show music). The list shows sizes, a delete button and storage used.
  **Personal files never leave the device**: they live in the browser's IndexedDB on the iPad, are never uploaded,
  and must never be committed (the repo is public; `.gitignore` blocks `media/`, `*.private.*`, `assets/private/`).
- **Offline**: a service worker (`sw.js`) caches the app after the first visit, so it opens with no Wi-Fi. Use
  Share → **Add to Home Screen** for a fullscreen app. After changing any app file, bump `VERSION` in `sw.js`.
- **Room model** (`model.html`, linked under Layout file): a metric model of the stage and projector.
  It shows the projector, top and side views, whether the projector covers everything (throw ratio), and editable
  measurements. "Use in Mapper" loads zones generated from the model. The default zones also come from it.
  **Setup** (top right, WP-09a) walks through it card by card with the projector on: rough room → ranked tripod spots →
  **Project guides** (border, level grid, green stage target, red predicted shadow; tap to close) → **Lock spot** → throw
  check → the tape survey from that spot → report + box suggestions. While the guides are projected, the Setup card
  floats over them: drag it by its title, fold it with **–**, and **✕ Close guides** to return. Progress survives a reload; **Export setup** saves
  the measurements as JSON (no photos, no names).
- **Room photo preview**: put a photo of the wall behind the zones. The photo stays on the device and is never uploaded.
- **Layout file**: export/import the calibration as JSON.
- Scenes live in `js/scenes/` (running order and hold points in `js/scenes/index.js`); effects in `js/fx/`, colours in
  `js/palette.js`. Show also has **Cut ⏭** (jump to the current scene's `cut` cue, for the on-the-night cut list), a
  **Finale: projected star** checkbox (live-moment fallback) and an fps/draw-time readout.
- **Performance valves** (only if the fps readout drops on the wall): open the app once as
  `index.html?perf=portrait,toys,fireworks,tree,clips` (any of them, or `all`). The choice is saved on the iPad, so the
  home-screen icon keeps it; `?perf=none` turns them off again. `portrait`: s10 family portrait 4,877 → 3,500 lights;
  `toys`: a third fewer s04 objects per toss wave; `fireworks`: a third fewer s10 shells; `tree`: about half the mega-tree lights in every scene; `clips`: the characters animate at 15 fps instead of 30 (details in `js/perf.js`). The fps readout also says `clips GPU` (fast keying) or `clips CPU` (fallback).
- **Sky brightness** (WP-19): the night-sky blue is darker by default so the room and the tree stay dark. To try
  another level on the wall, open `index.html?sky=night` (darker), `?sky=black` (stars only) or `?sky=dusk` (the old
  blue); `?sky=dark` is the default. The choice is saved on the iPad.
- **Gift-box tower:** the small box stands on the big one. Each box has two zones to calibrate, its front and its
  left side (`Gift box 1 · front`, `Gift box 1 · side`, …), so effects wrap round the corner.
- **Family portrait:** built in. The finale forms a star-swarm portrait of the family from light points in
  `js/scenes/family-portrait.js` (made once from a family photo with `tools/portrait.js`; the photo is not in the repo).
  No media-pack photo is needed.
- **Fill the whole screen** (bottom of the panel, on by default): the iPad screen is squarer than 16:9, so a letterboxed
  stage left black bands above and below on the wall. Fill stretches the stage to the whole screen. Calibrate in
  **fullscreen** (Guided and Quick re-check switch to it), because the show plays fullscreen and a different screen size
  shifts the zones. Changing the option means recalibrating.
- Hide the controls with **Hide ✕**. Tap the top-left corner to bring them back. Keys: `1/2/3` switch modes,
  `h` toggles the controls, the arrows nudge.

Run locally: `cd app && python3 -m http.server 8000`, then open http://localhost:8000.
