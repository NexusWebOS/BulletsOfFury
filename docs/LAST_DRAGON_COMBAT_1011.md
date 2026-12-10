# Last Dragon combat and animation revision — October 11, 2026

Soku now walks through an alternating six-phase gait, and his visible attack frames control their own damage windows. He can jump up onto the fortress walkways and drop back down. Enemies anticipate attacks, commit to contact, recoil, fall, get up and pursue across the two planes. Dragon Fire equips an authored flame katana throughout drawn-sword movement, guard, attacks and throws.

Play at `http://127.0.0.1:8787/last-dragon/`, or double-click `PLAY_LAST_DRAGON.bat` from the repository root. The launcher chooses the first available port from 8787–8796. The display fills a 16:9 browser viewport with a 1920×1080 render surface; encounter coordinates remain 768×432.

| Action | Keyboard |
|---|---|
| Walk, crouch, sneak | Arrows/WASD; Shift + movement |
| Jump / double jump | Space / Space again |
| Jump up to a walkway / drop through it | Up + Space / Down + Space |
| Hand combo | Z/J: jab → cross → kick |
| Draw/sheath / direct sword combo | C / K: diagonal cut → rising cut → overhead finisher |
| Katana stance combo | Z/J while drawn |
| Low cut / stab / jump strike | Down + K / Q while drawn / K in the air |
| Power cut / block and parry | Hold R and release / hold E; time the initial guard to parry |
| Slide / shuriken / returning blade | F / X / V |
| Dragon Fire / Combat Manual | M / H |

K automatically draws the katana and spends no chi. M independently raises and imbues the blade, costs 55 chi and lasts fourteen seconds. Tap the attack again during the current move to queue the next cut. Input presses and releases are retained across hit pause; a successful parry can be followed immediately by a counter.

## Gameplay and source observation

The nearby Shadow Dancer port was inspected read-only at `C:/Users/Mdogg/Desktop/BOF-CODE/Sega Engines/Shinobi/Shadow Dancer`. `Port/js/game/object.js` documents horizontal movement on the current floor (`$B406`), descending-only platform transitions (`$B4BC`), integration before box construction (`$B1AE`), and frame-header hurt and attack boxes mirrored with facing (`$B212`). `Port/js/game/x68_gen.js` contains the player controller dispatch at `$4E48`; `RE/NOTES.md` describes the ground/walkway collision layers and frame data. `RE/coverage.js` records the original Up+C and Down+C floor-jump controls, where C was jump. These observations informed the architecture; no port code, ROM data or game art was copied.

`last-dragon/js/combat.js` owns feet-relative player and enemy hurt rectangles and per-pose attack rectangles. Its `attackSlot` is shared with `view.js`, so startup/recovery frames cannot apply contact damage. Facing mirrors the rectangles, and each attack records targets already hit. Bullets use swept collision against the same hurt rectangles. Crouching lowers Soku's hurt box, allowing a committed high shot to pass overhead.

`simulation.js` integrates gravity and floor crossing for both Soku and opponents. A raised-plane jump supplies additional lift when a walkway is above; dropping temporarily ignores only the departed support. Light hits cause brief stun and horizontal recoil. Heavy attacks launch survivors into fall, prone and get-up states; a low cut can reach a prone opponent. Katana foes reduce frontal light damage, build posture pressure and lose guard to charged power attacks. Their attack facing and projectile aim are locked during anticipation. Mobile foes can jump or drop to pursue the player's floor. Fire damage over time does not restart their reaction animation.

All four enemy types now render their own authored walk, windup, contact, follow-through, recovery and reaction frames. Boss body and pod attacks use their actual contact rectangles. Kurogane's body plates and independently destructible missile/laser pods retain the existing authored encounter design.

## Art and build ownership

Built-in imagegen supplied the delivered raster poses. Source images, corrected candidates and exact prompts remain in `last-dragon/art/source/`. The prompt records are `combat_prompts_1011.json`, `fire_walk_prompt_1011.json` and `guard_prompts_1011.json`. Original identity references were supplied for generation. Unusable candidates, including poses with clipped weapons or insufficiently alternating legs, remain as provenance and are excluded from gameplay.

The approved Soku reference upload to SpriteCook was explicitly authorized and completed. Both the approved 512×512 reference and a tight 256×256 pixel reference were imported. Animation jobs were rejected because the account had ten credits and each job required twenty; no animation was generated there. `spritecook_imports_1011.json` retains import IDs and local reference hashes without signed URLs.

