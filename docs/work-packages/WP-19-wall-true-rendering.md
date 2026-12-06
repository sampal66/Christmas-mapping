# WP-19 · Wall-true rendering: real-layout pre-check, pixel aspect, s04 rectangle, darker sky

**PRD:** C1, success metrics · **Depends on:** WP-09b (merged); the owner's exported layout file · **Estimated session size:** medium · **Credits:** 0

## Goal
What the pre-check checks and what the wall shows are the same thing. The pre-check can run on the owner's real
calibrated layout. Round things (snowflakes, stars) stay round on every calibrated zone. The s04 stray rectangle is
gone. The sky is dark enough that the tree and the boxes stand out.

## Context (owner photos, 2026-12-06)
- **Layout:** the owner calibrated by hand. Boxes are 40 cm (bottom) + 35 cm (top). The projector stands right of the
  tree, and the tree shadow falls between the tree and the dogs (the dogs stand clear of it). The real tower top is
  **narrower** than the default layout, so the pre-check's overlap checks (3c) pass on a layout that isn't the wall.
  The owner will provide the exported layout JSON (Mapper → Layout file → Export) at the start of the session.
  Ask for it if it isn't there. **Don't commit it unless the owner says so;** keep it in the scratchpad.
- **Stretch:** snowflakes and stars look vertically stretched. Each zone canvas is mapped to its quad by a
  homography, so a zone whose quad is taller (relative to its canvas) than wide shows stretched round shapes.
  `pixelAspect(env, w, h)` in `fx/strip.js` already corrects this for the right strip only.
- **s04:** a purple/blue rectangle shows above the top box, clipped at its edge. Box 1 (top) uses `plum`/`rose`
  (`COLORS` in `s04-magic-boxes.js`). Likely a box-1 lid/glow/burst drawn outside the box face, or a zone quad drawn
  above the face. Reproduce it on the owner's layout first.
- **Sky:** the `dusk` base (`#0E1430`, `duskBase` in `fx/sky.js`) lights up the room and the tree itself
  (the projector light falls on the tree). DESIGN_SYSTEM §03 says "value to be checked on the wall in WP-09": this is that check.

## Read only
- `CLAUDE.md` → `docs/AGENTS.md` §03, §03a, §06, §08
- `docs/DESIGN_SYSTEM.md` §02, §03 (`dusk`), §06 (safety limits)
- Code: `tools/precheck.js` (layout set-up ≈ l. 45–80, 3c overlaps ≈ l. 430), `app/js/layout.js` (`defaultLayout`,
  saved layout format, `mergeDefaults`), `app/js/fx/strip.js` (`pixelAspect`, `squash`), `app/js/fx/sky.js`,
  `app/js/scenes/common.js` (the `env` passed to scenes), `app/js/scenes/s04-magic-boxes.js`; grep the scenes for
  `duskBase(`, `snowfall(`, `twinkleStars(` call sites.

## Build
1. **`precheck.js --layout <file>`:** load an exported layout (the same JSON the Mapper exports, run through the
   app's own import/merge code) instead of `defaultLayout()`. The report header names the layout used. Contact
   sheets show the stage as the wall sees it. Without the flag, behaviour is unchanged.
2. Run the pre-check on the owner's layout. Report the 3c overlaps (expected: s07 Alaska ↔ cats, guest ↔ grey cat)
   and the tower spare. **Don't re-lay out the pets here:** WP-20 moves them onto the boxes. Write the numbers in
   the handoff so WP-20 can use them.
3. **Per-zone pixel aspect:** move `pixelAspect` to a shared place (e.g. `fx/util.js` or `env.aspect`, computed once
   per zone per layout change) and apply it in the shared round-shape drawers: sky stars, snow, sparkles, glow
   sprites drawn as dots, the lost star. Correct the shape about its own centre (as `squash` does), not the layout.
   The strip keeps working.
4. **s04 rectangle:** find it on the owner's layout (contact sheet + a paused frame), then fix it at the source
   (clip to the box face, or stop the fill bleeding past the zone).
5. **Darker sky:** make the base darker, with a scene-wide `SKY_LEVEL` (or a new `dusk` value) so that the stars
   still read but the room and the tree are not lit. Try 2–3 levels and give the owner a `?sky=` URL option
   (saved on the device like `?perf=`) to pick one on the wall. Default to the darkest that still reads in
   headless sheets. Don't change scene colour palettes.
6. `sw.js` VERSION + 1.

## Out of scope
Moving the pets (WP-20), tree light show content (WP-17), Mickey (WP-21), and character arrivals (WP-22).

## Acceptance
- [ ] `node tools/precheck.js --layout <owner file>` runs and names the layout. Default runs are unchanged.
- [ ] A stretched test zone shows round stars/snow (before/after screenshot); the strip still looks right.
- [ ] s04: no rectangle above the top box on the owner's layout (paused frame).
- [ ] Sky darker; `?sky=` option documented in app/README; DESIGN_SYSTEM §03 `dusk` row + changelog updated.
- [ ] Smoke + pre-check (default and owner layout) pass, or the expected s07 overlaps are listed for WP-20.
- [ ] PRD/ARCHITECTURE §07 decision (aspect handling), CONTROL board + handoff updated.
