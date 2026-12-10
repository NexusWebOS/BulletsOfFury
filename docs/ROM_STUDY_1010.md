# ROM study, part 2 (October 10, 2026): measured, not read about

Mike: *"continue reverse engineering other roms like I asked"* — the top-down shooters for the Overdrive ground
stages (Mercs, Demolition Man stage 2, Xeno Crisis + Smash TV, Granada + Soldiers of Fortune, Contra Hard Corps
bosses and weapons).

## How this was done

These games were run on **SegaScope**, the Genesis emulator in `Sega Engines/_Core/segascope`, from Mike's own
cartridge images. Inputs were scripted and the results were read straight from the machine's RAM and sprite table.

- **Only behaviour was measured**: speeds, timings, rates and ranges.
- **Nothing was copied out**: no cartridge code, art, data or audio.
- **Screenshots and filmstrips stay in `Sega Engines/`**, not in this repo.

This replaces the "Published behaviour" sources that `MUSEUM_STUDY_1009.md` had to rely on. Where the two
disagree, these numbers are the ones to trust.

**Units.** Every number is in pixels per 60 Hz frame on the Genesis's 320×224 screen. Ground Operations draws
480×360, so **multiply by 1.5** to compare with `campaign.js` / `tank.js`.

### New tools

All of these live in `Sega Engines/_Core/segascope`.

| Tool | What it does |
|---|---|
| `mkstate.js` | Boots a game with a scripted pad, then saves a save state and a screenshot. |
| `td_axis.js` | Finds the player's x/y in RAM. Every direction is run from the same state, and a word only counts if right raises it, left lowers it by the same amount, and up/down leave it still. This rejects the CPU partner, the camera and enemies. |
| `td_measure.js` | Measures movement (average speed plus the per-frame step pattern) and weapons. Weapons are measured against a no-button control run from the same state, so enemy fire cancels out. |
| `td_cam.js` | Logs camera follow. |
| `boss_study.js` | Plays a saved state with an invulnerable bot, then records a filmstrip and a census of projectile speeds and spawns. |
| `bot.js` | Generic side-scroll bot. It fires, jumps and cycles tactics when the camera stalls, and saves a state at every camera lock and every 3000 frames. |

## Measured results

### Top-down movement

| Game | Avg speed | Step pattern | Start delay | Diagonal |
|---|---|---|---|---|
| Soldiers of Fortune | 2.5 | 5 px every 2nd frame | 4 frames | 4 px per axis per step (normalised) |
| Xeno Crisis | 2.0 | 2 px every frame | 1 frame | alternates 2.24 / 1.41 / 2.83 for about 1.9 average (normalised) |
| Zombies Ate My Neighbors | 2.0 | 6 px every 3rd frame | 2 frames | normalised |
| Smash TV | 1.1 | 2 px every 2nd frame | 1 frame | **not** normalised: 1.56 (+41%) |
| Demolition Man, overhead (from its attract demo) | about 1.75–2.0 | — | — | — |
| Granada (tank, earlier study) | 2.0 | — | turns before it moves | — |
| Mercs push-scroll (earlier study) | 1.16 | — | — | — |

The genre sits at **about 2 px a frame**, which is **3.0 at Ground Operations scale**. The on-foot pilot moves at
**2.35**, about 1.57 Genesis px a frame. That is slower than every one of these except Smash TV.

Stepped movement (SoF, ZAMN) is a feel: the character visibly chunks along. The 4-frame start delay in SoF is a
heavy, deliberate start; Xeno and Smash respond in 1 frame.

### Top-down guns

| Game, gun | Speed | Rate | First shot | Range |
|---|---|---|---|---|
| Soldiers of Fortune, start gun (A) | 7 | 1 shot / 14–15 frames (about 4 a second) | 5 frames after the press | about 16-frame life, so about 110 px |
| Xeno Crisis (B) | 12 | 1 shot / 4 frames (15 a second) | — | crosses the room |
| Zombies Ate My Neighbors, squirt gun (B) | 6 | 1 shot / 12 frames | 3 frames | 12–21-frame life, so 70–125 px |
| Smash TV (A right, B left on a 3-button pad) | 6.3 | a 4-round burst every 6 frames | — | — |
| Mercs rifle (earlier study) | 5.7 | — | — | — |
| Contra Hard Corps, Ray's default SHOT I (B) | 8.06 | auto | — | crosses the screen |

