# Script — Christmas Mapping Show (guion)

> Spanish narration and pet dialogue for the ≈12-min show, timed to the scene cues. Stage notes are in English;
> spoken lines are in **neutral Latin American Spanish, "Disney dub" style**. Related: [TREATMENT](TREATMENT.md) ·
> [DESIGN_SYSTEM §08](DESIGN_SYSTEM.md) · [WP-06 brief](work-packages/WP-06-script-voices.md)

| | |
|---|---|
| **Status** | v1.0 **approved by the owner** (2026-11-17); all lines generated, takes in review |
| **Last updated** | 2026-11-17 |

---

## 01 · How to read this script

- **Id:** `<scene>-<speaker>-<nn>`. It becomes the audio file name (`s03-alaska-01.m4a`, DESIGN_SYSTEM §09).
- **Cue:** the scene cue the line starts on, plus an offset in seconds (`tradition +0`). Cue times come from
  the scene files; WP-08 places the clips and may nudge offsets by ear.
- **≈ s:** length of the picked take A in seconds (measured; was an estimate before generation).
- **🔒 personal:** the line says `{BABY}`. The text here keeps the placeholder; the **real name is typed only at
  generation time** in ElevenLabs (owner decision 2026-11-17: the name is the show's personal signature and may be
  spoken in the audio). The audio file is **never committed**: it goes in the on-device media pack (WP-02).
- **(opt)**: optional line; drop it if the scene feels busy. The script works without it.
- Light-show scenes **s02, s04 and s09 have no speech** (music only). Sfx cues are noted in *italics* for WP-08.
- No barks, meows, whines or squeaks anywhere (DESIGN_SYSTEM §08): the pets **talk**.

## 02 · Cast

| Character | Voice brief (for ElevenLabs voice design) | Model (proposed) |
|---|---|---|
| **Narrador** | Warm, bright storyteller; **adult male** (owner), 40s; neutral Latin American Spanish; calm pace with a smile in the voice; classic Disney Christmas-special feel. | `eleven_multilingual_v2` (steady, consistent across lines) |
| **Gandalf** (Russian Blue, youngest) | Bright, giggly, hyperactive kid; speaks fast, voice cracks with excitement; sweet when sorry. | `eleven_v3` (expressive: [laughs], [excited]) |
| **Alaska** (pomsky) | Fast, bossy young woman, a little diva; crisp diction, theatrical sighs; warm underneath. | `eleven_v3` |
| **Connor** (husky) | Deep, soft, shy gentle giant; slow, hesitant, low volume; proud and fuller in the finale. | `eleven_v3` |
| **Orion** (tabby) | Dry, grumbly middle-aged drawl; deadpan, slow; a secret soft spot. | `eleven_v3` |
| **Pooh** (Shepard cameo) | Gentle, slow, soft-spoken older bear; a little sleepy and kind. One line only. | `eleven_v3` |
| **Mickey** (1928 cameo) | **Whistles only** (*Steamboat Bill*, 1910, PD). No speech. | sfx/whistle, WP-08 |

### Saved voices (ElevenLabs, owner picks 2026-11-17)

| Character | Voice name | voice_id |
|---|---|---|
| Narrador | CMS Narrador | `UKWT6S1zRc7tA6fyWocR` |
| Gandalf | CMS Gandalf | `LWrHIVDJIHq8VRsGKrWC` |
| Alaska | CMS Alaska | `bRPGMW3bLmeZxmFVnuaA` |
| Connor | CMS Connor | `C241plScZxHDNe72ZOXT` |
| Orion | CMS Orion | `5pC8wi2ibUVfMORndBWM` |
| Pooh | CMS Pooh | `TAyICBNyjxfszzKuFMaC` |
| Santa (WP-15) | CMS Santa | `VpoAdkEB4HGC6l4MJRMg` |

**Accent rule (owner):** neutral Latin American Spanish with no regional accent, like Mexican film dubbing. Never a
Castilian (Spain) accent. Generation uses `eleven_v4` with a `[neutral Mexican Spanish accent]` tag at the start of each line,
plus an emotion tag where the line needs one. Re-take any line that sounds Castilian.

**Generated (2026-11-17):** every line, 2 takes each (A/B), on the ElevenLabs flow "CMS WP-06 voices"
(id `dn8qdkhzXGF04J2wbJVl`; it keeps all takes, so they can be downloaded again). `s10-todos-01` is four separate
"¡Feliz Navidad!" clips (Gandalf, Alaska, Connor, Orion) that WP-08 layers. Cost ≈ 9,100 credits (accent test
≈ 1,400 + lines ≈ 7,700) plus 7 voice-design rounds. **Audio is not committed**; the 🔒 lines contain the real name
and go in the on-device media pack only. **Picked takes (owner, 2026-11-17): take A for every line; the optional (opt) lines are kept.**

