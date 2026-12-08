# WP-16b · Story-scene frame rate

**PRD:** M1, C2 · **Depends on:** PR #35 merged · **Estimated session size:** medium
**Chain:** 1 of 5 in the 2026-12-08 chain (CONTROL.md "Session chain"). Next: WP-23.

## Goal
Story scenes (s03, s05, s07, s08, s10 wave) hold 60 fps on the iPad Air 5. 21–22 fps was seen in s03 on the wall (the
"frozen Connor"). Every later WP in the chain adds draw cost, so this goes first.

## Read only
- `CLAUDE.md` → `docs/AGENTS.md` §03a, §06, §08
- `docs/ARCHITECTURE.md` §07 rows dated 2026-11-20 (solid cross-fades), 2026-12-08 (watchdog, one true size)
- Code: `app/js/fx/clips.js` (keying: `keyed`/`keyedAt`, re-seeks), `app/js/scenes/stage.js` (`drawPet`, `stageLayout` is
  called per zone per frame), `app/js/perf.js`, `tools/precheck.js` (render-cost table)

## Build
1. Measure first: precheck render cost per story scene, plus a per-call breakdown (clip keying, `stageLayout`, star dust).
2. Clip keying (stacked alpha → canvas every new video frame) is the suspect. Key at the clip's own frame rate, not per
   draw; key once per frame even when the same clip is drawn in two zones; size the keyed canvas to the drawn size, not
   the video size; avoid re-seeks when drift < 1 frame.
3. Cache `stageLayout(env, w, h)` per zone (invalidate when the layout or zone res changes).
4. Add a `?perf=` valve for anything still heavy. Report before/after ms per scene.

## Out of scope
New visuals; clip re-takes; any credit spend.

## Acceptance
- [ ] Render cost per story scene ≥ 30 % lower headless (table in the PR); no visual change (before/after stills identical by eye).
- [ ] `precheck --sizes` unchanged (Connor 162 · Alaska 120 · cats 80 px); smoke + precheck pass.
- [ ] Docs, CONTROL board + handoff; snapshots to the owner; next session (WP-23) described; merge on the owner's "merge".
