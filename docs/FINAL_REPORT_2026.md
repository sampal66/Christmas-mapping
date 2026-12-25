# Final Report — Christmas Mapping Show 2026

> Close-out report of the 2026 show, written for whoever builds the **2027 version** (owner, or a Claude session). It covers
> what we made, how, with which providers and at what cost, what went wrong, what we learnt, and how to start again.
> Read this first next year, then [CONTROL.md](CONTROL.md) (the full board and handoff log) only where you need detail.

| | |
|---|---|
| **Status** | Project closed. The show ran on Christmas Eve, 2026-12-24, and was a success (owner, 2026-12-25). |
| **Built** | 2026-11-16 → 2026-12-21: 36 days, 42 pull requests, ≈ 165 commits, ≈ 30 work packages |
| **Live app** | https://sampal66.github.io/Christmas-mapping/ (stays up; last show build `sw.js` v53) |
| **Report written** | 2026-12-25, from the repo's docs, handoff log and git history |

**Fill-in fields.** Items marked ✍️ are things the repo can't know, such as what you actually paid. Fill them in while
you still remember. The show-night notes in §02 came from the owner on 2026-12-25.

---

## 01 · Summary

A ≈ 12-minute home projection-mapping show on the dining-room wall for `{BABY}`'s first Christmas. A budget 1080p projector,
driven by an iPad web app, painted light, a night sky, fireworks and cartoon versions of our four pets (Connor, Alaska,
Orion, Gandalf) onto a white wall, two white gift boxes, a side wall and the real Christmas tree. The narration was in
Spanish (neutral Latin American, "Disney dub" style). The story: Gandalf bats the star off the tree; the pets chase it
through the constellations and bring it home; then, live, the real star goes on the tree and the finale lights the room.

Almost everything was made by AI agents directed from an iPad or phone: **Claude** (code, docs, scripts, the master mix,
orchestration) and **ElevenLabs** (voices, music, sound effects, character art and animation). The owner decided,
reviewed and tested on the real wall.

**What made it work**
- One self-contained web app ("Mapper"): no build step, no dependencies, works offline, runs from one tap.
- Light-show scenes drawn in code (cheap, editable, exact on the beat); AI video only for short character acting.
- Strict session discipline: one work package (WP) per Claude session, with a written brief and a handoff log.
- An automatic pre-check (`tools/precheck.js`) that plays the whole show headless before every owner review.
- Hard safety rules from day one (baby and a noise-sensitive dog in the audience): ≤ 3 flashes/s, no loud bangs.

**What to fix next year:** start earlier, put the projector on the wall in week 1, set the credit budget before
generating anything, and test on the iPad, not only in headless Chromium.

## 02 · Show night (owner, 2026-12-25)

| | |
|---|---|
| Date | 2026-12-24 |
| Audience | 10 people (planned 8–10 adults), plus `{BABY}` and the pets |
| Did it run start to finish? | **Yes** |
| Real star moment (15 s auto countdown) | **Worked** |
| Frame rate | Stable (no freeze at s02 → s03) |
| Volume | iPad at **max**, Samsung soundbar at **36** (use as the starting point next year) |
| Perf valves used (`?perf=…`) | Unknown |
| Best moments | **The stars and the ending** |
| What went wrong | The mapping was a little off the real wall and gift boxes in the final projection, after Safari changed from normal view to fullscreen. Small, but noticeable to the owner. Cause and fix: §06.1 (10) |
| Baby and dog OK with the sound? | **Yes** |

## 03 · What we built

### 3.1 The show (11:57 + the live hold)

