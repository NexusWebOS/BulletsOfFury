# Stages 6–9 difficulty, stalling and boss audit, December 6, 2026 (Claude Code)

Analysis only: no game file was edited (Codex owns Stage 5 in this checkout).
Harness: `tools/qa/stages_1206/` (audit.py, stage_audit.js, analyse.py, probe_rebels.py,
probe_s6_hold.py). Raw runs and analysis: `D:/BOF-work/stages_1206/run/` (+ `run_route/`).

## Method

- **Browser:** real Edge through Playwright, with the shipping stage start: startRun, beginStage, story skip, then PLAY.
- **Loop:** a synthetic 60 Hz loop. Normal 6–9 is review-only, so the Normal gate (nf100Ends) is bypassed.
- **Pilot:** Cole with level-3 weapons and shield 0, flown by a dodge bot that holds fire and aims ×3 at bosses.
  - Pilot tiers: **skilled** and **novice**.
  - Retina variants tap Retina every 2 s and missiles every 3 s while a boss or miniboss is up.
- **Lives:** every `playerHit` counts as one life (1.2 s debounce). The hit is then refused, so a run never ends early.
- **Telemetry:**
  - modes: waves, miniboss, boss;
  - lives per minute per mode, and the cause of each hit;
  - rounds per second;
  - dead air, meaning seconds in waves with no enemy and no round on screen;
  - frozen stage clock;
  - per-enemy on-screen time, parked time, silent time and fire attribution;
  - boss time-to-kill and the longest span the boss went untouched.

**Caveats:**
- Bots are not people, and the level-3 gun is weaker than a late-campaign loadout.
- Weapon pickups differ between runs, and fights aren't deterministic.
- Treat ±30% as noise. Stage 9 novice runs and two Stage 9 Retina runs are excluded: the pilot picked up the space-Fusion crate and held fire into overcharge (see C3).

## Critical (fix first)

### C1. Rough Riders can soft-lock with no hint
Nyx (nyx_retina_1029.js) is cloaked, untargetable and silent until a completed Retina lock reveals her.

Measured in the real Stage 6 Rebel encounter on Furious:
- **Whole stage, no Retina:** the Rough Riders spawned at 511 s and were still alive at 1,502 s.
- **Rebel encounter probe (`verify_fixes_1206.py`):**
  - Nyx was cloaked and the last ship left at 130 s, with the boss frozen at 20%.
  - No hint came in 60 s.
  - Once the pilot used Retina, she died 22 s later.

*Correction:* the first write-up's Normal/Hard figures (152 s / 170 s) came from the Stage X boss-only start, where Nyx's cloak owner is switched off (`rr33Group` refuses `run._gp4StageX`). So they don't measure this soft-lock. Normal never reaches Stage 6 in the campaign, and Hard is checked with the fix.

**Problem:** nothing on screen tells the player to scan.

**Fix:** a radio line after about 8 s at the 20% plateau ("Use Retina — something's cloaked"), a shimmer on her hull, or both.

### C2. `s6r18Warm` ReferenceError on every Warhive kill
`assets/stage6_reactor_1018.js:89` calls `s6r18Warm()`, which commit e77e61555 removed. It throws inside bossDie → s6r18CarrierFall on Normal and Hard.

**Effect:**
- The DECKER line "CARRIER GOING DOWN!" and the carrier-fall log are skipped.
- The stage still clears.

Seen in all 8 Normal/Hard Stage 6 runs. **Fix:** drop the call, or guard it with `typeof`.

### C3. A space-Fusion crate in Stage 9 turns held fire into a self-kill (design call for Mike)
*Corrected after the first write-up, which blamed Cole's Fire + Multi-Lock tier chord (cf1004Cycle). That chord is Fire + Multi-Lock (`y`, Mouse4, pad Y), not Retina, and the audit pilot never pressed it.*

**What happens:**
- In Stage 9's space section (the Tidal Sovereign), touching a purple weapon crate switches the ship to space **Fusion** (`game.js:30478`, `run.spaceWeapon`), announced only by a banner.
- Space Fusion is hold-to-charge (`fusion_0930.js`). Holding fire for 3.10 s is a deliberate ordinary death, per Mike's rule written in that file.