## 03 · Lines by scene

### s01 · La pared despierta (1:00)
*Music: O Christmas Tree. One line, over the swell; it must end before `cut` (0:42.5).*

| Id | Cue | Speaker | ≈ s | Línea (ES) | Gloss (EN) |
|---|---|---|---|---|---|
| s01-narrador-01 🔒 | welcome +0 (0:32) | Narrador | 5.1 | Bienvenidos a una noche muy especial: la primera Nochebuena de {BABY}. | Welcome to a very special night: {BABY}'s first Christmas Eve. |

### s02 · El árbol cobra vida (1:24) — no speech

### s03 · La estrella se escapa (1:15)
*Underscore (ElevenLabs). Pets decorate → the tradition → Gandalf bats the star → it escapes. Arcs: Alaska bossy,
Orion grumpy, Gandalf careless → owns it.*

| Id | Cue | Speaker | ≈ s | Línea (ES) | Gloss (EN) |
|---|---|---|---|---|---|
| s03-alaska-01 | pets-in +2 | Alaska | 6.0 | ¡A ver, equipo! Las esferas rojas arriba, las doradas abajo… ¡y nadie toca la estrella! | Right, team! Red baubles up top, gold ones below… and nobody touches the star! |
| s03-orion-01 | pets-in +9 | Orion | 4.3 | Tanto alboroto… por un árbol. Dentro de la casa. | All this fuss… for a tree. Indoors. |
| s03-narrador-01 🔒 | tradition +0 | Narrador | 9.9 | En esta casa hay una tradición: la estrella siempre la pone el más pequeño de la familia. Y este año, por primera vez, ese honor es de {BABY}. | This house has a tradition: the youngest always places the star. And this year, for the first time, that honour is {BABY}'s. |
| s03-narrador-02 | tradition +11 | Narrador | 6.7 | Dicen que su luz es la que guía a Santa hasta aquí… así que esta noche, esa estrella tiene que brillar. | They say its light guides Santa here… so tonight, that star has to shine. |
| s03-gandalf-01 | bat −5.5 | Gandalf | 5.5 | ¡Uy, qué brillante! ¡Es una pelotita! ¡Mía, mía, mía! | Ooh, shiny! It's a little ball! Mine, mine, mine! |
| s03-alaska-02 | bat +1 | Alaska | 2.0 | ¡Gandalf, nooo! | Gandalf, nooo! |
| s03-gandalf-02 | escape +1 | Gandalf | 2.9 | Ups… ¿eso fue culpa mía? | Oops… was that my fault? |
| s03-connor-01 (opt) | escape +5 | Connor | 3.4 | Se fue… muy, muy lejos. | It's gone… really, really far. |
| s03-orion-02 | escape +10 | Orion | 2.8 | Pues sin estrella… no hay Santa. | Well, no star… no Santa. |
| s03-gandalf-03 | escape +14 | Gandalf | 2.8 | ¡Yo la traigo de vuelta! ¡Lo prometo! | I'll bring it back! I promise! |
| s03-alaska-03 | escape +17 | Alaska | 2.9 | ¡Plan de búsqueda! ¡Primero, las cajas! | Search plan! The boxes first! |

### s04 · Cajas mágicas (1:15) — no speech
*Alaska's plan plays out as a light show; the star isn't in the boxes.*

### s05 · ¿Dónde está la estrella? (1:00)
*Underscore. Alaska regroups; a soft jingle spooks Connor; Mickey's old film whistles the clue. Arcs: Connor's fear,
Alaska listens.*