The Ground Operations on-foot guns have similar speeds and are slower on screen. Converted to Genesis px, the
Desert Eagle is 8.5 → 5.7 and the minigun is 9 → 6.0. Xeno's 12 would be **18** at our scale.

The short-range start guns in SoF and ZAMN, at about 110 px (165 at our scale), are a deliberate choice. They force
you to close in, and they give gun pickups a reason to exist.

### Contra: Hard Corps (Ray)

**Controls**: A changes weapon, B fires, C jumps (a full somersault).

**RAM**: lives are at `0xFFFA0C`. The respawn invulnerability timer is at `0xFFD759`. It counts down from **150
frames (2.5 s)**, starting 17 frames after the death.

**Camera locks.** The stage locks the camera until a wave is cleared. Its first lock is a van you stand on, while
walker robots keep coming **from behind you**. Firing forward never clears it; you have to turn around.

**Stage 1 boss, the giant robot.** Played by the invulnerable bot with the default gun, the fight runs about 34 s.

| Beat | What happens |
|---|---|
| Entrance | About 6 s. One arm reaches up first, then the body rises from below the floor. No damage window yet. |
| Fire pillars | Columns of fireballs erupt from the ground at set points. They are vertical hazards, not aimed shots. |
| Car throw | It lifts a car overhead in one hand, holds it, then throws it. The lift is the tell. |
| Hit feedback | Every hit cycles its whole palette, and it never stops while you keep firing. |
| Death | A chain of explosions, then the scroll resumes. |

**Stage 1, second fight.** A cyborg that leaps around the arena on foot, then dies in a sequence. After it comes the
"RESEARCH CENTER IS UNDER ATTACK" briefing.

**Stage 2** opens on a high-speed highway chase that auto-scrolls. The bot could not finish it by playing, so the
rest of the game was reached by area select instead (below).

### Contra: Hard Corps, the whole game (area select)

Mike: *"you gotta get hard corps going."* Playing through stalled at the stage 2 chase, so the study found the
game's own area variable and loaded every area directly.

**Area select.** The byte at `0xFFFA48` is the area the game loads.

- Hold it at a value during boot frames 2400–2600, the stretch around the character confirm, and that area loads in
  place of stage 1.
- Holding it from power-on breaks the boot and drops into the debug room (area 0).
- The published Action Replay code for this address uses a different encoding and did not work here.

Every area from 0x01 to 0x1F was loaded and played for 7,200 frames by an invulnerable bot. Each run saved a state at
every camera lock.

**Weapons.** Each character has four weapon slots, A to D.

- `0xFFFA0E` is the selected slot (0–3) and `0xFFFA0F` is the mask of owned slots.
- Holding the mask at `0x3E` from boot gives all four.
- In the emulator, the A button cycles weapons only once per press, so the tests write the slot byte directly.

**Tools added**, all in `Sega Engines/_Core/segascope`:

| Tool | What it does |
|---|---|
| `hc_weapons.js` | Measures every character and slot against a no-fire control. |
| `_scratch/hc_area.js` | Writes an area's start state. |
| `_scratch/hc_strip.js` | Films a filmstrip from any state. |
| `_scratch/hc_montage.py` | Makes a contact sheet of many areas. |

#### Weapons (px per frame at 320×224)

| Character | A | B | C | D |
|---|---|---|---|---|
| All four | Vulcan: 8, a round every 4 frames, 13–16 frame life (crosses the screen) | | | |
| Ray | Vulcan | Laser pulses: 8, every 4 frames | Continuous beam | Spread: 5 rounds a volley at ±20°, every 4 frames |
| Sheena | Vulcan | Laser pulses: 8, every 4 frames | Homing explosive: 4.1, at varied angles | Continuous beam |
| Brad | Vulcan | Fire spread: 10, every 3 frames, ±25° | Flame pillar | Big flame burst: 18, thrown upward |
| Browny | Vulcan | Slow mines: 1 px a frame, 94-frame life | Not tracked | Not tracked |