**Effect:** a pilot who holds fire, as most shmup players do, dies again and again. Four of the eight Stage 9 runs lost 300–450 "lives" this way. All of them started at the Tidal Sovereign with the weapon level reading 2–3, which is the space weapon's level, so it is the space path and not Cole's tier-8 MG. I inferred the crate pickup from the code path; I didn't watch it happen.

**Mike's decision (December 6): auto-release at 190%** — applied; see Fixes. Options that were offered:
- auto-release at about 190%;
- a Fusion crate that doesn't replace the laser unless the player picks it;
- a one-time "RELEASE TO FIRE" prompt the first time the charge passes 150%.

### C4. Furious Stage 7 Sumpjaw Pair is a wall
- **HP:** 14,000. The Hard Dredger has 1,579; the Hard Stage 7 boss baseline is 12,466.
- **Time to kill:** with no Retina, still at 7% after 1,470 s. With Retina, 412 s.
- **Normal/Hard Dredger:** 32–113 s.

**Fix:** about 8–9k total HP, or a Retina weak-point multiplier the fight teaches.

## Difficulty ladder (skilled pilot, lives lost per run)

| Stage | Normal | Hard | Furious | Notes |
|---|---|---|---|---|
| 6 | 13 / 15R | 18 / 19R | 34 / 54R | Long stage, see P1 |
| 7 | 8 / 6R | 19 / 27R | 7 (stalled) / 14R | Furious stalled on Sumpjaw |
| 8 | 13 / 28R | 38 / 35R | 52 / 31R | Dracodia dominates |
| 9 | 29 | 24 / 29R | 31 | **Normal ≈ Hard** |

R = Retina run. **Novice** lives:
- Stage 7: Normal 15, Hard 22.
- Stage 8: Normal 58, Hard 60.

Lives per minute in **waves** (skilled):
- Stage 7: Normal 0–0.7, Hard 3.3–4.6, Furious 6.6. A clean ladder.
- Stage 9: Normal 5.36, Hard 5.26. Its miniboss is about 5.3/min on both.

**Stage 9 Normal needs its own tune-down.** Rounds per second: Normal 14.8, Hard 18.4, with peaks of 83–104 on screen.

## Pacing

### P1. Stage 6 is long and empty (fixed by PS1206)
- **Length:** 9–12 minutes of game time.
- **Dead air:** 36–40% of the stage (176–222 s) has no enemy and no round on screen, and the stage clock is frozen about 70% of the time.
- **Where the holds are:**
  - about 45 s of opening with the clock at 0 (s6OpeningActive);
  - carrier-assault holds (overflight, pair-top) frozen at about 18.9 for 1–2 min;
  - post-miniboss holds at about 35.
- **Wave fire:** very low at 0.5 rounds/s Normal, 0.8 Hard, 2.4 Furious (Stage 7 Normal is 4.8).
- **Top killers:** lane dash (game.js:38440), cloud-carrier battery beams (sc12BeamHits), body contact.

**Fix:**
- Cap each hold at about 20 s, or feed a wave while the carrier set-pieces run.
- Raise the Normal/Hard wave fire.
- Cut the opening hold.

### P2. Dracodia runs 7–15 minutes on every difficulty — long by design, not a defect

*Mike's decision (December 6): Dracodia's length is intentional; do not shorten the fight or skip copied forms.*

| Run | Normal | Hard | Furious |
|---|---|---|---|
| Skilled | 409 s | 778 s | 630 s |
| Skilled + Retina | 512 s | 531 s | 573 s |
| Novice | 747 s | 766 s | — |

Normal is as long as Furious because the length comes from form scripting (copies, archive, transformations), not HP.

**Top hits:** optic blast, Luminaire plasma mine, claw throw/claws.

The Herald miniboss (57–134 s) is also fine.

