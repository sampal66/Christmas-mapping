# PRD — Christmas Mapping Show

> Product Requirements Document. **What** we are building and **why**. Living document: update it when a
> decision changes. Related: [DESIGN_SYSTEM](DESIGN_SYSTEM.md) · [ARCHITECTURE](ARCHITECTURE.md) ·
> [AGENTS](AGENTS.md) · [PLAN (timeline)](PLAN.md)

| | |
|---|---|
| **Status** | Closed — the show ran on 2026-12-24 ([final report](FINAL_REPORT_2026.md)) |
| **Show date** | December 24, 2026 (evening) |
| **Last updated** | 2026-11-18 |

---

## 01 · Product overview

| | |
|---|---|
| **Product name** | Christmas Mapping Show ("Show de Luces de Navidad") |
| **Tagline** | A hand-drawn Christmas light show on our own dining-room wall, for `{BABY}`'s first Christmas. |
| **Description** | A ~12-minute home projection-mapping show. A budget projector, driven by an iPad web app, paints light, colour and classic-style cartoon characters onto a white wall, a sideboard, gift boxes and a real Christmas tree. It is mostly a light show, with three short story beats starring the family's four pets, a few public-domain Disney cameos, Spanish narration, and a live finale where the real star goes on the tree. |

## 02 · Problem

Projection-mapping shows normally need expensive projectors, desktop software (MadMapper, Resolume) and
animation skills. The family wants a magical, personal Christmas moment using only:
- an iPad, a ~USD 60 projector and a soundbar they already have;
- AI help (Claude cloud sessions for code, ElevenLabs for voice, music and images);
- about 5 weeks of evenings, developed from a phone or iPad.

## 03 · Goal

Deliver a reliable, delightful, baby-safe show on Dec 24 that:
1. runs from **one tap** on the iPad, with a backup that also works;
2. looks like **classic hand-drawn Christmas animation** mapped precisely onto the real objects;
3. feels **personal**: the pets as characters, and a message for the baby's first Christmas;
4. can be **re-used** for future mapping projects (the Mapper app is generic, the show is content).

## 04 · Target users

| User | Need |
|---|---|
| **Operator** (Papá, on the iPad) | Calibrate quickly, press play, handle the live star moment, recover from mistakes without a laptop. |
| **Audience** (8–10 adults) | The show is made for them: be charmed for ≈12 minutes; big light, full music, but no sudden loud sounds. |
| **The baby** (≈3 months) | Guest of honour in the story and the live star moment; not the target audience. Never lit in the face. |
| **Future self** | Reuse the app and pipeline for other walls and occasions. |

> User need: *"I want to point a cheap projector at my wall, line it up from my iPad, tap play, and have my
> family watch our pets come alive around our Christmas tree."*

## 05 · Core features

### 5.1 Mapper app (iPad, Safari)
| ID | Feature | Priority | Status |
|---|---|---|---|
| M1 | Zones with per-zone corner-pin warping (wall, backdrop, sideboard front, gift boxes, tree, star, right-wall strip) | Must | ✅ v0 |
| M2 | Editable polygon outline (mask) for the tree; occlusion so light doesn't spill onto objects | Must | ✅ v0 |
| M3 | Calibrate / Test / Demo modes; arrow nudging; auto-save on the device; JSON export/import | Must | ✅ v0; ✅ guided calibration from the survey (corrections kept as offsets), show-night quick re-check (WP-09b) |
| M4 | Room-photo preview (photo stays on the device) | Should | ✅ v0 |
| M5 | **Show timeline** synced to one master audio track; play / pause / seek / restart | Must | ✅ WP-01; one-tap Start show + fullscreen WP-18 |
| M6 | **Audio-delay slider** to compensate Bluetooth soundbar lag (+ beep/flash sync test) | Must | ✅ WP-01 |
| M7 | **Hold points**: the show waits (looping) until the operator taps (live star moment) | Must | ✅ WP-01 |
| M8 | **Media pack**: load personal photos and narration from the iPad's Files app, stored locally | Must | ✅ WP-02 |
| M9 | Works offline once loaded (no Wi-Fi needed on show night) | Should | ✅ WP-02 |
| M10 | 1080p **MP4 export** of the calibrated show as a backup | Must | ⏳ |
| M11 | Pre-show idle loop | Should | ✅ WP-01 (starfield); behind closed theatre curtains since WP-13a |
| M12 | **Room model**: a spatial model of the real stage and projector that generates the default zones and checks projector fit | Should | ✅ stage survey; ✅ guided Setup (projector spot + tape survey, shadow/obstacle occluders, fit report: WP-09a) |