Beams and pillars do not move as projectiles, so they have no speed figure.

The pattern is one shared starter gun plus three signature guns per character. Each signature gun answers a
different question:

- **Reach**: lasers, beams.
- **Area**: spread, flame.
- **Positioning**: homing, mines.

#### Area map

| Area | What it is |
|---|---|
| 0x0C, 0x0E | Stage 1: the van, then the giant robot |
| 0x10 | Two armoured cyborg duelists (the Deadeye Joe fight) |
| 0x11 | Highway chase with flying walkers |
| 0x12 | Giant red highway robot on a curving road |
| 0x13, 0x14 | Helicopter/train chase, then base infiltration |
| 0x15, 0x16 | Train, then the crane yard: a two-boss tag fight |
| 0x17 | Robot-arm turret |
| 0x18 | Giant cyborg walker |
| 0x19, 0x1A | Boat chase under jets, then a highway with flying mantis robots |
| 0x1B | Spiked-orb ring |
| 0x1C | The colonel's banner hall (empty when loaded directly) |
| 0x1D, 0x1E | Missile silos, then a rocket climb with jet troopers |
| 0x1F | Worm emerging from a silo |
| 0x01, 0x02 | Desert: spiked-ball segmented robot |
| 0x03, 0x04 | Alien dimension: flaming alien that changes palette |
| 0x06 | Stone face wall with bug swarms |
| 0x08, 0x0B | Gothic lab: segmented serpent |
| 0x09, 0x0A | Alien jungle-lab with tentacle plants and pods |
| 0x07, 0x0D | Empty |

#### Fight lengths by weapon

Each boss's lock state was replayed four ways by the invulnerable bot: no firing, the starter Vulcan, Ray's laser
(slot B) and Ray's spread (slot D). Each run had a 200 s cap. A fight counts as over when the camera, held still for
120 frames, then travels 96 px or more, or when the area byte changes. The tool is `_scratch/hc_kill.js`, and every
run is logged in `_scratch/hc_kill_results.jsonl`.

The weapon is forced mid-fight by writing slots `FA0E`/`FA0F` every frame. The rounds visibly change colour and
shape, so the swap takes effect.

| Boss | No fire | Starter | Laser | Spread |
|---|---|---|---|---|
| 0x17 robot-arm turret | **38.6 s** | 38.6 s | 38.6 s | 38.6 s |
| 0x10 cyborg duelists | never | 56.1 s | 65.2 s | **47.7 s** |
| 0x15/16 crane tag team | never | **50.1 s** | 111.2 s | 67.2 s |
| 0x18 giant walker | never | 53.0 s | **40.6 s** | 42.9 s |
| 0x06 face wall | | | | about 40 s (read off the filmstrip) |
| 0x1B spiked-orb ring | never | over 200 s | over 200 s | **114.5 s** |
| 0x1F silo worm | never | over 200 s | over 200 s | **171.8 s** |
| 0x12 highway robot | never | over 200 s | over 200 s | **about 137 s** to break phase 1; still fighting at 200 s |
| 0x03 flaming alien, 0x08 serpent | over 200 s with every weapon (unaimed bot) | | | |
| **0x08 serpent**, aimed bot | still alive at 150 s | **~101 s** | ~104 s | ~106 s |
| **0x03 flaming alien** phase 1, aimed bot | (see note) | over 250 s | ~125 s | **~90 s** |

**Notes on the table:**

- **The arm turret is a timed survival fight, not a damage fight.** It dies on the same frame whether you fire or not.
  It never ends if you stand still at the edge of the arena. The clock starts when you walk in, and it does not run
  while you are dead: with deaths allowed, the same fight took 63.1 s.
- **The highway robot has a second form.** After phase 1 it breaks down into a smaller burning red core that keeps
  fighting.