### P3. Siege Fortress kill time ranges from 33 s to 363 s (fixed by FW1206)
*Correction:* the first write-up stated the core opens while 2 or more batteries are dead. In the actual Stage 6 miniboss (`fortress_red_1028.js` + `stage6_reactor_1018.js`), the reactor hatch opens only after **all eight modules** are down (six laser batteries and two passive turbines) and then **stays open**. Normal/Hard only (Furious swaps in Razorwake). The real issue was readability and vertical reach: the hull hovered at `y ~ 72`, putting the turbines (`y ~ 45`) and open core (`y ~ 69`) above a low-held short-range weapon such as the flamethrower, with no on-screen module counter. Fixed by `assets/fortress_window_1206.js` (FW1206); see below.

## Stalling enemies (fixed by BC1206 & PS1206)

| Enemy | Stage | Behaviour |
|---|---|---|
| cloudcarrierbay | 6 | 91 of 120 never fire; on screen up to 38 s (78 s on the Rebel route) |
| xelite_glacierlance | 6 | Lingers 50–66 s, up to 251 s |
| laser / nuclear strategic carriers | 6 | Silent for 22–29 s |
| s8interceptor | 8 | Parks up to 26 s at stage start without firing |
| s8voidjet | 8 | Parks |
| s8scout | 8 | Half never fire |
| s8gunship | 8 | Lingers up to 106 s |
| s7tank, modturret | 7 | Park while the clock freezes at the miniboss (expected) |

**Contra rule:** every enemy on screen should be threatening or leaving. Give parkers a fire-or-exit timer of about 6–8 s, and make the bays launch or shoot.

## Bosses at a glance

| Fight | Time to kill | Verdict |
|---|---|---|
| Warhive (6) | 87–103 s | Good |
| Rough Riders (6R) | 114 s with Retina (Furious) | Soft-lock without a hint (C1) |
| Siege Fortress (6) | 33–363 s | Fixed (FW1206: counter, pulse, lowered hull, core glow/SHOOT!) |
| Dredger (7 mini) | 31–113 s | Good |
| Sludge Emperor (7) | 87–233 s | Good. Killer is s7acid |
| Sumpjaw Pair (7F) | 412 s+ | Too much HP (C4) |
| Herald (8 mini) | 57–134 s | Good |
| Dracodia (8) | 409–934 s | Long by design, not a defect (P2) |
| Tidal Sovereign (9 mini) | 155–247 s | Slightly long (13–15k HP) |
| Current Breaker (9) | 66–103 s | Good |

## Other

- One `S7P113_ART is not defined` in a 9-normal run, probably a load race.
- Server ConnectionAborted tracebacks at shutdown are harmless.

## Fixes applied after the audit (SA1206)

Applied with `tools/qa/stages_1206/apply_fixes_1206.py`, which does exact anchored replacements and writes all or nothing. Verified before and after in real Edge with `verify_fixes_1206.py`; results are in `D:/BOF-work/stages_1206/fixes/`.

| | File | Change | Before | After |
|---|---|---|---|---|
| C2 | `stage6_reactor_1018.js` | dropped the dangling `s6r18Warm()` call | `ReferenceError` on the carrier fall; no Decker line | carrier-fall logged, "CARRIER GOING DOWN!" spoken, stage clears, 0 errors |
| C1 | `nyx_retina_1029.js` | once Nyx is the only ship left and still cloaked for 5 s, Decker says "NYX IS CLOAKED! LOCK HER WITH YOUR RETINA SCAN TO BURN IT OFF!" (repeats every 20 s) | Furious: alone at 130 s, no hint in 60 s | Hard: hint +6 s, killed +46 s; Furious: hint +4 s, killed +38 s |
| C4 | `sumpjaw_tandem_1105.js` | Furious Sumpjaw pair 14,000 → 9,000 total (4,500 each, 50/50 kept) | 7,000 + 7,000 | 4,500 + 4,500 |
| C3 | `fusion_0930.js` | Mike chose auto-release: a held space-Fusion charge fires itself at 190% (the 2x shot) instead of running on to the 200% death | holding fire = repeated overcharge deaths | held 12 s: four 190% shots, 0 overcharge deaths; a 1 s tap still fires a 65% shot; the Stage 9 Normal Retina rerun went 400 lives (316 Fusion, never cleared) → 36 lives, 0 Fusion, stage cleared |

