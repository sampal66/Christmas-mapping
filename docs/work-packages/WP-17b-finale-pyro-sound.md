# WP-17b · Finale pyrotechnics with action + real firework sounds

**PRD:** C1, C5 · **Depends on:** WP-17 merged (tree/boxes; same scene files) · **Estimated session size:** medium · **Credits:** ≤ 400 (owner approves the sfx list before generating)

## Goal
The s10 finale feels like a real fireworks display: shells launch from behind the tree and the boxes, burst in
varied, emotional shapes, and build to a barrage and a crown. **Real, balanced firework sounds** land exactly on
each launch and burst.

## Context
- **Owner decision (2026-12-06):** real, balanced firework sounds are allowed in the s10 finale (launches,
  bursts, crackle). Not harsh or overly loud; levelled in the master mix. Recorded in AGENTS §06 and
  DESIGN_SYSTEM §06/§08. The flash limit (≤ 3/s) and the other motion limits stay. Fireworks still bloom and fade (≥ 0.8 s).
- A noise-sensitive dog and a baby are in the room: "balanced" means soft attacks (no clipped transients), bursts
  sitting under the music, no single sound louder than the music's peaks.
- s10 today: `FIREWORKS` shells (`firework3d`, types incl. willow) between the `fireworks` cue (28.5 s) and
  `wave` − 2, quantized to the beat map; gold fountains on the floor line; `PERF.fireworks` valve skips every third
  non-willow shell. Music: *Jingle Bells* (159 bpm, drum softener). sfx are placed by `tools/master-mix.js`
  (`SFX` rows: id, scene, cue, offset, opts) and rendered into one `master-mix.m4a` (media pack only, never committed).

## Read only
- `CLAUDE.md` → `docs/AGENTS.md` §03, §03a, §06, §07, §08
- `docs/DESIGN_SYSTEM.md` §06, §08 · `docs/SCRIPT.md` §06 (sound effects, flow ids) · `docs/TREATMENT.md` §04 row s10
- Code: `app/js/scenes/s10-finale.js` (`FIREWORKS`, `FOUNTAINS`, draw ≈ l. 160–200), `app/js/fx/fireworks3d.js`,
  `app/js/perf.js`, `tools/master-mix.js` (`SFX`, `MUSIC`, limiter), CONTROL handoffs for WP-08b/WP-15 (how to pull
  sources and re-render).

## Build
1. **Visual pass (0 credits):** a launch trail for every shell (rising spark + soft smoke glow from behind the tree /
   boxes, visible before the burst); more shell types (peony, chrysanthemum with trailing tips, ring, heart in
   rose/gold for the tender bar, crossette, glitter/crackle shells, the willow canopies), and a story to the display:
   single shells → pairs → volleys → a quiet hang → barrage → the gold crown on the last downbeat. Bursts never
   cover the pets' wave. The `lite` valve still works. Flash check passes.
2. **Export the shell timetable** (a small JS/JSON list: launch time, burst time, size, type) that both the scene and
   `master-mix.js` use, so the sound can never drift from the picture.
3. **Sound list for approval (no generation yet):** propose ≈ 6–8 ElevenLabs sound effects with prompts and
   lengths, e.g. launch whistle (soft, short) ×2 variants, rounded distant burst ×3 (small/medium/large), crackle
   tail ×2, crown boom (soft attack, deep, not sharp). Estimate the credits (WP-15 rates: ≈ 8–20 credits per short
   sfx). **Ask the owner and wait for approval.** Cap 400 credits. Default takes; never re-run to retry.
4. Generate the approved list on a new flow; record ids in SCRIPT §06 and sources in `assets/CREDITS.md`.
5. **Mix:** `master-mix.js` places launch/burst/crackle from the timetable (random pick from variants, small
   pitch/gain variation), a fireworks bus with gentle compression (soft attacks), level it under the music (start
   at bursts −6 dB under the music's short-term loudness), limiter as now (−16 LUFS, ≤ −1 dBTP). Add a check: no
   firework transient > the music's peak in that bar.
6. Re-render `master-mix.m4a` (pull sources as WP-15 did) + an s10 preview → owner (media pack only, never commit).
7. `sw.js` VERSION + 1.

## Out of scope
Fireworks or bangs in any other scene, music changes, and the tree/box show (WP-17).

## Acceptance
- [ ] Owner approved the sfx list before any generation; credits spent ≤ 400 (account meter before/after in the handoff).
- [ ] s10 preview: each burst has its sound in sync (± 1 frame from the shared timetable); the display builds to a crown.
- [ ] Mix: −16 LUFS ±1, ≤ −1 dBTP, firework peaks under the music peaks (check in the render log).
- [ ] Flash check, smoke + pre-check pass (`--mix` with the new render).
- [ ] SCRIPT §06, CREDITS, DESIGN_SYSTEM §08 changelog, PRD C5, CONTROL board + handoff updated.