| Id | Cue | Speaker | ≈ s | Línea (ES) | Gloss (EN) |
|---|---|---|---|---|---|
| s05-alaska-01 | regroup +1 | Alaska | 5.0 | Bien. Las cajas: nada. Pero tranquilos, ¡tengo otro plan! | OK. The boxes: nothing. But relax, I have another plan! |
| s05-orion-01 | regroup +6 | Orion | 2.9 | ¿Otro? Despiértenme cuando termine. | Another one? Wake me up when it's over. |
| s05-narrador-01 | regroup +10 | Narrador | 5.3 | Pero esa noche, el aire guardaba pistas… para quien supiera escuchar. | But that night, the air held clues… for anyone who knew how to listen. |
| — | jingle +0 | *sfx* | 2 | *soft, distant jingle bells (no sharp attack)* | |
| s05-connor-01 | jingle +2 | Connor | 4.8 | ¡Ay! ¿Qué fue eso? Yo… yo me quedo aquí atrás, ¿sí? | Ah! What was that? I'll… I'll just stay back here, OK? |
| s05-gandalf-01 | jingle +7 | Gandalf | 4.0 | ¡Cascabeles! ¡Son de Santa! ¡Ya viene en camino! | Bells! They're Santa's! He's on his way! |
| s05-alaska-02 | jingle +11 | Alaska | 3.1 | ¡Entonces no hay tiempo! ¿Dónde puede estar? | Then there's no time! Where can it be? |
| — | mickey-in +0 | *Mickey whistle* | 8 | *Steamboat Bill, whistled; Mickey points up at the end* | |
| s05-narrador-02 | mickey-in +10 | Narrador | 4.5 | Cuando algo se pierde en el cielo… hay que seguir a las estrellas. | When something is lost in the sky… you follow the stars. |
| s05-alaska-03 | mickey-out +2 | Alaska | 5.6 | Bueno… esta vez no es mi plan, pero es bueno. ¡Sigamos a las estrellas! | Well… it's not my plan this time, but it's a good one. Let's follow the stars! |
| s05-orion-02 (opt) | mickey-out +8 | Orion | 2.5 | Estrellas. Qué original. | Stars. How original. |

### s06 · Constelaciones (1:30)
*Waltz of the Flowers. One narrator line on the quiet intro; the pet reactions are short and sit on gentle
moments (the music is not ducked much here).*

| Id | Cue | Speaker | ≈ s | Línea (ES) | Gloss (EN) |
|---|---|---|---|---|---|
| s06-narrador-01 | sky +0.5 | Narrador | 6.8 | Y entonces, toda la noche se abrió sobre ellos… y las estrellas empezaron a dibujar historias. | And then the whole night opened above them… and the stars began to draw stories. |
| s06-orion-01 | orion +8 | Orion | 2.7 | Ese de ahí… se parece a mí. [*a rare smile*] | That one there… looks like me. |
| s06-alaska-01 (opt) | canis +6 | Alaska | 2.8 | ¿Canis… *Menor*? ¿Perdón? | Canis… *Minor*? Excuse me? |
| s06-gandalf-01 (opt) | felis +3 | Gandalf | 2.3 | ¡Un gato! ¡Ese soy yo! | A cat! That's me! |
| s06-gandalf-02 | glint +1 | Gandalf | 3.6 | ¡Ahí está! ¡Junto a la Estrella Polar! ¡Síganme! | There it is! By the North Star! Follow me! |

### s07 · El tarro de miel (1:15)
*Underscore + soft sleigh bells. Pooh hands the star down; Connor carries it home past the bells. Arcs: Connor
brave, Orion secretly helps, Alaska shares the lead.*

| Id | Cue | Speaker | ≈ s | Línea (ES) | Gloss (EN) |
|---|---|---|---|---|---|
| s07-narrador-01 | pooh-in +2 | Narrador | 6.7 | Allá arriba, un osito flotaba con su globo, buscando miel… y encontró algo mucho más dulce. | Up there, a little bear floated with his balloon, looking for honey… and found something much sweeter. |
| s07-pooh-01 | found +1 | Pooh | 5.3 | Oh, cielos… esto no es miel. Pero creo que es de ustedes. | Oh, bother… this isn't honey. But I think it's yours. |
| s07-gandalf-01 | found +7 | Gandalf | 2.9 | ¡La estrella! ¡Gracias, osito! | The star! Thank you, little bear! |
| s07-alaska-01 | found +10 | Alaska | 3.5 | Connor, tú eres el más grande. ¡Llévala tú! | Connor, you're the biggest. You carry it! |
| s07-connor-01 | carry +1 | Connor | 3.1 | ¿Yo? Pero… esos cascabeles… | Me? But… those bells… |
| s07-orion-01 | carry +5 | Orion | 4.5 | Tranquilo, grandote. Son los de Santa. Vienen por nosotros. | Easy, big guy. They're Santa's. They're coming for us. |
| s07-connor-02 | carry +10 | Connor | 3.3 | Está bien… ¡yo puedo! ¡Yo la llevo! | OK… I can do it! I'll carry it! |
| s07-narrador-02 | settle +1 | Narrador | 3.4 | Y la estrella volvió a casa… justo a tiempo. | And the star came home… just in time. |
| s07-gandalf-02 | settle +6 | Gandalf | 2.8 | ¡Lo logramos! ¡Todos juntos! | We did it! All together! |