`index.html` cache tags for the three files gain `-sa1206`. `node _BUILD_SOURCE/test_fl.js`: BUILD OK, 0 errors, exit 0.

**Harness trap:** Nyx's cloak owner (NY46) runs only in Stage 6 proper. `rr33Group` refuses `run._gp4StageX`, so a `GP4.routeReady` quick start is Stage X unless `GP4.stage6Only` is set **inside the stage start**. Setting it after `beginStage` races the quick encounter. `audit.py`'s START now takes `stage6Only`.

## Stage 6 strategic carriers fight like a bomber (SB1206)

Mike's reference was a Contra III clip: the cruise-missile bomber that never stops attacking between the missiles it launches. The nearest Stage 6 ships are the **nuclear and laser strategic carriers** (`carrier_assault_1101.js`). They launched one warhead every few seconds and otherwise did nothing; the audit had them on screen 14–23 s with 0 rounds.

New layer `assets/s6_bomber_1206.js`, loaded last; `window.SB1206_OFF=1` disables it. While a carrier is on station and **not** locking a warhead launch, it cycles three warned attacks from its lower wing tips. The sockets were measured from the hull alpha: nuclear cell (40,432)/(472,432), laser (112,440)/(400,440).

| Attack | What it does | Normal / Hard / Furious |
|---|---|---|
| Sweep | the wing tip on the pilot's side swings a wall of `flare` rounds from straight down to down-and-inward; the far side stays open. 3 warning lanes | 11 / 14 / 18 rounds |
| Fireball chain | aimed lane warning, then a tight chain of big flares down it | 5 / 6 / 8 |
| Mines | native `s6mine` actors drop from the wing tips | 1 / 2 / 2 per drop, cap 1 / 2 / 3 |

- **Timing:** warning 0.85 / 0.75 / 0.65 s; rest between attacks 2.4 / 1.9 / 1.5 s.
- **Built on native systems:** rounds, collision, DA13 budgets, mines, warnings and audio are all native. Carrier HP, phases, warhead launches, the assault hold and rewards stay CA111's.

**Probe** (`probe_s6_bomber_1206.py`): carrier HP ×4 so the pilot gets about a minute on station; lives per minute on station, OFF → ON.

| Run | Nuclear | Laser |
|---|---|---|
| Hard (injected) | 0 → 6.2 | 0 → 4.6 |
| Furious (injected) | 1.2 → 2.7 | 4.8 → 7.6 |
| Furious (loaded by index.html) | 1.2 → 4.9 | 4.8 → 3.9 |