The owning build remains `python last-dragon/tools/build_art.py`. It invokes `build_combat_1011.py` and writes `art/manifest.json` and `js/art.js` together. This revision adds seventeen banks and 216 cells, bringing the retained manifest total to 44 assets and 455 registered cells. Every new cell is an even 512×512 transparent canvas, with shared padding and one proportional scale per bank. Soku and enemy banks use a common `(256, 448)` feet pivot; the separate flame weapon uses `(256, 400)` at its grip. Soku renders at 0.5, opponents at 0.46, and the thrown flame weapon at 0.38.

| Banks | New cells | Playback |
|---|---:|---|
| `soku_walk_near_1011`, `soku_walk_far_1011` | 8 | First three poses from each bank alternate contact, passing and swing; remaining candidates are retained but unused |
| `soku_walk_steel_1011`, `soku_fire_walk_steel_1011` | 16 | Six distance-driven walk phases, then ready/idle poses |
| `soku_combo_1011`, `soku_fire_combo_1011` | 32 | Diagonal and rising cuts |
| `soku_finish_1011`, `soku_fire_finish_1011` | 32 | Overhead/charged cut and low sweep |
| `soku_air_stab_1011`, `soku_fire_air_stab_1011` | 32 | Jump strike and stab |
| `soku_guard_1011`, `soku_fire_guard_1011` | 16 | Ready, block brace and parry; both share the same body scale reference |
| `enemy_hood_1011`, `enemy_bandana_1011`, `enemy_gunner_1011`, `enemy_katana_1011` | 64 | Sixteen walk/attack/reaction poses per foe |
| `flame_katana_1011` | 16 | Flame animation on the actual returning weapon |

The blade is included in each complete flame attack/body pose, preventing a second ordinary blade from showing through it. All new frames retain complete boots, weapon tips and attack trails. The six-phase walk advances with distance travelled rather than a fixed timer, and uses opposite leading legs in its two half-cycles. Existing authored hand, slide, somersault, draw, throw, invocation, hurt and death banks remain in use.

## Verification

The final browser checks ran in real Chromium through `_BUILD_SOURCE/shoot.py`, including screenshots, actual Phaser textures, physical keyboard input and page/console/asset error collection.

| Probe | Final result | Evidence under `_shots/last_dragon_combat_1011/` |
|---|---|---|
| `probe_last_dragon_regression_1011.py` | 94 passed, 0 failed | `regression_final/results_full.json` |
| `probe_last_dragon_combat_1011.py` | 60 passed, 0 failed | `acceptance_final/results.json` |
| `probe_last_dragon_combat_edges_1011.py` | 12 passed, 0 failed | `edges/results.json` |
| `probe_last_dragon_art_1011.py` | 5 passed, 0 failed | `art_native/results.json` |
| `probe_last_dragon_route_1011.py` | Stage clear | `route/results.json` |

The first four probes total **171 passed checks and zero page, console or asset errors**. The art probe rendered all 216 new frames in the game's own Phaser scene; every bank was visually inspected. Separate physical-input captures record both complete three-cut chains. The focused edge probe confirms a parry-to-counter input through hit pause, guard break followed by a low cut against a prone survivor, evasion after enemy attack commitment, and the final single-blade flame guard. The artifact manifest was also checked for exact file hashes, dimensions, even cells, common bank scale, and transparent padding around every new cell.

The separate route bot cleared the level in **64.5 simulated seconds**, defeated all twelve enemies, destroyed both pods and defeated Kurogane, took 24 damage before checkpoint healing, and finished at 100 HP with all three lives. It used real input and six-frame renderer batches; it did not teleport, edit health, remove enemies, grant invulnerability or force kills. Scenario fixtures separately position actors and control clocks/health to isolate mechanics and explicitly report those mutations.

The earlier 1010 probes remain historical. Their first run against the new combat clock exposed five stale fixture timing/pose expectations. The copied 1011 regression probe was adjusted for actual contact frames and hit pause; its final run passes all 94 checks. The full-route bot supplies a separate check under normal damage rules.

`node --check assets/game.js` passed. `node _BUILD_SOURCE/test_fl.js` exited 0 and reached its final banner with **8,414 successful assertions, zero failures**. SHA-256 checks confirm `assets/game.js` and `_BUILD_SOURCE/test_fl.js` retained their initial hashes during this revision. The shared root `index.html` changed independently between the earlier core check and final capture; this Last Dragon revision did not edit it, and that incoming local work was preserved. The required core checks were repeated against the current workspace. Existing staged, unstaged and untracked Bullets of Fury work was preserved; no commits or pushes were made. The consolidated record is `docs/qa/last_dragon_combat_1011.json`.

Physical controller hardware and human difficulty/animation feel still need human play. Virtual gamepad adapter checks do not verify hardware. Headless frame pacing is recorded but does not establish a hardware 60-fps guarantee. Representative portions of the supplied gameplay videos were observed earlier; the complete videos were not analyzed frame by frame.
