# WP-21 · s05 Mickey: a 1928 cartoon on an old film screen (not a sheet of stars)

**PRD:** C2, C3 · **Depends on:** — (independent; can run alongside WP-18/19) · **Estimated session size:** medium · **Credits:** 0

## Goal
In s05, Mickey whistles the clue and points up. He should look like **the 1928 *Steamboat Willie* Mickey in a
flickering old cartoon**, not a sheet of light points, which reads badly on the wall.

## Context
- Owner (2026-12-06): "The s05 Mickey as a sheet of stars looks bad: find another way (1928 Steamboat Willie design only)."
- Allowed design (AGENTS §06): the 1928 *Steamboat Willie* Mickey only: round ears, pie-cut eyes, long snout,
  **no gloves** (bare hands), shorts with two buttons, rubber-hose limbs, thin tail, black-and-white. Never a later
  studio design, no colour model, no name on screen.
- AI image/video generation of Mickey is **blocked** by the providers (3 prompts tried in WP-04b/WP-08): don't try
  again. The art must be drawn by the session (code/SVG), like the cow (`assets/characters/cow/cow-moon.svg` → `tools/portrait.js`).
- Today: `fx/mickey-stars.js` (3D drone swarm, keyframed poses `WHISTLE` → point, finger stream into the sky),
  placed by `s05-where-is-the-star.js` at `mickey-in` (30 s) → `mickey-out` (45 s), `MICKEY_TIMING.point`; the pets
  look up after his point (`up()`); the old-film frame flickers on first.

## Read only
- `CLAUDE.md` → `docs/AGENTS.md` §03a, §06 (copyright), §08
- `docs/DESIGN_SYSTEM.md` §05 (characters), §06 · `docs/TREATMENT.md` §04 row s05 · `assets/CREDITS.md` (Mickey entry)
- Code: `app/js/fx/mickey-stars.js` (poses, timing exports), `app/js/scenes/s05-where-is-the-star.js`, `app/js/fx/index.js`.

## Build
1. **Approach (recommended):** a **vector rubber-hose rig** in code: head/ears/snout/eyes/body/shorts as filled
   shapes with a light rim (DESIGN_SYSTEM §05 cel look: lifted darks, cream rim so black parts survive projection),
   limbs as thick bezier "hoses", bare hands. Rendered as **projected black-and-white film**: a soft white screen
   with a vignette, a sepia/ice-tinted grey scale, gentle frame flicker (≤ 2 Hz, low amplitude: flash limits),
   occasional dust specks, a film-gate wobble, and a 12 fps pose step for the period feel (motion still time-based).
   Keep the existing poses/timing (`MICKEY_TIMING`) so the pets' look-ups stay in sync: whistle bob → turn → raise
   the arm → point up.
2. **The hand-off to s06:** after the point, a single bright star leaves his fingertip and rises out of the film
   frame into the real night sky. Then the film screen powers down (iris close to a dot, through grey → off).
3. Show the owner **one paused frame + a 5 s preview** of the drawing before wiring the full timing. If they don't
   like it, the fallback is a **glowing light-line drawing** (one neon line draws his outline on, then animates):
   same rig, rendered as lines.
4. Remove `mickey-stars.js` once nothing imports it (or keep it only if s06 reuses parts). Record the drawing as
   original work after the 1928 design in CREDITS.
5. `sw.js` VERSION + 1.

## Out of scope
Any other scene, new clips/images (blocked), and the s05 pets' tracks (beyond keeping their timing).

## Acceptance
- [ ] Owner saw a frame + preview and picked the film or line version.
- [ ] Only 1928 features (checklist above) in the drawing; no gloves, no colour, no name.
- [ ] Pets look up after his point (pre-check "script ↔ picture" unchanged); flash check passes (flicker within limits).
- [ ] Smoke + pre-check pass; s05 render cost ≤ today's.
- [ ] CREDITS, DESIGN_SYSTEM §05 changelog, TREATMENT s05 row, PRD C3, CONTROL board + handoff updated.