- **Read with care:** each run has 1–4 hits, so treat these as direction, not tuning.
- **Where the new hits come from:** flares, mine contact, and warhead blasts that are now harder to dodge.
- **Errors:** none. Frames are in `D:/BOF-work/stages_1206/bomber/`.
- **Not done:** no new art (it uses the game's own `flare` and `s6mine`), no destructible engine pods, no hand playtest.

## Stage 6 strategic carrier fight rework (BC1206, supersedes SB1206)

Mike's verdict on the SB1206 video: "that whole sequence needs so much gameplay improvement". What it showed: each carrier parked at `VH*.47` and was drawn 470 px wide on a 480 x 512 view, so the pilot was always over its deck. It made one thin warned attack every 1.5–2.5 s, had one health bar, and died in a white flash. He approved a five-part rework.

New last-loaded layer `assets/s6_carrier_fight_1206.js` (`window.BC1206_OFF=1` before the stage restores plain CA111). `index.html` now loads it in place of `s6_bomber_1206.js`, which is no longer loaded. CA111 still owns the assault queue, the hold, warhead flight and blasts, and completion.

1. **Movement.**
   - The carrier is drawn at 360 px.
   - It enters on a 3.4 s diagonal crossing pass, then drifts side to side in the upper view (±88 px, faster at each stage, slower with engines lost).
   - It makes warned **rams**: it pulls back, drops about 128 px, holds, then rises.
   - Its hull alpha mask hits the pilot on contact after entry.
2. **Parts.**
   - Two wing guns and two engine pods are native actors (hp, flash, Retina, player rounds) over measured hull regions. Each shows a small health pip.
   - A dead wing gun ends that wing's sweeps, beams, chains, bursts and mines. Engines lost: slower drift and a sag; both lost: no rams.
   - The core (the carrier actor) takes nothing until **two** parts are down. Hits show metal sparks, and Retina skips it. Then the bay opens, glows, shows the native SHOOT prompt, and the game announces "CORE EXPOSED".
   - A broken part is drawn as a darkened cut of the hull art with fire and smoke. Its cut piece tumbles away as debris.
3. **Attacks.** Each attack goes through the native warning, then fires. The warhead launch (CA111 door, lock, `ca111Launch`) is one entry in the book.
   - **Nuclear:** fire-wall sweep, a 17-column bomb carpet with one gap (2–4 rows, gap moves each row), aimed fireball chain, mine drop, ram.
   - **Laser:** a real sweeping beam (`laser_ray` bank, `ep13BeamTouches`), a tracer lattice with one gap, twin aimed gun bursts, ram.
   - Wall rounds bypass the DA13 hold, which would otherwise open holes the warning never showed. DA13's speed caps still apply.
4. **Stages.** At 66% and 33% of the whole pool:
   - rest ×0.8 / ×0.65, and the drift gets faster;
   - sweeps and beams fire from both wings and swing **outward**, so the centre column is the escape;
   - carpets add a row;
   - the game announces "CARRIER ENRAGED" / "CARRIER CRITICAL".
5. **Death.**
   - Native kill at the start (score, drops, assault completion).
   - Then a 3.4 s wreck: blasts walk the hull bow to stern, surviving parts break off, the hull darkens, shrinks and sinks, and a final blast ends it.

**HP.** Core = CA111's pool × 1.7 / 2.0 / 2.2 (N/H/F). Each part = core × 0.47 / 0.45 / 0.45.

**Probe** (`probe_s6_carrier_1206.py`): stage_audit pilot fights to the end and every hit counts as a life. Results before the final Normal HP trim:

| Case | Skilled: seconds, lives | Novice: seconds, lives |
|---|---|---|
| Normal nuclear | 66, 2 | 134, 3 |
| Normal laser | 41, 3 | 44, 2 |
| Hard nuclear | 68, 1 | 70, 4 |
| Hard laser | 50, 4 | 39, 2 |
| Furious nuclear | 47, 3 | 80, 7 |
| Furious laser | 50, 4 | 52, 5 |

- Every fight was killed, with 0 errors from the layer.
- **Lives come from:** beam sweeps, tracers, flares, warhead blasts and hull contact.
- **Earlier tunings:** a first pass with lower HP ended Normal and Hard laser fights in about 14 s. A first twin-beam pass swung both beams inward onto the centre, leaving no escape, so they now swing outward.
- **Bots:** the bot often sits inside the hull, which explains the high contact-frame counts. The novice bot aims poorly at the core, which explains its long fights.
- **Final tuning:** Normal HP was then trimmed (core ×1.7). Under sustained fire the hull no longer washes white, and the carpet warning draws every third column plus both gap edges.
- **After the final tuning** (Normal core ×1.7; beam sweep 1.9 / 1.55 / 1.2 s on N/H/F), re-probed one at a time:

  | Case | Seconds | Lives | Lives/min |
  |---|---|---|---|
  | Normal nuclear, skilled | 60 | 2 | 2.0 |
  | Normal nuclear, novice | 26 | 1 | 2.3 |
  | Normal laser, skilled (before the beam change) | 41 | 1 | 1.5 |
  | Normal laser, novice | 43 | 3 | 4.2 (was 8.1, mostly beams) |
  | Hard laser, novice | 48 | 1 | 1.3 |

  0 errors. The `SF1111_ART` / connection-refused page errors in the first batch came from running two probe servers at once and did not reappear.
- **Frames:** `D:/BOF-work/stages_1206/carrier/`.
- **Not done:** no new art. Broken parts are cuts of the existing hull. No hand playtest.

## Siege Fortress reactor window (FW1206)

Mike approved fixing P3 ("Yes, do Fortress"). Tracing the Stage 6 miniboss (`stage6_carrier_1013.js` → `stage6_reactor_1018.js` → `encounter_revision_1023.js` → `fortress_red_1028.js`; Normal/Hard only, Furious uses Razorwake) corrected the audit note: the reactor opens only once **all eight modules** are down (six laser batteries and two passive turbines) and then stays open.

New last-loaded layer `assets/fortress_window_1206.js` (`window.FW1206_OFF=1` disables it). Presentation and vertical position only — native HP, module budgets, eight-module gate, attacks and death stay untouched:
- **Module readability:** orange pulse rings on every live battery and turbine plus a `MODULES LEFT N` counter cleanly below the nose tip.
- **Lowered hull:** once all six laser batteries fall, the hull eases `+60 px` lower (`y ~ 72 → ~132`) so the two remaining passive turbines come into short-range reach; once the reactor opens, it settles `+80 px` lower (`y ~ 152`).
- **Core alignment:** wraps `er23Fortress` before the reactor attack ticks so reactor aim, warning lanes and red lightning/orb origins match the lowered core (`maxProjDy ≤ 0.3 px`).
- **Open-reactor telegraph:** `REACTOR OPEN` flash cleanly below the nose, pulsing glow around the open core, and the native `bossShootGraphic` (`SHOOT!`) arrow positioned below the MINIBOSS bar (suppressed while `hudCallout` is active so `SHOOT!` never doubles).

**Probe** (`tools/qa/stages_1206/probe_fortress_1206.py`, real Edge, screenshots in `_shots/fortress_1206/`):

| Case | Result | Hull `y` (init → batteries down → open) | Reactor shot `max |dy|` | Errors |
|---|---|---|---|---|
| Normal MG lv3 (ON) | Killed in 27.2 s | 80.2 → 111.3 (+40) / 120.6 (+60) → 143.0 | 0.0 px | 0 |
| Normal MG lv3 (OFF) | Killed in 28.0 s | 80.2 → 75.8 → 63.0 | 0.3 px | 0 |
| Hard MG lv3 (ON) | Killed in 29.2 s | 80.2 → 134.8 → 143.0 | 0.3 px | 0 |
| Normal Flamethrower lv3 at `y=300` (OFF) | Stalled (guns 8.2 s, never opened in 90 s) | 80.2 → 64.7 | — | 0 |
| Normal Flamethrower lv3 at `y=300` (ON) | Killed in 18.0 s (guns 8.2 s, open 14.3 s) | 80.2 → 120.6 → 157.8 | — | 0 |
| Furious Stage 6 guard | Spawns Razorwake (`fwOwned: false`, 0 events) | — | — | 0 |

Visual screenshots verified across all phases (arrival/8 left, batteries down/2 left, reactor open flash, settled core + warning lanes, reactor red lightning firing). `node --check assets/fortress_window_1206.js`, `node --check assets/game.js`, and `node _BUILD_SOURCE/test_fl.js`: BUILD OK, 0 errors, exit 0. No hand playtest.

**Re-probe** (December 7, same probe, current layer): Normal MG ON 27.5 s, Hard MG ON 28.0 s, Normal Flamethrower ON 18.0 s; Normal Flamethrower OFF stalled again with both turbines alive, and this time Normal MG OFF also stalled for 90 s with one turbine left (the first run killed in 28.0 s). That is the original 33–363 s spread, and with the layer on every case killed in 18–28 s. Furious still spawns Razorwake (`fwOwned: false`). 0 errors in every case. Video: `tools/qa/stages_1206/record_fortress.py` → `D:/BOF-work/videos_1206/Stage6_SiegeFortress_Normal_Flame_FW1206.mp4` (23 s, Normal, Flamethrower lv3 held at y=300, invulnerable pilot): batteries down at 8.1 s, reactor open at 13.8 s, kill at 17.8 s. The same recording held at y≈402 never damaged a module, so a flamethrower still has to come up to about y=300 to reach the batteries; the layer only brings the turbines and core into that reach.

## Stage 6 pacing/holds & Stages 6/8 stalling enemies (PS1206)

Mike approved fixing P1 (Stage 6 pacing/holds) and the Stages 6 & 8 stalling enemies. New last-loaded layer `assets/pacing_stalls_1206.js` (`window.PS1206_OFF=1` disables it; `assets/game.js` untouched; `BC1206` strategic carrier fights are never cut short):

1. **Stage 6 opening hold (`s6Opening`):** keeps every radio line, decloak, missile intercept, carrier flyover and assault wave, while speeding `flyover` (1.45×) and `depart` (1.5×), capping post-launch `intercept` at 4.2 s, and tightening inter-wave gaps in `missionAssaultStart` (lane warnings untouched).
2. **Stage 6 Cloud Carrier holds (`pair-top`, `pair-bottom`) & `cloudcarrierbay`:** caps `CC111.nextFire` queue slack (≤ 0.45 s) and closed bay rest so visible bays open and fire briskly (multiple simultaneous warning/beam lanes confirmed in screenshots), and caps Cloud Carrier station time at 20 s (28 s if the exposed hull is actively being burned down), departing cleanly via `CC111`'s native `exit` path so `CA111` releases `stageTimer`.
3. **Stage 6 dead air & wave fire:** feeds light fighter escorts (`s6dart`/`s6skimmer`) during `overflight`/`pair-top`/`pair-bottom` set-pieces and fills > 2.2 s empty-sky gaps during regular waves; raises Normal (1.45×) and Hard (1.30×) storm-fighter fire cadence (preserving N < H < F); caps hovering storm units (`s6lancer`/`s6mine`/`s6buoy`/`s6thunder`/`s6turbine`) at 16 s on screen.
4. **Stalling enemies (Stages 6 & 8):**
   - `xelite_*` aces (excluding Warhive `hivewing`): stay in-viewport and exit cleanly after 14 s on screen (`xelite_glacierlance`).
   - Stage 8 `S811` units (`s8interceptor`, `s8voidjet`, `s8scout`, `s8gunship`, etc.): keep `A.home` inside the live camera viewport, free `S811.heavy` when its holder is idle/recovering, guide parked `entry`/`recover` units into `regularJetAttackRoom`, and trigger `S811`'s native cancel + upward withdrawal after 14 s light / 20 s heavy (7.5–8.5 s if silent).
   - Stage 8 transferred Sentinels (`_ts58Sentinel`, typed `s8gunship`): withdraw cleanly after 20 s or on miniboss/boss arrival.

**Probe** (`tools/qa/stages_1206/probe_pacing_stalls_1206.py`, real Edge, screenshots in `_shots/pacing_stalls_1206/`):

| Case | Metric | OFF | ON | Errors |
|---|---|---|---|---|
| Stage 6 Normal (180 s) | Opening end / Siege Fortress spawn | 49 s / 166.4 s | **39 s / 114.4 s** (−52 s) | 0 |
| Stage 6 Normal (180 s) | Wave dead air / clock frozen / wave rps | 63 s (38.0%) / 130 s / 0.88 | **28 s (24.6%) / 78 s / 1.25** | 0 |
| Stage 6 Hard (180 s) | Opening end / Siege Fortress / wave rps | — | 40 s / 114.6 s / **2.21** | 0 |
| `xelite_glacierlance` (no player fire) | Clears screen | Never (>40 s) | **21 s** (74 shots, exit at 14 s) | 0 |
| Stage 8 Normal (110 s) | `s8interceptor` max parked / `maxOn` | 12.1 s / 15.6 s | **2.6 s / 6.1 s** | 0 |
| Stage 8 Normal (110 s) | `s8voidjet` neverFired / wave rps / dead air | 1 / 2.30 / 8.1% | **0 / 4.12 / 3.1%** | 0 |
| Stage 8 Hard (110 s) | `s8interceptor` max parked / wave rps | — | **2.7 s / 5.12** | 0 |
| Stage 8 `_ts58Sentinel` (`s8gunship`, no fire) | Clears screen | Never (>40 s) | **22 s** (64 shots, exit at 20 s) | 0 |

`node --check assets/pacing_stalls_1206.js`, `node --check assets/game.js`, and `node _BUILD_SOURCE/test_fl.js`: BUILD OK, 0 errors, exit 0. No hand playtest.
