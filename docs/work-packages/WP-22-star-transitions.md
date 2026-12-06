# WP-22 · Star transitions: varied, and natural in a night sky

**PRD:** C1, C2 · **Depends on:** WP-20 merged (it moves pets to the box windows/door and touches the same `drawPets`) · **Estimated session size:** medium · **Credits:** 0

## Goal
Every star transition (characters arriving and leaving, the lost star escaping in s03 and coming back in s07, the
rides between constellations in s06) looks **different and belongs in a night sky**. No more one swirl repeated
everywhere, and no spiral-galaxy shapes.

## Context (owner, 2026-12-06)
- "The star transition (escape/return, s03/s07) looks weird." Clarified: **"all transitions of stars look the same
  and some use a kind of galaxy figure, making it weird to appear in a night sky."**
- What exists:
  - **Every character arrival** = `starDustArrive` (`fx/bursts.js`): a spinning spiral of gold/snow sparkles
    (`dir` ±1) that ends in a glow swell; **every exit** = `starDustLeave` (sparkles rising). Called for every pet in
    `drawPets` (`scenes/stage.js` ≈ l. 367) and for the guest (≈ l. 386), in s03/s05/s07/s08/s10. The spinning
    spiral is the "galaxy figure".
  - **s06 rides** between constellations draw `galaxy()` (`fx/cosmos.js`) sweeping past (`s06-constellations.js` ≈ l. 165).
  - **Lost star:** `drawEscape` (s03: batted off the tree, bounces off the tower, arcs away, settles as a sky star)
    and `drawReturn` (s07: found in the pot, carried, sparkle arc to the tip) in `scenes/star-story.js`; WP-08c
    added star-dust arrivals/exits and the sparkle arc.
- WP-20 gives window/door pets their own entrances (the door opens, a window lights). This WP covers everything else.

## Read only
- `CLAUDE.md` → `docs/AGENTS.md` §03a, §06, §08
- `docs/DESIGN_SYSTEM.md` §06 ("Stars look like stars", transitions, safety limits) · `docs/TREATMENT.md` §04 rows s03, s06, s07
- Code: `app/js/fx/bursts.js` (`starDustArrive`, `starDustLeave`), `app/js/scenes/stage.js` (`drawPets`, `presence`,
  `SWIRL`, `RISE`), `app/js/scenes/star-story.js`, `app/js/scenes/s06-constellations.js` (ride block), `app/js/fx/cosmos.js`, `app/js/fx/sky.js` (shooting stars).

## Build
1. **Audit:** list every transition in the show (scene, who, cue, effect used) as a table in the PR. Mark the
   repeats and the galaxy-like ones. Put a contact strip (5 frames per transition) in the scratchpad for the owner.
2. **A small vocabulary of night-sky transitions** (new functions in `fx/bursts.js` or `fx/sky.js`), each built from
   real sky motifs, no spirals:
   - *Shooting star drop-in:* a meteor streaks in on a diagonal and lands where the character appears (soft glow
     on touchdown).
   - *Twinkle-in:* a few nearby sky stars brighten and drift together into the character's outline, then it fades in.
   - *Constellation draw:* 4–6 stars appear, thin ice lines join them, and the figure fills in (the s06 language).
   - *Snow flurry reveal:* a gust of snow passes and leaves the character behind (good on the floor).
   - *Exit as a rising star:* the character dims to one star that rises and joins the sky (or the snow gust takes them).
   Pick per character and scene so no two consecutive transitions look alike; the same pet keeps a "signature"
   (e.g. Orion = constellation draw, Connor = snow flurry) for recognition.
3. **The lost star:** s03 escape: a clear bat → spin → shooting-star streak with a tail that fades to a normal sky
   star (no swirl). s07 return: lift from the pot as a bright point, a comet arc with a soft tail to the tip, a
   gentle chime-flare on landing (flash limits). The two should mirror each other.
4. **s06 rides:** replace the `galaxy()` sweep with night-sky "rides": a Milky Way band drifting past, a meteor
   shower, an aurora curtain (already there), so the rides read as flying through the night sky.
5. Remove `galaxy()` calls from the show (keep the mega-tree `galaxy` *pattern* on the tree: that's a light-show
   pattern, not a sky object) and drop `starDustArrive`'s spiral if it has no users left.
6. `sw.js` VERSION + 1.

## Out of scope
Window/door entrances (WP-20), Mickey's finger star (WP-21), and tree patterns (WP-17).

## Acceptance
- [ ] Audit table + contact strips to the owner; no two consecutive transitions use the same effect.
- [ ] No spiral/galaxy shapes in the sky in any scene (sheets of s03/s05/s06/s07/s08/s10).
- [ ] s03 escape and s07 return read as one star leaving and coming home (short previews to the owner).
- [ ] Flash check, smoke + pre-check pass; pre-check placement/frozen checks unchanged.
- [ ] DESIGN_SYSTEM §06 (transitions) + changelog, TREATMENT s03/s06/s07 rows, CONTROL board + handoff updated.
