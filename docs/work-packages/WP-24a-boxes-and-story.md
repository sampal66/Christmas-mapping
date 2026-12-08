# WP-24a · Box bows + story-scene side walls and touches (s03, s04, s05)

**PRD:** C1, C2 · **Depends on:** WP-25 merged · **Estimated session size:** medium
**Chain:** 4 of 5. Next: WP-24b. Owner approved all ★ proposals (2026-12-08). 0 credits.

## Goal
Replace the removed lids with something box-shaped, and give s03–s05 their side-wall fillers and story touches.

## Read only
- `CLAUDE.md` → `docs/AGENTS.md` §03a, §06, §08
- `docs/work-packages/REVIEW-2026-12-08.md` B2 (★ a), B6 rows s03–s05, Part C rows s03–s05, B7
- Code: `app/js/scenes/s03-star-escapes.js`, `s04-magic-boxes.js` (`SHOW_LID`, POPS, `seamBurst`), `s05-where-is-the-star.js`,
  `app/js/fx/toys.js`, `fx/stage.js` (cottage), `fx/strip.js`

## Build
1. s04 bows: ribbon + big bow on each box face; on each pop the bow unties (ribbon ends spring loose), flies up sparkling and
   dissolves into stars while the seam burst pours light. Delete the lid code (`SHOW_LID`, `giftLid`) once bows work.
2. s04: the Nutcracker and the Gingerbread Man cross paths and bow; toys land and stack into a small tower before the restart;
   side wall toy shelf whose toys hop off on the pops (keep the toy rain).
3. s03: the escaping star zig-zags wall → box faces → side wall and the pets' heads follow (look-up clips); garland swag
   with drooping bulbs on the side wall, swaying when the star escapes.
4. s05: a searching spotlight sweeps the room and stops on each pet; a projector beam from the side wall to Mickey's film screen.
5. B7: delete `s08-velveteen-rabbit` and `s10-rabbit-wave` (mp4, CLIP_FILES, sw.js, stage.js FRAME/REACH/GUEST rows,
   precheck GUESTS), CREDITS note.
6. Keep every pet at its true size (`precheck --sizes` unchanged).

## Out of scope
s06–s10; credits.

## Acceptance
- [ ] Before/after stills + a short clip of the s04 pops to the owner; flash check passes.
- [ ] Smoke + precheck pass (sizes unchanged); docs, CONTROL + handoff; next session (WP-24b) described; merge on "merge".
