# WP-20 · The gift boxes as live stages (pets in windows, door and faces)

**PRD:** C1, C2 · **Depends on:** WP-19 merged (`precheck --layout`, owner layout numbers) · **Estimated session size:** medium–large (split at step 4 if needed) · **Credits:** 0 by default (optional add-on below needs owner approval)

## Goal
The audience sits on the floor and can't see the top of the tower, so the cats standing up there are lost. The two
gift boxes (the snowy cottage: 40 cm bottom box, 35 cm top box) become **live stages**: the pets look out of
windows, step through the door and act on the box faces, where everyone can see them. This also ends the s07
crowding on the narrow real tower top.

## Context
- Owner (2026-12-06): "Use the boxes as live stages for the pets (windows/door/faces); the cats on the tower top
  can't be seen from the floor."
- Owner photo, s07: Alaska on the top box overlaps both cats, and a guest overlaps the grey cat. The real tower top
  is narrower than the default layout. WP-19's handoff has the overlap numbers on the owner's layout.
- The cottage is already drawn on the box faces in s03/s05/s07/s08 (`cottageFace` + the `COTTAGE` table in
  `fx/stage.js`: windows, door + wreath, snow caps; box2Side window flickers while Connor hides in s05).
- Pet clips are stacked-alpha videos with a fixed size per pet and a `FRAME`/`REACH` table (`scenes/stage.js`).
  Cats are 0.5 of Connor's size. Box faces are separate zones (`box1`, `box1Side`, `box2`, `box2Side`), drawn over
  the wall. Box 2's top is hidden under box 1.

## Read only
- `CLAUDE.md` → `docs/AGENTS.md` §03, §03a, §06, §08
- `docs/DESIGN_SYSTEM.md` §05 (characters), §07 (zone usage) · `docs/TREATMENT.md` §04 rows s03, s05, s07, s08, s10
- `docs/BOX_SPECS.md` (sizes)
- Code: `app/js/scenes/stage.js` (`stageLayout`, `towerRow`, `REACH`, `drawPets`), `app/js/fx/stage.js`
  (`COTTAGE`, `cottageFace`, `towerGlow`), `app/js/fx/clips.js` (`drawClip`), and the pet tracks in
  `s03`/`s05`/`s07`/`s08`/`s10` scene files.
- WP-19's handoff line on CONTROL (overlaps + spare on the owner's layout).

## Build
1. **Plan the stage map first** (write it as a table in the PR and in TREATMENT §04): per story scene, who stands
   where: floor (dogs), **box windows** (cats: head and shoulders in a lit window), **door** (the guest
   characters: Velveteen Rabbit, the rabbit wave), the tower top (only what still fits and reads from the floor, or
   nothing), and the wall. The cats can share one window or have one each. Send the table to the owner before
   building if it changes a scene's story beat.
2. **Window stages:** draw a pet clip in a box-face zone, clipped to a window aperture from `COTTAGE` (soft inner
   edge, warm window light behind, frame + sill + snow drawn over the pet). Scale = the pet's fixed size relative to
   the box face (cats ≈ 0.5 Connor). Use the existing idle/talk/look-up clips cropped by the window (the head and
   shoulders show).
3. **Door stage:** the door opens (a short code animation), the guest steps into the doorway, and it closes behind
   them on exit. Arrivals and exits go through the window/door, not the star-dust swirl (WP-22 owns that effect
   elsewhere; coordinate on the board if both run at once).
4. Re-wire s03/s05/s07/s08/s10 tracks to the new spots. s07: Alaska is no longer on the top box.
5. **Checks:** extend pre-check 3c/placement for the window/door spots (a pet inside its aperture; no two in one
   window unless planned). Run `precheck --layout <owner file>` (the owner supplies it again, or it is committed if
   the owner agreed in WP-19): 0 overlaps.
6. `sw.js` VERSION + 1.

**Optional add-on (only if the owner approves after seeing step 2):** "peek out of a window" clips (lean in, wave,
duck away) for the cats. About 2.3k credits per clip with the existing pipeline; ≤ 4 clips ≈ 9.2k of the
**23,765 credits left** (the account resets 2026-12-18). Not part of the default build.

## Out of scope
The tree light show, the s04 light-show box action (WP-17), the arrival effect elsewhere (WP-22), and Mickey (WP-21).

## Acceptance
- [ ] Stage-map table approved/sent; TREATMENT §04 updated.
- [ ] Contact sheets on the owner's layout: cats visible in windows in s03/s05/s07/s08/s10; 0 overlaps (3c).
- [ ] Windows/door look like part of the cottage (screenshot); no pet floats outside its aperture.
- [ ] Smoke + pre-check (default and owner layout) pass.
- [ ] PRD C2 status, DESIGN_SYSTEM §07 + changelog, CONTROL board + handoff updated.
