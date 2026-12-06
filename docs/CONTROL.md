# Control Board — Christmas Mapping Show

> The single place that tracks **what is being built, in which session, and what's next**.
> Big parts are built in **separate Claude sessions**, one work package (WP) each, so no session's context
> window gets large. Rules: [AGENTS.md §03a](AGENTS.md#03a--session-strategy-small-context-windows).

**Show date:** 2026-12-24 · **Last updated:** 2026-12-06 · **Live app:** https://sampal66.github.io/Christmas-mapping/

---

## Board

| WP | Title | Depends on | Status | Session / PR | PRD IDs |
|---|---|---|---|---|---|
| WP-00 | Project structure, docs, Mapper v0 | — | ✅ done (PR #1) | this setup session | M1–M4 |
| WP-01 | [Show timeline, audio sync, hold points](work-packages/WP-01-timeline.md) | WP-00 | ✅ done (PR #1) | setup session | M5, M6, M7, M11 |
| WP-02 | [Media pack + offline mode](work-packages/WP-02-media-offline.md) | WP-00 | ✅ done (PR #2) | `claude/wp-02-media-offline` | M8, M9 |
| WP-03 | [Effects library + light-show scenes](work-packages/WP-03-effects-scenes.md) | WP-01, WP-10 | ✅ done (PR #6) | `claude/wp-03-effects-scenes` | C1 (s00, s01, s02, s04, s06, s09, s10) + owner notes (3D swarm, mega-tree, box tower, atlas art) |
| WP-04 | [Character pipeline](work-packages/WP-04-characters.md): model sheets, clip layer (`fx/clips.js`), s04 rummaging clips; Mickey film + Santa sleigh after the credit upgrade | WP-03, WP-10, ElevenLabs connector | ✅ done (PR #11) | `claude/wp-04-characters` | C2, C3 |
| WP-04b | [Story acting clips + Alaska tail, Mickey film, Santa sleigh](work-packages/WP-04b-story-clips.md) (32 clips, ≈ 75k of the 125,959 credits that must last the whole project) | WP-04 merged | ✅ done (PR #13) | `claude/charming-ritchie-iqlwbf` | C2, C3 |
| WP-05 | [Music sourcing + beat maps](work-packages/WP-05-music-beats.md): PD military-band carols, Musopen Tchaikovsky, ElevenLabs music box + 3 underscores; beat maps (auto + tap tool) applied to the light-show scenes | WP-03, WP-10 | ✅ done (PR #7) | `claude/wp-05-music-beats` | C5, C1 beat sync |
| WP-06 | [Spanish script + narration and pet voices](work-packages/WP-06-script-voices.md) (`docs/SCRIPT.md`, ≈3 min of speech; TREATMENT §03–§04) | WP-10 | ✅ done (PR #8) | `claude/wp-06-script-voices` | C4 |
| WP-07 | MP4 export tool | WP-01 | ⚪ needs brief | — | M10 |
| WP-08 | [Story scenes s03, s05, s07, s08 + the pets' wave in s10](work-packages/WP-08-story-scenes.md): places the WP-04b clips on SCRIPT §03 cues around the star motion; s08 26–45 s visual beat (silence check) | WP-04b, WP-06 | ✅ done (PR #15) | `claude/hopeful-knuth-uibswc` | C1, C2, C3, C6, C7 |
| WP-08b | [Master mix + idle music box](work-packages/WP-08b-master-mix.md): one cloud-rendered `master-mix.m4a` (music + voices + sfx, never committed) + the s00 music-box loop while idle/after the finale | WP-05, WP-06 | ✅ done (PR #15 code, PR #18 render) | `claude/wp-08b-master-mix` | C4, C5, M8 |
| WP-08c | [Story polish: owner notes](work-packages/WP-08c-story-polish.md): soft ear tips (clips cut at the top), star-dust arrivals/exits, softly lit gift tower under the cats, a short natural Connor carry | WP-08 | ✅ done (PR #17) | `claude/jolly-newton-qtuh8g` | C1, C2 |
| WP-12 | [Automatic show pre-check](work-packages/WP-12-precheck.md): one command, whole show headless → report + contact sheets, before the owner's manual scene review | WP-08b, WP-08c | ✅ done (PR #19) | `claude/wp-12-precheck` | success metrics |
| WP-14a | [Story clips round 2](work-packages/WP-14a-story-clips-2.md): look-up loops (no frozen pets), Pooh hold + wave, Connor peek, Gandalf/Orion beats, Santa swoop + goodnight; s10 Orion timing (25,452 credits spent) | WP-12 | ✅ done (PR #21) | `claude/wp-14a-story-clips-2` | C2, C3 |
| WP-14b | [Public-domain characters](work-packages/WP-14b-pd-characters.md): Nutcracker, Velveteen Rabbit, Gingerbread Man, Peter Rabbit (≤ 10,004 credits) | WP-14a | ✅ done (PR #22) | `claude/wp-14b-pd-characters` | C2, C3 |
| WP-13a | [Right wall in every scene + theatre curtains + perf valves](work-packages/WP-13a-right-wall-curtains.md) (0 credits) | WP-12 | ✅ done (PR #20) | `claude/wp-13a-right-wall-curtains` | C1 |
| WP-13b | [Gift tower as a snowy cottage + the cow over the moon](work-packages/WP-13b-cottage-cow.md) (0 credits) | WP-13a, WP-14a | ✅ done (PR #24, merged at the owner's request) | — | C1 |
| WP-15 | [Audio round 2](work-packages/WP-15-audio-round-2.md): listen-check fixes, Twinkle Twinkle (s09), Santa's voice, new sfx, master-mix re-render (≤ 1,400 credits) | WP-14a, WP-14b, owner listen notes | ✅ done (PR #23, merged at the owner's request) | `claude/wp-15-audio-round-2` | C4, C5 |
| WP-16 | [Pet spacing: every character gets its own space](work-packages/WP-16-pet-spacing.md) (owner: Alaska stands behind Connor's tail; 0 credits) | WP-13b, WP-14b, WP-15 | ✅ done (PR #26, merged at the owner's request) | `claude/wp-16-pet-spacing` | C1, C2 |
| WP-10 | [Show treatment + design system review](work-packages/WP-10-treatment.md) → [TREATMENT.md](TREATMENT.md) | WP-00 | ✅ done (PR #5) | `claude/wp-10-treatment` | C1, C4, C6, C7 |
| WP-11 | [s04 box chaos + s05 Mickey drawn in stars + scene audit](work-packages/WP-11-box-chaos-mickey-stars.md) (owner notes 2026-11-17) | WP-03, WP-06 | ✅ done (PR #9) | `claude/wp-11-box-chaos-mickey-stars` | C1, C2, C3 |
| WP-11b | [s06 pets as star figures](work-packages/WP-11b-pet-constellations.md) (audit miss: "pets as constellations", Orion smiles) | WP-11 | ✅ done (PR #10) | `claude/wp-11b-pet-constellations` | C1, C2 |
| WP-11c | [s06 atlas art from *Urania's Mirror*](work-packages/WP-11c-urania-art.md) (owner: current plates distorted, grid unwanted) | WP-11b | ✅ done (PR #10, same session) | `claude/wp-11b-pet-constellations` | C1 |
| WP-09a | [Projector placement + guided room survey](work-packages/WP-09a-room-survey.md): find the projector spot with live wall guides (frame, level grid, stage target vs. the real tree shadow), then the tape-measure survey from that spot; tree shadow + obstacles in the model, fit report, box suggestions | WP-16 | ✅ done (PR #27, merged at the owner's request) | `claude/wp-09a-room-survey` | M1–M4, C1 |
| WP-09b | [Guided calibration from the survey](work-packages/WP-09b-guided-calibration.md): zone-by-zone nudges over the model (kept as offsets), star on the topper, scene preview + margins, show-night quick re-check | WP-09a + the owner's setup on the wall | ✅ done (PRs #28–#30; owner calibrated by hand and ran the show on the wall) | `claude/wp-09b-guided-calibration` | M1–M4, C1 |
| WP-16b | Story-scene frame rate: 21–22 fps seen on the wall in s03 (clip keying on the CPU, re-seeks) → the frozen Connor | WP-16 | ⚪ needs brief | — | M1, C2 |
| WP-17 | [Tree + gift-box light show with action and emotion; the tree never dark in story scenes](work-packages/WP-17-tree-and-boxes-light-show.md) (owner notes 3, 12; 0 credits) | WP-19 | 🟡 built in PR #32 | — | C1 |
| WP-17b | [Finale pyrotechnics + real, balanced firework sounds](work-packages/WP-17b-finale-pyro-sound.md) (owner note 3; ≤ 400 credits, sfx list approved before generating) | WP-17 | 🟡 visuals + mix code in PR #32; **sfx list waits for the owner** | — | C1, C5 |
| WP-18 | [Show-night controls: one "Start show" (play + fullscreen) at the top, sections collapsed; Guided star hint](work-packages/WP-18-show-night-controls.md) (notes 1, 7; 0 credits) | WP-09b | 🟡 built, in the combined review PR #32 | `claude/modest-noether-2ildda` | M3, M5, M6 |
| WP-19 | [Wall-true rendering: `precheck --layout`, per-zone pixel aspect, s04 rectangle, darker sky](work-packages/WP-19-wall-true-rendering.md) (notes 8–11; 0 credits; owner sends the exported layout) | WP-09b + owner layout file | 🟡 built in PR #32; owner-layout run waits for the file | `claude/modest-noether-2ildda` | C1 |
| WP-20 | [Gift boxes as live stages: pets in windows/door/faces; ends the s07 tower crowding](work-packages/WP-20-boxes-as-stages.md) (notes 4, 8; 0 credits, optional window-peek clips ≈ 9.2k only if approved) | WP-19 | 🟡 built in PR #32 | — | C1, C2 |
| WP-21 | [s05 Mickey as a 1928 cartoon on an old film screen](work-packages/WP-21-mickey-1928.md) (note 5; 0 credits, drawn in code) | — | 🟡 built, in the combined review PR #32 | `claude/modest-noether-2ildda` | C2, C3 |
| WP-22 | [Star transitions: varied and natural in a night sky (no repeated swirl, no galaxy shapes)](work-packages/WP-22-star-transitions.md) (note 6; 0 credits) | WP-20 | 🟡 built in PR #32 | — | C1, C2 |
| WP-09 | [Rehearsal checklist](work-packages/WP-09-rehearsal-checklist.md) → **[docs/REHEARSAL.md](REHEARSAL.md)**: focus on the topper + keystone off, Safari tab, quick re-check, sound level; perf valves if fps drops (`?perf=portrait,toys,fireworks`) | WP-18 | 🟡 written in PR #32 (owner ticks it on the wall) | — | success metrics |

Status keys: 🟢 ready to start · 🔵 in progress · 🟡 in review (PR open) · ✅ done · ⚪ waiting on a dependency · ⏸️ deferred

**Order approved by the owner (2026-12-06; WP-17b ≤ 400 credits OK, no window-peek clips; one session builds them in order on `claude/modest-noether-2ildda`, owner reviews snapshots before merging):** WP-18 → WP-19 → WP-20 → WP-22, and WP-17 → WP-17b after WP-19; WP-21 alongside any of them (own files); WP-09 checklist right after WP-18, final dress rehearsal after the last visual WP. Why: WP-18 unblocks clean rehearsals now; WP-19 makes the pre-check and the wall agree, which WP-20/WP-17 rely on. **Shared files:** WP-20 and WP-22 both edit `scenes/stage.js`; WP-17 and WP-17b both edit s10; every WP bumps `sw.js` (the PR merging second merges main and takes VERSION = max + 1). WP-16b (fps) and WP-07 (MP4) stay open as gap-fillers.
**Earlier order (2026-11-19, Recommended package of [WP-12-review-and-proposals](work-packages/WP-12-review-and-proposals.md) approved): WP-14a → WP-14b → WP-15, with WP-13a → WP-13b alongside (different files; merge each before the next starts) → WP-09 on the wall (~Nov 27).**
**Earlier order (2026-11-17): WP-06 ✅ → WP-11 → WP-04 → WP-08** (WP-11b ✅, WP-11c ✅) (script and voices fix shot content and timings, so the
character clips are made once at the right length; WP-08 needs both). **Owner notes (2026-11-17):** s04 box chaos and the s05 Mickey star figure → WP-11 (also audits every built scene against TREATMENT §04). WP-09 runs when the projector arrives (~Nov 27); WP-07 fills any gap.

WP-01 and WP-02 can run **in parallel** (they touch different files). **WP-10 comes before WP-03/04/05/06/08**: it fixes
the story, timeline and style they build on ([TREATMENT.md](TREATMENT.md)). Merge each PR before starting a WP that depends on it.

## How to start a WP session (copy-paste)

Open a **new** Claude session on the `sampal66/Christmas-mapping` repo and paste:

```
Work package WP-XX. Read CLAUDE.md, then docs/CONTROL.md and docs/work-packages/WP-XX-*.md only
(open other docs just for the sections that brief links to). Build exactly what the brief says, follow the
Definition of Done, then update docs/CONTROL.md (status + handoff note) and open a draft PR.
```

## Handoff log

Newest first. Each session appends **≤ 5 lines**: what was done, what's left, and any gotchas for the next session.

- **2026-12-06 · WP-17b (part 1, 0 credits)** — fireworks3d: launch trails curving up from behind the tree / the gift tower (`lx`) with a smoke glow, new shells `chrysanthemum` (long trailing tips), `heart`, `crossette` (stars split in four), `glitter` (soft sparkle tail). s10 programme: singles → pairs → volleys → quiet hang with a rose heart → barrage with willow canopies → gold crown; `lite` valve keeps willows, heart, crown. **`SHELLS` export** (s10-finale.js) = the timetable; `master-mix.js` `FW` places launch/burst/tail sounds from it on a compressed, high-cut fireworks bus (`LEVEL.fw` −23). sw.js v43.
  Waiting: owner OK on the 8-sound list (SCRIPT §06, ≈ 150–200 credits of the 400). Then generate (default takes, set `duration_seconds`), pull sources, render the mix + check fireworks peaks under the music per bar.
- **2026-12-06 · WP-09 checklist** — 0 credits. `docs/REHEARSAL.md` (1–2 printed pages): room, projector (keystone off, focus on the gold topper, 1/3-down compromise, tilt less rather than keystone), iPad (Safari tab, offline reload, perf/sky options), quick re-check (star on the gold topper), sound (level, sync test), run, watch-for, after. Linked from app/README. The final dress rehearsal is still to run after the last visual WP.
- **2026-12-06 · WP-17** — 0 credits. `megaTree({ mask, gain })`: the cone is fitted row by row to the calibrated tree mask (no dead corners) with a back-point boost. New patterns `climb` (strands to the tip, builds), `wipe` (base → tip, the drop), `heartbeat` (tender bars), `tipFire` (big moments). Arcs: s02 (climb → drop wipe + tip fire, heartbeat verse, climbs into spiral and star-glow), s04 now has a tree (box-burst shockwaves, bars, heartbeat in the restart, climb into the finale with rings + tip fire), s06 (brighter, tip catches gold as each figure forms), s10 (climb into the fireworks, tip fire on the bars, heartbeat under the family, gold wipe on the title; box faces sweep round the tower each bar), s01 soft tree after its trace. Story scenes: `storyTree` (common.js) breathing warm twinkle, brighter when the star is near. Tree brightness before → after (mean, 0–255, default layout): s03 0 → 8–14, s04 0 → 16–30, s06 6–11 → 11–16, s10 fireworks ≈ 20 → 25–27 (tip 37–40), s02 peaks unchanged. sw.js v42.
  Render cost (headless, avg ms before → after): s01 19 → 26, s03 9 → 13, s04 24 → 35 (one 100 ms spike), s05 9 → 14, s07 8 → 14, s08 13 → 17; s02/s06/s10 flat. Over the +5 ms aim in s01/s04/s07: new `?perf=tree` valve (0.7× rings) if the iPad drops frames. Flash check 1/s.
  Left: check the mask fit on the owner's layout (WP-19 leftover); iPad fps on the wall.
- **2026-12-06 · WP-22** — 0 credits. New `fx/sky-arrivals.js`: `meteorArrive`, `twinkleArrive`, `constellationArrive`, `flurryArrive`/`flurryLeave`, `risingStarLeave`, `cometTail`. `stage.js` `VIA`: Alaska = shooting star in / rising star out, Connor = snow gust in and out, guests = twinkle/rise; scenes swap per scene with `drawPets({ via })` (s08 constellation + twinkle, s10 Alaska twinkle). `starDustArrive`/`Leave` (the spiral) removed. Lost star: comet tail on the s03 escape and the s07 return (mirror). s06 rides: `milkyWay` (cosmos.js) + 3 meteor streams replace `galaxy()` and `warpField` (strip: meteors). sw.js SHELL + sky-arrivals.
  Audit + contact strips: in the PR. Left: owner's eye on them.
- **2026-12-06 · WP-20** — 0 credits, no new clips. Story scenes: the cottage's front faces are stages (`COTTAGE` `stage` items in `fx/stage.js`). Orion stands in box 1's front window, Gandalf in box 2's right window, the guests (s08, s10) and s07 Alaska in the open door; each sized to its opening, in a warm room, frame/valance/sill over it, a window glow (not star dust) when they come and go. Drawn on the **box canvas** (`stagePets(zoneId, …)` from the box zones, then `L.frames()`): the boxes straddle the room corner and the floor seam, outside the wall zone. Chimney stays on the roof; s07 no longer uses `towerRow`. sw.js v41.
  Gotcha: `drawPets`/`drawGuest` skip a slot whose `zone` isn't the one being drawn (`zone`/`here` options).
- **2026-12-06 · WP-19** — 0 credits. `precheck --layout <export>` (merged over defaults, named in the report, negative spare flagged; tested with a narrowed top box → tower spare −17 px). Per-zone pixel aspect: `setZoneAspect(aspectOf(z, scale, scaleY))` before each zone (main + precheck), `dot`/`roundSprite` correct each sprite (wall ≈ 1.29 default, × 1.24 iPad fill-screen); strip `pixelAspect()` now reads it. **s04 "rectangle" = box 1's lid popping** (flat lavender bar, swung 0.16 h / 0.28 rad across the room corner → cut): lid built from real top edges (`lidCorners`), dark with a lit rim + bow, smaller pop kept on the wall; peeks kept left of the corner (`CLIP_AR`); clips fade their side edges too. `?sky=dark` default (fill 45 %). sw.js v40. Smoke + pre-check PASS (default layout; perf numbers headless noise).
  **Left:** run `precheck --layout` + contact sheets on the owner's file when it arrives; s04 sparkle bursts still stop at the corner (physical corner on the wall).
- **2026-12-06 · WP-21** — 0 credits. `fx/mickey-film.js` replaces `mickey-stars.js`: a 1928 Mickey rig drawn in code (charcoal ink + cream rim, cream face mask, pie-cut eyes, bare hands, two-button shorts, hose limbs, tail) on a warm-grey film screen (iris open/shut, 12 fps pose steps, dust/scratches, no flicker: ≤ 1.5 % lamp breath). Same `MICKEY_TIMING.point`, so the pets' look-ups are unchanged; one star rises from his fingertip into the sky. The screen clamps inside the backdrop zone (size 0.21). sw.js SHELL updated.
  Gotcha: the screen sits between the tree and the tower on the default layout; check it on the owner's layout in WP-19.
- **2026-12-06 · WP-18** — 0 credits. `#playBtn` is now the big **▶ Start show** first in the panel (any mode → Show, plays, fullscreen in the same tap); Continue/Cut stay visible; the rest folds (`details.fold`, open state in `christmas-mapping.ui.v1`); `overscroll-behavior` stops page bounce. Guided/re-check star tips: aim at the gold topper, not the dark cut-out (crosshair was already there). sw.js v39. Smoke PASS (new: Start show at top, no panel overflow, fullscreen requested in the tap).
  Gotcha: smoke opens folds with `openFold(id)` (a summary click toggles, and folds remember their state across reloads).

- **2026-12-06 · Planning (owner wall notes 1–12)** — 0 credits (23,765 left; resets 2026-12-18). WP-09b ✅. Briefs: WP-18, WP-19, WP-20, WP-17 (written), WP-17b, WP-21, WP-22, WP-09 checklist. Order above, awaiting owner approval.
  Decision recorded: real, balanced firework sounds in s10 only (AGENTS §06, DESIGN_SYSTEM §06/§08, PRD safety); flash limit unchanged.
  Owner: the "weird" star transitions = one spiral star-dust swirl reused everywhere + galaxy shapes in the sky (WP-22). Owner sends the exported layout to the WP-19 session (don't commit unless asked).
  Credits waiting on approval: WP-17b sfx ≤ 400; WP-20 optional window-peek clips ≈ 9.2k (not recommended unless the reused clips look wrong).

- **2026-12-06 · Fill screen** (owner photo): stage stretches to the whole iPad screen (no letterbox bands), Guided/Re-check go fullscreen. Gotcha: the model still treats the stage as the full projector frame; iPad mirroring pillarboxes it, so model zones are off in x until calibrated. sw.js v38.
- **2026-12-06 · Play → fullscreen** (owner): ▶ Play requests fullscreen (hides the iPad clock/battery on the wall), option *Go fullscreen when the show plays* (`autoFull` in `christmas-mapping.show.v1`, default on). sw.js v37. Smoke PASS.
- **2026-12-06 · WP-09b follow-up** (owner on the wall, after PR #28 merged): draggable Mapper panel + floating Setup card over the guides (`drag.js`), gift box front+side as one object (`boxN+`, 6 points), zone help text (`zoneHelp`). Media pack picker without `accept` (iPad greyed out .m4a). sw.js v36. Smoke PASS; pre-check not re-run (no draw change).

- **2026-12-06 · WP-09b** — 0 credits. Calibrate → **Guided ▶** (`guided.js`, wired in main.js): rebuilds zones from the saved survey + hand offsets, then wall → floor line (backdrop bottom edge) → tree mask from tip → star (s03 warm star; centre = surveyed topper, checked 0.4 px) → box2/box1 front+side (move-whole first: small box may be off-centre) → right strip → occluders → Checks (floor/tower margins + paused s03/s05/s07/s10 frames on the wall). **Quick re-check** (markers + star, shift-all pad). Play auto-hides the panel. Box defaults = the built boxes (owner): big 0.40, small 0.35 centred (BOX_SPECS v2, tower top 1.54 m). sw.js v35. Smoke + pre-check PASS.
  Offsets: every hand edit (guided or free-form) is a per-corner delta over `layoutFromModel` in `christmas-mapping.offsets.v1`; Room model *Use in Mapper* applies them (re-measure keeps them, checked headless), Reset zone drops them. Occluder mask deltas only survive while the point count matches.
  **Left (owner):** run Room model → Setup on the wall, export room-setup.json, then Guided on the wall; WP-09 rehearsal checklist next.
  Gotchas: smoke test unticks *Hide controls on Play* after checking it (the rest drives the panel while playing). The iPad mirrors the panel onto the wall in Calibrate too: use ⇄ Panel side.

- **2026-11-22 · WP-09a** — 0 credits. Room model page → **Setup** (`setup-view.js`, analysis in `survey.js`): A rough room → `rankSpots` (7×3×3 grid in `model.limits`, ≈ 130 ms) → projected guides (border, level grid, green stage target, red predicted shadow) → Lock spot → throw from frame width; B tape cards (lens, wall, sideboard, obstacles, tree, right wall, boxes) → report + `suggestBoxes`. Progress resumes after reload; export/import round-trips (checked headless). sw.js v34. Smoke + pre-check PASS (0 overlaps, floor spare 29 px).
  Model: `shadows()` casts the tree cone, star and obstacles from the lens → occluder zones `shadow`, `starShadow`, `obstacleN` (`occluder: true`, mask, nothing drawn outside Calibrate); scenes get `env.occluders()` and `stageLayout` packs the dogs into the rightmost free floor stretch. Default spot B: dogs only ≈ 3 cm clear of the shadow (5 cm tree error → in it = the wall test); best default spot x −30 cm, 350 cm, lens 170 cm → ≈ 12 cm, throw fits.
  **Left (owner):** do the Setup on the wall (enter the real tripod area first: `limits` x −30…150, y 300…350, lens 120…170 cm are guesses), export the setup JSON for WP-09b. The exact first-test spot was never recorded, so the "reproduction" is the 3 cm margin vs the ±10 cm tree tolerance.
  Gotchas: keep the tree and star as separate occluders (one hull widened the floor shadow ≈ 6 cm). Smoke now expects 12 model zones (10 + 2 shadows); every obstacle adds one. Saved layouts get the shadow zones from the defaults via `mergeDefaults` (not re-fitted to a hand calibration: WP-09b).

- **2026-11-20 · WP-16** — 0 credits. `stageLayout` lays every slot out from a new `REACH` table (each clip's widest matte extent left/right of its anchor over all frames, 10 fps) with `row()`: floor = Alaska, Connor between the tree's right edge (cone line) and the big box, packed toward the box (spare 30 px, gaps ≈ 10 px; Alaska 1118 → 966 px, Connor 1277 → 1242); tower via `towerRow()` = Orion, guest spot (`L.guest`, s08/s10), Gandalf, chimney (`L.chimney`, spare 33 px). s07 lays its tower out from its own tracks (Alaska, Orion, Gandalf) and **drops the chimney** (no room: owner can ask for it back with Gandalf's tail in front of it). Precheck 3c (new, fails the run): matte-box overlap > 3 % at cue + 1 s → 0 now, 11 on the old layout. sw.js v33. Pre-check PASS. PR #26 merged at the owner's request (2026-11-22); WP-09a session opened.
  Owner, same day: pets "dim out softly" → cross-fade dip fixed (`xfadeAlphas`, 78 % → 100 %). "Connor froze in one of the last scenes": not reproducible headless (clips all move; precheck 0 frozen); likely iPad load in s10 (5–6 clips keyed on the CPU at once → drift → `drawClip` re-seeks > 0.15 s → stalls). Proposed WP-16b, waiting on the owner (which scene/device).
  2026-11-21/22: projector arrived, first wall test (photos in chat): s03 at 21–22 fps, the tree shadow covers the dogs' floor, the star lands on the topper's shadow, the painting comes down. Owner: one flow, projector spot → survey → calibrate → WP-09a (placement + survey) and WP-09b (calibration) briefs; WP-16b and WP-17 on the board.
  Gotchas: REACH scratch tool = ffmpeg the matte half at 10 fps → bbox per frame vs the FRAME anchor (in pet heights, unflipped); re-measure for any new/re-cut clip or the layout ignores it. Gandalf's s03 clips are left out of his tower reach (guest spot empty in s03). Headless perf numbers inflate when smoke + pre-check run at the same time.
- **2026-11-20 · WP-15** — 669 credits by the account meter (Twinkle 360, march 8, hop 17, Santa line 88; the other ≈ 196 = Santa voice design, billed late; **23,765 left**). Owner said "proceed as you recommend" for F5, picked Santa C, OK'd all previews. s09 = celesta Twinkle 120 bpm, spliced in `master-mix.js` (`splice`) so the 8–20 s hold loops one 6-bar melody pass; beat map re-tracked. F5: s04 wobble out of the music's rest + rummage through it (4:23.9 gone); s01/s10 drum softener (`soften`), s01 3 s / s04 2 s / s06 2.5 s swell (`fadeIn`); s08 from 13 s (swell in the 26–45 s music beat); limiter −2.5 dBFS (−2.0 dBTP). New: `s04-sfx-march`, `s04-sfx-hop`, `s10-santa-01` (sleigh +7.6, voice `VpoAdkEB4HGC6l4MJRMg`); `--idle` renders `music-box-loop.m4a` with a 0.5 s crossfaded seam. `master-mix.m4a` 11:57.0 −16.1 LUFS + previews + idle loop → owner (media pack only). Merged main (WP-13b) → `sw.js` v32. Pre-check PASS. PR #23 merged at the owner's request (2026-11-20).
  Gotchas: voice nodes on flow `dn8q…` are unlabelled: map them by prompt text vs SCRIPT §03; take A = earlier-created generation. Commons transcodes 429 at first: retry with backoff (they came through after ≈ 1 min). Remaining jump flags are soft entries from silence or narration onsets, not bangs. Pre-check: `s10-santa-01` counts as "speaker not drawn" at its 2nd probe (the swoop is fading out during "¡Feliz Navidad!"); a longer swoop hold would be a visual WP. ffmpeg: one graph that asplits + crossfades + concats the same input fails ("Invalid data"), so the idle loop is built in steps.
- **2026-11-19 · WP-13b** — Cottage in s03/s05/s07/s08 (`cottageFace` in fx/stage.js on top of `towerGlow` with `ribbon: false`; windows, door + wreath, snow caps; box2Side window flickers while Connor hides in s05) + chimney puff on the wall at `towerAt(CHIMNEY_AT = 0.95)` (`storyChimney`, drawn before the pets). Cow over the moon swarm in s06's quiet section (`COW`: glint + 2.5 s → out − 1 s, out of the dissolved swarm). 0 credits. sw.js v31. PR #24 merged at the owner's request (2026-11-19).
  Art: `assets/characters/cow/cow-moon.svg` (owner asked mid-WP for the §05 cel style: cream rim, flat tones + highlight, big eye, lifted darks; redrawn). Rebuild: render the SVG to an 800×600 PNG, then `tools/portrait.js` with the opts in `fx/cow-portrait.js`.
  Pre-check PASS: 0 placement flags, flash 2/s, jump 0.43; s06 worst 60 ms headless (the cow adds ≈ 2–3 ms; worst frame is elsewhere). Window/door layout is per face in `COTTAGE`: line it up on the real boxes in WP-09. Merge order vs WP-15: second PR merges main, sw.js = max + 1.

- **2026-11-19 · WP-14b** — 4 public-domain characters (10,006 credits, owner OK'd +2; **≈ 24,432 left**): owner picked frames (Nutcracker 1, Velveteen 2, Gingerbread 1, rabbit 2) and OK'd the clips. s04 Nutcracker march (`box2-open`) + Gingerbread run (`finale`) on the **small box top** (`GUESTS` in s04); s08 Velveteen loop + s10 rabbit wave on the tower between the cats (`drawGuest`, `GUEST_SIZE` in stage.js). Sources in CREDITS. `sw.js` v30. Pre-check PASS (guests now checked for placement + frozen frames). PR #22 merged at the owner's request (2026-11-19).
  Gotchas: box 2's top is hidden under box 1 (box zones draw over the wall), so nothing can stand on it. Guest FRAME rows are first-frame bboxes, anchor = feet (y 1). Gingerbread has no code sprite fallback. The 6 "speaker not drawn" lines (s06, s10 pre-wave) are outside this WP. WP-15 can now start (S4 sfx for the Nutcracker/Gingerbread).
- **2026-11-19 · WP-14a** — 11 clips (25,452 credits; **34,438 left**), owner saw the takes and OK'd wiring all 11. `chain()`/`then` in stage.js: every `look()` → look-loop after 5 s; s05 hide → Connor peek; Pooh float → hold → wave; s03 Gandalf ready, s05 Orion yawn; s10 Santa swoop (sleigh loop = fallback) + goodnight at `title`; F1: s10 pets stay to wave + 12.6, idle after the wave, Orion talks. `sw.js` v29 (after merging WP-13a). PR #21 merged at the owner's request (2026-11-19); WP-13b and WP-14b can start. Pre-check PASS: 0 frozen ≥ 8 s, 0 placement flags; s10 worst 57 ms (was ≈ 53).
  Gotchas: follow-on clips' FRAME rows are matched to the previous clip's **last** frame (scratch `match.js`: bbox of A's last frame vs B's first frame → fill + anchor; 4th FRAME value = anchor y). The connector has no upload: start images are committed under `assets/characters/` and attached by raw GitHub URL. Kling drew a glint in `s03-gandalf-ready` (top 116 px cut before prep). **WP-13a runs in parallel** (s10 curtains + firework valve, sw.js): whichever PR merges second merges main first, takes sw.js VERSION = max + 1 with both SHELL lists, keeps both doc lines, re-runs smoke + pre-check.
- **2026-11-19 · WP-13a** — Right strip drawn in every scene (`fx/strip.js`: s02 sparkles, s03 falling star, s04 toy rain, s05 stockings on `jingle`, s07 star path, s08 aurora); theatre curtains `fx/curtains.js` (closed in s00, open s01 0.3→4.5 s, close s10 title+8→+13 s); `PERF` valves in `js/perf.js` (`?perf=…`, saved on the device; how-to in app/README). `sw.js` v28 (+perf.js, curtains.js, strip.js).
  Checks: smoke + flash check pass, pre-check run; each strip motion ≤ 2.5 ms incl. its sky; curtains ≈ 2 ms (baked, 1:1 blit when closed). Headless "worst" per scene is noisy (±10 ms run to run, even on untouched s06).
  PR #20 merged at the owner's request (2026-11-19). **WP-13b waits until the owner has reviewed WP-14a.**
  Gotchas: s00 no longer draws the backdrop (the curtain on the wall shows through it). Merge with WP-14a: s10 only gained the curtain block at the end of `draw` + the firework `lite` filter; sw.js take the higher VERSION + 1 and keep both SHELL additions.

- **2026-11-19 · WP-12 close-out** — Owner approved the **Recommended package** of [WP-12-review-and-proposals](work-packages/WP-12-review-and-proposals.md) → briefs WP-14a, WP-14b, WP-13a, WP-13b, WP-15 on the board; PLAN §7 updated; AGENTS §06 cameo list extended (public-domain characters, book look only). PR #19 merged at the owner's request.
  Next: **WP-14a** (session opened from this one). WP-13a can run alongside. WP-15 needs the owner's listen-check notes (s04 4:23.9, drums, s08 swell, seam).

- **2026-11-18 · WP-12** — `node tools/precheck.js [--mix file]` (≈ 3 min, `--no-flash --no-sheets` ≈ 1 min) → `precheck/report.md` + `sheet-sNN.png` (git-ignored). First run PASS; sheets + report sent to the owner. `fx/clips.js` test hook `setClipProbe`/`clipsBusy`; `tools/show-table.js` now shared with master-mix; `sw.js` v27.
  Flagged (fix in a code WP or with the proposal): s08 pets frozen ≈ 49 s on held look-ups (also 9–17 s in s03/s05/s07), Pooh a still 22.5 s, **s10-orion-01 spoken after the pets leave** (free fix: `outAt`), s04/s06/s10 > 33 ms worst headless.
  Owner asked for [proposed ElevenLabs generations ≤ 40k](work-packages/WP-12-review-and-proposals.md): 11 items ≈ 34.7k + 5.3k contingency, **awaiting owner approval; nothing generated**.
  Gotchas: an ffmpeg 1-row `crop` on yuv420 rounds to 0 rows (convert to `gray` first). Pre-check renders the default layout: re-run after WP-09 with the calibrated one if needed.

- **2026-11-18 · WP-08b render** — Pulled every source (music flow `ppF1…`, sfx flow `EjbT…`, 46 voice lines from `dn8q…`; Commons music as **.ogg transcodes**, originals 429) → `master-mix.m4a` 11:57.0, −16 LUFS, −1.5 dBTP, no missing sources/overlaps; + `music-box-loop.m4a` (20 s, bar-grid loop) + 10 scene previews → owner (media pack only). Nothing new generated.
  Fix: `master-mix.js` now limits after loudnorm (first render −0.8 dBTP failed the check). **Take A = the earlier-created generation** of each voice node's pair (newest-first listings put it 2nd). `s10-todos-01` = 4 clips layered 0/40/60/120 ms.
  Owner watched scene MP4s (real app stepped frame by frame headless + mix slice; script kept off-repo, a base for WP-07/WP-12): "looks beautiful", merge.
  **Owner listen-check:** 4:23.9 (s04, short −11 dBFS burst after a quiet bed; 3:39.2 is just s04 starting after silence), drum kits in s01/s10, s08 swell placement (`from: 0`), music-box seam. Sources live in a scratch dir only: a re-render must pull them again (IDs above + CREDITS).

- **2026-11-18 · WP-08c** — Ear tips: `EAR_FADE` (top 4 % fades) on every pet clip (s04 peeks too); all but 3 s04 clips touch row 0. Star-dust arrivals/exits in `drawPets` (s03/s05/s07/s08/s10 wave); `towerGlow` lights the tower in the story scenes and the s10 wave. s07: Connor says his line (talk loop), walks 1.5 stride-matched cycles (clip time ← distance, `carryWalk`), looks up at `fly`; the star rises in a sparkle arc to the tip by `settle`. `sw.js` v26. Smoke + flash check pass.
  **Left:** owner chose the fade for now; only if it looks wrong on the wall: wider dog re-takes (Connor + Alaska idle/talk/lookup = 6 clips ≈ 2.3k credits each ≈ 14k; s07/s10 dog action clips also touch the top); then re-measure `FRAME` and drop `EAR_FADE` for those clips. Check Connor's walk end vs the tree on the real wall (WP-09): `WALK.cycles`.

- **2026-11-18 · WP-08 close-out** — PR #15 merged (owner). Owner review of the live show → **WP-08c** brief (ears cut in the clips themselves: tips past the video's top edge, start frames are fine; pop-in entrances; dark boxes make the cats float; Connor's 20 s floor slide skates). Owner asked for an **automatic pre-check** once everything is assembled → **WP-12** brief. **`docs/BOX_SPECS.md`**: 40 cm + 30 cm white cubes for the owner's cardboard build.
  Order: WP-08b (when ElevenLabs is back) and WP-08c in any order → WP-12 → owner's manual scene check → WP-09 on the wall.

- **2026-11-18 · WP-08b (same session) + portraits** — Idle music box (`idle-music.js`, smoke-tested) and `tools/master-mix.js` (tested on stand-ins) done. **Left:** reconnect ElevenLabs (signed out: voices, sfx, underscores, s04/s09 music, music box live there), retry Commons for O Christmas Tree + Waltz (429; Carol, Silent Nights, Jingle Bells downloaded), render with `--src <dir> --out <dir> --previews`, hand over master-mix + music-box-loop.
  Owner asked for **star-swarm portraits**: s06 pets now ≈1,100-light swarms of their cartoon art (`fx/portrait-swarm.js`, `fx/pet-portraits.js`; `pet-stars.js` removed); s10 ends on a ≈4,900-light **family portrait** (owner chose to commit the points; photo not kept). Rebuild with `tools/portrait.js` (header lists options; family used cut-out → face sharpen → 'led' mode, faces as focus ellipses, baby 10×).
  Cost: s10 worst ≈56 ms headless (was 43): if the iPad drops frames, regenerate the family portrait with fewer points (3,500). Drive download hosts were added to this environment for the photo.

- **2026-11-18 · WP-08** — s03/s05/s07/s08 built (`scenes/s03-…`, `s05-…`, `s07-…`, `s08-…`; placeholder.js removed) + s10 wave, on the new **`scenes/stage.js`**: pets drawn on the wall between the sky and the star (`mid` hook in star-story; motion unchanged), dogs on the floor by the tower, cats on the tower top, Pooh's pot / Connor's mouth on the star's path. s08 26–45 s: pets' constellations twinkle + star warms. `sw.js` v22. Render ≈ 5–8 ms avg headless.
  Owner (this session): **one fixed size per pet** (Connor 1, Alaska 0.75, Orion = Gandalf 0.5; change only for depth); per-clip `FRAME` table (measured from each clip's first frame) keeps size/spot across clips: re-measure if a clip is re-cut.
  Owner sent the **closing family photo** (figures only: no wands, owl, background). Not in git (privacy). `photoToConstellation` now ignores transparent pixels → owner makes a cut-out on the iPad (Photos: erase the wands + owl with Clean Up, then lift the subject → PNG), names it `family…`, adds it to the media pack.
  Timing notes: the Gandalf bat clip starts at bat −3 (swipe 2.5 s in lands on `bat`; his line starts bat −5.5 on the talk loop); Pooh's clip starts at pooh-in +3 so the pot is held out at `found`. Default layout: the wall's bottom edge is above the sideboard top, so feet sit on the wall's bottom edge; check on the real wall (WP-09).
  Gotcha: never glob-expand into an ffmpeg command line (`-i $f.mp4` with a glob overwrote clips once here; restored from git).

- **2026-11-18 · WP-04b follow-up** — PR #13 merged (owner). Mickey re-tested with a prompt stating *Steamboat Willie* is public domain since 2024: blocked on gpt-image **and** FLUX 2 Pro → stop trying; s05 keeps the drone Mickey. Credits ≈ 58.8k left after the tests (owner saw 59,890 before them). Wrote the **WP-08** (story scenes, visuals) and **WP-08b** (master mix + idle loop) briefs; WP-08 split in two to keep sessions lean.

- **2026-11-18 · WP-04b** — Owner picked start frames (Connor 3, Alaska 2, Orion 3, Gandalf 1, Santa 1, Pooh 2) → 28 new clips in `app/assets/clips/` (12 pet idle/talk/look-up, 10 actions incl. Pooh 10 s, 4 waves, Alaska tail, Santa sleigh); kinds (loop / once-and-hold) in the WP-04b brief Status table. Wired: s04 Alaska tail, s10 sleigh rides the sparkle trail. **Mickey: no clip** (provider blocked 3 prompts, incl. one stating *Steamboat Willie* is public domain since 2024) → s05 keeps the drone film screen. `sw.js` v21.
  Credits: ≈ 68.4k spent (worst case; ≈ 2.3k of it is blocked image runs that may be refunded) → owner confirmed **59,890 credits left** (2026-11-18). Owner: leave the small flaws as they are. Spares #30–32 unused.
  For WP-08: pets face right (`flip` for left); talk loops are cut to line length; look-ups and actions hold their last frame. `s03-alaska-nooo` has a tiny stray fragment near her paw at ≈1.2 s (masked Kling prop); `pet-gandalf-lookup` is subtle.
  Gotchas: kling's start frames are text-only (no reference wired). `creative_generate_video` can't set 10 s: create the node with `estimate_only`, `creative_update_node` `duration_secs: 10`, then `creative_run_flow_nodes`. Estimates leave empty stub nodes on the flow. The app now pre-caches ≈ 16 MB of clips: check iPad storage in WP-09. Each clip frame is re-keyed in JS: keep clips no bigger than drawn (sleigh is 200 px; s10 ≈ 22/49 ms headless avg/worst).

- **2026-11-18 · WP-04 fix** — Owner TV review: animations good, but black boxes behind them. Clips are now **stacked alpha** (`tools/clip-alpha.js`: colour on top, flood-filled matte below; `clip-prep.sh` calls it) and `fx/clips.js` rebuilds a transparent frame (re-keyed after each seek). Same 4 clips re-prepped (≈ 0.5 MB each). `sw.js` v20.
  Owner: **125,959 ElevenLabs credits must last the whole project** → WP-04b brief written with a budget (≈ 75k, stop at 80k; ≈ 38k left unallocated).

- **2026-11-18 · WP-04** — Brief written + approved; owner capped spend at the 18.8k credits left (upgrade later). Model sheets picked (Connor 2, Alaska 1, Orion 1; Gandalf = style test #4) → `assets/characters/`. `fx/clips.js`: blob-loaded `<video>` per clip, `'screen'` blend, re-seeked to scene time; media pack overrides `app/assets/clips/<id>.mp4`. `tools/clip-prep.sh` (black crush, crop, 540 px, CRF 28, `--loop` crossfade).
  s04: Gandalf ears + pop (peaks on `box1-open`), Connor tail (loop), Orion ears in; placeholders stay as fallback. ≈15.9k credits spent.
  Left (WP-04b, after upgrade): Alaska tail (Kling **blocked** "rump wiggles": prompt tail only), Mickey film (then `film: false`), Santa sleigh, ≈29 story clips.
  Gotchas: Safari won't play `<video>` from SW cache hits → load as blob. Box 2's right shoulder is off the wall zone in the default layout. A wired reference image more than doubles gpt-image cost.

- **2026-11-17 · WP-11b** — `fx/pet-stars.js` `petStars(...)`: the four pets as small **3D drone swarms** (owner review x2). Volumes are ellipsoids, tubes and cones with markings painted per point. Drawn by its own `renderDrones`: small crisp drones (coloured core, no white centre), about 220–250 per pet, far side dimmer. **Silhouettes only, no faces** (owner). Orion: hunched → tail up + heart glow. Connor: looks up. Alaska: "hmph" toss. Gandalf: pounce.
  s06 `PETS` table: each pet forms from its constellation's cloud at cue + 7.5–9 s, right of the figures, and flies back by next cue − 1 s. Timing, cues and beat map unchanged. Flash check passes; ≈1–2 ms per pet headless. `sw.js` v16.
  **WP-11c (same session, owner):** the atlas art is now *Urania's Mirror* (1824), grid-free, soft lines, 800 px grey+alpha PNGs. Star `u,v`/`aspect` re-read in `fx/constellations.js`; Felis is fitted to the cat (the card marks no stars on it). Gotcha: Commons serves only **standard thumbnail sizes** (960/1280/1920/3840) to cloud machines; originals return 429.
  Not the cartoon pets: those are WP-04 (ElevenLabs clips).

- **2026-11-17 · WP-11** — Audit table in the brief (all beats built except s04 chaos, s05 star Mickey → done here; s06 pets-as-constellations → **WP-11b** brief).
  s04: `fx/toys.js` (20 code-drawn sprites: Christmas/pet/cameo, cream rim + baked glow; analytic toss → bounce → rest; lid pops, ear/tail placeholders) on the **wall** zone; waves on cues/bars + a toy every beat in busy sections, floor clears at `cut`/`out`.
  s05: `fx/mickey-stars.js` `mickeyStars(ctx,w,h,t,age,{x,y,size,film})`: drone film screen → 3D drone-swarm 1928 Mickey (whistle bob, notes) → points up, fingertip trail to the sky; placed at `mickey-in` via the placeholder's new `drawBackdrop`. **Owner: please confirm the Mickey proposal + look in the PR screenshots.**
  Flash check passes (s05 now included); s04 render ≈13 ms avg / 25 ms worst headless (wall zone now drawn by s04): if the iPad drops frames, lower the per-beat tosses in `WAVES`.
  Owner PR note: Mickey must be a **drone swarm with depth**, not a dotted outline → rebuilt as ≈1.4k drones in 3D volumes (face mask, pie-cut eyes, shorts, shoes), camera swings in while he forms.
  Owner asked for a quality pass beyond s04: s10 fireworks build to a barrage + willow crown + floor fountains; s01 edge comets + drone snowflake → star → falls as snow. s01 ≈15/27 ms, s10 ≈18/30 ms headless (avg/worst).
  Gotchas: toys land left of the tower on the wall bottom; the tree (occluding) hides those passing behind it, on purpose. `sw.js` v13.

- **2026-11-17 · WP-06** — Brief + `docs/SCRIPT.md` (approved v1.0): 46 lines (3 🔒 name lines), cues `cue + offset`, ≈ 2:48 speech. Owner: male narrator, narrator says s08, name spoken in audio only.
  Voices: 6 custom ElevenLabs voices (ids in SCRIPT §02), accent rule = neutral Latin American / Mexican-dub, never Castilian (`[neutral Mexican Spanish accent]` tag, `eleven_v4`). All lines generated, 2 takes, flow `dn8qdkhzXGF04J2wbJVl`; ≈ 9.1k credits.
  Owner picked take A for all lines (optional lines kept). Same session (owner): all 13 sound effects generated (SCRIPT §06, ≈1.3k credits). Left: export the A takes + sound effects as `<id>.m4a` into the media pack; WP-08 places them. Then WP-04 (character clips) uses the line lengths.
  Owner, same session: **new s04 box-chaos music** (s04 cues + beat map re-timed to it) and **s09 bell hold loop** (beat map 120 bpm 4/4, loop file 15.97–27.97), 4 box-search sfx; ≈1.7k credits. Master-mix rows in TREATMENT §04.
  Silence check (owner ask, SCRIPT §07): music covers every scene; overlaps fixed by nudging 4 offsets; WP-08 must add a visual beat in s08 26–45 s and loop the s00 music box when idle/after the end.
  **iPad storage (owner: as little as possible):** WP-08 renders ONE `master-mix.m4a` in the cloud (music + all voices + sfx, AAC ≈ 128 kbps ≈ 12 MB; it contains the 🔒 name lines, so media pack only), plus the s00 music-box loop (≈ 0.4 MB) and the closing family photo, pre-shrunk (or pre-converted to star points). No per-line files on the iPad.
  Gotchas: audio is NOT in git (🔒 lines say the real name; never write it in any file). The connector's usage endpoint needs extra permissions (balance unreadable). A voice description with "kid" is blocked by ElevenLabs safety: describe an adult actor doing a cartoon voice.

- **2026-11-17 · WP-05** — Music sourced (all USAF Band, PD): s01 O Christmas Tree, s02 **Carol of the Bells**, s06 Waltz of the Flowers, s08 Silent Nights, s10 Jingle Bells → `assets/CREDITS.md` + master-mix order in TREATMENT §04. Beat maps in `app/js/scenes/beatmaps.js` (s01, s02, s06, s09, s10); cues re-timed to musical moments; s02 → 1:24, s10 → 1:56. `tools/beats.js` (auto beats, `--subdivide` for waltzes, self-test in smoke) + `app/beats.html` tap tool.
  Same session (owner go-ahead): ElevenLabs originals, 1 take each (≈4.6k credits): s04 Sugar Plum (celesta, 72 bpm 2/4, beat map applied), music-box loop (exactly 90 bpm, mix starts at 1.64 s), s03/s05/s07 underscores. s06 atlas art now grows out of the stars (radial feathered reveal). Demo reels sent (not committed).
  Left: owner listens for drum hits (s01, s10) and the loop seam, checks downbeats in the tap tool, assembles `master-mix` from TREATMENT §04.
  Gotchas: Wikimedia returns 429 for original files from the cloud; standard `/transcoded/…/X.mp3.ogg` works. Recordings are not committed. If the loop is generated, re-run `tools/beats.js` on it and replace the s09 entry.

- **2026-11-17 · WP-03** — `app/js/fx/` (pure `(ctx,w,h,t,opts)` effects), `palette.js`, fonts bundled in `app/fonts/`; scenes s00 (pre-show), s01, s02, s04, s06,
  s09 (hold, seamless 12 s loop), s10 (+ `projectedStar` checkbox, family constellation from media file `family…`); s03/s05/s07/s08 are timed placeholders.
  Show panel: **Cut ⏭**, fps readout. `tools/flash-check.js` (in the smoke test) passes: worst 2 flashes/s (box faces), max jump 0.37.
  Gotcha: headless here caps at ~43 fps even on `main` (software compositor); render cost is 3–15 ms/frame avg (s10 worst 27 ms). **Check real fps on the iPad (WP-09).**
  Next: WP-04/WP-05 briefs; WP-08 replaces `storyPlaceholder(...)` entries in `scenes/index.js` and uses `env.from()` to place clips.
  Owner note (same session): **all light-show animation moves to the beat**. Each scene has `beats` + `beatGrid()`; tempos are placeholders.
  → The **WP-05 brief must deliver a beat map** per light-show scene (beat times → `beats.times`, plus re-timed `cues`); WP-08 underscores start cues on beats.
  Owner notes 2: motion felt forced → beat motion now flows (speed 1±0.35, soft accents). Stars + fireworks are now a **3D drone-show point swarm**
  (`fx/points3d.js`: s06 sky → Orion → Canis → Felis → lost star; s10 sparks → family/heart → "¡Feliz Navidad!"; `fx/fireworks3d.js`). Demo reels in `demo/` (not committed).
  Owner notes 3: **boxes stacked** (small on big; model `boxes[].z0`), zones `box1Side`/`box2Side` (front + left side lit; tops are slivers);
  **mega-tree** (`fx/megatree.js`, layered patterns); constellations get star-atlas figure art + nebula. Render cost is up (s10 ≈18–31 ms
  software raster): **if the iPad drops frames in WP-09, lower N in s06/s10, firework `count`, or mega-tree `rings`.** Saved Room-model edits keep old box positions.
  Owner notes 4: constellations use the **real Jamieson atlas engravings** (1822, PD; plates 24–26 from Commons) as tinted cards in the swarm's 3D view;
  star positions read off the plates (`fx/constellations.js`, `app/assets/atlas/`). Next: merge PR #6, then WP-05 (brief written) in a new session.
  Owner notes 5: s06 is a **rollercoaster**: rides (`fx/cosmos.js`: warp field, aurora, galaxy, comets, tree meteors) between calm pauses;
  dimmed engraved Spanish labels (`atlasLabel`). Rides are the costliest frames (software ≈30–55 ms): check on the iPad in WP-09.
  Owner notes 6: realistic stars (`fx/stars.js`: spectral colours, spikes, scintillation) everywhere; the **lost star's journey** is drawn:
  s03 escape (5-point → night star → sky), s06 rests in each constellation, s07 pot → carried → flies → 5-point (`scenes/star-story.js`).
  **WP-08 must keep this motion** and place Pooh/Connor on it (paths in star-story.js). Hub requirements in PLAN §2.

- **2026-11-17 · WP-10** — `docs/TREATMENT.md`: owner decisions (adult audience, 10–15 min → ≈12, tradition + Santa + constellations
  spine, both cameos tiny, Papá taps Continue), arcs, beat sheet with music licence/zones/cues, live-moment plan, cut list (→ ≈10 min).
  PLAN §4–6, PRD §04/§07, DESIGN_SYSTEM v1.1 (LCD black → `dusk` base, louder music with no impulsive sounds), ARCHITECTURE §07, WP-03 brief updated.
  Owner approved everything. s09 moved to WP-03. Next: WP-03 (light-show scenes); write WP-04/WP-05 briefs.
  Owner PR notes: no photos (one photo → closing constellation), pets talk, full Santa and sleigh, no "MS Paint" look → TREATMENT §09.
  Style test: owner liked Gandalf #4; the clip works on black; keep props (star) in code. Creator plan for WP-04.
  Gotcha: WP-04 and WP-05 still need briefs (copy `_TEMPLATE.md`, source everything from TREATMENT §03–§04).

- **2026-11-16 · Room model** (same session, owner's request). `stage-model.js` (metric stage + projector pinhole) generates the
  default zones; `model.html` shows projector/top/side views + fit; "Use in Mapper" pushes zones. Checked against the
  tripod-top photo. The model files are in `sw.js` `SHELL` (VERSION v2). New zones (e.g. box side faces) go in
  `layoutFromModel()`.

- **2026-11-16 · Stage survey** (done in the WP-02 session at the owner's request). The owner's room photos were measured
  → `docs/STAGE_SURVEY.md`; PLAN §1 and the `layout.js` defaults were updated. Main points: the tape values hold (tree 2.0 m,
  sideboard 0.79 m); the counter is off-axis at ≈3.1–3.4 m, so the star top is cropped (fix: box riser or smaller star); the sideboard front is out of the image.
  Photos are NOT committed (privacy). Next: owner tape-measures (survey §05). WP-10 should read survey §02–§03.

- **2026-11-16 · WP-10 brief** (written in the WP-02 session at the owner's request). New planning WP: show treatment
  (spine, arcs, beat sheet, live-star plan) + design system review, before the script and scene builds. WP-03, WP-04
  and WP-06 now wait on it. Run it as a docs-only conversation with the owner.

- **2026-11-16 · WP-02** — `media.js` (IndexedDB `christmas-mapping-media`/`files`: put/get/list/remove/objectUrl), panel
  "Media pack" (multi-file add, list + delete, storage used), `sw.js` cache-first shell + manifest/icons, `.gitignore`
  privacy guard. `master-mix` now drives the show clock (temporary music loader removed). Smoke test covers import,
  reload, delete and an offline reload. Gotcha: **bump `VERSION` in `sw.js`** on any app change, and add new files to
  `SHELL` (the smoke test fails otherwise). Not yet tested on the real iPad (Add to Home Screen + airplane mode).

- **2026-11-16 · WP-01** (built in the setup session at the owner's request). `audio.js` MasterClock (audio or silent clock,
  latency = `layout.audioOffsetMs`), `timeline.js` (scenes + holds), Show mode panel, sync test, 2 placeholder scenes
  with a hold at 0:15. Smoke test covers play, hold, continue and delay persistence. Gotchas: a hold stays active once
  reached until Continue; `jumpTo` releases holds before the target. Music loading is temporary until WP-02.

- **2026-11-16 · WP-00** — Docs (PRD, DESIGN_SYSTEM, ARCHITECTURE, AGENTS, CONTROL), Mapper v0 (calibrate/test/demo),
  smoke test, Pages workflow. Owner must merge PR #1 and enable Pages (Settings → Pages → Source: GitHub Actions).
  Decisions: the repo stays public and personal photos stay on the device; Orion = tabby, Gandalf = Russian Blue;
  the script is deferred.

## Open decisions / waiting on owner

- ✅ **Recommended package approved (owner, 2026-11-19):** ≈ 36,856 credits: WP-14a ≤ 25,452 · WP-14b ≤ 10,004 · WP-15 ≤ 1,400; ≈ 3,144 contingency inside the 40k. The AGENTS §06 cameo list now includes the public-domain characters.
- **ElevenLabs budget (owner, 2026-11-18):** 59,890 credits left. Up to **40,000** may go to new generations; keep **≈ 20,000 in reserve** for fixes once the projector arrives (~Nov 27, WP-09). The wider dog re-takes (≈ 14k) come out of the reserve, not the 40k. Owner to approve items from [WP-12-review-and-proposals](work-packages/WP-12-review-and-proposals.md) before anything is generated. Part B (owner request) proposes more public-domain characters (Nutcracker, Velveteen Rabbit, Gingerbread Man, Peter Rabbit, Piglet/Tigger, Cheshire Cat) plus *Twinkle Twinkle*: it **needs an AGENTS §06 rule change**, drafted in the proposal, not applied.
- ✅ Animation approach A chosen; style test passed (Gandalf #4, kling-2.5-turbo ≈2.1k credits per 5 s clip). Owner will buy **Creator** (121k/mo) for the character work. **Check the ElevenLabs credit balance**: ≈30 clips ≈ 45–65k credits on the cheaper video models (TREATMENT §09).
- ✅ Projector decided: HAPPRUN H1 (throw ratio 1.4) on the tripod at 3.5 m, head 1.45 m; buy Nov 27. See [STAGE_SURVEY §03e](STAGE_SURVEY.md).
- ✅ LCD-black design note: handled in DESIGN_SYSTEM §02 (`dusk` base, fade to starfield). Check the `dusk` value on the wall in WP-09.
- Tape-measure the remaining items in [STAGE_SURVEY §05](STAGE_SURVEY.md) (star size, counter height).
- ✅ PR #1 merged and GitHub Pages enabled: https://sampal66.github.io/Christmas-mapping/
- WP-08c ear tips: owner (2026-11-18) keeps the soft fade for now; wider-framed dog re-takes (Connor + Alaska idle/talk/lookup, 6 clips ≈ 14k credits) only if the fade doesn't read well on the real wall (WP-09).
- Reconnect the ElevenLabs connector with full permissions (from a PC). This blocks WP-04 and WP-05.
- More pet photos (full body, side view) for WP-04.
- Soundbar model (for WP-01 delay defaults; optional).
- WP-05: OK the drum kits in s01/s10 Jingle Bells (or swap s10 to a concert-band version); listen to the music-box loop seam.