| # | Scene | Type | Music | Highlights |
|---|---|---|---|---|
| s00 | Pre-show | idle loop | music-box *O Tannenbaum* (ElevenLabs) | starfield behind closed theatre curtains |
| s01 | La pared despierta | light + narration | *O Christmas Tree*, USAF Airmen of Note | curtains open; edge comets; drone snowflake |
| s02 | El árbol cobra vida | light show | *Carol of the Bells*, USAF Band of the Rockies | mega-tree patterns; the tree spills baubles, ribbons and doves into the room |
| s03 | La estrella se escapa | story | ElevenLabs underscore | pets decorate; Gandalf bats the star; it zig-zags round the room and escapes |
| s04 | Cajas mágicas | light show | ElevenLabs "box chaos" | box bows untie; 20 toys tossed; pets peek; Nutcracker and Gingerbread Man |
| s05 | ¿Dónde está la estrella? | story | ElevenLabs underscore | Connor hides; 1928-style Mickey on an old film screen gives the clue |
| s06 | Constelaciones | light show | *Waltz of the Flowers*, USAF Concert Band | Jamieson/*Urania's Mirror* atlas art; pets as star-swarm portraits; Great Bear |
| s07 | El tarro de miel | story | ElevenLabs underscore | Shepard-style Pooh with the honey pot; Connor carries the star home |
| s08 | Para ti | tender | *Silent Nights*, USAF Band of the Rockies | the first-Christmas message (no photos) |
| s09 | La estrella de verdad | **live hold** | celesta *Twinkle Twinkle* (ElevenLabs) | 15 s countdown, the tree charges base → tip, then goes on by itself |
| s10 | Gran final | light show | *Jingle Bells*, USAF Starlifter | Santa's sleigh; pets wave; 3D fireworks with real, balanced sound; family portrait in ≈ 4,900 lights |

Full story, beats and cues: [TREATMENT.md](TREATMENT.md) · script and voice ids: [SCRIPT.md](SCRIPT.md).

### 3.2 The Mapper app (reusable)

- **Zones** with corner-pin warping (CSS `matrix3d` per canvas) and polygon masks: wall, backdrop, star, tree, two
  gift boxes (front + side as one object), right-wall strip, plus occluder zones (tree and star shadows).
- **Room model + guided setup** (`model.html`, `stage-model.js`, `survey.js`, `setup-view.js`): a metric model of the room
  and projector picks the projector spot, predicts shadows and generates default zones. **Guided calibration**
  (`guided.js`) then walks the wall zone by zone; hand corrections are kept as offsets over the model.
  **Quick re-check** on show night takes about 1 minute.
- **Show engine**: one master audio track drives the clock (`audio.js`), with a scene timeline and hold points
  (`timeline.js`), an audio-delay slider and beep/flash sync test for the Bluetooth soundbar, a music watchdog, Cut ⏭,
  a seek bar with scene ticks, and one-tap **Start show** (play + fullscreen).
- **Media pack** (`media.js`, IndexedDB): personal files (master mix, family photo) live only on the iPad, never in git.
- **Offline**: a service worker pre-caches the app and the 44 clips (≈ 25 MB). After one visit on Wi-Fi it runs with no internet.
- **Effects library** (`app/js/fx/`, 29 modules): mega-tree, 3D drone-swarm points, fireworks, constellations, star
  swarms and portraits, toys, bows, curtains, spills, side-wall strip, title cards, clip layer.
- **Clip layer** (`fx/clips.js`): "stacked alpha" MP4s (colour on top, matte below) keyed on the GPU into transparent
  frames, kept in step with show time; drawn only once a real frame exists (Safari fix).

### 3.3 Tools (`tools/`, Node + Playwright, run in the cloud)

| Tool | Purpose |
|---|---|
| `smoke-test.js` | Serves the app, drives every mode headless, fails on any console error; includes the flash check |
| `precheck.js` | Plays the whole show headless (≈ 3 min): assembly, script ↔ picture, placement, overlaps, frozen pets, timeline, safety, render cost + one contact sheet per scene |
| `flash-check.js` | Enforces ≤ 3 flashes/s and the max brightness jump |
| `master-mix.js` | Renders `master-mix.m4a` (music + 46 voice lines + sfx), −16 LUFS, −1.5 dBTP |
| `beats.js` | Beat maps from the music (auto + tap tool in `beats.html`) |
| `clip-prep.sh`, `clip-alpha.js` | Turns generated videos into stacked-alpha MP4s (flood-filled matte) |
| `portrait.js`, `portrait-core.js` | Turns cartoon art or a photo into star-swarm points |
| `story-cost.js`, `show-table.js` | Render cost per story scene; show table |

Size: ≈ 11,600 lines of app JS (17 scene files, 29 effect modules) + ≈ 2,100 lines of tools.

## 04 · Providers and tools

| Provider / tool | Used for | Plan / cost | Verdict for 2027 |
|---|---|---|---|
| **Claude** (Claude Code cloud sessions, from iPad/phone) | All code, docs, scripts, master mix, research, orchestration of ElevenLabs | ✍️ subscription: ____ | Keep. The WP-per-session method worked well (§07) |
| **ElevenLabs** (via the MCP connector) | 6 custom Spanish voices (`eleven_v4`, voice design `eleven_ttv_v3`); Music v2.5; Sound Effects v2/v3; images (gpt-image-2.5-sunburst); video (kling-2.5-turbo image-to-video) | Standard → upgraded to **Creator (121k credits/mo)** for the character work. ✍️ paid: ____ | Keep, but budget credits up front (§05) |
| **Wikimedia Commons** | Public-domain music (US Air Force Band recordings, US government works) and atlas plates (Jamieson 1822, Hall's *Urania's Mirror* 1824) | free | Excellent source of PD Christmas music |
| **Google Fonts** (via `@fontsource`) | Mountains of Christmas (Apache 2.0), Playfair Display (OFL) | free | Keep |
| **GitHub** + **GitHub Pages** | Repo (public), PRs, hosting the app from `main` via Actions | free | Keep. The repo stayed public; privacy held through `{BABY}` + media pack |
| **Playwright + Chromium** (pre-installed in the cloud) | Smoke test, pre-check, screenshots, headless frame capture | free | Keep, but remember headless ≠ iPad Safari (§06.1) |
| **ffmpeg** (cloud) | Clip prep, mix rendering, contact sheets, demo reels | free | Keep |
| **Firecrawl / web search** | Hardware research, PD source checks | included | As needed |
| **Hardware** | HAPPRUN H1 projector (native 1080p, throw 1.4, ~300 ANSI lm), tripod at 3.5 m; iPad Air 5 (M1) via USB-C → HDMI hub with charging pass-through; Samsung soundbar over Bluetooth; TV for early tests; 2 white cardboard gift boxes ([BOX_SPECS](BOX_SPECS.md)) | ✍️ see §05 | Projector was fine for one wall; a brighter one would help the side wall and the tree |

All third-party assets and their licences: [assets/CREDITS.md](../assets/CREDITS.md).

## 05 · Costs

### 5.1 Money ✍️

| Item | Planned | Actual ✍️ |
|---|---|---|
| HAPPRUN H1 projector (Black Friday) | ≈ USD 60 (cap USD 100) | ____ |
| USB-C → HDMI hub (DP Alt Mode, charging pass-through) | USD 15–40 | ____ |
| Tripod | — | ____ |
| Gift boxes, flat white paint | ≈ 0 | ____ |
| ElevenLabs: Standard plan + Creator upgrade (months) | Standard + "small top-ups only" | ____ |
| Claude subscription (share for this project) | — | ____ |
| Real star (25 cm, spiral holder) | — | ____ |
| **Total** | | ____ |

### 5.2 ElevenLabs credits (from the handoff log; ≈ = estimates recorded at the time)

| Work package | What | Credits |
|---|---|---|
| WP-05 | 4 original music pieces (s04 Sugar Plum, music-box loop, 3 underscores), 1 take each | ≈ 4,600 |
| WP-06 | 46 narration and pet lines, 2 takes each | ≈ 9,100 |
| WP-06 | 13 sound effects | ≈ 1,300 |
| WP-06 | s04 box-chaos music, s09 bell loop, 4 box-search sfx | ≈ 1,700 |
| WP-10 | Style test (Gandalf, 1 kling clip) | ≈ 2,100 |
| WP-04 | Model sheets (4 takes × 3 pets) + 4 s04 rummaging clips | ≈ 15,900 |
| WP-04b | 28 story clips + start frames (≈ 2.3k of it blocked image runs) | ≈ 68,400 |
| WP-04b follow-up | Mickey re-tests (blocked on gpt-image and FLUX) | ≈ 1,100 |
| WP-14a | 11 clips: look-loops, Pooh hold/wave, Connor peek, Santa swoop/goodnight… | 25,452 |
| WP-14b | 4 public-domain characters (2 later cut from the show) | 10,006 |
| WP-15 | Twinkle Twinkle, march, hop, Santa voice + line | 669 |
| WP-17b | 8 firework sounds, 1 take each | ≈ 69 |
| **Total** | | **≈ 140,000** |

Balance trail: 125,959 credits had to last the project after the Creator upgrade (2026-11-18) → 59,890 after WP-04b →
34,438 after WP-14a → ≈ 24,432 after WP-14b → **23,765 left** after WP-15 (2026-11-20). Almost nothing was generated after
that: everything from WP-16 to the end (≈ 20 work packages) was **0 credits**, done in code.

**Where the credits went:** ≈ 75 % on character video (kling ≈ 2,121 credits per 5 s clip, 4,242 per 10 s). Voices,
music and sound together came to ≈ 17k. Two clips (Velveteen Rabbit, Peter-Rabbit-style rabbit) were generated and then
cut from the show: ≈ 5k wasted.

### 5.3 Time

| Phase | Dates | Work packages |
|---|---|---|
| Plan, Mapper v0, timeline, media/offline, treatment | Nov 16–17 | WP-00, 01, 02, 10 |
| Light-show scenes, music, script and voices, character pipeline | Nov 17–18 | WP-03, 05, 06, 11/11b/11c, 04, 04b |
| Story scenes, master mix, polish, pre-check | Nov 18–19 | WP-08, 08b, 08c, 12 |
| Round 2: clips, PD characters, audio, side wall, cottage, spacing | Nov 19–20 | WP-13a/b, 14a/b, 15, 16 |
| **Projector arrives, first wall test** | Nov 21–22 | WP-09a (room survey) |
| Guided calibration; owner's 12 wall notes → 8 WPs | Dec 6 | WP-09b, 17, 17b, 18, 19, 20, 21, 22, 09 |
| Owner fixes + a 5-session improvement chain | Dec 8–9 | FIX-12-08, WP-16b, 23, 25, 24a, 24b |
| Show-week fixes (iPad freeze at s02 → s03, real star auto-continue) | Dec 20 | PRs #41, #42 |

Most of the content was done in the first 5 days. The real gains in quality came after the wall tests (Nov 21 and Dec 6):
the wall showed problems the headless tools could not.

## 06 · Lessons learnt

### 6.1 Technical

1. **Headless Chromium is not iPad Safari.** It hid every real performance problem: s03 at 21–22 fps on the wall,
   "frozen" Connor, and the s02 → s03 freeze (music stopped, then later picture frozen with music playing). Root causes
   were Safari-specific: `drawImage(video)` can block the main thread when a clip has no decoded frame; 5–6 clips keyed
   on the CPU at once drift and re-seek. **Test on the iPad every week**, read the in-app perf label (fps,
   `longest stall`, `music restarted`), and keep the `?perf=` valves.
2. **Safari quirks we hit:** `<video>` won't play from service-worker cache hits (load clips as blobs); `preload` and
   canvas `filter` support vary (GPU keying self-tests and falls back to CPU); a home-screen icon can't go fullscreen
   (use a Safari tab); the Files picker greyed out `.m4a` when the input had an `accept` filter.
3. **Make the render loop impossible to kill**: request the next frame whatever the current one does. One uncaught error
   used to freeze the picture for good while the audio played on.
4. **AI video needs a transparency plan.** `'screen'` blending left black boxes on the wall. Stacked alpha (colour + matte
   in one H.264 file) works everywhere. Idea for 2027 (unverified): Safari plays HEVC with alpha, which could replace the
   keying step on the iPad.
5. **Frame the characters wider than you think.** Generated clips cut ear tips at the top edge (fixed with a soft fade).
   Each pet has **one true size** across all clips; the `FRAME`/`REACH` tables must be re-measured whenever a clip changes.
6. **Light shows in code, characters in video.** Code effects cost 0 credits, sit exactly on the beat, and could be
   reworked endlessly after wall tests. Every late improvement round was 0 credits.
7. **One master mix, rendered in the cloud** (`master-mix.m4a`, −16 LUFS, limiter after loudnorm) is simpler and safer
   than playing many files on the iPad. Keep the sources' ids; a re-render must pull them again.
8. **Room geometry first.** The room model and tape survey caught real problems before show night: the tree's shadow
   covered the dogs' floor, the star landed on the topper's shadow, the painting had to come down. Projector: keystone
   **off**, focus on the gold topper, the app does all geometry.
9. **Gotchas worth remembering:** never glob-expand into an ffmpeg command (it overwrote clips once); Commons returns 429
   for original files from the cloud (use its transcodes, retry with backoff); bump `sw.js` `VERSION` on every app change
   or the iPad keeps the old copy.

10. **Calibrate in the same view the show plays in.** On show night the mapping sat slightly off the wall and boxes
    after Safari went from normal view to fullscreen. Likely cause, from the code: with *Fill screen* on, the stage is
    stretched to the Safari window (`fitStage()` in `app/js/main.js`, `scale = innerWidth / STAGE_W`,
    `scaleY = innerHeight / STAGE_H`). Fullscreen hides Safari's bars, so the window gets taller and every zone moves a
    little on the wall. **2027 fix:** (a) on show night, go fullscreen first and then do the quick re-check; (b) in code,
    fit the stage to the screen size instead of the window, or save the window size with the calibration and warn
    when it differs at show time.

### 6.2 AI content (ElevenLabs)

1. **Credits were the binding constraint**, not time or code. We upgraded mid-project and then rationed. Next year:
   decide the whole budget **before** the first generation, keep ≈ 20 % in reserve for fixes after the wall test.
2. **Pick takes, don't re-roll.** 1–2 takes with the owner choosing worked; 4 takes multiplies the cost (fireworks:
   911 credits for 4 variations vs ≈ 69 for 1).
3. **Content filters block things you are allowed to do.** Mickey (public-domain 1928 design) was blocked on both image
   models, even with the PD explanation; we drew him in code instead. A voice description containing "kid" is blocked:
   describe an adult actor doing a cartoon voice. "Rump wiggles" was blocked on kling.
4. **Connector limits:** no file upload (start images were committed to the repo and attached by URL); the usage
   endpoint couldn't read the balance (the owner read it on the site); kling start frames are text-only; 10 s clips need
   the estimate → update node → run workaround; a wired reference image more than doubles the gpt-image cost.
5. **Take order trap:** listings are newest-first, so "take A" is the earlier-created generation. Map voice nodes by
   prompt text.
6. **Accent control:** neutral Latin American Spanish needed an explicit tag (`[neutral Mexican Spanish accent]`) on
   every line, never Castilian.
7. **Public-domain music is plentiful:** US Air Force Band recordings on Commons covered 5 scenes for free. Check each one
   for drum/cymbal hits (dog and baby rule).

### 6.3 Process

1. **One work package per session** with a self-contained brief, a narrow reading list and a ≤ 5-line handoff kept
   sessions small and let the owner direct everything from a phone. The handoff log in CONTROL.md is the project's memory.
2. **The pre-check before every owner review** (report + contact sheets) caught frozen pets, lines spoken after a
   character left, and safety breaches, and saved review rounds.
3. **Owner reviews from snapshots and short clips** (before/after stills, contact sheets) worked better than "open the
   app and look".
4. **Combined review PRs** (one session building several approved WPs in order) were efficient once the owner had a
   clear list of notes (Dec 6: 12 wall notes → 8 WPs in one go).
5. **Batch owner decisions.** Review documents with options (REVIEW-2026-12-08: "pick one per row", ★ = recommended)
   got fast, clear answers.
6. **Not delivered: the MP4 backup (M10, WP-07).** It was a "Must" but never got a brief; the show relied on the app
   alone. It worked, but build the backup earlier next year.
7. **Privacy by design held:** `{BABY}` everywhere, personal audio and photos only in the on-device media pack, the
   family portrait committed only as anonymous star points.

## 07 · Processes that worked (reuse as is)

- **Board + briefs:** [CONTROL.md](CONTROL.md) board, `docs/work-packages/_TEMPLATE.md`, kickoff prompt in CONTROL.md.
- **Rules for agents:** [AGENTS.md](AGENTS.md) (privacy, copyright, safety, credits policy, Definition of Done).
- **Before every PR:** `node tools/smoke-test.js`; before every owner scene review: `node tools/precheck.js [--mix file]`.
- **Credits:** confirm with the owner before music, video, or any batch over ~2 minutes of audio; default takes; never
  re-run to retry.
- **Wall loop:** wall test → photo notes from the owner → planning session turns notes into WPs → build → snapshots →
  merge → next wall test.
- **Show night:** [REHEARSAL.md](REHEARSAL.md) checklist (room, projector focus/keystone, iPad offline, 1-minute re-check,
  sound level and sync test, Start show).

## 08 · Starting the 2027 version

### 8.1 What carries over

| Reuse as is | Reuse with changes | Content of 2026 only |
|---|---|---|
| Mapper app (zones, warping, masks, guided calibration, room model, offline, media pack) | Room model numbers (re-survey if the room, tree or projector spot changes) | Story, script, voices, master mix |
| Show engine (clock, timeline, holds, auto-continue, sync test, watchdog) | Pet clips (the pets are a year older; style can be reused via the model sheets) | Scene files `s01`–`s10` (keep as examples) |
| Effects library, safety checks, smoke test, pre-check, master-mix tool | Gift-box layout (BOX_SPECS) | The first-Christmas message (s08) |
| Docs structure, AGENTS rules, WP method, REHEARSAL checklist | Music beat maps (only if a track is reused) | |

### 8.2 Recommended timeline

| When | Do |
|---|---|
| **September** | Decide the theme and story (TREATMENT), the audience, the length. Set the credit **and money** budget. |
| **Early October** | Set up the room: projector on the tripod, room model + survey + guided calibration. First wall test with the 2026 show. |
| **October** | Script → voices → character art and clips (budgeted). Light-show scenes in code alongside. |
| **Early November** | First full run on the wall. Owner wall notes → WPs. Build the **MP4 backup**. |
| **Late Nov–mid Dec** | Polish rounds, each with pre-check + an iPad fps check. Freeze content by Dec 15. |
| **Dec 15–23** | Rehearsals only (REHEARSAL.md), 3 clean runs in a row. Fixes only for real problems. |

### 8.3 Ideas for 2027

- Calibration tied to the show view (§06.1, 10): the first code fix to make in 2027.
- `{BABY}` will be about 15 months old: a bigger role in the live moment (a button or prop?), still never lit in the face.
- A brighter projector or a second projector for the side wall (currently out of scope: single projector).
- A smart plug for the tree lights at the real-star moment (DMX/smart plugs were out of scope in 2026).
- HEVC-with-alpha clips on Safari (skip the keying), and `requestVideoFrameCallback` for clip timing.
- The MP4 export (WP-07) for a backup and to share the show with family who couldn't come.
- Re-use: reprise moments from 2026 as a "last year" callback.

### 8.4 Kickoff prompt for the first 2027 session

```
Christmas Mapping 2027. Read CLAUDE.md, then docs/FINAL_REPORT_2026.md (all of it) and docs/CONTROL.md (board only).
This is a planning session (like WP-00): propose the 2027 scope, budget and timeline per FINAL_REPORT §08, write the
first work-package briefs, and reset the CONTROL board for 2027. Don't build features in this session.
```

## 09 · Open items left at close

- **WP-07 MP4 export**: never built (needs a brief).
- Pre-check note "7 speaker not drawn": lines whose speaker isn't on screen (s06, s10 pre-wave), known since WP-14b.
- iPad checks listed as "left" on several WPs (fps in s02/s10, doves crossing the corner, bows on the box faces): done.
  The show ran start to finish with a stable frame rate (§02).
- **Mapping shifts when Safari changes between normal view and fullscreen** (show night): not fixed. See §06.1 (10).
- Wider-framed dog re-takes (≈ 14k credits) were never needed: the ear-tip fade was kept.
- ElevenLabs connector: reconnect with full permissions if the 2027 sessions need to read the balance.

## Changelog
- **2026-12-25** — v1.1: show-night notes from the owner (§02); fullscreen calibration shift as a lesson and a 2027 fix.
- **2026-12-25** — v1: final report written at project close (owner request).