### 5.2 Show content
| ID | Feature | Priority | Status |
|---|---|---|---|
| C1 | 11 scenes (see §07 and [TREATMENT](TREATMENT.md)), ≈12 minutes (10–15), light show first | Must | ⏳ light-show scenes built (s00, s01, s02, s04, s06, s09, s10 visuals; WP-03); story scenes s03, s05, s07, s08 built with the pets acting on their SCRIPT cues + the s10 wave (WP-08), polished per owner notes: star-dust arrivals/exits, softly lit gift tower, short stride-matched Connor carry (WP-08c); s04 box chaos + s05 drone Mickey built, s01/s10 polished (WP-11); s06 pet star figures built (WP-11b); right wall strip has a job in every scene, theatre curtains open at s01 and close after the s10 title, perf valves ready (WP-13a); gift tower dressed as a snowy cottage in the story scenes + the cow over the moon in s06 (WP-13b). WP-17: the tree has a build → peak → breath arc in every light-show scene (s04 included), fills the calibrated mask, and breathes softly in the story scenes. WP-23: the tree spills into the room in s02 (drip sparks + light hops to the boxes, 12 orbiting baubles + light ribbons wrapping the boxes on the drop, a flock of light doves in the spiral, baubles home + snowflake rings at the star-glow, star inhale, room wash); s01/s02 side walls (frosted window, fairy-light curtain); s01 boxes breathe awake, first snow settles. WP-25: s10 fireworks round 2 (palm, kamuro, dahlia, pistil, horsetail, star + snowflake pattern shells; ground mines, gold waterfall, smoke haze; burst colours on boxes, tree and side wall; sleigh-trail snow settles on the boxes; the whole room lights for one bar on the last "¡Feliz Navidad!"). WP-24a: s04 bows untie and fly off as stars on the pops (the lids are gone), a toy tower stacks before the restart, the Nutcracker and the Gingerbread Man cross paths and bow; s03 star zig-zags round the room; s05 searching spotlight + projector beam to Mickey's screen; side walls: s03 garland swag, s04 toy shelf. WP-24b: s06 the swarm gathers into the Great Bear (Ursa Major, engraved figure drawn in code), which tips and pours stardust onto the cottage roof, then the night's constellations link up with it (the cow over the moon is gone); s07 honey-light drips behind Pooh's balloon, the cats lean and watch the star; s08 lullaby mobile over the cottage, softer windows, Orion yawns, the door shut and lit; s09 a soft ring of light rises up the tree (fading before the topper) during the hold; side walls: s06 telescope + meteors, s07 icicle lights, s08 candle row, s09 arrow of stars to the tree |
| C2 | 4 pet characters in classic hand-drawn style (Connor, Alaska, Orion, Gandalf) | Must | ✅ clips made: s04 rummaging (WP-04) + 27 story clips (idle/talk/look-up per pet, actions, waves) and Alaska's tail (WP-04b); s06 star figures (WP-11b). Story clips placed on the stage (WP-08, `scenes/stage.js`); ear tips cut by the clips' top edge now fade softly (WP-08c; wider dog re-takes await the owner's OK for credits). WP-14a: look-loops so no pet is ever a still picture, Connor's peek, Gandalf's anticipation, Orion's yawn, and s10 Orion speaks with the pets still on stage. WP-16: every pet and guest has its own space (slots laid out from each clip's widest reach; Alaska no longer stands behind Connor's tail). WP-20: the cats and guests stand in the cottage's windows and door (the tower top is no longer crowded). WP-16b: clips keyed on the GPU, once per video frame, at their drawn size (the s03 frame-rate drop on the wall; iPad check left) |
| C3 | Public-domain cameos: *Steamboat Willie* Mickey (1928), E.H. Shepard-style Pooh, and the AGENTS §06 public-domain characters | Should | ✅ Mickey (1928 design) in s05 as a cartoon on an old film screen, drawn in code (WP-21; was a star swarm, WP-11; no clip: the provider blocked it); Shepard-style Pooh clip `s07-pooh-float` (WP-04b), placed in s07 with the star in his pot (WP-08); hold loop while he speaks and a wave goodbye (WP-14a). Santa's close swoop and goodnight wave in s10 (WP-14a). WP-14b: the Nutcracker marches out of box 2 and the Gingerbread Man runs off box 1 (s04), the Velveteen Rabbit sits on the gift tower (s08), and a small rabbit in a blue jacket waves with the pets (s10, never named) |
| C4 | Spanish narration: bright, warm storyteller, neutral Latin American accent, plus pet character voices; ≈3 min of speech in total | Must | 🔵 WP-06: script approved ([SCRIPT.md](SCRIPT.md)); 6 voices cast, all lines generated; take A picked (owner); WP-08b: every line placed on its cue in `master-mix.m4a` |
| C5 | Instrumental public-domain Christmas music, plus original stingers and effects | Must | 🟡 WP-05: every music cue sourced (PD USAF Band recordings + ElevenLabs originals, assets/CREDITS.md); WP-08b: `master-mix.m4a` rendered (music + 46 voice lines + sfx) and handed over; WP-17b: 8 firework sounds generated and placed per shell (SCRIPT §06), s10 preview rendered and checked under the music bar by bar; owner listening check, then a full re-render |
| C6 | Tender first-Christmas message from Papá and Mamá; no photos on screen, but one family photo becomes the closing constellation (processed on device) | Must | ⏳ s08 built (WP-08); closing **star-swarm family portrait** in s10 (~4,900 lights from one family photo, owner chose to commit the points; the photo is not in the repo); message audio → WP-08b mix |
| C7 | Live finale: real star placed with the baby, tree lights plugged in, big closing | Must | ⏳ s10 pets' wave built (WP-08); on-wall rehearsal → WP-09 |

### 5.3 Out of scope
- Commercial use or public performances.
- Copyrighted characters or music (modern Disney designs, Paddington, *Rudolph*, *Frosty*, *Sleigh Ride*…).
- Smart-plug or DMX automation (the tree lights are plugged in by hand).
- Multi-projector setups.

## 06 · Constraints and non-functional requirements

| Area | Requirement |
|---|---|
| **Hardware** | HAPPRUN H1 (native 1080p, ~300 ANSI lumens) at ~3.5 m; iPad Air 5 (M1, iPadOS 27) via USB-C → HDMI; Samsung soundbar over Bluetooth. |
| **Budget** | Projector ≤ USD 100 (target ~USD 60) + adapter ~USD 15. ElevenLabs Standard plan; small top-ups only. |
| **Performance** | 60 fps target, never below 30 fps on the iPad Air 5 during the show. |
| **Reliability** | The show must survive a browser reload (calibration persists) and has an MP4 fallback. |
| **Safety (baby + dog)** | No flashes faster than 3 per second; no sudden loud sounds; moderate master volume; soft, fading fireworks (s10: real, balanced firework sounds allowed, owner 2026-12-06). |
| **Privacy** | The repo is public: no baby name, family photos or personal audio in git. Placeholder `{BABY}`. |
| **Legal** | Only original, public-domain, or properly licensed assets. |
| **Language** | Narration in Spanish; everything else (code, docs, UI) in English. |

## 07 · Show structure (summary)

> *On `{BABY}`'s first Christmas Eve, Gandalf bats the star into the night sky. By tradition the youngest places it,
> and its light guides Santa, so the four pets chase it through the constellations to bring it home in time.*

| # | Scene | Type |
|---|---|---|
| 0 | Pre-show behind closed theatre curtains (open at s01, close after the s10 title) | loop |
| 1 | La pared despierta: the wall wakes up | light + narration |
| 2 | El árbol cobra vida: the tree comes alive (*Carol of the Bells*) | light show |
| 3 | La estrella se escapa: Gandalf bats the star into the sky | story |
| 4 | Cajas mágicas: the boxes open (*Nutcracker*), but no star | light show |
| 5 | ¿Dónde está la estrella?: Connor's fright; Mickey's clue | story |
| 6 | Constelaciones: the wall becomes the sky (*Waltz of the Flowers*) | light show |
| 7 | El tarro de miel: Pooh's honey pot; Connor carries the star home | story |
| 8 | Para ti: first-Christmas message (no photos) | tender |
| 9 | La estrella de verdad: **live** real star + tree lights; 15 s countdown (tree charges base → tip), then goes on by itself (option: wait for Continue) | hold point |
| 10 | Gran final: Santa's sleigh, soft fireworks, goodbye; one family photo as a constellation | light show |

Target ≈12 min (agreed range 10–15). The beat sheet, live-moment plan and cut list are in
[TREATMENT.md](TREATMENT.md); timings in [PLAN.md §6](PLAN.md). The full script is in [SCRIPT.md](SCRIPT.md).

## 08 · Success metrics

- ✅ Calibration on the real wall takes **< 15 minutes**, and alignment error is within ~1 cm at the zone edges.
- ✅ Full run-through with **zero crashes** on 3 consecutive rehearsals.
- ✅ Audio and visuals in sync within **±50 ms** after the delay calibration.
- ✅ ElevenLabs spend stays inside the plan plus at most one small top-up.
- Before each owner scene review, `tools/precheck.js` passes (no console errors, missing clips, flash failures or
  timing mismatches; WP-12).
- ❤️ The family watches to the end, the baby isn't startled, and someone asks to see it again.

## 09 · Risks

| Risk | Mitigation |
|---|---|
| iPad can't output true 16:9 full screen | Stage Manager external display; MP4 fallback played full screen. |
| Bluetooth audio lag | Delay slider (M6); wired option as backup. |
| AI-generated character consistency | Model sheets first; code-animated cut-outs; video only for short actions. |
| Credits run out | Public-domain music; short narration; prioritise must-have scenes. |
| Projector arrives late / defective | Develop and test on the TV and in photo preview; Amazon return window. |
| Tree too bright or green | Tree lights off until the finale; the flocked tips take colour well. |

## Changelog
- **2026-12-25** — Status: project closed after the show; see FINAL_REPORT_2026.md.
- **2026-12-20** — s09: 15 s auto countdown with the tree charging, no Continue needed (owner).
- **2026-12-09** — WP-24b: C1 status (s06 Great Bear, s06–s09 room touches and side walls).
- **2026-12-08** — WP-24a: C1 status (s04 bows, s03–s05 room touches and side walls); rabbit clips deleted.
- **2026-12-08** — WP-25: C1 status (s10 fireworks round 2 + room-wide finale).
- **2026-12-08** — WP-23: C1 status (the tree spills into the room; s01/s02 side walls).
- **2026-12-08** — WP-16b: C2 status (clip keying on the GPU for the story-scene frame rate).
- **2026-12-06** — WP-17b: C5 firework sounds generated (8, ≈ 69 credits); mix renders them under the music; re-render + listening check left.
- **2026-12-06** — WP-19: C1 wall fixes (round points of light, s04 lid, darker sky); pre-check on the real layout.
- **2026-12-06** — WP-21: C3 Mickey redrawn as a 1928 film cartoon.
- **2026-12-06** — WP-18: M5 one-tap Start show.
- **2026-12-06** — Safety: balanced firework sounds allowed in the s10 finale (owner decision).
- **2026-12-06** — WP-09b: M3 status (guided calibration, quick re-check).
- **2026-11-22** — WP-09a: M12 status (guided Setup on the Room model page).
- **2026-12-06** — WP-17: C1 status (tree light show arc, no dark tree).
- **2026-12-06** — WP-20: C2 status (pets in the box windows and door).
- **2026-11-20** — WP-16: C2 status (pet spacing: no character overlaps another).
- **2026-11-19** — WP-13b: C1 status (story-scene cottage, s06 cow over the moon).
- **2026-11-19** — WP-14b: C3 status (four public-domain characters).
- **2026-11-19** — WP-14a: C2/C3 status (story clips round 2).
- **2026-11-19** — WP-13a: M11/C1 status, §07 pre-show row (right-wall strip in every scene, theatre curtains, perf valves).
- **2026-11-18** — WP-12: show pre-check added to the success metrics (§08).
- **2026-11-18** — WP-08b: master mix rendered (C5).
- **2026-11-18** — WP-08c: C1/C2 status (story polish: ear fade, star dust, lit tower, short carry).
- **2026-11-18** — WP-08/08b session: C6 family portrait; pets as star-swarm portraits (s06).
- **2026-11-18** — WP-08: C1/C2/C3/C6/C7 status (story scenes built, pets placed, s10 wave, cut-out family photo).
- **2026-11-18** — WP-04b: C2/C3 status (story clips, Pooh clip, no Mickey clip).
- **2026-11-18** — WP-04: C2/C3 status (model sheets, clip layer, s04 clips; WP-04b).
- **2026-11-17** — WP-11b: C1/C2 status (s06 pet star figures).
- **2026-11-17** — WP-11: C1/C3 status (s04 box chaos, s05 star Mickey; WP-11b for s06 pet figures).
- **2026-11-17** — WP-06: C4 script drafted in SCRIPT.md.
- **2026-11-17** — WP-05: C5 status (music sourced, beat maps applied to s01, s02, s06, s09, s10).
- **2026-11-17** — WP-03: C1 progress (effects library + seven light-show scenes built; story scenes are placeholders).
- **2026-11-17** — WP-10 owner notes: C4 pet voices, C6 photo → constellation, no photos on screen.
- **2026-11-17** — WP-10: §04 audience is the adults; §07 new scene titles and logline from TREATMENT; C1/C4 targets.
- **2026-11-16** — M12 room model added and done (stage survey session).
- **2026-11-16** — M8, M9 done (WP-02).
- **2026-11-16** — M5, M6, M7, M11 done (WP-01).
- **2026-11-16** — v1 created from the agreed plan (pets cast, HAPPRUN, measured room, live star finale).
