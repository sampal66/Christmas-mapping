# WP-09 · Rehearsal checklist (show night on the real wall)

**PRD:** success metrics, M3, M5 · **Depends on:** WP-18 merged (Start show); run again after the last visual WP · **Estimated session size:** small · **Credits:** 0

## Goal
A short, printable checklist the owner follows on the iPad at each rehearsal and on show night (Dec 24), so the
projector, calibration, sound and safety are right every time. It lives in `docs/REHEARSAL.md` and on one page of
`app/README.md` (or a link from the Mapper panel).

## Context (owner, 2026-12-06)
- **Focus is soft at the top** (the bear scene) and sharp lower down: a hardware issue. The HAPPRUN H1 has one
  focus ring and keystone correction. Digital keystone resamples the image and softens it, and it changes the
  geometry under the calibration. **Focus on the gold topper; keystone OFF** (the Mapper's homography does the
  geometry). If the bottom then goes soft, set focus at about one third down from the top (topper ↔ boxes) and
  check both. If still soft, tilt the projector less (raise it/level it) rather than using keystone.
- The show runs from a **Safari tab**. The home-screen icon can't go fullscreen.
- The projector stands right of the tree; the tree shadow falls between the tree and the dogs.
- The projected star landed right of the gold topper, on a black cut-out star behind it: recalibrate the star on
  the **gold** topper (WP-18 adds the hint).
- Perf valves if fps drops: `?perf=portrait,toys,fireworks` (`app/js/perf.js`). Sky level: `?sky=` (WP-19).

## Read only
- `CLAUDE.md` → `docs/AGENTS.md` §03a, §08
- `app/README.md` (show-night section) · `docs/DESIGN_SYSTEM.md` §02, §06 · `docs/PRD.md` (success metrics)
- Code: none needed beyond grepping option names (`perf.js`, Guided "Quick re-check", `autoHide`, `autoFull`, audio delay).

## Build
Write `docs/REHEARSAL.md` with tick boxes, in this order:
1. **Room:** lights off, curtains, the painting down, the tree lights unplugged (they go on in s09), real star ready
   for Papá; pets' spots (the dogs clear of the tree shadow).
2. **Projector:** tripod on its floor marks, level; **keystone off**; zoom to the marks; **focus on the gold topper**,
   then check the boxes and the floor line (1/3-down compromise if needed); eco/bright mode noted.
3. **iPad:** charged + charger plugged in, Do Not Disturb, auto-lock off, brightness, Safari tab (not the
   home-screen icon), reload once offline to check the cache, media pack present (`master-mix`).
4. **Calibration:** Guided → **Quick re-check** (crosshairs on the wall/box corners; star on the gold topper, not
   the black cut-out); shift-all if the tripod moved.
5. **Sound:** soundbar on, Bluetooth paired, the level set in rehearsal (fireworks balanced, not loud: the dog);
   sync test → audio delay.
6. **Run:** the panel collapsed → **Start show** (one tap, fullscreen). Know the controls: corner tap = panel,
   Continue at the s09 hold, Cut ⏭, Finale projected-star option if the real star doesn't light.
7. **Watch for:** fps label (valves if < 30), frozen pets, the star on the topper, the pets visible in the box windows.
8. **After:** note issues for the next session (photo of the wall + scene + time).
Link it from CONTROL and app/README. Mark the board items the owner confirms on the wall.

## Out of scope
Any code change (raise follow-up WPs instead).

## Acceptance
- [ ] `docs/REHEARSAL.md` exists, fits on 1–2 printed pages, includes focus/keystone guidance and the Safari note.
- [ ] Linked from app/README and CONTROL; CONTROL board + handoff updated.
