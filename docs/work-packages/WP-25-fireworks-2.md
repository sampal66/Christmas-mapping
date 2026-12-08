# WP-25 · Fireworks round 2 + the finale (s10)

**PRD:** C1 · **Depends on:** WP-23 merged · **Estimated session size:** medium
**Chain:** 3 of 5. Next: WP-24a. Owner approved all ★ proposals (2026-12-08). 0 credits: reuse the 8 approved firework sfx.

## Goal
Real-looking variety in the s10 fireworks (no rings; the heart stays), and a finale that lights the whole room.

## Read only
- `CLAUDE.md` → `docs/AGENTS.md` §03a, §06 (s10 firework exception; flash ≤ 3/s), §08
- `docs/work-packages/REVIEW-2026-12-08.md` B5, B6 row s10, Part C row s10
- Code: `app/js/fx/fireworks3d.js` (`shellDirs`, shell types), `app/js/scenes/s10-finale.js` (FIREWORKS programme),
  `tools/master-mix.js` (firework bus, if bursts move)

## Build
1. New shells: palm (rising trunk + 6–8 drooping gold arms), kamuro (dense dripping gold crown), dahlia (fewer thick
   petals, two colours), pistil peony (contrasting core), horsetail (falls straight down), star and snowflake pattern shells.
2. Ground mines (comet fans from the tree base and the boxes), a gold waterfall along the top of the wall in the last
   volley, slow smoke haze that builds and drifts.
3. Reflections: the box faces and the tree glow in each burst's colour; the side wall glows too and gets the waterfall.
4. Santa's sleigh trail sheds snowflakes that settle on the boxes; on the final "¡Feliz Navidad!" the whole room lights for one bar.
5. Keep burst times on the existing sfx so the mix stays valid (if any burst moves, re-render only with the owner's OK).

## Out of scope
New sound generation; other scenes.

## Acceptance
- [ ] Clip of the fireworks section + contact sheet to the owner; flash check passes.
- [ ] Bursts still line up with the mixed sfx (precheck timeline); smoke + precheck pass.
- [ ] Docs, CONTROL + handoff; next session (WP-24a) described; merge on "merge".
