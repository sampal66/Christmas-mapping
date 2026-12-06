# WP-17 · Tree + gift-box light show with action and emotion; the tree never goes dark

**PRD:** C1 · **Depends on:** WP-19 merged (darker sky, owner layout in pre-check) · **Estimated session size:** large → split into WP-17 (tree) and WP-17a (boxes) if it grows · **Credits:** 0

## Goal
The real tree is the hero of the show. In the light-show scenes it runs **bright, varied, emotional** patterns with
real build-ups and payoffs, and the gift boxes join in. In the story scenes the tree **stays softly alive** instead
of going dark.

## Context (owner)
- First projector test (2026-11-22): "brighter tree light show, no dead spots".
- 2026-12-06: "More action and emotion in the tree light show, the gift boxes and the finale pyrotechnics." Story
  scenes leave the tree dark. (The finale pyrotechnics + firework sounds are **WP-17b**.)
- The tree is a turning 3D "mega-tree" of light points (`fx/megatree.js`, patterns: rings, bars, helix, meteors,
  shockwave, galaxy, plasma) used in s01, s02, s04, s06, s09, s10. Light-show scenes move to their beat maps
  (DESIGN_SYSTEM §06: rollercoaster pacing, ramps, ≤ 2.5 accents/s, flash ≤ 3/s, no > 50 % full-frame jumps in < 0.5 s).
- The tree zone is masked by the tree outline from calibration. Dead spots = parts of the mask with no light,
  usually the bottom corners or the tip.

## Read only
- `CLAUDE.md` → `docs/AGENTS.md` §03, §03a, §06, §08
- `docs/DESIGN_SYSTEM.md` §06 · `docs/TREATMENT.md` §04 rows s01, s02, s04, s06, s09, s10 (+ s03/s05/s07/s08 for the story tree)
- Code: `app/js/fx/megatree.js`, `app/js/fx/tree.js`, `app/js/scenes/s01-…`, `s02-…`, `s04-…`, `s09-…`,
  `app/js/fx/stage.js` (`boxFaces`, `towerGlow`), `app/js/scenes/beatmaps.js`, `tools/flash-check.js`.

## Build
1. **Audit first:** contact sheets of the tree zone for s01/s02/s04/s06/s09/s10 on the owner's layout. List dead
   spots and repeated stretches (same pattern > 8 s). Measure the average tree brightness per scene. Put this in the PR.
2. **Coverage:** every pattern fills the whole mask, tip to the bottom corners (map patterns to the mask's real
   extent, not a fixed cone). Raise the base brightness of the tree layers in light-show scenes.
3. **Action and emotion:** each light-show scene gets a clear arc on its beat map: an intro → build (3–4 s ramps) →
   a big moment on the downbeat → breath. New moves: spiral climbs to the tip, colour "wipes" bottom→top, a
   heartbeat glow in the tender bars, the tip catching fire with gold on the big moments, chases that run from the
   tree into the boxes and out to the wall. Keep the safety limits (run `tools/flash-check.js`).
4. **Gift boxes join the show:** box faces answer the tree (colour pops on accents, ribbons that light up and run,
   the lids bouncing on the downbeat in s04/s10), so the props work as one set. Don't touch the story-scene cottage
   windows/door (WP-20).
5. **Story scenes:** a quiet "breathing" tree (warm low-level twinkle, ≈ 15–25 % brightness, slow) in
   s03/s05/s07/s08, which brightens a little when the star is near and dims to keep the pets readable. A shared
   helper, so every story scene calls one line.
6. Keep render cost flat: check the worst frame per scene in the pre-check (no scene worse than now by > 5 ms).
7. `sw.js` VERSION + 1.

## Out of scope
s10 fireworks visuals and all sound (WP-17b), pets/boxes as stages (WP-20), and the sky level (WP-19).

## Acceptance
- [ ] Audit table in the PR; no dead spots in the tree mask in any light-show scene (sheets on the owner's layout).
- [ ] Each light-show scene has a visible build → peak → breath on its beat map (short scene previews to the owner).
- [ ] The tree is never fully dark in a story scene (sheets).
- [ ] Flash check + smoke + pre-check pass; render cost within +5 ms.
- [ ] DESIGN_SYSTEM §06 (tree) + changelog, PRD C1, CONTROL board + handoff updated.