### s08 · Para ti, `{BABY}` (1:00)
*Silent Nights. The heart. The narrator speaks the message (owner decision).*

| Id | Cue | Speaker | ≈ s | Línea (ES) | Gloss (EN) |
|---|---|---|---|---|---|
| s08-narrador-01 | gather +3 | Narrador | 6.6 | Esta noche, la casa entera brilla por alguien muy pequeñito… que llegó este año a llenarla de luz. | Tonight the whole house shines for someone very small… who arrived this year to fill it with light. |
| s08-narrador-03 🔒 | message +0 | Narrador | 5.6 | ¡Feliz primera Navidad, {BABY}! Toda tu familia te quiere… con todo el corazón. | Happy first Christmas, {BABY}! Your whole family loves you… with all its heart. |
| s08-narrador-02 | missing +0 | Narrador | 5.4 | Ya casi todo está listo… solo falta una cosa: la estrella de verdad. | Almost everything is ready… only one thing is missing: the real star. |
| s08-gandalf-01 | missing +6 | Gandalf | 2.8 | *(softly)* Toma, chiquita. Esta te toca a ti. | Here, little one. This one's yours. |

### s09 · La estrella de verdad (live hold) — no speech

### s10 · Gran final (1:56)
*Jingle Bells. Short, happy lines on the sleigh pass and the wave; the narrator closes on the family constellation.*

| Id | Cue | Speaker | ≈ s | Línea (ES) | Gloss (EN) |
|---|---|---|---|---|---|
| s10-gandalf-01 | sleigh +1 | Gandalf | 3.4 | ¡Miren! ¡Es Santa! ¡Vio la estrella! | Look! It's Santa! He saw the star! |
| s10-connor-01 | sleigh +5 | Connor | 2.5 | ¡Y esta vez… no me asusté! | And this time… I wasn't scared! |
| s10-santa-01 | sleigh +7.6 | Santa | 3.5 | ¡Jo, jo, jo! ¡Feliz Navidad! | Ho, ho, ho! Merry Christmas! |
| s10-alaska-01 | wave +0 | Alaska | 4.0 | ¡Todos en fila! A la una, a las dos, y… | Everyone in line! One, two, and… |
| s10-todos-01 | wave +4.2 | Gandalf, Alaska, Connor, Orion | 1.5 | ¡Feliz Navidad! | Merry Christmas! |
| s10-orion-01 | wave +8 | Orion | 4.5 | …Bueno. Admito que esto sí valió la pena. | …Fine. I admit this was worth it. |
| s10-narrador-01 | family-constellation +1 | Narrador | 6.4 | Porque las estrellas más bonitas no están en el cielo… están aquí, juntas, en familia. | Because the most beautiful stars aren't in the sky… they're right here, together, as a family. |
| s10-narrador-02 | title +0.5 | Narrador | 1.6 | ¡Feliz Navidad! | Merry Christmas! |

## 04 · Totals and credit estimate

| | Lines | Speech | Characters (generated) |
|---|---|---|---|
| Narrador | 13 (3 🔒) | ≈ 1:15 | ≈ 1,000 |
| Pets + Pooh | 33 (4 optional) | ≈ 1:33 | ≈ 1,280 |
| **Total** | 46 | **≈ 2:48** | **≈ 2,300** |

**Credit estimate** (ElevenLabs bills text-to-speech per character; ≈ 1 credit per character on `eleven_v3` and
`eleven_multilingual_v2`, 0.5 on the Flash/Turbo models):
- Script lines (🔒 included), default 2 takes each: ≈ 2,300 × 2 ≈ **4,600 credits**.
- Voice design for 6 new voices (3 previews each, short sample line): ≈ **1,000–2,000 credits** (or 0 if we pick
  existing library voices instead of designing).
- **Total ≈ 5,600–6,600 credits** (≈ 5% of one month on Creator). Not started: needs the owner's go-ahead (AGENTS §07).

## 05 · Owner decisions and open items

| Topic | Decision (2026-11-17) |
|---|---|
| Narrator | Male. |
| Name lines (s01, s03, s08) | Spoken with the real name; the name is typed only at generation time, never written in the repo. |
| s08 message | Said by the narrator (not recorded by Papá and Mamá). |
| Script | **Approved** as v1.0. |
| Generation | Custom voices designed and picked; all lines generated (2 takes). Owner picks takes. |

