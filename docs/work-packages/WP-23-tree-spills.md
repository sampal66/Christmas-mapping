# WP-23 · The tree spills into the room (s01 + s02)

**PRD:** C1 · **Depends on:** WP-16b merged · **Estimated session size:** medium–large (split at a clean point → WP-23b)
**Chain:** 2 of 5. Next: WP-25. Owner approved all ★ proposals in REVIEW-2026-12-08 (2026-12-08). 0 credits.

## Goal
In s02 the tree stops being the only thing moving: it throws its magic into the room on the song's arc. s01's side wall
finally works.

## Read only
- `CLAUDE.md` → `docs/AGENTS.md` §03a, §06 (safety: ≤ 3 flashes/s), §08
- `docs/work-packages/REVIEW-2026-12-08.md` B1, B6 rows s01/s02, Part C rows s01/s02
- `docs/DESIGN_SYSTEM.md` §06 (motion limits) and palette
- Code: `app/js/scenes/s01-wall-wakes.js`, `s02-tree-alive.js`, `app/js/fx/megatree.js`, `fx/strip.js`, `fx/points3d.js`

## Build
1. s02 build (0–18 s): sparks drip off the branch tips onto the wall; lights jump to the box edges.
2. s02 drop (17.9 s): ≈ 12 glowing baubles burst out and orbit the tree in 3D (in front of and behind the cone, depth-sorted),
   twinkle on the beat, hang; light ribbons shoot from the tree and wrap both boxes.
3. s02 spiral (35.9 s): a flock of 8–10 light doves (drawn in code) lifts off the tip, loops across the wall, curls onto
   the side wall and lands on the box tops.
4. s02 star-glow (55.7 s): the baubles fly back, one per beat; a ring of snowflakes falls from the star over the room.
   The star "inhales" before the drop; a soft room colour wash on the drop (≤ 3 changes/s).
5. Side wall: s01 frosted window (snow outside, moon, frost draws itself on "trace"); s02 fairy-light curtain chasing
   the beat in the tree's colours (the doves fly through it).
6. s01: the boxes breathe awake one after the other; the first snow settles on the box tops and the floor line.

## Out of scope
Other scenes; audio changes; credits.

## Acceptance
- [ ] Contact sheets + a short MP4/GIF clip of s02 drop and spiral (headless frames → ffmpeg, scratch only) sent to the owner.
- [ ] Flash check passes; render cost within the WP-16b budget (+ ≤ 5 ms avg) or behind a `?perf=` valve.
- [ ] Smoke + precheck pass; docs, CONTROL + handoff; next session (WP-25) described; merge on "merge".