- **The flaming alien and the serpent** teleport or sweep the whole room, so they were re-run with an aiming bot.
  - **The tool.** `_scratch/hc_aim.js` finds the player (sprite tiles 960–1055) and the boss (the centroid of
    every other sprite of 4+ cells) in the sprite table each frame. It holds the 8-way direction that points
    the gun at the boss, and hops when the target is below.
  - **The timings.** The aimed times above come from filmstrips at 48-frame steps, so they are accurate to
    about ±0.8 s. A tile-based phase tracker was tried and failed: the alien vanishes while it teleports, and
    the serpent shares tiles with the enemies that follow it.
  - **The serpent is a real damage fight.** With no firing it was still alive at 150 s. Every gun kills it in
    about 100–106 s, so the gun matters little here. The likely reason is that only part of it is hittable at
    a time. Segment health shows in RAM at `0xB007`/`0xB00B`, but that RAM health was not used to time it.
  - **After the serpent** come two more waves in the same room: bat-winged flyers dropping white egg clusters,
    which lasted to about 198 s with the starter, and then a third wave of pink creatures.
  - **The alien's phase 1** (the large palette-cycling form) needs the laser or the spread; the starter never
    killed it. It then re-forms as a smaller crouching creature that fires curved whip beams. That form survived
    every gun past 200 s, so its length is still unmeasured.
  - **The alien's no-fire control is invalid.** The fight opens on a dialogue box that only the fire button
    advances, so with no firing the boss never appears.
- **Areas 0x01 and 0x09** had lock states saved before the boss. Their camera released within 3–5 s, so they are
  not measured.

**What it says:**

1. **No single gun is best.**
   - The spread wins on bosses that fill the screen: the ring, the worm, the highway robot.
   - The laser wins on the walker, a big single target.
   - The starter beats both on the crane tag team. Two small moving targets punish a narrow laser, which took more
     than twice as long (111 s against 50 s).

   That is the reason to carry three signature guns.
2. **A survival encounter is a deliberate change of pace.** The arm turret runs about 39 s on a clock no matter what
   you do. Use it as a breather boss, or a "hold the line" set piece, between damage fights.
3. **For pacing, think of the late bosses at 40–60 s with the right gun and two minutes or more with the wrong
   one.**

#### Bosses

Each boss was filmed from its lock state at one frame in 24, with the invulnerable bot on the default gun. Projectile
speeds come from `boss_study.js`.

| Area | Boss | How it fights | Projectiles |
|---|---|---|---|
| 0x01 | **Spiked-ball robot** | Assembles itself from separate pieces, then swings spiked maces and throws ball chains. | Spike balls at 3 px/f, 71-frame life |
| 0x03 | **Flaming alien** | Teleports between fixed spots, changing palette gold → blue → red, and fans star shards upward. | Shards at 6–7 px/f |
| 0x06 | **Face wall** | A static wall face that releases swarms. | Bugs at 2.8 px/f |
| 0x08 | **Segmented serpent** | Sweeps the room in big arcs, then coils on the floor. Its body is the hazard. | Mostly contact damage |
| 0x09 | **Pod jungle** | Plants and hanging pods fire radial bursts. | 6.7 px/f radials |
| 0x10 | **Cyborg duelists** | Two armoured fighters who jump around the arena and trade fire. | 2 px/f |
| 0x12 | **Highway robot** | Cycles its forms, rolls spike balls down the road and erupts flame columns. | 3.6 px/f |
| 0x15/16 | **Crane tag team** | A mutant brute rides a crane hook along the girder and drops in. A cyborg on a hoverboard runs fireball waves along the floor and raises red fire pillars. They alternate, so one is always on the field. | Floor fireball chains, pillars |
| 0x17 | **Robot-arm turret** | A fixed base. Its multi-joint arm sweeps and stabs with a drill tip, and the base fires straight up. Dies in about 34 s. | 2–4 px/f |
| 0x18 | **Giant walker** | Leaps off-screen and lands back. Between leaps it crouches to spray a burning floor fire, and it fires blue orbs. The palette heats toward bronze as it takes damage. | Orbs at 4 px/f, 81-frame life |
| 0x1B | **Spiked-orb ring** | Assembles from scattered orbs into a rotating ring that drifts around the room with you inside it. It bursts into red rain, then re-forms as a vertical chain that whips overhead. | Shards at 5.7 px/f |
| 0x1F | **Silo worm** | Rears out of a silo and bends to sweep. It spits a chain of fireballs that lashes down like a whip and explodes on the floor, then sweeps across. | Fireball chain |
| 0x0E | **Stage 1 robot** | See above. | |