Open: exporting the A takes as `<id>.m4a` for the media pack (WP-08).

## 06 · Sound effects (generated)

Music is done (WP-05: USAF Band recordings + ElevenLabs underscores and Sugar Plum). The sound effects below were
generated in WP-06 (owner, 2026-11-17: make the full package here; **WP-08 only places and mixes them**, and generates
specific extras only if something sounds off or is missing). Flow "CMS WP-06 sound effects" (`EjbTjhTyetiUrycdsSk5`). All soft, with gentle attacks; never bangs, barks, meows, whines, doorbells or squeaky toys (DESIGN_SYSTEM §08).

| Id | Scene · cue | Sound | ≈ s |
|---|---|---|---|
| s03-sfx-sparkle | s03 · pets-in | soft twinkle as the pets hang ornaments | 2 |
| s03-sfx-boing | s03 · bat | soft cartoon "boing" as Gandalf bats the star | 1 |
| s03-sfx-whoosh | s03 · escape | magic whoosh with a shimmer tail as the star flies away | 3 |
| s04-sfx-boxopen | s04 · box1-open, box2-open | sparkle burst as a box lid opens (used twice) | 2 |
| s04-sfx-spring | s04 · box2-open | gentle jack-in-the-box spring | 1 |
| s04-sfx-rummage | s04 · box1-open → cut +2.4 (WP-15: covers the music's rest), finale → out | soft rummaging bed under the music: tissue, wrapping, toys shuffling (seamless loop, ≈ −16 dB) | 12 (loop) |
| s04-sfx-tumble | s04 · after each burst, through the finale | toys tumbling out: plush thumps, wooden clacks, a bell, ribbon swish | 4 |
| s04-sfx-wobble | s04 · intro and `cut` +2.2 (WP-15) | a box wobbling and hopping with something busy inside | 2 |
| s04-sfx-flurry | s04 · between bursts | toys flying: wind-up whirr, tiny bells, xylophone, gentle slide whistle | 3 |
| s04-sfx-march | s04 · box2-open +0.4 | the Nutcracker's soft wooden "tock" march (WP-15) | 2.5 |
| s04-sfx-hop | s04 · finale +0.4 | the Gingerbread Man's soft hop (WP-15) | 3 |
| s05-sfx-jingle | s05 · jingle | soft, distant jingle bells, no sharp attack | 2 |
| s05-sfx-whistle | s05 · mickey-in | jaunty whistled 1920s-style tune (original melody, music model), old-film tone | 8 |
| s05-sfx-projector | s05 · mickey-in → mickey-out | very quiet old film-projector purr under Mickey's clip (seamless loop) | 10 (loop) |
| s07-sfx-chime | s07 · found | warm discovery chime | 2 |
| s07-sfx-sleighbells | s07 · carry | soft sleigh bells approaching and passing | 15 |
| s07-sfx-whoosh | s07 · fly | rising magic whoosh as the star flies up | 3 |
| s07-sfx-settle | s07 · settle | soft glowing chime as the star settles | 2 |
| s10-sfx-sleigh | s10 · sleigh | sleigh bells crossing left → right under the music | 6 |

**WP-17b firework sounds (generated 2026-12-06, owner OK "generate").** Flow "CMS WP-17b firework sfx"
(`PsrFTxak7jIA2rQ6xpCP`), ElevenLabs Sound Effects v3 (`eleven_text_to_sound_v3`), `duration_seconds` set on each
node, prompt influence 0.5, **1 take each** (no re-runs), ≈ 69 credits in all (estimate with 4 variations was 911, over the
400 cap). Placed by `tools/master-mix.js` from the s10 shell timetable (`SHELLS` in `s10-finale.js`) on their own bus,
levelled under the music; a fast per-clip compressor rounds each burst's first crack. s10 preview rendered
2026-12-06 (all 24 bars under the music's peak, closest −1.2 dB); the owner's listening check is left.

| Id | Sound | ≈ s | Placed | Generation |
|---|---|---|---|---|
| s10-fw-launch-a | soft firework launch: short rising whistle-hiss, distant, gentle attack | 1.2 | every launch (alternating) | `iraqurVnJ2bmpkPTgDk8` |
| s10-fw-launch-b | soft launch thump + short airy rise, distant | 1.0 | every launch (alternating) | `V32MDUYSLlO53wfi9kPH` |
| s10-fw-burst-s | small distant burst, rounded and muffled, no sharp crack | 1.5 | small shells | `GYQGrRuKt0OBSlLhrciS` |
| s10-fw-burst-m | medium distant burst, warm low pop with a soft sizzle | 2.0 | most shells | `ZRaMKV9c5TSziahNrHrz` |
| s10-fw-burst-l | large distant burst, deep rounded boom, soft attack, long tail | 3.0 | big shells | `tjcDmByNXkdpqwJzwF6m` |
| s10-fw-crackle | gentle glitter crackle tail, fine sparkling fizz fading out | 3.0 | glitter and chrysanthemum shells | `Elv6i2Wnji15ceiTbjy2` |
| s10-fw-willow | soft hissing willow cascade, falling shimmer | 4.0 | willow canopies | `xxewh6RYkVuH3xLHQru0` |
| s10-fw-crown | deep soft-attack boom swelling into a long warm crackle | 5.0 | the gold crown | `PoVK9PrGvOFVVK0ikMbe` |

Before WP-17b, fireworks (s10) were visual only, with at most a soft musical swell. Cost ≈ 1.3k credits (12 effects ≈ 17 each,
5 re-run with an explicit length setting because the model ignored lengths in the prompt; whistle 900).
Gotcha for re-takes: set `duration_seconds` on the node; a length written in the prompt is ignored.

## 07 · Silence check (2026-11-17)

Every take A and sound effect laid on its cue (real lengths), checked against the music coverage in TREATMENT §04.

- **Music covers every second of the show** (s01–s10): each scene has its own track or underscore at full scene
  length, so there is no scene with nothing to hear. Between scenes there is only the 4 s fade into the next track
  (s02's track ends 2 s early: a natural breath before the story starts).
- **Light-show scenes** (s01, s02, s04, s06, s10 fireworks) have long stretches without speech by design: full music
  plus beat-synced motion. Not silences.
- **Overlaps fixed** (real takes ran longer than estimated): `s03-gandalf-01` now bat −5.5 (ends on the boing),
  `s05-orion-02` mickey-out +8, `s10-todos-01` wave +4.2, `s10-orion-01` wave +8 (also now after `cut`, so a cut
  never lands mid-line). No two voices overlap now.
- **Watch in WP-08** (no voice or effect, music only):
  - s03 43–50 s: the star bounces off a box and up the tree (action on screen, underscore). OK.
  - s07 53–60 s: the star flies up to the tree tip on the underscore swell. OK.
  - **s08 26–45 s (19 s)**: after the message, only *Silent Nights*, snow and the gathered pets. Intended as the
    emotional breath, but long. **Owner decision (2026-11-17): keep the pause and give it a visual beat** in WP-08: the pets'
    constellations (Orion, Canis Major/Minor, Felis) twinkle above as a callback and the star warms on the music swell.
- **App gap (WP-08):** when the show is not playing (pre-show s00, and after the finale fades to the starfield), the app
  plays no audio. TREATMENT §04 gives s00 the music-box loop: WP-08 must loop it while idle and after the end
  (soft fade in), so the finale never drops into silence.

## Changelog
- **2026-11-20** — v1.8 (WP-15): Santa's soft voice (owner picked preview C) and `s10-santa-01` on his swoop, right after Connor; §06: Nutcracker march, Gingerbread hop, s04 rummage/wobble re-timed.
- **2026-11-17** — v1.7: owner approved all audio (voices, sfx, new music); s08 pause gets a visual beat.
- **2026-11-17** — v1.6: 4 s04 box-search effects (owner); s04 music and s09 hold loop replaced (TREATMENT §04).
- **2026-11-17** — v1.5: §07 silence check; 4 cue offsets nudged to remove overlaps; ≈ s column = real take lengths.
- **2026-11-17** — v1.4: all 13 sound effects generated (owner moved them from WP-08 into WP-06).
- **2026-11-17** — v1.3: owner picked take A for all lines, optional lines kept; §06 planned sound effects (WP-08).
- **2026-11-17** — v1.2: all lines generated (eleven_v4, 2 takes); flow id, cost, take-pick rule.
- **2026-11-17** — v1.1: saved voice ids, accent rule (neutral Latin American, Mexican-dub style; never Castilian).
- **2026-11-17** — v1.0: owner approved the script.
- **2026-11-17** — v0.2: owner decisions (male narrator, name lines spoken, narrator says the s08 message); alternatives dropped; totals re-counted.
- **2026-11-17** — v0.1: first draft (WP-06): cast, all lines with cues, totals and credit estimate.
