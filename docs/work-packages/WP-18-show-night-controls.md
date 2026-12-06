# WP-18 · Show-night controls: one "Start show" button + star hint

**PRD:** M5, M6, M3 · **Depends on:** WP-09b (merged) · **Estimated session size:** small · **Credits:** 0

## Goal
On show night the owner taps **one big "Start show" button at the top of the panel**. It plays the show and goes
fullscreen in the same tap, with no scrolling. Also, Guided calibration stops the star landing on the wrong star.

## Context (owner, 2026-12-06, on the wall)
- The show runs from a **Safari tab**. The home-screen icon can't go fullscreen, so don't rely on standalone mode.
- The panel is so tall that the owner has to scroll to reach ▶ Play. On iPad, scrolling/swiping the page exits
  fullscreen, so play + fullscreen never happen together.
- ▶ Play already calls `enterFullscreen()` when *Go fullscreen when the show plays* is on (`main.js` ≈ l. 398).
  The problem is reachability and scrolling, not the API call.
- Photo: the projected star landed **right of the gold topper, on a second, black cut-out star** (a decoration behind
  the topper). The owner will recalibrate. Guided should make the right target obvious.

## Read only
- `CLAUDE.md` → `docs/AGENTS.md` §03a, §06, §08
- `docs/DESIGN_SYSTEM.md` §10 (Mapper app UI)
- Code: `app/index.html` (the `<aside>` panel), `app/style.css` (panel rules), `app/js/main.js` (`togglePlay`,
  `enterFullscreen`, `autoHide`/`autoFull`, ≈ l. 390–480 and 640–650), `app/js/guided.js` (the `star` step tips,
  l. ≈ 80 and 111), `tools/smoke-test.js` (which button ids it drives).

## Build
1. **Start show** (`#startBtn`): the first element in the panel, full width, large (≥ 64 px tall). One tap, inside
   the click handler (a user gesture, which Safari needs): request fullscreen, then start the show from the current
   scene (or from s00 if the show is at the end). The panel auto-hides as now. While playing, the button reads
   **❚❚ Pause**, and the top-left corner tap still brings the panel back.
2. **Collapse the rest.** Group the other show controls (restart, continue/cut, seek, scene select, options, audio
   delay, sync test) under a collapsed `<details>` "Show controls". Media pack, room photo and layout file stay
   collapsed. Calibrate/Test stay reachable. With everything closed, the panel fits on an iPad screen in landscape
   with no scrolling (check at 1180×820 CSS px and 1920×1080).
3. Remember which sections were open (localStorage, try/catch), default all closed.
4. Make sure no overflow scrolling happens at all while fullscreen (`overscroll-behavior: none` on the panel/body;
   the panel scrolls inside itself if a section is open).
5. **Star hint in Guided:** in the `star` step tip and `zoneHelp`, say: "Aim at the **gold** topper. Ignore any dark
   cut-out star behind it and the topper's shadow." Draw a small crosshair at the zone centre in the preview, so the
   owner can line the centre up with the topper's middle.
6. `sw.js` VERSION + 1. Update the smoke test for the new button and the collapsed sections.

## Out of scope
Scene drawing, calibration maths, the room model, and PWA/standalone fullscreen (Safari tab only).

## Acceptance
- [ ] Panel open, all sections collapsed: Start show is visible at the top with no scrolling (screenshot at iPad size).
- [ ] One tap → fullscreen + playing (smoke checks `requestFullscreen` was called inside the click and the clock runs).
- [ ] Guided star step shows the new tip and a centre crosshair (screenshot).
- [ ] Smoke test passes. app/README show-night steps updated ("Safari tab → Start show").
- [ ] DESIGN_SYSTEM §10 + changelog, PRD M5 status, CONTROL board + handoff updated.