### Soldiers of Fortune (The Chaos Engine)

**Boot**: tap START twice, then A through the hire screens. The CPU partner is hired automatically.

**RAM**: player x is at `0xFF09DA` and y at `0xFF09DC`.

B and C did nothing in this test. The special power needs a charge first.

### Demolition Man (the overhead stage)

The overhead level is **the first stage in the attract-demo cycle**, around boot frame 4000. A real game reaches it
only after the rooftop stage. Taking control of the demo did not work: the only byte that answered the pad was
structural, and writing it crashed the CPU (a Line F exception).

So these numbers come from the demo's own recorded inputs:

- **The camera locks on the player in both axes.** It follows at the walking speed, about 1.75–2.0 px a frame, with
  no dead zone.
- The level is a maze of grey walls viewed from above, with patrolling gunmen.

## What this means for Ground Operations

These are recommendations only. None of them has been changed in code; the numbers are Mike's call.

1. **Pilot speed.** 2.35 is slow next to the genre's 3.0 (in our units). Trying 2.7–3.0 would put Level 3 and
   Level 5 alongside Xeno, SoF and ZAMN.
2. **Weight.** A 2–4 frame start delay (SoF / ZAMN) makes the pilot feel heavier. Instant start (Xeno) suits a
   twin-stick room shooter. Pick one per character and keep diagonals normalised. Smash TV's unnormalised +41%
   diagonal is a known exploit.
3. **Respawn safety.** Hard Corps gives 2.5 s of invulnerability after a respawn. That is the yardstick for the
   one-hit rule.
4. **Arena locks.** Lock the room until the wave is cleared, and spawn part of the wave **behind** the player, as
   the Hard Corps van does. The Hall of Arms' three waves fit this; spawn one from the rear.
5. **The Hard Corps robot** is a clean template for a ground boss:
   - a long, no-damage entrance that reveals the threat a piece at a time;
   - ground hazards that erupt at set points (vertical lanes, not aimed shots);
   - a grab-and-throw with a held, readable lift;
   - hit feedback on every hit.

   That maps onto Mike's green / yellow / red rule: the lift is yellow, the throw is red.
6. **Hard Corps' later bosses are a pattern library for the ground bosses.** Five carry over to top-down cleanly:
   - **The crane tag team.** Two bosses alternate and one is always on the field. This is the same shape as the
     Stage-6 Tempest duo, and it would make a good Level 4 Machinist squad boss.
   - **The worm's fireball whip.** A chain of rounds that lashes along a line and explodes where it lands.
     Telegraph the line in yellow and land it red.
   - **The spiked-orb ring.** The boss encloses the player, then becomes a whip. In top-down, a ring of mines that
     closes in on the player.
   - **The walker's leap.** It leaves the screen, lands back, and lights the floor where it landed. That is a
     reticle (yellow) and then the impact (red).
   - **The robot arm.** A fixed base with a jointed reach. It suits a turret emplacement in the base-infiltration
     levels.
7. **Weapons.** One shared starter gun, plus three signature guns per character covering reach, area and
   positioning, is a clean template for the on-foot pilots. Hard Corps' starter rate (a round every 4 frames at
   8 px/f) is the yardstick for how generous a starter can be.

## Not covered, and why

| Game | Why |
|---|---|
| **Gauntlet 4, General Chaos** | They boot to a class screen and a war map. Neither was in Mike's list, so menu scripting was not spent on them. |
| **Hard Corps: the alien's second form, and the first two bosses** | The aimed bot killed the serpent and the alien's first form, but not the alien's whip-beam second form within 250 s. Areas 0x01 and 0x09 have no lock state at the boss itself. The route branch each area belongs to was not mapped. |
| **Demolition Man, real play of the overhead stage** | Reaching it needs a pit-proof bot through the rooftop stage. The health byte (`0xFF51B9`, max 24) pins, but falling still ends the game. |
| **Soldiers of Fortune camera** | The plane-scroll readout jittered and the player hit walls, so it is not reported. |
