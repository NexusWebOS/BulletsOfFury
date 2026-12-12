## December11,2026 — Whole-game QA pass: Phoenix, corrupted Chronos, brain, weapons, Storm Sovereign gate, renderer perf (QA1211, Claude Code, branch qa-cleanup-1211)

Mike: no demo scope; clean up the game, review bosses, wire the palette-swapped corrupted Chronos/Dracodia, fix the brain, upgrade Phoenix, no slowdowns/memory problems, all weapons upgradeable with correct previews. Plan: docs/CLEANUP_PLAN_1211.md.
- **Phoenix (PH82/PH83/S8C10):** cannon stage adds feather walls (2-lane gap), heat ring (doubles after a pod is lost), core-beam re-lock, sweeping twin guns; bullet-reading evade removed. Swoon stage: Order charge 4.2->3.0 s + second echo on Hard/Furious, ember rain while off screen, Rebirth Nova below 25% HP; wing fans open outward (were crossing); a broken wing drops its fan; talon dive is seat-aware and needs a live claw. Probe tools/qa/phoenix_1211 (furious + `wing` mode), zero errors.
- **Corrupted Chronos (Stage 8 only):** build_s8_chaos_palette_1210.py now copies every body/hammer/arsenal/rage/drac_charge folder plus Stage 5 rings and rage bar into dracodia_chronos_1210/ (alpha and size identical; regular=plum-crimson, chrome=dark iron, rage=violet). stage8_chaos_1210.js swaps them on Stage 8 via XART.releaseRoots (drops _genCells too). Verified: 202 swaps, every drawn Chronos body key on 8 resolves to the 1210 folder; Stage 5 draws none of it. The gold boss-bar fill is Dracodia's per-form stack colour (boss_bars_1008), by design. Pre-existing: the rage body art is clipped flat beside the head (cell edge), same before/after.
- **Brain (Neural Archon):** eye volley eases instead of snapping; sweep passes through the pilot column and is kept in camera space; full remaining path warned; clouds/pulse draw in all attacks; morph hit test scales with art; float offset reset. Trap fixed: the brain rewrite had deleted `const DIFFK`, which threw every frame (froze the eye attack and broke Phoenix tells). verify_brain.py: 25-27 hits on all four sides, death/transition OK.
- **Weapons:** Maverick Homing Lances upgrade L1-5 (DPS 16/39.5/62.5/87.6/117.6), L2-5 icons; missile pickup/Forge bay icons read run.missileLevel; Forge/armory/loadout previews use held level + held variant (Ice Breath) with element level separate; spaceVolleyFire uses preview level; armory slot 1 = FUSION CANNON. 0/344 preview-vs-live mismatches. Ice Breath + fire is orange in live play too (playthrough_1011 pt11FireGeometry): Mike to decide. test_fl/test_polish_0927b/test_repair_0930 assertions updated with comments.
- **Storm Sovereign MK II:** new assets/storm_gate_1211.js (SG1211_OFF=1): reticles + SHOOT! + GENERATORS LEFT on the shield generators, one Decker hint after 7 s, Normal fans drop two adjacent lanes (warning = what fires). HP untouched.
- **Renderer perf:** per-blit save/restore removed from tinted blit helpers and pixel_glow; chronos_glow caches; module masks prebuilt; stage4 missile glyph table hoisted; game.js _mfxtc tint cache capped (LRU 160); l5PrepareFlightArt crops from one decoded bitmap. Furious s1-7 main-thread p50 ~16-20 -> 5-11 ms; frames over budget s1 2536/5420 -> 82/8729. Pixel-identity proved by drawing the same frame both ways. Stages 4 and 6 remain heaviest; ctx.drawImage wrapper (~1549) untouched.
- **Harness:** _BUILD_SOURCE/test_full_game.js boots all 763 index.html scripts in Node (~10 s) and steps stages; the full stage x difficulty sweep stalled on a loaded machine and is not yet a passing gate.
- **Traps:** Stage 8 takes ~140-160 s to load headless (5525 keys, 55 fail to load both with and without the swap) — use 600 s boot timeouts. Many parallel Edge instances grow the pagefile until C: hits 0; run one browser at a time.
test_fl BUILD OK 0 errors; node --check passes on every changed file. No commit/push.

## December9,2026 — Chronos strike motion: faster bank dash, snapping lasers, raking reactor (CX1209, Claude Code)

Mike: banking/sliding and the laser sequences were janky; make them fast, cool and deadly. Measured before (BOSS5 trace): the bank dash stood ~1.0 s, slid 0.45 s, then fired parked; one dash per turn; the unarmed laser glided 160 px/s then stood 1.25 s; flyby crossed at a flat 262 px/s for ~10 s. New owner assets/chronos_strike_1209.js (loaded after CS1209; window.CX1209_OFF=1 restores everything). Bank dash: 0.16 s crouch, warn .70/.62/.55/.50/.45 s, exponential thruster slide (peak ~1,540 px/s measured) firing the whole way and raking the aim onto the pilot, then a re-warned dash back across: 1/2/3/3/4 dashes easy..insanity, each with the native FOV lane and jetDash cue. Laser: snaps into place, fires 3-4 shots, snaps to the pilot's other side and re-warns (2/2/3/3/4 snaps). Reactor wave: beam rakes sideways through the pilot (~230-300 px); the whole swept band is drawn in the green/yellow/red FOV colours with direction chevrons during the charge. Flyby passes ~38% shorter, +1 shot per volley; twin snaps to its spot. Draw: up to 9 deg lean into the travel and additive afterimages above 320 px/s (regular, rage and chromium bodies). Shot origins, hit masks, damage, HP and books are native. Verified: full BOSS5 Normal run (film_moves.py in the session scratchpad) and a forced-wave probe, zero errors; test_fl BUILD OK 0 errors. Follow-up (Dec 10): Furious run with a simple dodging bot (probe_furious.py in the session scratchpad; hits not de-duplicated) - rework ON 286 bank/34 spin hits and reached rage; OFF 352/75 and stalled in chromium at 1974 HP for 260 s; zero errors. The first dash of a chain sometimes slid 3-20 px (native end point next to his position); now its run-up starts 220 px out on his own side of the native end point (aim line unchanged), so every dash slides 170-250 px. Trap: R.direction is the gun's facing, not the travel direction. Follow-up 2 (Dec 10, Mike: the side slide and tilt read weird; wants a fly-off, then back angled with the chaingun, crossing fast): the chromium bank dash is now a strafing run (R.cx.ph brace->lift->wait->pass->drop in cxDashTick): crouch, launch-pose blast straight up off the top with blue hard-pixel foot thrusters, off screen while the strafe lane (alternating high/low, top+92/+130) flashes green/yellow/red with marching chevrons and an entry arrow on his side; he enters from that edge already in the held sc_dash lean and crosses the whole screen at 880-1240 px/s (rank) firing and raking aim onto the pilot, leaves by the far edge, chains back the other way (same 1/2/3/3/4 count), then drops back in from the top on the side away from the pilot into the native strafe-open recovery. b._noHit while off screen. Canvas tilt dropped for the chromium body (sc_dash art already leans); afterimages stay. Furious bot 220 s: 9 strafing runs, reached regular form, 0 errors. Film: _shots/chronos_spritecook_1209/strike_strafe_run.gif and strike_strafe_sheet.jpg. Harness trap: python -m http.server's listen queue of 5 refuses most of index.html's ~760 script requests (random 'X is not defined' boot failures); serve with a ThreadingHTTPServer whose request_queue_size is large. Not yet felt by a human player. Follow-up 3 (Dec 10, Mike: no drawn arrow warning, use the helicopter boss's arrows): the lane's drawn chevrons and entry triangle are gone; cxEntryMarkers draws sonic_effects_1021's edge markers (FOV-coloured bmfx_alert_*_impact_imminent asterisk + two warn_escape_arrow_0916 arrows pointing inward) at the entry edge on the lane; the tinted lane band stays. GIF: _shots/chronos_spritecook_1209/chronos_strafing_run_heli_arrows.gif. No commit/push.

## December9,2026 — Chronos SpriteCook motion: unfold, chromium armour, SSJR, chaingun fire, flyby lift-off (CS1209, Claude Code)

Mike asked for better SpriteCook animation of the ship->chaingunner unfold, SSJR, side chaingun fire, laser flyby and chromium armour, same look 1:1. 14 detailed-mode jobs, each animated FROM the exact in-game cell it replaces (sources + asset/job ids + sha12: _ART_SOURCES/chronos_spritecook_1209/spritecook-assets.json). _BUILD_SOURCE/build_chronos_spritecook_1209.py places every job back on its cell using frame 0's alpha box (frame-0 mismatch <0.5% on all jobs), so starts are the game's pixels. Unfold and armour also END on the game's cell: a second job animated from the end cell doing the reverse motion is played backwards and spliced (white energy flash across the cut); the SSJR eases its last 4 frames onto rage_unarmed_actor 0. Banks (assets/game/shared/combat/chronos_spritecook_1209/, +_hit, spans, core): sc_unfold 26, sc_assembly 20 (replaces the 108-cell chromium_assembly by name), sc_ssjr 24 (rage_ignite exposures 2..23), sc_front_fire/sc_gun_fire 12 (chromium/gun front fire, replacing CM1206's fire loop), sc_fly/sc_rage_fly (flyby depart lift-off and recover landing, .30 s), sc_side_fire(+_left) 12. Owner assets/chronos_spritecook_1209.js (window.CS1209_OFF=1), loaded after CM1206; draw-only: shot origins, hit tests, HP and clocks untouched. Edge BOSS5 Normal invulnerable full fight to 0 HP: all banks drew except side fire, zero errors; test_fl BUILD OK 0 errors. Follow-up (Mike: better strafing to the side and angling the chaingun; he rejected a new side-strafe attack, so none was added): 9 more jobs, one per strike_hover gun aim step, animated from the native bank-dash composite (body pose 8 + support/grip + strike_hover_gun slot), give sc_dash/sc_dash_left (9 aims x 12 frames, left = exact mirror about the pivot +1 px, frame-0 mismatch <=1% of pixels). From the held lean through the volley and recovery (firePose%12>=8) the bank dash draws the loop for the live R.aimStep; muzzle-flash frames (per-frame `flash`) only play while rounds leave, otherwise the loop skips them. Shot origin, aim, hit masks (native strike_hover spans) untouched; window.CS1209_DASH_OFF=1 restores the native composite. sc_side_fire stays built but unused (no held side-on yaw pose in the fight). Unused jobs: laser_fly/rage_laser_fly (beam baked into the body), rage_aura (flames only on arms), chromium_armor (end design drifted). The game's own flyby already has authored side-flight poses that aim the palm blasters, so SpriteCook only adds lift-off/landing there. No commit/push.

## December9,2026 — BOSS5 Chronos fight froze/crashed: lazy sheet decode (HC1209, Claude Code)

Mike: the Stage 5 boss password crashed the game on the new Chronos. Cause: ca1221PrepareArt in assets/chronos_arsenal_1205.js cut all 1,563 CA1205 cells (~380 MB) up front with createImageBitmap(img, rect); Chromium re-decodes the WHOLE sheet on the main thread for every such crop. Measured on BOSS5 Normal (Edge, invulnerable firing bot, 120 s): before 44.4 s of long tasks, worst 7.5 s, fight stalled at 510 HP; after 3.1 s total, worst 0.36 s, full ship->gun->chromium->regular->rage run to 0 HP; Furious 150 s worst 0.39 s; no errors. Fix: sheets are only img.decode()d once, one at a time, and ca1205Atlas draws from the sheet (its existing fallback); lamp strips crop from one bitmap. Same trap fixed in game.js scPrepareArt (stats-screen atlas crops). **Trap: never createImageBitmap(htmlImage, sx, sy, w, h) in a loop — decode once (createImageBitmap(img)) and crop from that bitmap, or draw from the decoded img.** HAMMER/HAMA are the alternate music fights, not this one. Follow-up HC1209b (Mike): the chromium HP bar is now one solid bright #2485ff blue with a pulsing additive glow (stronger while he repairs) instead of the two-tone ca1205_repair_hud strip; the purple under it is his second bar and stays. test_fl BUILD OK, 0 errors. No push.

## December6,2026 — Stages 6-9 audit, fixes, Stage 6 carriers, Siege Fortress window & pacing/stalls (SA1206/BC1206/FW1206/PS1206)

Bot audit of Stages 6-9 on N/H/F: docs/STAGES_6_9_AUDIT_1206.md (harness tools/qa/stages_1206/, data D:/BOF-work/stages_1206/). Mike confirmed Dracodia (P2) is long by design, not a defect — do not shorten it. Fixed: dangling s6r18Warm() call in stage6_reactor_1018.js (Warhive carrier fall threw, Decker line skipped); Decker now tells the player to Retina-scan once Nyx is the last, cloaked Rough Rider (nyx_retina_1029.js; Furious/Hard sat at 20% forever without a scan); Furious Sumpjaw pair 14000->9000 total (sumpjaw_tandem_1105.js). Mike then chose auto-release for space Fusion (the Stage 9 crate swaps it in by touch and held fire overcharged to death): fusion_0930.js now fires itself at 190% (2x shot); the 200% death is unreachable by holding. Cole's tier-8 MG Fusion (cole_fusion_1004l, 315%) is unchanged. Stage 6 strategic carriers reworked as a real fight: assets/s6_carrier_fight_1206.js (BC1206; window.BC1206_OFF=1) replaces SB1206 (s6_bomber_1206.js, no longer loaded). 360 px hull that crosses in, drifts, rams on a warning and hits on contact; two wing guns + two engine pods are native part actors (a dead gun ends its wing's attacks, engines slow it/end rams), the core is armoured until two parts fall; per-carrier warned books (nuclear sweep/bomb carpet with one gap/chain/mines, laser sweeping beam/tracer lattice/twin bursts, both warhead launch and ram); 66%/33% stages; native kill then a walking-blast sinking wreck. Wall rounds bypass the DA13 hold on purpose. Siege Fortress reactor window (P3, Normal/Hard only; Furious stays Razorwake): assets/fortress_window_1206.js (FW1206; window.FW1206_OFF=1) adds live module pulses, a MODULES LEFT counter below the nose, lowers the hull +60 px once all six laser batteries fall and +80 px once all eight modules fall and the reactor opens (wrapping er23Fortress so reactor aim/warnings/shots stay aligned within 0.3 px), plus a REACTOR OPEN flash, core glow and non-overlapping SHOOT! prompt; lv3 Flamethrower at y=300 went stalled(OFF)->18.0s kill(ON). Stage 6 pacing/holds (P1) & Stages 6/8 stalling enemies: assets/pacing_stalls_1206.js (PS1206; window.PS1206_OFF=1) trims Stage 6 opening dead gaps (49->39s), caps Cloud Carrier pair-top/pair-bottom holds at 20s (28s if exposed hull damaged) while keeping bays firing briskly (BC1206 nuclear/laser untouched), feeds light escorts during non-boss holds/empty sky and boosts Normal/Hard Stage 6 wave fire (miniboss 166.4->114.4s, dead air 38%->24.6%, wave rps 0.88->1.25N/2.21H), and enforces Contra fire-or-exit caps on xelite_* aces (excl. hivewing), hovering Stage 6 storm units, Stage 8 S811 units (keeping A.home in-view and unblocking idle S811.heavy/entry/recover; s8interceptor parked 12.1->2.6s, s8voidjet neverFired 1->0), and Stage 8 _ts58Sentinel gunships (never->22s exit). Section in the audit doc; probe_s6_carrier_1206.py, probe_fortress_1206.py, probe_pacing_stalls_1206.py. Trap: Nyx's cloak only runs in Stage 6 proper; a GP4.routeReady quick start is Stage X unless GP4.stage6Only is set inside the stage start. Verified in Edge (verify_fixes_1206.py, probe_s6_bomber_1206.py, probe_fortress_1206.py, probe_pacing_stalls_1206.py); test_fl BUILD OK, 0 errors, exit 0. No commit/push.

## December6,2026 — Chronos living body (PixelLab) and committed fighter charge (CM1206, Claude Code)

Took over the uncommitted CA1205 Chronos rebuild. Gun and Chromium forms were one frozen stance cell; PixelLab loops made from those exact cells now play: hover (8), fire recoil (6), glide lean (3 + mirror). One rejected fire job invented blasts and darkened the core. assets/chronos_motion_1206.js is draw/silhouette only; the rotor, shot origin, lamp light and hit spans follow per-frame measured offsets. window.CM1206_OFF=1 restores the stance. Fighter charge no longer steers after its warning commits: Furious charge hits went 25->0 for a telegraph-respecting pilot (all hits 38->7). Edge full fights: Normal 309s/6 hits, Furious 336s/7, no errors. test_fl 8973 ok, exit 0. Builder/helper/QA: _BUILD_SOURCE/build_chronos_motion_1206.py, chronos_pixellab_1206.py, tools/qa/chronos_1206/. Details: docs/CHRONOS_MOTION_1206.md. No commit/push.

## November11,2026 — Helicopter crashes into the dam under a white fade

Mike corrected Stage1's death exit: the spinning helicopter now hits the actual
central dam gate. H127 brings the dam into view smoothly, holds its framing and
swaps to the destroyed plate at full authored white, then fades back to normal.
Both palettes/difficulties use the route. Native8.6s raid/rewards remain. H126's
default copied-helicopter path is unchanged; only its optional route/swap hooks
were added. 37 scoped checks pass; five Aseprite white states match exactly.
Full suite retains the existing missing difficultyHealthBaseline15 failure.
Docs/sources: docs/DAM_IMPACT_TRANSITION_1111.md;_BUILD_SOURCE/dam_impact_1111/.
This supersedes only H126's Stage1 edge-exit description. No push or installer.

## November11,2026 — Helicopter runaway death spirals

H126 gives every Stage1 helicopter difficulty and Dracodia form1 accelerating
authored yaw, moving cook-off trails, an edge blast and real-airframe shatter.
Six actual hull variants /1776 frames /35 stage-scoped pages; eleven editable
Aseprite documents. Native rewards/Forge drops/HP pools/remaining copies persist.
Stage1 dam6.7s and raid8.6s remain; copy death delegates home/final reform at5.4s.
78 scoped checks pass, including last-copy terminal defeat;33 source exports
match. Full suite retains the existing missing difficultyHealthBaseline15 abort.
Prior owners and game.js unchanged. Docs: docs/HELICOPTER_DEATH_SPIRALS_1111.md;
sources/evidence: _BUILD_SOURCE/helicopter_death_1111/. No push or installer.

## November11,2026 — Animated helicopter gunfire, missiles and blasts

H125 upgrades Dracodia's copied helicopter with four new generated effect masters:
gold muzzle/tracer pulses, red/chromium missiles with animated engine/smoke, and
fuel/metal explosions for native missile interceptions and staggered pod breaks.
2096 frames across seven tagged Aseprite banks /five PNG pages;64 authored headings.
HC79 body, rotor, pod HP, recoil sockets, aiming, warning/counter lanes, native
locks/shootable missiles, sonic/charge/return/death owners remain. D124 unchanged.
55 scoped checks pass;21 source exports are pixel-exact. Successful native
capture has no browser errors. Full suite retains missing difficultyHealthBaseline15.
Sources/evidence: docs/DRACODIA_HELICOPTER_EFFECTS_1111.md and
_BUILD_SOURCE/helicopter_effects_1111/. No commit, push or installer.

## November11,2026 — Dracodia circular optics and purple storm volleys

Mike requested full circular Phoenix/eye laser apertures, stronger Phoenix wind,
an aggressive laser brain, large purple lightning volleys and an animated shield.
D124 now owns those effects/attacks through two appended late scripts. Source-fit
housing collars cover beam corners; generated fire vortex and purple shield use
fixed authored banks. Brain uses2/3-pulse lasers and2/3 committed lightning waves
with adjacent moving safe lanes. Native HP, parts, shield budgets, flashes, pause,
clear, form return and copy defeat remain. 58 scoped checks pass, no browser
errors;18 editable-source roundtrips match. Full suite retains the old missing
difficultyHealthBaseline15 abort. Game.js and prior form owners are unchanged.
Sources/evidence: docs/DRACODIA_ENERGY_1110.md and _BUILD_SOURCE/dracodia_energy_1110/.
No commit, push or installer. Preserve the latest whole-hammer banks below.

## November9,2026 — Quick water mechanics tutorial

Mike removed the tutorial boss and BOB. TS109 replaces the active itinerary with
nine short native-control objectives over authored darkened animated water only.
No academy, escort/exam, element lab, dossier or long debrief. Compact portrait
instructions, actual south-facing twin muzzle/FOV sockets, white hits and native
pickups remain. Preserve protected practice, decline/pause skip, co-op/mode/save
handoffs. 22/22 Chromium checks pass; screenshots inspected. Full suite still
exits1 before assertions: missing retired_art_1022/manifest.json (same baseline).
Source build only; Rev F installer unchanged. No commit/push.
Owner/evidence: docs/TUTORIAL_SHOWCASE_1109.md;docs/qa/tutorial_showcase_1109.json.

## November8,2026 — Windows Rev F published to GitHub

Main and codex/build-2026-10-26 were fast-forwarded. Release:
https://github.com/NexusWebOS/BulletsOfFury/releases/tag/bof-windows-2026-11-06-revf
Complete native installer in2 verified parts; helper ZIP downloads/joins/checks
the original EXE and opens setup. Includes launcher and smaller Stage5 assembly
previews. All8 remote SHA256 hashes and anonymous download samples verified.
Current runtime remains2026.11.06f; all680 shipped JS hashes match source.
Known full-suite missing health-helper failure remains documented. Receipt:
docs/qa/github_windows_publication_1108.json;docs/GITHUB_WINDOWS_PUBLICATION_1108.md.

## November6,2026 — Smaller Stage5 assembly pieces,revision F

Mike requested smaller incoming ship parts. Shared kit cells194.7→64px(about67%
smaller); travel/orbit radius,arrival clocks,central jet and48px completed fighter
retained. Final docking sizes unchanged; SF14 follows the same shared poses.
14 browser checks and9 packaged fullscreen checks pass. Full suite retains old
missing health-helper failure. Owner:docs/SHIP_PIECE_SIZE_1106.md.

## November6,2026 — Stage5 scene restored,revision E

Mike chose original Stage5 starfield/space parallax. Stage5 opts out of LS112's
orbital/Earth override; other layered stages stay active. Dedicated native blue
sky sampler fixes Stage6 city leaking into Stage4 outbound/Stage5 cloud assembly.
Preserve twelve kit pieces,1000px/s travel,white-masked swap,48px craft and shared
countdown/PLAY scroll. D performance/audio/map/flame work retained. Twelve real
Chromium scene checks pass; full suite still stops at old missing health helper.
Owner/evidence:docs/STAGE5_SCENE_RESTORATION_1106.md.

## November6,2026 — Tester feedback repairs,revision D

Tutorial-to-map Enter/Space/Start deployment and quick-click/stale-hover ownership fixed.
Short SFX use a64MiB decoded cache through native gates/mixer;32 voices,priority,
stale/pending cancellation,volume controls and buffered portal echoes. Music/loops retained.
Stage lookup indexed; loading budgeted;134-image kit gate handles deferred boot requests.
6748 Stage5 cells paged losslessly with authored flash/shadow states; original masters retained.
Matched Furious opening36.2→53.7FPS,p95frame83.4→16.8ms,>50ms55→11. Not constant60FPS.
Flame reach+27px; native L5DPS135→291 versus MG288; Ice Breath damage retained.
Pixel/source,live flow/audio/formation/weapon checks and focused source probes recorded.
Full-suite old missing-helper blocker remains; no whole-campaign claim or Git publication.
Owner/report:docs/TESTER_FEEDBACK_REPAIRS_1106.md;_BUILD_SOURCE/tester_feedback_1106/.

## November 6, 2026 - Locked Cole silhouettes and launcher credits (revision C)

Cole main card/roster pilot, actual jet and padlocks use18 authored Aseprite
gray/black banks,450ms per state. Locked-only backgrounds/cards/frame accents
are neutral black/gray. Native password/unlock/deploy gate retained; unlocked
Cole restores original colors and olive backdrop. No live tint/alpha/scale.
Launcher copyright:2026 © COLEFORGE PRODUCTIONS. Footer:THANK YOU FOR DEDICATED
SUPPORT AND APPRECIATION! Exact Pixelmap glyphs including new copyright169.
28 asset/Chromium checks,3 Aseprite roundtrips,6 packaged-EXE checks,
5 launcher checks/48 text fits passed. All18798 installer files verified.
Full-suite baseline missing-helper error persists. No commit/push.
Owner/source/evidence: docs/LOCKED_COLE_LAUNCHER_1106.md and
_BUILD_SOURCE/locked_pilot_1106/. Release2026.11.06c.

## November 6, 2026 - Launcher controls, direct fullscreen, pilot fills, bullet contract

Revision B supersedes the earlier desktop startup description: Bullets of Fury.exe
now starts fullscreen directly; BOF Launcher.exe opens Fury HQ. Proper minimize,
maximize/restore/X and regenerated titlebar with baked Fury Strike lettering.
Nine flat pilot fills replace scrolling selection scenery. Bullet/sonic identity
is protected at birth and before elemental-art classification, plus the final
projectile_contract_1106.js interception invariant. Physical missiles retained.
Native desktop checks +30 collision cases +complete installer/uninstall passed;
all18777 files verified. Long staging paths fixed without system changes.
Core SHA 3c7f044382ba645d43f96dd08b5089f29f1fb250e5ed190c733ba40f5d9beb98.
Report: docs/WINDOWS_LAUNCHER_REVISION_B_1106.md. Full-suite baseline missing-helper
failure persists; no full-suite/whole-campaign/constant60FPS claim. No commit/push.

## November 6, 2026 - Fury HQ Windows EXE, installer and centered Pixelmap UI

Dedicated x64 Windows game host starts fullscreen; F11/Alt+Enter toggle,
game Exit returns to the generated Fury HQ launcher. Native right Retina,
Space missiles and Mouse4/double-right-hold Multi-Retina retained; SS2 art
and game core unchanged (0903eec65a966a55980baef7a2eddf59ab4a3f18a8e77868ccb52fa90d231c91).
New hangar/doors/briefing/emblem artwork and original BOF cues,96 eased door
position keys, cached bitmap blits. Mike's follow-up uses actual Fury Strike
Pixelmap glyphs throughout, centered and fitted using native font banks.
Final installer verifies 18775 files; 4760 install text-fit observations pass.
25 native functional/control/stage/restart checks,15 safety/cancel checks,
4 uninstall checks and final ready-EXE smoke are documented. No full campaign,
full-suite or constant60FPS claim; old missing-helper regression blocker persists.
Per-user install/uninstall, save retention, optional shortcuts and Apps entry;
QA skipped real desktop registration. Includes Microsoft-signed offline runtime.
Single installer: BulletsOfFury-Setup-2026-11-06.exe (3.84GB).
Ready folder: Releases/BulletsOfFury-Windows-2026-11-06/ in Mike's workspace.
Report: docs/WINDOWS_LAUNCHER_1106.md. Sources/evidence own desktop_windows_1106 dirs.
No game.js edit, commit or push for this desktop pass. New WebView2 save origin
is separate from prior browser-port profiles; existing saves are not imported.

## November 5, 2026 - official mouse and keyboard tester ZIP

Right click now Retina; Space missiles; physical Mouse4 (browser button3)
holds native Multi-Retina. Short right tap then second right hold within300ms
also scans; Space fires the native marked-target volley. Menu Space still
confirms. One-time profile migration preserves unrelated and later remaps.
Help updated; context/Back navigation blocked on canvas; focus/pause/scene
changes release the gesture. Core game.js intentionally changed for this task,
LF preserved; test_fl.js expectations updated with CRLF preserved.
23/23 native browser checks and21/21 clean-extracted package checks pass,
all18771 payload hashes/18772 entries verified; all Stage1-9 load/render,
combat sound and restart saves checked. Existing full-suite missing-helper
setup failure persists; no full campaign or physical hardware claim.
START-BOF.cmd + PLAY_LOCAL.ps1 run on Windows without Python/Node installs.
ZIP: BulletsOfFury-Official-2026-11-05-Tester.zip (3.56GB).
Core SHA256: 0903eec65a966a55980baef7a2eddf59ab4a3f18a8e77868ccb52fa90d231c91.
Report: docs/OFFICIAL_TESTER_BUILD_1105.md. Source/evidence own1105 folders.
No commit/push requested; current local production snapshot with all assets.

## November 5, 2026 - Razorwake accelerating offscreen zigzags (RW118 revision)

Mike's Razorwake follow-up is installed: sixteen actual diagonal zigzags go
on/offscreen, accelerate from0.90s to0.36s (2.5x speed), reverse route order
after eight and turn beyond view with existing32-heading hull/gun/exhaust art.
Committed0.80-0.70s warning lanes and native protections remain. Swept contact
prevents tunneling at the higher speed. Native1785HP/gates/attacks/death intact.
33native +6trajectory +4collision checks pass;14preview checks pass.
Uncaptured59.20FPS; final VP8-captured native full fight51.11FPS,
158.523s,60s hold-fire, input-only Cole GOD bot. Earlier H264 capture stalls
are documented; no gameplay timing was changed for capture. Existing old-suite
missing-helper failure remains. Coregame.js/art unchanged; no commit/push.
Owner: assets/razorwake_tempest_1105.js; source: _BUILD_SOURCE/razorwake_zigzag_1105/.
Report: docs/RAZORWAKE_ZIGZAG_1105.md. Review: http://127.0.0.1:65123/?razorwake=accelerating-zigzag-1105#razorwake

## November 5, 2026 - Sumpjaw coordinated tandem and shared health (SJ120)

Mike's latest Sumpjaw pass is installed: no little spread pellets or whole-body
green charge rim; animate only the inside toxic mouth cores and local muzzle.
Six left/right airborne jumps over the pilot, downward large mouth orbs,
aligned dual firing row with joint strafing, split-hop/north exit and real
over/under crossing return. Faster solo survivor retains its native gates.
One top-screen bar with fixed 50/50 shares. Base Furious 14000 HP total,
7000 each; actual Hard Stage7 boss baseline12466. Native NG+17500 total.
Visible airborne heads remain hittable at their actual sockets; shadows do not
block weapons. Native gill gates, white hit expiry and single defeat preserved.
26 native + 6 compatibility +2066 art-frame checks pass;
exact inner-mouth masks and14 preview checks pass. Full native GOD/input-bot
film: 57.34 average engine FPS over 298.703s, 60s hold-fire.
Known older test_fl.js missing-helper failure remains; game.js unchanged.
Owner: assets/sumpjaw_tandem_1105.js. Rebuild: _BUILD_SOURCE/sumpjaw_tandem_1105/.
Evidence/limits: docs/SUMPJAW_TANDEM_1105.md. No commit/push requested.
Review: http://127.0.0.1:65123/?sumpjaw=tandem-final-1105#sumpjaw

## November 5, 2026 - Thunderhead reactor and background cyclone (TC119)

Mike's Thunderhead pass is installed: animated cannon/beam coupling and metal lip;
four independent guns reserve three real allies and one player target in 75% of cycles;
rotating gun/recoil/muzzle poses, upward swirling reactor glass, fading storm shade,
native warning and loud matching lightning. The giant cyclone now uses a turn north,
distant south entry, 4.4s charge, recoil launch, distant recovery and foreground return.
Sixteen authored depth sizes keep all mounts and exhaust together. Modules leave their
original empty hull wells, explode under native unitDeathFX rules and shatter after
physical breakaway. No extra receiver/full dark weapon-shaped wreck is drawn.
Native 6,348 HP and all six gates retained. 31 native, 6 compatibility,
3,127 art-frame/64 mask and 14 preview checks pass. Full native film: 56.75 FPS
over 140.885s, Cole GOD/input bot, 70s player hold-fire, live native allies/audio.
Existing test_fl.js dependency failure remains documented; game.js unchanged.
Owner: assets/thunderhead_reactor_1105.js; sources: _BUILD_SOURCE/thunderhead_reactor_1105/.
Evidence/limits: docs/THUNDERHEAD_REACTOR_1105.md. No commit/push requested.
Review: http://127.0.0.1:65122/?thunderhead=reactor-final-1105#thunderhead

## November 5, 2026 - Razorwake aggressive storm Helix (RW118)

Mike's revised Furious Stage 6 miniboss is installed. New rolling forward gun runs,
three fixed south burst lanes, accelerating/reversed throttle passes, teal source-pixel
charge and a breakable growing wind Helix orb replace the old wind ribbons/tornado book.
Native fatal capture carries the burning wreck above view and crashes it at lower-middle;
the orb exits with the throw and the death banner waits for impact. Native protections,
module hit feedback, intact wings, core gate, damage and once-only defeat remain active.
1,785HP versus the actual Hard fortress's 1,552. Offline hull/wing composition removed
the drawing bottleneck without reducing art quality. Final native fight: 57.10 FPS
through 114.164 s, with no synthetic phases; sixty seconds hold-fire, input-only GOD bot.
33 encounter checks, 6 route checks, 1,601 Aseprite/frame checks, 24 masks and 14 preview checks pass.
Required test_fl.js still fails at the pre-existing difficultyHealthBaseline15 dependency.
Core game.js unchanged. No commit/push requested; preserve other pending changes.
Owner/source/evidence: docs/RAZORWAKE_TEMPEST_1105.md and _BUILD_SOURCE/razorwake_tempest_1105/.
Live review with full fight and separate natural fatal-orb clip: http://127.0.0.1:65121/?razorwake=tempest-final-1105#razorwake

<!-- razorwake-modular-wind-1104 -->
## November5 — Razorwake modular chainguns, hinged wings and wind arsenal

RW117 replaces live Furious Razorwake art/attack book with regenerated intact fuselage/wings and two detachable rotary guns. Actual spinning/recoiling gun mouths fire straight wind-slug streams; strong one-source exhaust uses authored pixel-light grades. Core cyclone1015 charge and accelerating24-pose wing flaps darken the layered city, show the real metal warning and launch a generated sweeping tornado. Preserve native1653HP, two496HP guns/661HP core gate, source-pixel hits, finite wind hazards and once-only native defeat.2620authored/Aseprite-verified frames/656exact masks;35native checks and11preview checks pass. Source-stable native full fight54.83engineFPS, audible and complete. Readiness caching removes repeated scans; separate instrumented profile remains40.93FPS and is documented honestly. Required broad suite retains the pre-existing missing health-helper setup error. See docs/RAZORWAKE_MODULAR_WIND_1104.md; current review http://127.0.0.1:65120/?razorwake=modular-wind-1104#razorwake . Core game.js unchanged; no commit/push.

<!-- sumpjaw-serpents-1104 -->
## November4 — faster articulated Sumpjaw pair

SS116 replaces live SJ98 coiled-plate motion with32-heading heads and ten trailing armor sections, continuous snake curves, circling and96px pounces over the pilot. Alternate direct/overflight strikes use exact open-jaw landing Retinas; fast giant toxic orbs and six-burst acid volleys leave the real mouth with native warnings/audio. Preserve two1448HP native pools, gill/heart gates, individual bars, actual white hits, finite ordnance and once-only native defeat.1040authored/Aseprite-verified frames;28native checks pass. Uncaptured profile59.69FPS; final source-stable native full fight56.41FPS, audible and complete. Full suite retains its pre-existing missing health-helper setup error. See docs/SUMPJAW_SERPENTS_1104.md; local review http://127.0.0.1:65119/?sumpjaw=serpents-1104#sumpjaw . No commit/push.

<!-- thunderhead-modular-1104 -->
## November4 — regenerated Thunderhead, full-body aura and wind cannons

TM115 supersedes live FB112 Thunderhead art/model with a generated empty hull, separate reactor, four actual turret instances and two cyclone-cannon pods.313 authored frames /19 banks, editable Aseprite and exact prompts are retained. Both cannon mouths emit giant animated wind beams during a longer core charge; whole armor and silhouette1015 pulses accelerate continuously. Preserve native6348HP, six-module/core gate, per-piece hit flash, storm book/weather, exact-mask collision and once-only native defeat.37 native checks,313 frame/runtime comparisons,190 masks and11 review checks pass. Final high-quality native MP4 fight 55.74FPS with actual audible cues; allied live profile56.83FPS. Broad suite retains its pre-existing health-helper setup error. See docs/THUNDERHEAD_MODULAR_1104.md and docs/qa/thunderhead_modular_1104. Local review http://127.0.0.1:65118/?thunderhead=modular-1104#thunderhead . No commit/push.

<!-- thunderhead-storm-1104 -->
## November4 — Thunderhead weather reactor

Furious Stage6 Thunderhead now1015 charges its real core, launches cyclone salvo/twin tornado/targeted thunderstorm/giant core-tempest turns, and controls authored parallax clouds/rain/storm lighting over the city. Preserve native6348HP, six-module/core gate, source sockets, recoveries, rewards and the earlier performance correction. New effects use193 fixed authored frames with editable Aseprite sources; scoped PFX13 bypass preserves their pixels.22 native checks,193 Aseprite frame comparisons and11 preview checks pass. Live profile59.93FPS; final native-canvas full fight53.66FPS with audible storm cues and native defeat. Broad suite retains the existing difficultyHealthBaseline15 setup failure. See docs/THUNDERHEAD_STORM_1104.md and docs/qa/thunderhead_storm_1104. Local review http://127.0.0.1:65118/?storm=1104#thunderhead . No commit/push.

<!-- furious-performance-1104 -->
## November4 — Furious boss performance correction

Razorwake first-use shadow compositing, alpha readbacks and giant-sheet uploads are replaced by source-derived prepared shadow pages, exact compact collision bits and lossless small render pages. Same high-quality native profile30.7→58.0FPS; fresh full-fight recording26.7→57.7FPS. Original cells/pivots/HP/attack clocks/warnings/audio and2x ship quality stay. 1,035 masks/1,152 render cells,15,525 native queries and29/29 encounter checks pass. Core game.js is unchanged. Builder, probes, remaining occasional cold-frame limits and full-suite result: docs/FURIOUS_PERFORMANCE_1104.md. No commit/push.

## November4 - Stage 5 ship forming upgrade (Claude Code)

Mike: the space-ship forming was janky. Frame capture (`_BUILD_SOURCE/capture_ship_forming_1104.py`) showed charge looked like drift, scatter barely read, the snap popped (parts stop drawing at 78% while ~60% in, finished ship appears from nothing) and pixelglow just faded the screen white. New last-loaded layer `assets/ship_forming_1104.js` (SF14; `window.SF14_OFF=1`) wraps furyShipDrawPhase/furyIntroWhite: charge tethers + band pulses + pixel core, scatter shock rings, parts close fully onto a white energy silhouette and weld, ship glows from its own silhouette before a stepped whiteout. Clocks, sounds, kit size/orbit, veil and Cole's authored cells kept. Timing identical on/off, zero errors. Read docs/SHIP_FORMING_1104.md; review `_shots/ship_forming_1104/ship_forming_before_after.gif`. Trap: `_pilotKey()` reads `run.pilot` before `pilotIndex`. No commit/push.

## November4 - Wave follow-ups: Stage 6 scene skip, Stage 5 rammer tell, below-screen cap (Claude Code)

New last-loaded layer `assets/wave_followups_1104.js` (WF14; `window.WF14_OFF=1`, or `WF14_TALK_OFF` / `WF14_RAM_OFF` / `WF14_CAP_OFF`). Read docs/WAVE_FOLLOWUPS_1104.md.
- **Stage 6 scene:** FIRE/confirm finishes a line, a second press advances (feedback_1003h had made it auto-only: 87 s for Cole). Line must be up 0.25 s. 24 s when pressing.
- **Stage 5 rammer:** two white blinks + 10 px ease-back during the lane warning (all difficulties, returns to the warned start). Normal: 0.90 s warning, 360 px/s charge. Hard/Furious unchanged.
- **Wave cap:** units fully below the playfield no longer count toward dispatch. One hook line in assets/game.js (after the naval exclusion) calls `wf14BelowScreen(e)`; LF preserved. Measured effect before: 0-2.5 s held per stage.
- **Verification:** `probe_wave_followups_1104.py` 14/14. test_fl stops at the pre-existing `difficultyHealthBaseline15 is not defined` (combat_polish_0927b.js).
No commit/push.

## November4 - Stage 6 fighter rounds readable (Claude Code)

Mike could barely see the new Stage 6 fighters' bullets. Their `_s611Ammo` slug bank had recoloured the amber `mgcf_1_2` source cyan and shrunk it to ~6x2 game px, matching the rain and sky. New last-loaded layer `assets/stage6_rounds_1104.js` (S6R14; `window.S6R14_OFF=1`) draws those rounds from a new bank built from the same source pixels in their own amber, unscaled (~6x14 px) with a 1 px dark seat outline (`_BUILD_SOURCE/build_s6_rounds_1104.py` -> `slug_amber_1104.webp` + `stage6_rounds_art_1104.js`). Draw only; hitbox, speed and routing untouched. Verified in game (`shots_s6_rounds_1104.py`, 341 rounds drawn, OFF restores the old look, no errors); compare `_shots/s6_rounds_1104/compare_crops.png`. Read docs/STAGE6_ROUNDS_1104.md. No commit/push.

## November3 - Wave audit corrected; readability layer (Claude Code)

The wave audit's first numbers came from the observer's **paced inspection mode** and are partly withdrawn. Read the Correction in docs/WAVE_AUDIT_1103.md. Report republished (same artifact): `docs/previews/wave_audit_1103/index.html`.
- **Trap:** `wave_observe_1102.js` overrides `WO16.start`/`input` further down with a one-wave-at-a-time paced mode (`t=Infinity`, adaptive off). For natural pacing use the top-level `wo16Start`/`wo16Input`, and set the difficulty before the stage builds.
- **Withdrawn:** 40-66% quiet, Stage 9 quiet, reversed scaling on Stages 4/9, Normal results for Stages 6-9.
- **Natural:** fire, speed and wave count rise N -> H -> F everywhere. Novice deaths/min peak at Normal Stage 2 (4.46, firewalls/debris), Normal Stage 5 (1.7, s5rammer contact), Hard Stages 2/8 (~5.6), Furious 2-4 on most stages. Pacing is tight (<=9 s gaps). Stage 6's ~58 s gap is the unskippable team-argument cutscene (fb2Talk; feedback_1003h removed tap-to-advance), not the carrier hold (~10-13 s each, verified with `diag_s6_hold_1103.py`).
- **DA13 natural on vs off:** Normal -33%, Hard -20% (Hard 4/6/7 slightly up, within noise).
- **New layer** `assets/readability_1103.js` (RD13; `window.RD13_OFF=1`): threat pips on enemy rounds inside explosions (explosion size kept per Mike's +25% rule), and warning lanes beyond the two most imminent are dimmed to 35%. docs/READABILITY_1103.md; `probe_readability_1103.py` 4/4.
- **Open:** Stage 6 cutscene has no skip, below-screen units counting toward the dispatch cap, the dead density dial, Stage 5 rammer tells.
No commit/push.

## November3 - Normal/Hard difficulty assist (Claude Code)

Built from the wave audit. New last-loaded layer `assets/difficulty_assist_1103.js` (DA13; `window.DA13_OFF=1`). It is active only on Normal/Hard during regular waves: never with a boss or miniboss up, and never on Furious, Insanity or Easy. Read docs/DIFFICULTY_ASSIST_1103.md.
- **Fire budget:** eShoot/eShootT are wrapped outermost with a per-frame gate. Over-budget rounds (N 25 live / 1.5 aimed per s; H 45 / 2.5) are spliced out in place and held as one frame group, then released whole within 0.6 s. Nothing is deleted, and callers keep their objects.
- **Speed caps:** aimed 260/360 px/s, pattern 330/420, applied every frame. They scale spd, _maxspd and speed too.
- **Stage 2 hazards:** the firewall falls in 1.7/1.45 s with a 0.24/0.30 catch box (refused via a wfxUpdate stack check). Debris: every 2nd/4th chunk dropped at launch, 65%/80% hit radius, and path dots. The firewall alarm stays off (0801ad).
- **Stage 8 beams:** +0.3/0.15 s dodge time added when the lanes commit.
- **Mercy:** Normal halves the budget for 8 s after a respawn.
- **Measured** (novice lives/min, on vs off): Stage 2 Normal hazard-aware 3.31 -> 1.76; hazard-blind N 3.91 -> 2.98, H 5.22 -> 3.58; Stage 7 Normal 1.03 -> 0.50. Others are within noise.
- **Verification:** `probe_difficulty_assist_1103.py` 15/15.
- **Trap:** extending A.warm at tell start delays the s811 lane lock (A.warm*.5) and aims beams better. Add the time after A.committed.
No commit/push.

## November3 - Wave pressure audit, Normal/Hard/Furious (Claude Code)

Analysis only, no game files changed. Report: `docs/previews/wave_audit_1103/index.html` (private artifact); method, results and traps in docs/WAVE_AUDIT_1103.md.
- **Method:** `measure_waves_1103.py` + `wave_telemetry_1103.js` drive today's WO16 observer (difficulty substituted, reinforcements on, bosses suppressed) with novice and skilled dodge bots, counting every playerHit as a life.
- **Findings:**
  - Stage 2 is the hardest stage on Normal: 5.1 lives/min, all from firewalls and debris.
  - Stage 7 fires 6-12 rounds/s.
  - Difficulty dials miss stage-owned guns: Stage 6 rounds measure 276 px/s on every tier, and Stage 9 and Stage 4 fire less on the higher tier.
  - 40-66% of seconds are quiet.
  - Deaths come from speed, aim and hazards, not density.
- **Recommendations:** an eShoot fire director with per-difficulty budgets; split aimed/pattern speed; Normal-specific hazard tuning; repair the stage curve; a mercy window; readability caps.
- **Traps:**
  - mapScroll only advances in drawWorld, so harnesses must draw.
  - Wait for stageLoadReady before stepping.
  - WO16 is const.
No commit/push.

## November3 - Projectile gallery and pixel-glow pass (Claude Code)

Mike asked for a webpage of every projectile and how it animates, then a pass on the lacking or janky ones: pixel glow, snaking, effects he did not know he needed. Read docs/PROJECTILE_FX_1103.md.
- **Gallery:** `projectile-gallery.html` (serve the repo, bof-static 8766). It shows 286 distinct projectiles (34 player, 252 enemy/boss; enemy signatures carry their stage, and registry duplicates fold by art key), filmed before/after through the shipping drawBullets chain by `_BUILD_SOURCE/capture_projectile_gallery_1103.py` with the PG3 harness. Coverage: all stage slices, minibosses and bosses, every pilot and weapon, space weapons, missiles, charge shots, plus a registry pass, whose clips are labelled out of context. Media: `_shots/projectiles_1103/{before,after}`.
- **Audit before:** 21 rounds lit with soft shadowBlur, 37 still. Stage 5 waves issued 3418 blurred draws in 10 s, and round drawing cost 103 ms a frame.
- **Pass:** new last-loaded layer `assets/projectile_fx_1103.js` (PFX13; `window.PFX13_OFF=1` disables; `PFX13.cfg.{glow,inner,trails,pop,rim,graze}`). It converts blur to hard pixel rings grown from each sprite's own silhouette, adds inner light from the art's own hot pixels, snake/streak/ember trails walked along the flight path, a spawn pop, a dark threat rim on enemy rounds and a graze flash. It also warms Yuri's Lightning Orb art. After: blur 21 -> 2 (both are the Stage 5 bomber's FOV warning lines drawn inside the bullet pass, not rounds), still 37 -> 1 (approved spaceLaser L5 pulse); Stage 5 103 -> 4.9 ms; other stages cost +0.25-0.8 ms.
- **Trap:** drawBullets is a chain of about 15 wrappers. Some draw effects after the base, and some swap the arrays for filtered copies. Never call it per round, because that multiplies beams, shields and debris. PFX13 runs the chain once and, for its duration only, watches `Array.prototype[Symbol.iterator]` to learn which round is drawing.
- **Trap:** the game's image queue advances inside loop(). With shoot.TRAP_RAF, lazily requested art never decodes while stepping by hand, so pump the trapped loop with wall time before filming.
- **Trap:** fights are not deterministic run to run even with the module off. Prove renderer-only by drawing the same frame both ways, never by comparing two runs.
- **Verification:** `probe_projectile_fx_1103.py` 14/14. The same frame drawn both ways leaves every round and the RNG identical; no blur reaches the canvas; cost stays within budget; zero errors.
- **Suite:** test_fl exits 1 before its summary with `difficultyHealthBaseline15 is not defined` in combat_polish_0927b.js, another session's uncommitted edit. The failure is identical with PFX13 removed.
- **Second review** (Mike: frames cut off or extra, s8/s9 needles turning blue, s6omega must hold size). New audits: `audit_projectile_frames_1103.py` (every filmed frame), `audit_projectile_reels_1103.py` (every source reel in-game) and `audit_projectile_clean_1103.py` (every cell the cleaner touches, before/after). Fixes, all in PFX13 with the art files untouched:
  - cell hygiene clears baked or bleeding straight-edged slivers (the Stage 5 mine bar, the water-orb stub);
  - premium `bpfx_proj_*` reels are warmed and drawn only when all 8 frames are ready, so rounds no longer flip art frame by frame;
  - Herald dark claw needles keep their red art;
  - the s6omega frame and the ice-missile crystal are held (that missile was looping the Cryo MUZZLE reel);
  - s9lattice/s7spore bloom once, then hold the plateau;
  - a pixel orb covers rounds whose owner draws nothing while art loads (the Herald chaos orbs);
  - trails are subtler, and graze is sparks only.
  Final films: 276 distinct, blur 21 -> 2 (bomber warning lines, not rounds), stills -> 0. **Traps:** a Playwright `route()` interceptor deadlocks once a long evaluate() issues requests (0% CPU stall), so the capture no longer uses one. Enemy gallery clips must be keyed per encounter, because fights are not deterministic.
No commit/push.

## November2 — Normal/Hard/Furious boss films, storm encounters and audio quality

Complete57-film library: all Stage1–9 minibosses/bosses plus both Stage6 routes,19 per difficulty. Native inputs, initial level5Cole, labelled invulnerability, no enemy HP/phase/attack-clock writes after fresh spawn. Normal6–9 remain review-only; campaign still ends5. Actual Dracodia rebirth, all4copies, protected final pool and native defeats are recorded on all3 difficulties. New local comparison page includes per-difficulty players, audible selection, seeking and transformation/copy chapters. Stage2–5 Furious concept boards are proposals only.

FB112 owns Furious-only Razorwake (Stage6mini) and Thunderhead (left Stage6boss), with38 source-derived even-cell banks, actual modules/sockets/alpha targets, full native budgets/defeat, warnings, ordinary unshootable wind rounds, tornado/electric/hurricane turns and hit flashes. Existing Sumpjaw pair stays Stage7Furious. Rough Riders/StageX remain native. AQ112 adds shared post-mix headroom with native gains/filters/gates retained.603cue/366exact-source audible tests,136enemy/108weapon/18missile/15pickup route cases,9specials/41music routes pass. Mute/resume pass. Native29+6, collection20, browser playback57 and page11 checks pass. Full test_fl still exits1 before assertions/summary on missing ignored retired-art manifest. Razorwake capture still averages~41fps despite55–58fps isolated gameplay; Thunderhead~59fps. Preserve this review limitation.

Review http://127.0.0.1:8805/current/boss-comparison-1102.html . Sources/prompts/rebuilds/receipts: docs/FURIOUS_ENCOUNTERS_1102.md and docs/BOSS_COMPARISON_1102.md. Media archivedD with validated junctions, existing previews preserved. assets/game.js/test_fl.js untouched by this pass. Concurrent Current Breaker guard/cast/storyboard/S9F work retained. No commit/push.

## November2 - Current Breaker guard: survives his transformation, warned shoves and rollers (Claude Code)

Mike asked for an inspect/fix/upgrade of the Current Breaker after the CB112 liquid-arsenal pass. New late layer `assets/current_breaker_guard_1102.js` (CBG), loaded after current_breaker_1102.js. CB112's file is untouched; `window.CBG_OFF=1` disables the layer.
- **Inspection:** CB112's side-wave lanes are confirmed. With `probe_s9_fov_1101.py --types cbreak` (env GROUP=1 prints per-attack coverage), flight rounds at 0/180 deg land inside the warned rows.
- **Before, death:** a Stage 9 loadout holding fire (about 144 dps measured) killed him in about 1.5 s, while he was still the entry orb (210/241/278 HP). The player never saw the arsenal.
- **Before, warnings:** only the first of three tidal shoves had a lane (2/6 rounds warned), and the 16 background rollers had none.
- **Now, liquid phases:** the orb entry, transformation, marble orb and reform absorb ordinary hits. Rounds splash as small water rings, with no damage and no damage flash.
- **Now, depth:** he leaves `spaceTargets` and `_lockTargets` while he is in the background, so rounds pass over him. The missile-reflected roller counter (cb112Effects -> hitEnemy 22) still lands.
- **Now, HP:** recomputed through S911's own `difficultyHealthBaseline15` call at 4x the definition: 840/966/1111 (Normal/Hard/Furious). This keeps the 1.15/1.3225 curve within CB112's 1-HP check.
- **Now, held fire from directly underneath** kills him on the first flight pass (Normal, ~13 s), the return pass (Hard, ~15 s) or during the tidal shove (Furious, ~24 s).
- **Now, warnings:** the palm lanes are redrawn 0.6 s before tidal volleys 2 and 3, and a tracking aim lane runs from the casting palm for 0.35 s before each roller. Coverage is now tidal 6/6 and rollers 16/16, worst miss 1 deg. Grenades and marble pulses keep their ground reticles.
- **Verification:**
  - `probe_current_breaker_guard_1102.py` 31/31 on N/H/F.
  - The CB112 probe and campaign probe, run as copies writing to `_shots/cb_inspect_1102/their_probe/`, pass 22/22 and 1/1.
  - Phase sheets from `shots_current_breaker_1102.py` (`--fire` for the firing arm) are in `_shots/cb_inspect_1102/`.
- **Open for Mike:** the flight-warn side rows forecast five rows a side, so they paint most of the screen for 0.85 s. That is accurate, but heavy.
No commit/push.

## November2 — Current Breaker liquid arsenal and counters

CB112 owns Mike's new Current Breaker sequence: fast internally lit orb approach, liquid1015 formation, alternating palm-grenade bank, true overhead north/south passes with horizontal side-wave FOV, nine-direction marble pulses, timed open-palm tidal shoves, background yaw/charge and counterable Falva-derived water rollers. Physical missiles return rollers into depth for22 native damage; regular weapons splash harmlessly; intact contact kills. Retain ten even-cell banks/common pivots and palms, native HP/alpha/hit flash/mixer/interception/death owners. The casting stance settles at world centre so native camera movement cannot clip it. Current's queued/live interlock holds the authored miniboss threshold clock without stopping combat/input, preserves later waves and resumes miniboss first; finite actor-age exit remains. S9F follow-up's Current side-wave issue is resolved using the same60Hz forecast/release ticks and sockets.22 focused native checks,1 real-schedule campaign check,14 decoded playback/desktop/mobile/guide checks pass. New roughly48s audible native-input film labels invulnerable assistance; no enemy HP/phase/attack-timer writes. Only Current's19-enemy page/154-card guide film changes. Full test_fl still exits1 before assertions/summary on missing retired_art_1022/manifest.json. Review http://127.0.0.1:8805/current/current-breaker-1102.html . Source prompts/builds/evidence: docs/CURRENT_BREAKER_1102.md. Preserve concurrent S9F/cast/storyboard changes. No commit/push.

## November2 — Expanded pilot performances and framed Chronos dialogue

Mike approved the cast likenesses and requested seated/dispatch, walk/run, emotional/action frames, pilot/ship stills and GitHub upload. CP112 adds 198 authored 768x1024 full-body frames (22 per pilot, 252 total), nine 1536x1024 illustrations guided by fresh actual aircraft exports, and a framed 512x512 Chronos close-up through the four native dialogue aliases. Fixed pivot384,960, common proportional bank scales, actor/prop component masks, raised cheer feet and lower seated/floor silhouettes; authored four-key strides, no static rotation/mirroring. Native dialogue/ending fade/gameplay owners preserved. Combined gallery now includes six categories, stride playback and light/dark/checker backgrounds, with portable embedded previews and full PNG links. Source prompts/PNG/reference hashes, builders and final native QA receipts: docs/CAST_PERFORMANCE_1102.md. Full test_fl still exits1 before assertions/summary on the missing ignored retired-art manifest. GitHub publication is explicitly authorized and scoped to this cast task; unrelated work remains untouched.

## November2 — Chronos helmet avatars and nine-pilot full-body pose library

Built-in image_gen supplied four canonical Chronos visor/horn/dome avatars and54 full-body pseudo3D key poses, six per Fury pilot. Current native portraits guide likeness (Yuri mohawk/beard, current glasses); original body costumes retained. C112 replaces four Chronos portrait aliases, preserving native dialogue/ending whitening; pilot library is opt-in for future scene direction.512x1024 bodies/common ground pivot,512x512 heads, one source scale per bank; full source/prompts/crops/hashes retained. Native Chromium79/79, no errors; actual all-nine pose strips and first-contact/compact dialogue reviewed. Full suite remains exit1 before summary on missing retired-art manifest; older dialogue-fit fixture also fails identically with these scripts excluded. See docs/CAST_CINEMATICS_1102.md, review docs/previews/cast_cinematics_1102/standalone.html. No game.js/test edits, commit or push.

## November2 - Dialogue storyboard with real frames (Claude Code)

`docs/previews/storyboard_1102/index.html` (published as a private artifact) holds 29 scenes and 199 shots in four acts: opening, between levels, in-game and finale. Each shot is the real game frame plus speaker and full line, with Cole as the lead pilot.
- `capture_storyboard_1102.py` renders every line through BOF_STORYBOARD.preview, the Storyroom Shot path, waiting for that line's art to decode and its text to finish typing. It captures the Chronos arrival radio and the Stage 6 opening radio from the live fights; s6Opening.radio keeps its line in `full`.
- `build_storyboard_page_1102.py` embeds the frames into the page.
- **Traps:**
  - The opening narration preview renders black. Capture it from the end of the native opening instead (finaleAt to end is only 6 s).
  - The rebel/Stage X/Dracodia director lines play over the live fight in game, but render on the Storyroom backdrop in rehearsal; the page labels them.
No commit/push.

# November1–2 shared difficulty steps / all regular-wave films

Mike selected both turret aiming and firing speed, enemy/shield/helper/boss HP, and Furious films. assets/difficulty_rules_1101.js owns Normal1 → Hard1.15 → Furious1.3225 from Normal budgets; explicit native migrations belong to install_difficulty_rules_1101.py. Preserve warnings, flight, ordinary-bullet interception, native pool/part/death owners and separate Easy/Insanity tuning. Stage6 carrier waves now hold/resume through temporary radio dialogue instead of withdrawing.

Review: http://127.0.0.1:8805/current/all-waves-1101.html . Ten fully decoded audible H.264/AAC films total986.02s (16:26),260 unique scheduled entries /313 chapters, all nine levels and both Stage6 routes, no bosses/minibosses. Labelled invulnerable native-input observer; finite authored books, endless adaptive extras held, original level lengths/scenery retained. StageX is boss-only. All four carrier assault completions verified on both routes.48 focused native checks and30 Chromium decoded chapter seeks pass; desktop/mobile controls and source hashes verified. Stage7 capture averaged35.02 render fps (other films58.4–59.5), retained as a performance follow-up. Full test_fl still exits1 before assertions/final summary on the existing missing UNUSED_ASSETS/retired_art_1022/manifest.json. Sources, film method and receipts: docs/DIFFICULTY_WAVES_1101.md. No commit/push.

## November1 - Stage 9 FOV, firing direction and first balance pass (Claude Code)

New layer `assets/stage9_fov_1101.js` (S9F), loaded after stage9_schedule_1101.js. S911's files are untouched. Measured with `probe_s9_fov_1101.py` (Furious):
- **Before:** gun attacks (burst, water-fan, gravity-orbs, radial, nine-orbs) had no FOV lane; S911 drew lanes only for beams and dashes. Flying types re-aimed mid-volley; dash guns kept stale angles (kamikaze miss up to 101 deg). The Gravity Leech fired from off-screen at the wall (Stage 9 world is 680 px, camera 480 px). The Comet fired on its first visible frame. The Gate Turret water fan put out 13.2 rounds/s.
- **Now, FOV:** lanes, fan lanes and radial spokes are drawn through every tell, and the warned share is 100% on every gun type.
- **Now, direction:** gun angles (or the fixed-gun heading) lock when the tell commits, and dash guns face the dash line. Median warning-to-round miss is 0-11 deg, worst 16 deg.
- **Now, visibility and balance:** tells hold and shots are refused while the unit's centre is off-screen. The Comet warns for 0.55 s first. The Gate's water fan alternates corner pairs (6.6 rounds/s).
- **Follow-up:** spinners (Ring, Beacon, Singularity) draw faint spokes between radial volleys, pre-rotated to the next volley; worst miss is now 2-4 deg (was 16-79). Skimmer and Manta volley/dash beats are x1.3: Skimmer 7.9 -> 6.6 and Manta 7.6 -> 6.6 rounds/s. Visual sheet of every type at tell end and release: `shots_s9_tells_1101.py` -> `_shots/s9_tells_1101/`. Grenades already draw a ground reticle at their target.
- **Left to the Current Breaker owner** (`current_breaker_1102.js`, active work): during flight-n/flight-s it fires cb112Wave sideways (0/180 deg) every 0.3 s, but only the vertical flight lane is warned. No commit/push.

# November1 Stage9 distinct fleet palettes

Mike requested hull palette variety. The existing Stage9 source builder now exports black/cobalt Interceptor/Jumper/Harrier; violet/pink Spinner/Laser Ring/Prism Beam/Prism Orb; black/rose Gate/Gravity Leech/Minelayer. Nine other models and all ordnance/exhaust retain exact bank hashes, including Current Breaker. The generated three-ship guide supplies material colors only; actual authored shapes/modules retain exact alpha, even cells, pivots and sockets across96 recolored banks.35 native pixel/hit/attack/emitter and14 decoded playback checks pass (49 total). Ten fresh native-input films total167.79s at59.6–60 native fps with audible unclipped audio and replace only affected preview entries;144 other cards retain their existing clips. Full test_fl still exits1 before assertions/summary on missing ignored retired_art_1022/manifest.json. Source ownership, exact prompt/recipes and verification: docs/STAGE9_PALETTES_1101.md. No game.js change, commit or push.

## November1 - Forge elements read on the enemy (Claude Code)

Mike: toxic does slow damage and flashes green; electric wraps targets in lightning swirls, chains static damage and flashes yellow/blue/white; wind flashes teal and kicks back; chromium flashes gray and does metallic damage. New last-loaded layer `assets/elemental_status_1101.js` (EL11). The native infusionOnHit, poisonTick, chainZap, the audio_wind_1010 gust and the chromium mirror all stay. EL11 adds:
- an element status per target, for bosses too;
- `hitFlashColor`, which previously allowed only fire-crit red and ice blue, now returns each element's colour while that status is live (toxic: for as long as the poison runs);
- the authored l21 lightning-wrap banks drawn behind and in front of struck and chained units;
- a guaranteed one-jump static chain at level 1;
- a level-scaled wind kick that stops at the playfield top edge so units are not culled;
- a chromium metallic bonus (15% + 5% per level) with steel sparks.
`probe_elemental_status_1101.py` 13/13. Real starter gun at Forge level 3 into three held Slime Jets: toxic 22 dmg after firing vs 8 baseline; electric chain 130 to neighbours; wind kick 83 px; chromium +30% damage. Shots: `_shots/elemental_status_1101/`.
- **All weapons and bosses** (`probe_elements_wide_1101.py`): 109/109 for 9 Forge weapons x 4 elements, including the Lightning Orb (Yuri only; the probe grants its unlock). 47/48 on the Stage 1/2/5 bosses and the Stage 4 miniboss.
- **Natively, Forge elements never touched bosses or minibosses:** infusionOnHit only runs in _hitEnemyCore. EL11 now adds boss-safe procs on hitBoss, hitSubBoss and hammerBossDamage, the last for Chronos and the Stage 8 Hammer form, throttled to 0.1 s:
  - colour on every element; toxic poison ticks of 1+lv every 0.4 s;
  - an electric swirl (capped at 300 px) plus a static chain into nearby enemies;
  - chromium's metallic bonus; wind flashes only and never moves a boss.
- **Natively, space stages carried no element at all:** spaceLaser, spaceVolley, spaceShrapnel and spaceFusion were missing from INFUSION_CARRIERS. EL11 adds them.
- **Chronos's opening shield** absorbs hits before hammerBossDamage, so no element triggers until it drops. That is by design; the one probe miss is always the first element window.
- **Probe trap:** rounds lock their element on their first live frame. Clear pBullets when switching run.infusion mid-test.
No commit/push.

# November1 Current Breaker overhead flight follow-up

Mike added top-down flying sprites after the frontal-facing correction. CF111 in assets/current_flight_1101.js now uses eight authored overhead directions and registered palm fire for flight, with baked source-pixel liquid launch/return transitions. Frontal transformation/casts remain canonical; the former all-flight-front rule is superseded only for flying.23 sources/177 banks; other18 models retained.30 native pixel/attack checks and8 decoded playback checks pass. Current alone has a fresh29.14s audible native-input film; all153 other guide cards remain unchanged. Full test_fl still exits1 before assertions/summary on the existing missing retired_art_1022/manifest.json. Source/rebuild/receipts: docs/CURRENT_FLIGHT_1101.md. Review: http://127.0.0.1:8805/current/stage9-water-refit-1101.html#enemy=stage9-cbreak . No commit/push.

# November1 Stage9 water roster / front-facing Current Breaker

Current local review: http://127.0.0.1:8805/current/stage9-water-refit-1101.html#enemy=stage9-cbreak . Nineteen fresh native films total327.12s;154 guide cards retain135 unrelated entries. S911 gives Stage9 distinct fighters, crystal/ring/gate vessels, physical mine laying, pink Comet, a bright nine-way Beacon with serpent shield, single-hull twin-beam gunship, water iris-gun Harrier, unshielded pink/blue Manta and tidal-wave fighter. Mike's explicit correction is baked into Current Breaker's canonical body,29-cell liquid transformation and8 action poses: directly facing us, including Superman flight, with one fixed chest unit and actual hand emitters.22 selected sources/171 even banks preserve native HP/shield/flash/audio/ordinary-bullet rules and physical mine/grenade interception. Heavy beams take turns and waiting entries hold position. Separate S9S111 moves Current from the too-late38.85 wave to12.05 without changing the42s stage or native mini/boss gates; native-input campaign verification sees him transform/attack in the regular section.211 focused native/pixel/campaign/playback checks pass, all films fully decode with audible unclipped AAC. Required full suite still exits1 before assertions/summary on missing ignored retired_art_1022/manifest.json. Event Horizon, Tidal, StageX and other stages retain native owners. Sources, exact front-facing correction, rebuilds and evidence: docs/STAGE9_WATER_REFIT_1101.md. No commit/push.

## November1 - Stage 7 twin guns fire both barrels; Brood Sentinel flies, fans and claws (Claude Code)

Mike reviewed the Stage 7 refit films: twin guns were not dual firing, and the Brood Sentinel needed bigger shootable flies with blood bursts, three fly fans per maw cycle and a wind-back/forward claw strike.
- **Dual fire (root cause):** `overnight_combat_1005.js` refused any ordinary round (mg/s6tracer/s7laser) within 0.08 s of the same owner's last one in Stages 6-8, so the second barrel of every same-frame volley was dropped. Measured on Furious: tank 88/88 second-barrel rounds refused, relay 161/161, crescent 80/80. Same-frame shots from one owner now count as one volley (up to 4 barrels); the 0.08 s spacing still applies between volleys. After: tank 49/49, relay 52/52, slime 46/46, barge 9/9/9/9, crescent 16/16. `probe_s7_dualfire_1101.py`. Stages 5/6/8 were then audited the same way (`probe_refusals_1101.py --stage N` wraps the outermost eShootT and logs every request per owner/frame): Stage 6 had the same loss. A/B with the old rule restored: the Dart dropped 3 of its 4 s6tracer rounds per volley (S611 shots 5 -> 20 after) and the l6v route jets about half their twin-MG rounds (51 -> 92). Stages 5 and 8 refuse nothing (their kinds are outside that rule). The s1jetbomber_b refusals are _ai27Held legacy jetTick fire, deliberately held by combat_ai_0927 for its own committed release. Visual pass of all 59 Stage 5/6/8 review films: no other missing fire; the Stage 5 Debris Skimmer fired one pair every ~6.6 s. Mike asked for more: `stage5_amplify_1101.js` skimmer pass now banks its nose onto the pilot for a 0.7 s strafe every 1.5/1.25/1.0 s (N/H/F) while the hull keeps drifting along its weave line (no closing ram); pairs every 0.24/0.20/0.16 s during the strafe, and it still only fires while facing the pilot. Pairs per pass 2->10 Normal, 3->13 Hard, 3->14 Furious (`probe_refusals_1101.py --stage 55`). A few Normal pairs are _ai27Held by the native just-arrived/flinch/too-close fairness gate, as intended.
- **Brood Sentinel:** new late layer `assets/brood_sentinel_1101.js` (BS111, after stage7_amplify_1101.js; S711 keeps actor/shield/HP/flash/death). Claw tell rotates both scythes outward and back (tips over the shoulders), they stay back while the body launches, then swing forward across the target; contact only during the swing. Maw fires 3 fans (7/9/11 flies on N/H/F, 1.45-1.85 rad wide, half-lane shift between fans) then closes. Flies are drawn at 64 px (30 px hitbox), shootable (1/1/2 HP), no homing (wing-beat wobble only), and any fly that dies in flight bursts into blood. Blood art is built offline from the authored fx_0918 toxic burst (alpha/silhouette kept, luminance mapped to a blood ramp) by `build_brood_blood_1101.py` into `assets/game/levels/stage_07/enemies/brood_1101/`. `probe_brood_sentinel_1101.py` 28/28 (its firing arm keeps the Brood's HP topped up so only flies die). Frames: `_shots/brood_sentinel_1101/`.
No commit/push.

## November1 - Easy also ends at Stage 5 (Claude Code)

Mike: Easy ends on Stage 5 like Normal; its clear offers Normal (normal enemy health and fire, still Stages 1-5 only). `assets/normal_finale_1031.js` now gates on `nf100Ends()` (easy or normal) instead of `diffKey==='normal'`: beginStage(6..8) is refused on both, and the Easy Chronos clear saves diff 'easy' (label AUTO  EASY COMPLETE). The EASY COMPLETE menu offers NORMAL / HARD / FURIOUS (`nf100Options`); the Normal menu still offers HARD / FURIOUS only. Choosing Normal starts a fresh Stage 1 on real DIFFS.normal tuning, and that run is still blocked at Stage 6. Lives/continues text comes from `difficultyForRun`. File is CRLF. `probe_easy_finale_1101.py` 20/20 (--bust: Easy walks into Stage 6, fails); `test_boss_balance_1031.py` 32/33 - its only failure is the Oct31 game.js hash pin, stale since other sessions edited game.js. Full test_fl still exits 1 on the missing retired_art_1022 manifest. Screens: `_shots/easy_finale_1101/`. Follow-up: the finale choice rows draw in the graphical Pixelmap Fury Strike face (`nf100Choice`: one shared bank where every row fits 372px, selected row in its palette ice/gold/ember, others on the dim plane). The HQ leg of the return flight now flies nose-first INTO the screen up the runway (ease-out, size from the plate perspective, horizon ~260, centre 285->296, 108px->~19px) instead of growing while moving down (it read as reversing). `probe_finale_landing_1101.py` 18/18. Hard/Furious progression re-verified by `probe_hard_progression_1101.py` 37/37: campaign 5->6->7->8 through the real clear exits and cutscenes, Stage X on both routes (cf4LaunchX, encounter spawns, clear marks it done), Stage 7 portal into 8 with its plan built, arcade 5->6->7->8, Easy/Normal still refused at 6. Probe traps: startRun(stage>1) forces arcade, so restore run.mode afterwards; press Enter through post-stage cutscenes (hqEnd() skips the director continuation and lands on the hub). Note: arcade Stage 6 clear shows the campaign map (campaign_focus_1004b ignores run.mode); confirming continues to 7. Also see docs/FRONTEND_AUDIT_1101.md (independent Stage 4-8 refit audit). No commit/push.

# November1 Stage8 modular alien roster

Current local preview: http://127.0.0.1:8805/current/stage8-alien-refit-1101.html . Eighteen fresh native films (327.29s),154 guide cards;136 unrelated entries preserved. S811 supplies distinct modular laser Interceptors, pseudo3D Imp, fire-only Hexpyre, elite Dreadjet/Blue Hybrid, airborne laser harriers, actual Hellwing/Skull/Symbiote/bomber jets, enlarged Warp, opening Carrier, real Death Orb, distinct Furnace Maw and articulated melee Tentacle. Hunter retains its actual loved identity and now turns/lunges with real lashes.22 generated source PNGs and301 even source banks preserve measured muzzles, own-pixel1015 light, native hit/shield/audio/Retina/interception/death owners and actual alpha collision. Stage8 ground fixtures and retired/duplicate roles are removed. Leech's25 unique graphics and16 packed cells are deleted with no archive;213 retained cells remain pixel-identical.202 focused native/pixel/playback checks pass; all18 films fully decode with audible unclipped AAC. Required full suite exits1 before assertions/summary on missing ignored retired_art_1022/manifest.json. Herald, Dracodia and other stages retain independent owners. Notes, source briefs, rebuild/migration owners and receipts: docs/STAGE8_ALIEN_REFIT_1101.md. No commit/push.

## October26 - Dracodia copied forms, continuous fusion and protected final life

assets/dracodia_forms_1026.js upgrades the base and four copied forms with cyclic authored animation, source-pixel charge light, socket-attached effects, continuous code-fusion changes concealed by full whiteout, and an authored scythe animation whose visible mask owns contact. The base keeps all 5330 Furious HP and intact arms until Hammer, helicopter, Neural Archon and Phoenix/volcano are dead; initial infused-host damage stays separate. Native copy pools, advancing attack book, warnings, archive interlocks, interception/clears, final death and rewards remain. Expired helicopter muzzle callbacks no longer reach another form's socket code.

91 native checks and28 full-film/playback checks pass. The complete16:58 Furious film uses native inputs/HP/phases and an explicitly labeled invulnerable observer; all copies die before base vulnerability, then the base dies and exits through its native portal ending. 59.61fps average, -0.3dB decoded audio peak, zero game/browser/asset errors. Chapter review: docs/previews/dracodia_forms_1026/index.html. Details and evidence: docs/DRACODIA_FORMS_1026.md and docs/qa/dracodia_forms_1026.json. Boss Cinematics reference updated/validated. Syntax passes; required full suite still exits1 before summary on missing retired_art_archive_1022.cjs. No game.js/test_fl.js edits, commit or push.

## October26 - Warp, amethyst gate and synthetic-code drone fusion

Mike rejected the former dragon overlay and void/player entry. assets/drone_rework_1026.js now warps the existing scenery, palette-steps it to black, fades up the living arena, opens the authored PixelLab amethyst gate, and brings out the real drone. Final-form magenta synthetic code wraps/downloads the drone with rising rumble and source-derived 1015 pixel glow, then a full playfield whiteout covers the handoff to the whole first host. Native combat resumes at16.8s; all later cinematic/health/death owners remain. 22 native entrance and48 final-transformation regression checks pass, with actual pixels and damage/flash expiry. Full suite still exits1 before summary on missing retired_art_archive_1022.cjs. See docs/DRONE_REWORK_1026.md and docs/qa/drone_rework_1026.json for current recording evidence. No game.js/test_fl.js edits, commit or push.

## October26 - Final-form DNA palette and native drone conversion recording

Mike requested DNA in Dracodia's final-form colors and a current drone-to-phase1 review. The DNA-only violet/red-magenta/pale-metal palette uses two isolated sheets through the owning DNA builder; all 44 source alpha cells and luminance are preserved, original green sources unchanged. 48 native cinematic checks pass. Fresh audible 14.95s film records native portal, drone arrival, full 4.3s conversion and opening phase1 combat without damage/phase/timer writes; conversion at 4.46s, fight at 8.92s. 10 recording and 6 playback checks pass; decoded frames inspected, about 59.5 native fps, no errors. Drone conversion itself is unchanged for review. Boss Cinematics reference updated. Docs/QA: docs/DRACODIA_PALETTE_DRONE_1026.md and docs/qa/dracodia_palette_drone_1026.json. Syntax passes; required full suite still exits 1 before summary on missing retired_art_archive_1022.cjs. No game.js/test_fl.js edits, commit/push.

## October26 - Living DNA-code builds the rising Dracodia skeleton

Mike requested living synthetic/symbiotic DNA-code formation during Cole's reaction. assets/dracodia_dna_1026.js reuses inspected AA5 code 12 and SV10 liquid 32 art: paired glowing code helices/cross-links, rising pulsing lobes, and animated code clipped inside the actual turning skeleton. It appears from 6.2s, wraps the 25%-100% skeletal rise and converges into download from 13.8 to 15.8s, before lightning. Rear/front depth, native clocks, all previous cinematic/combat/body/audio fixes remain. 44 original source files retained; no new raster generation or atlas edits. Builder/source manifest and Boss Cinematics reference record the recipe.

47 native, 30 recording and 9 playback checks pass. New audible 61.79s film and actual native/decoded DNA pixels inspected, about 59.9 fps during formation, no browser/asset errors. Notes/QA: docs/DRACODIA_DNA_1026.md and docs/qa/dracodia_dna_1026.json. Syntax passes; required full suite exits 1 before summary due existing missing retired_art_archive_1022.cjs. No game.js/test_fl.js edits, commit or push.

## October26 - Smooth Dracodia loops, fade, rising sound and intact first host

Mike's loop/fade/audio/roar/body correction is live in assets/dracodia_polish_1026.js after RD26. Cyclic subframe blending removes carrier/material/wire loop snaps, with shared phase and 24 indexed 25%-100% intro visibility frames. Native and ending strike beats get increasing shared-mixer gain; only the final speech line owns the native roar/arm lift. The stage78 owning builder preserves full-width crown/shoulders and records 90 opaque arm targets across 45 poses. The native first-host fall now retains that authored body instead of an old core-only strip. Native health, attacks, flashes, protected reveal and progression remain. Boss Cinematics reference updated/validated; no new paid art.

41 native, 25 recording and 8 playback checks pass. Fresh audible 61.73s clip includes staggered real arm breaks and full speech through one closing roar; native/decoded pixels and accepted increasing sound releases verified. Notes/QA: docs/DRACODIA_POLISH_1026.md and docs/qa/dracodia_polish_1026.json. Syntax passes; full suite still exits 1 before summary on existing missing retired_art_archive_1022.cjs. No game.js/test_fl.js edits, commit or push.

## October26 - Fixed downward channels and accelerating ending strikes

Mike clarified that only the surrounding ending electricity spirals. RD26 downward channels now lock their geometry per strike independently of boss yaw; distant channels jump across nine non-circular lanes. A separate integrated clock accelerates ending strikes from 5 to 20.6/s, with distinct pulse release intervals. The rear/front spiral appears only during the final storm. Boss acceleration, concealed final-form reveal and all native gameplay/audio ownership remain. Boss Cinematics updated/validated. 34 native, 21 recording and 6 playback checks pass; new audible film and native/decoded frames inspected. Syntax passes; full suite still exits 1 before summary due existing missing retired_art_archive_1022.cjs. Docs/QA: docs/DRACODIA_STRIKES_1026.md and docs/qa/dracodia_strikes_1026.json. No game.js/test_fl.js edits, commit or push.

## October26 - Accelerating Dracodia loops and flash-covered reveal

Mike's latest correction is live in assets/dracodia_depth_1026.js: one integrated accelerating rotation phase through peak whiteout, no late settling pause, visible scan material capped at 86% until full cover, and actual native body introduced only under the fully opaque 25.6s flash. It appears as the light clears and continues into native speech. Nine playfield lanes now receive distant downward lightning alongside the rear/front helix and core strikes; native 24-beat audio and all gameplay ownership remain. No new art generation. Boss Cinematics is installed and validated at C:/Users/Mdogg/.codex/skills/boss-cinematics/SKILL.md.

30 native, 19 recording and 6 playback checks pass; new audible 36.18s clip and decoded flash/formation frames inspected. Notes/QA: docs/DRACODIA_CLIMAX_1026.md and docs/qa/dracodia_climax_1026.json. Syntax passes; required full suite exits 1 before assertions/summary due existing missing retired_art_archive_1022.cjs. game.js/test_fl.js hashes unchanged. No commit/push.

## October26 — Upright Dracodia depth download and surrounding lightning

Mike requested real depth rotation during formation, overhead strikes and surrounding electricity. assets/dracodia_depth_1026.js now uses 16 normalized front/profile/back poses from a SpriteCook turntable while the original skeletal carrier remains inside unbuilt bands. Separate rear/front authored-lightning helices wrap the upright body; main bolts strike downward. Final front material blends into the native body before whiteout and continues into speech. All 24 native beats, health pools, audio, protection and defeat remain. Source assets/settings, 26-credit job, fixed 512 cells/pivot and rebuild ownership are archived; see docs/DRACODIA_DEPTH_1026.md.

24 native checks, 15 recording checks and 6 playback checks pass; fresh 36.05s audible film inspected. Actual damaged pixels/expiry and continuous handoff verified, no browser/asset errors. QA: docs/qa/dracodia_depth_1026.json. Syntax passes; required full suite exits 1 before assertions/summary on existing missing retired_art_archive_1022.cjs. No game.js/test_fl.js edits, commit or push.

## October25 — Rotating carrier downloads the actual final Dracodia body

Mike approved the rotating frame and requested a continuous final-form download. New owner assets/dracodia_download_reveal_1025.js preserves the authored 24-pose turning carrier and uses actual live ce20Body final-form pixels in completed scan bands. Measured chest anchors, common native scale, continuous motion and upright settling remove the smaller-fusion-to-live-body jump. The completed body continues through the whiteout into protected speech. All 24 lightning beats, native arena/speech timings, five form pools, hit flashes and defeat remain. Fusion uses combatEnergy0927; original portal ownership remains. No new art needed.

17 native checks and 6 playback checks pass; fresh 36.11s audible film fully decodes at about 59 native fps. First-carrier/completed-body pixel comparisons and native final hit/expiry pass; no browser/asset errors. Docs and QA: docs/DRACODIA_DOWNLOAD_REVEAL_1025.md and docs/qa/dracodia_download_reveal_1025.json. Required suite still exits 1 before assertions/summary because retired_art_archive_1022.cjs is missing. No game.js/test_fl.js edits, commit or push.

## October25 — Herald bomber matches corner speed and drops rapidly

Mike's faster Herald request is live: bomber world speed equals the corner swoop; Furious passes take 0.97s instead of 4.6s (4.74 times faster). Both surviving claws rapidly drop red energy with native muzzle flashes, 70ms wave cadence and 11/11 drops per complete pass versus 3/3 previously. Full-pass native warnings commit the carpet and escape opening before flight. Radial bombs remain mixed with direct falling energy; native hits, breakup, cancellation, HP and 128-round budget remain. New continuous audible 52s film replaces the Herald gallery chapters; old takes preserved.

41 native Normal/Hard/Furious checks and 34 review-browser checks pass. Actual cue playback and full decode verified; no browser/asset errors. Review: docs/previews/barrage_revision_1025/index.html#herald-bomber. Notes/evidence: docs/HERALD_SPEED_1025.md and docs/qa/herald_speed_1025.json. Syntax passes; required suite still exits 1 before assertions/summary on existing missing retired_art_archive_1022.cjs. No game.js/test_fl.js edits, commit or push.

## October25 — Event Horizon faster spin, vertical flight and charged eye bomb

Mike's Stage9 miniboss update is live in assets/horizon_assault_1025.js. The old barrage stretched one spin over its duration; the authored spin now has an independent clock (Normal1.75/Hard2/Furious2.25 rotations/s), settles upright for charge, and follows an independent vertical flight clock (170–315 centre range in the Furious film). Core/eye/hull/FOV/emission share the live position. Every third native decision charges a large cyan eye bomb, locks its aim, launches and impacts via native targeted-ball ownership, then resumes the original attack book. Native HP/hits/death and defensive clears remain; defeat cancels pending charges/flight. Existing whole authored plates and cyan energy used; final Tidal/warp unaffected.

34 native checks across Normal/Hard/Furious and11 browser checks pass. Fresh45.22s audible native-HP Furious film includes two complete bomb cycles, about59.6 native fps, decoded-8.5dB sound and no page/console/asset errors. Review: docs/previews/horizon_assault_1025/index.html; old bullethell gallery9-mini also points to the current film. Notes and QA: docs/HORIZON_ASSAULT_1025.md, docs/qa/horizon_assault_1025.json. Syntax passes; full suite still exits1 before assertions/summary due existing missing retired_art_archive_1022.cjs. This pass did not edit game.js/test_fl.js, commit or push.

## October25 — Barrage readability, physical Dredger launchers and Herald bombers

Mike's correction is live: Stage3 scenery dims behind all combat; Siege Fortress batteries have no added bullet hell, while the exposed all-six-batteries reactor retains its own turn. Dredger fans cycle measured physical barrel apertures with toxic flashes; alternate turns launch warned arcing sludge from the top liquid opening and splash outward. Herald uses visible round red chaos, warned Phoenix-style corner flights and two Furious bomber passes with energy releases from living claws. Native parts/HP, hit pixels, cancellation, audio and defeat ownership remain. Red art reuses the existing authored eight-frame void orb with exact alpha and fixed128x128 cells.

48 native and34 review-browser checks pass; six fresh audible movies/eight chapters fully decode/play/seek/frame-step. Review: docs/previews/barrage_revision_1025/index.html. Notes and QA: docs/BARRAGE_READABILITY_1025.md, docs/qa/barrage_revision_1025.json. Required suite still exits1 before assertions/final summary because retired_art_archive_1022.cjs is missing. This pass did not edit game.js/test_fl.js, commit or push.

## October25 — Minigun destruction is permanent

Native half-HP phasePending assignment now excludes destroyed guns: it was rearming the legacy chaingun_draw cycle after C29 hammer recall. C29 additionally guards hammerPhaseTwoStart/hammerChainStart against a destroyed module, preserving break/rage ownership. Actual native gun damage, recovery, both guarded calls and20s below half health pass6/6; rendered hammer pose inspected, no browser errors. probe_chronos_gun_permanent_1025.py; _shots/chronos_gun_permanent_1025. Current full film predates this fix. Syntax passes; test_fl exits1 before summary due existing missing retired_art_archive_1022.cjs. One byte-preserving game.js predicate edit, no commit/push.

## October25 — Complete Chronos recording after Claude finished

Mike confirmed Claude finished. New continuous5:18 Furious invulnerable recording from ship arrival and dialogue through native defeat includes all current C25–C40 fixes and CG25 aura. Main preview now serves _shots/chronos_complete_1025/video/chronos-full-fight.mp4, revision all-changes-complete-1025, with chapter buttons for entry/transform/ball/armor/gun/rage. No phase/HP injections. Delivery8/8: all7 audio cues, decoded audible dialogue/wave, playback/seeking, no game/browser errors. Decoded contact frames inspected. Capture/publish/verify_chronos_complete scripts; docs/qa/chronos_complete_video_1025.json. No gameplay changes this turn, no commit/push.

## October25 — Connected Warden walking and Tidal water arsenal

Mike's current correction: moving retreat floor now drives the Warden gait even at a stationary screen position; feet follow the same floor delta. Guns rotate around fixed trunnions, with no convergence/extension/recoil translation. Same connected claws perform all swipe phases; native destroyed-part ownership remains. Tidal has32 liquid frames per native whole-hull damage state (96 fixed320×256 frames; all armor/alpha unchanged), six coordinated water turns, measured circle/cannon sockets and native white-hit feedback. Native convergence, portal,6500 Furious water pool and death/rewards remain; initialize the water pool before its first live frame so hits cannot land on a temporary seed. Supplemental targeting is interlocked.

42 native checks and34 browser review checks pass. The complete water hull stays visible at both camera edges. New audible Warden45s checkpoint and complete220.20s Furious Stage9 take (all six water patterns, native defeat, zero deaths/errors) decode/play/seek/frame-step. Docs and QA: docs/WARDEN_TIDAL_1025.md and docs/qa/warden_tidal_1025.json. Review: docs/previews/warden_tidal_1025/index.html. Original7/8/9 timestamped analysis and older films remain. Syntax passes; required full suite still exits1 before assertions/summary due missing retired_art_archive_1022.cjs. game.js/test_fl unchanged by this pass; no commit/push.

## October25 — Fixed dialogue window dimensions

C34 requests fixedHeight for every Chronos fight dialogue window:432x94 at native480wide, same bottom anchor for Decker/Cole/Chronos. UI20's opt-in fixedHeight bypasses sentence-dependent height expansion; native text fitter wraps/scales inside its aperture. Portraits and Decker yellow retained. Native7/7 including long-text fit and equal heights, rendered screenshots inspected. verify_chronos_dialogue_size_1025.py; _shots/chronos_dialogue_size_1025. Syntax passes; test_fl exits1 before summary on existing missing retired_art_archive_1022.cjs. Full recording still awaits Mike's confirmation Claude is finished. No commit/push.

## October25 — Chronos glow pass (Claude): 16-bit auras, rim glow and transformation effects

Read docs/CHRONOS_GLOW_1025.md. assets/chronos_glow_1025.js (after chronos_chromium_1025.js) wraps hammerBossDraw for Chronos only and reads state without writing it: no aura sprites (Mike: make HIM glow); pulsing 1-px silhouette rim shells, armour lit from within, pixel-animated chest/hammer cores via an SVG colour-matrix mask, rim rings on the 1015 ladder traced from the live plate (no getImageData), plating sweep + chrome glint, escalating shake, Super Saiyan and plating-lock bursts. Probe 14/14, +0.3 ms/frame. Trap: the first big plate in rage is a faint halo copy, so aura alpha must be absolute. Rage charge (already 4.8 s via chronos_commitment's dt*1.8/4.8; do not stretch again) opens on the C27 throw_empty bank with the C35 flight hammer held behind his fist, released at frame 3. Traps: that bank's tip/grip are synthetic (fist measured from pixels, CG_FIST); c30ChargeDraw's aura draws native-size stencils, so C27 keys get a rescaled one; the rim trigger requires an opaque source-over blit. Cores pixel-glow (1015 method): own pixels added back, a deep-blue dip, a white heart and hard 1-px rings on an 8-step swell. Trap: b20Image draws the plate inside translate(b.x,b.y), so cgOver (lit, sweep, glint, cores) used local coords and drew off-screen; CG.body.m now carries the plate transform. Core glow verified on all 31 live fight states (probe_core_states_1026.py); detached hammer glows via a c35Tool wrapper; regular/chrome armour lit toned down so silver stays silver. Rage forming rebuilt in assets/chronos_rageform_1026.js (loaded last; owns only the charge DRAW, C43 keeps clock/protection/throw): tiled red strikes landing on head/shoulders/fists, accelerating; red burns in a ladder step per 4 strikes; one final strike + burst; swirl and glow via cgWithGlow. Probe 18/18. Charge length is 7.2 s now (commitment dt*1.8/7.2, other session). chronos_transform_1025.js (another session) now owns the rage-charge draw, so the probe's swirl/burst checks fail there by design No commit/push.

## October25 — Visible chromium armor rupture

C29 armor loss now emits three timed groups of existing authored blue explosion effects across shoulders, chest and legs (nine total over0.34s), a larger native shock ring and bounded shake. Existing shieldBreakCombat cue retained; secondary bursts quiet to avoid audio stacking. Bursts belong to c29Break and follow living actor; death/rewards unaffected. Native5/5, screenshot inspected, no browser errors. probe_chronos_rupture_1025.py and _shots/chronos_rupture_1025. Syntax passes; test_fl exits1 before summary due existing missing retired_art_archive_1022.cjs. No commit/push.

## October25 — Normalize oversized kneeling recovery

C25 empty recovery/death bank uses uniform0.84 scale across all frames/palettes and existing pivot; routes through scale-aware C26 renderer (old HF22 cell path ignored k). Measured cyan core width25px vs normal12*1.75=21px. Actual native normal/kneel/recover/hit screenshots inspected. Focused5/5 pass, no browser errors; preview leads with comparison. probe_chronos_size_1025.py, _shots/chronos_size_1025. Syntax passes; test_fl still exits1 before summary due missing retired_art_archive_1022.cjs. No commit/push.

## October25 — Restore intermediate ball-fold poses

C40 replaces four-pose C26 fold/unfold selection with11 distinct existing HA21 blue_to_ball poses, eased timing and reverse unfold. Uniform whole-plate scale and pivot; native state durations, warnings, sound and attack ownership retained. Violet correction includes this bank. Native4/4 pass; actual rendered fold/contact pixels inspected, no browser errors. Focused4s silent native clip leads preview. Evidence _shots/chronos_ball_1025; probe_chronos_ball_1025.py. Syntax passes; test_fl exits1 before summary due existing missing retired_art_archive_1022.cjs. No commit/push.

## October25 — Restore ship-to-robot arrival animation

C39 restores all17 authored blue_from_ship plates during unfolding before the protected dialogue hold; C27's static unfold pose had hidden them. Northbound flyby now rotates the complete ship180degrees; return faces south. Return starts beyond the upper edge. No new art or modular construction; existing movement, transformation sound and dialogue clocks retained. Native4/4 and actual rendered frames inspected; fresh30s audible native entrance/dialogue clip leads main preview, no browser errors. Evidence _shots/chronos_arrival_1025, scripts probe/record_chronos_arrival_1025.py. Syntax passes; required test_fl exits1 before summary due existing missing retired_art_archive_1022.cjs. No commit/push.

## October25 — Chronos unknown-speaker avatar and Decker lookup

C34 now supplies authored fb1002_hammer_portrait for ???/CHRONOS opening dialogue; named combat taunts remain side text. C36 preloads Chronos plus explicit Decker idle/talk portraits. DECKER - HQ resolves to DECKER/yellow #ffd24a. Native4/4 and actual portrait pixels inspected, no browser errors. Preview leads with corrected dialogue screenshots; old full recording remains clearly labelled. Probe verify_chronos_portraits_1025.py. Syntax passes; test_fl exits1 before summary due existing missing retired_art_archive_1022.cjs. No commit/push.

## October25 — Visible pixel chromium activation

C38 adds24 ordered pixel replacement steps over existing C29 regular/chrome hold plates, and distinct silver plating for H22/C27/C29 chromium keys. Blue energy, dark outlines, alpha, whole poses and hit-white paths preserved. No new art generated. DECKER - HQ now resolves native Decker portrait/gold header. Native5/5; activation/idle screenshots inspected. Main preview leads with new focused silent3.33s transformation clip; prior full fight labelled. See docs/CHRONOS_CHROMIUM_1025.md. Syntax passes, test_fl still exits1 before summary due missing retired_art_archive_1022.cjs. No commit/push.

## October25 — Chronos gun durability and charge readability

Implemented all three review recommendations: C29/C31 reach full gun RPM in four seconds, unchanged five-second protection; C37 triples native gun HP (Furious690), shortens native body/armor/gun flashes to65ms with retrigger gaps, and defers new rocks/timed supplies/crates during charge/depth/wave windows while existing objects continue. Native10/10 and delivery8/8 pass, hit/expiry pixels and decoded footage inspected. Fresh5:19 continuous Furious invulnerable recording includes opening through defeat; preview revision gun-flash-clutter-1025. Gun fired10.1s before real destruction. All7 audio routes played; no browser errors. See docs/CHRONOS_POLISH_1025.md and docs/qa/chronos_polish_video_1025.json. Syntax passes; required test_fl exits1 before assertions/summary due existing missing retired_art_archive_1022.cjs. No game.js/test_fl edits in this turn, no commit/push.

## October25 — Bullet hell sections for Warden, Dracodia and all nine minibosses

Mike requested bullet hell sections after the Furious encounter review. New final owner assets/bullethell_1025.js, after stage78_review_1025.js: rotating rings, gun/cannon braids, sonic rakes and a Herald feather vortex. Raised claws own first-body Dracodia fans; final main-body code flowers interlock with the archive army and preserve original attack-book progress. Native warning colours, committed openings, finite waves/recovery, live sockets/muzzle effects and shared audio remain authoritative. Normal/Hard scale down. Ordinary new bullets reject offensive interception from birth while allowing native defensive clears. Destroyed parts cancel pending/released volleys; shield retaliation and escorts receive separate windows. No new art generation.

69 native checks pass (45 encounter, 24 damage/phase/audio), plus 50 browser review checks. Actual damage/expiry/part-break/ball/rebirth/final-ledger pixels inspected. Twelve audible real-time checkpoint clips, with an explicitly selected final-body fixture, all decode/play/seek/frame-step. Review docs/previews/bullethell_1025/index.html; contracts/build/evidence docs/BULLETHELL_1025.md and docs/qa/bullethell_1025.json. Earlier full recordings and timestamped findings preserved. assets/game.js hash still matches the original Furious capture; test_fl untouched. Syntax passes. Required full suite exits1 before assertions/summary because retired_art_archive_1022.cjs is missing (pre-existing). No commit/push.

## October25 — Measured hammer recall and recorded fight analysis

C35 catch target is now actual h22Blue head socket, final flight view5 and uniform0.687 scale matched to held head energy dimensions. C29 armor recall and C25 knock recall use same target/scale; ordinary returning throws settle across final150px. Held plates untouched. Native6/6 and delivery8/8 pass; native/end-catch and exported fight frames inspected. Fresh5:20 continuous Furious invulnerable review, main preview revision recall-analysis-1025. No game/browser errors; all7 cues played. docs/CHRONOS_FIGHT_REVIEW_1025.md recommends earlier minigun maximum RPM/modest HP tuning, less obscuring hit flashes, and reduced ambient/pickup clutter during big attacks; these are suggestions, not implemented. Measured rage starts0.2s after15% threshold; minigun lasts7.56s total and1.14s after first damage. Required test_fl still exits1 before assertions/summary due missing retired_art_archive_1022.cjs. No commit/push.

## October25 — Chronos portraits, stylish side speech, blue stun and hammer audio

C36 restores pilot portraits (Decker native gold), renders all Chronos lines beside his body with the STYLISH stageText font, and absorbs shield contacts before armor damage. C29 armor break now uses the authored C25 death pose, holds, then reverses that bank to recover. C35 blue correction extends to regular C29 stun/recall and C25/BI24 recovery plates; red and hit-white banks excluded. Dedicated ElevenLabs smash and hammercharge cues join the existing rage/wave/palm/charge/thunder routes, shared mixer/retrigger/cancellation ownership retained. Build workflow updated.

Native7/7 and exported delivery8/8 pass; actual opening portrait, gold Decker, side speech, armor death pose and blue gun stun pixels inspected. All7 cues played in the new4:32 continuous Furious invulnerable recording, opening through defeat; main preview revision portraits-blue-audio-1025. Native audio counted24 new smashes and5 hammer charges; no browser/game errors. See docs/CHRONOS_VOICE_1025.md and docs/qa/chronos_voice_video_1025.json. Syntax passes; required test_fl exits1 before assertions/summary because retired_art_archive_1022.cjs is missing. No commit/push.

## October25 — Furious 7/8/9 audit, spider walking and Dracodia download

Mike authorized analysis and implementation together. The 24 timestamped findings are in docs/FURIOUS_789_REVIEW_1025.md, with original-video markers and revised footage at docs/previews/stage78_review_1025/index.html. Inspected the Raiden II reference. New final owner assets/stage78_review_1025.js adds four SpriteCook eight-pose walks with planted diagonal support, stable shared steering/weapon/hit transforms, alpha collision and opaque Retina targets. Dracodia gets measured eye/flare and raised-claw FOV/projectile/rocket/muzzle sockets, explicit exploding arm breakaways/shards, continuous ball/code-bomb routes, moving original organic art, actual body fragments, and a digital 100% download with real branching lightning before the preserved native whiteout. The 33.3/33.3/33.4 budget, protected core, portal, 24 accelerating beats, four copies and native defeat remain intact. Stage9 blue hit overlays now share hull rotation/fusion scale; hidden twin health remains intentional.

36/36 native checks pass, actual damaged pixels/expiry and source art inspected. Final full Furious takes: Warden3:56.46, Dracodia12:14.03, zero deaths/errors, native HP/phases with invulnerable input aiming. Both independently decode with audible audio; all five original/revised viewer videos play, seek and frame-step. Evidence docs/qa/stage78_review_1025.json; sources/build/probes and remaining copied-form/Stage9 readability findings in docs/STAGE78_REVIEW_1025.md. Syntax passes. Required test_fl exits1 before assertions/final summary: pre-existing missing retired_art_archive_1022.cjs. assets/game.js hash matches the original capture; test_fl untouched. No commit/push, no user-data deletion.

## October25 — Protected gun, depth flights and original thrown hammer

C35 (chronos_flight_1025.js) restores original arch_hammer_flight_0926 graphics for detached throws, pickup release, recalls and knockaways; held two-handed plates unchanged. Gun module ignores damage for first five firing seconds while preserving native gated hit flashes. Purple gun accents render blue. Rage depth changes exit north, change depth offscreen and enter south, reversing for foreground return. Red wave terminal frames 6/7 and lightning terminal frames replace red-effect fading; backdrop darkness recovers separately.

Focused Chromium12/12 and delivery8/8 pass, pixels inspected, no browser errors. New complete5:38 Furious invulnerable review, opening dialogue to defeat, main preview revision flight-protection-1025. Recorded gun first loses HP5.1164s after firing starts. Art/native checks in _shots/chronos_flight_1025; docs/CHRONOS_FLIGHT_1025.md and docs/qa/chronos_flight_video_1025.json. Syntax passes. Required test_fl exits1 before assertions/summary because retired_art_archive_1022.cjs is missing. No commit/push.

## October25 — Chronos readable windows, clean chromium and electric slams

Added chronos_readability_1025.js after C33: authored live speech windows, unchanged scrolling; missing depth-combo side FOV draw restored, spin/throw windups use native FOV. Chromium banks rebuilt from clean regular plates, alpha and outer2px outlines preserved, visible blue colors untouched; original spinning chromium bank retained. Three physical slam rings now launch native hammerLaser projectiles instead of emissile, preserving shared enemy-laser/impact cues. See docs/CHRONOS_READABILITY_1025.md.

Focused native6/6 and delivery8/8 pass. Actual charge/spin/FOV screenshots and exported dialogue text inspected. New6:57 continuous Furious invulnerable review from dialogue through defeat, main preview revision chrome-radio-lasers-1025; output _shots/chronos_readability_1025/video/chronos-full-fight.mp4. Both overhead/side warnings and electric ring have chapter controls. Syntax passes; required test_fl exits1 before summary due missing retired_art_archive_1022.cjs. No commit/push.

## October25 — Replace outdated Chronos review video

The main preview still showed the pre-repair recording despite live two-handed frame fixes. Re-recorded continuous native Furious fight, 276.7s, opening dialogue through defeat; invulnerability explicitly labelled, no HP/phase injections. Main docs/previews/chronos_frames_1025/index.html now points to _shots/chronos_twohand_1025/video/chronos-full-fight.mp4 with revision twohand-full-1025. Actual decoded opening/overhead/depth/spin/rage frames inspected; all8 delivery/audio/player checks pass, no browser/game errors. Chapter overhead26.8s, depth44.2s, spin58.5s. Capture/publish/verify scripts use chronos_twohand_1025 names. No gameplay change this turn, no commit/push.

## October25 — Restore original two-handed hammer attacks

Mike requires the original two-handed attack poses. Restored whole H22 blue_slam and blue_counter_left/right banks into C27 windup, strike, retract, takeoff, land and left/right owners, regular/chromium only. 238 normalized samples, fixed448 cells/chest pivot, one proportional scale per bank; original tip coordinates transformed with the same geometry. No separate held tool or generation. Original spin remains; held spell charge now uses the existing two-handed charge pose. Permanent red rage stays unarmed. Owning build_chronos_final_1025.py calls restore_chronos_twohand_attacks_1025.py last, preventing rebuild regression.

Native attack checks16/16 and current spin/contact/dodge/recoil/flash/rage contract14/14. Original obsolete probe reports15/1 because it expects red rage to hold a hammer; retained as historical and superseded by probe_chronos_twohand_spin_1025.py. Actual native regular/chromium overhead/side screenshots inspected at _shots/hammer_twohand_1025/contact.png. Syntax passes; required test_fl exits1 before assertions/final summary due missing retired_art_archive_1022.cjs. Existing full-fight video predates this repair. No commit/push.

## October25 — Restore approved hammer in resting poses

Mike rejected the stretched replacement hammer in the full-fight opening. `chronos_motion_1025.js` now routes unfold, normal idle/catch/back/reset and depth idle to the original complete H22 blue_slam frame0, with its native armor variant and measured head/pivot. No separate hammer overlay or new generation. Four native pose checks plus no-browser-error check pass; original source and actual regular/chromium renders inspected. Evidence `_shots/hammer_identity_1025/probe`, probe `_BUILD_SOURCE/probe_hammer_identity_1025.py`. Existing 4:40 video predates this correction and is labelled accordingly. Syntax passes; test_fl exits1 before assertions because retired_art_archive_1022.cjs is missing. No commit/push.

## October25 — Current Furyship in laser deaths

Fixed `dr21Hull` in `assets/dracodia_demon_1019.js`: contextual death snapshots now use `furyShipCanvas('base', pilot)` in space instead of the retired `spaceAtlasCanvas('ship_base', pilot)`. Existing laser dissolve, timing, audio, life accounting and respawn remain owned by DR21/PF20. Native lethal Chronos laser regression: 6/6, no browser errors; actual death screenshots and terminal FX sheet inspected. Probe: `_BUILD_SOURCE/probe_laser_death_hull_1025.py`; evidence: `_shots/laser_death_hull_1025`. Syntax checks pass. Required test_fl exits1 before assertions/final summary: missing retired_art_archive_1022.cjs. No commit/push.

## October25 — Chronos wave storm, ElevenLabs audio and full fight

New final owner `assets/chronos_storm_1025.js` darkens wave gather/release/recovery and animates four descending red lightning strikes using authored art. Five generated ElevenLabs cues use native mixer/retrigger/death ownership. Full native capture also exposed and fixed obsolete rage 8% reserve/recovery kill gates and automatic-shot budget refill starvation in committed minigun/palm/wave owners. No HP, damage multiplier or rage threshold changes.

Verified 24 native checks and 8 video delivery checks, including decoded audio, damaged pixels, lethal rage damage and owner cancellation. Full 4:40 Furious recording includes opening dialogue through defeat, explicitly labelled invulnerability and level5 Fusion starting loadout, with no HP/phase injections. Preview: `docs/previews/chronos_frames_1025/index.html`; recording: `_shots/chronos_storm_1025/verified_video/chronos-full-fight.mp4`. See `docs/CHRONOS_STORM_1025.md`. Required test_fl exits1 before assertions/final summary because retired_art_archive_1022.cjs is missing. No commit/push.

## October25 — Chronos foreground/background red-rage palm barrages

Final owner assets/chronos_volley_1025.js after C31. At permanent15%-HP red rage: foreground1.08-scale alternating/dual palm barrages, smooth retreat to.42 background barrages, then existing red-white wave; repeat. GPT whole connected left/right/dual/guard keys plus PixelLab nine-frame shoulder/arm interpolation;11 fixed256 poses with measured palm sockets and native alpha hit flash. Native warned groups, laser collision/damage and shared audio retained. See docs/CHRONOS_VOLLEY_1025.md. Native14/14, delivery8/8;32s audible Furious checkpoint review. Required test_fl still exits1 before summary: missing retired_art_archive_1022.cjs. No commit/push.

## October25 — Chronos full360 rotor, muzzle flame, gold slugs, red wave

Latest final owner assets/chronos_rotor_1025.js after C30; authored-pixel canvas transforms in chronos_rotor_art_1025.js replace the16-phase wobble with36 exact ten-degree poses and continuous full-turn angle. Fixed receiver/grip; rotating muzzle disk and barrel texture. Gold native muzzle fire and cropped visible10x24 golden rounds. C30 animated wave palette is now red/white. See docs/CHRONOS_ROTOR_1025.md. Native11/11, delivery6/6; refreshed56s audible Furious checkpoint review. Full test_fl still exits1 before summary from missing retired_art_archive_1022.cjs. No commit/push.

## October25 — Chronos physical rotor and unarmed rage waves

Latest Mike direction supersedes permanent red hammer attacks: full15%-HP charge, hammer permanently discarded, .42-scale background two-handed energy waves with committed FOV. Landing FOV restored for regular/chromium depth jumps. New final owner assets/chronos_beam_1025.js after C29. Fixed whole-body grip;16 actual rotating muzzle phases, native visible brass slugs. Charge edges cleaned, pose-bound aura/impact release; red remains permanent. Original gun HP/bar/Retina/destruction, shield and armor recovery retained. See docs/CHRONOS_BEAM_1025.md. Native19/19 + pixel8/8 + delivery6/6;56s audible labelled Furious checkpoint review. Required test_fl exits1 before summary due missing retired_art_archive_1022.cjs. No commit/push.

## October25 — Chronos committed minigun and physical armor transitions

The acquired gun now fires continuously with a nine-second rate ramp until native module HP is exhausted. Bar above gun, native Retina/real hit path and flash preserved. Gun destruction causes generated kneel/recovery/raised-palm recall. Armor depletion bursts energy, stuns, returns to regular armor; an intact gun stays held and resumes. Original H22 whole two-handed overhead hammer frames replace one-hand shield/activation poses; larger lower shield and visible hammer-to-body energy. New GPT/PixelLab body power-up replaces attack windup, charges4.8s at15% HP, then permanent red with silhouette aura/doubled hammer attacks. Gun ownership cannot be abandoned for casting or premature rage.

Final owner assets/chronos_commitment_1025.js; sources/rebuild/probes in docs/CHRONOS_COMMITMENT_1025.md. Native Furious62s audible checkpoint review at docs/previews/chronos_frames_1025/index.html; prior preview archived alongside. Original spin regression16/0, delivery9/0. Required test_fl remains exit1 before assertions/final summary due missing retired_art_archive_1022.cjs. No commit/push; existing unrelated work preserved.

## October25 - Chronos silhouette aura and physical chaingun handoff

Mike rejected the detached flame aura and unclear gun acquisition/firing. Native audit found the old held-slam head overriding the thrown hammer path, a one-pose CH23 body bank, and a crate reel that never opened. Stage5 now traces the exact current authored actor with narrow animated red contours; charge raises the real hammer into red armor. Actual frame/pivot/rotation/depth scale and hit flashes stay intact. Fixed strike hold, upward hammer release, physical box opening, real gun ejection/catch. Selected PixelLab whole recoil poses and rotating barrel interiors preserve original receiver/handles/shape, native gun HP/alpha/muzzle and shared audio. Rejected invented side-grip frames and lighting changes. Acquired-gun chromium activation again returns to chain_warn. Original two-handed spin,15% permanent rage and combat contracts retained.

Native22/0 plus prior combat17/0 and original spin16/0; no game errors. New audible checkpoint review replaces the old primary video at docs/previews/chronos_frames_1025/index.html; previous footage archived alongside. Sources/rebuilds/probes: docs/CHRONOS_AURA_GUN_1025.md and docs/qa/chronos_aura_gun_1025.json. Required test_fl still exits1 before assertions/final summary: pre-existing missing retired_art_archive_1022.cjs. No commit/push. Unrelated work preserved.

## October25 — Animated matched roster preview

Mike approved the matched art and requested animation. animation.html in the
Raiden component pack now previews all24 machines, with six-machine showcase,
tier pages and individual focus. Actual approved modules animate with rolling
track/wheel surfaces, tracking guns, barrel recoil, dish rotation, reused native
exhaust/muzzle/wake frame banks and registered ordnance origins. Whole hulls and
palettes remain intact; this is articulated 2D motion, not new painted flight
pose banks. Pause, speed, travel/firing/idle, lifted belts and visible hit/recovery.
Native Chromium39/0; 28sec1280x800/24fps silent MP4 plus8sec looping GIF captured
from the real canvas and independently decoded. No page/console errors or new
art generation. Shipping files/catalog unchanged. Build/probe owners and
limitations in docs/RAIDEN_MOTION_STUDIES_1025.md. No commit or push.

## October25 - Restore the original two-handed Hammer/Hama spin

Mike rejected the one-handed replacement and modular held hammer. Inspected both actual HAMMER and HAMA password routes in Chromium. HAMA still used the original eight-view whirlwind but encounter_revision_1023 added a giant independent hf22Tool over it and moved its target around a separate analytic orbit. HAMMER was selecting the newer one-handed C27 turn.

Restored the original arch_whirlwind_0926 complete body/two-hand/shaft/head frames for the C27 spin in regular, chromium and red armor. No tool crop, rigid weapon bake, arm assembly or new generation is used for this bank. One proportional normalization, common448 canvas/chest pivot, measured original head landmarks and native white hit masks. Source/rects/hash in the C27 manifest. Builder restore_chronos_original_spin_1025.py runs last in the owning motion pipeline. Existing candidate art stays in its source archive.

Stage5's obsolete separate spinning-tool overlay and analytic orbit are disabled in encounter_revision_1023; real throws and deliberate counter-flight keep their owners. C27 no longer paints campaign idle/held poses over HAMMER's authored entrance/dance/STOP scenes. Spin phase and hit-cycle clocks agree; actual held-head hits recoil the connected actor without detaching/stunning. Other attack choreography and the15% permanent rage gate remain.

Review: docs/previews/chronos_frames_1025/two-handed-spin.html. Short native video explicitly labels regular/chromium/red checkpoints; source original reel and all eight current frames are inspectable. Earlier full-fight video is labeled as predating this correction. No commit/push. Full test_fl still exits1 before assertions/final summary because retired_art_archive_1022.cjs is missing.

## October25 - Chronos overhead charge, whole-body turn, 15% permanent rage

Mike's latest contract: remove the extra old hammer, visibly raise the actual plasma hammer into chromium activation, retain overhead double-strike and both side sweeps, spin the whole actor with the hammer extended, and start permanent red rage only after a charge at15% body HP. The former humanoid laser nova is now three actual downward impacts, each releasing one native shootable circular missile volley. Ball remains a physical no-laser attack.

Generated new GPT connected turn keys, then PixelLab spin halves and overhead plating animation. The final motion compiler chains build_chronos_final_1025.py after its base/red passes; uniform448 cells/common224,252 pivot, shared proportional scale, actual luminous-head anchors and hit masks. The overhead bank uses the original immutable tool baked to inspected fist positions. Whole turns include their authored plasma weapon. Legacy loose hammer fallback draws are fenced beneath current plates; native canonical flight/recall remains. New red ball/unfold bank preserves alpha and anchors.

Actual runtime faults found: wrist-only spin, low-handed golden activation reused for chromium, second wind-up lifted beyond the top HUD,35% rage gate, native50% chaingun transition overriding completed rage, and the old rage controller interrupting combos for a seven-second rest. C27 owns the new rage through _hf22Red; the retired A.rage controller stays off. Native50% phase change is excluded only for this Stage5 rage, preserving Stage8/Hama. Completion satisfies the existing _fb2RageDone defeat gate. New rage doubles hammer clocks and persists through healing and ball material changes. Core/hit/recovery/HP owners otherwise retained.

Verification and current recording: docs/CHRONOS_FINAL_1025.md and docs/qa/chronos_final_1025.json. Review docs/previews/chronos_frames_1025/index.html. Full test_fl still exits1 before assertions/summary due to pre-existing missing retired_art_archive_1022.cjs; not bypassed. No commit/push. Existing unrelated dirty work preserved.

## October25 — Matched Raiden component sets

Mike rejected mismatched pieces/colors after the wheel correction. Every one of
24 hulls now has six newly generated matching hardware modules, with matching
wing silhouettes and paint. No generic olive pieces on red/violet/orange/gray/tan
hulls. Compatibility stays within each vehicle set. Seven mobile ground bases
retain separate tracks, wheels and suspension; gear comes in olive/sand/gunmetal.
201 catalog objects. Old generic PNGs preserved on disk but excluded from the
current catalog/ZIP. Built-in imagegen sources, paint-cleanup prompts and even
frame/alpha export metadata retained. Browser79/0, all24 default/alternate fits
captured and reviewed, no page/console errors. Standalone art kit only; shipping
game files unchanged, no commit/push. docs/RAIDEN_MATCHED_SETS_1025.md.

## October25 — Restore Chronos combat contract and red rage

Mike corrected the combat design: overhead double strike plus left/right swings; physical ball with red gun-hit/white missile-hit feedback and NO ball lasers; red rage transformation, red armor and persistent authored red aura; 2x hammer attack clock; raised overhead missile-only healing hammer behind a lower-body foreground shield.

Root causes: C27 depth sweep bypassed the native second-hit/side continuation; C26 ball wrapper explicitly added three laser volleys; C26/C27 material routing ignored red rage, and C27 suppressed the aura. Corrected in existing owners. Depth now retains its impact scale through second-down/left/right before continuous retreat. Full current twist banks drive side poses and native measured head contacts. Shared Stage8 paths preserved. Red 235 frames are palette-only derivatives with identical alpha, pivots, even cells and weapon landmarks; original hammer geometry and blue energy preserved. Build source chains build_chronos_red_1025.py after the motion compiler. Rage doubles hammer attack clocks, not dialogue, healing, ball, or stun. SHOOT prompt proportionally scaled above the overhead head. Ball uses existing native alpha hit masks and mixer owns all attack sounds.

Verification: native restoration17/0, melee contact/dodge15/0, launched-missile/armor/counter21/0. No page/console errors. Palette geometry check235/235. Syntax passes. Full test_fl exits1 before summary because pre-existing retired_art_archive_1022.cjs is missing. Focused artifacts _shots/chronos_restore_1025; corrected review docs/previews/chronos_frames_1025/index.html. No commit/push; unrelated work preserved.

## October25 — City Life results music

Mike supplied citylife.wav for the end-stats screen. Imported its full 59.759958-second stereo recording as assets/game/shared/audio/music/CityLife_StageClear_1025.mp3; only the stageclear manifest key changes. Existing looping mixer, fly-off continuation, and exit ownership preserved. Reproducible importer: _BUILD_SOURCE/import_citylife_1025.py. Native Chromium stats-screen probe passes full decode, playback advancing, and old track stopping on exit; no page/console errors (_shots/citylife_1025/results.json and stats.png). Syntax checks pass. Required test_fl exits 1 before summary due to pre-existing missing retired_art_archive_1022.cjs. No commit/push.

## October25 — PixelLab Chronos motion, unchanged original hammer and full depth jump

Mike requested leftward torso twists, one-handed low side guard, a literal full-size jump offscreen followed by small top-entry/background landing/second jump/overhead strike, an unchanged hammer, and moving golden flame/cyan lightning chromium takeover. New final Stage5 owner assets/chronos_motion_1025.js uses GPT connected key poses plus pinned PixelLab motion:445 complete448x448 plates/23 banks, common224,252 pixel pivot/world scale512/342, white hits and measured landmarks. Same original blue_tool bitmap baked offline at tracked fists, exact native scale, constant126-unit grip/head span. No body sections. Palm animation and one native foreground field replace rejected generated shields. Displayed head anchors also own native Furious melee and counter/SHOOT staging. Full-size departure and small reentry switch scales while hidden; background landing, second jump, windup, dive and return remain continuous. No depth FOV/reticles.

Native focused checks71/0: motion14, counter21, melee15, intro21. Covers every new frame's actual native pixels, hit damage/flash expiry, real manual missile counter/recall, both swings and committed dodge, dialogue then full transformation before attacks. Fixed a real zero-length magnetic recall bolt draw error found during capture. Final150.6s Furious gameplay AV12/0, audible decoded peak.861, zero deaths/game errors, real counter/recall and three laser volleys. Updated98s21-part two-form reel fully decodes and plays/seeks with changing pixels; audible gameplay preview also passes. Review docs/previews/chronos_frames_1025/all-animations.html and index.html; artifacts _shots/chronos_motion_1025; docs/CHRONOS_MOTION_1025.md; durable QA docs/qa/chronos_motion_1025.json. Syntax passes. Required core suite still exits1 before assertions/summary because retired_art_archive_1022.cjs is missing; not bypassed. No commit/push. Prior art and unrelated dirty work preserved.

## October25 — Current Chronos animation catalog video

Mike requested a video of every current animation in both armor forms. Created a97-second,21-chapter side-by-side native-renderer pose reel, including older currently routed throw/cast/beam/tactical/rage banks, hit flash, empty-hand stun/recall and death. Shared pre-armor arrival/activation are explicitly labelled. Presentation-only staged checkpoints, silent, not continuous gameplay; no combat or art edits. Review docs/previews/chronos_frames_1025/all-animations.html; video _shots/chronos_catalog_1025/all-animations-both-forms.mp4; reproducible recorder _BUILD_SOURCE/record_chronos_catalog_1025.py and renderer _BUILD_SOURCE/chronos_animation_catalog_1025.js. Full decode passes,21 native groups have real pixels, no page/draw errors.

## October25 — GPT whole-body Chronos motion in both armor forms

Mike requested actual new GPT regular/chromium frames for extended hammer rotation, jumps/strikes, retreat, shield formation and physical ball unfolding. Generated64 complete connected actor frames, including8 progressive armor activation frames. Distinct reflective silver chromium plating, not palette-only attack variants. Fixed576x576 cells/common288,328 pivot, one proportional scale per bank, measured hammer landmarks, native white-hit banks. Source/provenance _ART_SOURCES/chronos_frames_1025; reproducible builder _BUILD_SOURCE/build_chronos_frames_1025.py; runtime manifest assets/game/shared/combat/chronos_frames_1025/manifest.json and assets/chronos_frames_art_1025.js. C26 lives in the existing final assets/chronos_contract_1025.js owner.

Dialogue displays regular armor; all eight authored energy/conduction/plating activation poses complete before attacks. Native double/side contact follows each material's measured head anchors. New whole spin plates extend the real hammer; old extra tool overlay suppressed. Held hammer briefly backspins when shot; detached orbit reverses with a0.16s gate and native magnet cue. Neither causes stun or dismemberment. Only the existing deliberate missile into the raised charging hammer stuns. Real hammer hit flash retained.

Ball fires exactly3 aimed native laser volleys, silent partners plus one approved enemyLaser shared-mixer leader per volley, then four physical unfolding/glow frames over1.65s. Canonical chip cue warmed explicitly; decoded voice ready4/currentTime advances/peak.224 verified. Retreat has continuous1.05s position/scale easing and recoil/braking poses in both materials. Removed the extra depth follow-up interruption; hammerGiantArm retains actual departure position rather than teleporting. No depth FOV/reticles. Generated shields form in front as one authored plate, without a duplicate wall. SHOOT paints after the actor, above hammer bounds and below the boss health HUD; recharge staging leaves room for it.

Native focused checks: frames18/0, counter20/0, melee15/0, intro21/0 (Normal/Hard/Furious and campaign). Actual damaged pixels/expiry, manual launched counter, all generated cells, full shields and both material retreats inspected. Syntax checks pass. Full required core suite still exits1 before assertions/final summary: missing _BUILD_SOURCE/retired_art_archive_1022.cjs. game.js LF and test_fl CRLF preserved. No commit/push.

Review docs/previews/chronos_frames_1025/index.html includes animated regular/chromium bank comparison and native Furious gameplay with dialogue/music/SFX. Recording uses real native God assist and short normal keyboard fire bursts to avoid Cole's intentional Fusion overcharge self-kill. Final150.38s AV decode12/0: native God on, zero deaths, three-volley/unfold order and real missile counter/recall present, decoded audio peak.811. Audible/seekable browser preview passes with no page/console errors. Media/probes _shots/chronos_frames_1025; durable QA docs/qa/chronos_frames_1025.json. Prior contract/recovery artifacts preserved.

## October25 — Chronos counter, armor, shield and hammer ownership repair

Mike rejected the lingering portal, missing armor charge/recovery, shield drawn behind the actor, ordinary-hit stuns, disappearing hammer and ground strike reticles. Stage5 route gate/rim now stop drawing during the approach/encounter; normal Stage9 route remains. Whole actor owns all hit/recovery/death poses; clean GPT opening and GPT empty-hand kneel/stand poses plus pinned PixelLab recovery are exported on448px canvases/common224,258 pivot, armored/red variants and native white-hit banks. First unpinned clip invented a hammer and was rejected. No sectional body sprites.

Native energy bolts visibly strike the raised hammer and conduct into the armor during startup, then native armor/attacks proceed after real opening dialogue. Chromium wall paints once in front. Only a deliberate missile into the glowing raised hammer during shielded recharge stuns: ordinary shots, body missiles and passive volleys do not. Physical test caught and fixed1002's unguided missile rejection after component contact consumed the missile; recharge now moves the final raised-hammer socket into view. Hammer flies/shrinks into space, returns along authored magnetic energy, and the same empty-hand plated actor kneels/stands. The old special death draw bypass now uses that same actor. Ground strike reticles removed; native regular/casting FOV retained, no depth-pass FOV/reticles.

Native checks: contract20/0, intro order21/0, previous Furious melee15/0, full AV11/0 and audible browser preview pass. Actual white damaged pixels/expiry, real launched missile contact, normal portal route, actor/wall draw order, source/native/decoded images inspected. Required syntax passes; full core still exits1 before assertions/final summary due existing missing retired_art_archive_1022.cjs. game.js LF/test_fl CRLF retained. No commit/push.

Final150sec continuous Furious/Cole/invulnerable native recording includes entrance, dialogue, armor, swings, depth attacks, real missile counter and recall, with music/dialogue ticks/SFX. No attack/pose injections or victory claimed. Separate18sec explicitly labeled recharge checkpoint. Review docs/previews/chronos_contract_1025/index.html; media _shots/chronos_contract_1025; durable QA docs/qa/chronos_contract_1025.json. Chronos owner assets/chronos_contract_1025.js; reproducible art builder _BUILD_SOURCE/build_chronos_contract_1025.py.

## October24 — Furious Chronos double slam and side sweeps retarget and accelerate

Mike requested Furious gameplay and called out slow, harmless double/side swings. A100sec native before run found all4 follow-up slams and184 side contact samples missed the moving ship (nearest side contacts151/141px). Stage5 Furious blue combos now snapshot the current player for the second slam, then snapshot each side target with a bounded0.18sec motion lead, step toward measured authored impact sockets during the warning and commit. Combo3.55->2.18sec; second impact1.20->.66sec; each side retains.40sec warning and strikes in.16sec. Swept contact follows displayed hammer frame anchors, retaining radius30 and independent hit sets/cues. The moving torso cannot ram during this combo, preventing early damage during its telegraph. Authored FOV lanes and existing impact reticle retained; no extra floating arrows. Hard/corrupted encounter timing unchanged. No generated art or balance-pool edits.

Native15/0: all3 strikes cause real shield loss at their rendered contact points, late escape works, committed side aim stays fixed, full boss white damage/expiry preserved, old unrelated cadence retained. Opening regression21/0 across difficulties/campaign; decoded native hammerImpact/hammerThrow mixer playback and nonzero analyser samples verified. Required syntax passes; full core exits1 before assertions/final summary due existing missing retired_art_archive_1022.cjs. game.js LF/test_fl CRLF preserved.

Final100sec continuous Furious/Cole/invulnerable run uses normal inputs and native entrance/dialogue/armor/combat, no pose/attack injections; video only. First recovery combo27.4s; later sweep approaches moving player36.8s. Final native trace shows a real left-sweep geometric overlap during strafing; actual damage for both sides is separately verified with invulnerability off. No complete fight victory claimed. Decoded native footage/contact screenshots reviewed. Review docs/previews/chronos_melee_1024/index.html has revised and original captures plus seek/half-speed controls. QA docs/qa/chronos_melee_1024.json; media _shots/chronos_melee_1024/{before,final}. No commit/push.

## October24 — Chronos opening waits for dialogue, then charges armor before attacking

Mike explicitly revised the opening order: no attacks until the beginning dialogue is complete, then show the chromium charge before combat. Restored the boss-only unfold hold in feedback_claude_1003 (world/player/radio clocks remain live), and removed build_integration_1003's older jump-before-armor rule. Intro end now returns to native idle: native difficulty HP scaling runs before fr_activation, all16 existing whole-actor armor frames and native charge/lock FX/audio play, then normal warned attacks. Guard refuses premature activation while the arrival conversation is active. HUD radio remains outside the playfield.

Native Chromium21/0 across Arcade Normal/Hard/Furious and Campaign Furious: no attacks/projectiles/armor during intro, real completion callback precedes activation, full armor playback precedes first attack, scrolling/input continue, original difficulty-scaled armor pools retained. Real-time65sec Furious/Cole/invulnerable recording9/0; dialogue7.4s, armor charge24.1s, first attack27.6s. Decoded MP4 dialogue/charge/first-attack frames inspected; no page/console errors. Updated review docs/previews/chronos_radio_1024/index.html and docs/qa/chronos_intro_order_1024.json. Native source capture under _shots/chronos_intro_order_1024. Syntax passes; required full suite exits1 before assertions/final summary due existing missing retired_art_archive_1022.cjs. game.js LF/test_fl.js CRLF preserved. No generation/spend/commit/push.

## October24 — Actual Chronos recording caught the second dialogue owner

Mike requested a fresh Stage5 recording. First native real-time capture revealed feedback_claude_1003's separate fb2Intro arrival conversation still drawing a large top-of-field dialogue box over the simultaneous tactical HUD radio. Previous isolated director probe cleared that owner and missed it. Its dialogue now renders in the same external Command radio; tactical barks briefly take priority while arrival text's reading clock waits, without pausing combat/render clocks. Native arrival callbacks and wording retained. Both owners checked in side/compact layouts, zero playfield dialogue blits.

Final continuous65sec native Furious/Cole debug boss encounter, invulnerability on, normal warning/entrance/attacks and no pose/dialogue injections. Both HUDs visible. Video only. Decoded MP4 speech frames inspected;19 focused checks plus7 full-recording checks pass, no page/console errors. Preview docs/previews/chronos_radio_1024/index.html; file _shots/chronos_radio_1024/stage5-chronos-speaking.mp4. First failed visual capture preserved as stage5-first-capture-legacy-overlay.mp4. Syntax passes; required full suite still exits1 before assertions/final summary due missing retired_art_archive_1022.cjs. QA docs/qa/chronos_radio_1024.json. No commit/push.

## October24 — Chronos radio clears the actor; scrolling continues

Mike reported that Chronos dialogue covered his animations and stopped scrolling. The cinematic world wrapper incorrectly passed dt=0 for every live conversation even though Chronos combat simulation continued. It now passes normal render time for combatLive speech. All Chronos trap-intro, original conversation, pilot replies and tactical announcements use the existing Command HUD radio outside the playfield in both side and compact layouts. Removed beta's obsolete floating portrait-panel override; director retains timing, input and callbacks. Selected pilot portrait stays intact. No new art/audio/combat balance.

Native Chromium16/0, actual starfield pixel motion, player movement, both speakers, native trap continuation and tactical queue checked; no page/console errors. Desktop/compact screenshots inspected under _shots/chronos_radio_1024. Syntax passes. Required test_fl.js exits1 before assertions/final summary due existing absent retired_art_archive_1022.cjs. QA docs/qa/chronos_radio_1024.json. No commit/push.

## October24 — Newly generated Critical Enemy Approaching alert

Mike clarified that he wanted newly generated upgraded artwork, then explicitly selected the wording "Warning: Critical Enemy Approaching!" (supersedes the preceding no-text request for this emblem). Built-in ImageGen created a new silver/gunmetal red/amber exclamation sign, then an integrated matching warning plaque with that exact copy. Both raw generated sources and the full prompt set are archived under _ART_SOURCES/approach_alert_1024. Builder exports one transparent768x640 cell, fixed384,320pivot, one proportional scale, losslessWebP, manifest and taxonomy registration. Native XART key alert_critical_1024 replaces old alert_up in boss/miniboss/rival approach renderer and preload; old title-card/radio overlays stay removed. Native rendered width capped360 and aspect preserved; baked lighting only, subtle existing alpha pulse. Source and native boss/miniboss/Harrier screenshots inspected, exact copy readable on space and busy city backgrounds. Focused Chromium16/0, no page/console errors; native alarm/countdown/spawns unchanged. Syntax passes and game.js remains LF; required core exits1 before assertions due existing missing retired_art_archive_1022.cjs. QA docs/qa/critical_enemy_alert_1024.json; preview docs/previews/critical_enemy_alert_1024/index.html. No PixelLab spend, commit or push.

## October24 — Boss/miniboss approaches use the alert sign only

Mike requested no approach text. Native drawWarning now uses alert_up for both boss and miniboss, with cached-canvas dimensions, a centered proportional size and subtle pulse. Generic boss-warning title cards, approach story/radio announcements and debug name floats removed; pending radio panels stay hidden during the alert. Rival banner shares the same authored sign. Stage load preloads its root; native alarm, countdown and spawn owners retained. Real Chromium probe_approach_alert_1024.py16/0: regular/debug boss and miniboss, natural Stage2/5 gates, Harrier pursuit, actual sign blits/no added lettering, spawn completion, no page/console errors. Native screenshots inspected under _shots/approach_alert_1024; durable QA docs/qa/approach_alert_1024.json. game.js LF preserved; syntax passed. Required core still exits1 before assertions/final summary because retired_art_archive_1022.cjs is missing. No art generation, commit or push.

## October24 — Connected boss art and animation owners repaired

Mike rejected rectangular PNG body separation and requested GPT poses before PixelLab animation. New connected Phoenix/infused-host banks and Chronos hold/cast/intact kneel use that workflow; gradual Phoenix v3 wing interpolation replaces the first abrupt candidate. Existing ghost/final-body authored plates are reassembled intact instead of rotating rectangular regions. Modules darken in place and shut off through native combat; no Stage8 cropped body PNG debris. Actual PH21 cannon/swoop clocks, sockets/talon contact and Chronos live stun draw override corrected. Anchored fallback dimensions/mask strides use actual frame size. 50 focused native checks pass, visible flashes/expiry and full-budget progression checked; recorded90sec Stage5 plus six30sec Stage8 checkpoint clips. No continuous clear claimed. Native review inspected; no page/console errors. Syntax passes; required core exits1 before assertions due existing missing retired_art_archive_1022.cjs. docs/BOSS_INTEGRITY_REPAIR_1024.md; review docs/previews/boss_animation_audit_1024/repaired.html. PixelLab rounded balance10.43->10.08, no top-up/commit/push.

## October24 — Boss animation audit recorded

Mike requested direct play/record review. Stage5Furious150sec, Stage8host210sec plus6later35sec form checkpoints. Actual render footage and source reveal repeated Stage8 infused conversion reel, anchored v19Paint hardcoded320dest versus448/640newactors, and Stage5 mixed art-family handoffs. No combat fix applied or claimed; Stage5 exact correction needs further measured routing audit. Native runs no page/console errors. docs/BOSS_ANIMATION_AUDIT_1024.md and docs/previews/boss_animation_audit_1024/index.html. No generation/commit/push.

## October24 — Portal foreground occlusion and full opening/destruction review

Mike requested symbiote behind portal until exit, destruction after Earth laser, and full HQ-to-Level1 review. Portal now draws after fluid as an opaque throat/rim foreground occluder. Initial destruction shots replaced with HQ event setup; four authored infrastructure/homes/city/naval shots inserted after downlink and before HQ blackout. All21 beats continuous; Storyroom snapshots revised baseline. Full run found real Audio.fadeOutMusic missing-method exception in finale; replaced with native clock volume fade on shared Snd current music, map restart retains own volume initialization.

Full silent review fury-full-opening-level1-review.mp4 contains opening at native reading pace, campaign map, then explicit editorial review cut to native Level1 start (menu inputs omitted). Automated menu replay after map did not reliably enter gameplay and is not claimed as successful end-to-end deploy. Separate native beginStage1/play/player reset capture reaches actual play/stage1, no errors; inspected gameplay pixels. Actual opening plus map capture no page/console errors. Native storyboard15/0 and Storyroom8/0. Required syntax passes; full core still exits1 before assertions due missing retired_art_archive_1022.cjs. No new generation/spend/commit/push. Full-sequence.html explains review cut.

## October24 — Lock satellite hardware and connect portal/contact/crawl

Mike identified real dish-size drift in generated full-satellite frames and a contact reset. Those frames are now rejected from live rendering. One clean satellite image owns hardware throughout all closeup/downlink frames; only existing authored animated fluid cells move along connected hull/panel routes with moving tip clips. Root mass feeds into these routes, no alpha fades or return to a clean generated frame. Portal center/approach Y aligned for straight exit. Earth shot renders the same hull and fully advanced crawling routes rotated together before laser. Actual native contact/crawl/downlink captures inspected. This is a layered authored-fluid animation, not newly generated full-satellite takeover. Native focused check8/0, syntax passes; full test suite existing missing retired_art_archive_1022.cjs exits1. Preview dracodia-locked-hull-crawl.mp4. No new generation/spend/commit.

## October24 — Physical corruption frame bank replaces reveal

Mike correctly rejected the still-plate reveal as static/fading. PixelLab PixMiniMax job f0274aa1-4b6b-433e-aa24-b95b997bcca9 generated40 frames plus input, pinned clean/infected256px endpoints. All41 contact frames inspected: progressive tendril extension across hub/panels, modest motion with stable structure. Actual takeover now draws that bank at full opacity over5.2sec, no radius wipe/dissolve or independent fluid badge. Motion is subtle and is not described as dramatic crawling. Source physical/ preserves all frames. Builder exports registered256cells/commonpivot128,128 and41frames. Circular portal and charged Earth laser preserved. Native probe8/0 and browser video decode passes; syntax passes; required core exits1 before assertions due missing retired_art_archive_1022.cjs. Final silent21sec video dracodia-physical-takeover.mp4. PixelLab charged0.0745USD, no top-up. No commit/push.

## October24 — Symbiote absorption and corrupted Earth laser

Mike requested animated corruption instead of a mass sitting on the satellite. Opaque fluid now feeds into the hull-bound spreading infection and is physically consumed by clipping (no alpha fade); no separate mass in downlink shot. Existing authored neural_archon_1023 beam_2 bank forms a continuous animated corrupted laser from the angled emitter after a charge, replacing data dots. Circular native purple portal retained. Native wide takeover/laser pixels inspected; focused probe8/0, no page/console errors, syntax passes. Full suite still missing retired_art_archive_1022.cjs exits1 before assertions. Video dracodia-corruption-laser.mp4,21sec/silent. No new generation/spend/commit.

## October24 — Circular purple portal correction

Mike clarified the actual circular purple Stage7/8 portal, not the rectangular Amethyst gate. Verified portal_encounters_1011 uses PL11 black_void for Stage8 void/reformation. Opening now uses that exact native circular purple bank with form/loop/close and preload. Native frame inspected (metal circle/purple aperture), attachment/alignment/audio probe8/0. Updated video dracodia-circle-purple.mp4. Syntax passes; full suite existing missing retired_art_archive_1022.cjs exits1. No generation/spend/commit/push.

## October24 — Attached symbiote, native purple portal and angled downlink

Mike requested no symbiote fade, an angled satellite and the existing purple PixelLab portal. Removed liquid alpha fades: emergence is a portal-plane reveal; the same full-opacity fluid remains anchored at the hull through takeover and on the rotated satellite during Earth transmission. Native PL11 amethyst_gate form/loop/close replaces C22 void swirl, all portal keys prewarmed. Satellite and liquid share one rotated local coordinate system; transmission starts at the measured lower emitter and follows its angle to Earth. Satellite moved below the header with full visible silhouette. No new art generation/credits.

Refreshed native storyboard and21sec video: docs/previews/opening_storyboard_1024/dracodia-attached-purple-downlink.mp4. Inspected portal/attached takeover/angled Earth pixels. Native opening15/0 plus attachment/portal/alignment/shared crackle decode/play8/0; no page/console errors. Syntax passes. Required full suite exits1 before assertions due existing absent retired_art_archive_1022.cjs. No commit/push.

## October24 — Faceless symbiote orbital takeover and Earth downlink

Mike rejected the face-bearing remnant and choppy satellite animation, then requested a better satellite and transmission to Earth. orbital_takeover_1024.js supersedes only opening replay shots: 8sec portal/faceless fluid approach, 8sec matched-hull infection spreading from attachment, 5sec visible downward data pulses to authored Earth, then original HQ blackout/pilot sequence. No demon face, old remnant or morphing satellite animation bank used. Blank dialogue frames omitted only for silent replay shots. Native music/progression/actual pilot aircraft unchanged; Storyroom snapshots this baseline before user edits.

Built-in image generation supplied a matched detailed clean/infected satellite pair (archived full source; exported common512px canvases). PixelLab supplied faceless128px liquid and64x256 signal, plus41 motion frames. Inspected all41: rejected shrink/disappearance frames20 onward; exported stable0..19 at common128px canvas/pivot and ping-pong playback. Infection reveals matching plate without rescaling metalwork. Authored Earth from homecoming owner. Builder owns losslessWebP sheets, geometry, hashes, JS registration and taxonomy. No atlas loader changes.

PixelLab stalled512Pro job cancelled. Credit balance0.79->0.65USD, no top-up; completed jobs saved in source jobs.json. Built-in satellite generation separate. Final MP4 is docs/previews/opening_storyboard_1024/dracodia-symbiote-downlink.mp4 (21sec,820x512, video only). Native Chromium renderer output encoded directly through bundled imageio-ffmpeg; decoded late frame inspected independently. Browser playback has no media error. Existing video.html and storyboard updated.

Verification: native opening15/0 (all9 aircraft, order, completiononce, shared beep decode/play, no page/console errors), Storyroom runtime8/0. Source frame contact sheet and native/decoded frames inspected. Syntax passes. Required full test_fl.js still exits1 before assertions/finalsummary because retired_art_archive_1022.cjs is absent from downloaded build. No full-suite pass claimed. No commit/push; previous work retained.

## October24 — Mike-authored HQ opening supersedes briefing draft

Mike specified HQ/history first (2026, Cold War legacy, purpose, nine remaining pilots), then global machine hijacking, Decker/Lizzie alarms and run, portal/satellite takeover, HQ blackout, selected pilot already airborne by jungle. Shared five-beep warning, flight communications OFF, unanswered radio, radar failure/return-to-base and jungle question. Removed the prior squad briefing, investigation orders, payback suffix and final narration. Six-second actual logo/rumble/active-thruster fly-off, picture/music fade and native map continuation. History split for readability; all nine aircraft retain identity. Storyroom stores native finale length rather than hardcoding14. No saved user project JSON changed.

Updated storyboard uses atomic native draw-and-capture to prevent RAF replacing one shot with another. Actual HQ first frame inspected; wide/narrow and native map inspected. Next section shows actual campaign map and existing post-Stage1 dialogue, not invented continuation. Native focused order/all9identity/map callback checks and Storyroom runtime8/0; no page/console errors. Required game syntax passes; full suite still exits1 before assertions due existing missing retired_art_archive_1022.cjs. No PixelLab spend or commit/push. docs/previews/opening_storyboard_1024/index.html and _shots/intro_order_1024/authored-checks.json.

## October24 — Opening warning, squad briefing and takeover replay

Repaired native opening sequence and all nine mission report lines. Restored authored dispatch/turn/run and satellite corruption animation masked by C22 stills; animated portal/Dracodia arrival precedes takeover inside security replay. Squad closeups/reactions and monitor animation; removed mismatched HQ square motion patch. Storyroom snapshots repaired baseline before user overrides. Native Chromium8/0 plus Storyroom runtime8/0; inspected wide/narrow pixels, no page/console errors. Required full suite still exits1 before assertions due missing retired_art_archive_1022.cjs. No credits spent, no commit/push. docs/OPENING_BRIEFING_1024.md.

## October24 — Fury Storyroom cinematic editor

Mike requested a storyboard program for cinematic dialogue and order. OPEN_STORYBOARD.bat launches the loopback-only local editor at8795/tools/storyboard/. Native script catalog and nine pilot versions, authored shot thumbnails, drag/reorder/duplicate/add/skip/delete, dialogue/speakers/minimum holds/art/flight/sound cues/notes, undo/redo, script view, draft recovery, JSON import/export, native preview and Apply to game. Review scene ordering stays distinct from explicit game-event assignments. Opening, narration, Dracodia speech/responses and actual invasion ending use their own adapters; ordinary barks/unused archived scenes are not blindly replaced.

Shipping adapter storyboard_1024.js and generated storyboard_data_1024.js load last. Only edited beat fields/order override live native scripts; original callbacks retain progression/reward ownership. Default project is empty/no test dialogue. Applies atomically write canonical JSON/runtime script and preserve ignored on-disk backups. Local origin/schema checks, no arbitrary path or executable-code writes. Server can reopen a running editor. Native editor19/0 + runtime8/0, server10/0 =37 focused checks; actual card/preview and wide/narrow screenshots inspected, no console/page errors. Syntax/Python compile pass. Full core still exits1 before assertions because downloaded GitHub lacks retired_art_archive_1022.cjs. No commit/push; previous work retained. docs/STORYROOM_1024.md and docs/qa/storyroom_1024.json.

## October24 — Beta priorities, shared shields and elite gauges

Mike requested the overnight report's top priorities and shield scaling on every level. Stage6 now has one result/debrief/map continuation, focused earned opposite pursuit, full saved route restore, native decline/confirm, result/reward once and completed-revisit preservation. Retired duplicate StageX combat card skipped on coastal arena. Shared owner/part flash refresh gates now guarantee recovery for each accepted pulse; direct legacy/Harrier/Chronos/Dracodia writers use the same route without zeroing or shortening native timers. Actual damaged and recovered pixels checked on Chronos, active Harrier, Herald and all five current Dracodia copies. Compact combat-live Chronos radio uses the actual resolved face portrait and native Command frame; wide/narrow captures inspected.

New beta_priorities_1024.js sizes all nine stages' ordinary shields from authored BF22/AF21 spans and bounded native hull extents, rejecting implausible legacy transformed metadata. Six transparent bubble families retain absorption/energy/hit/deploy/break clocks. PixelLab rectangular elite HP frame110x10 plus fill100x4, even crops/common proportional48px scale/clipped actual hull HP, stays during shield break. Owning build_beta_elite_1024.py registers resources/manifest/hashes/taxonomy. Accepted Pixen cost$0.0082; stalled Pro cancelled, balance3.16->3.15USD, no top-up.

Native Chromium31/0 across campaign/shields/elite pixels and boss pixels/live radio; no page/console errors. Required syntax passes; full core still exits1 before assertions because downloaded GitHub build lacks retired_art_archive_1022.cjs. No full-suite pass. game.js LF and test_fl.js CRLF preserved. Remaining BETA-05 armor/body/objective readouts, BETA-06 turret FX, BETA-07 metadata and human/allied-fire fairness. docs/BETA_PRIORITIES_REPAIR_1024.md and docs/qa/beta_priorities_1024.json. Existing work preserved, no commit/push.

## October24 — Stage5 last turret and Stage9 clarity / black eye / water warp

Mike reported the Stage5 miniboss unbeatable, no Retinas and an invulnerable right laser turret. Reproduced on actual spacebomber, not Earth siegebomber: spaceBulletHit selected the already-dead bomber-core, rejected damage, and consumed the laser collision ahead of the live right turret. stage59_repair_1024 returns only live bomber Retina pieces, prioritizes modules before the broad core and drops dead space collision candidates. Native N/H/F travelling lasers and held beams now damage the final right turret, live Retina acquisition renders its authored marker, and actual last-pool exhaustion reaches native death/rewards. HP unchanged.

Stage9 refits retained retired full-canvas _drawW/_drawH values; shields and death blasts read those. Record actual displayed BF22 hull span, retain native death ownership, bound transparent shells to144px and deduplicate nearby ordinary space-hit decoration. No hull/death/hit timer suppressed. Larger black Event Horizon from entry onward, eye-registered PixelLab drift/spin/lens charge, four committed eye-origin attack turns (aimed/orbit/strafe/spin gap) with authored water projectiles and shared approved electric/orb cues. Full-field PixelLab water-speed tunnel covers side HUDs too, protected3sec travel then native white/map handoff; overlay clears on exit.

Owning builder build_stage59_1024.py registers all sheets/cells/manifests/taxonomy/hashes together. Fixed320 black cells with common padding/measured eye160,160 and256 opaque warp cells; source scale1/common proportional world scale.60 visible +35 hit cells/7 lossless WebP sheets/914680bytes. Initial mechanical warp and ring-heavy charge rejected; accepted charge uses original armor plus generated lens only. Drift spark frames omitted. First pixel probe caught native nca_ registration prefix mismatch; fixed exporter, then verified actual new spin/warp pixels. PixelLab3.47->3.16USD plus2 bonus generations; no active jobs/top-up.

Final actual Chromium: combat13/0 (N/H/F), pixels5/0, portal/audio/all60cells6/0, preview6/0; zero page/console errors. Real decoded playback events/nonzero analyser samples for both eye cue routes, no stacked partner reports. All final screenshots inspected. Static server may log request aborts after browser teardown. Required syntax passes; required full core exits1 before assertions because GitHub lacks retired_art_archive_1022.cjs, same baseline blocker as download. No full-suite pass claimed. game.js/test_fl.js untouched. docs/STAGE59_REPAIR_1024.md, docs/qa/stage59_repair_1024.json; protected review docs/previews/stage59_repair_1024/index.html. Existing work preserved; no commit/push requested for this pass.

# 2026-10-22 — RE-SPEC actually undoes a combination, on the Forge, the Loadout and Decker's map menu

Mike: re-spec between stages in the loadout/forge and in the Upgrade Center. `assets/respec_1022.js` (after upgrade_center_1022.js; `window.RS22_OFF=1` disables): a re-spec removes every forged element on that weapon (NG+ purchased recipes excepted), refunds one upgrade per form, costs one re-spec; CHARGE or a click on the new RE-SPEC bar arms it, a second press within 3 s confirms. Decker's screen has a RE-SPEC A WEAPON row (rows now 4; LEAVE is index 3). ⚠ The 2/2 budget is granted on entering GS.STAGECLEAR, NOT by forgeStart (which used to refill it, so the map had nothing after a skipped Forge or a load); it rides the campaign save. Probe `probe_respec_1022.py` 20/0. Read [docs/RESPEC_1022.md](docs/RESPEC_1022.md).

# 2026-10-22 — Decker's Upgrade Center on the campaign map

Mike: forge/loadout as Decker's Upgrade Center, on the map next to Fury HQ, travel to it and enter it. `assets/upgrade_center_1022.js` (after start_menu_1022.js; `window.UC22_OFF=1` disables): a hangar island east of Fury HQ (the retired 0930 northern hangar art; SpriteCook had 2 credits). UP from Stage 1 flies the jet there; DOWN / LEFT / RIGHT / B return; FIRE or a second click enters Decker's screen: THE FORGE / SELECT YOUR LOADOUT / LEAVE. Each screen comes back to the map with Decker open again. The START menu's FORGE / LOADOUT row opens it too. The Forge keeps the stage's budget. ⚠ The camera writes its own eased value over the close follow-camera; easing the shared one settled halfway (z 1.13 vs 0.48). Probe `probe_upgrade_center_1022.py` 20/0. Read [docs/UPGRADE_CENTER_1022.md](docs/UPGRADE_CENTER_1022.md).

# 2026-10-22 — START menu for game modes; B no longer leaves pilot select, the map or a mode

Mike: no back/B out of pilot select, the campaign map or a game mode; a start menu with Return to Menu / Save Game / Load Game / Options / Forge-Loadout / Quit Game. `assets/start_menu_1022.js` (loaded last; `window.SM22_OFF=1` disables) wraps `Input.menuBack` once: on difficulty (not the password route), camp hub, pilot, co-op roster, map and the stage-1 cinematics the press is swallowed; moves inside a screen (co-op seat rewind, slot-picker cancel, map bar / Stage X focus) still work. START (P / pad START, never Enter) opens the menu over a frozen greyed frame. Save only from the live campaign map; Load from any of those screens; Options returns to the menu; Forge/Loadout from the map keeps the stage's upgrade budget. ⚠ `menuBackTick` routed PILOT->DIFF before the screen saw the press, so the co-op seat rewind never worked; locked screens bypass the router now. Probe `probe_start_menu_1022.py` 31/0. Read [docs/START_MENU_1022.md](docs/START_MENU_1022.md).

# 2026-10-22 — Boss Mode stations: drag the boss onto spots, pick what he does; three starter bosses

Mike: drag the boss onto positions and pick an action (orbit, fly in, fly out, fly and fire...) with the terminology and a plain-language description. SCENE tab: drag the BOSS chip onto the field (or STATION tool, key 3) and a picker offers 17 actions (9 MOVE, 8 ATTACK), each with a name, a sentence and the engine term. A phase with stations carries `plan` and its keys/zones are BUILT from it (`buildPlan` in scene.js; built keys/zones carry `st:<id>`, hand-laid waypoints survive). The engine never reads `plan`/`st`. Telegraphs are attack zones that start OFF and are switched by `zone` actions. STARTER BOSS loads THE GATEKEEPER / THE CHARGER / THE TURRET KING (entrance, then full HP / 66% / 33%). ⚠ ENGINE: a looping scene track used to own the boss for ever, so a later hp/phase-triggered track never started; `sceneHandsOver` now hands over at a key boundary when a later hp/phase trigger BECOMES true (already-true at start does not count; start/time never interrupt). ⚠ scene.js is CRLF - a Python text-mode rewrite silently converts it to LF. ⚠ The Inferno Reaver row is a MINI: wait on `subBossActive`, not `bossActive`. Probe `probe_stations_1021b.py` 19/0 (--bust 17/2), 0911a probe 16/0 after fixing three stale expectations, suite section 389. Read [docs/BOSS_STATIONS_1021B.md](docs/BOSS_STATIONS_1021B.md).

# 2026-10-21 — debug toolkit: GOD, real slow-mo, freeze/step, restart, phase jumps, best times

Mike: improve and upgrade Boss Mode and the debug modes. `assets/debug_tools_1021.js` (loaded last) adds, wherever debug is armed: F8 fight HUD, F9 GOD (refused at `playerHit`, never a pinned invuln - that blinks the ship), F10 restart, `[` `]` freeze/step, `-` `=` `0` speed 0.1-2.0x, `1-4` boss HP 75/50/25/5%, `5` kill, `6` weapon V. The debug menu cycles all five difficulties (INSANITY was missing), shows per-difficulty best times per fight and the last result; best times count unassisted wins only. Boss Mode gains GOD/FREEZE/STEP/RESTART/phase buttons, an ENGINE HUD toggle, footer fight stats and a RUN LOG. ⚠ The editor's old SPEED slider never worked: `updatePlay` resets `timeScale` to 1 every frame; speed is now a scale on the fixed 60 Hz clock's dt. ⚠ A frame that runs two combat ticks clears taps between them, so debug keys are read at the top of `combatFrame`. Probe `probe_debug_tools_1021.py` 45/0, suite section 388. Read [docs/DEBUG_TOOLS_1021.md](docs/DEBUG_TOOLS_1021.md).


## October23 — Furious live boss bot and30 full recordings

Test-only invulnerable Cole input bot; real RAF/engine/render/audio, native
enemy HP/phases/deaths, no forced damage.30 encounters/72.2min, including
Harrier+ace, Stage6/StageX rebels, all Dracodia forms, tutorial/bonus/alternates.
All30 saved videos fully decoded with audio. Native regression4/4; required
core BUILD OK/0errors/actual exit0. Fixed false Chromium announcement on a
declined activation and broken-chaingun stationary-fan stall, retaining native
cooling/Furious rage gate. Clean Chronos run confirms both. Runtime archives
and cache versions synced. Bot not loaded by shipping index. Reusable source
_BUILD_SOURCE/furious_bot_1023; gallery _shots/furious_bot_1023/index.html;
docs/FURIOUS_BOT_RECORDINGS_1023.md. Harrier summary recovery and variable native
FPS explicitly documented. No commit/push.

## October23 — Neural Archon face follows body, charge glow and16-frame lasers

Mike spotted a frozen rectangular eye patch. Removed the seed face paste from
all9 idle poses; whole PixelLab faces now move naturally. Each idle/charge/focus
cell has measured eyes, shared by visible laser origins and actual-pixel contact.
New PixelLab8-pose whole-brain eye/socket/brow charge,3 bright focus poses and
reverse recovery; authored white hit partners. New16-frame beam flow at24fps
through6 baked expansion widths. Warning fields sit behind the charged actor.
179 even cells/22 sheets. No runtime visual glow/tint/scale/rotation/fade added.
Cloud/geysers/timing/HP/Retina/native forms/death unchanged. Native39/0,
zero page/asset errors; face-source pixels compared, emitter alignment, actual
charge/beam blits, hit expiry and decoded audio verified. Focused native movie
saved. Full required core BUILD OK/0errors/actual exit0. Credits4.16->4.10USD.
Owning rebuild scripts repaired and archived. docs/DRACODIA_EYES_1023.md,
qa JSON, _shots/dracodia_eyes_1023/index.html. No commit/push.

## October23 — Dracodia Neural Archon replaces Harrier copy

Mike replaced only Stage8 slot6 with a PixelLab mechanical/code/alien brain.
Whole384px actor; fixed evil eye sockets; lobe/circuit/tendril loop; expanding
eye lasers with6 baked widths;3/4/5 warned code geysers N/H/F; finite timed
cloud shield and vulnerable recovery. Actual beam/plume pixels own contact.
Generated digital assembly/dissolve, white hit frames, native Retina/core HP
save, copy-death and single final death/reward retained. Standalone Stage6
Harrier, Hammer, helicopter and volcano unchanged.71 even cells/18 sheets.
Native31/0 +continuity4/0; no page/asset errors; decoded audio and native
movie captured. Full required core BUILD OK/0 errors/actual exit0. PixelLab
displayed4.44->4.16USD. Sources/builders/probes preserved, no commit/push.
docs/DRACODIA_NEURAL_ARCHON_1023.md, qa JSON, _shots/dracodia_brain_1023/index.html.


## Hammer tactical transition and shared SHOOT header (October23)

- Every boss SHOOT! objective/header uses Stage6's authored nwarn_shoot graphic through bossShootGraphic. Preload boss_shoot_prompt; never replace it with plain text, a Retina ring or a custom warning box.
- Stage5 chaingun handoff: strike the exclusive chaingun icon box (never a chest), throw the canonical glowing hammer upward until offscreen, eject the actual gun, catch with articulated arms, then enter tactical gunfire. Native Chromium activation must retain the acquired gun and return to chain_warn, never respawn a held hammer.
- Preserve dark armor outlines/seams, fixed body unit/pivots, visible white hit flash, matched red rage weapon variants, native emitter/FOV socket agreement and existing attack/death owners. See docs/HAMMER_TACTICAL_1023.md.
## October21 — complete standard/corrupted Hammerboss acting and requested GitHub publication

Mike requested new PixelLab acting for both existing Hammerboss designs, then upload to GitHub. Added47 registered banks/763 cells/2,752,730 lossless WebP bytes: overhead/jump/side strikes, raised-hammer hold, empty-handed throw follow-through, armed/unarmed casting/rage, body-only laser posture, solid Chromium takeover/action palettes, whole-body spin and actual ship/ball transformations. Native ship and ball identities were exported/inspected as references. Original standard kneel/get-up/death retained; corrupted stun uses a new deep unarmed kneel/hold/reversed get-up. Rejected baked beam/matte, extra props, duplicate hammers and circular armor overlays. PixelLab displayed11.05->9.58USD (1.47 used), no active jobs/top-up.

hammer_acting_1021 owns one whole actor after old render owners. Explicit source-key tags filter retired body/casting/charged canvases, preserving native effects and detached weapons. Final pixel review removed phase-two casting extra arms and puts the released hammer/laser in front of the torso. Measured tips align leaps/charged/giant/side/crate impacts with existing committed hazards. HP, damage, clocks, N/H/F books and original damage/safe footprints retained. Actual owner/part hit flash and natural expiry verified. Exporter owns sheets/cells/taxonomy/manifests/hashes together; frame dimensions even, shared pivots/scales/padding. Ship bank320x320 preserves full native aircraft. No per-frame silhouette fitting.

Required syntax/full core8943 assertions, zero errors, exit0/final BUILD OK. Final native Chromium105/105 across N/H/F/all763 cells/contacts/hit pixels. Earlier complete preview33/33; final focused actual laser/throw release7/7 after final layering fixes. One repeated full preview run stalled after corrupted slam and was stopped; partial output is not counted. Final throw screenshot exposed preview entering spin without target initialization; replay now calls native hammerBoomerangStart and checks finite projectile coordinates. Native production initializer already provided these targets. Final screenshots inspected, no page/console/draw/asset errors. game.js LF/test_fl CRLF retained. See docs/HAMMER_ACTING_1021.md and docs/qa/hammer_acting_1021.json; replay docs/previews/hammer_acting_1021/index.html.

Publication includes current BOF game/art fixes and owning builders/probes, as Mike requested. Main was73dd1800, origin/main matched before staging. Unrelated projects, trailer/audio scratch, private configuration and transient upload links remain outside the publication. Exact published commit is recorded by Git.

## October21 — remove remaining helicopter charge bursts and restore missile launch cadence

Mike still saw a large rotor-centred white/green charge burst beside the approved sonic charge, and reported absent missile firing audio. The earlier draw-only suppression missed two separate native chargeTell navalFlash producers: a sustained s1fx_wind_vortex on lane lock and repeating s1fx_green_impact flashes. Removed both producers and the retired native impact overlay itself; sonic_effects_1021 no longer mutates _ovChargeGlow around drawing. Each normal ram tell and sonic-combo tell now paints exactly one approved sr21 charge at the firing mount. Real rotor-tempest attack vortex/blades and native damage flashes remain. Attack clocks, lane lock, movement and collision retained.

The existing overlordRocket sound was throttled for0.75s despite native pod release intervals0.17/0.13/0.18s on N/H/F. Set its cooldown0.10s, gain0.78 and native unfiltered playback so each separate launch report can sound at release. Existing sample/launch owner retained; no replacement art or credit spend. Runtime cache queries helicopter-charge-audio-1021. Preview adds actual native missile-barrage replay alongside charge/sonic scenes.

Native probe_helicopter_charge_audio_1021.py20/20: advances entire real N/H/F ram and sonic tells, zero old charge flashes, one animated sonic source-cell blit per charge frame, actual ram/wave release, retained rotor-tempest vortex/blades, native pod release counts4/8/5 matching accepted sound reports, real HTMLAudio playing events and nonzero real-time audio analyser samples at default SFX0.4. Screenshots inspected; zero page/console/draw/asset errors. Preview charge/missile controls2/2. Evidence _shots/helicopter_charge_audio_1021/native-report.json and _shots/helicopter-charge-audio-native-final-1021.log. Initial probe fixture froze efxClock, stopped at floating-point1.6s and reused prior encounter sound timestamps; corrected those fixture issues before recording the final pass.

Required syntax passes. Initial full core exit1 exposed one obsolete source assertion demanding the retired _ovChargeGlow render; updated it to require its absence while retaining the enraged hull pulse. Final full core8943/0errors, actual exit0/final BUILD OK (_shots/helicopter-charge-audio-core-final-1021.log). game.js LF/test_fl.js CRLF preserved. All existing local work retained; no commit/push.

## October21 — exact gold triple-arc Razorback projectile corrected

Mike again showed the small upward-facing gold arcs and explicitly requested them flipped, red/large for the Furious tank and green/medium for the green Razorback. Exact asset identification found playthrough_1011/sonic_pulse_00..15, used by targeting_1017 er26ProjectileDraw for _target17Art=sonic. This Retina-targeted emissile is separate from rzbSonic, native R.waves, Cole's wave/wake and the modular ground turret fallback touched earlier. Those earlier focused probes forced the native sonic attack before the separate Retina channel fired; they did not verify the screenshot's projectile. A real legacy-control screenshot now reproduces those exact gold arcs beside the corrected frame of the same projectile.

Preserved all16 original arc animation frames, original alpha/silhouette/neutral highlights and pixel luminance (rounding error<1). Two fixed128x128 sheets, pivot64,64/common scale1,32cells/202990bytes. Runtime faces the upward-authored crest along its actual velocity (half-turn for downward attacks). Green pulse grows78.4->112 and red117.6->168 over0.65s; Furious is1.5x medium green. The actual firing port's tank supplies its palette flag, including each independent green Hard-mode tank; global difficulty does not override an owner. Shot clocks, guidance, HP, interception and collision unchanged. Player Forge gold pulse still uses the untouched original art.

Owning build _BUILD_SOURCE/build_razorback_pulse_1021.py; registry razorback_pulse_art_1021.js, _ART_SOURCES/razorback_pulse_1021/export-audit.json and rp21_ taxonomy. targeting_1017 delegates only its sonic draw to sx21TargetPulseDraw; index cache queries for both targeting and sonic owners bumped to razorback-pulse-1021. Preview targetPulse selects this exact native attack. No PixelLab generation/spend. Existing authored animation reused, no placeholder/procedural sprites.

Native probe_razorback_pulse_1021.py18/18: all32 source-cell frames/palette pixels/no gold, natural N/H/F encounter progression until Retina pulse release, both real Hard actors/ports, actual owner color/size/facing, retained native HP/interception/guidance, exact legacy-gold before versus corrected-red after, and preview reaching the actual attack. Source/contact and native before/after screenshots inspected; zero page/console/draw/asset errors. Evidence _shots/razorback_arc_1021/native-report.json and _shots/razorback-pulse-native-1021.log. Updated older probes' expected enemy-pulse prefix/native canvas metadata and animation frame-count handling. Required syntax and full core8943/0errors, actual exit0/final BUILD OK (_shots/razorback-pulse-core-1021.log). game.js LF/test_fl.js CRLF unchanged. Previous local work retained; no commit/push requested.

## October21 — helicopter incoming edge arrows and asterisks

Mike rejected red columns and requested flashing arrows/asterisks at the screen edge the helicopter comes from. ovRushWarningDraw no longer paints its quarter-screen red fields. It now uses the existing warn_escape_arrow_0916 and bmfx_alert_{green,yellow,red}_impact_imminent source graphics: top edge with downward arrows for north entry, bottom edge with upward arrows for south entry. Markers track the actual active/committed native lane; camera clamping, constant screen size and HUD clearance keep them visible in compact and wide views. Alpha pulses on the attack clock. Existing lock-beep and charge audio ownership retained. Regular ram tells also use these edge markers instead of a full-height field; the sonic-wave tell retains its separate authored warning.

Marker painting is deferred to after the native boss pass, so offscreen/omitted aircraft still have incoming warnings. No attack timer, movement, lane selection, collision, difficulty or hit-flash changes. Stage-load and attack-entry warm the existing marker art. No generated sprites or credit spend. Runtime sonic_effects_1021.js/cache helicopter-entry-1021, preview adds native rushNorth/rushSouth options. South replay initializes native first-leg order before selecting the south leg: the first failed probe had incorrectly started leg1 with an empty order array; that was a fixture/replay failure, not evidence of a production south-entry bug.

Native probe_helicopter_entry_1021.py29/29: N/H/F north/south actual marker pixels and direction, absent red-column draws, unchanged native rush/ram state, committed movement and existing beep dispatch, visibly changing flash pixels, compact southern placement, and both native preview routes. Source arrow/asterisk art and screenshots inspected; zero page/console/draw/asset errors. Evidence _shots/helicopter_entry_1021/native-report.json and _shots/helicopter-entry-native-final-1021.log. Required syntax and full core8943/0errors, actual exit0/final BUILD OK (_shots/helicopter-entry-core-final-1021.log). game.js LF/test_fl.js CRLF untouched. Existing local work retained; no commit/push.

## October21 — remove helicopter green safe-lane rectangle

Mike rejected the mint rectangular field around the player during the helicopter's strafing attack. It came from ovSweepSafeDraw, not the new sonic charge or authored FOV. sonic_effects_1021 now suppresses that draw only for damkeeper; the underlying native safe-gap coordinates, targeting, gunfire cadence, difficulty tuning and attack state remain intact. Other warnings, new sonic charge, native hit flashes and other encounters retain their owners. No new art or credit spend. Preview adds native strafing sweep replay and runtime cache query helicopter-box-1021.

Real Chromium probe_helicopter_box_1021.py13/13: before/after actual green rectangle pixels, all3 difficulties, same sweep state/gap/tune, actual twin-gun release and retained authored charge warning/new sonic glow. Screenshots inspected; zero page/console/draw/asset errors. Evidence _shots/helicopter_box_1021/native-report.json and _shots/helicopter-box-native-1021.log. Required syntax and full suite8943/0errors, actual exit0/final BUILD OK (_shots/helicopter-box-core-1021.log). Native sweep preview2/2 also passes. game.js/test_fl.js unchanged. Existing local work preserved; no commit/push.

## October21 — sonic pressure facing, live charge and sound-round motion

Mike's screenshot follow-up requested a larger red incoming pressure front facing the player and growing toward them, stronger PixelLab tank charge and animated sound rounds, removal of the helicopter's old charge reel, and the new helicopter wave for Cole at his own size. sonic_effects_1021 now routes untagged rzbSonic shots from modular sonic ground turrets before their generic gold orb fallback. Original red crescent is turned into its velocity and grows48->88 over0.65s; native shot type, speed and direction retained, width36/height28. Actual Razorback sonic/nova rounds retain the distinct metal-core sound projectile and original pattern/flags. Stage1 ring gaps and radial collision stay native.

Two new PixelLab reference animations used the actual original red charge and metal-core sonic bullet PNGs. Original charge stays visible beneath moving generated ring/light detail, preventing the model's dissipating middle frames from blanking the core. Original missile metal restored at its fixed authored coordinates; energy bands move around it. Four green/red banks,36frames,855826bytes,256x256/pivot128,128/scale1. Green generated energy derives with preserved luminance and neutral highlights; original green source provides its base. Original first/last poses retained. Existing credits1.09->1.05USD; both jobs completed, no top-up. New source/audit _ART_SOURCES/sonic_refine_1021/, builder/download _BUILD_SOURCE/{build_sonic_refine_1021,download_sonic_refine_1021}.py, generated registry sonic_refine_art_1021.js. It supersedes so21 charge/bullet playback; original so21 wave/ring banks stay active. Taxonomy sr21_ is builder-owned.

Helicopter draw temporarily suppresses only the old s1fx_green_impact charge reel and restores its simulation value in finally; native hit-flash timers remain intact. Both sonic tell and ram tell show new sonic charge at the actual mount. Cole draws the exact animated green helicopter crest, upward toward his flight, with his previous wave-width scaling and one proportional scale. Existing Cole damage, reach, charge levels and wave hitbox unchanged. Cole's old gold distortion wake is also replaced with faint animated green-wave echoes; native charge/release/impact plates and trail simulation/lifetimes remain intact. Preview adds looping incoming-pressure and Cole scenes and retains native encounters.

Final real Chromium probe_sonic_refine_1021.py48/48, zero page/console/draw/missing-art errors: every active animation cell in actual ctx.drawImage, native N/H/F tells/releases, Hard duo, actual damaged gun pixels and flash expiry, ring gaps/precise collision, original proof flags, larger downward red wave/growth, Cole all3 charge sizes and helicopter old-charge absence/native clock preservation. Inspected native incoming small/large, Cole, tank, helicopter shots and contact sheets. Evidence _shots/sonic_refine_1021/native-report.json and _shots/sonic-refine-native-final-1021.log. Required game/new-script syntax and full suite8943/0errors, exit0/final BUILD OK (_shots/sonic-refine-core-final-1021.log). game.js LF/test_fl.js CRLF unchanged. Main73dd1800; prior staged/unstaged/untracked work retained; no commit/push requested.

## October21 — original sonic artwork correction

Mike requested the sonic effects remain 100% based on their original graphics. This supersedes the prior sonic FX redesign below. Eight original 256x256 green/red Razorback bullet, wave, ring and charge PNGs were supplied as PixelLab animation references. Export uses generated luminance only to animate the opacity of the actual original pixels: every RGB value and nontransparent silhouette remains original, with byte-identical first/last frames. No generated geometry, matte, recoloring or recentering ships. Lossless WebP exact=True preserves decoded RGBA. Stable pivot128,128, proportional scale1; 8 banks/72 frames/1587248 bytes. Red charge shares the original green charge light-motion signal over its actual original red pixels; its slow separate request was cancelled. Seven jobs completed; no remaining jobs from this correction. Existing credits only, no top-up.

sonic_effects_1021.js now wraps the original native renderers, replacing only their scoped original sonic textures with animated original cells. Original metal-core corkscrew projectile, broad crescent, pressure ring clipping/gaps, sizes, rotation, FOV and collision are restored. Both helicopter variants retain their original shared green sonic artwork, plus original charge pixels at the actual sonic mount. Outside enemy rendering, original XART keys return unchanged assets. Original owner controls attack timing, damage, HP, difficulty, interception and native part-hit flash/expiry. index.html loads sonic_original_art_1021.js; previous candidate registry and sources remain archived and unloaded. ART_TAXONOMY marks old sx21 candidate superseded and records so21 ownership.

Source/jobs/audit: _ART_SOURCES/sonic_original_1021/. Builders: _BUILD_SOURCE/{download_sonic_original_1021,build_sonic_original_1021}.py. Contact sheets and real arena screenshots inspected. Native probe_sonic_original_1021.py final46/46, zero page/console/draw/missing-art errors: all72 actual source-cell blits, original palette/silhouette, distinct animated alpha, original native radial clipping, N/H/F charges/releases, both Hard actors, actual damaged gun pixels/part-flash expiry, helicopter mount charge and unshootable fronts, precise collision and preview replay. Evidence _shots/sonic_original_1021/native-report.json and _shots/sonic-original-native-final-1021.log. Required syntax and full core suite8943 passing/0errors, exit0/final BUILD OK in _shots/sonic-original-core-1021.log. Core game.js/test_fl.js untouched. Existing unrelated local work preserved; no commit/push requested.

## October21 — PixelLab Sonic Tank and helicopter effects

Mike requested improved waves, spirals and charge effects for both green/red sonic tanks and both helicopter variants. Added late sonic_effects_1021 owner and its generated registry. Six accepted PixelLab effect-only motion banks,14 palette/playback sheets,226 real frames,1200224bytes. Actual green/red Razorback muzzle spirals, sonic pellets and expanding pressure rings; Overlord native green/lime charge aura plus moving spiral core, broad acoustic waveform and separate narrow pressure blade. Existing chassis/rotors, native2.1s helicopter tell, tank warning clocks, damage, HP, speeds, angular safe gaps, projectile interception/proof flags and weapons stay with their original owners. Hard keeps its two actual Razorbacks.

All exports use one shared even canvas, padding/crop and physical pivot per bank with proportional source scale1. The build owns every sheet/cell registration together. Offline hue variants preserve pixel luminance and neutral highlights. Removed neutral gray matte debris from effect-only output. Tank ring keeps11 selected generated poses; six unstable collapsed-radius/center-artifact poses are retained in source but excluded from runtime. Every selected pose remains visible under the original clipped danger annulus; no procedural stroke replacement. The rejected tank/card seed and target-like charge bank are recorded in rejected.json; true spiral regenerations supersede them. No local user reference images were uploaded. Existing credits only: balance1.71->1.52USD, approximately0.19spent; all jobs complete.

Builders/download/audits: _BUILD_SOURCE/{download_sonic_effects_1021,build_sonic_effects_1021}.py; _ART_SOURCES/sonic_effects_1021/{jobs.json,rejected.json,export-audit.json}; SX21 taxonomy. Contact/motion banks inspected, with real Chromium source-cell playback for all226 frames. Native probe_sonic_effects_1021.py43/43: Normal/Hard/Furious real charges/releases, both Hard actors, actual damaged gun pixels and native part-flash expiry, ring visibility every pose, safe angular gaps, unshootable helicopter fronts, unchanged precise collision, live preview replay and difficulty controls. No page/console/draw/missing-asset errors. Evidence _shots/sonic_effects_1021/native-report.json, screenshots and sonic-native-final-1021.log. Required game/new-script syntax and full suite8943/0errors/exit0; _shots/sonic-core-1021.log reached final BUILD OK. Core game.js LF/test_fl.js CRLF unchanged. Preview docs/previews/sonic_effects_1021/index.html drives the actual encounters with a protected review pilot. Previous local fixes retained; no commit/push requested.

## October21 — close campaign arrival, animated ocean and pilot exhaust

Mike requested much closer map arrival/selection, the newer animated water, no black outside dialogue frames and active flight thrusters for every pilot. campaign_follow_1009 now targets1.65 instead of1.10 (50% closer), including the actual boot/HQ approach. Selected flags72px and hulls68px replace56/52, using authored art without smoothing. Camera now steps the ship once BEFORE calculating its view; the later native ship-update call consumes that step. Full-hull bounds stop north/south hops from slipping under the briefing/top bar. Manual overview, StageX/Rebel and rift cameras retain their separate owners.

New campaign_water_1021 reuses the approved32-pose S1W20 blue ocean atlas/cells on cmap2.t; it replaces the static-tile double-drift ocean with actual animation, without broadening Stage1's terrain gate or changing biomes. The legacy wide-map renderer can use the same helper. Shared ui20Nine no longer paints a rectangular black underlay outside the authored frame silhouette; opaque text interiors remain in the source plate. No new raster exports or PixelLab spend.

pt11OpeningShip now draws the actual pilot hull's existing animated engine pixels at their measured mounts, with cinematic-time frame selection independent of the idle combat clock. Every pilot receives a steady animated burn in the split flyover. Finale passes its existing growing boost power through the same owner, removing the duplicate exhaust draw. Player exhaust frame is restored afterward. Existing authored aircraft, logo, cockpit, fast scroll, inputs and campaign completion retained. Updated runtime cache queries and both native review links.

Verification: native Chromium131/131 (intro52, all9 map locations/navigation/unlock/overview/compact57, all9 pilot exhausts/actual dialogue-background pixels/boot/32 ocean source cells15, review controls and save isolation7). Inspected desktop/narrow dialogue, Yuri/Lizzie exhaust and close map/boot screenshots. No page/console/draw/missing-art errors. Native camera tests originally caught north/south lag and now pass after the update-order repair. Dialogue pixel probe uses a visible magenta background because the native canvas is alpha:false; bevel cutouts inside the removed backing preserve that background while text pixels remain opaque. Required syntax and full suite8943/0errors/exit0, final banner recorded in _shots/campaign-flight-core-final-1021.log. Focused report _shots/campaign_flight_1021/report.json; navigation _shots/campaign_close_1017/after-verification.json. game.js LF/test_fl.js CRLF unchanged; previous local work retained. No commit/push requested.

## October21 — clear Harrier bay and activate native hull guns

Mike rejected the two added turrets over the Harrier bay; fan-side weapons stay. stage6_roster_1017 now retains only outer laser0/laser3 and removes inner laser1/laser2 entirely from drawing/collision/Retina. Four original gun housings already painted into carrier_closed_wells at source(177,103),(211,94),(301,94),(335,103) become real individual hullGun0..3 objectives. The removed pair's HP is split across those4 guns, preserving total carrier health/co-op scaling. No extra reactor; native fan damage/turbulence, bay launching, flyovers and carrier-to-Nightwing continuation retain their owners.

Existing whole hull remains intact. Four tiny glow/hit/disabled masks derive only its authored metal-highlight pixels, avoiding blue rectangular patches. Fixed32x40 canvases, common16,20 pivot, native pixel scale and transparent margins; totalPNG1848bytes. build_harrier_hull_masks_1021.py generates the masks and harrier_hull_art_1021.js registration/provenance together; taxonomy records hh21_gun_. No generated replacement turrets or PixelLab spend. Same sockets own hitboxes, Retina, warned fan and bullet/muzzle release. N/H/F gun warnings1.10/1.00/0.85s;5/7/9 committed nonhoming rounds per gun with0.160/0.125/0.100s gaps. FOV shows fan edges/centre with reduced alpha instead of stacking9 opaque textures per gun. Native animated MG muzzles follow each firing socket; preload the actual d27 muzzle SHEET so the first release also draws. Destroyed guns visibly flash then darken their original pixels and stop firing.

Verification: focused probe_harrier_hull_1021.py22/22, N/H/F, full-health budget, absent bay modules, retained outer art, all4 real gun emitters, first and every release matched to a native muzzle draw, FOV reaction time, actual J rounds through shared collision, damaged pixels/expiry and independent destruction. Broader probe_stage6_repair_1018.py106/106 covers Fortress, physical bay jets, fan damage/drift, departure/return, reactor-free Harrier breakup, giant blue jet and persistent active allies across all3 difficulties. Updated its exact module expectations8->10 and post-laser remainder3->7; its old radio counter was deliberately disabled by Command UI, so it now verifies actual current UI20 renders and a valid paginated current combat line. Screenshots inspected; no page/console/draw/asset errors. Evidence: _shots/harrier_hull_1021/report.json and *-fov/*-warned-rain.png; broader report _shots/harrier_wing_1018/native/report.json and _shots/harrier-hull-stage6-regression-1021.log. Required syntax/full core suite8943/0errors/exit0; _shots/harrier-hull-core-final-1021.log. Core game.js/test_fl.js unchanged, previous local changes retained. No commit/push requested.

## October21 — restore Stage5 Hammer animation identity

Mike prefers the older Stage5 Hammer frames and reported conflicting actor plates. Removed the HB20 blue-body overlay/global drawImage suppression layer and its Stage5 head/gun remapping. Stage5 now delegates to the prior native renderer, retaining original orbital strikes, hammer throws/spins, ship/ball transformations, charge/Chromium poses, dedicated chaingun and shield-form/wall banks. Original16-pose HM10 side-swing arrays are no longer replaced by HB20 counter banks; native solver, measured hammer targets and gun muzzle follow the restored art. PT11 idle rendering now defers while hc11Counter exists, allowing the full original jump-counter sequence to draw instead of its idle core plate.

True Stage5 stuns use original arch_stun_0920 impact/kneel/raised-hand frames, spread across the native5/4-second state clock (including accelerated playback), rather than standing shocked for the entire downed window. Other recover/get-up states retain the dedicated recovery bank. Phase-two crate interlude uses the original orbital-strike reel; its crate position matches the measured frame7 hammer tip at impact, and the existing pickup/chaingun handoff remains. No attack timing, HP, damage, invulnerability or reward change. Dracodia Stage8 retains its separate corrupted rig and attack book; no generated art or credit spend. Existing Stage4 lightning/Stage1/tutorial/intro fixes preserved. No commit/push requested.

Verification evidence: _shots/hammer_restore_1021/ includes before/native comparisons, restored frames, actual arena shots and counter-strike. Native probe_hammer_restore_1021.py covers N/H/F actor banks, damaged-pixel flash/expiry, shields, kneeling/get-up timing, complete original side counter, actual crate-contact alignment/native chaingun handoff and independent Stage8 rig. It allows normal animated glow drift and requires99.9% of added white silhouette-flash pixels to disappear; it does not zero production flash timers. Final native report107/107passed,0 page/console/draw/asset errors; screenshots inspected. Required core syntax and full suite8943/0errors/exit0; _shots/hammer-restore-core-final-1021.log. game.js LF and test_fl.js CRLF untouched. Local only.

## October21 — Stage4 lightning cannot be shot down

Mike repeated that Stage4 boss lightning must never be interceptable. Real Chromium reproduced the remaining hole on all3 difficulties: actual sg17Wing lightning missile releases were dead/removed after ordinary gun collision, while native boss balls already survived. The helper owner explicitly assigned shootable=true and weaponProof=false. Both current storm_assault_1018 and fallback storm_guard_1017 helper owners now call sg17Protect after all release fields are set. The existing immutable proof flags cover balls, lightning bolts, lightning machine-gun rounds and electric spread immediately at their factory. Shared combat-only sa14Electric recognizes the canonical sg17 flag, rejecting interception and defensive clears. Kept the render classifier separate so lightning bolts and missile-shaped lightning retain their actual art rather than turning into balls. Physical missile behavior, attack timings, collision sizes, movement and hit feedback unchanged. Updated3 cache queries; no generated art or credits used.

Native probe_storm_proof_1021.py:82/82 checks,0 page/console/draw/asset errors. Actual helper missiles survive MG/beam/gmiss/iceorb/flame; boss orb/lightning/lightningmg/spread survive all5 paths, N/H/F. Positive controls confirm the same collision still destroys physical missiles. Native full-row screenshots inspected. Baseline recorded64pass/3fail; all3 actual helper gunfire cases failed before repair. Evidence _shots/storm_proof_1021/{baseline.json,report.json,*-lightning.png}. Required syntax and full core suite8943/0errors/exit0; final log _shots/storm-proof-core-final-1021.log. game.js/test_fl.js untouched; previous local work preserved. No commit/push requested.

## October21 — Stage1 boats, dam clearance, helicopter return and story framing

New late stage1_repair_1021.js owner adds committed boat attack tells (0.65s gun / 0.75s missile) and readable authored muzzle reels following actual surviving gun modules. Native bullets, hit feedback and boat movement retained. Shared ground_traffic_1018.js excludes the intact dam source rows210..420 using full visible hull clearance, including fail-open queries, reservation and movement. Other stages retain existing terrain behavior; fixtures remain separate.

At half health the helicopter commits its existing alternating charge-pass sequence immediately instead of waiting through a long gun/salvo state; verified south-to-north bullet rain on Normal/Hard/Furious. No HP or invulnerability change. Existing dam mini-jet raid moved from pre-boss gating to after actual helicopter death and8.6s whiteout. Native exit waits for its four waves; music resumes and original rewards/campaign callback retained.

Post-stage Yuri/Decker were thigh-cropped source portraits ending visibly above the dialogue box. Their source bottoms now extend behind the opaque panel with complete heads in view. Removed fractional animated background zoom responsible for nearest-neighbor shimmer; authored backgrounds and dialogue controls retained.

Verification:19/19 focused native Chromium checks, actual muzzle pixels/module anchors, three hull dam relocation cases, all3 difficulty south returns, actual bossDie/complete raid/native exit and1920/1366 story framing. Screenshots inspected; zero page/console/draw/asset errors. Required syntax and full suite8943/0errors/exit0. Evidence: _shots/stage1_repair_1021/native-report.json and core-suite.log. Older probe_overlord_patterns_0924 exits1: Furious zone rush expects12 legs but observes6 (Normal4/Hard4); legacy missile/lock alert expectations also differ. Disabling only the new Overlord wrapper reproduces identical4/4/6 counts and warningRoutes, with no browser errors. Both current and unchanged-wrapper reports/logs retained under _shots/stage1_repair_1021 and _shots/overlord_patterns_0924. Legacy discrepancy remains unresolved; do not report all probes green. Core game.js/test_fl.js untouched. Prior local work preserved; no commit or push requested.

## October21 — tutorial combat timing and Cole avatar correction

Restored the actual green-uniform comm_cole_* bank for the tutorial invitation, talking instructor, completion and B.O.B. dossier. The existing red/black formal portrait is now used on credits, with the original ColeForge panel and complete authorship/art/engine credits. Native B Back retained. No new art generation or credit spend.

The tutorial's native jet AI was still producing attack feedback independently of the director; its untagged rounds were purged. Tutorial jets now bypass that competing AI. Graduation escorts have independent, staggered FOV/aim/burst/recovery controllers, actual twin-barrel bullets and owner-anchored muzzle flashes released on the same simulation frame. Passive lesson jets stay passive. Air refit ignores tutorial fireCd inference and explicitly excludes B.O.B.'s authored modular plates. Ordinary campaign enemies retain their existing AI and refit paths.

B.O.B. cannon and ground-missile pod work concurrently, with horizontal movement and a faster exposed-core defense. Easy/Normal/Hard/Furious module HP is 90/110/240, 120/145/300, 165/195/410, 210/250/540; dossier reports the selected values. Normal/Hard/Furious cannon tell is 1.20/0.95/0.70s and strike warning 2.0/1.7/1.4s. All basic teaching drills remain controlled and lives remain protected. Native shield gate, element multipliers, core missile bonus, damage flashes/expiry and launcher cancellation retained.

Verification: 27/27 complete-course native checks plus 25/25 timing/mode/portrait/credits checks. Actual 20s B.O.B. census: Normal 120 cannon rounds, first release1.60s,5 strike cues; Hard189/1.35s/6; Furious255/1.10s/8. Every escort flash matched an actual tagged bullet at the same time/origin. Actual starter-gun/input bot cleared both escort waves and B.O.B. in69s Hard and90s Furious, with17/26 protected hits; these are completion checks, not human win-rate measurements. Native art/green Cole and red credits inspected at desktop/narrow sizes; credits text fits all apertures. No page/console/draw/asset errors. Required core syntax and full suite8943/0/exit0. game.js and test_fl.js untouched. Evidence: _shots/tutorial_combat_1021/{native-report.json,native.log,course.log,core-suite.log}; full-course screenshots in _shots/instructor_bob_1020. Previous intro and tutorial-copy edits preserved. Local only; no commit/push requested.

## October21 — campaign opening repair

Mike's clipped portrait-free dialogue frame now retains the authored left bezel/nameplate cap; portrait panels keep their existing geometry. PixelLab supplied the improved Fury satellite and33-frame alien-machine takeover, actual Lizzie/Decker dispatch17/turn25/run33 banks and33-frame effect-only logo flyby. Six fixed even-cell lossless sheets,142frames,831212bytes; shared pivots and uniform source scale. Original BOF logo and actual selected aircraft remain native. All-frame contacts/onions inspected; a guarded PixelLab edit removed invented subtitles only from three reserved lower letterbox bands without touching character pixels. Owning build: _BUILD_SOURCE/build_intro_repair_1021.py; provenance/audits: _ART_SOURCES/intro_repair_1021.

New late intro_repair_1021.js owner: full-screen black-backed cockpit shots for all9 pilots, fast jungle scroll, concerned dispatch/turn/escape, unchanged logo flash/flyby/rumble, growing native thrusters and northbound acceleration without bullets/gunfire, selected-pilot mission text and good-luck line, fade into the native map. Opening-only viewport correction preserves portrait proportions; dispatch scenes fit both characters on narrow screens. Native A reveal/advance and Start skip retain the original completion owner.

Verification:52/52 native Chromium checks, all-bank source-cell draws, actual audio decoding/advance, all9 pilot identities,1920/1366/390 widths, full naturally advanced opening and every takeover/character frame, completion once to actual map, replay controls, no page/console/draw/asset errors. Required game syntax and full regression8943/0/exit0. Core game.js and test_fl.js untouched; original LF/CRLF retained. Final PixelLab balance$1.71 from$2.59, existing credits only; all jobs complete. Review: docs/previews/intro_repair_1021/index.html. Evidence: _shots/intro_repair_1021/native-report.json and core-suite.log. Previous tutorial-notification copy edit preserved. Local work only; no commit or push requested.

## October21 — final art, dogfight and coastal city

New256-square corrupted Hammer acting banks with muzzle/head alignment; Stage5 bomber requires full displayed module health; Forge isolates Lizzie mount/space/death/special state and persists alternating chaingun barrels. PixelLab portal-only violet/blue loops, seven animated bubble/code shield variants, new wall/carrier shield, Nyx orbs, stage4 drift and supplementary NeoGeo final-destruction effects from actual BOF/user pack references. Native death and opaque modular wreck rules retained.

40 aircraft designs ×4 motion banks plus idle;13 palette/family reuses cover53 source design IDs. Fixed128 cells, common64,64 pivot; three source sections reconstruct every pixel without duplicate textures. Five individual Rebel books, all-lane FOVs, real Retina reveals, shootable homing volleys, star/bowling/H/X formation/scatter/depth-return,8% further HP reduction, Rook/Juggernaut ram feedback. StageX gets a proper Seabreak City entrance, seamless coast-to-city travel and independent animated water. Six cinematic concept proposals generated with actual identity references.

Full required regression8943/0/exit0; updated obsolete bomber core-only defeat expectations while preserving cookoff/hazard/reward/progression checks. Native Edge/Firefox/Chrome contract checks, decoded audio/contact checks and environment/seam checks. Details/audits/builders: docs/FINAL_VERSION_1021.md; _ART_SOURCES/final_version_1021; review _shots/final_version_1021/review.html. Existing unrelated work preserved. Local build only.

# 2026-10-19 - Completed overnight combat pass, final verified checkpoint

Mike asked for continuous overnight analysis/fixes until he returns. Read
docs/OVERNIGHT_COMBAT_1019.md and docs/OVERNIGHT_COMBAT_FINDINGS_1019.md.
Final verified checkpoint — Mike returned on October 19 and authorized finishing
this pass and uploading the game. The overnight heartbeat is now PAUSED.
GitHub destination: https://github.com/NexusWebOS/BulletsOfFury, main. Preserve
unrelated local projects and the independent Claude helper.

Current verified runtime: core-stealth-mount-final.log8785 printed checks, BUILD OK,
0errors, exit0; game.js LF/test_fl.js CRLF. Focused native1007/0, current review
native UI25/0. Thirty campaign cases all complete0errors (9 stages + both6
paths xN/H/F), default gear/finite missiles/native damage/protected visible bot.
Whole shipping-final30 includes side cull/late pools/rocket commitment; later
drone-final3 covers Stage3; stealth-mount-final3 covers the last Stage6
paint repair. These are not human win-rate measurements.
Equal60s boss/mini census57/57 complete0errors; password15/15 clean.

Current matrix is VERSION7: enemy_matrix/shipping-final-factory/report.json,
497/497 cases,27 rosters,complete true,0errors. It retains399 verified unaffected
rows from shipping-final-ai(v6) and replaces Stage6 with98 clean factory cases.
Owning merge_enemy_matrix_1019.py; per-row sourceFolder keeps capture provenance.
Stage6 now includes30 actual stealth passes (10 authored role/direction variants
xN/H/F), all active, all with first-release full-field captures. Red2missiles;
green fixed bomb marks warn1.75/1.60/1.45s and1/1/2marks; orange3-6/6-9/3-9 rounds
depending on direction/window. All use their real fb2FlightSpawn factory.
Pre-flight plan warnings precede this actor clock. Ground mark timing is cue
creation, not impact; warning duration is shown in Details.

Fixture correction: collect had left15 fb2Flights queued; they spawned into the
first isolated dart case. Collection now materializes/dedups flight roles and
clears pending plans per wave/case. No production director changed. Guarded
pre-spawn draw/warning observers no longer reference undefined E. Earlier
scope/wave-error reports/nonzero merge exits remain retained. Current98 cases
have no collector, page, console, draw or asset errors and no unrelated actors.
Do not use old467/v6 Stage6 totals for balance. Review/data/QA regenerated and
native UI25/0 includes role/capture/warning checks. Browser review queued at
http://127.0.0.1:8794/docs/previews/overnight_1019/index.html.

Latest runtime addition assets/drone_commit_1019.js: only diagonal Sharddart
holds its lateral line/slow descent through its first native tell, then resumes;
3s bound, tells .55/.467/.40. Native15/0 plus all3 Stage3 campaigns pass.
Restored Stage5/7/8/9 pools apply native party factor1.25 once. Native co-op226/0
across75 cases verifies real Player2 damage/white pixels/expiry. Integer EHP
normalization makes higher-difficulty party/solo ratios vary; corrected party
pool is within1HP of disabled-repair pool*1.25. Solo/Claude helper unchanged.

ART: eight accepted banks remain shipping (31 Hammer ball,8 whirl, stealth
32+29+29,16 Harrier rotors,32 volcano turns+16 charge). Optional new overhead
wind-up attempts were REJECTED after all-frame/onion inspection: MiniMax
ef9017f2 and pinned057c7ac6, then v3a13ea444. Uneven/left-crossing/near-static
middle poses and terminal snaps are unsuitable. No overhead bank installed.
All sources and rejection notes preserved. A correct static endpoint787eefbd
is retained as REFERENCE ONLY, losslessly translated y-46 in PixelLab workbench
3e3e56ff-4c61-455c-a341-f054692049cb before interpolation; local
_ART_SOURCES/hammer_motion_1019/overhead-end-registered.png. No per-frame fitting.
No PixelLab jobs pending; latest confirmed balance$8.47. New experiments billed
$.0434 + $.0800 + $.0364 + $.0366. Existing credits only. Extended Hammer books
end at natural morph43.48/43.48/47.48s (120s ceiling),0errors; warn/nova1 body
pose, roll31, whirl8. Current review includes this measured animation gap.

The final native audit covers all nine selectable friendly hulls and a naturally
docked Lizzie mount: 23/23 checks, zero browser errors. It found a real 50.04px
mount drift during rescue formation movement while the attachment clock paused.
stealth_1019.js now translates only its drawing to the actual pilot and applies
the hull's cloak opacity; no loan timer, cadence or gameplay position changes.
Actual before/after images are in stealth-pilots/. All three final Stage6 Rebel
route campaigns (stealth-mount-final) complete with zero errors; the original
14-check cloak/reveal probe also passes again. Review native UI25/25 passes.
No further overnight batches are scheduled; follow Mike's next human steering.

# Earlier overnight checkpoints (superseded)

Current native evidence:30/30 campaign cases,all final Stage9 and final Rebel/
Stage8 difficulty reruns,440 live enemy specifications,57 equal-window boss/mini
cases. Focused Rime64,stealth14,Herald escape29,Hammer25,ally pixels12,Lizzie
Spread13,Stage5hulls101,Stage9hulls74,Harrierfans19,Volcano head28,Warden31
all pass:410 checks. Latest core8785/0 reaches final BUILD OK,exit0.

Codex layers follow the independent Claude helper. game.js changes are limited
to the friendly projectile drawing scope; keep one writer and LF. Real pixel
tests found elemental/Wind painters bypassed the original dimmer; their actual
owners now share the bounded scope. Never suppress owner/part flash timers.

Stage5 helper fixes are retained. Codex fixed the same authored-HP cap in
Stage9, added the requested Lizzie Spread travel tuning,PixelLab stealth,Rime
inside-aperture glow,Herald attacks,and31 real rolling+8 directional Hammer poses.
Review docs/previews/overnight_1019/index.html uses native full-field captures.
No commit/push. Preserve all existing dirty work and Claude's layer.

Harrier fan gap fixed with16 exact authored rotor positions from PixelLab's
workbench; native housing/hub preserved. AI rotor candidate was rejected for
flames/pod drift.19 native checks pass. Final six Stage7/8 campaign cases include
this rotor,volcano head and Warden timing,all complete/error-free. Complete
Colossus book confirms arm lasers about44-49s.
Volcano head now has32 genuine quarter-turn drawings and16 lamp-only charges;
native28/0 verifies actual eyes/laser roots/alpha masks and damage feedback.
Warden timing31/0 restores later-code-overwritten difficulty tells and Furious
.46s stomp claw. Final production Rebel major-special gun slots1 on N/H/F;
ordinary gun slots2/3/3. Three-seed mean contacts before/current29/16.5,
30/20.5,32.33/24.17; maximum Furious nearby peak5 vs prior candidate8.
Final production-default repeat and full6R Furious route complete/error-free.
All4 allies stay;27 signature/locked-missile controls error-free. Not human wins.
Password startup resolved as harness cleanup: final-shipping15 cases0 active/
teardown errors,max music drift.030s. Diagnostic recovery guard EXCLUDED from
index; preserve historical failed reports. Review native UI passes after table
overflow repair. Current work ordinary-fire audit of other late heavy hulls.
No global HP change. Read checkpoint. Heartbeat active until actual Mike returns.

# 2026-10-19 - Claude Code assist beside Codex's overnight pass (items 7, 8, 6, 4)

Late layer assets/claude_assist_1019.js (after rime_defense_1019.js; window.CA19_OFF=1 disables). No game.js/test_fl.js
edits. Lizzie's docked heavy MG ran 9 rounds/s in space (space cadence returned before the mount check) -> 24/s.
Spread/nose muzzle was 2 px right on all nine ships (wm26PlayerNose's flat +2) -> <=0.4 px. Stage 5 "doesn't shoot":
space rounds killed units above the screen (no visibility gate) and every S5SPACE hull was EHP-capped to 12 hp ->
centre-on-screen hit gate for ordinary enemies, authored hp restored with EHP's difficulty ratio. Stage-8 Hammer
whirl poses now ride the real whirl.reel clock (wind-up/acceleration). Lizzie "Spread too fast" not reproduced.
Probes *_1019.py (lizzie_space_mg, spread_muzzle, stage5_fire, hammer_whirl, hammer_ball, hammer_compare), each with
a busted arm. Read docs/CLAUDE_ASSIST_1019.md. Trap: a probe that switches pilot mid-run keeps the first pilot's
PILOTMOD (set once in startRun). No commit/push.

# 2026-10-19 - Rime Wall icy final defense (corrected native rerun pending)

Mike requested Stage3 ice bullets/lasers, permanent shoulder laser mortars,
icy core charge, ordinary-primary access to the disarmed core and a desperate
final pattern. Added rime_defense_1019.js after existing owners. Four native
weapon modules and the whole authored hull remain. Fixed cold-bullet rendering
to explicitly register the existing authored ice projectile. Normal/Hard/Furious
reaction windows shorten; shoulder landing points commit and cancel on owner
death. All-weapons-down changes to warned rams and strafing mortar salvos.
Measured seated-core occupancy and an open projectile conduit allow primary
hits; physical ramming hull stays solid. Core3x, other exposed hull1.5x, native
HP/markHit/death and elemental resistance preserved. Core Retina, beam and orb
routes work. Frost Cruiser retains its encounter and shares cold charge art.

PixelLab generated32 poses each for frost swirl, reactor charge and laser
mortar (96 poses, about1MiB). Fixed192x192/pivot96,96 frost and96x288/pivot48,232
mortar banks; common scale1 and16px padding. The mortar pivot measures the real
lower impact flare, not the tail. All poses/contact sheets/onions inspected.
About$0.46 used from9.98 to9.52; no top-up. Wrong gear/icon/asteroid seeds excluded.
Owning build:build_rime_effects_1019.py; sources:_ART_SOURCES/rime_effects_1019.

Syntax passes. Core suite exits0 at final BUILD OK:8,785 printed ok lines/0
errors, matching baseline.51 focused mocked-renderer state/routing checks pass.
Initial Chromium run:38 passed,6 failed, zero page/console/draw/asset errors.
All96 PNGs actually blit; native primary hits core on N/H/F. Six failures were
verification fixtures: three expected the old beam art key despite active
av3_laser_beams; three compared only part flash while native owner also flashed.
Fixtures corrected; do NOT report a final native pass yet. Subsequent launches
were rejected by automatic approval review capacity/deadline failures. Mike
said Continue code; test afterward. Final corrected native + delivered-UI run
is pending approval availability. Run probe_rime_defense_1019.py to resume.

Review:docs/previews/rime_defense_1019 (six full-FOV scenes, isolated saves,
frame/onion page). Details:docs/RIME_DEFENSE_1019.md; honest QA status:
docs/qa/rime_defense_1019.json; evidence:_shots/rime_defense_1019.
Game.js/test_fl.js and earlier encounter owners byte-identical to task start.
Index task delta is two new script registrations. No commit/push.

# 2026-10-18 - Warden center gun, shared tank clearance and more nuclear pads

Mike requested unshootable Stage4 miniboss bullets, tanks that never stack,
more standing shoulder missiles and an actual modular center gun. Implemented
warden_center_1018.js and ground_traffic_1018.js, loaded after existing owners.
Current and legacy Warden bullets resist player shots; actual missiles remain
counterable. Generated16 gun poses256x256/pivot128,104 from actual Warden armor,
common0.70 scale. Fifth gunC uses native independent damage, markHit, Retina,
rupture and real barrel sockets; all-five-part core-fan/ram last stand survives.
Native gunfire caught the original placement behind the nose; the final mount
is forward at40% hull height and is reachable by ordinary primary fire.

Shared tank footprints reserve spawn and movement space across stages, including
_noSep highway armor. Crowding queues upstream; terrain/lane anchors follow and
native weapons continue. Reinforcements prefer free highway lanes. Engine rule
persisted in AGENTS.md. More alternating roadside pads: gaps300/230/180px and
caps3/4/4 on N/H/F, first eligibility100px. Native warnings, interception and
atomic returns stay intact;45s sample counts5/7/8 pads.

150 Chromium checks pass:46 focused,61 roadside regression,33 last stand and
10 delivered UI/art checks. Zero game page/console/draw/asset errors. Core suite
exits0 at final BUILD OK,8,785 printed ok checks/0 errors, matching baseline.
Actual screenshots and all16 poses inspected, including native XART/ctx draws,
onions, gun and tank part flashes and expiry. Controlled fixtures, not a full
campaign. Game.js task delta is only the shared tank-pair dispatch (LF retained);
test_fl.js byte-identical, CRLF retained. Existing Storm, Stage6 and Warden AI
owner files are unchanged. No commit/push. PixelLab had no credits; built-in
generation used for the new turret, no top-up or atlas edit.

Details:docs/STAGE4_ENGINE_1018.md; QA:docs/qa/stage4_engine_1018.json. Full-FOV
review:docs/previews/stage4_engine_1018/?scene=warden&revision=stage4-engine-1018;
scene=highway and scene=return also available, frames.html supports onions.
Evidence and initial file hashes:_shots/stage4_engine_1018/.

# 2026-10-18 - Main Harrier has no core; larger carrier and live allied wing

Mike corrected the main Stage6 Harrier: remove its energy core; enlarge it for
its blue-jet launch; retain allies during encounters. Fortress miniboss alone
keeps its six-battery reactor. This supersedes the earlier main-core/solo notes.

Carrier art, eight modules, hitboxes, Retina, weapons, bay and attached fan FX
share a1.45 uniform hull scale (668.16x375.84), regular480x512 FOV. Last module
starts native breakup; Nightwing emerges at2.4s and its defeat alone clears the
stage. Actual bay-local emergence starts at48% combat size, then approaches.
Part hit-flash clocks age through departures and breakup, with native markHit.

Removed two explicit allied-wing suppressors: Stage6 sequence's miniboss park,
shot clear and AI/draw skips; Part2's per-Harrier-frame/quick-launch wing clear.
Scheduled25s withdrawals wait through combat/warnings; genuine retreats remain.
Reinforcement selection now excludes ineligible pilots before native launch,
avoiding empty approach reinforcements. Existing team/support-pressure rules
remain. Actual allies visibly fire and damage modules through both encounters,
and persist through carrier breakup into the blue-ace fight.

225 native checks pass (106 encounters,N/H/F;15 delivered UI/co-op/compact;
56 route/Rebel intro;42 previous Levels4-6 regressions;6 gun/lock/beam routing).
Zero game page/console/draw/asset errors. Full core suite exits0, final BUILD OK,
8,785 printed ok lines/0 errors, matching the current baseline. An initial gun
fixture miss retained Sonic Boom10.15s; explicitly choose MG through the native
loadout and isolate temporary primary replacements. Restored allied impacts
must be isolated for a quiet flash-expiry window. No runtime flash suppression.

Game.js task delta is only the timed-departure guard; LF preserved. test_fl.js
is byte-identical with CRLF. Stage4/Stage8/Hammer work preserved. No commit/push
or new art. Review:docs/previews/stage6_repair_1018/?scene=harrier, revision
harrier-wing-1018. Old scene=reactor redirects to Harrier. Current specification:
docs/STAGE6_HARRIER_WING_1018.md; QA:docs/qa/stage6_harrier_wing_1018.json.
Evidence/logs:_shots/harrier_wing_1018/. Controlled fixtures, not a full campaign.

# 2026-10-18 - Mike's recorded Levels4-6 bug review

Reviewed the17:48 recording 2026-10-18 19-34-17.mp4. Actual footage covers
Storm Sovereign, Stage5 and Stage6's Harrier route. No reliable spoken transcript;
no guessed commentary was treated as a request. Timestamped findings and scope:
docs/PLAYTHROUGH_REVIEW_1018.md; evidence:_shots/review_levels456_1018/.

Fixed Fortress/Harrier exposed-core white rectangles (12:31,15:20): their old
closed-hull hit flash still painted behind the new sliding aperture. That owner
now flashes the actual core silhouette, capped to keep blue energy readable.
markHit, owner/part timers, damage and expiry remain native. Stage4's embedded
helper jets now get separate radar contacts once on the combat plane, with
identity deduplication and death/entry exclusions. Visible hull bounds keep an
edge-clipped Nightwing on radar until the whole plate leaves the field.

Live Stage6 dialogue already retains movement, shooting and scroll while
parking new waves; native reproduction confirms this. Hammer healing requires
3/4/5 distinct manual missile hits on N/H/F; normal/automatic fire does not
interrupt it and duplicate impact routing counts once. These controllers and
balance values were retained. The recording's older lightning art was already
superseded by the preceding PixelLab lightning/depth pass.

147 native Chromium checks pass:51 focused,82 Stage6 encounter,14 delivered
review/co-op/compact HUD; zero game page/console/draw/asset errors. Core suite
exits0, final BUILD OK,8,785 printed ok lines/0 errors, matching the baseline.
Native pictures inspected. A first focused test's trapped-RAF lazy-load wait
was corrected with explicit polling; complete final run passes.

game.js,test_fl.js,Hammer counter/ending and lightning renderer starting hashes
hold; LF/CRLF preserved. Runtime owners:Siege Console,stage6_carrier,stage6_roster,
stage6_reactor. Loader revision:playthrough-fixes-1018. QA:
docs/qa/playthrough_review_1018.json. No new art, commit or push.

# 2026-10-18 - PixelLab branching lightning and rear/front boss depth

Mike rejected the repeated crescent spiral. New PixelLab art supplies actual
branching wrap, bolts, orbs and generator tethers for Dracodia and Storm Sovereign.
Five uniform banks register152 PNGs:32 bolts,24 selected crackling orbs,32 tethers,
and32 matched rear/front wraps each. Eight flat-circle orb returns and a clipped
tether seed are excluded and preserved. Text-only seeds; no local uploads or top-up.
The account was checked at $1.06 remaining (shared account observation).

assets/lightning_depth_1018.js renders the same wrap pose/pivot behind the actual
boss body and over it. Dracodia's outgoing actors now draw real animated forks;
core/arm charging uses crackling orbs. Stage4 charging, panic/ram/rear effects,
four generator links and live unshootable balls use the new banks. The native
early tb28BallDraw route needed its own scoped hook; a generic projectile hook
alone never reached the real volleys. Warnings, sounds, combat clocks, damage,
owner/part hit flashes, existing phases, four copies and ending remain native.

219 Chromium checks pass (48 focused,71 archive,50 Storm,50 delivered UI),
zero page/console/draw/asset errors. Full suite exits0, final BUILD OK,
8,785 printed ok lines/0 errors, matching the latest measured baseline.
game.js,test_fl.js,stage8_identity_1018.js,storm_assault_1018.js starting hashes
are unchanged; game.js LF and test_fl.js CRLF hold. No commit/push.

Source and QA:docs/LIGHTNING_DEPTH_1018.md and docs/qa/lightning_depth_1018.json.
Reviews:dracodia_archive_1018 scene=spiralLightning;storm_assault_1018 scene=charge;
revision=lightning-depth-1018. Both repeat the real attack with full FOV and
isolated saves. frames.html?bank=wrap provides32-pose scrubbing/onions; all five
new banks are listed. Actual gameplay GIFs and native evidence are under
_shots/lightning_depth_1018/. Native checks, not a new campaign balance claim.

# 2026-10-18 - Dracodia moving hover, core missiles and charged arms

Mike now approves main-form arm lasers. D20 moves the main form laterally
through standard combat and the existing background bomb volley, retaining
planted physical swipes. Actual transformed core/palm sockets own emission:
shootable straight core-missile fans, core bomb throws and independently
charged shoulder-mounted arm beams with committed aim/FOV and native sounds.
Broken arms stop their beams/locks; both broken substitutes a core turn.
The shared ordnance classifier must see missile kind emissile, even though
its authored picture is the code warhead, or it silently removes shootability.
Native clocks, flashes, four copies, fades/deaths and one portal clear remain.

284 native Chromium checks pass (52 focused,71 archive,89 swipes,32 endings,
40 delivered controls), zero page/console/draw/asset errors. Full suite exits0,
final BUILD OK,8,785 printed ok lines/0 errors; incoming note was8,784.
game.js,stage8_identity_1018.js,test_fl.js starting hashes preserved; LF/CRLF
hold. Source/evidence:docs/DRACODIA_HOVER_1018.md and docs/qa/dracodia_hover_1018.json.
Review has hover,armLasers,coreMissiles and repeating earlier scenes. Actual
arm-break button works. Entry script cache revision refreshed. Existing local
work retained; no commit/push.

# 2026-10-18 - Dracodia code storms and half-health archive downloads

assets/dracodia_archive_1018.js now extends only final main Colossus combat:
spiraling lightning, uniform background retreat/code-bomb volleys, and finite
one/two/three-actor download formations across Normal/Hard/Furious. Regenerated
BZ0 Bastion, BZ4 Camo and the blue gunship use independent core/battery pools,
actual muzzle pixels and Retina targets, at half the source max after scaling.
Cryo Spear/Brood escort sprites remain authored XART. The existing native boss
clock, physical swipes, exactly four copies, fades, avatar and single red-portal
ending remain authoritative. One generic game.js collision flag stops shootable
code bombs from body-killing before their marked blast; all other game.js bytes
match this turn's starting hash. Hit flashes and expiry are preserved.

PixelLab approval covered exactly three supplied references and existing
credits only: $2.65 used, $5.03 remain, no top-up. Owner builder registers190
PNGs/2.94MiB:18/18/22 download poses,16 charge,22 burst,18 lightning,32 storm
and32 transfer, all even uniform canvases/fixed pivots. Blank/broken/flat-star
returns are excluded; grey transfer matte removed. No shared atlas edit.
Main index core-script cache revision refreshed after IAB reused older code.

Verification:248 native Chromium checks passed (71 combat,22 art,32 phase/
ending,89 physical swipes,34 delivered controls/loops/onions), no errors. Core
8784/0, exit0, final BUILD OK, matching the measured baseline. game.js LF and
unchanged test_fl.js CRLF preserved. Docs/QA:docs/DRACODIA_ARCHIVE_1018.md and
docs/qa/dracodia_archive_1018.json. Review:docs/previews/dracodia_archive_1018/
index.html and frames.html. Review attacks repeat, natural book remains a
separate choice, saves are isolated. Existing work retained; no commit/push.

# 2026-10-18 - Stage8 physical arm swipes

The Infused host, Ghost and Colossus now swipe both physical limbs through
133-degree shoulder arcs, with a committed curved FOV, harmless windup and
recovery, actual distal alpha swept contact and independent warnings for
each side. Normal/Hard use two alternating swings; Furious adds a third.
Volcano adds the same physical arm mechanic between its native Furnace
attacks. Hammer keeps its real Stage5 strike banks/controller. No new art
or atlas changes. Fixed320x320 cells, measured sockets and common scale.
Modules retain markHit/part flash paths; broken arms stop their attacks.
The native preview has four swipe selectors and actual shoulder-arc onions.

Verification:145 Chromium checks passed (89 swipe checks across N/H/F,32
phase/death/controller checks,24 delivered-preview checks), zero errors.
Core8784/0, exit0, final BUILD OK; matches this turn's measured baseline.
Native pictures caught a starburst warning and a Furnace return snap; both
fixed and rechecked. Details:docs/STAGE8_SWIPES_1018.md and
docs/qa/stage8_swipes_1018.json. Current game.js/test_fl.js hashes and line
endings preserved; existing uncommitted work retained. No commit or push.

# 2026-10-18 - LOCAL: player shield is the ship's own outline (supersedes both shell passes below)

Mike: "why are the shields so big. I mainly wanted just a specific outline of each pilot's ship that pixel glows and lets you know they are protected internally with a shield that glows over them too." `assets/player_shield_1018.js` no longer draws the crystal-shell reel. drawShield only flags the seat; pf27PlaneThrustDraw (called right before the hull blit with the exact key and rect) is recorded, and a drawPlayer wrapper draws, over the hull: a bright 1 px ring and a dimmer 1 px ring outside the silhouette plus a tinted sheen over it, in PILOTS[].tint, stepped ladder + a nose-to-tail light band on efxClock. Rolls/somersaults trace somerFrameKey/rollFrameKey at h=64; a blinked-off hull draws no shield. Masks are built per frame key by compositing (no getImageData). Space keeps its bubble. Shell reels stay on disk, unused. LEVELS (Mike: "indication that its become a level 2..5 shield"): one 1 px ring per level (lv5 = five, fading outward), brightness/sheen climb, lv5 adds a gold edge and a double-speed band; a level-up flashes white and snaps outward one ring per hard step (0.32 s), a level-down throws pixel shards (0.45 s). Level change is detected in the drawPlayer wrapper per seat (PS18.lastLv). Probe 74/0 incl. reach growing 1..5 on all nine and the flare/shards; levels sheet _shots/shield_1018/levels_sheet.png. Trap: `grep -c` with zero matches exits 1 and silently stops an `&&` chain - a stale suite log looked like a new failure. `probe_player_shield_checks_1018.py` 56/0 (reach past the hull <= 0 px on all nine; busted arm = old shell, 13 px); suite section 385; full suite 8,785 ok / 0 errors. No commit/push.

# 2026-10-18 - Stage8 native identities, Dracodia avatar and new defeats

Mike rejected the generic Stage8 attack books and the Hammer's extra arm.
The latest owner is assets/stage8_identity_1018.js, loaded after V18 and its
new art registry. Hammer uses native Stage5 combat and two-arm HK5 poses,
plus the real16-pose left/right swings and depth/plane rules. Volcano uses
the real Furnace arms/body/head pools, independent arm poses, continuous
flamethrower, magma/firewave cannon and full360-degree eye-laser head phase.
The explicitly approved old six-part Harrier uses its actual controller.
Dracodia/host/Ghost use organic limbs, core spores and purple-black wells;
no generic arm missiles or arm gun lasers. Main Colossus has24 real roar
and24 scythe poses, a new avatar plus16 speech poses. New host/Ghost deaths
precede full-black arena swaps; final death uses20 selected detailed poses,
opaque80x80 armor fragments, repeated explosions and a last-copy reform.
The established red portal/reunion still awards one campaign clear.

315 loose PNGs/8.94MiB; fixed320x320/pivot160,160, common proportional scale.
Owner build_stage8_identity_1018.py; exact refs/prompts/jobs and selections
under _ART_SOURCES/stage8_identity_1018. No shared atlas edit. Native full-
FOV review remains docs/previews/stage8_pixellab_1018/index.html; it now has
avatar, roar, final death, detached-head and correct native onion controls.

QA:121 native Chromium checks passed across Normal/Hard/Furious, sequences
and delivered preview; zero page/console/draw/asset errors. Core8791/0,
exit0 and final BUILD OK banner. The initial Harrier lookup and Furnace
rounding failures were fixed and retested. Detailed evidence:
docs/STAGE8_IDENTITIES_1018.md and docs/qa/stage8_identity_1018.json.
game.js and test_fl.js match their pre-correction hashes, preserving all
earlier local changes and their line endings. No commit or push in this pass.

# 2026-10-18 - Stage8 PixelLab takeover and five-form modular finale

Mike explicitly requested modular replacements for Stage8 phases1–3. This is
a named Stage8 exception to the whole-plate rule, recorded in AGENTS.md and
the standing creative rules below. Phase3 has exactly main Colossus + Hammer,
helicopter, Harrier and volcano. No knight, cryo, Storm or Warden transformation
can enter this encounter. Their old art stays on disk for other authored uses.

PixelLab uses inspected native identity exports. Seven16-pose model banks have
three disjoint anatomical layers each: core / left weapon / right weapon.
32 actual drone-takeover poses,24 Ghost emergence,24 Colossus emergence and
four16-pose morphs complete256 poses.481 shipping PNGs total8.70MiB;
boss/effect cells320x320/pivot160,160 and actual drone256x256. No per-pose fitting
or warped duplicate frames. The gray-blank volcano idle was rejected wholesale;
the clean176x176 standard-model replacement has one proportional normalization.
Own build_stage8_pixellab_1018.py; selection/prompts/source registrations in
_ART_SOURCES/stage8_pixellab_1018. No shared atlas repack.

stage8_pixellab_1018.js is loaded last after its generated manifest. Render,
alpha hit testing, Retina, gun ports, flashes and breakups share the same
animated module rig. Primary fire damages cores. Broken weapons lose pixels,
locks, shots and their own active beams. Five finite final pools and module
damage persist across visits; dead forms never heal or re-enter. Normal/Hard/
Furious tells1.10/.96/.82s, recovery1.15/.85/.60s and increasing gun/fan pressure.
The actual approved fire-column root/body/tip renders the volcano flamethrower.

The old arena fades fully to black before the next plate swaps, then the new
generated emergence plays into its proper biome. Full-height FOV and side HUD
remain consistent. Existing PixelLab arenas/code parallax and Stage8 red portals
remain; Dracodia's monologue, final death, portal, reunion and one clear reward
are preserved. Cinematic180-second protection is capped to.5s when combat resumes
and then expires normally. Review bot invulnerability is test/preview-only.

Verification: core8791/0, exit0 and final BUILD OK; native257/0
(232 combat/animation/five-pool checks,
13 focused transition/protection/ending checks,
12 delivered review checks). No page, console, draw or
asset errors. All PNG hashes and uniform canvases verified. game.js and test_fl.js
bytes and LF/CRLF remain unchanged from the start of this task. The broad combat
pass precedes the final protection-only fix; the focused transition pass tests
that fix. These invulnerable observations do not certify human balance.

Review: docs/previews/stage8_pixellab_1018/index.html (actual game iframe,
isolated saves, scene/difficulty selectors, onion overlay and native weapon/
form destruction). Report docs/STAGE8_PIXEL_LAB_1018.md; QA
docs/qa/stage8_pixellab_1018.json; captures/logs _shots/stage8_pixellab_1018.
No commit or push. Existing work preserved.

# 2026-10-18 - Stored boss veterans and Stage7/8 attack gates

Mike requested the retired-ice-carrier approach across Stage8 and stronger
Stage7 threats. legacy_legion_1018.js adds ordinary field actors from whole
stored Cryo Spear, Blacksteel Raptor, Herald and spawn-carrier plates. Their
field names are Cryo Spear Veteran / Blacksteel Hunter / Hellwing Executioner /
Brood Sentinel. Stage8 uses all four; Stage7 introduces Raptor/carrier plus actual
Crescent fighters. The existing Frost Siege Veteran stays at34.5s. Blue Hybrid,
Tentacle Cannon and Furnace Maw remain in Stage8; the last moves to the51s wave.
Heavy cap2, finite engagement/withdrawal, native primary/Retina damage, normal
score/death only: no boss gate, clear reward or continue drop. Normal/Hard/Furious
have3/5/7-round bursts,1.05/.88/.74s tells and1.70/1.22/.82s recovery. Stage8
director caps5/7/9 retain room for its complete late fleet. Stage7 tank floor
constraints and stage biomes/portals remain intact.

Root faults: the fixed-facing native Stage8 and mutator movers never consumed
_stagger, leaving delayed partners unable to enter shared attack gates; timers
now expire in their correct owner paths. Veterans bypass the old generic exit
push so hulls/muzzles stay on their committed FOV. EHP is fodder shot-count
scaling, so veteran pools scale absolute HP once. s8scout aliases to Hexpyre in
Stage8; carrier bay aircraft therefore use s8crescent. Reused aircraft ordnance
is explicitly preloaded for fresh Stage7 entry; toxic rounds use the existing
even256px atlas cells. No new raster/atlas/manifest edits or bulk art copies.

Verification:196 native checks(177 combat/roster +19 full-field review), all pass;
zero page/console/draw/asset errors. Core suite8791/0, BUILD OK, exit0, matching
baseline. All18 native Stage8 slots plus new hulls/escorts have measured damaged
pixels and normal flash expiry. Six wave observations are invulnerable with
minibosses skipped: this is not a new full campaign-clear or human-balance claim.
See docs/LEGACY_LEGION_1018.md and docs/qa/legacy_legion_1018.json. Full native
review: docs/previews/legacy_legion_1018/index.html. game.js/test_fl.js unchanged
for this request, LF/CRLF preserved; all existing work retained. No commit/push.

# 2026-10-18 - Stage6 live captions, reactors, bay launches and Nightwing

Fortress radio clock stayed0 while its wing was parked: talking portrait and
empty frame. Core exposure was only logical, with closed armour still drawn.
The modular Harrier bypassed bay launches and the carrier-to-ace lifecycle.
stage6_reactor_1018.js now owns live side/compact-HUD captions independently of
wing actors, including co-op, without pausing flight/attacks. Fortress's six
batteries trigger a0.85s protected opening at the actual vent(source512,251).
Original leaves slide over authored mr27_corefx energy frames; hit/beam/Retina
geometry is shared. Harrier retains all eight module objectives; its separate
0.65s bay doors launch original elite hivewings, then close. Existing Normal4,
Hard/Furious5 cap remains; replacements reuse vacant slots without healing.
Original departure/scaled return stays. Broken fans have local animated bursts
and smoke, bounded spring drift/tremor, and all art/hitboxes follow the hull.

All modules then open the Harrier reactor over0.85s. Core destruction enters
native carrier fall on the same boss, with no early clear/reward/unlock. Original
giant blue Nightwing emerges at2.4s and takes over at4.4s; only its defeat clears
Stage6. StageX and Rebel controllers remain separate. No new pixel/atlas assets.
Miniboss battery/core markHit paths and visible flash expiry are now explicit.

Core suite8791/0 BUILD OK exit0, matching baseline; syntax passed. Native repair
82/0(Normal/Hard/Furious), review14/0, existing modular MG/Retina/laser regression
6/0. Real J/core damage, protected opening, live escort fire, fan/core/battery/ace
hit pixels and expiry, anchored effects, replacement HP/cap, co-op/compact radio
and carrier->ace->clear checked. Zero game page/console/draw/asset errors. Local
server cancellations at browser close are logged. Older modular fixture pinned
b.x while the hull followed the camera: corrected actual-target tracking and
base-MG/pickup/gamepad isolation; misses/errors now return nonzero. Not a new
nine-stage campaign run. Before/after full views inspected.

Review docs/previews/stage6_repair_1018; details docs/STAGE6_REPAIR_1018.md;
QA docs/qa/stage6_repair_1018.json; scratch _shots/stage6_repair_1018. game.js and
test_fl.js unchanged by this repair, LF/CRLF intact. Prior work preserved.
No commit or push requested.

# 2026-10-18 - Storm Sovereign overload, lightning wing and comms

Mike's Stage4 boss now visibly overcharges with whole-hull lightning glow,
crackle/rev cues and rumble, commits to a0.82s south ram, returns overhead
scale2.45 to1 over1.85s harmlessly, then stays northbound. Road renderer now
reads the final controller's eased speed:480 base,710 windup,1180 ram,
1080 overhead,960 pursuit. This does not advance stage progression/spawns.
All existing quarter-HP damage, warning, immutable lightning and defeat paths
remain. Whole detached generator plates now spin while their station anchors
stay put. Cached Retina `dead` getters are filtered, never assigned.

New storm_assault_1018.js keeps the same two helper actors/HP. Warned safe
south entry scales2.25 to1, then orbit/scatter/crisscross bombing passes and
return to orbit. Their lightning gun/missile clocks also continue while the
hull is airborne/rearming. Bombs commit circular ground Retinas on release;
16-pose generated bomb loop128x192/pivot64,96 and16-pose impact256x256/pivot128,128.
Even fixed canvases, shared scales, stable registration, onion inspected.
Owner build_storm_assault_1018.py registers all32 frames + manifest together.
Live non-pausing comms use approved HUD wells: Decker, Cole if Decker plays,
Axel if both play co-op. Explain generators, multi-Retina salvo, weakspots,
incoming wing, overload and chase. Shield-break guidance interrupts old tips.

Required core suite8791/0 BUILD OK exit0, matching baseline; syntax passed.
Native Chromium177/0 checks: assault50, existing panic/spiral regression113,
review/art/co-op14. No page/console/draw/asset errors. Actual hit pixels and
expiry retained for generators/helpers/hull; real four-target missile launch,
two surviving generators keep shield up, all32 art poses rendered, MP3 decode
and owned positive-gain engine playback checked. Automation audio was muted;
not a human listening/mix assessment. Review docs/previews/storm_assault_1018;
details docs/STORM_ASSAULT_1018.md; QA docs/qa/storm_assault_1018.json.
Scratch _shots/storm_assault_1018. Existing work preserved, game.js LF and
test_fl.js CRLF intact. No commit or push requested.

# 2026-10-18 - Modular missile truck and Furnace hazard/speed revision

Mike's Level1 truck now uses generated chassis8 and launcher16 pose banks,
fixed192x256/pivot96,128,48 loose PNGs across olive/black variants. Actual types
s1truckmissile and s1truckmissile_b have two destructible/Retina-targetable racks,
warned committed three-missile bursts, reloads, primary/missile/laser/orb damage,
native ground motion and death/reward ownership. markHit owner/part flashes were
verified as actual changed pixels and normal expiry. Native J fire intercepts
its missiles. Owner missile_truck_1018.js; build_missile_truck_1018.py registers
pixels + manifest together; raw sources/audit in _ART_SOURCES/missile_truck_1018.

Stage2 boss red quarter-screen columns replaced by authored travelling fire
walls; alternating mountain-side geysers have1.25s tells, actual horizontal
arrows and impact asterisks inside the FOV. Their warnings queue between walls.
Final head owns its sweep lanes. Arms' flamethrower/magma/fire waves and native
pools/shield/hit paths remain. Full head turn Normal5.8s unchanged, Hard4.0s,
Furious3.0s; charge/recovery intact. Stage8 copied Furnace is separate.

Required suite8791/0, BUILD OK exit0, matching baseline; syntax passed. Native
Chromium91/0 checks (truck/hazards33, Furnace54, review4), zero browser errors.
Connected controller input is isolated only inside automated pages; a scroll
jump and immediate-death assumptions in the first fixture were corrected.
Onions, native hit pixels, full1600x900 views and review controls inspected.
Details docs/TRUCK_FURNACE_1018.md; QA docs/qa/truck_furnace_1018.json; live review
docs/previews/truck_furnace_1018. game.js remains LF, test_fl.js CRLF preserved.
Existing local work preserved. No commit or push.

# 2026-10-18 - Removed automatic opening special supply

Mike no longer wants the special box delivered at level start. Removed the
signature_specials_1011 queue, flying-box update, renderer and its hit wrapper;
fresh runs, transitions and campaign restores clear the old delivery fields.
Normal scheduled special crates, collected abilities, co-op ownership and earned
Stage X Mk II rewards remain. Loader tag: no-opening-supply-1018. Existing
signature tests/probe now expect no opening supply and grant normal pickups.
Native probe_no_opening_special_1018.py: 59/0, all nine stage starts, all nine
pilots and co-op; actual scheduled mid-level crate still appears, breaks under
J gunfire, and its dropped icon activates Axel's ability. Before/after screenshots
inspected at full1600x900; no page/console/draw/asset errors. Full suite 8791/0,
BUILD OK, exit0 (baseline8783/0); syntax passed. Logs and captures in
_shots/no_opening_special_1018/. game.js hash and test_fl.js CRLF unchanged.
Previous machine-gun/charge/shield work preserved. No art, commit or push.

# 2026-10-18 - Machine gun: centered nose fire and +1 projectile per level

Mike reported MG upgrades firing like the split chaingun. Native reproduction
confirmed L2-5 were truncated to the two outermost rounds by audio_feedback_1010's
pShoot wrapper. Removed that obsolete cap. The native gun now emits a tight,
symmetric row at wm26PlayerNose, with its muzzle following the same actual nose:
L0/1/2/3/4/5 = 1/2/3/4/5/6 projectiles. Chaingun wing pods retain their own count;
Cole's 6/7 laser rows and homing arches remain, as do elements and per-round stats.
Updated the three script cache tags. No generated art, commit or push.

_BUILD_SOURCE/probe_machinegun_1018.py: 233/0 native Chromium checks using real J
input across all nine pilots and levels, all nine elements, chaingun tiers and
Cole's 6/7 tiers. Zero page/console/draw errors. Before/after full-view captures:
_shots/machinegun_1018/review.html (35 images verified at1600x900, no errors).
Full suite baseline8763/0; final8783/0, BUILD OK, exit0. Syntax passed. Intermediate
exit1 runs caught obsolete wide-spacing assertions, a mistaken Forge bonus test,
and an early test calling the not-yet-loaded muzzle helper; test expectations and
initialization corrected. Full details/logs: _shots/machinegun_1018/verification.json.
New regression section387; prior charge/shield and other local work preserved.
game.js LF and test_fl.js CRLF retained.

# 2026-10-18 - LOCAL: Falva / Maverick / Jace charge and release animations

Mike: "fix the animations when falva or maverick or jace charge and release their attacks". Filmed first (`_BUILD_SOURCE/probe_charge_film_1018.py`, `_shots/charge_1018/before_*` vs `after_*`). Faults: (1) releaseRoller/releaseHelix called explode() on the ship's OWN nose - the orange nx_small fireball units die in - which sat burning where the nose was for ~1 s; (2) Maverick's fchgc_ ring cells are byte-identical to Falva's pink fchg_, and drawMavCoilUnder drew a blurred pale sphere under his hull - together a white haze swallowing the ship; (3) Falva's ring was drawn UNDER her hull twice (drawFalvaAura + drawFalvaCharge) and sized off the 24x30 HITBOX, so pink-on-pink it vanished; (4) Jace drew two charge balls, the molten one grew round a point inside his hull, and on release rg4OrdnanceDraw swapped it for a green nhxsb sprite. `assets/charge_fx_1018.js` (last layer): ring in the pilot's colour (Maverick via xartPalette), traced round the hull's drawn ink box (ps18HullInk), stepped/flickering frames on efxClock, drawn once over the hull; release = that ring snapping out in four hard steps riding the ship, no fireball; Jace's single molten ball seated ahead of his nose and the same ball (and nova fragments) after release. Suite section 386; full suite 8,763 ok / 0 errors. No commit/push.

# 2026-10-18 — Levels 1-9 Normal/Hard/Furious invulnerable playtest

Mike requested every level on all three difficulties and both Stage 6 paths.
30/30 planned native Chromium runs completed; Stage 7 continues naturally into
Stage 8, so those runs also followed the connected final fight. Native starting
gear, finite missiles, no forced enemy HP/kills/phases/waves. Visible test-only
playerHit guard prevents bot deaths without pinning the damage-blink timer.
Found and fixed the unconfirmed Stage 6 pursuit prompt pausing movement/effects:
stage6_radio_1017 polls the existing route input once, masks the older pause
flag only during the live native update, then restores it. Enemy arrivals and
stage/wave clocks remain held. Native menu and pursuit cinematic retained.
All six complete Stage 6 route/difficulty rechecks passed after the fix;
14 focused native checks passed, including real A/fire -> pursuit cinematic ->
route commit. An early assertion expected immediate commit and was corrected
to wait for that authored cinematic. Full suite 8755/0, BUILD OK, exit0; syntax
passed. Zero page/console/draw/missing-asset errors across all37 full runs.
game.js/test_fl hashes and line endings preserved. Existing pixel-shield work
and unrelated changes retained. Only gameplay file change stage6_radio_1017.js
plus its live-choice-1018 loader cache tag. No art, commit or push.
Report docs/PLAYTEST_FULL_1018.md; QA docs/qa/playtest_full_1018.json;
full-FOV screenshot browser _shots/playtest_full_1018/review.html.

# 2026-10-18 — LOCAL: Stage4 wing bombing spiral and Sovereign final-quarter pursuit

The Warden's surviving jets now spiral out together, drop fixed native ground-reticle bombs and return as the same HP/actors through the harmless scaled entry, then orbit again. Easy1/Normal2/Hard4/Furious6/Insanity6; destroyed slots still replace after5s. His own guns and missiles continue. New late owner `stage4_panic_1017.js`; the small `game.js` movement guard retains native flash expiry and zero-HP death while bypassing a competing generic mover/pin/cull. Sovereign at25% commits to a warned panic ram, returns north-facing overhead harmless, then remains north-facing until death. Exposed damage2.0–2.3x; real HP loss queues bounded, fully warned rear lightning. Complete electric rows include the centre, no alternating gaps; all electric balls unshootable. Also fixed regular overflight warnings reaching `sa14Draw` in the actual hull renderer (SG17 preview fan alone was insufficient). Stage3 ice gap and earlier stationary-generator mechanics remain. Native113 + review11 + existing assault88 + targeting96 =308/0; core8754/0, BUILD OK/exit0; actual hit pixels, flash expiry and depth contact verified. Read `docs/STAGE4_PANIC_1017.md`; replay `docs/previews/stage4_panic_1017/`. No commit/push; prior local work and owner hashes preserved.

# 2026-10-18 - LOCAL: player shields are PIXEL-animated with pixel glow (supersedes the blurred halo below)

Mike: "the shields arent very pixel animated and I meant make it pixel glow. not a rotating glow around body." The blur halo, circling shimmer sector and breathing scale are gone. `_BUILD_SOURCE/shield_pixel_1018.py` bakes each pilot a 12-frame reel AT ITS EXACT DRAW SIZE (same fit as the runtime: hole encloses hull x1.16, uniform) - a palette cycle stepping each crystal tone, a two-band light wave flowing nose to tail, 1-px sparkles - plus a pixel-glow companion (emissive pixels + two hard Chebyshev rings on a six-step ladder, the PIXEL_GLOW_1015 method). `player_shield_1018.js` draws frame and glow 1:1 at whole pixels on efxClock; space keeps its authored bubble. `probe_player_shield_checks_1018.py` 57/0 (716-1,467 px change per frame vs 0 on the old shield). Probe traps: brightening a saturated colour toward white barely moves its MAX channel - measure change in any channel; sample times must not alias an 8-frame reel.

# 2026-10-18 - LOCAL: player shields glow, animate and sit centred on the hull

Mike: "all player shields need to be glowing an animated and properly centered with them." The live draw (part2_combat_1010's drawShield) blitted each pilot's crystal shell as one static plate scaled 1.85x1.65 about the PLATE centre; the shell's ship-shaped hole sits up to 22 plate px off that centre, and on six of nine pilots the hole came out SMALLER than the hull (Cole 35px around a 38px jet), so the rim sat on the ship. `_BUILD_SOURCE/shield_fit_1018.py` measures every hole offline (`assets/shield_fit_1018.js`); `assets/player_shield_1018.js` fits the hole uniformly around the hull's ink box from its BOFX.ships row (no getImageData - the old p2Hull pixel read throws on file://), adds the shell's own blurred halo (blur is in PLATE px: 44 there is ~8 on screen), a shimmer sector circling the rim and a breathe, all on efxClock; the space bubble gains the same breathing light. `probe_player_shield_checks_1018.py` 48/0 (centre error 0 px, glow on/off +2,950..4,970 lit px, busted arm 0 px of motion); suite section 385; full suite 8,754 ok / 0 errors. NOTE: Codex is committing in this tree too (HANDOFF_CODEX.md; 530bfb24 fixed my orbit-wing entry hitting the player) - check git log before editing shared files. No commit/push.

# 2026-10-17 - LOCAL: the Warden's orbit wing, his own sounds, no lightning, module-only flashes

Mike: module hits "just making his entire frame flash white"; Hard gets 4 jets (2 south, 2 north) that circle the Warden until destroyed and respawn ~5 s later, Insanity 6 (+east, +west); sounds for all his attacks; "no lightning. Hes a pure war machine of bullets and missiles and charging/ramming". Measured: bullets DID break modules (MG lv2 killed gunL in 6 s on Normal, 8 on Hard) but every module hit also flashed the whole hull - TWO writes in `hitSubBoss` (`markHit(b)` and a later literal `b.flash=0.18`), both now skipped when `mr27At` names a part; module flash cap 0.30 -> 0.65. The lightning was the borrowed Storm `A.glow` (sa14BlueArc + lightning ball) my last stand set; removed. `warden_last_stand_1017.js` now owns the ORBIT WING (WING17_LAYOUT/CFG; Mike corrected: Furious gets the 6 too, ring centred on his station so rams don't drag it), his own sounds (wardenGun/Rocket/RackCharge, bossWeaponCharge, razorbackCharge/Ram, tlvJetThrust/Brake). `PLAY_BULLETS_OF_FURY.bat` serves through `_BUILD_SOURCE/serve_nocache_1017.py` (no-store), since `http.server` let browsers keep stale scripts. Probes: `probe_warden_wing_1017.py` 29/0, `probe_warden_laststand_1017.py` 33/0; suite 8,742 ok / 0 errors. Traps: an inline `//` inside a one-line `if(){` swallowed the rest of the line (again); `sed -i` in Git Bash rewrote index.html's CRLF to LF - edit CRLF files with Python bytes only. No commit/push.

# 2026-10-17 - LOCAL: spread fire flies the gun's rounds and stops racing at higher levels

Mike: spread "should no longer be the large slugs ... our actual bullet graphics, but spread style. and the speed is too fast by level 2/3." `spreadDraw1001` (spread_1001.js) now draws the machine gun's own `mgcf_<level>_` plate turned along each pellet's line; infused pellets already wore the element round (element_arsenal_1011). Measured first: pellet TRAVEL is a flat 5.6 px/frame at every level - what grew was the stream (~10 volleys/s shared with the MG, 5% quicker per level, a pellet more per volley: 33 -> 50 -> 84 pellets/s). `SPREAD_LV_SLOW` (0.15) slows spread volleys per level, level 1 untouched: 29 / 34 / 38 / 41 / 43 pellets/s. That is a DPS cut at levels 3-5, one constant to tune. `probe_spread_rounds_1017.py` 16/0 with a busted arm; suite section 384; full suite 8,737 ok / 0 errors. No commit/push.

# 2026-10-17 - LOCAL: every weapon finds its modular piece; the Olive Warden fights on

Mike: bullets and missiles must target modular pieces individually, lasers pierce every piece in their column, orbs hit each piece (ice orbs through all of them), and the Stage 4 miniboss "does nothing when all his modular pieces are destroyed". Measured first: machine-gun rounds took 0 off the Warden's gun turret because `subBossSolidAt` had no `_mr27` branch (rounds stopped at the broad box under the turrets) and `mr27At`'s core box reached 40px below them. Now: an offline hull mask (`mr27_hull_mask_1017.js`, built by `_BUILD_SOURCE/mr27_hull_mask_1017.py`), an `_mr27` pellet box, unguided missiles and body contact on the silhouette, `beamPiercePieces` and `fb10StrikePieces` striking every live piece through `retinaMissileDamage`, and `warden_last_stand_1017.js` (warned core fan with a committed gap + a locked-lane hull ram, sooner escorts). `probe_modular_1017.py` hits the aimed piece on every modular encounter x six weapons; `probe_warden_laststand_1017.py` 33/0 with a busted arm; suite section 383; full suite 8,732 ok / 0 errors. Read [docs/MODULAR_HITS_1017.md](docs/MODULAR_HITS_1017.md). Probe traps: Stage 6's opening locks every weapon (null `s6Opening`); `retinaPiece` has no `_retinaId`; pin a moving encounter when measuring routing. No commit/push.

# 2026-10-16 — idle thrusters animate on all pilots

Mike: thrusters should animate when idle. The plume (`pf27PlaneThrustDraw`, pilot_feedback_0927.js) drew only above 2.5% throttle, and idle eased throttle to 0, so a still ship showed a static baked flame. `pf16IdleBurn` is now a breathing FLOOR under `pf27ThrustPower()` (0.14 +/- 0.06, game clock, none when dead/out); real throttle still eases above it, and the space plume idles too. Both plume pixel reads are guarded for file://. `window.PF16_IDLE=0` is the busted arm. Probe `probe_idle_thrust_1016.py` 46/0 (all nine: 48/48 frames drawn, 6 reel frames, length breathing; busted 0); suite section 382. Read [docs/IDLE_THRUST_1016.md](docs/IDLE_THRUST_1016.md). ⚠ The first push of the file:// guard ended in a `//` comment that swallowed `const frame=` on the same line, so every plume draw threw (swallowed per frame, 1,633 draw errors in the probe). Fixed in the merge with main; a probe's ERROR count, not its pass count, caught it.

# 2026-10-16 — pixel glow pass, part 1b: only units and frames actually drawn, levels 1-9

Mike: only the enemies and frames we actually use, all nine stages (the Hammer's chaingun-on-back, spell-raise and old leap reels are removed). `_BUILD_SOURCE/probe_glow_usage_1015.py` surveys each stage (waves, miniboss, boss; Normal and Furious, 18 runs) and records every image drawn inside drawEnemy/drawSubBoss/drawBoss by key and key-space rect. Effects are dropped by name; 368 of 623 unit images carry lights, and only on the frames that were drawn. The runtime tags XART images (a cell by its own key) and carries the tag through offscreen copies and tints (mr27Cell, xartPalette, hammerArchFrame) via a CanvasRenderingContext2D.prototype wrap. Companions are pre-reduced to their draw size (3.0 MB total; under 1 ms/frame overhead, measured). Probes: 23/23, and a live on/off A/B on 8 stages; suite 8,700/0. Read [docs/PIXEL_GLOW_1015.md](docs/PIXEL_GLOW_1015.md) part 1b before adding art: re-run the survey, then the export, then the baker.

# 2026-10-15 — pixel glow pass, part 1: the Stage 5 Chrome Hammer core

Mike: pixel glow instead of overlaid graphics, starting with the Stage 5 boss's middle core. The `core_orbit` phase pasted effect cell 6 over his chest; it is suppressed and the chest ring now lights from its own pixels. `_BUILD_SOURCE/pixel_glow_1015.py` bakes same-size `_glow`/`_core` companions (added light + hard 1-4 px rings, no blur); `assets/pixel_glow_1015.js` redraws them under 'lighter' with the SAME rects whenever a registered sheet is blitted inside a driver window (sheet by unique size, loose plate by XART.get key tag, tinted frame by hammerArchFrame tag). Six fixed brightness steps on the game clock. Probe 20/20, zero errors. Read [docs/PIXEL_GLOW_1015.md](docs/PIXEL_GLOW_1015.md) - it lists the next sites (230 shadowBlur halos, 23 radial discs). Never push the companion toward white: it flattens the core into a sticker.

# 2026-10-15 - LOCAL: the Training Flight (tutorial)

Mike asked for an in-game tutorial offered before the game starts, strongly recommended. A new game that
would open on Stage 1 off pilot select or the co-op roster now stops on GS.TUTASK (YES default, NO starts
as before, BACK returns). YES flies 13 lessons over the real Stage-1 field: move, fire, crates, roll,
somersault, missiles, Retina, the green/yellow/red lane warning, ground strikes, the pilot special, two
info cards (elements/Forge, shields/score), and a final drill. It hands back to the same startRun(1),
with mode and co-op restored. Pause shows SKIP TUTORIAL. Runtime assets/tutorial_1015.js (wraps, no
game.js edits); doc docs/TUTORIAL_1015.md; probe _BUILD_SOURCE/probe_tutorial_1015.py 42/0 for cole,
juggernaut, lizzie and decker. Full suite 8,700/0, exit 0. No commit/push.
Trap: dlgBox types on performance.now(); pass `shown` from a game-clock counter.

# 2026-10-15 — LOCAL: FOV-only boss warnings and missing combat audio

Removed anchored arrow boxes/legacy arrow fallback and duplicate boss/rebel
hazard signs; stage preload requires all three authored FOV colours. Unknown
laser families use regular FOV. Impact reticles, projectile alerts and SHOOT!
objectives retain their own paths. Added combat_audio_1015.js:17 missing cue
names resolved, semantic projectile reports, bounded targeted-ball release/
impact fallback. Five enemy/ally gun sites no longer depend on Cole's player
cue. No new media, projectile scan or gameplay balance/hit-routing changes.
Native Edge372/372,329 scene samples across185 current BOF actors and48
encounters on all4tiers;8 decoded-audio captures nonzero. Stage2 and Hammer
focused4tier fixtures pass;64voice budget retained, no browser/media errors.
Required fullsuite8700/0, finalBUILDOK/exit0;11syntax checks clean. Details:
docs/COMBAT_FOV_AUDIO_1015.md and docs/qa/combat_fov_audio_1015.json.
Local only; no commit/push. Preserve separate ongoing Overdrive changes.

# 2026-10-15 — RELEASE: Warden warnings, larger helpers and hit feedback

Mike requested publishing the completed Warden repair. Native hit flashes are
restored for hull, modules, helpers and formation aircraft, with the standing
rule recorded in AGENTS. Warden/helper turns have longer warnings, committed
aims, bounded bursts and recovery; helpers are50%larger, capped1Easy/2otherwise,
and use regular-familyHP. Enemy gun, missile, entry and warning audio is wired.
Native55/55 all4difficulties, existing Stage34 probes60+13, fullsuite8700/0 with
finalBUILDOK/exit0. Module hash still matches the passing evidence. Incoming
FURYBOT/trailer commits were reviewed and fast-forwarded before publication.
Separate local Overdrive work remains unpublished. Details:
docs/GITHUB_WARDEN_RELEASE_1015.md and docs/WARDEN_READABILITY_1014.md.

# 2026-10-14 - FURYBOT (Furious autopilot) and trailer v11

Mike asked for a strong Furious bot that wins without cheating, and a Steam trailer on the gasline track
ending on STOP! HAMMERTIME?!. Bot: _BUILD_SOURCE/bot/furybot.js + furybot.py, docs/FURYBOT_1014.md. It
only presses keys (Input.keys / injectTap) and never writes lives, i-frames, weapons or state. Results:
stages 1-7 cleared with 0 deaths on two full runs; the final boss beat it until its Warhive-copy rounds,
chromium rift (core, pull, forked lanes) and same-frame hull contact were added; then a full Stage-1
run reached VICTORY with 0 deaths (and one of two fresh Stage-8 runs did). Trailer: _BUILD_SOURCE/trailer_v11/README.md; takes are
flown by the bot with the real playerHit. Outputs in _shots/trailer_v11 (gitignored).
Traps: bossHitTest writes hit-routing notes (_s4CoreHit, _lastPart...) - save/restore around any probe of
it (FB.playSafe). Canvas2D cost lands on whichever call flushes; a hazard the game owns in its own list
(W.shots, hc7Rift) is invisible to a bot that only reads eBullets - read the stack of each fatal playerHit.

# 2026-10-14 — Stage 3/4 playthrough and Yuri Storm pass

Yuri retains his earned Stage-4 Storm through Stage 5 and subsequent entries,
with the correct reward/HUD name and icon. Stage 3 miniboss stays ice without
nuclear replacement; the boss uses rapid slugs, missiles, and right-stepping
charged ice volleys with blue/white hull glow, scenery dim, lightning and FOV.
Stage 4 Warden gets rapid guns, missiles, and south-origin depth/twisting MG
helpers. Sovereign gains rev/shake/supported haptics, moving registered cores,
upper-half Retina/beep/missile trap, protected lightning balls, charged storms,
and south exit -> safe enlarged overhead return -> northbound rear-orb pursuit.
Bowling, crisscross and bomb peel formations use existing authored aircraft;
primary/fallback hits retain palette. Modular HP/mounts and other-stage owners
are preserved. Runtime stage34_assault_1014.js; doc STAGE34_ASSAULT_1014.md.
Required base suite 8,700/0, final summary/exit0; native 60 + 13 checks pass,
no browser errors; actual captures inspected. Haptics simulated, not hardware
play; no full human campaign claim. Existing unrelated work and LF/CRLF retained.
Mike's standing request is to upload the completed game pass to GitHub.

# 2026-10-13 — RELEASE: main-game combat repairs and animated enemy atlas

Mike requested the GitHub update. This main-game snapshot includes the completed
performance/Field Manual, combat pressure, authored airborne motion, new enemy
patterns and carrier, formation balance, Stage 4/6 repairs and animated atlas.
Latest native checks332/0, palette sheets12; full test_fl8700/0, finalBUILDOK/exit0.
Required assets, probes and source provenance included. Separate ongoing
Overdrive work remains local; only its three atlas hooks are in this snapshot.
Details: docs/GITHUB_MAIN_RELEASE_1013.md. Older LOCAL notes document the work
before publication. Preserve remaining unrelated working changes.

# 2026-10-13 — RELEASE: Overdrive fortress, pursuit and Yuri motion

Mike requested publishing the completed Overdrive update to GitHub. Release
build: overdrive1013-yuri-motion-r1. Includes Dead Signal fortress / Gosfer,
Night Run's 150-second truck pursuit, four enemy tank families, and the latest
316-frame Yuri walk / run-and-fire / crawl revision. Art sources, owning build
scripts, animation viewer, probes and portable QA evidence are included.
Origin/main fetched and reviewed at 4c3f7b26; no incoming commits.
Latest native Chromium checks: 26 motion + 38 assault, all passing, zero
page/console/asset errors. Required base suite: 8,700 passes, zero errors,
final summary and exit 0. Earlier route/controller checks remain documented.
Details: docs/GITHUB_RELEASE_1013.md and docs/OVERDRIVE_ASSAULT_1013.md.
The LOCAL entries below record implementation and verification before release.

# 2026-10-13 — LOCAL: Yuri walk / crawl motion follow-up

Mike requested clearer walk/crawl frames and smoother animation after playing.
Build: overdrive1013-yuri-motion-r1. Added 316 authored frames in 24 directional
walk, run-and-fire and crawl banks (12–16 distinct drawings per bank). Common
320x320 transparent canvases / pivot160,256; fixed bank scale, source/crop audit.
Built-in imagegen sources and exact prompts: art/yuri_motion_1013/source under
expansion/topdown; owner _research/build_yuri_motion_1013.py.

Animation uses actual post-collision distance, a shorter crawl stride, shared
walk/fire phase, reverse backpedal and an 80ms planted-foot settle. Facing
boundary hysteresis removes small aim flicker without changing weapon aim.
Speeds remain 165px/s standing and 63px/s prone. Crawl measured 15 changes/s,
versus previous ~3.8fps. Boss-entry scripted walking advances the new cycle.
Review now supports all frame counts, old/new comparison and half speed.

Native Chromium: 26 motion/art/viewer + 38 existing assault checks = 64/64,
zero page/console/asset errors; all 316 new frames visually inspected in ART.
Required base suite: 8,700 passes / 0 errors, final summary and exit0. Syntax
and git diff --check pass. QA docs/qa/overdrive_yuri_motion_1013.json; details
in docs/OVERDRIVE_ASSAULT_1013.md. Local only; no commit or push.

# 2026-10-13 — LOCAL: Overdrive Yuri / fortress / night pursuit

Mike requested large Mercs / Demolition Man style infantry, starting with Yuri,
fortress cover combat, Gosfer, more tank enemies and a Silverado turret pursuit.
Current local build: overdrive1013-assault-r1. No commit or push this turn.

518 authored exports / 86 banks under expansion/topdown/art/assault_1013.
Yuri has 384 core frames in eight directions plus south-facing grenade/death
sequences. Other pilots retain their existing infantry art. All exported frames
are even, with bank scales/anchors and source crop audit; no atlas edits.
Owner: expansion/topdown/_research/build_assault_1013.py; raw art/prompts retained.

Level 3 restored as Fortress / Dead Signal: three destructible relays, real
cover and wall peeks, on-foot BOF Retina, unlimited rifle/finite upgrades,
Gosfer laser/reflex fight. Four authored tank families join Levels 2/4.
Level 6 Night Run: Hotwire drives green Silverado; 7.5s searchlight introduction,
150s turret pursuit, rockets/trucks/robots, late red elites, 100 HULL and full
restart on destruction, no boss. Campaign 2 -> 3 -> 4 -> 5 -> 6; existing title
and original Options retained. New passwords decode old four-slot saves too.

Chromium: 38 assault + 20 input-driven route + 40 original controller/Retina/
Warrior checks = 98/98, zero browser/asset errors. Normal-hull pursuit bot ends
with 23 HP, 63 kills, 28 intercepted rockets, zero restarts. Gosfer defeated by
actual rifle shots in a protected fixture. All 384 core frames inspected in
native ART rendering. Base suite 8,700/0, final summary/exit 0. 27 expansion
modules plus assets/game.js pass syntax. No physical-controller/human-balance
claim. See docs/OVERDRIVE_ASSAULT_1013.md and docs/qa/overdrive_assault_1013.json.
Yuri/Normal passwords: fortress OD-237B-5JXM; truck OD-237E-5JXQ.

## October12 filmed flight trial (local)
Stages1,4,6,8: orbit/corner/banking/south/spiral/kamikaze/mixed formations; stage-specific authored eight-direction/bank sprites. See docs/FLIGHT_VARIANTS_1012.md for source review, test scope and animation limits.28native fixtures and full base pass. No push.

## October 12 combat pressure (local)
Hammer absorbing Chromium, recharge SHOOT cue/captions, 2/3 nova rounds; ten normalized Spread banks; wave-owned modified flamethrower audio; bounded Stage1–2 rear/side ambushes. See docs/COMBAT_PRESSURE_1012.md and docs/qa/combat_pressure_1012.json. Full base regression passed. No push.

## October 12 browser performance + Field Manual (local)
Native pixel-art backing default; high quality opt-in preserved. Offline 58-dossier MV3 strategy extension in extensions/bof-field-manual. See docs/BROWSER_PERFORMANCE_AND_MANUAL_1012.md for measured limits and QA. No commit/push.

# 2026-10-12 — Edge laptop performance (LOCAL ONLY)

Mike reported unplugged Ryzen 7/Radeon stutter in Edge during live combat.
Persistent Siege Console wells replace full-panel repaint; hidden legacy HUD
draw/copy is skipped unless recording. Sprite cache retirement resets byte
accounting. Explosion particle lookup batches share exact sprite/tint results.
Reference/QA: docs/EDGE_PERFORMANCE_1012.md, docs/qa/performance_1012.json.
Paired Edge HUD cost falls about 54-58%; 224 particle tint calls become two with
identical pixels. Final HUD 51/51; full base exit 0/final zero-error banner;
live movement/firing/explosion captures inspected. The actual laptop/battery
is unmeasured; no whole-campaign 60 FPS guarantee. No combat/art changes.
Runtime stamps updated. Local only; no commit/push.

# 2026-10-12 — Overdrive GitHub publication

Mike requested publishing the completed Overdrive update. This publication
contains the restored original menus, pilot selection, options and passwords;
new expansion UI/achievements; approved chip audio and supplied boss/startup
recordings; the Warrior art, 640x480 arena and rotating dossier; and corrected
controller/mouse input, BOF Retina and shoulder cruise/aim. Warrior scale is .85
with matching collision, mounts and breakoffs. Dossier/framed text is fitted.
Shared dependency: assets/general_achievements_1011.js.
Native Chromium: 187 passing checks, zero page/console/asset/audio errors;
base suite: 8,700 passing assertions, zero errors, final summary and exit 0.
Latest build stamp overdrive1012-retina-r1. Details docs/OVERDRIVE_RETINA_1012.md
and docs/qa/overdrive_retina_1012.json.

# Standing sprite frame rules — October 10, 2026

Mike requires even frame resolutions and evenly proportioned artwork. Choose
an even width and height first; keep one fixed canvas, physical pivot and
common proportional scale throughout each animation bank. Use transparent
padding for odd measured crops, preserving the pixels and mounting points.
Sheets use equal cells and even spacing. Verify actual exports and native
rendering. Apply [the frame resolution rules](docs/FRAME_RESOLUTION_RULES.md)
to future generations and asset revisions.

# Standing weapon rule - Maverick's homing lasers

Mike reaffirmed on October 11, 2026: Maverick's homing lasers are not
upgradeable. Preserve their fixed Level I combat stats and exclude them from
Forge/elemental upgrades, including Wind. Laser pickups upgrade his separate
Laser Beam; existing homing-lance palette feedback does not raise combat stats.
His charged Helix Beam special is a separate ability with its own progression.

# 2026-10-12 - RELEASE: Siege Console and accumulated game updates

Mike requested updating GitHub now. Publication snapshot includes the approved
Siege Console HUD plus accumulated BOF gameplay, authored art, sound, weapons,
bosses, cinematics and portal lifecycle passes, and current Overdrive updates.
Origin/main fetched and reviewed at 7539951c; no incoming commits. Shipping
assets/entrypoints included; 144 JavaScript syntax checks pass. Existing native
QA: Siege Console 51/0, portal lifecycle 144/0, finale 14/0, Overdrive 187/0.
Publication regression: 8,700 passing assertions, 0 failures, final summary, exit 0. Unrelated
local projects/configuration/raw imports and ignored scratch remain local.
Details docs/GITHUB_RELEASE_1012.md.

# 2026-10-12 - LOCAL: Approved Siege Console installed

Mike chose the vented Siege Console by attachment and "this looks good. continue."
Exact plate in assets/game/shared/ui/siege_console_1012, owner
build_siege_console_1012.py; new registry/renderer/CSS loaded by index.html.
Live seat-aware scores, maneuvers, weapon variants, special resource, stocks,
retina and actual-contact radar. Cloaking/pause respected. Larger native weapon
icons, wrapped special names, fixed Level I label for Maverick homing lances.
Full-height proportional gameplay field shared by intro/fly-in/play/pause/
continue/gameover, with side boards; selected-art compact docks at narrow sizes.
Co-op readouts stack outside the same field with shared high score. Menus/maps/
authored widescreen story/results keep their owners. 8,700 regression pass/exit0,
51 new native HUD + 14 existing finale checks pass, no browser errors; captures
inspected. Core/test files untouched and endings preserved. Details
docs/SIEGE_CONSOLE_1012.md and docs/qa/siege_console_1012.json. No commit/push.

# 2026-10-12 - CONCEPT ONLY: Side Armored Command HUDs

Superseded by Mike's selected Siege Console, now installed (see latest drop).

Mike wants side instrument boxes/bars and a consistent full-height game field.
Left score/roll/somersault/weapon; right radar/special/lives/missiles/lock.
Five generated concepts await choice: Command Bastion, Split Batteries,
Tactical Rails, Siege Console, Command Glass. Original RGBA sources/prompts
_ART_SOURCES/side_hud_1012; owner build_side_hud_concepts_1012.py.
Review docs/previews/side_hud_1012 has actual gameplay/fly-in/continue captures,
native icons/font, fixed viewport, fullscreen, low/empty stocks and PNG export.
16 native browser checks pass, no errors; all mockups inspected. Details
docs/SIDE_HUD_CONCEPTS_1012.md and docs/qa/side_hud_1012.json. Live game/HUD/
viewport/index/atlas untouched in this pass. No commit/push. Radar is requested
again for the eventual side HUD; Mike's concept selection is still pending.

# 2026-10-12 - LOCAL: Overdrive BOF Retina, shoulder aim and Warrior fit

Mike requested working Retina/shoulder aim, A menu confirmation, a slightly
smaller Warrior and centered text. BOF tap/cycle seeker, five-second released
lock, hold-to-maintain, original retm/retmb/nbret art and pilot tint return.
R/Z/I acquires; cannon or held Retina+A launches guided tank missiles at exact
enemy/boss parts. L+D-pad cruises in the previous travel direction while aiming;
A fires along that aim. Mouse handoff and standard right-stick priority remain.
A/Start confirm menus and dossier Continue; non-Back face reports cover printed
A arriving as button 5. Original Options renderer/binding saves retained.
Warrior geometry/art/fragments/wrecks uniformly .85; 640x480/1:1 view retained.
Dossier and other framed text measured/fitted/centered; prompts stay in card.
187 native checks pass, zero browser errors; eight captures inspected. Base
8,700/0, final summary/exit0. Physical pads simulated. Build stamp
overdrive1012-retina-r1. See docs/OVERDRIVE_RETINA_1012.md and QA JSON.
Local only; no commit/push.

# 2026-10-11 - LOCAL: Overdrive controller and mouse input correction

Mike reported broken controller bindings, mouse aim and directional fire.
Native reproduction found movement stealing mouse aim, hardcoded D-pad buttons
ignoring remaps, and a global post-intro fire gate blocked by held Retina.
Saved directions now own their mappings; mouse/stick/keyboard aim can take
control independently of driving. Eight-direction six-button fire works, and
the intro waits only for physical fire inputs already held at its boundary.
Boss dossier now uses menu pad controls. Saved user settings are retained.
Build/launcher stamp overdrive1011-input-r1. Native 28 input + 55 frontend + 42
intro = 125 checks pass, no browser errors; actual tank/shot capture inspected.
Base 8,700/0, final summary and exit0. See docs/OVERDRIVE_INPUT_1011.md and
docs/qa/overdrive_input_1011.json. Local only, no commit/push.

# 2026-10-11 - LOCAL: Overdrive close view and Warrior introduction

Mike rejected the 800x600 view and requested 640x480 fullscreen gameplay.
Level 2 now uses that close field. The Warrior rolls from above; tracking zoom
pulls out, then an authored dossier slides in with 16 side/rear turntable poses,
real HP/armor, target inspection, attack profile and Mike's exact warning.
Arcade cues/HP fills, pause/Options return, safe fire release, slide-out and
normal camera restoration are wired; boss music begins after the sequence.
Art: expansion/topdown/art/boss_intro_1011; builder build_boss_intro_1011.py;
runtime boss_intro_1011.js. All 17 exports even, common pose scale/pivot.
42 intro + 22 Warrior + 55 original frontend native checks pass, no browser
errors; base 8,700/0 with final summary and exit0. Screenshots inspected.
Details docs/OVERDRIVE_BOSS_INTRO_1011.md and docs/qa/overdrive_boss_intro_1011.json.
The previous wide-view source/QA remain archived. Local only, no commit/push.

# 2026-10-11 - LOCAL: Overdrive road and Warrior sizing

Mike reported a tiny arena and half-visible Warrior. Native reproduction showed
960x720 road -> 480x480 fight from integer CSS rounding and a narrow boss view.
Level 2 now shares one 800x600 / 4:3 field from deployment through boss entry;
continuous proportional display fit keeps tank/HUD size stable. Warrior lateral
limits use rotated authored module bounds, preserving scales/pivots and breakoffs.
Original Options 480x512 and other mission layouts remain. Script/launcher stamp:
overdrive1011-sizing. 53 sizing + 22 Warrior + 55 original frontend Chromium
checks pass, no browser errors. Required base suite: 8,700/0, final summary/exit0.
Native captures inspected. Details docs/OVERDRIVE_SIZING_1011.md; portable QA
in docs/qa/overdrive_sizing_1011.json. Local only, no commit/push.

# 2026-10-11 - LOCAL: Portal forming, closing and continuous playback

Mike approved the BOF portal redesign. All five now have separate 32-frame
forming and closing banks alongside their approved 32-frame loop. Main 480
cells plus 96 membrane components; rifts 384x384/pivot192,192, gate512x640/pivot256,352.
Gate armor remains fixed. Owner build_portal_lifecycle_1011.py; sources/prompts
_ART_SOURCES/portal_lifecycle_1011. Exact join pose, even padding, common phase
scale, onion-corrected closing throat. Old approved loop pixels are unchanged.
Shared portal_lifecycle_1011.js handles phase clamping and premultiplied frame
blending across the seam. portal_encounters_1011.js applies chromium to Stage 8's
void transition and blue to the homeward portal; original clocks/anchors/timing
remain. Fixes the prior phase-clock multiplication and integer-frame precision.
Preview docs/previews/portals_1011 now plays full sequences or individual phases.
Follow-up: one eased clockwise formation turn about the fixed aperture, settling
at the loop's original orientation. Gate membrane turns behind its fixed shell
and original mask. Shared runtime, simulation-owned clock and onion poses;
source art unchanged. Script stamp v=4-spin.
Notes docs/PORTAL_LIFECYCLE_1011.md; QA docs/qa/portal_lifecycle_1011.json.
Native portal checks 144/0, no browser errors, exit 0. Regression 8,700/0 and
existing finale 14/0, both exit 0. No game.js/test_fl.js
edits in this pass. Local only, no commit/push.

# 2026-10-11 - LOCAL: BOF portal redesign and green rift

Mike rejected the GIF-copy visual direction. New art uses actual game plasma,
electrical corona, chrome symbiote and armor as style references. Five 32-frame
loops: armored Fury gate, chromium singularity, blue/red/emerald rifts; separate
32-frame gate membrane. Fixed shell, even canvases, physical aperture pivots.
Owner build_portals_bof_1011.py, registry portal_bof_art_1011.js/pr11b_, native
sources/prompts _ART_SOURCES/portals_bof_1011. Existing portal preview URL now
shows this redesign. Old pack preserved. docs/PORTAL_BOF_REDESIGN_1011.md and
docs/qa/portals_bof_1011.json: 61 native/render/preview passes, no browser errors.
Native screenshots also caught and corrected the aperture mask between gate feet.
Review assets only, no live encounter assignment, gameplay edit or push.

# 2026-10-11 - LOCAL: Four centered portal loops

Four32-pose reference-led portal loops, generated with built-in image_gen:
amethyst gate, black tunnel, azure and crimson rifts. All fixed even canvases
and physical aperture pivots; the gate uses one stationary stone shell and
a separately registered32-pose membrane. Onion review corrected a focal-spark
anchor error. Owner build_portals_1011.py registers160 cells/sheets/manifest,
portal_art_1011.js and pr11_ taxonomy. Sources/prompts _ART_SOURCES/portals_1011.
Review docs/previews/portals_1011/index.html; details docs/PORTAL_PACK_1011.md;
49 native/render/preview checks pass, no browser errors, docs/qa/portals_1011.json.
Review pack only: not assigned to live encounters. No gameplay edits or push.

# 2026-10-11 - LOCAL: Phase 3 open alien void

Mike's latest direction replaces the final arena's cathedral/ribs with an
open black/crimson alien void. Sixteen authored code poses drift at three
depths and brighten during the first four combat seconds. Proportional cover
at both camera modes; simulation-owned animation clocks persist across boss
copies and freeze on Pause. Boss mechanics and the portal transition retained.
New runtime assets/void_arena_1011.js; owner build_void_arena_1011.py; sources
and exact image_gen prompts in _ART_SOURCES/void_arena_1011. Shipping code
frames320x320/pivot160,160; background1024x1536. Review:
docs/previews/void_arena_1011/index.html; QA docs/qa/void_arena_1011.json.
8,700 regression passes, exit0;20 arena+14 existing finale checks, no browser
errors. Local only, no commit/push. Earlier environment notes are historical.

# 2026-10-11 - LOCAL: Approved ColeForge chip sound pass

BOF now uses Mike's 81 approved library cues, including all score bullets and
18 ground cues. Canonical aliases share gates/pools; Forge/loadout/rewards and
named boss releases use their approved recordings. Stage 2 firewall sound is
stretched without pitch shift and tied to the wave's life; tank beds follow
Razorback and SONIC/ORDOS/HARK actions. Overdrive's existing bank was verified,
and its firewall hook now obeys Master changes. Originals and unapproved cues
preserved. [Details/QA](docs/BOF_CHIP_AUDIO_1011.md);
[audition](docs/previews/chip_audio_1011/index.html).
8,700 base assertions, exit 0; 46 BOF + 44 Overdrive native checks, zero browser
errors. Local only, no commit/push. Earlier drop notes are historical.

# 2026-10-11 - LOCAL: Recording pass and Armored Command

Mike selected Armored Command. Installed the authored HUD with larger top
lives/missile stocks, live co-op inventories and no radar. Updated startup,
credits/fullscreen control, pilot cards, actual-ship opening, cockpit radar,
session-only Continue and launch-to-play ship consistency. At 11:26 Mike meant
pellet TRAVEL speed: normal spread is 5.6 instead of 7.5 units/frame; cadence,
fan and damage are unchanged. Maverick's lances remain fixed Level I.

Combat/art: new six-part Stage 3 carrier; two ice-jet loops; Furnace head and
travelling fire wave; animated independent Harrier guns; Hammer core/raise,
brief protected recovery and immediate chaingun salvage; fixed Storm generators
and finite final pursuit; Stage 6 bomb tell/release, facing and allies; Stage 7
salvos; drone possession, attached claw grip/death, black-heart reformation,
ghost locks/shield and continuous final portal. Ten sixteen-pose banks plus
six carrier cells = 166 cells. Unequal source gutters measured and recut;
drone padded to 320 x 320 without changing its sprite scale. Two faceless
satellite plates preserve the mystery. Sonic pellets now use pressure waves.
Blast Furnace has sixteen new fire poses, 22% extra reach and contact bands
from its authored silhouette. Owning builders register all exports.

Review: docs/previews/playthrough_1011/index.html (onion/scrub + native captures).
Source requests, per-area dispositions and open work:
docs/feedback/PLAYTHROUGH_1011.md. QA: docs/qa/playthrough_1011.json.
Full regression final summary/exit 0: 8,700 assertions, 0 failures (baseline
8,670/0). Native recording checks: 97; copied-form checks: 154. All 81 elemental
combinations were rechecked (32 checks). Review-page results are in the QA
record. Checks are protected bounded encounters
and rendering fixtures, not a human campaign clear.

OPEN: Mike clarified that 41:34-41:43 means ONLY the two small shapes shown.
A firing trace strongly matches them to spinning loose missile-ammo drops
(Maverick's msl_2_2), not an enemy owner. Asked whether to use clearer pickup
icons or remove loose Stage 6 ammo drops; no broad aircraft removal.
09:58 firing/scroll interruption remains unreproduced. Full campaign/Stage 6
branch/final-boss balance review remains. No commit or push.

# 2026-10-11 - LOCAL: Regular FOV for every enemy

Mike explicitly rejected the small rectangular warning bands. All shared enemy
warning paths now use the full authored green/yellow/red FOV plates. This
supersedes the September 29 ordinary-enemy band rule. The old rectangle and
cropped-strip substitutions are removed; legacy approach gates and sluices use
the same FOV. Aim, committed spans, timing, damage and alert-only behavior stay
with their existing owners. Radial explosions retain source charges.

Owners: assets/stage67_review_0929.js, assets/engine_combat_1007.js and the queued
tell in assets/enemy_behaviour_1011.js. No new art. Full suite: 8,670 assertions,
zero failures, final summary/exit 0. Native Chromium: 35 checks pass, all three
colors across nine stages, two recorded live AI examples, no browser errors.
Review: _shots/enemy_fov_1011/review.html. Details: docs/feedback/ENEMY_FOV_1011.md;
report: docs/qa/enemy_fov_1011.json. No commit or push.

# 2026-10-11 - LOCAL: Nine elemental player arsenals

Fire, Sonic, Lightning, Water, Ice, Chromium, Toxic, Dark Matter and Wind now
share complete native coverage across all nine Forge weapon slots. Added 256
real generated ammunition poses (16 round + 16 missile frames for each of the
eight non-Wind elements); Wind retains its nine existing 16-pose banks. Even
128x128 fixed cells, rigid casing anchors, proportional bank scales. Existing
beam/cast/orb/impact reels and approved specials remain their owning art.

Launch identity, mist splits, sphere discharges, automatic missile recipes,
held co-op beams/sprays, orb fragments/clouds and Chromium splinters now keep
the correct element/strength/pilot. Non-fire sprays do not secretly burn.
Sonic/void effects do not dislodge mounted encounter bodies. Maverick lances
remain fixed Level I and uninfused. Forge recipes remain single permanent
combinations; existing reward gates and space weapons remain separate.

Review: docs/previews/element_arsenal_1011/index.html. Scope/build/provenance:
docs/feedback/ELEMENT_ARSENAL_1011.md. Final verification:
docs/qa/element_arsenal_1011.json. 81 native live-hit cases and 81 native visual
captures; all 32 gameplay and 83 review checks pass with no browser errors.
Full syntax and regression suite: 8,670 assertions, zero failures, final
summary and exit 0 (previous baseline 8,631 / zero).
New owner assets/element_arsenal_1011.js is loaded last after Wind; its state
is PA11, distinct from the EA11 enemy verification lab. No commit or push.

# 2026-10-11 - LOCAL: Level 1-9 enemy behavior and difficulty pass

Mike's full regular-enemy pass is implemented through the late owner
assets/enemy_behaviour_1011.js. Native queues no longer consume their attacks
behind the offscreen firing gate: visible tell, locked target where applicable,
release, recovery and finite departure. The age-based downward shove no longer
fights modern routes. Stage 6's actual wave-authored dash controller now fires
before committing its dive; Stage 8's side-entry/home and doubled movement are
fixed; Stage 9 rim leeches enter the camera edge, and staggered chaos spawns
expire their entry delay instead of remaining permanently unable to fire.
Boats/tanks, drones, elemental jets, rammers and queued fleets receive explicit
Normal/Hard/Furious pressure steps. Small fire/ice kamikazes remain shieldless
and gunless. Source charges are used for radial/fixed shots, aimed warnings only
for the matching aimed patterns. Existing bosses, authored art and biomes remain.

Final node syntax check and full suite: 8,631 assertions, zero errors, final
summary and exit 0. Native Chromium: 139 wave/weapon/role variants x 3 ranks =
417 cases; 80 roster checks and 11 collision/dodge/camera/co-op checks pass,
zero page/console/asset errors. Every stage's measured delivered attack output
increases Normal to Hard, with a larger absolute increase Hard to Furious in
these fixtures. Nineteen recorded clips decode fully. These are bounded,
protected observation fixtures, not human campaign clears. Earlier failed
fixtures/assertions are superseded by the final report.

Review: _shots/enemy_behaviour_1011/review.html. Implementation/method notes:
docs/feedback/ENEMY_BEHAVIOUR_1011.md. Final checks, counts and source hashes:
docs/qa/enemy_behaviour_1011.json. Reproduce with the enemy_behaviour and
enemy_commitments 1011 probes under _BUILD_SOURCE. The roster lab is verification
only and is not loaded by the game. No commit or push; existing staged,
unstaged and untracked work is preserved.

# 2026-10-11 - LOCAL: Hammer Chromium columns and anchored jump counter

Mike's bottom-half beam / upper-half jump direction is implemented in
assets/hammer_chromium_1011.js after the part-two overrides. Storm lanes now
use the actual authored Chromium beam with intact caps, straight damage bounds
and a ceiling at the screen midpoint. This overrides the full-height spike pass
and bypasses its global ice-art substitution. Sixteen-pose side swings now wind
up, jump into the background, lock one world-space target, dive and sweep the
measured hammer head through it, then recover. The warning follows the head arc.
Airborne/recovering body contact is harmless; damage cannot cancel the committed
strike. Both co-op pilots can trigger the counter; dance/intro behavior stays
with its existing owner. Existing generated art is reused; no atlas changes.
Final checks: 8,571 gameplay assertions, 0 errors, exit 0/final
summary; 22 native Chromium checks pass with zero browser/asset errors.
Two eight-second native fixture clips and inspected captures are in
_shots/hammer_chromium_1011/review.html. Play BOSS5 for the normal encounter.
Details: docs/feedback/HAMMER_CHROMIUM_1011.md and docs/qa/hammer_chromium_1011.json.
No commit/push. Existing staged, unstaged and untracked work is preserved.

# 2026-10-11 - LOCAL: nine Wind projectile reels and green icon borders

Mike's Wind follow-up is implemented locally: nine independently generated
16-pose projectile reels at24fps,144 even256x256 cells, physical pivots and one
common proportional scale per bank. All45 weapon badges I–V have green borders,
white Roman numerals and retained silver projectile interiors. Stage6's Wind
gust emblem remains its separate reward/selector image. Sources/prompts/hashes
_ART_SOURCES/wind_projectiles_1011; green-border edits and prior sources retained
in _ART_SOURCES/wind_icons_1011. Build through build_audio_fx_1010.py, which owns
pixels and audio_fx_art_1010.js; no atlas edits. The shared Wind painter and late
runtime wrapper preserve native simulation, per-round ownership and cold decode
fallback; held columns use overlapping authored tiles and finite draw budgets.
Review docs/previews/wind_projectiles_1011/index.html: frame/onion controls,
nine reels,45 badges, native weapon/Stage6 captures, and link to five HUD concepts.
Final full suite8,503/0/exit0;26 projectile plus10 badge/reward Chromium checks
pass, zero page/console/asset errors. See docs/feedback/WIND_PROJECTILES_1011.md
and docs/qa/wind_projectiles_1011.json. No commit/push; HUD choice still pending.

# 2026-10-11 - LOCAL: five HUD concepts awaiting Mike's selection

Mike requested concepts first: large lives/missiles below score, a larger lower
cockpit with bars/text retained, and no radar. Five independent built-in imagegen
plates: Fury Classic, Bold Cabinet, White Interceptor, Armored Command, Neon Fury.
Review docs/previews/hud_concepts_1011/index.html; exact sources/prompts and even
registration in _ART_SOURCES/hud_concepts_1011. Native HUD icons, Command Alloy
letters and authored meter pixels overlay measured wells at uniform scale.
Real Stage1/Stage6 captures, normal/low/empty stocks, enlargement and PNG export.
15 Chromium preview checks pass, zero page/console/asset errors; screenshots
inspected and special title/timer overlap repaired. No shipping HUD, radar,
index.html, combat code or atlas change; full game suite not rerun for concepts.
Read docs/feedback/HUD_CONCEPTS_1011.md and docs/qa/hud_concepts_1011.json.
Next: Mike chooses a concept before live state/co-op integration. No commit/push.

# 2026-10-11 - LOCAL: opening specials, Rebel signatures and earned Stage X Mk II

Mike chose enhanced specials as Stage X's additional unlock and clarified that
the fighters are the enemy Rebels. Read `docs/feedback/SIGNATURE_SPECIALS_1011.md`
and `docs/qa/signature_specials_1011.json`. One authored opening supply per seat
descends, opens through shots/contact, then delivers the actual pilot special.
Cole receives warheads. Co-op abilities/helpers/chain tier use the seat window,
and both timers tick once. Each Rebel's first personal supply carries its own
signature; existing secondary patterns, warnings and difficulty caps remain.
The actual matching Stage X boss defeat earns all-nine Signature Mk II, saved
in the profile and campaign receipt. All windows20s, distinct ability bonuses,
native name/icon HUD, visible map reward, existing supply rewards preserved.
Runtime owner: `assets/signature_specials_1011.js`, loaded last. Core game.js
untouched by this pass; test_fl.js retains CRLF. Full suite8,468/0,
final summary, exit0; native57/0, zero browser errors. Native
clear is accelerated real Rebel damage/deaths, not a natural human victory.
Earlier co-op, atlas readiness and fixture/typing threshold issues are resolved.
Review: `docs/previews/signature_specials_1011/index.html` with all9 pilots,
all5 enemy signatures and the reward. Local only; main HEAD7539951 unchanged.

# 2026-10-11 - LOCAL: corrected Wind projectile badges and reward symbol

Mike rejected the Wind hardware pictures. Read `docs/feedback/WIND_ICONS_1011.md`
and `docs/qa/wind_icons_1011.json`. Nine weapon families now have45 authored
projectile badges with Roman I–V tags; a separate gust emblem serves Stage6's
boss pickup, Powers Gained and Forge element selector. All46 cells128x128,
fixed pivot64,64, even transparent margins. The tier source's actual gutters
are measured so tags remain complete. Original pictures remain archived.
`build_audio_fx_1010.py` invokes `wind_icon_art_1011.py`, writes pixels and
`audio_fx_art_1010.js` together. `audio_wind_1010.js` maps slot/level explicitly
and uses `wind_symbol` for the reward. Gameplay/recipes/rewards unchanged.
Sources/prompts: `_ART_SOURCES/wind_icons_1011/`. Review:
`docs/previews/wind_icons_1011/index.html`; earlier audio review updated too.
Full suite8,416/0, final summary, exit0. Native18/0, zero browser errors.
Initial cut/fixture/preview clock issues are resolved and documented. These
are controlled menu/reward checks, not a natural boss clear. Preserve all
prior work. No commit/push requested; main HEAD7539951 unchanged.

# 2026-10-11 - LOCAL: drawn fighter flips, complete fire and helix palettes

Read `docs/feedback/DRAWN_MOTION_1011.md` and `docs/qa/drawn_motion_1011.json`.
This supersedes the warped fighter bank poses and mixed-source atomic reel
below. Blue/red/green/orange heavy each have 16 actual barrel-roll and 16
somersault views; orange retains its two gun pods. Harrier elite evasions,
inverted posture, lateral banks and carrier launch draw those views. Explicit
fighter roles survive the legacy bomber predicate. No affine warping.
Furnace gains a 16-pose organic terminal crown using the same shared renderer
in-game and in the preview. Maverick uses Jace's exact 32 sphere poses in both
green and purple/blue overdrive palettes, preserving alpha and luminance.
Atomic is a new coherent 32-pose source with fixed ground registration and
fading terminal wisps. All shipping dimensions are even, pivots fixed.
Six generated sheets contain 112 new drawings; 128 derived palette cells.
P2 manifest: 337 registrations, 335 unique images (orange idle/damage aliases).
Sources/prompts/audit: `_ART_SOURCES/part2_motion_1011/`. Owning art builder
invokes `part2_motion_art_1011.py`; runtime owners are `part2_motion_1011.js`
and `part2_fire_renderer_1011.js` alongside the existing P2 layer. Preview:
`docs/previews/part2_1010/index.html?revision=20261011-motion`.
Full suite: 8,414 passing assertions, final summary, zero errors. Refreshed
Chromium checks: 67 passing, zero failures or browser errors. Initial empty
preview selection, role override and fixture issues are resolved. Controlled
fixtures do not establish a natural human Furious campaign clear. Local only;
main HEAD 7539951 and all earlier staged/unstaged/untracked work preserved.

# 2026-10-11 - LOCAL: onion crops, flared Furnace core and actual stealth palettes

Read `docs/feedback/ANIMATION_ONION_1011.md`. This supersedes the prior atomic
frame-count and Stage6 palette identity claims. Original atomic source is28
poses in7 rows; corrected crops plus4 drawn inbetweens make32 distinct frames.
Fixed384x576 ground registration prevents fragments/clipping. Furnace retains
its large column, with32 registered textures and16 new flared-root poses.
Red/green use the exact opening whv_ace family, preserving alpha, non-paint
pixels and luminance. Thirty registered fighter cells include original pose
aliases;21 are unique. Owning build_part2_art_1010.py invokes its1011 helpers.
New source/prompts/audit under _ART_SOURCES/part2_1011. Preview has Onion,
palette selection, fixed union-fit camera and refreshed live screenshots.
Full suite8394/0, final summary, exit0;45 refreshed native checks, zero errors.
Initial regression run stopped at a missing Bezier canvas stub; repaired in
the test-local harness and rerun to completion. Main HEAD7539951 unchanged.
All earlier local work remains preserved. No commit/push requested.

# 2026-10-10 - LOCAL: gameplay/commentary part-two pass

Reviewed the complete 37:46 commentary and 151 whole-recording timeline captures
from 2026-10-10 21-25-04.mp4. Every spoken item is recorded in
`docs/feedback/PLAYTHROUGH_PART2_1010.md`; native evidence is in
`docs/qa/playthrough_part2_1010.json`, with the interactive art/game review at
`docs/previews/part2_1010/index.html`.

New owners: part2_combat_1010.js, part2_encounters_1010.js and
part2_modes_1010.js, after the existing authored passes. Finite bounded beam
rendering fixes the Harrier hang. Native core/module attack controllers,
pellet interception, Forge scoping/earned recipes, independent shields,
pilot dialogue/retina colors, Rebels/Harrier story ownership, single Hammer
missile-triggered death, full-height spikes and menu fitting are verified.
105 generated shipping cells are owned by build_part2_art_1010.py; source
hashes, fixed pivots and prompt provenance remain in _ART_SOURCES/part2_1010.
Full regression suite final summary: 8,383 passing assertions, zero errors,
exit0. Native encounter/presentation reports have zero browser/asset errors.
Protected fixtures do not establish human Furious win rate; online pairing
and a natural full Boss Rush clear remain untested. Existing P1-biased
co-op enemy aim is a further refinement, not new parity. No commit/push was
requested with this video. Preserve all prior work. Neither the stale boolean
nor password fights earn bonus modes. Git HEAD remains 7539951.

# 2026-10-10 - LOCAL: original static pilot ships replace rejected jet likenesses

Mike rejected the generated Cole homecoming ship and explicitly allowed static
ship images. All nine pilots now use original ship-sheet front `ship_<pk>_so6`
and rear `ship_<pk>_so2` images via XART and the owning BOFX trim. Front portal
exit, rear Earth/coast/landing; fixed authored proportions, no new generation,
recoloring or rotation. Translation/scale and the existing camera animate them.
Approach/landing share the same image, width and position. The 432 generated
jet cells remain archived and excluded from live ending dependencies/draws.
Portal32, pilot exit/walk, doors, camera, infection32, code and original sounds
remain active. No atlas/gameplay hull changes. See docs/STATIC_PILOT_SHIPS_1010.md
and docs/qa/static_pilot_ships_1010.json for current verification. Do not treat
the generated aircraft in the previous drop as approved likenesses. Full suite
8,335/0, final summary, exit0; native27/0, camera32/0, preview14/0, zero browser
errors. All18 active views pixel-match the originals; every landing seam is
continuous. Actual43.7s film and decoded sound inspected. Local only.

# 2026-10-10 - LOCAL: nine generated jet candidates and satellite code takeover

Mike requested animated return-portal/straight Earth-descent shots using each
pilot's own jet, and a living symbiote taking over the satellite and screen.
Built-in image_gen produced 467 registered loose PNGs: 48 jet poses per pilot
(16 front,16 rear,16 landing),32 infection poses and three environment plates.
Flight/infection384px; landing448px; fixed pivots, untouched native crops and
integer physical registration. Landing wing tips stay fixed through the open
canopy, gear and boarding step; the parked scale leaves the doorway clear.
Existing pilot exit/walk, registered doors and continuous camera push remain.
Actual AP10 gameplay portal32 opens/swirls/closes. Satellite16.4s attaches
successive roots to fixed hardware, reveals an aligned infected plate and
types/scrolls full-screen green binary/code from cached authored bitmap glyphs.
Original sound cues are live; Play initializes audio. True-ending Command42.8;
ordinary/Arcade skips preserved. Owners: build_homecoming_1010.py, HC10_ART,
homecoming_1010.js, survivor_1010.js and hq_landing_1010.js. Old launch/Furyship
return art is archived. Exact prompts/references/hashes _ART_SOURCES/homecoming_1010.
Full suite8,335/0 final summary exit0; native24/0, camera/door32/0, preview14/0,
zero page/console/asset errors. All464 sprite cells natively pixel-compared;
actual43.5s film with decoded audible original cues. See docs/HOMECOMING_TAKEOVER_1010.md
and docs/qa/homecoming_takeover_1010.json. Prior staged work retained; local only.

# 2026-10-10 - LOCAL: Hammer depth, commitment and Chromium

Mike requested depth-safe background dives, committed jump strikes, absorptive
Chromium and Neo Geo shield/core/spike/side swing animation. Player contact now
uses the drawn orbital scale; early descent cannot collide before scale 1.
Missiles no longer cancel/reflect the dive. Hammer depletion and the 8% emergency
reserve wait for the strike; the reserve still restores 38% then resumes rage.
Chromium body shots are absorbed with no hostile copies; the exposed healing
hammer and break/stun windows remain. Six built-in image_gen banks add 96 actual
frames (16 each), even fixed canvases and measured chest/hammer/foot pivots.
Complete heads and two arms; generated wall shatter and independently animated
reactor through hit flashes. Owning builder: _BUILD_SOURCE/build_hammer_1010.py;
runtime: assets/hammer_1010.js, loaded after existing incoming/siege layers.
Full suite 8,132/0, final summary, exit 0; native 129/0 including keyboard
BOSS5, four difficulties, live contact/armor, commitment, recovery, wall shatter
and hit-flash core. Zero page/console/asset errors. Native pixels/timed clips
inspected; protected fixtures do not establish human-clear balance. See
[the drop](docs/HAMMER_1010.md), [QA](docs/qa/hammer_1010.json) and
_shots/hammer_1010/review.html. Existing staged/untracked work preserved.
Local only; no commit/push.

# 2026-10-10 - GitHub 7539951 merged with local siege tanks

Mike requested the latest GitHub commit 7539951 plus the local work. Main is
7539951cf668e2ac38b8640cf7c98f8682fd0954 after a fast-forward. Incoming orb,
HUD, boss-bar/finale, feedback, camera/pacing and Overdrive updates are present.
SONIC / ORDOS / HARK and all approved modular art are preserved; siege layers
load after orbs_1010.js. Incoming ice/fire orbs hit the new modules correctly.
The prior staged handoff paragraphs remain staged (7/8 additions); all 4,760
old untracked paths and 1,186 measured art/source/preview hashes are preserved.
Full suite 8,079/0, exit 0; native password/combat 81/81, four-difficulty/damage
33/33, incoming HUD/clear 9/9, zero browser/console/asset errors. Native pixels
and preview inspected. A tracked safety stash is retained at f48b4f41ea0e.
See [the merge record](docs/MERGE_7539951_1010.md). No extra commit or push.

# 2026-10-10 — LOCAL: playable siege tank passwords

Mike approved the three modular art candidates as Level 1 miniboss fights.
Passwords SONIC (Sonic), ORDOS (Deviator), HARK (Devastator) follow ordinary
pilot/difficulty selection and are in the pinned password catalog. Default
campaign Razorback remains. Owned siege_tanks_1010 runtime uses all 553 approved
shipping cells, actual eight-part damage/Retina/finite-beam geometry, cached
opaque lock pixels, precise ship contact, southbound pressure/plasma/missile
patterns, original warnings, reviewed sounds and physical burning breakup.
Sonic's charged blast retains its 33% footprint. Existing miniboss HUD/music
and progression are used. Frames remain even, with unchanged pixels/pivots.
Build owner: _BUILD_SOURCE/build_siege_tanks_1010.py --deploy; no atlas edits.
Full suite: 8,079 passed, 0 errors, exit 0. Native gameplay: 69 password/weapon
checks and 33 difficulty/actual-damage checks passed; preview: 96 passed.
No browser/console/asset errors. Real screenshots inspected. Protected attack
fixtures do not establish final human-clear balance. See
[the encounter report](docs/SIEGE_TANKS_PLAYABLE_1010.md) and
[portable QA](docs/qa/siege_passwords_1010.json). Local only; no commit/push.

# 2026-10-10 — orb rework (LOCAL ONLY)

Mike: orbs were the weakest weapons and some "just disappear with no effects". [Report](docs/ORBS_1010.md);
probe `_BUILD_SOURCE/probe_orbs_1010.py`. Owner `assets/orbs_1010.js` (after feedback_1009.js) replaces
playerOrbTick and wraps Yuri's lightning orb. Per-level damage table, element-specific blasts, every
ending detonates (externally deleted orbs too), contact hits carry the orb's element, orbs lean toward
live targets and hit any solid part inside their radius. pShoot: 1/2/3 orbs at lv1/3/5, 0.3 s relaunch
gap. Traps: orb contact tested only its centre (passed through the Razorback's sealed plate); Stage 6's
opening locks all weapons (s6OpeningEnd does not clear it in probes, set s6Opening=null). Suite 7,952/0.

# 2026-10-09 — feedback pass: Level 5 local, HUD to the bottom, Stage 1/2/4 fixes (LOCAL ONLY)

Mike's playtest list. [Report](docs/FEEDBACK_1009.md); probe `_BUILD_SOURCE/probe_feedback_1009.py`
(map, stage1, s1boss, s2boss, clear, hud, s4barrels). Merged `origin/claude/sweet-mayer-oaj2q4`
(Level 5 museum, frame pacing, boss bars, finale forms) into the local tree file by file. Local
expansion work is kept. Pre-merge snapshot: stash "pre-level5-merge safety 1009". Expansion Level 3
is `hidden:true` (menu/progression only, nothing deleted). New owners: `assets/feedback_1009.js`
(loaded last) and `assets/campaign_follow_1009.js`. HUD: `#hud` is now an off-screen surface; the
score strip copies to `#hud-top`, the housing to `#hud-bot` under the playfield, and `fit()` splits
the budget. Traps worth knowing: the Stage 1 land mask cached the old 800x3616 map whenever the plate
decoded late (every boat beached); `enemySeparate` landed whole corrections in one frame (the
"jerking"); jetTick's last branch fires for `_atk:'none'`; the catch-all exit push moves any
non-prop after 9 s. No art generated (bomber art and jet roll reels still need it). Not committed.

# 2026-10-09 — frame pacing: one logic tick per displayed frame

Mike wants Shadow Gangs Zero's Neo Geo smoothness. The 60 Hz combat clock's accumulator split ticks 0/2 on
51% of frames at an exact 60 Hz display (probe_pacing_1009.py). assets/frame_pacing_1009.js (after
maneuver_safety_1007.js) locks cadence to the display; expansion/topdown main.js does the same and ART.draw
rounds sprites to world pixels. Suite 7,952/0 + banner; expansion probes 28/29/23 all pass.
Read [docs/FRAME_PACING_1009.md](docs/FRAME_PACING_1009.md). Do not reintroduce a bare accumulator.

# 2026-10-09 — Level 5 MUSEUM OF VIOLENCE (Mercs x Demolition Man x Hard Corps x MGS)

Mike asked to study Mercs, Demolition Man (museum stage) and Contra Hard Corps and merge them with the
stealth layer in the top-down section. New on-foot mission in `expansion/topdown/` (js/museum.js,
museum_place.js, level5_data.js, boss_exhibit.js; art/museum_1009 from SpriteCook, 10 credits left).
No ROM/emulator here and no decompilation: systems are original, written from published behaviour plus
DESIGN.md's earlier SegaScope numbers. Read [docs/MUSEUM_STUDY_1009.md](docs/MUSEUM_STUDY_1009.md).
Mission hooks in main.js gate everything on the mission; rect type 'd' = prone-only duct; World.navR is
per mission (14 tanks, 9 museum). Probe 28/28 zero errors; old probes 29/29 and 23/23 via a favicon stub
(this Chromium logs the favicon 404 without a URL). Base game untouched.

# 2026-10-08 — Overdrive ground campaign publication

Mike authorized publishing the standalone Overdrive ground build. Levels 2–4
include The Warrior, fluid tank controls, destructible cover/buildings, the
Miami infantry mission, and hostile Wren/Rolf/Chaz tanks with selectable
Hotwire/Phoenix/Niel support. Current entry point: `expansion/topdown/index.html`.
See [Overdrive handoff](docs/OVERDRIVE_GROUND_1008.md) and
[controls and builders](expansion/topdown/README.md). Native checks: 23/23 Warrior
and 29/29 campaign, zero page/console/asset errors; base suite 7,952 passes,
zero errors and final success banner. Protected fixtures do not establish final
difficulty balance. Unrelated local HUD work and scratch files are not included.

# 2026-10-08 — GitHub publication: live player HUD and encounter bars

Mike authorized publishing the completed HUD integration. Ten authored stage rows
now show live equipment, stocks, cooldowns, specials, loans, radar and lock state;
complete miniboss nameplates, co-op rows, independent Rebel bars and Dracodia's
actual HP pools/eight colored refills are verified. Source crop provenance,
reproducible builder, native probe and portable QA ship with the runtime.
See [integration report](docs/PLAYER_HUD_1008.md) and
[verification results](docs/qa/player_hud_1008.json): 7,952 regression assertions,
450 native Chromium checks, final success banners and zero errors. Captures use
protected rendering fixtures, not a new balance sign-off. Base game/test bytes and
line endings are unchanged. Earlier local HUD notes are verification checkpoints
for this publication. Unrelated expansion work and scratch remain local.


# 2026-10-09 — GitHub publication: fullscreen and readable HUD

Mike authorized publishing the completed fullscreen/HUD improvements. Browser
and native fullscreen use the full available height at the original playfield
aspect; menus and mobile layouts have no hidden HUD reserve. Dense 2x bitmap
rendering retains letter detail. Scores use large comma-grouped number lines,
and the 34px non-playable footer fits large scores and equally legible special
counts/charge readouts. Solo/co-op reserve 104/208 logical pixels. The lock box
always shows the authored crosshair: silver when idle, red on a live lock.
Corrected side portrait paths, concept-label cleanup, actual HUD canvas clearing
and rounding/fallback exit behavior. PLAY_OVERDRIVE.bat is included.
Native HUD: 205/205; fullscreen Chromium/Firefox/WebKit: 51/51; footer pixel
bounds: 12/12, zero browser errors. Full base suite completed with exit 0 and
the final zero-error banner. Syntax checks passed; real captures inspected.
Reports: docs/FULLSCREEN_HUD_1008B.md and docs/PLAYER_HUD_1008.md.
Two former source-text layout assertions now execute the shipped fitter to
verify actual desktop/mobile/fullscreen width and visible/hidden HUD height.
Separate Overdrive development and Contra scratch are preserved locally.
Earlier LOCAL ONLY HUD entries below are historical verification checkpoints.

# 2026-10-08 — expanded non-playable score/special strip

Mike requested more black HUD space for scores and specials such as nukes.
Footer expanded from 20 to 34 logical pixels, with padded 7px labels and 12px
score/high-score/special values in three independent lanes. Housing remains
70px; total solo row is 104px, co-op 208px; dense backing 960x208 / 960x416.
Initial HTML reserves the same dimensions. Fixed floating-point budget rounding
that otherwise left a 1px gap at 1366x768. No combat or asset changes.
Native HUD 205/205; Chromium/Firefox/WebKit fullscreen 51/51; focused footer
pixel checks 12/12 (nukes, A-bombs, full charge, long scores, co-op); zero errors.
Inspected captures: `_shots/fullscreen_hud_1008/footer_status` and
`_shots/fullscreen_hud_1008/footer_expanded`. Local only, no commit/push.

# 2026-10-08 — clearer score readout

Mike found the small footer score hard to read. Score/high score now have
separate 12px number lines (formerly 7px), comma grouping and no leading-zero
padding. Pilot/score labels remain above the numbers; special status has its
own center lane. HUD row is now 90 logical pixels, reserved from initial HTML
layout; solo backing 960x180, co-op 960x360. Sidebar and leaderboard score
numbers are larger too. Fullscreen still fills the viewport height and keeps
the playfield aspect. Native HUD 205/205, fullscreen across three browsers
51/51, zero errors; syntax passes, final pixels inspected under
`_shots/fullscreen_hud_1008/score_final`. Local only, no commit/push.

# 2026-10-08 — fullscreen and HUD readability

Mike requested full-height browser/fullscreen and clearer new HUD lettering.
[Report](docs/FULLSCREEN_HUD_1008B.md): shared exact viewport-height budget,
2px divider, no hidden menu/mobile rail space, working F/native/fallback exit,
2× HUD backing (same logical layout), bitmap rounding on the dense grid,
concept-label fragment removal, opaque status backing and pilot-owned side
portrait paths. No art or combat changes; main loop clears the actual HUD
dimensions. Full base suite exit 0/final zero-error banner; native HUD 205/205;
Chromium/Firefox/WebKit fullscreen 51/51, zero browser/asset errors. Screenshots
inspected under `_shots/fullscreen_hud_1008` and `_shots/player_hud_1008`.
Installed in `C:/Users/Mike/Desktop/Github Coding/BulletsOfFury`; local only,
no commit/push. Preserve the local Overdrive launcher and Contra study scratch.

# 2026-10-08 — GitHub publication: live player HUD and encounter bars

Mike authorized publishing the completed HUD integration. Ten authored stage rows
now show live equipment, stocks, cooldowns, specials, loans, radar and lock state;
complete miniboss nameplates, co-op rows, independent Rebel bars and Dracodia's
actual HP pools/eight colored refills are verified. Source crop provenance,
reproducible builder, native probe and portable QA ship with the runtime.
See [integration report](docs/PLAYER_HUD_1008.md) and
[verification results](docs/qa/player_hud_1008.json): 7,952 regression assertions,
450 native Chromium checks, final success banners and zero errors. Captures use
protected rendering fixtures, not a new balance sign-off. Base game/test bytes and
line endings are unchanged. Earlier local HUD notes are verification checkpoints
for this publication. Unrelated expansion work and scratch remain local.

# 2026-10-08 — Live player HUD and complete encounter bars (LOCAL ONLY)

**Overdrive ground continuation, October 8:** see
[OVERDRIVE_GROUND_1008.md](docs/OVERDRIVE_GROUND_1008.md) for the standalone
Levels 2–4, original modular Warrior, destructible cover, infantry and hostile
Machinists with Hotwire/Phoenix/Niel support. Native verification: 23/23 + 29/29,
zero page/console/asset errors; full base suite 7,952 passes/zero errors/exit 0.
GitHub publication authorized for the expansion; unrelated HUD work stays local. Base HUD edits remain intact.

Mike requested installing the new HUD, boss bars and miniboss bars.
[Runtime, ownership and verification](docs/PLAYER_HUD_1008.md),
[portable checks](docs/qa/player_hud_1008.json). Ten compact authored stage rows
now replace the concept samples with live fonts, icons, stocks, cooldowns,
specials, timed loans, radar and lock warnings. Fixed 80-pixel solo / 160-pixel
co-op geometry reserves complete independent rows. Miniboss nameplates now sit
directly below the player assembly; the existing authored boss/shield/Harrier and
five Rebel housings remain live. Finale actual pools and eight colored coronation
refills are preserved. Stage textures and derived HUD caches retire on departure,
including Stage X under Stage 6 ownership. Original generated pixels/alpha,
source hashes and reproducible crop builder are retained; no atlas repack.
Required full suite: 7,952 passes, zero errors, exit 0 and final success banner.
Native player HUD: 205 checks; enemy HUD: 245 checks; zero page/console
errors. Captured native stage/pilot/weapon/co-op/finale views were inspected.
Controlled protected fixtures verify rendering, not unassisted clears or balance.
Base game and test harness remain byte-identical; index CRLF retained. Review:
`_shots/player_hud_1008/review.html`. Local only, no commit/push; existing unrelated
work preserved. Earlier player-HUD-concept notes below are historical checkpoints.

# 2026-10-08 — GitHub publication: organized assets, combat checks and enemy HUD

Mike authorized publishing the current game. This batch includes the completed
projectile/animation pass, per-pilot/per-level asset organization and memory lifecycle,
maneuver/safety and recovery adjustments, and the generated stage/pilot enemy HUD.
See [enemy HUD details](docs/ENEMY_HUD_1007C.md), [portable HUD checks](docs/qa/enemy_hud_1007c.json),
and the October 7 reports below. Nine HP palettes, optional thin cyan shields,
the Stage X Harrier turbine frame, and individual themed Rebel bars are installed.
Player HUD rows in the art gallery remain concepts. Existing balance limitations
remain documented; this publication is not a claim of human-perfect balance.
Latest full suite: 7,952 passes, zero errors, final success banner. Native HUD:
245 passes, zero page/console errors, including all four Rebel difficulties and both
routes. Source and runtime asset paths are published together. Captures, unused
asset archives and unrelated Contra study scratch remain local. Earlier LOCAL ONLY
notes are historical checkpoints for work included in this publication.

# 2026-10-07 — continued balance recovery

[Playable changes and qualified results](docs/BALANCE_RECOVERY_1007B.md), [attempt matrix](docs/qa/balance_recovery_1007b_matrix.md). Added the small final `assets/balance_recovery_1007b.js` layer after maneuver safety: Stage 2 flame vent/crossing/re-warning, miniboss/environment scheduling, fresh tell after a surviving Furnace arm's stun; genuine Stage 4 retreat/punish windows with solid live attachments; slow-pilot whirlwind reaction budget; longer rotating-cross gaps/tells; once-per-earned-milestone collectible recovery; Normal/Hard/Furious HP budgets for Stage 2/4/5 with finale donor exclusion. Death still resets equipment; no free lives or automatic pickups. Full suite 7,952 assertions, final banner, exit 0. Chromium/Firefox/WebKit 56 checks each (168 total), zero errors. Complete Easy finale verified in the installed build: actual stageclear, all nine persistent pools zero, 535.15 seconds, six deaths, no continue. Hard Stage 2 repeated its full clear in the final build; separate equipped screens cleared Hard 3/5/9 using real credits, including a naturally collected Continue Up in Stage 3. Slow-pilot boss results and unresolved Hard/Furious failures stay separate by profile and credit use; do not claim human survival percentages or an all-green balance sign-off. Optional helper pause during ram failed both Hard/Furious screens and remains UNINSTALLED in `_BUILD_SOURCE/sovereign_helper_candidate_1007b.js`. Do not overlay the complete recovery candidate onto the installed game (duplicate globals). Core game/ram/ground source files are byte-identical to the prior maneuver pass, line endings preserved, no new art binaries. Local only; no commit/push. Reproduce via the report; full native traces/captures remain under `_shots/maneuver_safety_1007`.

# 2026-10-07 — maneuverability and safety screening

[Report](docs/MANEUVER_SAFETY_1007.md) and [per-difficulty matrix](docs/qa/maneuver_safety_1007_matrix.md). Fixed 60 Hz combat updates remove low-refresh movement disadvantage; yellow tracked ground reticles commit their aim with measured escape time. Stage 4 damaged-weapon ram now displays during outer recovery, includes its live generators and allows time to clear its swept path. Native final checks: 180/180 ground escapes, 20/20 damaging controls; 24/24 ram escapes, 16/24 damaging stationary controls (eight edge controls already outside the unshielded path); three-browser clock audit 47/47 plus final 15/15. Full suite 7,840 assertions, final success banner, exit 0. The 164-case broad screen, 16 carrier/ace variants, 12 affected-build replays and separate loadout/tactics runs retain real damage and stocks. This is NOT an all-green balance sign-off: several early bosses/stages, Hard/Furious full-stage runs and the complete finale have no confirmed scripted clears. Form visits are not full-finale clears; human survival, learning and enjoyment remain unmeasured. Source encoding was repaired and original game bytes hash-verified apart from two intended loop edits. Review `_shots/maneuver_safety_1007/review.html`; portable evidence and human worksheet under docs/qa. Local only, no commit/push; earlier asset/layout/projectile work preserved.

# 2026-10-07 — owned asset layout and memory lifecycle

Assets now live in per-pilot portraits/body_frames/ship_frames/abilities and per-level stage/enemies/boss/miniboss/projectiles/effects folders. Start at `asset-library.html` and `docs/ASSET_LAYOUT_1007.md`. All 3,943 moved files and 400 lossless repacked cells verified. Native Chromium/Firefox/WebKit checks are recorded in `docs/qa/asset_layout_1007_results.json`. Canonical URL image sharing, boot deferral, scene-boundary retirement and low-spec/adaptive native rendering are active. Full regression: 7697 assertions, zero errors. Changes are local; no GitHub publication performed. Preserve the earlier projectile and balance work.

October 7 projectile/animation pass: [Native four-difficulty audit and enhancements](docs/PROJECTILE_ANIMATION_PASS_1007.md). Herald/Stage 7 charge-size columns now hold complete flight poses with internal pixel light and measured core/hull pivots; chaingun casings retain shape, Stage 4 lightning MG skips its transparent eighth cell. Correct zero-axis headings, simulation-owned visual clocks, continuous thrust phase, seconds-based authored debris and single fragment draw; cloud canvas dimensions and direct Ace launch offset fixed. 144 projectile kinds x 4 difficulties (4,608 frames), 25 dedicated variants (1,664 frames), 164 bounded live observations, 876 legal weapon loadouts, 120 final primary rechecks and 20 affected-scene replays. 53/53 report checks, 7,697 full-suite assertions, final banner/exit 0 and zero native browser errors. Invalid original Orb fixtures excluded; Maverick homing-lance fixed combat tier explicitly verified. No asset binaries, atlas repacks, damage or difficulty changes. Protected visual checks are not full human clears or sustained FPS benchmarks. Review _shots/projectiles_1007/review.html; portable evidence docs/qa/PROJECTILE_ANIMATION_1007.json and CSV. Local only, uncommitted/unpushed; earlier balance and unrelated work preserved.

October 7 balance measurement pass: [Four-difficulty screening and qualified findings](docs/BALANCE_PASS_1007.md). 838 measurements include 144 initialized HP checks, 120 surviving movement escapes plus 12 damaging stationary controls, all-nine-pilot weapon screens, 36 bounded stage slices, recovery/co-op/finale samples and fresh-browser Stage 5 confirmations. Rebels/ace/finale retain solo HP in co-op; Stage 5 Level III median clears are Easy 4.52s, Normal 6.99s, Hard 7.86s, Furious 9.03s. Base-weapon Normal/Hard/Furious fresh trials all lost first life. Original shared-context repeat exposed retained cooldowns; exploratory results remain labeled, final fresh-browser repeat matches. Nine invalid Orb fixtures excluded, actual MG selection verified for all pilots. 1,180 final measurement checks pass, zero recorded browser errors; cancelled local-server requests are documented. Human fairness/learning and full campaign/finale clears remain unproven. No gameplay edits or full-suite rerun; published runtime 2d5b72b retained. Reusable vectors/readme in _BUILD_SOURCE/balance_cases_1007; portable data and human sheet in docs/qa; local review _shots/balance_1007/review.html. Local only, uncommitted/unpushed; unrelated study scratch preserved.

October 7 GitHub publication batch: Mike authorized publishing the completed boss, art, engine and browser-startup work. Includes Stage 4 core repairs/revival, the unused-asset cleanup, all Contra-inspired encounter upgrades, authored effects and source/build/QA files. Latest runtime verification: 7,681 full-suite assertions and 563 encounter plus 32 startup native checks, zero reported browser errors. The approved Furyship source comparison now pins its pre-cleanup SHA-256 so validation does not require the local archive. UNUSED_ASSETS, captures and unrelated _STAGING/contra_study_1005 remain local. Publication recheck: full 7,681/0 with local archive/study paths hidden; the production-asset sweeps exclude only three retired editor sheets and the road-patrol fixture is deterministic. Evidence: docs/qa/github_publication_1007.json. Earlier LOCAL ONLY notes below are historical checkpoints; the combined ZIP predates this gameplay batch.

October 7 asset cleanup / portable refresh: [Separate unused archive and verified two-ZIP release](docs/ASSET_CLEANUP_1006.md). Runtime assets 2.32 GB→1.28 GB; 4,981 original files/1.04 GB preserved with hashes in ignored UNUSED_ASSETS/cleanup_2026-10-06. Three retired rig sheets moved; 72 superseded portrait cells removed, ten remaining dialogue panels pixel-identical, 6,915 other cells unchanged. Builders read archived donors; six unused music aliases removed. Extracted build caught and fixed obsolete prototype preloading. Full suite 7,485/0, final banner and exit 0; native 70 checks including complete nine-stage preloads, package 24 plus 77 Boss 4 checks, zero missing assets/errors/archive requests. ZIPs: game/audio 96.03 MB, art 375.05 MB, combined 471.08 MB; extract together and run BAT. QA docs/qa/asset_cleanup_1006.json. Protected fixtures are not full clears. LOCAL ONLY, uncommitted/unpushed; previous work preserved.

October 7 startup layout fix: [Stable shell and complete control reveal](docs/STARTUP_LAYOUT_1007.md). Reproduced a390.5px delayed-load jump; moved layout before runtime loading, deferred first game frame until all classic scripts register, unified canvas sizing and prewarmed hidden control hints. Native32/32 across cold/delayed/warm, narrow/wide, keyboard/fullscreen/resize; full7,681/0, zero errors. Local only; prior gameplay/assets retained.

October7 Contra-inspired upgrade: [encounters, chromium spell and engine](docs/HARDCORPS_UPGRADE_1007.md). Lost desert airbase, Sovereign/Stage5/6/Herald crosses, Rookhook, Nyx helix, blue-ace corridor, all final encounters/eight copies plus Code Hammer rift, opaque physical transformations and combat-body speech. Per-seat projectile/chaingun repairs and world-anchored final arena. Full7,681/0; native563/0, zero browser errors. Sources preserved; local changes only. Review _shots/hardcorps_upgrade_1007/review.html.

October 6 Boss 4 core revival: [Authored ship charge, four lightning feeds and socket reconstruction](docs/S4_CORE_REVIVAL_1006.md). Built-in imagegen generates three four-frame clips with unchanged archived RGBA, exact prompts, measured source rectangles/pivots and owning builder; no shared atlas repack. Existing1.08s threshold rearm preserved, cosmetic afterglow ends1.48s; cycle-owned cleanup, no new hazards/damage. Native 77 revival checks plus repeated101 core repair checks pass (178 total), zero browser errors, all twelve difficulty/threshold combinations captured. Full suite7,485 assertions, final banner, exit0;32 new checks. Review _shots/s4_core_revival_1006/review.html; QA docs/qa/s4_core_revival_1006.json; reload/use BOSS4. Protected fixtures are not full clears/balance proof, audio cue dispatch only. LOCAL ONLY, uncommitted/unpushed; prior work preserved.

October 6 Boss 4 repair: [Generator ownership, local middle-weapon flash and immediate render cleanup](docs/BOSS4_RENDER_1006.md). Fixed the October 2 core draw override that substituted the central lightning weapon for every generator/helper socket and used shared hull flash; removed its duplicate generic plate. Generators now draw only while active/visibly rearming and alive. Local centres retain owner geometry/flash after middle weapon destruction. Full suite 7,453 assertions, final banner, exit 0; 101 native checks pass with zero browser errors, ordinary projectile damage, native held beams, curved Retina missiles, all twelve threshold rearms and weaponless rams verified. Runtime/test hashes unchanged in the second audit; retained 7,453-assertion full-suite evidence. Protected fixtures are not fight clears/balance proof; deliberate threshold rearm remains. Review _shots/boss4_render_1006/review.html; QA docs/qa/boss4_render_1006.json; reload and use BOSS4. No art, shared game.js, HP, thresholds or reward changes. LOCAL ONLY, uncommitted/unpushed; earlier Herald/study work preserved.

October 6 Contra study / Herald integration: [Committed twin cannons, owner cleanup and generated break effects](docs/CONTRA_HERALD_1006.md). Complete 35-encounter visual atlas retained in _STAGING/contra_study_1005. Existing approved modular Herald now alternates fully warned cannon beats, clears a broken arm's released shots and pending warning, and grants longer recovery after both guns break. Unchanged generated joint/breach pixels registered with source, prompt, builder and taxonomy; no shared atlas repack. Full suite 7,445 assertions (baseline 7,407), final success banner, exit 0. All 41 native checks pass with zero browser errors; eight ordinary-movement fixtures use actual slowest-pilot speed, no invulnerability/specials, plus stationary positive damage control. Focused cannon cycles are not complete balance/campaign/co-op proofs; other capture fixtures protect the pilot. Native review _shots/contra_herald_1006/review.html, portable QA docs/qa/contra_herald_1006.json, play password MINI8. Four original lab bosses/eleven forms remain candidates. LOCAL ONLY, uncommitted and not pushed; earlier user work preserved.

October 6 GitHub publication batch: Mike requested uploading the completed local game work. Includes the Dracodia cinematic/reform/destruction/home-portal integration, approved Code Hammer and knight art/behavior, shared Cronos warning repairs, and Stage 8 motion/AI pass. Final gameplay verification: 7,407 assertions, final success banner, exit 0; latest 42 native checks plus prior cinematic/Hammer evidence retained, zero latest browser errors. Runtime/test hashes still match that verified build; fresh origin/main matched the starting HEAD. Authored source/deployed art, audio provenance, builders, probes and handoff/QA are included. Human balance review remains; protected fixtures are not unassisted clears. Earlier LOCAL ONLY notes below are historical verification checkpoints. Unrelated _STAGING/contra_study_1005, ignored captures and the existing stash are preserved locally.

October 6 Stage 8 motion/AI completion: [Full native Code Hammer motion and harder form patterns](docs/FINAL_FORM_AI_1006.md). Sixteen generated identity-consistent cells cover curl/ball, giant strikes, four whirlwind directions and weapon loss/throw; measured reactor/head pivots and source scale/rotation. All six campaign donor copies get distinct module-aware warned followups (Normal one, Hard two, Furious up to three); actual Furnace relay starvation fixed without overlaying beam phases. Knight distance/equipment selection, immediate disarm cancellation, newly warned Furious smite and three code bursts. Furious Hammer return swing, earlier host/ghost signatures and warned colossus claw echoes; nine saved pools, three outer fights and sole reward preserved. 7,407 assertions, final banner, exit 0; 42 native checks, zero errors; all six authored ordnance releases and co-op selection verified. Review _shots/finale_ai_1006/review.html; prompts/source/QA retained. Protected fixtures are not unassisted clears. LOCAL ONLY, not committed or pushed; earlier dirty work and unrelated staging preserved.

October 6 Hammer/knight completion: [Separate Code Hammer, sword/shield extension and shared Cronos warning repairs](docs/HAMMER_KNIGHT_1005.md). Forty-nine authored native alpha cells preserve the approved black/chrome/crimson robot identity. Ninth persistent copied-form pool, live source Hammer controller, side strikes, healing missile counter and eight-percent emergency; measured catch anchor and red detached throw. Knight shield smite, committed downward/rising combo, code fireballs and collapsing Armageddon with mandatory side retinas/inward arrows. Stage 5/HAMMER/HAMA columns stay fixed at the visible bottom; super blast FOV only; spikes retract with their collision. Actual HAMR8 password entry and pinned catalog verified. 7,363 full-suite assertions, final banner, exit 0; 17 native checks pass with zero browser errors; 49 rebuilt cells match SHA-256 exactly. Review _shots/hammer_knight_1005/review.html; portable QA docs/qa/hammer_knight_1005.json. Three outer fights and sole reunion reward preserved. Protected fixtures are not unassisted Furious clears; human balance/creative review remains. LOCAL ONLY, uncommitted and not pushed. Earlier work/stash preserved.

October 5 resumed Dracodia cinematic: [Protected reforms, complete villain speech and authored destruction/home portal](docs/DRACODIA_CINEMATIC_1005.md). Mike explicitly resumed the paused passover after the latest main download. Fifty-five native alpha cells, dedicated processed shriek, mouth-only speech for nine expressions, measured joints, exact reform/final lines, twin sun ruptures, opaque fragments and charred wreckage. New portal departure/arrival retains the original sole reunion reward. Copied HP/equipment and three outer fights preserved; co-op and fresh-stage cleanup verified. 7,310 full-suite assertions, exit 0; 29 native plus 19 playable-review checks pass with zero browser errors. Review _shots/dracodia_1005/review.html; portable QA docs/qa/dracodia_cinematic_1005.json. Human balance/creative review remains. LOCAL ONLY, uncommitted and not pushed. Earlier paused-publication notes below are historical.

October 5 paused publication: Mike explicitly requested pause and GitHub upload. [Resume passover: Dracodia requirements, archived generated art and unfinished integration](docs/PASSOVER_DRACODIA_1005.md). Finished password catalog, all-pilot portrait repair, alien arena/modular ghost and pellet/elite warnings are included. The Dracodia cinematic/runtime and four source sheets are preserved as an UNLOADED DRAFT; index.html and the suite do not load it. Portrait/effects/portal crops, scream registration, native animation fixes, arrival integration and complete cinematic QA remain. Fresh publication checks: 7,292 assertions, final success banner, exit 0; game and eight layer syntax checks pass; actual Furious FINAL3 review reaches fight with animated code/void and zero browser errors; screenshot inspected. Previous 44 arena checks and portrait/password evidence remain documented. Fresh origin/main fetch matched HEAD before publication; unrelated projects/user scratch remain untouched. Earlier local-only notes below record historical verification checkpoints. Gameplay implementation is paused at Mike's request.

October 5 alien arena and combat readability: [Deep black animated arena, modular ghost and warned pellet/elite attacks](docs/ALIEN_ARENA_1005.md). Five imagegen sources deploy 35 native loose cells; dark central swirling void, animated green code banks, independent ribs and full-view symbiote engulfment persist through all copies. Ghost keeps its complete head, actual articulated modules, white hits and opaque breakup; stronger host/ghost/Dracula patterns, real copied campaign controllers and forty-second Furious visits preserve exact HP. Stage 6 approaching-round asterisks and warned staggered elite gun rain. 7,292 full-suite assertions, exit 0; 44 native/pixel/review checks, zero browser errors. Four protected silent recording contacts inspected; not campaign clears or final balance proof. Review _shots/alien_arena_1005/review.html; QA docs/qa/alien_arena_1005.json. Local only, no commit/push.

October 5 all-pilot portrait repair: [Complete fixed frames and mouth-only speech for all nine Fury pilots](docs/PILOT_PORTRAITS_1005.md). Every menu/comm expression retains one complete authored bezel and stable size; speaking keeps heads/shoulders fixed, mirrored comm facing and idle return. Cole shouting repair retained, Lizzie emotion rails protected, Falva aspect preserved; legacy/Yuri avatar aliases covered. 7,274 full-suite assertions, exit 0; 236 native Chromium checks, zero browser errors. All nine native contacts inspected; speech animations/review _shots/pilot_portraits_1005/review.html; portable QA docs/qa/pilot_portraits_1005.json. Local only; no commit/push.

October 5 Cole dialogue portrait repair: [Fixed complete bezel and mouth-only animation](docs/COLE_PORTRAITS_1005.md). Normal speech keeps the supplied head/shoulders; all expressions keep four complete rails. Stage 6 shouting keeps one head/body anchor. Menu/comm facing preserved through XART, original art retained. 7,274 full-suite assertions, exit 0; 46 native Chromium pixel/dialogue checks, zero browser errors. Native pose contact and dialogue captures inspected; animation/review _shots/cole_portraits_1005/review.html; portable QA docs/qa/cole_portraits_1005.json. Local only, no commit/push; preserve prior work.

October 5 pinned passwords: [Permanent in-game catalog](docs/PASSWORD_CATALOG_1005.md). Password menu exposes all 59 current/new codes on nine pages, including bosses, minibosses, finale phases/copies, Stage X routes, unlocks and Cole previews. Existing authored panels, fonts and pad prompts; D-pad/mouse browse, A fills entry, B returns without submitting. Repaired duplicate raw keyboard edits. 7,274 full-suite assertions, exit 0; 89 native Chromium checks pass, zero browser errors; all nine page captures inspected. Review _shots/password_catalog_1005/review.html; portable QA docs/qa/password_catalog_1005.json. Local only; no commit/push.

October 5 GitHub publication: Mike requested publication of the combat integrity and overnight finale/Rebel upgrades. Fresh fetch found no incoming commits on origin/main. The verified batch includes runtime, authored source/deployed art, encounter passwords, builders, probes and portable QA. Latest full suite: 7,274 assertions, exit 0; 185 overnight native checks and eight recording checks pass with zero final browser errors. Scratch recordings/reviews remain ignored and unrelated projects, trailer scratch and original HAMA vocal FLACs remain preserved outside this commit. Earlier local-only notes below describe their verification checkpoints.

October 5 overnight upgrade: [Independent finale encounters, intact knight, live Rebels and laser collision](docs/OVERNIGHT_1005.md). Stronger mutated-drone and ghost attack books; spectral/black-symbiote introductions with 24 loose rotational views. Eight persistent boosted pools, real campaign donors, whole knight in eight head-complete poses, independently targetable sword/shield, Hammer combos, shield smite/Dark Code, exact-zero code shatter and Flash/Time Bomb pills. Sustained beams and Cole VI/VII/Fusion damage actual Rebel hulls; homing selects visible fighters. Gang defense stays live; Voss remains fast, Jace/Rook fire south. Genuine red/green stealth bombers, brighter authored late rounds, musical Hammer gun/spell upgrades, HAMA instrumental. Fixed real ace/carrier epsilon-width beam renderer stall. 32 new boss/copy/phase passwords; reference docs/PASSWORD_ENCOUNTERS_1005.md. 7,274 full-suite assertions, exit 0; 185 native checks plus eight recording checks pass, zero final browser errors. Eight focused silent gameplay clips (not full campaign completion), all knight poses and timeline contacts inspected. Review _shots/overnight_1005/review.html; QA docs/qa/overnight_1005.json. Local only, no commit/push; preserve unrelated work.

October 5 combat integrity: [Fusion collision, independent co-op weapons and cloak hits](docs/COMBAT_INTEGRITY_1005.md). Fusion impacts moved out of the weapon pool; P2 ricochets/shards retain attribution. Cole tier/unlock and primary choice are per-seat, chords suppress only their own ship, fresh runs clear tiers and loads validate saved values. Blind Fusion hits cloaked Nyx without exposing missile locks or double-hitting on reveal; phased hulls ignore splash. Multiple Rebel slots and centered single-contact duels verified. 7,240 full-suite assertions, exit 0; 19 new native/review checks and 25 existing Cole/Rebel checks pass, zero browser errors. Review _shots/combat_integrity_1005/review.html; QA docs/qa/combat_integrity_1005.json. Local only, no commit/push; preserve unrelated work.

October 4 Cole/Rebel update: [Selectable lasers, Fusion overload and stolen-tech introduction](docs/COLE_REBEL_1004L.md). Fire/A + Multi-retina/Y cycles earned VI yellow, VII black/homing, VIII Fusion with live equip updates. Generated authored lasers/charge/muzzle/shatter/fragments and rotating crystal-diamond cloak. Fusion rises through 300%, pink danger above 200%, red/white RELEASE at 300%, normal shield-proof overload death at 315%; swept module collision, splash and bounded damaging ricochets/shards. Protected Jace full-ball/gasp, Rook harmless slug rain, Voss fast angled turbo demonstration; lower four-allied wing. Authored main HUD restored above play. 7,223 full-suite assertions, exit 0; 25 native/review checks, zero browser errors. Review _shots/cole_rebel_1004l/review.html; QA docs/qa/cole_rebel_1004l.json. Mike authorized publishing this Cole/Rebel pass on October 4; prior unrelated local work remains preserved.

October 4 GitHub publishing batch: Mike requested publication of the accumulated campaign, Stage X, Rebel arsenal, modular finale, combat/audio/art and music-organization updates, including the final 2-pixel Spread Fire muzzle adjustment. Fresh fetch found no incoming commits on origin/main; Claude d69cffa4 was already inspected/imported in the October 3 working-tree integration. Latest full suite reaches its final summary with 7,200 passing assertions and exit 0; 49 current native Stage 3 checks pass with zero page/console errors, with earlier review/encounter evidence retained. Original HAMA voice FLACs, unrelated projects and local scratch remain excluded. Earlier local-only notes below are historical checkpoints.

October 4 Stage 3 recording pass: [Frost Cruiser / Rime Wall combat and projectile interception](docs/STAGE3_COMBAT_1004K.md). Reused Voss charge, modular gun geometry, original FOV/beam controllers and authored elemental FX. Gun pellets/ground shots cannot be shot down; real fire/ice balls and missiles can. Rime orbital guns, paired rocket volleys, laser commitment; miniboss warned charge. Spread flashes follow all nine authored noses. HP and Furious forms preserved. Playable review _shots/stage3_combat_1004k/review.html; final QA docs/qa/stage3_combat_1004k.json. 7,200 full-suite assertions, exit 0; 53 native/review checks passed, zero browser errors. Initial mock-canvas exception fixed. Local only; preserve all earlier work.

October 4 Stage X water/city regeneration: [Terrain-only coast over animated water](docs/STAGEX_COAST_1004J.md). Built-in imagegen military ports and coastal city around the snowy mountain; final edit removes painted lagoon water, waterfalls and foam. Native alpha exposes the four existing authored blue-water frames, at six FPS with independent drift; camera/world alignment retained. XHARR/XREBEL share it; Stage VI remains sky. Original art retained, no atlas edits. 7,177 full-suite assertions, exit 0; 15 new native checks plus 75 existing sky/encounter checks pass, zero final browser errors. Review _shots/stagex_coast_1004j/review.html; QA docs/qa/stagex_coast_1004j.json. Local only; preserve prior work.

October 4 sky encounter corrections: [Stage X arena, blue ace and arcade bombers](docs/SKY_REPAIR_1004I.md). XHARR/XREBEL and campaign rematches use the authored mountain/water arena; HARR6/REBEL6 retain Stage VI. Current larger giant fighter has twenty blue poses, six matching module plates and exact-alpha white hits; simulation owns part flash expiry. Bombing passes have six HP on every difficulty and can die to one lethal missile. 7,177 full-suite assertions, exit 0; 75 native Chromium checks and existing Furious stealth-flight regression pass, zero browser errors. Review _shots/sky_repair_1004i/review.html; QA docs/qa/sky_repair_1004i.json. Local only; preserve all earlier work.

October 4 campaign controls and save slots: [Navigation, menu ownership and persistent saves](docs/CAMPAIGN_CONTROLS_1004H.md). Left I→VIII→VII→VI works; III→IV points down; Up VI→X / Down X→VI moves the actual ship. Start opens Save/Load/Exit before Stage X reads input; slots own Up/Down and B returns to the menu. Manual writes verify bytes, retain selected map stage/bonus/X focus and survive reload. Generated blank chrome cartridges with authored font/ships; campaign hub and autosave verified. Review demo slots persist separately from live saves. 7,160 full-suite assertions, exit 0; 98 native Chromium checks, zero browser errors. Review _shots/campaign_controls_1004h/review.html; QA docs/qa/campaign_controls_1004h.json. Local only; preserve all earlier work.

October 4 floating Stage X correction: [Central floating city island](docs/CAMPAIGN_STAGEX_1004G.md). Generated deep rock underside, permanent elevation, ground shadow and hover/bob. City, X flag, whole-island pointer and both encounter orbits share one pose. Camera exposes the complete skyline; locked briefing no longer resets its letters. Locked viewing grants no fight; earned Harrier and five-Rebel launches preserved. 7,146 full-suite assertions, exit 0; 19 native/review checks, zero browser errors. Review _shots/campaign_stagex_1004g/review.html; QA docs/qa/campaign_stagex_1004g.json. Local only; preserve all earlier work.

October 4 campaign flags and routes: [Roman flags, permanent Stage X and physical Fury HQ](docs/CAMPAIGN_MARKERS_1004F.md). Generated I–IX in the approved X chrome style with stage colors, normalized mast-base anchors, locks, rank/selected/unlock states. X stays in the central city; both earned rematches and all five Rebel/Harrier orbit art preserved. HQ lettering is built into the regenerated building; extra map labels/old plaque removed. Fixed invisible HQ NaN bobbing. All nine pilot hulls support down 4→5 and up 7→8 / 8→1 with correctly placed trails and stable arrival headings. 7,143 full-suite assertions, exit 0; 69 native/review checks, zero browser errors. Review _shots/campaign_markers_1004f/review.html; QA docs/qa/campaign_markers_1004f.json. Local only; preserve all earlier work.

October 4 connected campaign landscape: [Large regions over one authored continent](docs/CAMPAIGN_LANDSCAPE_1004E.md). Mike approved the island scheme and requested terrain underneath. New connected eight-biome continent, eight large stage regions, central city/Stage X, HQ coast with original HQ icon, cosmic Stage 9 portal and satellite islets. Original blue ocean, clouds, flags, locks, typed briefing and progression preserved. Arrival overview then region focus; hovered/selected landmarks lift above anchored terrain. Horizontal D-pad path reaches every stage; Stage X/bonus cinematics share updated positions and camera framing. 7,130 full-suite assertions, exit 0; 23 final native Chromium checks and 12 live review checks, zero browser errors. Earlier incorrect hook name caught and fixed in Chromium. Review _shots/campaign_landscape_1004e/review.html; QA docs/qa/campaign_landscape_1004e.json. Local only; preserve prior work.

October 4 password shortcuts: [All thirteen stage and encounter codes](docs/PASSWORD_ROUTES_1004D.md). Added HARR6 / REBEL6 for direct Stage 6 fights; XHARR / XREBEL remain Stage X rematches. Skip normal opening and waves, retain encounter introductions and four allies; normal TURB still starts the full mission. Shortcut state clears on consumption and ordinary passwords; campaign X resets the Stage 6 flag. 7,118 full-suite assertions, exit 0; 36 native Chromium checks, zero page/console errors. QA docs/qa/password_routes_1004d.json; screenshots _shots/password_routes_1004d. Local only; preserve all prior work.

October 4 Rebel arsenal update: [Personal ability boxes, attached HP and survivor counter-scan](docs/REBEL_ARSENAL_1004C.md). All five baseline guns; Voss warned turbo rams + retained pink Fusion, Rook .50-cal slugs, Jace actual red/orange helix nova with eight mini balls, Nyx tracing cloak/hidden HP and broken missile locks, Kaia anchored alternating teal/black rockets. Generated five boxes/icons and 24 FX cells, true authored palette swaps; enemy ability boxes are collectible and shootable. Friendly five-ship ability badges restored through the icon atlas. Living scan priority Kaia -> Nyx -> Jace -> Rook -> Voss with Rook/Voss correction. 7,089 full-suite assertions, exit 0; 32 native and 25 playable review checks, zero browser errors. Review _shots/rebel_arsenal_1004c/review.html; practice blocks campaign writes. Local only; preserve all prior work.

October 4 hit-frame/palette repair: [Stage 6–8 white flashes and authored stealth paint](docs/FLASH_PALETTE_1004.md). Restored red/green Stage 6 bomber fighters from the approved blue source sheets in place of a recolored Harrier boss hull; verified unchanged metal, outlines, ordnance and alpha. Repaired white frames in the shared Stage 8 fleet atlas and late boss/modular render paths. 47 Chromium pixel and damage checks plus the Stage 6 stealth-flight probe pass with zero page errors; the full suite has 7,053 assertions, exit 0. Review `_shots/flash_palette_1004/review.html`. Local and uncommitted; preserve prior work.

October 4 follow-up: [Stage 6 / 8 teams, routes, portal and final combat](docs/CAMPAIGN_FOCUS_1004B.md). Removed the second ally split; five-versus-five roster, stronger staggered Rebel specials and living-pilot-only bars. The unchosen encounter travels to central Stage X and persists. Live Warden exit hands off directly to Stage 8 while retaining earned results. Stage 6 Prism, Stage 8 Dark Matter. Rotated the three finale tracks; new finalform.wav converted to MP3 for Dracula and all mimics. Independent Dracula hands/pull; twelve generated knight pose components with measured joints, actual Hammer timing and visible thrown sword/gun/spell/ground hazards. 7,053 full-suite assertions, exit 0; 37 native Chromium checks, zero errors. First suite run had two obsolete element expectations, corrected. Review `_shots/campaign_focus_1004b/review.html`; practice blocks save writes. Latest 15:15 recording sampled across its entire timeline. Local only, no commit/push; preserve all earlier work.

October 4 recording repairs: [61:29 timeline audit and repair evidence](docs/GAMEPLAY_AUDIT_1004.md). Finite Stage 4 shield, Forge Up/global-unlock fixes, stronger orbs and Stage 3/4 attacks, guaranteed Hammer 8%→38% reserve, in-engine modular death and distant Earth homecoming. Five-versus-five Rebels keep all HP readouts and whole-hull burning deaths with large shocked portraits fading white. Approved red/green stealth bombers and consistent blue ace art; Stage 6 map return. Stage 8 donor forms now execute real campaign controllers with persistent HP/modules and stronger alien attacks. Generated connected biome islands/central city, hover lift and arrival zoom. Passwords: `RIFT9`, `XHARR`, `XREBEL`; both X routes play LevelX. 7,038 full-suite assertions, exit 0; six native Chromium probe reports with zero errors. Initial four obsolete Forge expectations corrected and documented. Review `_shots/gameplay_audit_1004/review.html`; QA `docs/qa/gameplay_repair_1004.json`. Video sampled every two seconds across its entire timeline; not a full audio review or human campaign clear. Local only, no commit/push; preserve prior work.

October 4 Rebel expansion: [Five personal weapons, Gang Mode and Decker's experimental team cloak](docs/REBEL_GANG_1004.md). Voss pink Fusion + asterisk, Kaia upgraded Falva roller, Rook heavy guns, Nyx/Jace stealth. Three of five at half HP trigger colored charge and missile/turbo/helper upgrades. Live, protected eight-beat rescue scene, original multi-Retina counter-scan, generated wave/swirl/reveal, complete hulls and no rebel shields. 7,022 full-suite assertions and 31 native Chromium checks pass; zero browser errors. Review `_shots/rebel_gang_1004/review.html`; source `assets/rebel_gang_1004.js`; QA `docs/qa/rebel_gang_1004.json`. Local only; preserve all prior work.

October 3 finale correction: [Three outer encounters, Dracula-only transformations, whole rebels and live protected dialogue](docs/FINALE_STRUCTURE_1003J.md). Normal drone arrival/mutation → mutated-drone fight → ghost fight → Dracula with eight persistent modular lives. One gauge fills eight times only on Dracula; actual active HP/color and broken weapons persist. Source-specific attacks, initialized HP budgets and single final reward verified. Rebel ships stay whole under damage, all shields removed; Stage 6 dialogue keeps flight/scrolling live while remaining timed and protected. 6,993 full-suite passes and 106 native checks; zero browser errors. Review `_shots/finale_structure_1003j/review.html`, evidence `docs/qa/finale_structure_1003j.json`. Local only; preserve all prior dirty work.

October 3 combat feedback: [Modular Stage 2 Reaver, generated boss beams/muzzles and full sound pass](docs/COMBAT_REAVER_AUDIO_1003I.md). Six articulated/destructible Reaver parts share live shot/Retina/hardpoint geometry. Six beam colors with three frames each and matching muzzles cover boss/miniboss laser renderers, including deployed Warhive taper. Twenty generated/mastered sound families cover missing attacks, impacts, targeting, teleports, code breakage, Stage 2 firewalls, Fusion and Cole VI/VII; silent Cyclone/Turbine paths fixed. 6,967 assertions and 260 native Chromium checks pass, including actual mixer playback of every new cue and all eight finale forms; zero browser errors. Review `_shots/combat_1003i/review.html`, portable evidence `docs/qa/combat_1003i.json`. Local only; no commit/push. Preserve prior dirty work.

October 3 Stage 6 and Hammer homecoming: [Protected dialogue, rebel portraits/music and orbital victory](docs/STAGE6_HAMMER_HOMECOMING_1003H.md). Approved stealth palettes cover all Stage 6 bombers; Cole/rebel introductions are timed and block combat. Complete rebel frames and five generated portrait boxes; every rebel fight uses Stage X music. Actual Hammer portrait and 25% less Furious chromium armor. Generated current-Furyship ending includes complete destruction, a static six-second fade to monochrome, crew welcome and shrinking Earth descent. 6,958 assertions, 34 native checks, 13 Stage X checks and Hammer arrival regression pass; zero browser errors. Review `_shots/feedback_1003h/review.html`; portable evidence `docs/qa/feedback_1003h.json`. Local only; preserve prior dirty work.

October 3 music organization: [Assigned independent miniboss tracks and final boss form 2; consolidated named music](docs/MUSIC_ORGANIZATION_1003.md). All 51 files live in assets/game/music with LevelN/LevelNmb/LevelNb naming and preserved hashes. Native warning gates, form transitions and audio decoding pass. Catalog/README retain original names. Local only.

October 3 music naming: active Stage 2/3 miniboss tracks renamed to miniboss2_magma_ward.mp3 and miniboss3_frost_cruiser.mp3; removed misleading unused2/unused_fire/unused_fire2 aliases. Audio bytes unchanged. Eleven numbered unused tracks remain archived.

October 3 campaign UI: [Blank typed mission panels, relocated Theater Progression and stable Lizzie portraits](docs/MAP_BRIEFING_LIZZIE_1003G.md). Progression now sits above the briefing on the game canvas. Generated blank frame, centered authored fonts and per-selection typewriter include Stage 9/Stage X. Lizzie keeps original character pixels in a complete fixed generated bezel; only the mouth changes while talking. Narrow layout preserves aspect and one prompt row. 6,952 full-suite assertions, 25 native checks and existing campaign regression pass, zero browser errors in completed passes. Review `_shots/map_briefing_1003g/review.html`. Local only; preserve prior dirty work.

October 3 Herald and enemy warnings: [Restored modular Herald and original warnings for every Level 7/8 mutant and alien](docs/HERALD_WARNINGS_1003F.md). Mike explicitly restored Herald of Death and authorized higher-quality modular regeneration. Six generated components, destructible wings/cannons, skull weak point, matching shot/Retina/contact geometry, original warnings, native death and normal stage resume. Fixed missing emitter ownership and original warning preloading for all affected enemies. 6,952 full-suite assertions and 65 native Chromium checks pass; zero browser errors. Review with engine replay and playable miniboss: `_shots/herald_1003f/review.html`. Local only; preserve prior dirty work.

October 3 Stage X music and original warnings: [Gasline and restored warning/Retina visuals](docs/GASLINE_ORIGINAL_WARNINGS_1003E.md). Complete 88.36-second stereo Gasline converted to 256 kbps MP3 and registered as the dedicated Stage X looping score; normal Stage 6 music remains separate. Stage 8 now uses original boss FOV/alert art, ground Retinas and ordinary-enemy lane bands. 6,917 assertions and 13 native Chromium checks pass, including actual deployed music playback and audible waveform capture. Review `_shots/original_warnings_1003e/review.html`. Local only; preserve earlier dirty work.

October 3 code wall correction: [chrome rows, red shield and reconstruction scan](docs/CODEWALL_1003D.md). Generated horizontal blue/chrome rows alternate left/right and keep moving under separate impact flashes. New binary-chip shatter replaces crystal bursts; knight projects a red kite barrier from his modular shield. Shared growth/rotation geometry handles bullets and Retina, including pre-acquired locks. Vertical reconstruction replaces spherical form transitions. 6,917 assertions + 147 native Chromium checks pass, zero browser errors. Actual-engine review `_shots/codewall_1003d/review.html`. Local only; preserve earlier dirty work.

October 3 modular finale correction: [all forms modular, head-only knight and one refilling gauge](docs/FINALE_MODULAR_1003C.md). Mike explicitly superseded the Stage 8 whole-plate restriction. All eight forms now use independent authored components, live weapon muzzle/hit/Retina geometry, recoil and breakage; knight has separate corrected head, arms, sword/shield and generated power-up FX. One boss housing fills eight successive times and then follows active-form HP/color. 6,893 full-suite assertions and 122 native Chromium checks pass, zero browser errors; actual engine replay in `_shots/finale_modular_1003c/review.html`. Local only; preserve earlier dirty work.

October 3 late-stage primary and eight-life finale: [chainguns and alien boss progression](docs/FINALE_PRIMARY_1003B.md). All nine pilots default to anchored chainguns from Stage 6, including password/old-save entry; explicit MG choice survives saves. Remaining Stage 7 canisters/mines now use selected mutants. Eight independent Stage 8 identities with stacked colored HP, new whole Furnace/Cryo/Storm/Harrier/Warden reels, host arm modules, gravity/orbits, committed laser warnings and chained knight jumps/slashes. Native finale 99 checks and existing mutant regression 76 pass with no browser errors; host/knight video in `_shots/finale_1003b/review.html`. Local, no new commit/push; preserve the earlier integrated work. See linked notes for full-suite evidence and initial fixes.

October 3 GitHub + Monster Mutator integration: [downloaded build and selected enemies](docs/GITHUB_MUTATOR_1003.md). Fetched Claude branch `d69cffa4`; imported its inspected delta while preserving local work (HEAD remains `938d1079`, no commit/push). Independently added October 2 layers coexist under distinct names. Seven selected final enemy revisions now replace existing Stage 7/8 slots; Rifle Locust, Hexpyre and Hellhugger have animated/destructible modules. Full Hammer arrival keeps the trap taunt and completes the opening jump before Chromium activation. 6,554 assertions pass; native roster 76, Stage 8 42, HAMA 14 plus stealth/Fusion/full-arrival probes pass with no browser errors. Initial failed runs and fixes are documented. Not campaign clears or final balance. Review: `_shots/mutator_gameplay_1003/review.html`.

October 3 local Stage 8 pass: [Code knight, alien roster and shield shatter](docs/STAGE8_CODE_KNIGHT_1003.md). Generated sword/shield/jump/follow-up poses, full-body binary wall, code teleport/transformation, three upright orbital aliens, committed FOV/Retina lasers, and all-direction impact/shatter fragments. 6,392 assertions and 42 real Chromium checks pass, zero browser errors. Controlled fixtures are not campaign wins or final balance certification. Source art/prompts and portable evidence preserved; no game.js edit, commit or push.

October 2 GitHub upload prepared: campaign feedback and approved hooks-only HAMA audio accompany the downloaded d19c9666 build. Original voice recordings stay local and are excluded from this upload; remote publication awaits confirmation. Verification: 6,287 passing assertions, 118 campaign-feedback Chromium checks, zero browser errors; earlier HAMA playback checks are documented separately. Prior local/uncommitted labels below are historical checkpoints.

October 2 local campaign feedback: [Campaign repairs and straight enemy hulls](docs/FEEDBACK_1002.md). Generated Frost Cruiser/fire jet/Hammer parts, corrected Freezer and dam pacing, Level 2 ordnance/crates, Level 3 loadout/attacks, Level 4 lightning/helper/ram behavior, regular Hammer moves and unique death, and straight-facing Level 7/8 enemies with committed attacks. 6,287 assertions and 118 real Chromium checks pass; no page/console errors. Controlled fixtures are not campaign wins or verified final balance. Optional new modular sewer roster remains a follow-up. Local and uncommitted.

October 2 downloaded build: [GitHub build integration](docs/GITHUB_DOWNLOAD_1002.md). Local main is now `d19c9666`, downloaded from `claude/epic-clarke-rtfnuk`; local hooks-only HAMA work preserved. 6,247 assertions pass, plus Chromium HAMA and Stage 2/9 launch checks. No new commit or push.

Latest local audio pass: [HAMA — hooks and OH chants only](docs/HAMA_VOCALS_1001.md). Mike requested only the recorded hook and OH chants; removed all verses, spoken lines and their captions. Deep robotic processing retained. Revision 3 is active; original takes preserved. 6,203 assertions and 14 Chromium checks pass. Local and uncommitted.

October 1 GitHub upload: the dialogue/elemental feedback and encounter-feedback passes below are included in this publishing batch. Validation: 6,188 passing assertions, zero errors, plus the recorded native browser/audio checks. Earlier local/uncommitted labels below describe historical checkpoints. Temporary videos remain in ignored `_shots/`; portable evidence and reproduction probes are included.

Latest local encounter pass: [October 1 encounter feedback](docs/ENCOUNTER_FEEDBACK_1001.md). Stage 8 health/audio/warnings/performance, Stage 3 cold ordnance and paired turret beams, solo Stage 4 miniboss/new tanks, shorter aggressive Stage 5/6 bombers, Hammer rage recovery, northbound Fury departures, Furious Warden pressure, and generated Spreadfire animation reels. Full suite: 6,188 passes, zero failures; native combat/audio/render checks and three fixture videos. Local and uncommitted. Fixtures are not campaign clears or verified final balance.

Latest local bugfix: [October 1 dialogue and elemental feedback](docs/FEEDBACK_1001.md). Centered dialogue portraits and fitted text, regenerated eight-frame data wall, blue/red opposing-element critical flashes and +50% damage. Full suite: 6,129 passes, zero failures; focused Chromium and 33 cinematic checks pass. Local and uncommitted.

Latest campaign work: [Expanded campaign world](docs/CAMPAIGN_WORLD_0930.md), including the cyan binary-row East Coast barrier. Fury HQ north of Stage 1, central battleground, wider island spacing, northern portal/coast, eastern ruins, offshore islands, locked East Coast USA sector with four fixed-position cyan binary-row poses and a ragged transparent ocean edge, and fixed horizontal map ships. Latest native map/animation checks pass; prior full-suite baseline is 6,121 assertions with zero errors. Included in the October 1 publishing batch.

Latest local Stage 8 work: [Three-form finale and portable rotations](docs/REALM_ROTATION_PASS_0930.md). Generated destructible code walls/shields, three encounter lives, portal reunion, corrected steering and portable rotation pages. Full suite and native combat checks pass. Local and uncommitted; preserve prior work.

Latest local internal polish: [September 30 cinematic polish](docs/CINEMATIC_POLISH_0930.md). Portal leap, uniform storm lighting, Harrier beam rendering/collision, dam capture bookmark, and native checks are complete locally. No trailer reshoot or push yet. Preserve the earlier uncommitted work below.

Latest local cinematic work: [September 30 cinematic director pass](docs/CINEMATIC_PASS_0930.md). New mission bridges, nine pilot upgrade conversations, Cronos, Harrier/Rebel/Stage X dialogue, art and scene review are local and uncommitted. Preserve the repair pass below as well.

Current local work: [September 30 repair/art pass](docs/REPAIR_PASS_0930.md). The pass is uncommitted and includes corrected Fusion icons, armor/weapon wiring, encounter assets, and focused verification. Preserve it before pulling or merging.

# Bullets of Fury

**Latest Opus passover: [docs/PASSOVER_OPUS_0928.md](docs/PASSOVER_OPUS_0928.md).**
Read its September 28 baseline and remaining-work priorities before relying on historical
drop notes. The complete repair upload includes native source/release evidence and a full
suite ending in **0 errors**. The engine cautions below still apply.

An HTML5 canvas vertical shoot-em-up. Nine stages, nine pilots, hand-authored pixel art
throughout. **Mike (ColeForge) owns every creative and design decision.** Claude implements.

---

## Read this first

Three rules matter more than anything else in this file.

**1. Filenames lie. Render the art before you trust it.**
This has cost real days. `slatejet` is the debris library, not jets. `nxp_smoke` is an explosion.
`nqm_vent` is a mechanical vent port. `nx_smoke` has cross-frame bleed from a bad slice. When you
need to know what a family is, resolve a **mid-reel** frame and look at it — frame 0 of an effect
is usually a 4px spark, and a family name with no index returns nothing at all.
`assets/data/ART_TAXONOMY.json` exists solely because of this and is the source of truth.

**2. A green suite proves state, not pixels.**
`_BUILD_SOURCE/test_fl.js` has ~2,400 assertions and has been green through: jets that never
fired, a muzzle flash drawing on an invisible frame, a stats screen misaligned by half a row, and
stage 1 spawning retired enemy types for weeks. **`_BUILD_SOURCE/shoot.py` is the answer** — real
Chromium, real index.html, pixels read off the canvas. If a change cannot be seen there, it is not
verified.

**3. `0 failures` can mean a crash.**
Always check the assertion COUNT and that the run reaches the `FALVA/LIZZIE BUILD OK` banner. A
syntax error mid-suite reports zero failures and looks like a pass.

---

## Layout

```
assets/game.js        the whole game — large, single file
assets/manifest.js    9 namespaces: BOF BOFA BOFFI BOFPI BOFQL BOFRS BOFTK BOFTM BOFX
assets/game/atlas/    NAMED sheets since 0903 (en_s1, boss_s6, player_weapons, fx_weather_0 ...); most art is a CELL
assets/data/          ART_TAXONOMY.json, STAGE1_ROSTER_SPEC.json, thruster_mounts.json
_BUILD_SOURCE/        test_fl.js, shoot.py, verify_atlas_0806z.js, one-off art scripts
docs/                 76 passovers, one per drop, newest last
```

## Commands

```bash
node --check assets/game.js                  # always, after any edit
node _BUILD_SOURCE/test_fl.js                # the suite. ~10 min. check the COUNT.
node _BUILD_SOURCE/verify_atlas_0806z.js     # every cell resolves, 20 screens, 8 stages

python3 _BUILD_SOURCE/shoot.py --state PILOT --pilot cole
python3 _BUILD_SOURCE/shoot.py --state PLAY --stage 1 --seconds 20 --fps 4 --gif
python3 _BUILD_SOURCE/shoot.py --script scenario.js --warm 300
```

`shoot.py` needs `pip install playwright && playwright install chromium`.

---

## How this codebase bites

These are not hypotheticals. Each cost a debugging session.

**Find the branch that OWNS the object.** `spawnEnemy` has several exits and a
`switch(type)` that overwrites earlier assignments. Setting `base.art` at the top does nothing —
it must go in the switch. Three attempts were burned learning this.

**`if(base.art===undefined){` in `spawnEnemy` is never closed.** Its body is comment blocks and
then top-level declarations, so the function swallows everything after it. Brace-matching and
line-bounding both give wrong answers. Bound by the next top-level `function`.

**A key does not own its file.** ~750 cells are aliased. Check before deleting.

**`e.art` is a NAME, not a cell key.** `drawNewEnemyArt` does `ENEMY_ART[e.art]` and then builds
`base+'_'+enemyArtState(e)` — idle/fire/death/wreck. Hand it a raw cell key and the lookup misses,
it returns false, and the unit falls through to legacy rigs: it spawns, moves, shoots, collides,
and draws **nothing**. `ENEMY_ART_FOOT` (2.15) already compensates for uniform-canvas margin, so a
trimmed rect needs `_foot=1` or it draws 2.15× too big.

**`XART.get(k)` RETURNS A CANVAS, NOT AN Image — SO IT HAS NO `.src`.** A probe that identifies a
blit by matching `im.src` measures **zero** on working code. This has now cost two round trips in
one session (the Chaos Harrier's beam, then the stage-6 carrier's whole attack layer), each time
reading as "the draw never runs" when the draw was running perfectly. Identify a blit by wrapping
`XART.get` and recording the KEY asked for, or by the image's dimensions — never by `src`.

⚠ **AND `ctx` CARRIES ITS OWN `drawImage`, SO PATCHING `CanvasRenderingContext2D.prototype` TRAPS
NOTHING (0905h).** Measured: `hasOwnProperty(ctx,'drawImage')` is **true**. A prototype trap on a
draw that is provably running returns **0 blits** and reads as "the draw never happens" — the same
false negative as the `.src` trap, one level down. Wrap `ctx.drawImage` itself. Doing that turned
0 blits into 26, with the transform (`getTransform()` → scale 2, tx −200) that converts the world
coords to canvas coords and proves where the thing actually landed.
⚠ **AND `XART.get` DOES NOT RETURN A STABLE OBJECT** — an identity trap (`img===XART.get(k)`) also
catches nothing. Match on `img.width/height` against the CELL size instead.
⚠ **A KEY-COUNTING PROBE IS NOT A PIXEL PROBE.** "The draw asked for `nwarn_yield` 30 times" was
true while the sign was painted over by the boss hull every frame. Three green probes in a row on
one invisible sprite; only the screenshot found it. **Occlusion is not off-screen and is not a
missing draw — and no state check can tell the three apart.**

**A FAMILY REFERENCED BY NAME IS NOT A FAMILY THAT EXISTS, AND THE GUARDS HIDE IT.** 16 `s6mb_*`
families — the Doomsday Carrier's entire muzzle/tracer/bomb/deflect layer — were written into
game.js and **none were registered in the manifest**. Every draw resolved to nothing for as long as
the code existed, silently, because `XART.rdy()` guards turn a missing family into a quiet frame
rather than an error. The fight ran; the art was simply absent. **When a boss looks plain, grep its
art prefix against the MANIFEST, not just against game.js.**

**`XART.rdy(k)` returns false on its FIRST call** — that call is what starts the lazy load. Every
one-shot readiness check reads false and looks like missing art. Poll it.

**A DRAW THAT THROWS IS SWALLOWED, SO THE GAME LOOKS FINE AND THE SCREEN STOPS ADVANCING.**
Every state draw runs under a try/catch that logs `draw error in state <s>` and moves on. So a
ReferenceError in a draw costs no crash, no visible failure and no dropped frames — the game
holds 60fps while the thing it was drawing simply never appears, and whatever sequence that
drawing drives never finishes. This is what stopped pilot select dead (0902a): `drawCommWindow`
read `_dialogueReady`, a const belonging to `drawArcadeBanner`, and threw **3,379 times** without
one symptom a state check could see. **Read the CONSOLE, not just the state.** A probe that
watches `pageerror` plus `console.error` finds this class in one pass; nothing else does.

**The player never fires in `shoot.py`.** Firing needs an input tap the harness does not simulate,
so `pBullets` stays empty and any weapon FX measures as dead. A test must call `pShoot()` itself.
`_BUILD_SOURCE/probe_weapons.py` is that test — it drives `pShoot()` directly and asserts on what
lands in `pBullets`, for all nine primaries plus Decker's shotgun and Lizzie's mount.

**A WORLD coordinate drawn into SCREEN space with no camera. This has now bitten THREE times:**
the launch seam (0810a), the outbound routes (0810c) and the level-1 opening's ship (0810e). On an
800-wide stage it is a silent 160px sideways jump. `drawWorld` applies `translate(-camX)` and every
cinematic that draws `player.x`, `o.px` or a master must do the same. A source assertion now
enforces it — deliberately in SOURCE, because the behavioural check is what got fooled:
`probe_seam.py` had been COMPUTING the ship's x as `player.x - camX` instead of recording what was
drawn, so it asserted the fix it was meant to test and called a 160px offset clean. **A probe that
recomputes the thing under test cannot find the bug.** Record what the game actually drew.

**`pShoot` is a chain of early returns, and a weapon that claims the trigger silences everyone.**
`sonicFire` → `dkFire` → Lizzie's mount → the primary, each returning on a claim. `dkFire` returns
true *while reloading* — deliberately, it is what makes the shotgun a shotgun — so any pilot-gate
that is missing there costs another pilot their entire weapon. This is not hypothetical: it cost
Lizzie her turret completely (0810b). When a weapon "does nothing", look UP the chain first.

**State declared inside `spawnEnemy`'s unclosed `if` is re-initialised on every spawn.** A `let`
there is not module state — each wave spawn gives you a fresh one. Anything that must persist
belongs with the pools at the top of the file.

**`_selfPat` gates whether a pattern survives.** A unit not listed there has its pattern
overwritten by a later block. Drive it from a table, never hand-list.

**Assertions can defend a bug.** One required `ship_<pilot>_t` under a comment calling it "the
flameless airframe" — it is the flame-BAKED one. Another pinned the exact stats-screen coordinates
Mike had asked to be replaced. When an assertion fails after a deliberate change, read it before
fixing the code.

**A flat tint destroys the glyph, and it looked like a font bug for three drops.** `ENTER`
rendered as `BNTBR`. The glyph map is correct (A→g00 … E→g04), both atlases hold a clean `E`, and
the slice rects match the true column runs exactly — all three were checked and all three were
innocent. Every letter in this face is a bright face drawn over its own **opaque** dark drop
shadow, and `drawFrameTinted` flooded the cell with `source-atop`, repainting the shadow the same
colour as the face. The E's arm gaps ARE shadow, so they filled in and it became a solid block.
Now `'color'` — source hue/sat, destination luminosity, then `destination-in` to re-mask. This is
what "palette/luminance swaps, not overlays" means; the rule is load-bearing, not taste. **When
text looks wrong, render it tinted AND untinted before touching the map or the atlas** — that one
comparison would have ended it immediately.

**`shoot.py --warm N` is a single synchronous burst.** It never yields, so lazily-loaded art never
arrives no matter how high N goes — 1400 warm frames still showed a black screen where 200 warm
plus `--seconds 2 --fps 3` showed the scene. Each screenshot is a separate `evaluate`, and *that*
boundary is what lets the network run. Use `--seconds/--fps` whenever the shot needs art the state
loads on entry.

⚠ **AND THE SAME IS TRUE OF ANY LOOP OF `pg.evaluate(sh.STEP, n)` — IT COST THREE WRONG VERDICTS IN
ONE DAY (0905).** `STEP` advances a synthetic clock inside one tight JS loop, so fifty-eight
simulated seconds finish in milliseconds of wall time and nothing decodes. Measured on the stage-9
roster, which is cells of one atlas (`BOFX.cells['ns9e_wskim_idle']` → `['en_s9',1490,2120,…]`):
`en_s9.png` sat at `naturalWidth 0` with **zero network requests** for an entire run, `XART.rdy`
false on all eight units — then true after a **1.5-second real wait**. A probe that did not wait
reported nine perfectly good units as "NOT DRAWN". So: touch the keys, `wait_for_function` on
`rdy`, *then* step, and step in chunks with a real pause between them so anything requested
mid-run can still decode.

⚠ **Wrapping matters when you build that wait: `READY + '() >= 0.9'` produces `() => {…}() >= 0.9`,
a SyntaxError.** It throws instantly, the wait silently never happens, and the first sprite you
test draws against an undecoded atlas. Use `'(' + READY + ')()'`.

⚠ **A DECODE RACE IS NOT ONLY A HARNESS PROBLEM — IT IS A REAL RENDERING BUG CLASS.** Chasing the
above found `drawS9Void` answering `return false` while its reel decoded, which handed every
Velocity Void hull to the generic path, where `art` was still the spawn default `tankA` →
`tnkG_g2`, **a green ground tank in deep space**. Not a cold-boot curiosity: `tnkG_g2` is on
`en_shared`, already decoded from stages 1/4/5, while the stage-9 plates are loose per-unit PNGs
arriving on stage-9 entry — so the wrong sprite is ready exactly when the right one is not. That is
Mike's "you still have tanks and weird enemies on stage 9", which 0904r had answered by deleting
two tank-*shaped* units. **When a draw helper declines a frame, check what picks it up.**

---

## Standing creative rules

- Never create placeholder or procedural sprites. Search the existing art first. If unsure which
  fits, render candidates and ask.
- Purple halos are **converted to a black edge**, never deleted.
- Palette/luminance swaps, not overlays. Ordnance keeps its authored colour through a camo swap.
- Every enemy gets: shock ring (fast), debris, white flash, smoke. Tanks and jets also get a smoke
  ring (mid-speed growth).
- One thruster system. `nthp_<pilot>_0..3`, mounted per `assets/data/thruster_mounts.json`.
  The flame-baked `ship_*_t` variants are deleted; never reintroduce them.
- No propellered enemies except the helicopter boss.
- **NO BOSS SPLITS. AT ALL.** (Mike, 2026-08-22, asked directly and answered flatly.) A boss is
  ONE authored plate, drawn whole, with damaged/critical swapped in as STATES — never pieces
  coming off, never sections with their own hitboxes. This is the second time he has ruled it:
  0813z already routed stage 4 off the sectional rig on *"do not split him or seperate him"*.
  The Raiden II battleships are not a licence to revisit it — that comparison is exactly what
  prompted the question, and the answer was no.
  ⚠ **THE SECTIONAL RIG STAYS ON DISK AND STAYS UNUSED BY BOSSES.** `mechInit` is still called
  by `glacierrail` and `mbw4`, which are SUB-BOSSES, and by `magmacolossus`/`cryobehemoth`,
  which he scrapped in 0810q. Leave those; deleting the rig is not what he asked for.
  ⚠ **AND DO NOT MISTAKE THESE FOR SPLITS:** the stage-6 carrier's L/R bays are HIS OWN
  mechanic (bays immune to ordinary fire, damaged only by deflected warheads — the note at
  `CARRIER_BAY` records it as built *exactly as asked*), and the quad-laser miniboss's four
  cannons ship that way in the authored pack. Neither is a boss coming apart. Ripping them out
  in the name of this rule would delete work he specifically wanted.
  ⚠ **ONE NAMED EXCEPTION: THE FURNACE TYRANT'S HEAD (Mike, 0912, asked directly: "Keep it as
  approved").** The stage-2 Furnace encounter he approved detaches its head for a final phase that
  flies alone. That is his authored design for THAT boss only - it is not a licence for any other
  boss to come apart, and the rule above stands everywhere else.
  ⚠ **ADDITIONAL NAMED EXCEPTION, MIKE OCTOBER18:** PixelLab modular replacements
  for Stage8 phases1–3 are explicitly requested. Phase3 has its main form plus
  exactly Hammerboss, helicopter, Harrier and volcano transformations. The
  exception applies to that Stage8 encounter, not other campaign bosses.
- **THE PLAYER DEATH IS A SPIN-OUT, AND THIS IS A HEADER RULE THAT NEVER CHANGES.**
  Mike, 2026-09-07, giving it that status in the same breath as the spec:
  *"when we get hit, we spin while explosions anchor and fire anchor on us and animate as we spin
  about 540-900 degrees and -crash- and die. secondly, when this occurs, we get a shock ring and
  explosions used as part of the players blow up. this is a header rule that should never
  changed."*
  So the sequence is fixed: **hit → spin 540-900° with the explosions and the fire ANCHORED to the
  ship and animating as it turns → crash → shock ring + explosions as the blow-up.**
  ⚠ **ANCHORED is the load-bearing word.** The pre-0907 death fired seven `explode()` calls at
  fixed world points around where the player happened to be, so they stayed behind while the ship
  kept moving — a puff of smoke the ship flies out of, not a burning aircraft. The FX must ride the
  player's own position every frame, for as long as the spin lasts.
  ⚠ **AND THE SHOCK RING BELONGS TO THE CRASH, NOT TO THE HIT.** `fxBurst(...rings:2)` used to fire
  the instant the player was struck, which spends the biggest beat of the death on its first frame
  and leaves the spin with nothing to land on.
  ⚠ **THE SPIN REEL IS ROW 3 OF THE THRUSTER PACK, AND IT IS THE ONE MANOEUVRE WHERE DERIVING BY
  ROTATION IS CORRECT.** A bank must never be made by rotating a sprite (0906y) and never by
  mirroring one (0907b) — but a spin-out IS an image-plane rotation, so a frame turned 45k° off the
  pilot's own level plate is exact and carries its direction for free. That is the licensed repair,
  and it is licensed HERE ONLY.
- Mike gives high-level direction. **Measure before changing** — pixel positions, frame sizes,
  mount offsets. Do not stop to ask; continue and fix. His approvals are direct: "Ding ding ding."

---

## Stage biomes are AUTHORED — do not "fix" them

Mike, 2026-08-17, asked directly about stages 1, 2 and 7: **"this is totally fine. I design the
stages this way."**

- **Stage 1 "RUMBLE IN THE JUNGLE"** opens on water and islands and becomes ORANGE DESERT for most
  of its length. Intended.
- **Stage 2 "IT'S HOT IN HERE"** is pale sand and tan rock nearly end to end, with only a couple of
  small lava vents. Intended — the heat builds, it is not a lava field.
- **Stage 7 "NOT ANOTHER SEWER LEVEL"** reads as green swamp with stone aqueducts. Intended.

A subtitle is not a promise about the whole stage. Do not repoint a master because the biome drifts
from the stage name — that is the design. **Stage 5 was different**: `storm800_rc2_master` was a
literal storm plate on a space stage, which Mike DID want changed. The test is whether the art is
wrong for the stage, not whether it matches the title.


## The atlas is repacked (2026-09-03) — read `docs/ATLAS_REPACK_0903.md` before touching a sheet

**A sheet index is a NAME.** `BOFX.cells` rows are `[sheet, x, y, w, h]`; the loader reads
`'nca_'+sheet`, so `['en_s1', …]` resolves through `img['nca_en_s1']` to `assets/game/atlas/en_s1.png`.
58 named sheets replace `nca_0..86`: enemies per stage, one sheet per live boss and miniboss,
enemy projectiles per stage, `player_weapons`, `pickups`, `fx_weather/explosions/misc/debris`,
terrain, UI by surface. **Only `nca_87/88/89` are still numbered** — the MG pack, indexed whole by
`P87_SHEET`. Boot download 134 → 102 MB; 271 MB of numbered sheets → 220 MB named (+ 23 MB of folded loose files deleted).
⚠ **2,345 keys in 51 families are QUARANTINED, not deleted** — `docs/ATLAS_QUARANTINE_0903.json`
holds every cell row and the commit (`0c964ee3`) they restore from. They are the retired mech /
sectional / megaboss rigs no `STAGES`/`SUBBOSS` kind can reach (spawnBoss is table-driven; `_SXMAP`
names only `magmacolossus`/`cryobehemoth`/`leviathan`) plus families nothing names in any quote
style, any manifest table, or either live-run audit. **The sectional packs, quad-laser, megaboss and
esB hulls are NOT quarantined** — they sit on `retired_rigs_0..2` (lazy, never at boot) because the
suite pins them and CLAUDE.md keeps the sectional rig on disk; Mike deletes them with one rule change.
**Check the SUITE for every family before quarantining it** — `nhxfi`/`nrbfi` are Falva's fade-in
frames Mike asked for, unreferenced by game.js, and section 184 crashed on them in the first pass. **Spawning a retired kind now builds the
GENERIC hull** — `mechInit` refuses without its art, so `boss._mech` is undefined. Section 86 read
`boss._mech.phase` and the throw killed the suite at 1,068 assertions with 0 failures printed
(rule 3, exactly). Guard on `boss._mech` before asking a rig anything.
⚠ **Sheet 79 was `stage1roster.png`, not `nca_79.png`.** Resolve a numeric sheet through its
`img['nca_N']` registration; a filename built from the index is wrong for one sheet in 90.
⚠ **`n6x_`/`nvl_`/`s1_`/`tk*` are built by code, not named by tables** (`'n6x_'+kind`,
`'nvl_'+art`, `JUNGLE_TANKS`/`STAGE4_TANKS`); the debris library is `ramp+type+chunk+'_r'+rot+'_'+tier`,
which no grep for a family prefix can see. A liveness scan that only checks quoted prefixes calls
all of them dead. `atlas_repack_0903.py` carries the exceptions; extend it, do not re-derive.
⚠ **`Page.screenshot` hangs on the transformed canvas** (shoot.py already says so at its capture);
use its `toDataURL` route. ⚠ **AND A PROBE THAT STEPS `loop()` WITHOUT `TRAP_RAF` SPAWNS A NEW LIVE
ANIMATION CHAIN EVERY FRAME** — the "renderer wedge" this file has blamed on long bursts. Measured:
frame cost climbs 0 → 26 ms over 600 frames on an EMPTY stage, same on the pre-repack tree, while a
CPU profile shows 3 ms of real work; with the trap the run is real-time. `pg.evaluate(sh.TRAP_RAF)`
before the first `STEP`, always. The stage-2 "wedge" of the continuous nine-stage harness was this. And **a quoted heredoc is not safe from the harness's shell** — a
backtick in a regex class broke a script write at line 117; keep backticks out of source that goes
through Bash, or use the Write tool.
⚠ **A MISSING GLYPH DREW A SPACE, AND THE STAGE-CARD ALPHABETS ARE NOT COMPLETE SETS (0903).**
Mike, with four shots of the pilot screen: *"remove these old fonts, replace with the better stage
fonts asap"* — one of them reads **CHOO E YOUR PILOT**. Juggernaut's font is stage 5, whose card
alphabet carries 44 glyphs and **no letter S**, and `stageText` pushed a blank on a miss: no error,
nothing in the state, eight of nine pilots fine. `msgText` has had the borrow since 0812j and
`stageText` never got it — the same fix applied to one of two twin functions. **The complete faces
(`stagefont1..9_v3.png`, 47 glyphs each) were deleted from disk on 0831 and their atlas cells
cleared on 0902 with nothing put in their place**; `_BUILD_SOURCE/build_stage_fonts_v3_0903.py`
recovers the pixels from git (`58252627^`, the last intact tree) and packs all nine into
`atlas/fonts_stage.png` at a 96px cap — measured against the largest `stageText` in the game (H=44
on a 2x backing store), not guessed; 128 cost 6.9 MB for headroom nobody uses. `stageText`,
`stageWidth` and `_tw` now all resolve through `stageGlyph`, so a borrowed glyph is measured at the
width it is drawn at. ⚠ **AND A SATURATED FACE CHANGES WHAT A TINT MEANS**: the heading's
`'#f2f5ff'` wash was tuned at 0.25 against muted card art, so the authored purple stage-5 face
turned the screen title purple over a gold card. `drawFrameTinted` composites in `'color'` and white
has no saturation to donate, so raising it DESATURATES rather than paints — 0.85 holds every pilot's
title neutral with the letterforms and metal intact (swept 0.25/0.55/0.85/1.00 across the three
colour extremes, `docs/proofs/fonts_v3_0903/_tintsweep.png`).
⚠ **THE GENERIC BACK HANDLER ATE THE REBIND KEY (0903).** `menuBackTick` runs before `drawOptions`
every frame and `Input.menuBack()` CONSUMES its tap, so with PRESS KEY lit the B button, backspace,
escape and k backed out to the title instead of binding — and drawOptions' own
`menuBack()&&!rebindAction` guard (0724dl) had been dead code the whole time. The handler now yields
while `rebindAction` is set and routes an OPTIONS back through `optCancel`. **A guard inside a
screen's draw cannot protect it from a handler that runs first**; check the dispatcher order.
Measured in real Chromium: `_BUILD_SOURCE/probe_optback_0903.py`.
⚠ **`ctx.shadowBlur` PER PROJECTILE IS THE FRAME COST, AND IT IS MEASURABLE.** The Magma Ward's
fireballs drew through `shadowBlur=10` under `'lighter'`, one save/restore each, ~32 a frame: **78 ms
a frame** in real Chromium (CPU profile, 77% in `magmaWardProjectileDraw`). Baking the glow once per
reel frame and size into a cached canvas gives the same pixels at **2.6 ms**. `drawBullets` still
sets `shadowBlur` in 46 places and `drawPowerups` in 15 — that is the next optimisation target, and
the profile (`scratchpad/miniprof.py`: CDP `Profiler`, attribute native time to the nearest game.js
frame) is how to find the owner in one run.
Verified: 5,549 cells pixel-identical old→new before the manifest moved; `verify_atlas_0806z.js`
all 5,698 cells resolve, eight stages 100 s each with 0 blank fallthroughs; title / mode / pilot
select / stage screens shot in real Chromium (`docs/proofs/atlas_repack_0903/`).

## 0905e — two traps worth more than the fixes

⚠ **A SHARED DRAW THAT CARRIES ONE STAGE'S COLOUR IS THE SAME BUG AS ONE FLAG DOING TWO JOBS.**
The red alert lane was written for the LAVA boss and lives in `l23BossBeamDraw`, which stage 3 also
uses — so the ice boss telegraphed its lasers in `#ff0000`. Over cyan at the lane's opening alpha
(0.19) red blends to BROWN; it did not read as a warning at all. `L23_ALERT` is keyed by family now.
**And the fix was the ALPHA, not the hue** — swept on the real field first: an ice-blue lane for the
ice boss vanishes into the ice, which is the same mistake one step over. An alert must contrast with
the FIELD, not match the beam, and it should mean the same thing on every stage. This is
`arenaLiquid` and `_bossRun` a third time: a constant standing in for a family.

⚠ **READ THE WHOLE RESOLUTION CHAIN BEFORE RECOLOURING A PROJECTILE.** `PROJ` maps `s3shard`→comet,
which defaults to the red palette, and stage 3's shards do look like fire on ice — but `PROJ` is a
registry classification, not the art: `_dedicated` sends any `s[1-9]` kind to its own FIRETYPES row,
and stage 3's rows carry `proc3` → `drawStage3Projectile`, authored silhouettes with a written
reason. I was one edit from overwriting a design decision with a "fix".

⚠ **A COMMENT SAYING A SYSTEM IS DEAD CAN BE OLDER THAN THE COMMIT THAT REVIVED IT.** The note above
`HQ_SCENES` said `PILOT_OPENINGS` was "kept as data and no longer played". 0904an put the openings
back and `hqTrigger('pre',1)` routes to them; the note was never updated, and believing it would
have meant skipping item 2 as dead code. **Check the caller, not the paragraph.**

⚠ **AN EFFECT DRAWN AT A UNIT'S OWN POSITION AT TWICE ITS SIZE DELETES THE UNIT.** The `ram` beat's
two airbursts were unconditional from t=0 and centred on the hostiles, so the enemies Juggernaut
rams were never once visible. Nothing errored; the beat just looked like two explosions and a hull.

## 0906 — six traps, and the one that made a boss unwinnable

⚠ **A BOSS'S HIT RECTANGLE CAN SWALLOW THE SHOT ITS OWN FIGHT DEPENDS ON.** This is the whole of
Mike's *"stage 6 boss - completely broken. Horribly broken."* The Doomsday Carrier's hit box is
**640x320 on a 680-wide world** — full width, top three quarters of the screen — and the
player-bullet loop collides with the BOSS about 200 lines before it reaches the omegawarhead
deflect. Measured, sweeping one warhead down the screen and firing a single round at it: deflection
was impossible at y 300/320/340/360/380 and worked only at 400/420. Above y≈390 the round was eaten
by the hull and, because Mike's own rule makes the bays immune to ordinary fire, did **nothing** —
`hitBoss` ran and HP did not move (7408 → 7408). Deflecting a warhead is the ONLY way to damage a
bay, so the fight was compressed into a ~50px band just above the player's own ship.
⚠ **AND THERE WAS A SECOND LAYER UNDERNEATH IT.** With the shield down, `carrierBayHit` consumed any
reflected round inside the shield ELLIPSE but not on a bay — and the ellipse (`rx=w*.57, ry=h*.69`,
reaching y≈386) is far bigger than the bay boxes (y 63..268). So even a successful deflect died for
nothing in the 118px band between them. Both fixed; `carrierBayHit` has exactly ONE caller, which is
what made the second fix safe to reason about.
⚠ **FOUND BY TRAPPING THE WRITE, AFTER THREE WRONG GUESSES** (the `_shootable` block above it, the
omega-bomb art not being registered, the bays' own hit test — all plausible, all wrong). A
`defineProperty` setter on `pb.dead` recording `new Error().stack` named `game.js:27874` in one run.

⚠ **AN 8-FRAME REEL IS NOT NECESSARILY AN ANIMATION OF WHAT ITS NAME SAYS.** Mike: *"chainguns on
helpers need to rotate 360 degrees to appear spinning."* `s4w_helper_dual_00..07` has
consecutive-frame silhouette IoU of **0.937–0.995** — one plate with a glow flicker, barrels dead
still in all eight. No cadence change could ever have fixed it. `s4w_final_chaingun_00..07` **is** a
real rotating gatling (min IoU 0.800), registered and warmed since the pack landed and **drawn by
nothing**. Rule 1's sibling: render the reel and measure frame-to-frame difference before believing
a family animates.
⚠ **AND ROTATING THE OBVIOUS THING WOULD HAVE BEEN WRONG** — the `dual` plate's barrels hang BELOW
its housing, so a true 360° turn points them at the sky for half the revolution while rounds still
leave downward, and it would have destroyed the 45° aim tell 0903r built at Mike's request.
⚠ **PLACE A SPRITE FROM THE PLATE, NOT FROM THE FIRING OFFSETS.** `stage4CoreTurretTip`'s
`(±36, +51)` is where ROUNDS leave; the drawn barrels measure at plate x-offset **±39**, **18 wide**,
muzzle on row **128** — and the fire point at row 131 is three rows *below the art*, so it cannot
place a sprite at all.

⚠ **A RECON'S NUMBERS CAN BE THE RIGHT MAGNITUDE ON THE WRONG FRAMES.** A `lizzie:1` addition to
`SHIP_BANK_FLIP` rested on a measurement that had her `pv0/pv1` pair reported as `pv3/pv4`. Re-measured
all nine pilots in one pass: the metric **reproduces all four existing entries** before touching the
disputed one (axel/decker/freezer/yuri +0.14…+0.28 on pv0/pv1, the other five −0.11…−0.35), and
lizzie belongs with the unflipped group. Retracted. **A metric that has not reproduced the
known-correct cases is not evidence about the unknown one.** Cole is likewise correctly absent even
though 0801dj's prose lists him among "FIVE PILOTS" — that +7.66 is a principal-axis ANGLE, a
different quantity.

⚠ **A COMMENT CAN DESCRIBE A CHANGE THE CODE NEVER RECEIVED.** `stage4WarfareWall` carried a nine-line
note saying the wall "FIRES MACHINE-GUN ROUNDS NOW" while the code still passed `'spread'` — and the
note had the two role names backwards on top of it. **And eight bare-LF lines had crept into this
CRLF file** (13824–13831, from the same edit), which defeats exact-match editing and shows as a
spurious diff. Audit line endings after any scripted edit, not just `node --check`.

⚠ **`spawnBoss(kind)` TAKES AN ARGUMENT.** Bare, it builds the generic hull with `kind: undefined`,
`name: ''` and no rig — which reads exactly like "this boss has no helpers". Same family as the
`spawnSubBoss__inner` note above.

⚠ **A PROBE THAT HAS ONLY EVER BEEN GREEN IS NOT EVIDENCE.** `probe_s5_scroll_0906.py` passed on the
fixed build, so `STAGE5_SPACE_CRUISE` was temporarily set to 0 and it was re-run: **39/39 stalled
samples**, then restored. It also carries stage 6 in-run as a known-good control.

⚠ **AN APPROVED-MAPPING TABLE DEFENDS THE SAMPLE, NOT THE REQUIREMENT.** test_fl's `_approved259`
sound ledger pinned `reviewed_shadow_orb_launch.wav` — the sample whose peak lands at **1.805 s** of
a 2.250 s file, which is Mike's "delayed" complaint. 0903q hit the identical thing on the
neighbouring line. Update the ledger with the reason; do not treat the failure as a regression.

⚠ **SUITE OUTPUT IS BLOCK-BUFFERED WHEN REDIRECTED**, so the last few `ok` lines are LOST when the run
throws. Do not infer from "the last printed assertion" where a crash happened — read the stack.

## 0906e — a size check scored nine wrong sprites as 9/9

⚠ **A BLIT'S SIZE CANNOT TELL YOU WHOSE ART IT IS.** The pilot-select probe matched 256x320 blits
inside the bay and reported all nine pilots green while the screen drew **`pose_axel_0` for every
one of them** — every pose cell is 256x320, so the size says "a pose" and never "whose". Underneath
it the probe was setting `pilotIdx`, **a variable nothing in the game reads** (it is `pilotIndex`,
and `drawPilot` overrides even that with `pilotFrom` while `pilotRot > 0.5`). Two faults, one green
result. Identify a blit by wrapping `XART.get` and recording the KEY — the route this file already
prescribes because `XART.get` returns a fresh canvas with no `.src` — and **assert that a state
change you made actually took**, rather than assuming the setter existed.

⚠ **`pose_<pilot>_0..5` EXISTS FOR ALL NINE PILOTS** — 54 cut, background-free standing figures on
`pilots_1` at 256x320. The first pilot-select rebuild fell back to a portrait bust for eight of them
because I searched for a `_body_` family and stopped when only Yuri had one. **Search for the THING,
not for the name you already picked.**
⚠ **AND YURI'S POSE SET IS ART MIKE REJECTED** ("I never liked how Yuri turned out"). Preferring
`yuri_body_0` by chain ORDER is not enough: it is a loose file, `XART.rdy` is false on its first
call, and the decode window falls through to the replaced character. `PS_POSE_STALE` excludes it.

⚠ **`pcStats` RETURNS THREE ROWS FOR MOST PILOTS AND FIVE FOR LIZZIE.** A fixed row pitch ran her
last bar past the panel and printed DEFENSE across the roster. Invisible on the eight pilots you
would check first; found by rendering all nine into one sheet. **Render the SET, not the complaint.**

⚠ **A SOURCE ASSERTION IS DEFEATED BY THE COMMENT THAT EXPLAINS THE FIX.** Section 277 checks the
`NO FIELD PHOTO` caption is gone via `drawPilot.toString()`, and the note inside `drawPilot` saying
why it went names it. This file already records the identical shape from 0810j. **Strip comments by
default in any `toString()` assertion**, not when you remember to.

⚠ **THE FLAME IMPORTER'S DESPILL IS FIRE-ONLY AND WILL DESTROY OTHER FAMILIES.** `despill_fire`
clamps blue to green — sound for fire, catastrophic for a cyan bolt (b>g by definition) and for a
purple one, whose colour is the magenta key's own signature. And key ink that survives the border
flood is **two different things**: enclosed background the flood could not reach (the cyan lance's
branching arms trap 9,528 px of it) and halo/spill. Separate them by distance from **the plate's own
background pixel** — measured, 28 blobs within 31 and 967 at 48+ — then punch the former and convert
the latter to a black edge. A rim-only halo rule moved 28 px and left 10,397.
⚠ **AND REPORT FRAME SIZE BEFORE IoU.** A low silhouette IoU means "crackle" (loop it) or "growth"
(drive it off the round's own clock); those want opposite treatment and the IoU alone cannot tell
them apart. The bead bolt's heights run 185/351/469/186 — a 61% spread, i.e. a sequence.

## 0906g — a costume is a RECT swap, and a missing glyph draws a space (again)

⚠ **TWENTY-FOUR SITES IN `game.js` BUILD A `'ship_'+pk` KEY** — hull, bank picker, roll reel, launch
cinematic, pilot card, roster thumbnail, allies, rivals, map icon. An alternate skin given its own
key family would mean teaching all twenty-four about costumes, and the one missed would show the
wrong aircraft on one surface with **nothing failing**. Repoint `BOFX.ships` and flush instead:
every path that exists now or later follows. `applyLizzieSkin` is the worked example.

⚠ **AND THE FLUSH IS THE LOAD-BEARING HALF.** `XART`'s `_shipCells` is filled on first use and
never re-read, so repointing alone changes the table and leaves every draw showing the plate it
already baked — state correct, pixels wrong. `X._flushShipCells(pred)` exists for that one reason.
**`lizzieSkinOn` cannot detect its absence**: the flag is set by the same function that does the
repoint, so it stays true with the flush deleted. Assert on `BOFX.ships`, or read the canvas XART
actually serves — never on the flag.

⚠ **LIZZIE'S B-42 WAS NEVER DELETED, AND THAT IS BECAUSE 0906b APPENDED.** All seventeen frames sat
in `bof_player_ships_barrel_rolls.png` unreferenced for three drops; the costume cost no art and no
atlas edit, only the rects from the manifest at `554dd4f2^`. The standing rule — *append a strip,
repoint the rects, pixels and manifest in ONE write* — is what made that possible. **Check the old
rects before assuming replaced art is gone.**

⚠ **▲ AND ▼ ARE NOT IN THE FONT, AND A MISSING GLYPH DRAWS A SPACE.** `25C0`/`25B6` (◀▶) are
mapped; `25B2`/`25BC` are not. A hint reading `B-42 BOMBER ▲▼ STOCK` would have rendered with two
blanks — the 0903 `CHOO E YOUR PILOT` bug from the punctuation side. **Check the glyph map before
using a symbol**, and prefer letters, which is what every other prompt on that screen already does.

⚠ **AND LIZZIE IS THE FIVE-STAT PILOT, SO SHE HAS THE LEAST ROOM ON HER CARD.** A hint placed under
the ship bay ran through her SPEED bar and ~38px off the panel. Any new element on the pilot card
should be checked against HER card first: the crowded case is the one that fails, and it is the only
card a Lizzie-only element appears on.

## 0906k — mirror symmetry cannot see which way a ship points

⚠ **MIRROR-LR IoU IS BLIND TO VERTICAL FACING.** 0906h accepted Juggernaut's new hull partly on
IoU **1.000** and it was flying SOUTH — engines at the top, guns pointing down, prow at the bottom.
A sprite rotated 180 degrees scores identically on left-right symmetry, so that metric answers "is
this a tidy top-down?" and never "which way is it going." **Render a new hull at 3x and look at it.**
⚠ **AND A GLOW-POSITION TEST DOES NOT SUBSTITUTE** — scoring bright saturated pixels above/below the
ink centroid flagged Juggernaut correctly and ALSO flagged Maverick and Yuri, whose ships are fine.
It cannot tell an exhaust from a lit canopy.

⚠ **FLIPPING A SHIP IN PLACE STILL MEANS RECOMPUTING `offY`.** A row is
`[x,y,w,h,offX,offY,canvasW,canvasH]` and `_shipCell` builds the cell at canvas size with the trim
blitted at `(offX,offY)`. Turn the pixels over without turning the offset over (`canvasH-offY-h`)
and the hull holds its old vertical position — the art flips and the ship jumps up or down the
screen by however far it sat off centre. The same applies when TRIMMING rows off a rect's top.

⚠ **A SHIP RECT CAN CONTAIN TWO SHIPS, AND IT SHIPPED FOR THREE DROPS.** 19 of Yuri's 25 frames
carried a neighbour's tail plus the 3px strip separator, all declared at `y=2180,h=219` — the 0906b
rotsheet slicer wrote ONE height for every frame instead of each frame's own. Invisible at the 60px
the game draws a hull; obvious on the pilot-select roster. **Count contiguous inked ROWS inside a
rect: more than one run means a fragment rode along.** And fix it per frame — the junk was ABOVE the
ship on the hull frames and BELOW it on the roll frames, so one global shift would have repaired
half and destroyed the rest.

## 0906o — breaking the luminance rule still owes you a careful implementation

⚠ **A VALUE-RANGE EXCHANGE IS A PALETTE SHREDDER.** Decker's 0906h swap mapped his black band
(v 0.00-0.25) onto the gold band's range (0.02-0.95) to make black and yellow trade places. That is
a **3.7x stretch of a narrow band across a wide one**: every one-step dither became a four-step jump
(the speckle) and the quantisation **halved his palette, 7,666 colours to 3,707**, while saturation
went 0.11 to 0.60. Flatter AND noisier at once. The ARGUMENT for overriding "palette/luminance
swaps, not overlays" was sound - the two bands must trade brightness or the swap is invisible - but
the implementation was not, and a range exchange is not the only way to trade brightness. Use a
GENTLE GAIN (value x1.7 with a floor) so neighbouring values keep their spacing.
⚠ **COUNT THE COLOURS BEFORE AND AFTER ANY RECOLOUR.** A halved opaque-colour count is the
signature of this damage and it is one line to check; the eye catches it only at 3x.
⚠ **AND RE-RUN A BAD RECOLOUR FROM THE BACKUP, NEVER FROM THE RESULT.** A lost palette cannot be
recovered by a second pass over the lossy plate. Ship rects do not move when the atlas is APPENDED
to, so the pre-swap backup still reads correctly at the same rectangles months later.

## 0907u — five colour detectors, a costume broken for a drop, and a script that ate its own output

⚠⚠ **THERE IS NO FLEET-WIDE FLAME COLOUR, BECAUSE COLE'S EXHAUST IS GREEN AND FREEZER'S AND
MAVERICK'S ARE CYAN.** Only four of the nine burn orange, and two of the HULLS (Yuri red, Falva
pink) are themselves flame-coloured. So no window in colour space contains every flame and excludes
every hull, and five detectors proved it one ship at a time: a warm-pixel count fired on Yuri's
paint (0907h); tightening it with `r-b > 40` reported **Falva with NO FLAME on 30 of 32 cells**
because her exhaust is pale pink-white; a white-hot-core count strict enough to reject Lizzie's gold
wing streaks **erased Axel, Cole, Falva, Freezer and Maverick entirely**; a seeded region grow ran
down Lizzie's gold wings to **11,424 px of a 16,000 px hull**; and a learned per-pilot palette
matched most of her ship. Every fix broke a ship the previous one had right. **When the fourth
threshold breaks the case the third one fixed, stop threshold-hunting and find a different signal.**

⚠ **THE SIGNAL WAS ALREADY IN THE PACK: IT SHIPS EACH POSE TWICE, AT TWO THROTTLE SETTINGS.** The
hull is registered between the pair — measured on all nine, only **72–543 px of ~15,000** differ,
76–94% of them in the aircraft's bottom quarter — so the flame is *what responds to throttle*,
whatever colour it is. **The shipped build contains no flame mask at all.** The glow is weighted per
pixel by `|long − short|`, which is 0906s's own "weight the modulation by the SIZE of the change"
aimed at a better input. ⚠ **AND THE WEIGHT'S RANGE IS MEASURED, NOT PICKED**: hull redraw drift
fills everything to p90 (11–132) and the exhaust lives in the top 1% (158–757), so 180..430 is the
empty band between two populations. The first guess (120) put w≈1 on drift and pulsed the whole
airframe — 0906s's exact failure, reproduced by not looking at the histogram first.

⚠⚠ **`LIZZIE_B42_RECTS` IS A SECOND CONSUMER OF THE SHIP SHEET AND IT LIVES IN `game.js`, AND
0906z's COMPACTION BROKE IT.** Seventeen rects hard-coded there deliberately (a manifest
regeneration cannot lose them), and the repack moved every ship rect without touching them. Against
the shipped atlas they resolved to **fragments of Cole's, Freezer's and Maverick's aircraft**;
against any pre-compaction backup, the intact yellow bomber. The costume behind the BOMBER password
had been chopped-up pieces of other pilots' ships for a drop, with nothing failing. 0906z's own
safety note read *"`BOFX.cells` has ZERO rows on it, so the ship rects are the only consumers and
can all be enumerated"* — true of the manifest, and there was another consumer in the file that note
was written in. **Enumerate the consumers of a SHEET, not the rows of one table that points at it.**

⚠⚠ **AND THE BYTE-COMPARE THAT WAS MEANT TO PROVE THE CARRY PASSED WHILE IT WAS WRONG, TWICE.** The
builder read the rect table from `game.js` and then REWROTE `game.js`, so the second run cropped the
NEW sheet's coordinates out of the OLD sheet and the bomber came back as four fragments — and the
verify compared the packed plate against the same bad crop on both sides. That is this file's own
*"a probe that recomputes the thing under test cannot find the bug"*, self-inflicted, and it got
worse each run. **A script that consumes its own output is not idempotent.** The source rects moved
to `assets/data/lizzie_b42_source_rects.json`, the build is now byte-identical across runs, and the
check that actually caught it — **an aeroplane is ONE connected body; the broken one was four** —
runs before the write and refuses. A verification that cannot fail is not a verification.

⚠ **A DERIVED TABLE CAUGHT TWO BANK FAULTS A HAND-WRITTEN ONE WOULD HAVE SHIPPED.** **COLE and
LIZZIE have `c2` and `c5` TRANSPOSED** (+0.099/−0.099 and +0.179/−0.190) — one frame from each side
sitting in the other's block, so both would have banked the wrong way on two frames each with
nothing failing. **FALVA barely banks at all** (±0.06 against everyone else's ±0.3): her frames are
near-pure rolls, so her ladder orders by width, and her noise floor was tripping the Cole/Lizzie
swap rule until the threshold moved to 0.085. ⚠ **And my own first cut ran the ladder BACKWARDS on
all nine** — the names are consumed `_pv1`(17°), `_l`(20°), `_pv0`(27°), so sorting by −|lean| put
the DEEPEST frame on the smallest input.

⚠ **THE CANVAS IS SIZED TO THE ART, NOT THE ART TO THE OLD CANVAS.** Keeping each pilot's existing
canvas height made the scale **1.15–1.40 on every pilot** — upscaling 221px source and storing it at
250–310px, which is resolution the art does not have, an extra resample in front of a sprite the
game reduces to 47px, and **13.6 MB against the 6.6 MB it replaced**. Nothing depends on the
canvas's absolute size, only its ratios: `drawPlayer` blits at a fixed `SHIP_DRAW_H` and takes width
from `naturalWidth/naturalHeight`. `canvasH = hull/0.79` gives scale 1.000 and **8.2 MB**, drawn
size unchanged. ⚠ **The B-42 keeps its own canvas but must be scaled onto the same hull ratio**, or
toggling the skin resizes the aircraft by 7% on the same pilot.

⚠ **ALL NINE HULLS NOW DRAW AT 47.3–47.5 px, A 0.4% SPREAD WHERE IT WAS 47%.** Falva and Yuri sat at
0.593/0.598 of their canvas against a fleet at 0.72–0.84 — the outlier open since 0906x — so they
grow 33% and 32%; nobody else moves more than 9%. **The hull/exhaust split comes from the ink WIDTH
profile** (a hull row spans the wingspan, a plume row does not), drawn on all nine and checked by eye
before it was used for anything. The throttle-response map was tried for it first and returned
`total/hull = 1.000` on seven of nine, because scanning for "the last row that is not mostly flame"
runs straight to the bottom of the ink.

⚠ **`_nf` MUST ACTUALLY BE FLAMELESS AND THE FIRST BUILD MADE IT A COPY OF THE BASE.** Nothing
consumes `ship_*_nf` today — which is precisely why it would have sat wrong until something did.
This repo has already shipped `ship_<pilot>_t` under a comment calling it "the flameless airframe"
when it was the flame-BAKED one.

⚠ **A NOSE-ON FRAME HAS NO EXHAUST BY DESIGN, AND AN INVERTED ONE HAS IT AT THE TOP.** A "below the
aircraft's centroid" rule rejected the flame on exactly the belly frames where the ship is upside
down (decker and yuri `r1c4` both measured 0 px on a plate with two lit engines), and the tell was
Maverick coming out "reversed against Maverick". **Somersault direction is settled by which quarter
frame shows lit bells**: measured on all nine, `c2` is TAIL-ON and `c6` NOSE-ON, unanimously — the
pack is internally consistent, so Mike's *"they all must somersalt the same way"* is satisfied by
using row 1 as authored. It flips Maverick's and Lizzie's OLD direction (0906z had nose-on at so2);
their reels are replaced wholesale, so matching the pack beats reversing nine to chase one legacy.

Row 3 of every sheet is a full **360° in-plane SPIN** (each cell matched against the level frame
turned by each eighth of a circle: monotone, fit 0.76–0.90). Nothing in the game uses it — it is a
ready-made spin-out reel, left unwired. **Still open:** Axel, Decker and Falva's tail-on bells are
drawn dark (Yuri's partly) — one frame each of 25, the only real "missing exhaust" in 288 cells.

⚠ **THE SUITE CRASHES AT ~1,536 ASSERTIONS AND IT IS NOT THIS DROP.** Section 122 dereferences a
`_CF={...}` match that is null because **`_CF=` is absent from `game.js` at HEAD too**; a clean
worktree at HEAD crashes identically at 1,537 with the same 7 failures and the same assertion names.
Rule 3 exactly — 0 failures printed, and only the COUNT and a baseline run tell you.

## 0907h — the ship animation pack, and three things measured before slicing a pixel

⚠ **THE KEY COLOUR IS NOT THE SAME ON EVERY SHEET. FALVA'S IS CYAN.** Six sheets key on magenta
(hue ~300, rgb ~248,3,250); **Falva's keys on CYAN (hue 181, rgb 3,250,253)** because her aircraft
is pink and magenta would collide with her own hull. A de-key routine hardcoded to magenta leaves
her entire background intact - 74% of the sheet - and one hardcoded the other way would punch a
hole through six ships. Read the key from each sheet's own corner.

⚠ **AND A HOT-PIXEL "IS THERE A FLAME ON THIS SHEET" TEST FIRES ON THE HULL.** Checking the sheets
were flameless (they must be - the build bakes the flame on, and a drawn one doubles), the warm
pixel count flagged **Yuri at 3,163 and Falva at 550**. Neither has a flame: Yuri's aircraft is RED
and Falva's is PINK, so the test was measuring their paint. Same family as 0906p, where a
brightness count reported flame on five hulls and only Juggernaut had one. **Confirm with the
picture; a colour count cannot tell a red ship from a lit engine.**

⚠ **THE PACK'S OWN README IS THE MOST USEFUL THING IN IT AND IT WARNS YOU.** "source drafts, not
cleaned, sliced, or dimension-matched... known issues include repeated angles, underside/design
drift, and inconsistent rotation order." So the 8x4 grid is a starting assumption, not a fact:
verify each row's pose order and check for repeated frames per ship before mapping anything onto
the game's names. This is the same slicer trap as 0906k, where one height was written for every
frame and 19 of Yuri's 25 rects carried a neighbour's tail.

All seven sheets are 1774x887 on a 221x221 grid, every file verified against the pack's own
sha256 manifest, and none carries a drawn flame.

## 0907e — a detached thruster, and a centroid that cannot measure a 2px shift

⚠ **THE FIXED-MOUNT BRANCH TOOK ITS MOUTH FROM THE WIDEST DEEP-INK GROUP, NOT FROM THE MOUNT.**
`mouth_of(max(groups, key=len))` returns the deepest row of whichever group happens to be widest,
and on Freezer that is a fin well outboard and **16 canvas px (3.5 screen px) lower than his centre
tail** - so his flame was seated 16 px below the hull and hung in space. Falva measured at exactly
**0**, touching but not overlapping, which reads as a hairline. Both are Mike's "attach the
thrusters properly". Read the ink bottom in a narrow band around the MOUNT instead.

⚠ **AND SEATING ON THE MOUTH IS NOT ENOUGH - FORCE AN OVERLAP.** A mouth that is a pixel off on any
one frame leaves a gap that nothing in the pipeline can see. `OVERLAP_F` starts every plume INSIDE
the tail by a share of its own height, so no frame can float. Measured across all nine after the
fix: gaps run -4 to -28 px, i.e. every flame overlaps its hull, zero detached.

⚠ **A CENTROID OF "PIXELS THAT CHANGED" CANNOT MEASURE A SMALL LATERAL SHIFT ON AN OVERLAY SHIP.**
Checking Mike's 2 px shift on Decker, the diff-centroid reported **+0.15 px** and I nearly called
the shift dead. On an OVERLAY pilot the glow composites over the HULL, so hundreds of hull pixels
also "differ" and they swamp a 16 px plume. The plume itself moved exactly as asked - placement
went from x93 to x95 - and integer placement of an even-width sprite makes the centroid land half
a pixel off regardless. **Measure a sprite's placement from its own edges, not from a diff, and
never on a layer something else was composited over.**

## 0907c — DERIVED vs AUTHORED is a byte compare, and judging it by width got it wrong twice

⚠ **A WIDTH PROGRESSION THAT LOOKS PERFECT IS THE SIGNATURE OF A DERIVED REEL, NOT OF A GOOD ONE.**
Juggernaut's bank widths run **203/194/190/181/143/21/143** - a textbook cosine - and 0907b called
him "CLEAN, LEAVE ALONE" and made him the pose reference on the strength of it. He is derived: his
hull was replaced in 0906m and the reel derived from it, so his `_l` and `_r` are the SAME PIXELS.
The widths were perfect *because* a cosine produced them. Falva was called fine for the same reason
and is also derived. **The only test that separates the two is a byte compare of `_l` against `_r`
and `pv0` against `pv4`** - symmetric means derived, means no direction, whatever the widths say:

    DERIVED   juggernaut, decker, axel, falva
    AUTHORED  maverick, lizzie, yuri, cole, freezer

⚠ **AND THE POSE REFERENCE MUST BE AN AUTHORED REEL, OR IT TEACHES THE DEFECT.** Handing an artist
Juggernaut's frames to copy would have taught them the exact left-right symmetry the hand-authoring
exists to remove. Maverick is authored and his l/r genuinely differ, so he teaches the POSE; his own
widths are degenerate (l, pv0 and br1 all 156) so the size table governs, not the picture.

⚠ **AND THE AUTHORED ONES ARE NOT AUTOMATICALLY GOOD.** Yuri's every bank and roll frame is 145 px,
exactly his hull width - he never banks at all. Lizzie's three pivot steps share one width. Cole's
27-degree bank is WIDER than his 17-degree one. Being hand-drawn only guarantees direction, not
that the reel progresses.

⚠ **PLAN FOR RETURNED ART TO DRIFT.** GPT-authored frames come back slightly off size and lightly
restyled, which is the same "size is a hint" problem SpriteCook has. Fit to the reel HEIGHT and
align by silhouette IoU, never by bounding box. What cannot be absorbed is drift BETWEEN frames of
one ship - that morphs the aircraft mid-lean - so check frame-to-frame consistency, not just size.

## 0907b — a cosine roll is LEFT-RIGHT SYMMETRIC, so the derived banks have no direction

⚠ **`_l` AND `_r` ARE PIXEL-IDENTICAL ON EVERY DERIVED SHIP, AND SO ARE `pv0`/`pv4`, `pv1`/`pv3`
AND `br1`/`br7`.** `roll_frame` scales by `abs(cos t)` about a centred axis, and that is symmetric
in t, so a 20-degree bank left and a 20-degree bank right render the same pixels. The frames read
as "banking" and never as WHICH WAY. Measured with a byte-for-byte compare, all four pairs
IDENTICAL on decker.

⚠ **THE AUTHORED SHIPS DO NOT HAVE THIS PROBLEM, WHICH IS THE POINT.** Maverick's `_l` and `_r` are
different SIZES (156x209 against 164x213); lizzie's and yuri's differ pixel-wise on all three
pairs. Hand-drawn banks show the SIDE of the fuselage as it leans - the ship is not a flat plate,
so rolling right reveals the right side-wall - and a silhouette squash cannot produce that at all.

⚠⚠ **SO THE DERIVER MUST NEVER OVERWRITE AN AUTHORED BANK REEL.** Seven of the nine ships still
carry hand-drawn `_l/_r/_pv*/_br*`; running `append_ship_strip` for one of them writes all 17 and
would silently replace direction-carrying art with direction-less art, on a screen where nothing
fails. Only decker and axel have no authored banks and no alternative. Add `_so*` to the other
seven; leave their turn, pivot and twist frames alone.

## 0906z — the `so` reels are FOUR DIFFERENT MANOEUVRES, and only two are somersaults

⚠ **`ship_<pilot>_so0..so7` DOES NOT MEAN THE SAME THING ON THE FOUR PILOTS THAT HAVE IT.** Rendered
side by side (`docs/SO_REELS_0906Z.png`), with the `so2` frame as the tell:
  - **maverick 215x117** and **lizzie 222x87** - wide and short: a true SOMERSAULT, pitching through
    a nose-on view, over the belly, and back. This is the manoeuvre Mike's reference sheet shows.
  - **cole 31x219** - narrow and tall: that is a KNIFE-EDGE, i.e. a BARREL ROLL. His `so` reel
    duplicates what his `br` frames already do.
  - **yuri 136x121** against a 145x185 hull, and every one of his eight frames within 9 px of every
    other - it barely animates at all, and the frames are smaller than his own aircraft.
Five pilots (axel, decker, falva, freezer, juggernaut) have no `so` frames whatsoever.

⚠ **AND A CROSS-FADE MODEL FITS MAVERICK AND FITS NOTHING ELSE**, which is how the above was found.
Modelling the somersault as `|cos t|` between the top view and the nose-on view reproduces
maverick's frame sizes to within 3% on width, and then misses cole's so3 height by **186%** - because
cole's so3 is not the same pose at all. **When a model fits one case and explodes on another, check
whether the cases are the same thing before improving the model.**

⚠ **THE SOMERSAULT NEEDS FOUR AUTHORED VIEWS, AND ALL FOUR ARE VIEWS RATHER THAN ROTATIONS** - which
is the half the generator can actually do (0906y). Maverick's reel passes through TOP (so0), a
nose-on front view (so2), the BELLY (so4) and a tail-on view showing the engine bells face-on
(so6, 214x112). Generate those four per ship and the eight frames derive from them by vertical
foreshortening, the same way the barrel roll derives from top+belly by horizontal foreshortening.

## 0906y — the generator YAWS when you ask it to ROLL, and the one pose it can draw

⚠ **ASKED FOR A BANK, IT ROTATES THE SPRITE IN THE IMAGE PLANE.** Mike: *"you'll have to generate
the twist, pivot, turned and barrel roll frames."* Measured by principal axis, where +90 deg means
the nose points straight up: the hero plate and every DERIVED frame sit at **+90.0**; the generated
27-degree bank came back at **-49.1**, i.e. the whole aircraft yawed diagonally. Restating the
constraint - "do NOT rotate the image, the nose must point exactly to the TOP, the fuselage
centreline stays vertical", three times in one prompt - made it **worse, -64.4**. And de-rotating
the result does not rescue it: the ship comes back **upside down** and resampled.
⚠ **AND IT CANNOT DRAW A KNIFE-EDGE.** Asked for a 90-degree roll it returned a 39 px wide narrowed
top view with the canopy still fully visible, against the **18 px** a true edge-on measures. That is
the third independent confirmation of the same limit: 0906b (a 7x4 layout ignored), 0906g (7x3 for
an 8x3, row 2 nose-left, two frames merged into one blob), and now per-frame editing.

⚠ **BUT IT CAN DRAW THE BELLY, BECAUSE THAT IS NOT A ROTATION.** An underside view is just another
nose-north top-down view, and asked for one it came back at **+90.0** with real pylons, gear doors,
hardpoints and belly plating. **So generate the VIEWS and derive the ROTATION between them.**
`derive_ship_reel` now takes an optional belly plate and the second half of the barrel roll
interpolates two authored views instead of one plate mirrored and dimmed - which is exactly what
that script's own docstring had been asking for since 0906g. Without the plate the old path still
runs, so no existing reel changed.
⚠ **FIT THE BELLY TO THE TOP PLATE, DO NOT TRUST ITS SIZE.** `size_behavior` is a "hint": Decker's
top is 176x218 and his belly came back 172x192. Unfitted, the ship changes shape mid-roll.

⚠ **AND SIX APPENDS ORPHANED 59% OF THE ATLAS.** "Append a strip, repoint the rects" is the right
rule and it has earned its keep twice, but every append leaves the previous strip in the file:
28.6 Mpx with 11.9 referenced, and the PNG at **21.1 MB against 11.7 before the drop**. Compacted to
**6.7 MB** - smaller than it started - by repacking the 329 referenced rects.
⚠ **THAT COMPACTION IS SAFE ON THIS SHEET FOR ONE SPECIFIC REASON: `BOFX.cells` has ZERO rows on
it**, so the ship rects are the only consumers and can all be enumerated. On any other sheet this
file's own warning applies - "a key does not own its file, ~750 cells are aliased" - and a repack
walking one table would silently drop the other's art. Verify by PIXELS (every cell compared byte
for byte old vs new), never by counts: a rect moved one pixel is invisible to a count.

## 0906x — two new hulls, and the canvas is what sets a ship's size

⚠ **A NEW HULL'S INK HEIGHT MUST LAND ON 0.79 OF ITS CANVAS, OR IT DRAWS THE WRONG SIZE.**
`drawPlayer` blits at a fixed `SHIP_DRAW_H` against the CANVAS, and 0724cm records why the fleet
normalises on content HEIGHT: scaling to a fixed width made the narrow airframes draw far taller
than the wide ones (Falva a third bigger than Cole). The `_CF` table is that ratio, 0.79-0.84 for
all nine. A generated plate arrives at whatever aspect the model felt like — Decker's came back
182x182 against his old 143x242 — so it is scaled to the ratio, not dropped in.

⚠ **AND WIDTH FOLLOWS THE DESIGN BY MOVING THE CANVAS, NOT BY SQUEEZING THE PLATE.** Drawn width is
`SHIP_DRAW_H * canvasW/canvasH`, so a wider aircraft needs a wider canvas; squeezing is how you get
a ship that is the right size and the wrong shape. Axel's new hull is squarer than his old one, so
his canvas widened 203 -> 236 and he draws ~15% wider. That is the design, rendered honestly.

⚠ **`append_ship_strip` TAKES ITS CANVAS FROM THE BASE ROW, AND AXEL'S BASE ROW IS THE ODD ONE OUT
— 90x120 against 203x271 on his other sixteen frames.** Unnoticed, it would have packed a whole
new reel into the small canvas and drawn him at a third of the fleet's size, with nothing failing.
Pre-existing inconsistency; the tool now takes an explicit override written beside the hero plate.
⚠ **It also rescales a frame to FILL the canvas, which undoes a plate that was fitted on purpose.**
A frame that already fits is left alone now.

⚠ **REFERENCE THE FLEET, NOT THE SHIP YOU ARE REPLACING.** Both hulls were generated against a
composited sheet of the four that read right (lizzie/maverick/yuri/juggernaut) as
`reference_asset_id`. This is the 0906n lesson repeated: pointing the generator at Juggernaut's own
wrong ship kept producing the wrong ship. And the first pass came back correct in colour but FLAT —
"heavy plating, bevelled edges, greebles, recessed panel lines, cylindrical tail nacelle" is what
moved it into the fleet's detail density, so **name the rendering properties, not just the subject.**

## 0906v — the purple dots were in MY PROOF RENDERS, not in the game

⚠⚠ **`.convert('RGB')` ON AN RGBA CELL DISCARDS ALPHA AND PAINTS THE OLD CHROMA KEY BACK ON.**
Mike reported purple dots four times across 0906t/u and I chased them through four increasingly
elaborate detectors — boundary rings, depth decay, hue outliers, connected-component size, a
channel-signature test — converting 155,441 pixels in the process. **The dots were never in the
game.** These plates carry a magenta RGB payload under their FULLY TRANSPARENT pixels (cole 267,
yuri 336, lizzie 233, maverick 205), left behind when the key was punched to alpha. `convert('RGB')`
throws the alpha away and renders that payload, so every zoomed proof I produced — and every
screenshot Mike was reacting to — had dots the engine cannot draw. **Composite onto a background
(`paste(img, (0,0), img)`), never `convert()`, in any proof render.** Measured in real Chromium on
the live stage-1 frame: **0 magenta-cast pixels of 74,244** around the ship.

⚠ **AND THE REAL CLEANUP STILL MATTERED, WHICH IS WHY THIS TOOK SO LONG TO SPOT.** The first two
passes fixed a genuine 2-3 px violet fringe on OPAQUE pixels (boundary darkness 84.5% → 92.0%),
so each round did improve the ships — just never the dots he was pointing at. **A fix that helps
is not evidence that you found the right cause.**

⚠ **THREE STRING-REPLACE PATCHES SILENTLY NO-OPED AND TWO COMMIT MESSAGES DESCRIBED CHANGES THE
CODE NEVER RECEIVED.** `FLAME_W_F` was computed and never read, `nozzles()` defined and never
called, `MOUNT_NUDGE_PX` declared and never applied — because `str.replace` does not raise when its
needle is absent, and the bake ran happily on the old geometry. This is the 0906 "a comment can
describe a change the code never received" trap, self-inflicted by patching a file with `replace`
instead of an anchored edit. The baker now **asserts its own bake loop** contains each new call
before it will write. **A scripted patch that cannot fail is a scripted patch that did not land.**

⚠ **ROUNDING EACH MOUNT INDEPENDENTLY MADE EVERY TWIN PAIR LOPSIDED.** `int(round(mx - fw/2))`
applied separately to mid−m and mid+m put the right plume closer to the spine on all five twins:
lizzie −1.75 px, yuri −1.39, cole −1.30, maverick −1.20. No mount value could fix it because the
mounts were symmetric BEFORE rounding — which is why moving them kept not settling it. The right
plume is now the mirror of the left about an integer centre; measured 0.00 px on four of five.

## 0906u — a nudge that overrides a measurement, and where the halo cleanup STOPS

⚠ **MIKE'S EYE OVERRODE A MEASUREMENT THAT SAID "ALREADY CENTRED", AND THE MEASUREMENT WAS CHECKED
FIRST.** *"lizzie, move the left thruster to the left ... yuri - move the left to the right."* Before
applying it: the bell BODIES measure at ±0.185…0.194 for lizzie and ±0.138…0.145 for yuri across
three separate row bands above the mouth — exactly where the flames already sat — and the flame
template is centred in its own box to within **0.24 px**, so neither was a placement defect. He is
judging against the visible bell MOUTH rather than the housing, and the art is his call. Stored as
`MOUNT_NUDGE_PX` in INK pixels and divided by each frame's own hull width, so a banked frame gets
the same visual shift as the hull frame. **Check before you nudge — a fudge factor that papers over
a real bug is the thing this file exists to prevent — then apply his call anyway.**

⚠ **THE SPILL THE FRINGE PASS CANNOT SEE IS THE SPILL ONE PIXEL IN.** 0906t only converts pixels
that TOUCH transparency, and the worst dots sit embedded in the black edge with neighbours on all
four sides. 10,884 survived. They are vivid and **alone in their own hue**, which is what makes them
dots — and that same aloneness is what makes them safe to convert on a purple ship, because
Freezer's violet and Falva's pink pixels sit among others of their own hue and always have
companions. Same reasoning as the depth-decay test one pass up, applied laterally.

⚠ **AND THE CLEANUP STOPS AT PURPLE, DELIBERATELY.** The same metric finds vivid green, cyan and
blue dots too — 18,697 hue-outliers clustering at 120-135°, 165-195°, 240-255° and 300-315°, the
corners of the colour cube, which is a chroma-key signature. But **Cole's hull IS green, Maverick's
IS teal and Axel's IS blue**, and a hue-agnostic version scored **1,000 hits on Juggernaut, whose
copper highlights are paint**; relaxing the neighbour test to catch dots in a black edge took the
total to **69,995**, which is eating airframes. Mike asked for the purple. The rest is left alone
and recorded rather than guessed at — **a cleanup that cannot tell dirt from paint should stop at
the part where it can.**

## 0906t — the purple halo, and why a flame with one hue is not a flame

⚠ **SETTING THE HUE FLATTENS A FLAME; ROTATING IT DOES NOT.** Mike: *"the animation should be as
visible as juggernauts with shading."* Juggernaut's plume is not one colour — it runs white-hot
core -> yellow -> orange -> deep red at the rim, and that HUE GRADIENT is most of what makes it
read as fire. 0906q/r's tint wrote one hue into every pixel and blended saturation toward the pilot
tint's own, which erased the gradient and pushed the mid-tones to a flat high-saturation slab;
Cole's came out a uniform green shape. A **rotation** by `pilot_hue - template_hue`, with S and V
untouched, carries the whole gradient across intact. That is what this file's own
"palette/luminance swaps, not overlays" rule has always meant, applied to a plume.

⚠ **THE HALO IS 2-3 PX THICK, SO A ONE-PIXEL RULE LEAVES IT VISIBLE.** Measured by distance from
the silhouette: cole 376/470/96/1, lizzie 377/559/208/12, yuri 355/321/70/5, maverick 279/228/77/51.
Converting only the ring that touches transparency turns the outer pixel black and leaves the
violet one behind it — a black line with a purple line inside it, which is exactly what was still
on screen after the first pass reported the boundary "93.3% dark".

⚠ **AND THAT SAME DEPTH PROFILE IS WHAT SEPARATES A HALO FROM A SHIP THAT IS GENUINELY PURPLE.**
A halo DECAYS sharply inward and reaches ~0 by depth 3. A hull colour does not: falva runs
54/96/49/31/28/49 flat and freezer 4/6/13/12/15/18, **increasing** with depth, because her
aircraft is pink and his is violet. Eroding a fixed 2 px would have taken a bite out of both.
Testing the decay per frame skips them automatically — **nobody is hand-listed, and a repainted
hull re-classifies itself**, which is this file's standing preference over a hand-written list.
Result: 74,010 px converted across seven pilots, falva and freezer untouched, alpha never modified
so no silhouette moved. Juggernaut's 2 px is the tell for why his ship always looked cleanest.

⚠ **A MERGED TAIL RUN CANNOT BE SPLIT DOWN THE MIDDLE.** Cole's two bells AND the spine between
them all reach the same depth, so they arrive as one 51-wide group with no second group to pair
with. Halving it (+/- width/4) put his flames 4 px too close together on each side. A bell measures
11-14% of hull width on every pilot where the groups DO separate (yuri 21/145, lizzie 25/222,
maverick 21/187), so the two sit half a bell width in from each END of the merged run.

⚠ **A DERIVED PLATE'S BASELINE MUST BE RE-TAKEN WHEN THE SOURCE CHANGES.** The glow phases are
built by diffing the baked atlas against the pre-bake plate. After 0906t blacked 42,688 halo pixels
that diff would have reported every one of them as "added by the bake" and handed them to the glow
modulation — a pulsing violet rim around each airframe. The baseline is re-snapshotted immediately
before the flames go on, and the same applies to Juggernaut's flame source, which is diffed too.

## 0906s — the flame animates from the inside, and the star system is gone

⚠ **`nthp_` IS DELETED — 36 cells, 36 img rows, 338 lines of game.js.**
⚠⚠ **CORRECTION, MEASURED 0910: THE CODE IS GONE AND THE REGISTRATIONS ARE NOT.** `drawShipThruster` has **0** definitions and `SHIP_FLAME_BAKED` is true, but the manifest still carries **36 `nthp_` cells and 36 img rows**. They point at `pilots_1.png`, a sheet that ships for other art, so nothing extra is downloaded — but the paragraph below claims a deletion the manifest never received (either it was reverted or a regeneration put it back), and ~14 of the suite's red assertions still test the live plume that no longer exists. Do not trust this note over a grep. Mike: *"we can delete
those ugly ass old thrusters we were using."* `drawShipThruster`, both inline plume blocks and the
family's PRELOAD entry went with it. **The family was registered TWICE and a single regex only
found half of it** — a rect in `BOFX.cells` and a sheet path in `BOFX.img`, with different value
shapes — which would have left 36 rows pointing at cells that no longer exist, i.e. this file's own
"family referenced by name that does not exist" trap, created by the cleanup meant to prevent it.

⚠ **AN ANIMATION MUST NOT MOVE THE SILHOUETTE.** 0906q/r took two rounds to get each plume sized to
its bell and centred on it; a reel that redrew the flame would put that back at risk every frame,
and an outline that jitters reads as a sprite glitch rather than combustion. `ship_<pilot><suffix>_g1`
and `_g2` are the same plate with only the flame's INTERIOR brightness changed — same hull, same
trim rect, same offsets — so a phase drops in exactly where the base frame sat.

⚠ **AND "DID THIS PIXEL CHANGE" PULSED THE WHOLE AIRFRAME.** The flame is recovered by diffing the
baked plate against the 0906q backup, which is exact — but on the five OVERLAY pilots the glow is
composited over the hull, so a wide halo of hull pixels differs by a few levels each. Modulating
all of them equally made the entire ship brighten and dim; the first proof shows it plainly on
Cole, Yuri and Lizzie while Juggernaut (not overlaid) was correct. **Weight the modulation by the
SIZE of the change** — the flame core moved 100+ levels and takes the full effect, the haze moved
2-5 and takes almost none.

⚠ **GATE A FRAME VARIANT ON `BOFX.ships`, NEVER ON `XART.rdy`.** rdy() is false on its FIRST call —
that call is what starts the load — so a phase gated on it falls back to the base plate for the
first frame of every cycle and the flame stutters on entry. The manifest table answers
synchronously. (Only the eight steady frames per pilot carry phases; a barrel roll or spin-out is
over before a flicker could show, and phasing all 185 would have cost 320 cells for nothing.)

⚠ **A SIZE CHECK CANNOT VERIFY THIS AND NEITHER CAN A SCREENSHOT.** Every phase cell is byte-for-byte
the same SIZE as its base frame by construction — that is the point — so the 0906e trap applies at
full force. `probe_thrusterglow_0906s.py` wraps `XART.get` and records the KEY, and `--bust` forces
the sequence flat: **3 distinct keys armed, 1 busted.** Verifier: all 6954 cells resolve; its two
failures (VICTORY, the sheet ratio) reproduce identically on a clean worktree at HEAD.

## 0906r — "ALMOST aligned perfectly but not quite" was two measurements, both mine

⚠ **A FLAME IS A SHARE OF THE HULL'S WIDTH, NOT OF ITS CANVAS.** 0906q scaled the baked plume by
`ch/275`, which is a canvas ratio, so it came out **48% too wide on Cole, 65% on Yuri and 70% on
Decker** — the canvases are near-identical heights while the hulls run 143 to 222 wide. Juggernaut's
own flames measure 15–16 px on a 203-wide hull, so the constant is **`FLAME_W_F = 0.0887` of the
hull's INK width**, which reproduces his 18 px template exactly on his own ship.

⚠ **AND THE ENGINE BELL IS THE DEEPEST INK ON THE FUSELAGE — THAT IS THE ONLY MOUNT SIGNAL THAT
GENERALISES.** Three detectors were tried on this. A contiguous "tail run" measures the whole
fuselage: **one 51-wide run holding both of Cole's bells, and 63 px on Decker**, so sizing off it
gave a flame wider than the ship's nozzle. A cluster centroid put Yuri **2.3 px outboard** of his
bells — small enough to pass every check and large enough for Mike to see it at a glance. Grouping
the columns whose ink reaches within 4 px of the hull's lowest row picks the bell tips out cleanly:
yuri two 21-wide groups at ±0.137 against five narrow fin tips, maverick two 21-wide at ±0.149
either side of a 9-wide spine, lizzie two 25-wide at ±0.190.
⚠ **THE SPINE IS EXCLUDED BY POSITION, NOT BY SIZE** — Maverick's centre group sits exactly on the
mid-line, so "take the widest N groups" would have used it as a nozzle.
⚠ **VALIDATED ON THE ONE HULL WITH A PAINTED EXHAUST BEFORE IT WAS TRUSTED ANYWHERE.** Juggernaut's
flames measure at ink x **73.0 / 129.5**; the detector returns **73.2 / 129.8** and a width of 18
against his authored 18. A metric that has not reproduced the known case is not evidence.

⚠ **AND THE FLAME GOES OVER THE HULL ON A SHIP WITH OPEN BELLS.** Mike: *"you have to layer the
thrusters overlayer, not underlayer on cole, decker, yuri, maverick and lizzie."* Compositing the
plume BEHIND the hull is correct where the tail is flush, and on those five the bell's lower lip
cuts a **straight flat edge across the top of every plume** — obvious at 6x, invisible at the 60 px
the game draws. **And an overlaid flame must seat at the bell MOUTH, not inside it**: the template's
top rows are meant to be hidden by the bell, and drawn over they read as a pale notch on the lip.

## 0906q — six drops of seating work were tuning the wrong SHAPE

⚠ **`nthp_` IS NOT A PLUME. IT IS A FOUR-POINTED STAR, ON EIGHT OF THE NINE PILOTS.** Rendered all
36 cells (`docs/NTHP_REEL_0906Q.png`): one starburst hue-rotated eight ways, with a spike pointing
**UP INTO THE HULL** and spikes out to either side. Lizzie's is the lone exception — a real warbird
flame, which is why `thruster_mounts.json` carries a `flip` for her and nobody else. **A star under
a tail cannot read as thrust at any size, seat or offset**, so 0724ck/cl/cm/cn/co, 0805j and 0819c
were six drops of increasingly careful placement work applied to a sprite that was never going to
work. Mike has reported it as "janky" across all of them. The art is now baked onto the airframes
and the three runtime draws are gated off behind `SHIP_FLAME_BAKED`.

⚠ **AND THE SIZE WAS THE WHOLE OF "what your doing is wrong".** Mike stopped the first two attempts
flat. Both sized the baked flame off the RUNTIME plume — 23.5 screen px — when Juggernaut's, the
one he approved, is **15x22 in a 275-tall canvas that draws at 60: 3.3 x 4.8 screen px, a seventh
of it.** Attempt 1 upscaled his 15px crop 5x into smooth coloured mittens; attempt 2 swapped in
Lizzie's 151x205 flame so nothing was upscaled and drew it at the same 23.5px — honest art, still
four times too big, still blobs. **I read two rendered proofs as a template problem and it was the
same size error both times.** At his own proportion (`ch/275`) it fits every canvas as they stand.

⚠ **WHICH KILLED A LARGE SELF-INFLICTED CHANGE.** Sized wrong, the flame did not fit any of the
nine canvases, and the fix for that was going to be growing every `canvasH` by 1.54 with
`SHIP_DRAW_H` 60 → 92, `SPACE_SHIP_SIZE` and three launch lerps moved to match — the entire 0819c
blast radius, carried because of a number that was wrong. **When a change starts requiring a global
constant to move, check the input that made it necessary.**

⚠ **A BRIGHTNESS DETECTOR CANNOT LIFT A FLAME, ONLY ITS CORE.** The 0906p hot-pixel finder returned
Juggernaut's luminous interior and left the darker red cone that gives the plume its shape — the
stripped plate still carries a visible red OUTLINE of each flame (`docs/JUG_TAIL_ZOOM_0906Q.png`).
Baked onto the other eight, that core-only template was a 3px speck, invisible on five of six
pilots in the proof. Lift it **geometrically** — the footprint from where the two plates differ,
then every inked pixel of the pre-strip plate inside it.

⚠ **AND SEATING IT LIKE HIS HIDES IT ON EVERY OTHER HULL.** His plumes are painted into OPEN ENGINE
BELLS, so they sit *above* his ink bottom and still show; his ink measures 203x213 with the flame
and without it. Every other hull is solid there, and the plume composites BEHIND the hull on
purpose, so the same seat is covered completely. First render: flameless on eight of nine.

⚠ **THE NOZZLE DETECTOR WAS VALIDATED ON THE ONE HULL WITH A REAL EXHAUST BEFORE IT WAS TRUSTED.**
Juggernaut's own flame centroids are ground truth — measured `[-0.1383, +0.1398]`, detected
`[-0.1404, +0.1404]`, under a pixel at draw size. **And the fuselage bound is load-bearing**:
unbounded, the same detector put axel at -0.21, falva at -0.26, freezer at -0.37 and one of yuri's
at -0.46 — wingtips and fin trailing edges, which genuinely are the lowest ink on those hulls.
game.js already warned about this at the mount table. The four SINGLES are not detected at all —
Mike specified them centred ("axel is in the middle not the sides", "freezer, one middle thruster,
no sides"), and a detector overriding that would be replacing a decision with a measurement.

⚠ **A `getbbox()` CLIP TEST FIRES ON A GAUSSIAN TAIL AT ALPHA 1 AND ON ART THAT ALWAYS LOOKED LIKE
THAT.** It reported 119 of 185 frames clipped when the glow's invisible fringe touched the border,
and then reported alpha 255 on every Falva frame — her hull already spans her full canvas WIDTH in
the source. Judge a cut by **alpha at the edge**, on the axis you actually changed.

## Current state (2026-09-03) — the beta pass, on `codex/coop-0902f`

**Landed and verified in real Chromium:** the pilot-select blocker (`_dialogueReady`), boot download
302 → 92 MB, co-op seats + scaling + stage-5 either-pilot rings + stage-9 wipe-out return, enemies
targeting the nearer pilot, the Vol.1 expansion (new lava, stage 6 descends into the neon city,
stage 9 on the starfield, 17 new fire types, nine south-facing shielded aces on 5/6/8), MG streams
1-6 per level, death drops to the default gun, a level-0 space laser, red alert lanes on the
level-2 boss beams. Suite **3,177 ok / 67 fail** = the 3,178/66 baseline ± the documented corner-run
flakes. Full writeups are in the commit messages 0902a … 0903i.

⚠ **AN ATLAS REPACK MUST REGISTER ITS SHEETS IN THE SAME WRITE AS ITS CELLS.** 0903 repointed 451
`BOFX.cells` to three new sheets and registered the sheet files minutes later. In that window every
one of those keys — buttons, pilot cards, `cf_boot`, the UI frame set — resolved to nothing and Mike
was playing. It was reverted from HEAD and never committed. If it is tried again: one write, then
render every affected screen before anyone plays.

⚠ **EDIT BY CONTENT, NEVER BY LINE NUMBER AFTER AN INSERT.** A retarget pass edited 26 lines from a
list captured before four lines were inserted above them (and the list had been cut by `head`). It
converted the wrong lines and put a `const` in a block its users could not see — a ReferenceError
`node --check` passes. Reverted; redone anchored on content, with the declaration placed by walking
back from its first user and every user checked to sit inside that block.

⚠ **A COLLISION TEST IS NOT TARGETING.** `Math.abs(e.x-player.x)<…` inside `withSeat(...)` asks
whether a unit touches THE seat swapped in. It must read `player`, never `targetShip()`. The
`playerHit()` that marks it can be on the NEXT line, so a same-line skip list misses it.

⚠ **`EHP()` IS THE FODDER SHOTS-TO-KILL MODEL AND CAPS WHATEVER IT IS HANDED** — every new elite
spawned with 12 hp. Bosses, minibosses and aces take absolute hp × `DIFF.eHp`.

⚠ **A NEW PATTERN NEEDS ITS TYPES IN `_selfPat` OR THE GENERIC BLOCK OVERWRITES IT** — five of nine
aces hung at their spawn y until `for(const _k in ELITEX) _selfPat['xelite_'+_k]=1`.

⚠ **PROBE TRAPS FOUND TODAY:** `_liquidFrames()` returns Image objects, not keys (`rdy(k)` throws);
`XART.rdy` is false on the first call, so a synchronous spawn+check reads every new key as missing;
`window.Snd` is undefined while bare `Snd` works; the pilot card's SPECIAL row is gated on
`pcard.phase`, which a forced `pcard.done` does not advance; ~~a `pg.evaluate` that runs hundreds of
frames synchronously wedges the renderer~~ — **WRONG, corrected 0903k: the wedge is a missing
`TRAP_RAF`** (see the atlas section above), not burst length.

⚠ ~~**SpriteCook IS NOT IN THIS REPO.**~~ **SUPERSEDED 0905 — SpriteCook IS WIRED IN NOW**, as a
Claude plugin (`spritecook@spritecook`, MCP at `mcp.spritecook.ai`). Art can be generated from this
session directly; it is no longer only Mike's side. `tools/ColeForge` is still a yt-dlp front end,
and the older sheets were still GPT-generated externally and normalized by
`_BUILD_SOURCE/combat_final_0901/`. **Installing the plugin does NOT sign it in** — `/plugin
install` places the server config, the OAuth grant is a separate `/mcp` in an interactive terminal,
and until it runs the tools are simply absent.

### ⚠ WHAT SPRITECOOK ACTUALLY RETURNS — five traps, all measured on the 0905 Cryo Spear job

`_BUILD_SOURCE/normalize_spritecook_plate_0905.py` exists because of these. **Run every generated
plate through it before the art goes near `assets/game/`.**

- **`edit_asset_id`, NOT `reference_asset_id`, is what "1:1" means.** Per the plugin's own
  `spritecook-generate-sprites` skill, `reference_asset_id` is *"make a building in a similar style
  to this one"* — a LOOKALIKE. `edit_asset_id` is a direct modification of one asset. A damage state
  is an edit. Picking the wrong slot silently produces a different ship that passes every check a
  human would run on it. The two cannot be combined. Measured result of getting it right:
  **silhouette IoU 0.919** against the intact plate.
- **`width`/`height` ARE HINTS, EVEN WITH `smart_crop=false`.** The response says so itself —
  `resolved_parameters.size_behavior: "hint"`. 256x256 was requested twice and returned **257x274**
  and **266x263**. The plates swap IN PLACE at one draw size, so an unnormalized plate reads as the
  boss growing the instant it takes a hit.
- **EVERY MODEL REPORTS `supports_transparency: false` AND THE ALPHA COMES BACK ANYWAY.** Measured
  0-255 alpha with 0% semi-transparent pixels on both plates: SpriteCook post-processes the cutout
  itself. Do not conclude from the catalogue flag that a plate will be opaque — and do not conclude
  the reverse either. Measure the returned PNG.
- ⚠ **`pixel:true` AND `pixel_perfect:true` DO NOT GIVE YOU PIXEL ART.** The authored intact plate
  is **61 colours**; the generation came back with **19,063** on a comparable opaque area. It is a
  continuous-tone render at sprite resolution. Unfixed, the boss changes ART STYLE at 62% HP. The
  fix is a palette lock to the reference's own colours with **DITHER OFF** (dithering a 61-colour
  target sprays checkerboard noise through flat armour).
- ⚠ **COUNT COLOURS ON OPAQUE PIXELS ONLY.** `im.convert('RGB').getcolors()` counts the RGB left
  under fully transparent pixels and reported **35,374** where the honest figure is 19,063 — more
  "colours" than the sprite has pixels, which is the tell. A number that absurd invites dismissal
  of a real defect.

**And solve the pivot by silhouette IoU, not by bbox edges or centroid.** Both of those are pulled
by whichever edge the new damage grew; IoU asks the only question that matters — where does this
ship most sit on top of the old one. Aligning the Cryo Spear cost dx=-1 dy=-6 with **0 px clipped**,
and the ship was NOT rescaled: ink measured 212 wide against 211, so forcing the HEIGHT to match
would have squeezed the width to 198 and made the boss visibly narrower at 62% HP — a real defect
introduced to fix a cosmetic one.

**Open, needing Mike:** which pilot/pickup carries the new orb cores; the level-2/3 boss art
(SpriteCook, level 3 from the current boss as a 100% reference); the Siege Ember "spin" did not
reproduce on this build — measured ≤0.025 rad of draw rotation in both its patterns while its hull
already slides 240..608 across the field; the atlas repack landed 0903 (see above).

## Current state (2026-08-19c)
**0821b — the spawn trap was ONE CLAMP, and the spawn safety Mike asked for.** Full writeup:
`docs/PASSOVER_0821B.md`.
⚠ **`navalTick` ENDED ON `clamp(e.y, 40, VH-60)` — 452 — AND THE PLAYER SPAWNS AT 399.** Measured:
three boats parked at y 453 after SIXTY simulated seconds, 54px under the spawn point, in the one
band the player cannot leave. Now a HOLD (`NAVAL_HOLD_T` 9.0, the same 9s the catch-all uses), not
a cage: after it, the bottom cap lifts and the boat rides the scroll off. `INTHE_PLAYER_ROW` is now
empty; survivors sit at y 115..136.
⚠ **A UNIT THAT RE-ASSERTS ITS POSITION AFTER THE EXIT PUSH IS EXEMPT FROM IT BY CONSTRUCTION.** The
loop's `e.y+=0.7` at t>9 was undone by the clamp on the same frame, every frame, so the cull
(`y > VH+80`) was unreachable for anything naval. Invisible to any check that reads the push instead
of where the unit ends up.
⚠ **A MEASUREMENT WINDOW TOO SHORT REPORTS A STALL THAT DOES NOT EXIST** — at 12s, five units looked
stuck below the playfield; at 60s every one had culled. Only the long run isolated the real case.
⚠ **SPAWN SAFETY: `clearSpawnZone()` in `reset()`**, the one funnel every spawn/respawn passes
through — and `reset(keepPos)` respawns you WHERE YOU DIED, which needs it most. Bosses/minibosses
are excluded STRUCTURALLY (they are not in `enemies`; only spawnEnemy pushes) — measured, not
assumed. `isSetPiece` is now one function read by both this and `dkIgnite`, which carried the same
list hand-written.
⚠ **`e.dead` IS THE WRONG PREDICATE** — killEnemy starts a death (`_dyingT=0, shoots=false, vx=vy=0`)
and collision skips `_dyingT!=null`; `dead` flips ~0.35s later. The first probe called a WORKING fix
broken by asserting the flag that was easiest to read instead of the property that matters.
⚠ **IT CREDITS A KILL** — `stageStats.kills++` fires on a safety clear. Mike's call; one flag to gate.


**0819c — the plume was measured against a ship that is not drawn.**
Full writeup: `docs/PASSOVER_0819C.md`.

⚠ **PANNING IS THE GENRE, AND 0819b's PREMISE WAS FALSE.** That drop states Raiden and Fire
Shark have no horizontal camera and reasoned a zoom-to-fit from it. Mike, with both games in front
of him: *"we still have screen panning left and right, thats how fireshark and raiden did it."*
`VIEW_FIT = 0` restores the 0818 camera exactly. ~~the zoom stays as one dial and is **PARKED**
pending Mike's call on plate width (he is weighing 800 against 720)~~ — **SETTLED 0822d at 680.**
All four remaining 800 plates were rescaled on disk, so every stage is a true 680 world at zoom
1.00 and nothing is resampled at runtime. `CAM_SNAP` is moot as a result (integer 2.00 device
factor everywhere) and stays at 0. **A whole drop was built on a
premise nobody checked** — four follow-on fixes and an inverted assertion, all downstream of it.

⚠ **THE THRUSTER WAS TWO SYSTEMATIC DEFECTS, WHICH IS WHY IT WAS "EVERY PILOT".**
(1) The hull blit draws at a hardcoded 60px while the thruster derived its own reference from
`(player.h||34)*2.05` — an 86px canvas, **43% taller than the hull on screen** — so the plume was
sized, spaced and anchored against a ship that does not exist. `SHIP_DRAW_H` is that one number
now, read by both. The CINEMATIC never had this because it derives its reference from the height it
is actually drawing, which is the whole reason Mike sees it as correct.
(2) The flame was anchored by its PLATE EDGE. The plates have **no transparent margin** (measured),
so that read as "the edge is the flame" — but the luminance core sits at **0.58 of the plate**, so
the visible flame landed that fraction below the nozzle, and being a fraction of the PLUME the
error grew with plume size.
⚠ **A SINGLE PROPORTIONAL SEAT CANNOT FIX (2) — I TRIED AND IT SHIPPED BRIEFLY.** Measured
core-below-tail ratios run **0.33 to 0.51**. Solved in closed form instead:
`tailY = hullBottom + SEAT - th*CORE_F`, so the plume's own height cancels. SEAT is Cole's measured
4px — taken from the one pilot who already read as attached, not picked. axel 22.8→10.7,
freezer 22.1→11.1, decker 16.2→8.0, while **cole and juggernaut held at 8.0**: the two already
right did not move, which is the check that matters.

⚠ **SIDE ENTRIES WERE LIVING ON THE CAMERA'S OFFSET.** `offLeftX(28)` is 28px beyond the visible
edge and was always too small to hide a 73–101px jet; the camera sitting at 0..320 hid that. Pin
the camera and a side spawn puts 8px on screen on its FIRST frame. 0813x fixed the other half
(anchoring the helpers to the camera) and could not account for the unit's WIDTH from there;
`spawnEnemy` can, so the clearance is finally the guarantee that note describes.

⚠ **THE EIGHT STAGE FONTS WERE ALREADY LIVE AND I REPORTED OTHERWISE TWICE.** All eight
`bof_font1..8` are registered with 46 frames and a 46-entry glyph map, and `curFontArt()` /
`uiFontArt()` already prefer them. Two errors produced the wrong claim, both already in this file:
**grepped the DEFINITION, not the CONSUMER** (`bof_font` appears nowhere in game.js; the wiring is
the manifest key `bofFont` via `BOF.bofFont`), then **a readiness check inside the synchronous warm
burst** — `shoot.py`'s warm never yields, so 150 frames passed with zero real time and every font
read `decoded=false`. Against real elapsed time: false at 576ms, **true at 1500ms**.
**A FRAME COUNT IS NOT A CLOCK** — poll readiness against `performance.now()`.

⚠ **ONE SUITE FAILURE THIS SESSION WAS FLAKY** — "a corner run travels further sideways than a
curve" failed once and cleared on re-run with no change to that code. Re-run before chasing it.

**Suite: 2,697 ok / 3 fail** — preload count and two `_superseded/` ledger checks, all
environmental (that folder is not committed, so they cannot pass on a fresh clone).

## Previous state (2026-08-19)

**0819a — the homing was never in the muzzles, and "no projectiles" was true of every muzzle and
false of the screen.** Full writeup: `docs/PASSOVER_0819A.md`.

⚠ **EVERY `emissile` IN THE GAME RAN ONE STEERING BLOCK WITH `b.turn||0.05` AS ITS DEFAULT.** So a
round from a muzzle that calls itself straight — the bomber's rocket, `eMissile`, the tank shell,
every boss volley — curved after the player anyway. **This is why removing homing kept not
working**: 0801ea took `fk:'homing'` off the racer, 0801kf changed the diagonal file and the jungle
tank, and each fixed the muzzle it was pointed at while the mover went on steering the result.
Homing is a **GRANT** now (`b.homing`, and only on stage 1). **Renaming an `atk` row does nothing —
check the mover.**
⚠ **MEASURE THE ROUND, NOT THE ROSTER.** §230 records each missile's heading across a frame and
counts direction changes: stages 2-8 give **0 curving frames of 18,372**, with stage 1 as the
**control** — without that control the section would also pass on an engine that had simply deleted
enemy missiles.

⚠ **`enemyVolleyTick` NEVER ASKED WHETHER THE UNIT WAS ARMED.** It is keyed on `e.type` and runs on
its own clock, deliberately outside the `if(e.shoots)` dispatch (0810x). `s1jetdelta` and `cryo`
have rows in `ENEMY_VOLLEY`, so the new loop-charge jets fired **fan and rake volleys** with
`shoots=false`, `_atk='none'` and `fk=null` — three flags set on the unit and none of them reached
this path. Gated on `e.shoots===false` at that one chokepoint. **When a unit "should not be able to
do X" and does, look for the system that runs on its own clock.**

⚠ **A LOOP THE SPRITE DOES NOT ROTATE THROUGH IS NOT A LOOP.** `drawNewEnemyArt` rotates by
`e.spin`; the vault air path uses `_faceAng`. Driving only `_faceAng` flies the whole circle
**nose-south** — 0806h again. `loopcharge` drives both; §230 asserts 26 distinct attitudes.
⚠ **THE STAGE GATE IS IN TWO PLACES ON PURPOSE** — `applyNefUnit` runs after `applyS1Jet` and
overrides it (0812e), so setting the pattern in only one is silently undone.

⚠ **TWO LATENT BUGS SURFACED BY THE DENSITY RAISE, NEITHER RELATED TO WHAT MIKE ASKED FOR.**
`sepGrounded` tested `pattern==='ground'` only, so `tankhold`/`tankpatrol`/`s1tank` units were
pushed sideways by the separation pass **with no `tankDrivable` check** — "tanks into the water" by
the exact route that pass's own header promises to close (145 violations). And the miniboss gate's
`enemies.length<=7` was pinned to the old cap of 7 and counted props, so with the cap at 9 a healthy
field **held the miniboss off forever**: §202 ran 200 simulated seconds and never met the JUNGLE
CRUISER, which reads as a broken trigger and is not.

⚠ **A FIXTURE SLICED STAGE 3 WITH `split('return P;')` — A STRING THAT IS NOT IN THE SOURCE.** The
plans return `_planSorted(P)`, so "stage 3" silently included every later stage's waves. Presence
checks never noticed; the absence checks this drop needs would have false-failed on stage 4's own
`mdrone` rows.
⚠ **AND MY OWN NEW SECTION'S FIRST CUT COUNTED `eBullets` GLOBALLY** over 12 live seconds, reporting
47 rounds from a unit the assertion above it proves is unarmed — the stage-1 plan's boats. Empty
`stagePlan` when the claim is about ONE unit.

**Suite: 2,695 ok / 3 fail** — preload count and two `_superseded/` ledger checks, all
environmental (`_superseded/` is not committed, so it cannot pass on a fresh clone).

## Previous state (2026-08-18)

**0814e — the "hitbox square" miniboss is STAGE 8, and it was wearing its own projectile.**
Full writeup: `docs/PASSOVER_0814E.md`. Spawned all eight stages' minis and read the pixels
(`probe_minibosshull_0814e.html`): 1–7 draw full hulls; the HERALD OF DEATH drew two green blobs.
⚠ **THE HERALD NEVER HAD A BODY** — `mba_vr_*` is 0 registered keys anywhere (0812c's "routed
around" understated it), `nvr_*` was never built, and `heraldAnimKey` mapped the hull onto
`nev_venom_0_*`, which RENDERED is the venom ATTACK stream: droplets → helix → 203x314 spray. The
body was frames 0–3 of its own projectile at 165px.
⚠ **"SILHOUETTE IoU 1.0000" WAS MEASURED AGAINST EMPTY COMPONENTS** — any overlay scores 1.0 against
nothing. A verification whose reference set can be empty is not a verification.
⚠ **STAGE 8 IS NOW THE SPAWN CARRIER** from `CF_BOFFinalArtLock-Vol.2` — the same
intact/damaged/critical triplet convention magmaward/rimewall/olivewarden came from; stage 8 was
simply the last slot not yet migrated, which is why it was the last one broken. Same table, same
build path, warmed via `SHIPBOSS[kind].key` by existing code. Herald code stays, unassigned.
⚠ **SEVEN ART PACKS ARE NOW IN `~/Downloads`** — the full stages-4–9 lock (104 enemies, boss
rebuilds incl. stage 8's FOUR authored forms, stage-9 boss chain, Sky Citadel contract, Shadow
Blast), both stage-9 packs, both cutscene packs, thermoshock, and the Vol.2 sources. Inventoried in
the passover; each is its own drop. **Read each pack's own CLAUDE_HANDOFF/README first.**

**0814d — item 5: the dam swap has been correct, and a thousand rows off screen.**
Full writeup: `docs/PASSOVER_0814D.md`.

⚠ **TWO NOTES IN THIS FILE ABOUT THE DAM ARE STALE.** `jungle800_v3_destroyed` **is registered and
on disk** — the "RC2 does not ship a destroyed master" warning below is wrong, and the `ndam_*`
object-art recommendation that follows from it should NOT be acted on: the master swap has its
plate. Rendered, the destroyed plate is the same level with the dam breached, rubble down the
channel and water through the gap.
⚠ **THE DAM IS MASTER ROWS 0..949 — THE TOP OF THE PLATE, WHICH IS THE END OF THE LEVEL** (srcY
DECREASES as a stage runs). At the boss trigger the visible window is rows **1537..2049**, so the
dam sits **588px above the top of the screen before the fight starts**. Position taken by DIFFING
the two plates: the rows that change ARE the dam.
⚠ **THE LEVEL DOES RESUME SCROLLING WHEN THE BOSS DIES** — `bossActive` goes false so `_bossRun`
stops holding it — at the ordinary 40px/s. **1,537px at 40px/s is 38 seconds** and the flyover
took over at 6.4. Measured across the whole death, srcY went 1454 -> 1089: never within a thousand
rows of it.
⚠ **SO `damBroken` HAS BEEN FIRING PERFECTLY AND INVISIBLY FOR DROPS.** It flips on schedule, the
plate swaps on schedule, and it swaps terrain 1,089 rows below the only part that differs. 0801cr's
"swap under the peak white, camera held" was right about the swap and wrong that the camera should
stay: there was nothing to hide, because nothing in frame changed. **Every check since confirmed
the swap was HAPPENING. Nobody asked whether it happened anywhere the player could see.**
⚠ **AND THE FLYOVER STARTED BEFORE THE SWAP FIRED** — `endT` 6.4 against `damBroken` at
`dying>=6.7`, both clocks starting at `bossDie`.
**Fixed by a run-in**: `DAM_RUN_IN` (3.2s) eases the remaining scroll out when the boss dies, so the
dam arrives, the whiteout peaks over it, the swap lands under the white and the breach is revealed
as it fades. `endT` for stage 1 is **9.2** so the reveal can be watched (2.8s longer; one number).
⚠ **GATED ON `cfg.destroyed`, NOT ON `run.stage===1`** — a stage that ships a destroyed plate has a
finale worth flying to, and a later one inherits this with no wiring.

⚠ **THE MINIBOSS FREEZES STAGE PROGRESSION (`stageTimer -= dt`), SO A PROBE THAT SHOOTS NOTHING
NEVER REACHES THE BOSS.** 20,000 frames — 333s of simulated play — returned `reached=false`, which
reads as a broken boss trigger and is not.
⚠ **A LOW DIFF THRESHOLD SPREADS THE ANSWER ACROSS THE WHOLE PLATE** — at `rows>20` the dam
measured as rows 0..2332, half the level. Threshold against the SIGNAL (a quarter of the peak row),
not against zero.

⚠⚠ **THE SUITE IS NOT DETERMINISTIC AND THE "EVERY RUN" CLAIM BELOW IS FALSIFIED.** Two runs of
0814d with **no code change between them**: `2,662 ok / 4 fail` then `2,661 ok / 5 fail`. The
mover is *"every volley fired is 5-8 rounds"* — the order-dependent fixture this file already
documents as meaningless in isolation. **Do not read a 4 as that volley bug being fixed** (I
nearly did). What is NEW is that it moves at all: 0811x wrapped three fixtures in `seedWaves()`
and recorded three identical consecutive runs. Either the seeding does not cover the path this
fixture now takes, or something since reintroduced an unseeded source. **Treat 4-or-5 as the
expected band until that is chased, and read the assertion NAMES, not the count alone** — the
count alone is what would have hidden it.

**0814c — items 6, 7 and 8.** Full writeup: `docs/PASSOVER_0814C.md`.

⚠ **ITEM 8: THE BOSS DEATH SET-PIECE WAS NEVER THE PROBLEM.** `updateBoss` runs 9.4s of blasts,
debris, shake and the whiteout for every boss on every stage. Only stage 1 had the other half — a
DRAW that gets out of the way. `shipBossDraw`, `mechDraw`, `sxDraw`, `genesisDraw` and
`drawModularBoss` have **no `b.dead` handling at all**. ⚠ **AND `drawBossSprite` ALONE HELD FOUR
COPIES OF THE FADE ON TWO CURVES** (1.8→2.6 and 2.6→4.1, charring 0.30 vs 0.26). One curve now
(`bossDeathAlpha`/`bossDeathChar`), applied at **`drawBoss`, the single entry point** — five rigs
that each remember to fade is five that can forget. `_bossFade` is published so the few draws that
hard-set `globalAlpha=1` can restore to the boss's base opacity instead of to solid.
⚠ **STAGE 8'S BOSS DID NOT FADE — IT CEASED TO EXIST.** Measured **zero drawImage calls on the
frame after it dies**. `drawBoss` gated the modular path on `!boss.dead`, and the 0724bx note four
lines above describes exactly that bug — the fix was applied to the `_ship` branch and **not to
the branch the note is about**. Stage 8 has no legacy plate, so it landed on the vector fallback.
⚠ **`hitBoss` CANNOT KILL A MODULAR BOSS** — `if(boss.modular){ modularHit(dmg); return; }`
returns before the `hp<=0 -> bossDie()` check. My probe killed bosses that way and reported stage
8 as refusing to die; it was the probe refusing to kill it. Force-kill is `boss.hp=0; bossDie();`.

⚠ **ITEM 6: `kind:'eshot'` IS IN NEITHER `FIRETYPES` NOR `PROJ`, AND IT IS WHAT EVERY SHIP BOSS
FIRES.** `_shipShot` is the muzzle for every pattern of every ship boss and mini (ember, lance,
void, siege, rime, mslfan, beamfan). Every round fell through the whole draw chain to the last
rung — and `ebullet` is not a registered key, so that is `circle(3.4)` + `circle(1.6)`: **two flat
vector circles**, one size, one colour, no animation, in a game holding 252 authored `mfx_` cells.
That is the whole of "awful", and it is **not a stage-2 problem** — stage 2 is where Mike met it.
Now `deriveFireType('eshot','pellet',{h:18})`: authored birth reel off `b.t`, and the family comes
from `PELLET_FAM[run.stage]`, so the round is **the colour Mike already chose for the stage**.
⚠ **`flare` WAS THE OBVIOUS PICK AND THE CONTACT SHEET DISQUALIFIED IT** — `mfx_ea_3_` frames 0-4
are a bead and 5-7 are thin streaks, so cycling it swings the shape (0811y's trap). Render first.

⚠ **ITEM 7 CORRECTS 0813x, AND IT CORRECTS THE SOLUTION, NOT THE DIAGNOSIS.** "Stage came sliding
in instead of the lava continuing." 0813x read Mike's "have that floor render back in by scrolling
downward" as wanting the TERRAIN back and slid the master into frame. **What he is pointing at is
that the lava STOPS**: `_bossHold` pins `mapScroll`, and the bed is drawn against it, so the lava
cycled its frames while travelling nowhere. `_arenaLavaScroll` is its own clock at `ARENA_LAVA_SPD`
(40px/s, the level's own rate). **The `_gen||_mech` gate goes with the slide** — the open lava is
the ARENA's requirement, not the unit's.

⚠ **THE SCROLL LIVES IN THE DRAW, NOT THE UPDATE.** `mapScroll` is advanced inside
`drawLevelMaster`, so a fixture looping bare `updatePlay` measures it as +0 and reports the level
as dead. Drive `drawWorld` too. ⚠ **AND `drawWorld` TAKES `dt` — CALLING IT BARE MAKES `mapScroll`
NaN**, silently and permanently (NaN propagates; the level just stops). `drawLevelMaster` refuses a
bad dt now, same as the `stateT` clamp. ⚠ **NaN COMPARES FALSE AGAINST EVERYTHING**, so the probe
printed "+nan px OK" — a probe that cannot fail on a broken number is not measuring one.

⚠ **TWO 0813x ASSERTIONS PINNED THE FIX MIKE OVERRULED**, both describing 0813x's solution rather
than the requirement. Repointed and made behavioural (the lava advances while the level does not).

**0814b — item 10: the right dialogue box was built inside a function nothing else could reach.**
Full writeup: `docs/PASSOVER_0814B.md`.

⚠ **0811m BUILT EXACTLY THE PANEL MIKE WANTS AND BUILT IT INSIDE `storyDraw`.** A hundred lines of
local code, unreachable, while `thawDraw` drew a `fillRect`+`strokeRect` box in canvas BOFmil with
a hand-rolled wrap and `freezerL3Draw` drew **no box at all**. Measured on the pre-drop tree: thaw
**0 panels / 16 faux rects / 32 canvas fillText / 0 BOF glyphs**; freezerL3 **0 and 0** — not even
a bad box. `dlgBox(o)` is that body lifted out unchanged; `storyDraw` is nine lines now.
⚠ **THERE ARE TWO LEGITIMATE DIALOGUE RENDERERS, NOT THREE** — `drawCommWindow` is the MODAL one
(it dims the whole screen) and `dlgBox` is the in-play one. 0811m's note says why; it is still the
reason.
⚠ **`freezerL3Draw` USED `setTransform(1,0,0,1,0,0)` TO ESCAPE THE CAMERA**, which also throws away
the 2x backing store — it rendered at half the size of every other glyph in the game. Undo the
camera by translating `camX`, never by resetting the transform.

⚠⚠ **THE COUNTERS WENT 4/4 GREEN ON A PICTURE THAT WAS WRONG THREE WAYS.** Rule 2, inside the probe
written to enforce rule 2. All three were invisible to "authored panel + authored face + no faux
rect" and obvious in the saved frame:
  1. **the text ran off its rail** — 196x96 was sized for canvas BOFmil; the BOF face is far wider,
     and the portrait bay left a 96px column. Now every line is re-measured with `msgMeasure` at
     the height it was drawn at, against the rect `drawPanel` was HANDED.
  2. **two panels stacked** — `thawStart` fires from `beginStage(3)` for everyone and
     `freezerL3Begin` fires on the same stage for Freezer. Invisible while both were small faux
     boxes in different corners. The narration QUEUES now; the probe counts distinct panel rects.
  3. **bottom-right is spoken for** — the panel ran UNDER the EQUIPPED box, which draws after it:
     `SHOW TH`, `FEEL`, tails hidden rather than missing. ⚠ **THE OVERRUN CHECK SAID 0 AND WAS
     RIGHT — occlusion is not overrun**, and only the picture distinguishes them. 0806d's
     bottom-right was correct for a 196px box; `nequipbox` did not exist until 0812p.
⚠ **AND THE LAST ROW SAT ON THE BOTTOM RAIL** — the draw tested a row's TOP and drew its full height
below it. **Fixing that meant fixing the SOLVER in the same breath**: it counted row TOPS while the
drawer required the FOOT to clear, so it would have believed in a row the drawer refused and the
tail would have vanished silently — 0811m's truncation bug by a new route. `rowsFit(h)` is one
definition used by both.
⚠ **A FIX THAT ADDS ORDERING BREAKS EVERY TEST THAT ASSUMED THERE WAS NONE** — after the queue, the
freezerL3 probe case measured zero panels and read as a regression. It was the queue working; the
case drives the real sequence now.
⚠ **AN ASSERTION PINNED A STRING LITERAL, NOT THE RULE** — "the pilot beat uses the smiling
portrait" was `indexOf("'port_'+thaw.pk+'_smile'")`, so asking `pilotPortrait(pk,'smile')` instead
failed it on code where the pilot beat still uses the smiling portrait. Behavioural now: it wraps
`pilotPortrait` and records what the draw asks for (`yuri/smile`).
⚠ **THE PROBE WAS RUN AGAINST THE PRE-DROP TREE AND FAILED 3 OF 4.** A probe that has only ever
been green is not evidence. The fourth is the control.

~~⚠ **OPEN, FOUND NOT FIXED: THE APOSTROPHE RENDERS AS A COMMA**~~ — **CLOSED 0822a**, and it was
TWO glyphs. `FONT_RIDE` is the counterpart `FONT_DESC` never had: the fraction of leftover cap-box
space belonging ABOVE a mark (1 = baseline default, 0 = hung from cap height). Full writeup:
`docs/PASSOVER_0822A.md`.

⚠ **THE HYPHEN WAS BROKEN THE SAME WAY AND WAS ON NO LIST** — bottom-aligned, `-` reads as an
UNDERSCORE (`MID_AIR`). Only the apostrophe was ever reported. Rendering the whole punctuation row
costs the same as rendering the one complaint and is what found it. **Render the set, not the
complaint.**

⚠ **THE "DO NOT WRITE IT FROM THE ARGUMENT" WARNING WAS RIGHT FOR A HARDER REASON THAN CAUTION** —
the stage-face punctuation cells are TIGHT slices, ink bbox == full cell, zero margin on all four
sides (measured, p39/p44/p46). A tight slice carries NO vertical placement. The plate cannot answer
the question at all. `fury-dialogue-font-map.json` can, and did: against `A` at y 2..16, `'` rides
0.00, `-` 0.60, `.` 1.00, `,` 1.29. ⚠ **THE TWO ALREADY-CORRECT GLYPHS DERIVE TO WHAT THE CODE
ALREADY DID** — `.` to the bottom-align default, `,` to above 1.0 which is exactly `FONT_DESC`'s
existing drop. A table that reproduces the correct cases before it touches the broken ones is the
only kind worth trusting, and the after-render confirms `.` `,` `:` did not move by a pixel.

⚠ **STAGE 2 IS CALLED "IT'S HOT IN HERE"** — this was never only a dialogue bug. Every `stageText`
caller has it (banners, stats, menus, password), plus dialogue during the decode window, since
`msgFaceUse` returns null while `bmfReady` is false and the BMF face is the only one with real
per-glyph metrics.

**0814a — Mike's items 1, 2 and 3 are ONE defect, and it is now closed.** Full writeup:
`docs/PASSOVER_0814A.md`.

⚠ **THE VARIANT A PILOT IS HOLDING WAS NEVER RECORDED ANYWHERE.** `weaponVariant(w, opt)` answers
"what should the next crate dispense" — it reads the stage, and for Freezer's flame slot it calls
`Math.random()`. **Every runtime surface was asking it "what am I holding?"** The pickup's variant
IS baked at spawn (`spawnContainer` -> `wvar`); `applyPowerup` read it for the announce banner and
**threw it away**. `heldVariant(w)` / `run.wvars[]` is the missing half. `weaponVariant` is the
FALLBACK now, for a slot granted with no pickup behind it.
⚠ **"KEEP SWAPPING ICONS" WAS `drawPowerups` CALLING `weaponIconKey` WITH NO OPT, ONCE PER FRAME**
— re-rolling `Math.random()` at 60Hz, so a falling crate really did alternate between the
flamethrower and ice breath icons. **The comment above `WVAR_NAME` predicted this exact failure
and no call site honoured it.** A warning in a comment is not a mechanism.
⚠ **"FIRE RANDOMLY ONE OR THE OTHER" WAS `orbIsFire()` BEING `run.stage===3`** — the same orb was
fire on 3 and ice on 4, icon/element/ball/shards all flipping at a stage boundary with no pickup
involved. It reads the held variant now; `ORB_FIRE_ON_L3` is enforced where it belongs, in what
the level DISPENSES.
⚠ **FLAMETHROWER AND ICE BREATH ARE SEPARATE ATTACKS.** `flameIsIce()` was `_pilotKey()==='freezer'`
unconditionally. Every flame-gated site routes through that ONE function now. Ice breath is
exclusive to Freezer, from stage 2 (proved exhaustively: 9 stages x 8 pilots x 200 rolls).
**Stage 3 no longer returns `null` for the slot** — that withheld his flamethrower too, and stage 3
is where `freezerL3Begin` hands him one off the magma mech as an authored beat that had been
coming out as frost against its own narration.
⚠ **`nts_` IS A COMPLETE THERMOSHOCK WEAPON — 45 KEYS, ZERO REFERENCES.** A 12-frame split
fire/ice ball, **four flame shard plates and four frost ones**, an 8-point burst star that IS
0801fj's eight-way discharge, a charge reel, a release ring, an impact. "fireiceorb fires a basic
fireorb" was literal: the weapon had an icon, a name and a table row and **no projectile**.
⚠ **TEST THE FIREICE CASE BEFORE THE FIRE ONE IN `drawBullets`** — `orbIsFire()` is true for
fireice too (it IS half fire), so it would otherwise fall into the fireball's art.
⚠ **12 FRAMES, NOT 8** on `nts_orb_`. `TS_REEL_N` carries every reel's length; `%8` silently drops
a third of it and reads as a stutter.
⚠ **THE ORB AND ITS SHARDS HAVE NEVER TAKEN THE ELEMENTAL BONUS.** `attackElement` has answered
for `'orb'`/`'shard'` since 0801fn and **nothing ever asked it** — `elementMultiplier`'s only call
sites were the fireball and the flame. Mike's "all fireattacks do 2x to ice enemies" has never
applied to the weapon it was written for. Now baked onto the projectile at spawn (the shards fall
through the GENERIC collide, which knows nothing about elements). **This raises orb damage on
stages 2 and 3 — a declared rule firing, but Mike should see it.** Thermoshock at 2x on both is
MY call, not his.
⚠ **THE 0810a PARTICLE LEAK IS BACK IN `assets/game.js`, IN THESE SAME TWO WEAPONS.** The expiry
test sat at the BOTTOM of the particle loop, after the `_fbDecal` and `_iceChip` branches, and
both draw and `continue` — so neither was ever marked dead. `FIRE_ICE_FIX.md` records this as
fixed; it crossed to `gamecode.js` and not to the authoritative file. **A fix recorded as landed
is not a fix observed landing.** Test is at the top now; all three kinds drain to 0.
⚠ **AN ASSERTION FAILED AND WAS DEFENDING A LIMITATION, NOT A RULE** — "the flame slot cannot DROP
for Freezer on stage 3" pinned `weaponVariant(4)===null`, which was the only way to withhold ice
breath while it and the flamethrower were one weapon. Repointed onto Mike's actual words.
⚠ **THE SUITE BASELINE WAS RUN, NOT ASSUMED** — a clean `git worktree` at HEAD: **2,659/5/2,664**
against this drop's **2,660/5/2,665**. The first run came back 2,658/6 with the total unchanged,
so the delta was one assertion and findable in one line. Rule 3's COUNT check only works if you
know what the count was.

**New tools.** `_BUILD_SOURCE/probe_scope_0814a.js` answers **"is this identifier actually global,
or did `spawnEnemy`'s unclosed `if` swallow it?"** by asking the engine instead of the source —
CLAUDE.md records that brace-matching and line-bounding both give wrong answers there. It
correctly identifies `liveType` as swallowed. ⚠ **It also reports `ARSENAL_DRONES` as GLOBAL,
contradicting the note below — re-measure that rather than quoting it.**
⚠ **`updateBullets` IS NOT A NAME IN THIS ENGINE** — the player-bullet loop is inline in
`updatePlay`, so a bullet test needs a live stage under it.

⚠ **AND THE PIXEL PROBE'S FIRST CUT MEASURED THE LEVEL, NOT THE WEAPON.** It classified every lit
pixel in a 180x230 band and reported **143,194 warm pixels with the ICE BREATH equipped**, failing
on correct code — the stage-2 desert. **153,866 "lit" pixels in a 165,600-pixel band is the tell.**
The fix is not a better threshold: **the claim is about the ART, so sample the PLATE the draw path
asked for, alpha-masked.** Now flamethrower 60.2% warm / 0.0% cold, ice breath 0.0/79.3, fire orb
97.3/0.0, ice orb 0.3/58.5, **fire-ice 42.8 AND 28.7**.
⚠ **A QUANTITY THAT IS CONSUMED CANNOT BE MEASURED AFTER IT IS GONE** — the ray test flew the ball
200 frames then read `pBullets`, which is correctly EMPTY by then, and called that "no rays
fired". Accumulate as they appear.

**0813x — the stage-2 boss floor, and a spawn offset measured from a moving edge.** Two of Mike's
reports; both measured in pixels. Full writeup: `docs/PASSOVER_0813X.md`.

⚠ **`arenaLiquid` DOES NOT PUT THE FLOOR BEHIND THE LAVA — IT STOPS THE FLOOR BEING DRAWN.** The bed
is painted UNDER the master (0801dp), so returning before the master blit leaves the lava that was
always underneath as the only thing on screen. Nothing occludes it; nothing draws it.
⚠ **IT WAS AUTHORED IN 0806f FOR THE MAGMA COLOSSUS, WHO RISES OUT OF THE LAVA** and needs an open
surface to break. 0810q/0810s scrapped him; stage 2 fields the INFERNO REAVER, a gunship that never
touches the ground, and **the flag stayed on the STAGE**. Now gated on the boss carrying `_gen` or
`_mech`. The cfg flag is untouched, so re-casting the Colossus anywhere restores the corridor.
⚠ **SAME SHAPE AS THE 0810m SPLIT LOGGED BESIDE IT** — one flag standing in for a unit's requirement,
left pointing at whatever unit arrives next. 0810m caught the miniboss half; the replaced-boss half
survived because its symptom is only an absence, not a teleport.
⚠ **THE FLOOR NOW TRAVELS BACK DOWN INTO FRAME** (Mike's call): open lava for `ARENA_FLOOR_HOLD`
(1.1s) while the boss arrives, then a smoothstep down over `ARENA_FLOOR_IN` (1.6s), then the held
level. Downward is the level's own direction, so it reads as the level catching up, not a wipe.
⚠ **DELETING THE EARLY RETURN IS THE WRONG FIX** — it drops stage 2 into `_loopDraw`, which is
0810m's teleport. **`_loopDraw` is still the boss backdrop on stages 1/3/4/6/8 — unmeasured, its
own drop.**
⚠ **`_masterSrcY` CARRIES `srcY - _floorDy`** so the blit and the props share ONE number; an offset
only the blit knew about would re-open 0813c exactly. **`_arenaFloorT` is ABOVE `spawnEnemy`** or
its unclosed `if` would make it per-spawn state and restart the slide on every wave.

⚠ **THE SPAWN OFFSET WAS STATIC; THE EDGE IT WAS MEASURED FROM WAS NOT.** `offLeftX`/`offRightX`
returned constants — in WORLD space — while `drawWorld` runs under `translate(-camX)` with camX
following the player. Measured stage 1: **left runway 6px vs right 326px, a 54x swing from nothing
but the player's x**, always collapsing on the side the player stands on. Now anchored to
`camLeftX()`/`camRightX()` with `ENTRY_CLEAR` (64) as the guaranteed screen runway: **64px both
sides at camX 0/160/320, at w=95 and w=29.**
⚠ **EVERY STAGE IS 800 WIDE WITH camX 0..320 — MEASURED, ALL EIGHT.** The "wide stages are 1, 5 and
6" line below predates the stacked art pack and is **STALE**. That staleness is why this was only
ever hunted on stage 1.
⚠ **THIS IS WHY EVERY POP-IN PROBE PASSED IT** — the camera window is a strict subset of the world,
so outside-the-world is always outside-the-camera. **The fault was the SIZE of the runway, not its
sign, and only a screen-space measurement sees it.**
⚠ **A HALF-MIGRATED COORDINATE SYSTEM IS WORSE THAN EITHER WHOLE ONE** — helpers on the camera with
the clamp's trigger still on the world edge measured **−19px**, i.e. hull on screen at spawn.
⚠ **`inPlace` IS NOW EXEMPT EXPLICITLY**; guarded at 240 / 700 / inPlace-500, all moved=0.
⚠ **IT ONLY HELPS UNITS THAT MOVE HORIZONTALLY.** A traced bare `s1jetDelta` sat at −6px for 24
frames. **If pop-ins persist, that and the `_edgeM = w*0.66` pin (0811o/0811t, untouched) are next.**

⚠ **THIS DROP WAS FIRST WRITTEN AGAINST AN 0813g ZIP WHILE TRUNK WAS AT 0813w** and was nearly
copied over wholesale, which would have erased sixteen drops. **Check the remote's HEAD before
writing a line, not before pushing** — `git ls-remote` plus one `git log -1` is the whole cost. The
first pass also labelled itself 0813h/i/j, all three of which already existed on trunk as different
work: **a drop letter is not a private namespace.**
⚠ **NO `node` ON THAT MACHINE — headless Edge ran both the parse check and the real game.** See
§9 of the passover for the exact invocation and its three traps. **The suite was NOT run**, and the
0806f-era §180 assertions are expected to FAIL: they pin the exact line this drop replaces. Read
them before fixing them.

**0813g — MAGMA VENT is stage 2's miniboss; the roster said 40px, the ART is 223px.**
⚠ **`lavamaw` READS AS w:40,h:38 IN THE VOLC ROSTER AND ITS ART IS 223x220** (`nvl_maw_0..5`, six
frames). The stage was shrinking a miniboss-sized caldera to a speck. At 196x194 it is scaled DOWN.
⚠ **`spawnEnemy('lavamaw')` RETURNING NOTHING PREDATES THIS** — it is in `_DELETE` from 0801ip, and
that note says the ART was kept on purpose. Check whether a behaviour is yours before owning it.
⚠ **`spawnSubBoss__inner` VALIDATES NOTHING** — any string builds a generic 130x120 sub-boss with no
art. Eight candidates at identical w/h all drawing a red box is the FALLBACK, not a roster.
⚠ Two assertions pinned siege ember; Mike overruled it, so they now track his choice.

**0813e — level 7's purple halos are black edges; stage 5's MAP NODE is a volcano.**
⚠ **`BOFFI` RECTS ARE `[sheetIndex, x, y, w, h]` — FIVE elements.** Reading them as `[x,y,w,h]` made
every rect `None` and the halo script edited nothing — which SAVED it, because `nca_74.png` is shared
and a wrong rect corrupts art well outside level 7. Cell-bounded, alias-deduped, `.bak` per sheet.
1,577px converted (`nsw_circ/ring/dist/distr`, the level-7 shock effects). Alpha untouched.
⚠ **INTERIOR magenta is NOT a halo** — `nsw_barge_0`/`nsw_sentry_0` keep theirs; so do the RC2
masters, whose magenta is punched to alpha for the sludge. Only OUTER-BOUNDARY pixels convert.
⚠ **`nsw_combined` (598px) is UNUSED** — 0 references; its halo cannot reach the screen.
⚠ **STAGE 5'S MAP REGION IS THE "CENTRAL CITADEL — EMBER RISE"** (game.js:32843) but the level is
`bg:'space'` / voidbat / orbital. The ring layout and index mapping are both sound; the mismatch is
thematic and is MIKE'S map-design call. The map plate would not resolve, so polys were plotted on a
blank field — do not move one off that alone.

**0813d — the tanks were displaced from OUTSIDE their own pattern, and only 3 of 8 stages have new bosses.**
⚠ **`enemyEntrySweep` (updatePlay:14580) MOVED THE TANKS, NOT `tankpatrol`.** A setter trap on a
roadtank's `x` caught all 62 lateral writes coming from there — the pattern case moved them zero.
Removing the obvious lane-drift block inside `tankpatrol` first changed the numbers WITHOUT stopping
the slide, which is the tell. Same shape as the standing jet-displacement note. Now gated on
`_vkind==='tank'`. Residual: one unit still shows ~2px steps, not chased.
⚠ **WHEN A "FIX" CHANGES THE NUMBER BUT NOT THE BEHAVIOUR, IT IS NOT THE CAUSE.** Trap the write.
⚠ **ONLY STAGES 2/3/5 RUN `nsb_*` BOSSES** (item 5). Stages 1/4/6/7/8 still draw legacy art via
`spawnBoss`'s switch (`damkeeper` → `ovbody_intact`). FIVE unassigned new-pack bosses exist —
blacksteel, jungle_cruiser, olive_carrier, siege_ember, thorn_rime — all resolving, none wired.
The stage mapping is MIKE'S call; not guessed.
⚠ **`probe_bossart.py`'s "8 minibosses have no art key" IS A PROBE FAULT** — `SUBBOSS` is keyed by
stage number and stores art under another field. That audit is unfinished; do not quote it.

**0813c — stage 5 is space now, and the roadside signs were scrolling the WRONG WAY.**
⚠ **`storm800_rc2_master` IS A STORM PLATE.** Stage 5's master was cloud, rain and lightning for
essentially all 5120px, with ONE orbital band at ~45% — sample that band alone and it looks like
space, which is how it survived. Stage 5 now loops `norb5_arena` (its own orbital art, measured dark
and seamless: first row vs last differs 12.5/765) via the new `loopMaster` flag.
⚠ **GROUND PROPS AND THE GROUND USED DIFFERENT MAPPINGS.** Terrain shows rows `[srcY, srcY+VH]` with
srcY DECREASING, so features travel DOWN; `drawRoadSigns`/`drawStageProps` used `y - mapScroll`,
which travels UP. Measured: crater down 105px while the sign moved up 105px. `drawLevelMaster` now
publishes `_masterSrcY` and both prop draws read it. The 0810h note saying they "already stay put"
compared the two PROPS to each other and never to the terrain.
⚠ **`XART.rdy()` AND UNDECODED MASTERS FAKED THREE "NO BUG HERE" RESULTS** before this was measured —
and one probe printed a PASS having measured zero stages. Check that a probe measured something.
⚠ **STALE — CORRECTED 0822b: `cfg.props` is now `props:[]` and NO stage has a prop.** The crash
overlay went with the old stage-4 plate (see the note at that cfg). Measured live on all eight
stages: props 0 everywhere. The paragraph below is kept for the reasoning, not the count.
⚠ **THERE IS NO BRIDGE ASSET** (item 3): `cfg.props` held exactly ONE prop game-wide,
`nst4_crash_overlay`, an 800x600 pileup drawn 1:1 — the crash object Mike approved. Not deleted.

**0813b — the levels were bilinear-doubled EVERY FRAME, and that is why they looked upscaled.**
⚠ **`ctx.imageSmoothingEnabled=true` sat on the FRAME SETUP** (game.js:37729), so it overwrote the
init default before the first backdrop ever drew. `SS=2` puts the 800-wide masters on a 1600px
backing, so a high-quality bilinear DOUBLE invented a pixel between every authored pair. The
`drawLevelMaster` geometry was innocent — it draws 1:1 (`drawW→drawW`, `winH=VH`).
⚠ **AND `image-rendering:auto` BLURRED IT AGAIN** on the way to the display (index.html:36).
⚠ **THIS IS WHY A DOZEN DRAWS SET THE FLAG LOCALLY.** Sprites opted out; backdrops never did, so the
art split into crisp sprites over soft levels. Those local `=false` lines are now redundant.
⚠ **CHANGING THE INIT LINE ALONE DOES NOTHING** — measure the flag at runtime, not the edit.
Measured: stage 1 backdrop crop 21,423 colours → 13,927, and 192/192 2px column pairs uniform.
`_BUILD_SOURCE/probe_sharp.py`.
⚠ **NINE ITEMS FROM MIKE'S 0813B MESSAGE ARE STILL OPEN** — see the tail of `PASSOVER_0813B.md`
(stage-5 sky vs space, scrolling signs, the highway bridge, sideways tanks, un-replaced
bosses/minibosses, level-7 purple halos, wrong level-5 map region, background squares on space/sky,
stage-8 chain lightning). The stage-6 "door/side sky overlay" he ordered deleted was **not** deleted:
the obvious key renders as a flat blue noise field, not an overlay. Rule 1, third save.

**→ START HERE: `docs/PASSOVER_0906.md` — the newest, and read its LAST section (0906e) first:
the pilot-select rebuild, where a probe scored nine wrong sprites as 9/9 and three separate checks
had to be made able to fail before any of them was believed. Then its opening list of traps: the stage-6 carrier's hit box swallowing the one shot
its fight depends on, an 8-frame "reel" that is a glow flicker, and a retracted pilot-bank
change that would have inverted a working pilot. Then `docs/PASSOVER_0905.md` — the previous
handoff. It covers drops 0905g…0905t
(SpriteCook going live, Mike's 17-item list closing, the carrier's six phases, the Rime Wall's
telegraph), and its first section is nine MEASUREMENT traps rather than code ones: read that before
writing a probe. `docs/CARRIER_MK2_PHASES.md` carries Mike's phase spec verbatim.
Then `docs/PASSOVER_0819C.md`, then `0819B`, `0819A`, then
`docs/HANDOFF_BRIAN_0814.md` (the previous patch notes), then
`docs/PASSOVER_0814D.md`, `0814C`, `0814B`, `0814A`, then `docs/PASSOVER_0813G.md`, then `0813E`, `0813D`, `0813C`, `0813B`, `0813A`, then `0812G`, then `0812F`, `0812E`, `0812D`, `0812C`, `0812B`, `0812A`, `0811Z`, `0811Y`, `0811X`, `0811W`, `0811V`, `0811U`, `0811T`, `0811S`, `0811R`, `0811Q`, `0811P`, `0811O`, `0811N`, `0811M`, `0811L`, then `docs/PASSOVER_0811_HANDOFF.md`.**

**0813a — the flamethrower now hits what it visibly touches.**
⚠ **`flameDraw` PAINTS A UNIFORM COLUMN; `flameHit` TAPERED.** The draw is `flameHalfW(lv,1)` wide
for the plume's whole length; the hit test evaluated `flameHalfW` at the travel fraction, which
narrows to `flameBase` at the nozzle — **96px drawn against 35px tested at lv5**. An enemy inside
the visible fire beside the ship took nothing, and because the taper is invisible art-side it read
as a damage bug, not a width one.
⚠ **AND THE PLUME IS ANCHORED AT THE NOZZLE, NOT THE TIP.** `f.bot` is the emitter (at the ship);
`f.top` is the far tip. `ICE_H` shortened the ice reel by holding `f.top` and pulling the BOTTOM up
— shortening it *at the ship*, so the frost floated 27px clear of its own nozzle. Anchor at `f.bot`
and the TIP pulls back. Fire is bit-identical (`dh===reach`).
The shape is now in one place — `FLAME_ICE_W/H`, `flameHalfWDrawn`, `flameSpanTop` — and
`flameDraw` reads its scale from those, so the two cannot drift apart again.
Also: stage 2 fired **red pellets on the lava stage** via `PELLET_FAM[2]=0` (`#ff6b5a`) — not the
boss, the stage table; the reaver's charged **fire orb** (homes far, commits inside 96px, never
re-acquires); wobble + shootable rockets under the rake; the missile-lock **beep removed**; the
save menu gated on the map actually being reached.

**0812g — the muzzle flash now matches the round it fires, all 8 tiers, both weapons.**
⚠ **THE FLASH WAS CLAMPED TO FIVE TIERS** (`_mgMuzLv=min(5,lv)` at all five assignment sites), so
after 0812d gave the ROUNDS eight colours the gun lit one colour and the bullet left in another.
⚠ **AND IT RAN ON THE WALL CLOCK** — `(performance.now()/45|0)%6` on a 0.07s one-shot, so which of
four authored frames you saw depended on when you pulled the trigger. Now a one-shot off
`_mgMuzT`, exactly the correction 0811y made to the pellet.
⚠ **`node --check` CANNOT CATCH WHAT NEARLY SHIPPED HERE.** I inserted the block between the two
legacy branches, leaving `let _p87muz` declared AFTER a branch that reads it — a temporal-dead-zone
ReferenceError on every spread shot, syntax-clean. Runtime probe or nothing.
⚠ **AND IT MUST NOT EARLY-RETURN** — Cole's Aegis aura and the orbit orbs draw after it, so a
`return` deletes them whenever the gun is lit. It sets a flag; both legacy branches gate on it.
⚠ **TIER 8 DOES NOT FIRE THE MACHINE GUN AT ALL** — `coleTier()>=8` returns immediately, the fusion
cannon replaces it. Asking tier 8 for a muzzle level reads the previous shot's value.

**0812f — the boss art was unwarmed too, and the whole NEWBOSS table is dead.**
⚠ Audited all eight bosses the way 0812c audited the minis. `addPrefix('infernoreaver')` cannot
match `nsb_inferno_reaver`, so **stages 2 and 3 opened their boss fight on the hull silhouette**.
warmStage is table-driven now: any ship boss warms its own hull key, any NEWBOSS stage its idle
reel, any ship mini its hull — so a boss added later is covered by existing code.
⚠ **ALL FOUR `NEWBOSS` ENTRIES POINT AT UNREGISTERED ART** (`chopper_`, `fboss_`, `iboss_`,
`tankboss_` — absent from every namespace). `_hasNewBoss` can therefore NEVER be true and every
stage falls through; stage 1 draws the LEGACY helicopter sprite, which is what you actually see.
§221 pins that as STATE — it fails the day the art is registered, which is the reminder to finish
the wiring or delete the branch.

**0812e — the JUNGLE CRUISER is stage 1's miniboss; the quad-laser is unassigned, not deleted.**
⚠ **THE SOURCE FOLDER AND THE BUILD DISAGREE, AND THE SOURCE IS THE WRONG ONE TO READ.**
`_ART_SOURCES/BOF2_South_Facing_Ships_v1/` frames are the UN-recoloured originals; the imported
plates measure ember-red on 2, rime-teal on 3, gunmetal on 4 — every one matching its stage. All
six hulls are in use (3 minis, 3 bosses). "Filenames lie" extends to source folders.
⚠ **STAGE 6 FIELDED A UNIT LITERALLY NAMED "SUB-BOSS"** — `SUBBOSS[6]` said `'ss'` and the spawn
switch had NO arm for it, so it took the generic 130x120 default: no art, no profile, stock HP.
Nothing failed and nothing logged. Now the STORM LANCE. §220 asserts every stage names its mini.
⚠ **`shipBossDraw` NOW TAKES A `pal`** — palette-swapped hulls via `xartPalette` (cached per
key+mode, one canvas per run). A `pal` hull must ALSO warm its SOURCE key or it opens the fight on
the silhouette fallback — the 0812c bug via a new unit. §220 asserts that too.
⚠ **NINE ASSERTIONS FAILED ON A ONE-WORD CHANGE THAT BROKE NOTHING** — they tested the quad-laser
by asking what stage 1 happens to field. Test a unit BY KIND; couple to the stage only when the
claim is about the stage.

**0812d — the nca_87 pack is now the machine gun and the spread, all 8 tiers.**
⚠ **nca_87 IS NOT SLICED** — one whole-sheet key, no cell keys exist. The 4x4 / 192-pitch grid was
measured off its own alpha and is indexed directly (no manifest edit: the manifest is generated).
Rows: 0 muzzle flash · 1 round in flight · 2 impact · 3 straight + two authored diagonals + flash.
⚠ **ROW 1 IS THE 0811y TRAP AGAIN** — 50px wide at frame 0 vs 26px at frame 2, a 92% swing. Driven
MONOTONICALLY off `b.t`, holding on the last frame. Never the wall clock, never a loop.
⚠ **THE DIAGONALS ARE AUTHORED AT ±46.2°, NOT 45** — spread picks the nearest pose and rotates by
the RESIDUAL only, the idiom `nhxv_` already set.
⚠ **NEW ART MUST GO FIRST IN `drawBullets`** — both arms are chains of five `continue` fallbacks,
and drop 0720 lost an entire pack to exactly that. §219 asserts the ORDER.
⚠ **WHITE AND BLACK MUST NOT USE THE HUE SWAP** — `xartPalette`'s default `'color'` composite takes
hue from the fill, and achromatic fills have none, so both come out the same grey. It carries a
`multiply` path for black and a colour+`screen` path for white; tiers 3 and 4 need them.
⚠ **ONE SHADOWED DRAW IS NOT A GLOW** — measured every tier's halo at 14..26 of 255, present but
invisible, and tier 8's purple read BLUE under the round's own casing. The halo is its own pass now.
Tier 8's BODY is my choice (authored gold), not Mike's — he specified bodies for 1-7 only.

**0812c — the miniboss "hitbox square" is an UNWARMED HULL, on three stages.**
⚠ **A KIND NAME IS NOT AN ART PREFIX.** `warmStage` warmed `addPrefix(SUBBOSS[n].kind)` —
`'siegeember'` — while the hull key is `'nsb_siege_ember'`, so stages 2/3/4 opened their miniboss
fight on the placeholder and swapped to the real ship a second later. Stage 1 only looked fine
because 0801kd warms `'nqx_'` explicitly. `_PACKOF` now maps the three hulls and the Herald's reel.
⚠ **AND BOTH OF MY FIRST TWO ANSWERS WERE PROBE ARTEFACTS** — `XART.rdy()` is false on its first
call *because it starts the decode*, so spawning and screenshotting in one synchronous block
photographs the placeholder; and a "boxy" test based on equal row extents also fires on any sprite
larger than the scan window. **Open the PNG.**
⚠ The Herald's `mba_vr_*` plates are **not in `XART._src` at all** — routed around, not resolved.

**0812b — six art files were MISSING FROM THE WORKING TREE, deleted and never committed:**
`logo.png` and `stage1..5.png`. Restored with `git checkout --`.
⚠ **CHECK `git status` FOR ` D ` LINES BEFORE TRUSTING A 404 OR A SUITE COUNT.** This cost two boot
404s whose paths `grep` could not find (they are built at runtime from the manifest, which was
right), **eight extra suite failures** (5 → 13; nine assertions across four sections exist to catch
exactly this), and every `%` on the stats screen — `%` lives in ONE sheet in the build and that
sheet is `stage2.png`. The zip Mike already sent predates the deletion and is intact; checked.
CLAUDE.md's "two 404s at boot" is now fully closed: one was the font path (0811z), the other two
were these. Only `assets/data/ui_layout.json` still 404s, and it is optional and guarded.

⚠ **`stageText`'s third argument is named `cx` and IS THE CENTRE** (`let x = cx - total/2`).
Three stats-screen call sites passed a column EDGE as that centre: the row labels, SCORE and its
digits, and PASSWORD. So the long labels grew 60px LEFT over the portrait column — **nothing moved
into the portrait**, which is why "the rank collides with the rows" had no cause where it appeared
to. The row VALUES were already correct (`right - width/2`); that mismatch of two rules IS the
tester's "label column and value column disagree". Measure with `_tw`/`_twMix` and offset by half.
⚠ **The password is the one value that must NOT be right-aligned** — `shown` is a growing prefix,
so a pinned right edge types backwards. Left-anchored, anchor measured from the FULL password.

**Mouse: all 13 menu screens now take a pointer** (`§217` asserts it). Stage select could not use
`menuMouseList` — the flags are at authored map coords, hit-tested through the same
`S=0.75 / MX=0 / MY=64` transform the draw loop uses. ⚠ **Two-stage: click a flag to SELECT, click
the selected one to DEPLOY.** One click doing both launches a level you were only pointing at.

**0812a — the beta tester's input list.** Mouse buttons are bindable now: they go into the same
`keys` map as `pad_b0..15`, so `down()`/`tap()`/`tapAny()` and the rebind screen all understand a
click with no special case. Defaults ADDED (not substituted): fire `j,mouse0,…`, bomb `k,mouse2,…`,
retina `c,space,…`.
⚠ **`setk` IS LOCAL TO `pollGamepad`** — my first cut called it from the event handlers and would
have thrown a ReferenceError on every click. Mirror the keyboard's own two lines instead.
⚠ **Mouse binds are FILTERED OUT of `menuConfirm`** — it reads `tapAny(keybind.fire)`, so `mouse0`
would make any click both activate the button under the cursor and confirm the highlighted row.
⚠ Right-click needs `contextmenu` suppressed on the canvas or the browser menu covers the playfield.

⚠ **THE MOUSE DIES ONE SCREEN INTO THE GAME.** Audited every menu:
**mouse OK** — title, difficulty, pilot, password, options, game over, continue.
**KEYBOARD ONLY** — mode select, campaign hub, stage select, credits, stage clear.
TITLE takes the mouse and MODE SELECT, the very next screen, was dead. Fixed there; the other four
remain.

⚠ **THE OPTIONS ARROWS: THE CLIP WAS WRONG, NOT THE POSITION.** `ww/2-46` put the left arrow at
`wx+30` over labels drawn at `wx+16` ("MASTER" → "▶ER") and the right one inside the key button's
span, which is drawn after it. 0801bp had pulled them inward because at `ww/2-10` the panel clip
`rect(wx,wy,ww,wh)` cut them to slivers — that clip only ever needed to be tight VERTICALLY. Opened
26px each side; `ww/2-4` now puts them outside the frame.

**0811y — THE MACHINE GUN PELLET WAS SWAPPING A BLOB FOR A STREAK, 7× A SECOND.**
⚠ **0811v's wobble fix did NOT cover these** — it repaired the arsenal branch, gated
`if(b._boss …)`, i.e. boss bullets only. Pellets from planes/ships/jets take the FIRETYPES path.
Two different bugs wearing one description.

The picker was `['mfx_mg_2_0','mfx_mg_2_2'][floor(performance.now()/70)%2]`. Those are not two
poses of one thing: **18x20 ink 123 (a blob) against 20x45 ink 380 (a streak), +209%**.
`mfx_mg_<fam>_0..4` is a BIRTH SEQUENCE, and at a fixed draw height of 16 that toggle swung the
round's on-screen width between ~14px and ~7px in flight. Now driven from `b.t`: `000111222333444…`,
monotonic, holds on the tracer.
⚠ **AND IT WAS THE ONLY FIRETYPE USING THE WALL CLOCK** — comet, homing and missile all already
animate off `b.t`, so two pellets fired a frame apart were in step with each other and out of step
with their own flight.

⚠ **FIVE PELLET COLOUR FAMILIES WERE AUTHORED AND FOUR HAD NEVER BEEN DRAWN** — `mfx_mg_0..4` are
red/blue/orange/green/white, 25 plates, of which the game used TWO. No palette swap was needed;
`PELLET_FAM` just points each stage at its own. `T.glow` may be a function now so the halo follows
the plate. **Worth auditing `mfx_ea_`/`mfx_hom_`/`mfx_emr_` for the same two faults** — both were
invisible until someone rendered the reel.

**0811x — the laser, done properly after 0811w failed at it.** The failure was METHOD: 0811w added
tiered light additively with **no live baseline**. With a baseline taken first, two faults were
obvious and were nothing to do with tiering — **level 4 was pure white** (`#ffffff` over `#ffffff`,
reading as a hole in the screen over blue water) and **level 3 a pale mint** (`#5fe07a`, receding
where the others pop). Swapped via **`xartPalette(key, hex)`**, which composites with `'color'` —
hue/sat from the fill, **luminosity from the plate** — so the authored shading and the 6-frame
animation survive. Level 3 → `#25c94a`, level 4 → `#ffc21a` gold. `col`/`glow` moved with them or
the muzzle would have clashed with its own beam. Set now reads orange → blue → green → gold → red.
⚠ **ONLY THE TWO THAT MEASURE WEAK WERE TOUCHED** — swapping all five would be redesigning Mike's
weapon rather than fixing what he pointed at.

⚠ **TWO PROBE FAULTS INVENTED GAME BUGS.** "Levels 1 and 2 do not draw" was `player.fireCd` carrying
between tiers on one page, so `pShoot` early-returned. And the crop framed the wrong column because
it used the beam's WORLD x against a SCREEN-space canvas — the world-vs-screen fault this file
records for the launch seam, the outbound routes and the dialogue window, now a fourth time and the
first inside a probe. **`xartPalette` is now proven on a moving, animated, per-frame sprite**, which
is the hard case for the rest of the projectile palette work.

**0811w — the laser. One real fix; the visual upgrade FAILED and is reverted.**
⚠ **THE LIVE LASER HAS BEEN FIRING OUT OF NOTHING.** The v2.2 branch asks for `nlz_<lv>_m0..5` and
the manifest holds **ZERO at all five levels**, while the legacy muzzle orb was gated off whenever
the v2.2 beam was live. Orb ungated — existing authored code, only ever needed to be allowed to run.

⚠ **THE FIVE BEAM PLATES ARE THE SAME PICTURE IN FIVE HUES** — all 64x320, ink 57–62%, core width
59–63%, luminance 157–189. **The art cannot carry a tier progression.** Level 3 is a flat poster
green with almost no lit centre (why Mike singled it out); level 4 reads dirty grey. What the laser
needs is ART with per-tier internal contrast, not draw tuning.

⚠ **THE WIDTH ALREADY GROWS** — `beam.w = 14+lv*4`, 18px to 34px, driving the hit column too. My
first probe drew every tier at a constant 14 and I nearly rebuilt a progression that works. **A
probe that invents its own scale is not showing the game.**

⚠ **MY DRAW-SIDE TIERING WASHED THE SCREEN WHITE, TWICE, AND IS REVERTED.** Additive layers compound
far faster than their alphas suggest — three `lighter` passes over a plate that carries its own
light, plus the pulse blobs already there, saturate long before any one layer looks strong. **And I
had no baseline: I rendered the ART before changing anything but never the LIVE beam.**

⚠ **FRAME-DIFFING TO SIZE THE BEAM DOES NOT WORK HERE AND I KNEW THAT.** With/without diff reported
~475px lit at every tier — the whole row — because `drawWorld` reads `performance.now()` directly.
Documented in 0811m, by me, and walked into again. Use the crop; quote `beam.w`, which is read off
the object rather than inferred from pixels.

**0811v — THE PROJECTILE WOBBLE IS A 48° SPRITE FLIP, and 0811p's "closed" was premature.** The
arsenal/boss bullet branch rotated by `Math.atan2(b.vx, -b.vy)` under a ±0.42 clamp. Negating vy
puts straight-down at **±π** — exactly where every bullet in a vertical shmup lives — so **every**
value of vx clamps to ±0.42: a straight round is drawn permanently tilted **24°** carrying no
heading information, and the instant vx crosses zero the sprite snaps **48.1°**. `atan2(vx, vy)` is
0 for straight down and continuous; the same crossing now moves 0.004 rad, and straight-down means
rotation 0, which is what this branch's own "drawn exactly as authored, no flip" contract asks for.

⚠ **THE OTHER `atan2(vx,-vy)` SITES ARE NOT THIS BUG.** 20558/20756 feed a 24-way sprite index
through `mod 24`, so ±π lands on the same index; 21320 has no clamp, and π correctly points an
up-authored sprite down. **The fault was that formula COMBINED WITH a near-zero clamp.**

⚠ **AND A PROBE REFUSED MY FIRST HYPOTHESIS.** I said the wobble was bilinear smoothing on rotated
sprites, by analogy with the ship hulls (0811r), and built `probe_bulletshimmer.py` to confirm it —
it returned **25.4% churn smoothed against 28.5% nearest**, i.e. worse under my own fix. The metric
counts discrete pixel differences, which nearest maximises. The nearest-neighbour change on the
bullet pass is KEPT but on pack-contract/crispness grounds, **not** as the wobble fix. An analogy
was doing the work that evidence should have.

## ⚠⚠ THE SUITE IS **NOT** DETERMINISTIC — PROVED 0905k WITH A ZERO-CODE-CHANGE RUN

**Read this before the section below, which contradicts it and is STALE.** 0905k changed six PNG
files and nothing else — `git diff HEAD -- assets/game.js assets/manifest.js` was empty, byte for
byte — and the suite still went **3,216 ok / 65 fail → 3,214 / 67**, the two extra being the
documented corner-run pair (`cornerLR`, "a corner run travels further sideways than a curve").
Those assertions test JET ROUTING; they cannot read a stage-6 beam sprite. Across four runs this
session the count was **65, 67, 64, 67**.

⚠ **SO A COUNT CHANGE OF ±2 IS NOT EVIDENCE OF ANYTHING.** Re-run before chasing, and compare the
failure NAMES against a clean `git worktree` at HEAD rather than comparing totals — that is the
only check that separated real from flaky every time this session. The observed band is **64–67**.
The paragraph below claiming three identical consecutive runs was true of the tree it was written
against and is not true now.

## ~~⚠ THE SUITE IS DETERMINISTIC NOW — **2,505 / 221 / 5**, EVERY RUN~~ (STALE — see above)

Three fixtures (202 miniboss aura, 208 volley length, 212 curveL) run the LIVE stage plan, which
picks waves and cadences from `Math.random` — so each measured a different battle every time and
the suite returned **4, 5 or 6 failures with no code change between runs**. That is worse than an
occasional red: rule 3 says ALWAYS CHECK THE COUNT, and a count that moves on its own teaches
everyone to stop reading it. `seedWaves()` / `unseedWaves()` wrap those three. **Three consecutive
runs now give identical 2500 ok / 5 fail / 221 sections.**

⚠ **IT SETTLED ON 5, NOT 4, AND THAT IS THE FIX WORKING.** *"every volley fired is 5-8 rounds"* now
fails every run with the same numbers (6, 3) instead of one run in three. Same defect, now always
visible. A consistently red test you can attribute beats a flaky one you learn to ignore.

⚠ **BUT THAT RED IS NOT YET ATTRIBUTABLE TO THE GAME.** Run standalone at 14/17/20/26 seconds with
the fixture's own setup copied verbatim, the boat fires **ZERO rounds at every length**. The fixture
only produces volleys because of state left by the ~200 sections before it, so its result is
meaningless in isolation and **no threshold should be touched on the strength of it**. Lifting it
out means first establishing which accumulated globals the boat needs. Recorded, not worked around.

**A different count now means something actually changed.**

**0811t — the jet-speed claim, VERIFIED, and a bug 0811o put in.** `probe_jetspeed.py` measures
per-frame displacement (not a velocity read off the unit — that reports intent, not what moved it).
**`straight` is exactly 96, min/median/max.** ⚠ 0811o's claim that the edge pin caused the variance
was only HALF right: `curveL` reads 60..128 IDENTICALLY with the pin on and gated, so those two
open items overlapped rather than being one bug. With separation off the high end collapses to 96 —
the >96 excursions are `enemySeparate` doing its job, and the 60 dip is `jetTick`'s own `_entered`
clamp at x=22. Every part of the residual is a deliberate mechanism.

⚠ **AND THE MEASUREMENT FOUND A BUG 0811o INTRODUCED.** `_inField` latched when the unit's BOX was
inside `[0,W]`, but the pin clamps to `_edgeM` (`w*0.66`) — a stricter bound — leaving a band where
the latch fires and the pin instantly snaps: **one frame at 923 px/s against a 96 airspeed.**
Latching on `_edgeM` makes the transition a no-op by construction. **A fix that removes a 91px
teleport and leaves a 15px one is not finished, and only measuring the thing it claimed to fix
would ever have shown that.**

**0811s — projectile variety, and it made the screen QUIETER.** Four new volley shapes for the four
things Mike named: **`rake`** (machine gun — a 3-round burst that WALKS across its arc each volley,
not another fan), **`salvo`** (missiles, gated on `_eMslAllow()`), **`curtain`** and **`ripple`**
(screen-filling; ripple's stagger is a y offset, which IS a delay because bullets move per frame).

⚠ **"RANDOM PATTERNS" IS ROTATION BETWEEN SHAPES, NOT RANDOMNESS INSIDE ONE.** Jittering angles
inside a pattern breaks the rule this layer exists for — a pattern must hold its shape so what the
player learned still applies. Rows carry `alt:[...]` and cycle; `_volSeed` (from spawn position,
NOT `Math.random`) desynchronises units of the same type so a wave replays identically.

⚠ **SCREEN-FILLING SPANS THE CAMERA, NOT THE WORLD** — stage 1's world is 800 against a 480 camera,
so a `worldWidth()` curtain measures wide and plays thin. Same trap as the pop-in (0811o).

⚠ **MEASURED A/B, AND VOLUME WENT DOWN**: stage 1 −3%, **stage 5 −20%**, stage 7 −2%; peak on screen
169→143 on stage 5. The screen-filling rows carry `every` 7–9 (RARE — `every` is the cooldown
multiplier) and no screen-filling appears before stage 5. The baseline arm collapses every
`alt:[...]` back to its first entry, which is exactly the old table.

⚠ **`salvo` FIRING NOTHING ONCE IS THE MISSILE BUDGET, NOT A DEAD PATTERN** — `_eMslAllow()` is
`Math.random()<0.45` on stage 1. One failed roll and a dead system look identical from one sample.
Measured 23/40. A new missile source that ignored that gate would silently undo Mike's cut.

**0811r — speaker colour, typing sound, and black edges that were already there.** The cutscene
name and body now carry the speaker's own `PILOTS[].tint` as a palette swap, and the scene types
with a blip on every third character.

⚠ **THE PILOT SHIPS ALREADY HAD BLACK EDGES; SMOOTHING WAS DISSOLVING THEM.** Measured first: source
boundary pixels are **93–98% dark, magenta ~0** on every hull. `drawPlayer` blits a 226x271 cell at
h=60 — a 4.5x downscale — under the init-time `imageSmoothingEnabled=true, quality='high'`, and
measured at the drawn size **78–95% of the boundary comes out semi-transparent** (nearest: 11–19%).
A black rim at 30% alpha reads as haze, not a line. Nearest-neighbour is set around that one blit —
the contract a dozen other draws in this file already state and the player hull never did.
⚠ The trade: nearest at 4.5x samples rather than averages, so the hull is crisper AND harder
(Lizzie's roundel thins). One line to revert. See `docs/proofs/shipedge_0811r_smooth_vs_nearest.png`.

⚠ **TWO DISAGREEING TINT TABLES FOR THE SAME NINE PILOTS** — `STORY_TINT` has COLE orange
(`#ff6b3a`), `PILOTS[].tint` has him green (`#7ad63a`, matching his emblem). `PILOTS` matches the
art and wins in the cutscene; `STORY_TINT` was left alone rather than changed blind. Reconcile by
rendering both, not by picking.

⚠ **`stageWrap` HARD-CODED `null` FOR ITS TINT** — no caller could colour a wrapped block at all.
`tintC`/`tintA` are appended and optional; nine-argument callers are unaffected.

⚠ **`pcUpdate`'s typing blip tests `(C.typed|0)%3` EVERY FRAME, not per character**, so one letter
can blip twice and only its `Math.random()<0.5` coin keeps it from buzzing. The cutscene fires on
the character advancing instead. The pilot-card version is deliberately untouched.

**0811q — the cutscene fits its boxes; "wide/fullscreen" is a DECISION, not a fix.** The dialogue
ran out over the right rail because the text was laid out to the PANEL, not to its interior.
Measured off the plate: `dlg_window` is 1465x808, interior **x 0.0389 / w 0.9208 / top 0.0817**
(`DLGW_IN_*`) — the cutscene assumed 0.0199/0.9603, a column 6% wider than the frame starting 2%
left of it. The body size is solved against the box now instead of hard-coded at S(15) with "three
lines of room" assumed (three was true only of the too-wide column). New: **`stageWrapCount`**,
the same greedy wrap **without drawing** — `stageWrap` only reports its count after drawing, which
is too late to choose a size, so a block could be fitted to its width but never its height.

⚠ **THE BOTTOM RAIL CANNOT BE MEASURED DOWN THE CENTRE** — a dark star medallion sits there, so a
centre scan runs past the rail and reports h 0.915. Rails are symmetric; bottom is taken as top.
⚠ **`drawCommWindow` keeps its own looser insets deliberately** — they are wider, so its text sits
inside its frame; it was not changed blind on a surface this drop never rendered.

⚠ **FULLSCREEN COSTS SOMETHING AND IT IS MIKE'S CALL.** All ten cutscene plates are **640x480
(1.333)**; the viewport is **480x512 (0.938)**. The design space is already correct for the art —
the letterbox is 4:3 plates in a near-square playfield. `Math.max` cover crops **203 of 640 design
px, 31.7% of the width**, eating both stairwells and clipping a portrait; stretching distorts 42%.
**New plates at the playfield's aspect are the only clean answer, and `drawCutscene` already fits
whatever aspect it is handed** (SW/SH are two numbers). Art job, not a code one.

**0811p — "projectiles appear wobbly SOMETIMES" is one system, and it is fixed.** "Sometimes" was
the diagnosis: a shape that is always the same is an authored corkscrew, one that changes with the
frame time is a bug — so it was measurable without asking which projectile. `probe_wobble.py` flies
every enemy bullet kind twice over the same simulated duration, steady 1/60 against a jittering
frame time. **Ten of eleven are 0.00 lateral and frame-rate independent** (mg, shell, dart, ice,
flare, minigunT, chaingunT, bolt, emissile, groundup). One is not: the swirl missile.

⚠ **TWO CLOCKS IN ONE MOTION.** The swirl added a per-FRAME offset to position while its phase
advanced on real TIME, and `b.x += b.vx` has no `dt` either — so forward travel is per-frame and
the corkscrew is per-second, and any hitch desynchronises them. Its amplitude also scaled with
frame rate (summing a cosine over frames is `amp/(HZ*dt)`). It is an absolute function of time now,
applied as its delta. **The 60fps look is reproduced deliberately** (`SWIRL_AMP = 1.9*60/7.4`) —
Mike signed that swirl off in 0808w, so the fix is frame-rate independence, not a straight line.
Measured 27.68 steady both before and after; drift 4.84 → 1.03.

⚠ **THE WHOLE ENEMY BULLET SYSTEM MOVES PER FRAME, NOT PER SECOND** (`b.x += b.vx`, no `dt`). That
is the residual 1.03px. Putting `dt` on that line changes the speed of every enemy bullet in the
game — every `spd` in every `eShoot` call was tuned against per-frame motion — so it is a balance
change across nine stages wearing a bug fix. **Left alone deliberately; it needs Mike.**


**0811o — "ENEMIES APPEARING OUT OF THIN AIR" IS CLOSED, on all eight stages (probe_popin: 0).**
Two causes, and neither was the one the handoff's §2.3 was chasing — **no y transform was needed on
any unit; every real pop-in was horizontal**, so the drivable-band assertions that blocked the
mirror were never the obstacle.

1. **`VW` is the VIEWPORT (480); stage 1's world is 800.** Waves authored a right-side entry as
   `VW+28` = 508, a third of the way in from the real edge. `offRightX()`/`offLeftX()` now say what
   was meant (a no-op where world === viewport).
2. ⚠ **The catch-all edge pin in the enemy loop snapped ANY unit to `w*0.66` from the world edge on
   its FIRST TICK**, so no wave could ever author a side entry — measured, and the margin is a
   function of the unit's own width (`w95 → 63`, `w44 → 29`, `w60 → 40`). Its exemption list was
   **hand-written** (the `_selfPat` trap): routed jets, `volc` skimmers and plain `straight`
   crossers were absent. It is gated on geometry now — `_inField`, "has been fully inside once".

⚠ **THAT PIN IS ALSO "something outside jetTick displaces them"** — the note below, next to
"observed jet speed varies 96–138". A 91px teleport on frame one is exactly that. **The two open
items were one bug**; the speed figure is worth re-measuring on `probe_stack`'s seeded harness.

⚠ **AND THE PROBE HAD BEEN ASKING THE WRONG QUESTION TWICE.** It tested only the TOP edge (so
corner-route jets authored off the SIDE read as pop-ins — acting on that would have broken the
routes), and it read `e.x` at `spawnEnemy`'s RETURN, before `l6Crosser` and friends correct it
(so `octo`/`fang` read as `x=480`). **Four of the eight "bugs" it reported did not exist.** It
measures the full box on the first DRAWN frame now, and respects `{inPlace:1}` — a declaration
carried at the spawn site by units authored to appear where they are (a splitter's halves, a
surfacing maw), so the design is not mistaken for a bug.


**0811n — dialogue portraits, and the boats.** The speaker's portrait is in the stage dialogue
window's left bay, **mirrored** (the pack is authored facing screen-left; `drawCutscene` mirrors its
left slot for the same reason). Deliberately NOT `drawCommWindow` — that helper dims the whole
screen and is a modal, against this file's own "never hold the player in a dialogue box during
active combat".

⚠ **AND THE BOATS DO NOT FIT IN THE RIVER — that is why "boats on water" failed in FOUR drops.**
Measured: widest contiguous water on the rows stage 1's boats occupy is **32px**; the footprint
`pickWaterX` demanded was **47px**. It returned null at every x on every row, forever, which looks
exactly like "there is no water here" — so three drops were spent on WHEN to call it when the answer
was always going to be null. It tests the **keel** now (`NAVAL_KEEL`), not the beam. Two further
things the measurement separated: a one-shot solve cannot hold (a naval unit cancels the scroll to
hold station, so **the river slides out from under it**), and **two thirds of "779 boats on land"
was the deliberate `_beached` withdrawal from 0809n**. Live-on-land 252 → 2.
⚠ Fewer boats are now on screen (they move to water or withdraw rather than sitting on jungle).
That is a gameplay change Mike has not seen — if he wants more, the fix is in the wave scripts.


**0811m — five of the nine items on Mike's bug list.** The pickup icon chain (his L3 fireorb and L2
icebreath reports were ONE bug — the world pickup asked **XART** for a `micon_` key, which is
permanently false, and there were **four** element tables in the path contradicting each other;
also slots 0/1/2 had never drawn an icon at all); Decker's shotgun box (grantable since 0805i and
with **no draw branch**, so it appeared as a blank capsule); the level-1 dialogue window (bottom
left, `dlg_window`, BOF font, auto-fitted — and a **line-breaker for the BOF face at last**:
`msgMeasure` / `msgWrap` / `msgTextLeft` / `msgFitH`); and the arcade pickup banner
(type → sweep → hold → slide). **Not attempted: cinematic fullscreen, projectile wobble, projectile
variety, and the pop-in half of "enemies from thin air".**

⚠ **`micon_` IS IN THE THIRD ART STORE AND THE NOTE BELOW SAYING "the world pickups already use
iconDraw correctly" WAS WRONG** — that is why this path went unchecked after 0810r. Use `iconBlit`,
which knows all three stores, from every surface.

⚠ **THREE INSTRUMENTS IN A ROW WRONGLY REPORTED THE BANNER DEAD** — a source grep of
`updatePlay`/`drawWorld` (the call is one level down in `updateEffects`), a before/after frame diff
(the stage scrolls; ~963k pixels move either way), and a same-state double draw (this renderer
reads `performance.now()` directly, so two draws of one tick still differ everywhere).
**Same-state frame isolation is not available here. The screenshot is the proof.**

⚠ **`curveL bleeds LEFT` JOINS THE ORDER-DEPENDENT ASSERTIONS** (with §202 and the volley one). Two
suite runs with no code change between them gave 6 failures then 4. In isolation, seeded, with
separation off and on and three seeds, curveL is **-177 every time** against a -60 threshold.
Re-run before blaming a change, and read the COUNT.

The handoff
covers drops 0810s–0811j — what landed, what is still owed WITH the exact reason each unfinished
attempt failed, every trap found, and the eight new probes. 0811L is the newest drop and
supersedes its §2.1.

**Landed in 0811l:** the jet **banking channel** (a lean is now derived from the heading the
aircraft CHOSE, `_hx*_spd`, not the ground it covered — an external push is invisible to attitude,
which is what had blocked separation for a drop); **enemy separation** (`enemySeparate`, with a
formation deadzone and terrain veto, measured 50.3% → 20.0% settled burial on stage 1 and
150.7% → 52.4% on stage 4, and shown in `docs/proofs/separation_0811l_{off,on}.png`).

⚠ **AND STAGES 4 AND 6 HAD BEEN FIELDING 26x26 ONE-HP JETS THAT NEVER FIRED, for six drops.**
0810p repointed their waves onto `s1jetDelta`/`s1jetBomber`; `S1_JETS` and `NEF_S1` are keyed
`s1jetdelta`/`s1jetbomber`, so every lookup missed and the units took the generic defaults —
`26x26 hp 1 pattern sine atk NONE` against `95x105 hp 6 pattern s1jet atk mg`. The line "⚠ BOTH
SPELLINGS ARE REQUIRED" was in this file the whole time; **nothing asked, so nothing failed.**
`rosterKey()` normalises the spelling across all three tables. **This makes stages 4 and 6
materially harder and the waves may want re-tuning — Mike's call.**

⚠ **Two probe lessons from that drop, both general.** A `worst`-of-run maximum cannot tell
"stacked" from "spawned on the same point"; and an **unseeded** A/B on this game measures wave
randomness, not the change — the same arm swung 839→424. `probe_stack.py` seeds `Math.random`
and reports settled burial. **The 839 / 71.9% baselines quoted in the handoff are retracted.**

**The two 404s at boot are identified:** `assets/data/ui_layout.json` and
`assets/fonts/BlackOpsOne.ttf`. Worth checking the first before the stats-screen alignment work.


**0810s–0811b, all committed and each verified in real Chromium:** the five ship bosses (stages 2/3/5 + minis on 2/3) and ~~the Blacksteel Raptor as stage 4's miniboss~~ (**STALE — measured 0905h: `SUBBOSS[4].kind` is `olivewarden`, the OLIVE WARDEN. Blacksteel moved to stage 6 as the STORM SOVEREIGN. Read `SUBBOSS`, not this line**) — stage 4 had had NONE, its table still named the retired `subreactor`; Mike's fire orb + ice breath icons and the EQUIPPED box that was drawing the wrong one; the quad-laser's four beams and its charge phase; stage 7 on Mike's corrected plate with the sludge behind it, darkened to 50% value; the enemy volley layer and the five silent rosters armed; Mike's loopable runway; the arcade intro cards' blank panel; music on the Fury HQ cutscenes.

⚠ **The recurring failure this stretch was systems that were declared and never fired** — the quad-laser's muzzles, `_qlChg`, `enemyVolley` sharing a `fireCd` its unit's tick owns, `micon_` asked of the wrong store, `lordshadows` registered and referenced nowhere. In every case the state looked right and no pixel moved. **Render it, then believe it.**


Suite: **2,636 assertions / 234 sections / 5 failures** (drop 0813a) — the preload count, the two
`_superseded` ones, the volley round count and the naval flash families. ⚠ **If you see more than
five, check `git status` for deleted art before you debug anything** — a missing file trips nine
assertions across four sections and reads as an unrelated pile of failures.
Entry joins: **`probe_arrival.py` green on all eight stages** (see the connector section below —
and read the warning there before trusting any older arrival number).

### ⚠ THERE ARE TWO DIVERGENT TREES. READ THIS BEFORE MERGING ANYTHING.

A laptop session delivered `BulletsOfFury_0810a.zip` on 08-11. **It forked from a snapshot older
than this repo's first commit** (its `game.js` is 30,364 lines against 30,979 at `2cd089c`), so it
has *no common ancestor here and cannot be 3-way merged*. It is missing everything from 0809 on —
campaign save slots, `campPause`, the attract reel, the Fury HQ cutscenes, `xartPalette`, the
stage-1 RC2 rebuild. Copying it over trunk would erase all of that.

It is preserved verbatim as orphan branch **`laptop-0810a`** and is being ported forward feature by
feature. **Never sync that tree wholesale.** Its zip is also incomplete — 78 files short, including
`jungle800_rc2_master.png`, the whole BOF font set, `ART_TAXONOMY.json` and `shoot.py`.

**The port is COMPLETE.** All four pieces are on trunk: the TRANS re-key, transitions **2→3**
(lava→ice) and **3→4** (ice→sky→town), and the **TELL→COMMIT→RECOVER** enemy contract with
`stageHeat()`. Guarded by suite sections 133b and 133c. The only thing deliberately NOT ported is
the `ARSENAL_MINIS` consumer — see the note at its declaration. The branch stays as the record of
what the laptop tree was; nothing further is owed to it.

### Landed 0810a–0810b

**The 3-2-1 jerk is fixed.** It was three quantities plus a camera that nothing forced to agree —
at GO the ship jumped +160 x, +92 y, +14 h (a 23% pop) and the camera then slid 159px back.
`playShipPose()` is now the single pose both sides read, the launch's settle phase eases onto it,
`snapCamToPlayer()` fixes the camera in `beginStage`, and `_drawLevelRegion` draws through the same
`translate(-camX)` `drawWorld` uses. All three deltas are 0. Measured by `probe_seam.py`.

**⚠ There are TWO intro systems.** Stage 1 uses `GS.OPENING` (the runway cinematic); stages 2–9 use
`GS.INTRO` → `GS.LAUNCH`. "Stage 2's intro is the model" means `drawLaunch`. The fork is in
`beginStage`, gated on `DBG.opening && num===1 && XART.rdy('nst4b_exit')` — and `XART.rdy` is false
on its first call, so a cold boot can silently take the LAUNCH path on stage 1.

**The TRANS table was keyed by DESTINATION and read by SOURCE.** `TRANS[2]` said "water into lava,
arriving at the volcano" when stage 2 *is* the volcano. Eight keys covering seven joins, 1→2 twice,
8→9 missing. Latent only because just stage 1 was switched on. Re-keyed; its eight assertions had
been green while wrong because they were written from the table they checked.

**Lizzie's turret fired nothing, and Decker's shotgun was why.** `beginStage` never cleared
`run.dkT` despite the comment promising it, and `dkActive()` checked only the timer, not the pilot.
Both fixed and pilot-gated. Decker's shotgun itself was always correct.

**Axel's orb and laser are now runtime `xartPalette` swaps of Falva's `florb_`/`fllaser_`.** Note
this is *not* the `aorb_`/`nadb_` hue-rotation Mike rejected in 0805d — different source art (her
helper balls, not her charge orb) and a live swap rather than a baked second copy. Verified by
`probe_palette.py`: hue moves ~100°, luminance holds within 0.05.

**The ARSENAL MINI TIER is live** — caldera on 2, frostbite on 3, dambreaker on 4. Mike: "those
are enemies we have."

⚠ I blocked on this once for the wrong reason, so the correction is worth keeping: I read
`ARSENAL_MINIS` as feeding `SUBBOSS` and refused to wire it. **It does not.** It is a separate,
lighter tier that arrives mid-wave EARLIER than the sub-boss, with no WARNING banner and no scroll
hold, so a level reads mini → sub-boss → boss. Nothing is displaced, and the suite now pins both
halves. The stage assignment is Mike's own, recorded verbatim in the laptop drop: *"that dambreaker
isnt the same miniboss I have in level 1 currently"* — so level 1 keeps its quadlaser and
dambreaker moves to 4. The old `{1:'dambreaker'}` keying was simply wrong.

⚠ **AND I WAS WRONG THAT THE ARSENAL BLOCK WAS ALREADY HOISTED.** I read grep line numbers as
proof of scope. `spawnEnemy`'s unclosed `if` swallows everything below it whatever column it sits
in, so `ARSENAL_DRONES`, `ARSENAL_MINIS`, `arsenalDroneArt` and `arsenalDronesFor` are ALL still
function-scoped — the laptop's "dead systems" finding was right about trunk too. The mini tier is
now hoisted above `spawnEnemy`; **the other four are not**, and anything outside `spawnEnemy`
reading them is silently getting `undefined`. Left for its own drop because it has a real blast
radius. When it bit, the suite reported **0 failures with the count down from 2,421 to 1,567** — a
crash wearing a pass, rule 3 exactly. Always read the COUNT.

### Fixed in 0810f — Mike's bug list

- **Lizzie's MG was barely faster than the primary.** 0.16 against ~0.20; now 0.075. Damage
  untouched at 7 — that was measured for the one-or-two-shot brief and was not the complaint.
- **Both loaned weapons now expire.** 15s each, and they die with you. The mount previously had
  NO expiry at all and Decker's ran 24s. `dkEnd()` / `lzMountEnd()` are single exits shared by the
  clock and the death path so they cannot drift apart.
- **The stage exit drew TWO ships** — `drawWorld` draws the real player, and `drawFlyover` drew
  another on top. It now drives `player.y`. The fade also started at 1.25s against a 1.35s hover,
  so the ship faded out where it stood instead of leaving; beats are derived now.
- **The stage-3 crate wore an ice orb over a fireball.** `weaponIconKey` was right all along
  (verified at runtime); the FALLBACK substituted `ice_icon_` with no `orbIsFire()` check, and it
  runs for every pickup because `XART.rdy` is false on its first call. It no longer substitutes
  when the element would be wrong.
- **Level 4's waterfall was in a second table.** 0801ku nulled stage 4's `liquid` but left
  `FALL_FOR[4]='nlf_water'` plus a FULL-WIDTH drop `{y:2904, x0:0, x1:799}`. Removed.
- **`enemyEntrySweep` had no caller for two drops.** It ported cleanly in 0810d and its one call
  site — in the enemy update loop — did not come with it. **When porting a function, grep for
  the CALL SITE, not just the definition.**

### Probes added — all four drive the real game in real Chromium

| tool | proves |
|---|---|
| `probe_seam.py` | ship/camera/terrain deltas across an intro→PLAY seam |
| `probe_weapons.py` | what `pShoot()` actually puts in `pBullets`, all nine pilots |
| `probe_palette.py` | a palette swap moves hue and holds luminance, i.e. is not an overlay |
| `probe_arrival.py` | the opening's last frame and PLAY's first are the same picture (0/393,600 px) |
| `probe_enemies.py` | per-unit BLIT COUNT and SPAWN position — invisible vs vanished vs pop-in |
| `scenario_seam.js` / `scenario_special.js` | drop `shoot.py` into the launch, or into a live special |

⚠ `probe_seam.py` runs its whole sequence in ONE `evaluate` — deliberate, because the game takes
`dt` from `performance.now()` and stepping one frame per `evaluate` gives every frame a `dt` of
~1.6 **seconds**. But that means it hits the `--warm` trap: lazily-loaded art never arrives, so
`mapScroll` reads 0. Trust it for ship and camera, never for terrain.

⚠ `shoot.py` captures inflate `dt` between shots — each screenshot is a separate `evaluate`, so the
next frame sees the real wall-clock gap as its `dt`. A 6.3s launch finishes in far fewer captures
than `--seconds`/`--fps` implies.

⚠ **Section 202 (miniboss shield aura) is FLAKY.** It simulates 200 seconds of play to reach the
miniboss and its result depends on state left by earlier sections — it failed once and passed on a
re-run of the identical file, and the same play loop reaches the miniboss every time in isolation.
Before blaming a change for it, re-run, or lift the loop into a standalone probe.

**The repo is now git.** `SETUP.md`'s move happened; `core.autocrlf=false` is pinned locally so a
revert restores byte-identical files. A second session is wiring the bosses in the same working
tree, so commits interleave — check `git log` before assuming a change is yours.

**`shoot.py` now composites all three canvases** (`#hud`, `#equipcv`, `#screen`). It only grabbed
`#screen` before, so the HUD and equipment box were invisible to the one tool that proves pixels.
Long warms plus many captures still exhaust the renderer — take deep warms and sequences in
separate runs.

**Done in the 0809 drops:** campaign save slots (3, localStorage) with a session-only CONTINUE;
stage 1 rebuilt from RC2 (flipped, ocean punched to alpha, coast re-measured to 4605, two-tower
bridge mirrored, zero magenta); stage 1–3 enemy rosters from the art lock, halo converted to a
black edge, with baked damage states replacing procedural vents; barrels/props with radius splash
and chain detonation; stage 1 waves finally fielding the naval opening and the barrel dumps (6
types → 14); the three elites revived (`el_em`/`el_lr`/`el_cs`, six waves that spawned nothing);
player impact FX and muzzle flashes for every weapon; the EQUIPPED box (it asked for `micon_*`,
which has never existed — 18 icons extracted from `nia_icons`); cap-height glyph metrics.

**Done recently:** stage 1 roster built from `CF_BOFFinalArtSources-Vol.2` (16 units sliced, halo
converted, black-edged, flash + black camo, unit 12's wing repaired across a cell boundary);
naval and tank behaviour tables; jet routes with banking; the BOF font made the single face for
stage banners and all UI; menus backable via `menuBack()`; keyboard password entry.

**Known open:**
- `_superseded/` does not exist and is not recoverable — gitignored, so it was never in a drop
  zip, and it is in none of the four full-build archives. Its two assertions now FAIL rather than
  throw (a throw there killed the run at section 149 and looked like a pass). Git is the
  reversibility mechanism it existed for; decide whether to retire them.
- **The stage 1 dam ending — read this before touching it, there are TWO dams.**

  The art exists. `ndam_intact` / `ndam_damaged` / `ndam_breach` / `ndam_destroyed` are in
  `assets/game/`, registered, 244–254×350, magenta-keyed. De-keyed rect of `ndam_intact` is
  (10,28)–(231,317) = 222×290. I twice recorded this art as missing; both times wrong. **Search
  `assets/game/` by filename before concluding art is missing** — not just the RC2 pack, not just
  the atlas cells.

  ⚠ **But `ndam_*` does NOT overlay the dam painted into the plate.** Template-matched
  `ndam_intact` against the top 1000px of `jungle800_rc2_master.png` across scales 1.0–3.8: best
  mean-abs-diff **37.26**, which is noise — a true match on identical art scores under 8. (Best
  candidate was scale 1.4 at (251,155); not a match.) **Don't repeat this test.**

  So the two mechanisms are for different things:
  - `cfg.destroyed` → `stageMasterKey` is a whole-master key substitution. It needs a destroyed
    800×4800 RC2 master, which RC2 does not ship. Wrong tool for `ndam_*`.
  - `ndam_*` is OBJECT art — keyed, 222×290, four staged variants. Meant to be **drawn as** the
    dam, not composited over the painted one.

  Recommended: the boss arena uses the `ndam` object as the dam it fights at, progressing
  intact → damaged → breach on damage tiers and → destroyed on the kill during the white flash.
  Uses the art as authored, needs no new plate. **Coordinate first — the boss is being wired in
  another chat; check `git log` before editing boss code.** De-key by flooding from the border
  (never a colour-match sweep), despill the rim rather than deleting it, halo → black edge.
- ~~The pilot-card hint row renders ENTER as "BNTBR"~~ **fixed in 0809q** — it was the tint, not
  the glyph map. See "A flat tint destroys the glyph" above.
- Stage 1 fields no camo tank variants yet (`s1tankheavy_b` and friends are registered, unused).
- Camo (`_blk`) exists for stage 1 only. Stage 2 is volcanic and stage 3 frozen; black is the
  wrong scheme for either and picking one is Mike's call.
- The stats screen is misaligned in the browser — labels sit ~half a row above their bars, and
  COLE/RANK collide with the first two rows. Correct in a Python render, wrong in the game.
- ~~Cole's portrait shows the `crash` emotion at rank B; the table says `laugh`.~~ **CLOSED as
  stale, measured (0814f).** `SC_FACE.B='laugh'`, `scPortrait` returns `port_cole_laugh` both COLD
  (one-shot, the way a real run reaches it) and warm, the stage-clear screen draws it, and the ART
  under that key rendered IS a laugh — all seven cole emotions contact-sheeted in
  `probe_coleface_0814f.html`, none swapped. Fixed by the 0807o stage-clear rebuild; the entry
  outlived the fix.
- ~~Two 404s at boot.~~ **CLOSED (0814g).** The font was fixed in 0811z (`assets/game/`, file on
  disk, measured). `ui_layout.json` now SHIPS as a literal-`null` JSON default — 200 over http, the
  game's `if(d)` guard no-ops, `uiRect` returns its fallback; all six links measured in
  `probe_uilayout_0814g.html`. **And the 404 was hiding a real bug:** the UI editor loaded AND
  saved `assets/ui_layout.json` — one directory up from the `assets/data/` path the game fetches —
  so every layout Mike saved went to a file the game never reads. Both editor paths fixed.
- ~~The `validate_antipatterns.py` hook errors on every write.~~ ~~**CLOSED as stale (0814g)** — no
  hook config referencing it exists anywhere on this machine (user-level or project settings, both
  checked).~~ ⚠ **RE-OPENED 0905, AND 0814g's METHOD IS WHY IT WAS MISSED.** It fires on every
  `Write|Edit|MultiEdit` again, blocking-with-an-error while the edit itself lands. **It is not
  ours and it is not in any settings file** — it ships inside the **Pixeltable plugin**
  (`plugins/.../plugin_01Hukt…/hooks/hooks.json`, `PostToolUse` matcher `Write|Edit|MultiEdit`),
  installed for unrelated work. 0814g grepped user-level and project `settings.json`, concluded no
  config referenced it, and closed the entry. **A PLUGIN-SUPPLIED HOOK IS INVISIBLE TO A SETTINGS
  GREP** — plugins carry their own `hooks.json` and register it themselves, so "not in settings"
  never meant "not configured". Grep the plugin tree too, or read the error's own path: it names
  the owner.
  Measured before blaming the script: the file EXISTS, and run by hand with `{}` on stdin — at both
  the all-backslash and the mixed-separator form of its own path, under the same interpreter the
  error names — it exits **0** silently. So the script is innocent and the failure is in how the
  harness invokes it. Cosmetic here (Pixeltable is used by nothing in this repo); uninstalling that
  plugin, or dropping its `PostToolUse` block, ends it. **Do not "fix" the script.**
- ~~Jets: observed speed varies 96–138 even on `straight`.~~ **CLOSED and MEASURED in 0811t**
  (`probe_jetspeed.py`). **`straight` is exactly 96 — min, median and max.** The residual on
  CURVED routes is fully attributed and every part of it is deliberate: the >96 excursions
  (125–143) are `enemySeparate` pushing a jet clear of another unit (capped at `SEP_CAP`), and
  the 60 dip on `curveL` is `jetTick`'s own `_entered` clamp at x=22 pinning a jet that reaches
  the left margin. ⚠ 0811o's claim that the edge pin caused this was only HALF right — `curveL`
  reads identically with the pin on and gated, so the two open items overlapped rather than being
  one bug. `enemyEntrySweep`'s blanket exclusion of routed jets dodges the *old* banking coupling
  (removed in 0811l) and can now be reconsidered on its own merits.
- Stage 1 pop-in: **CLOSED in 0811o**, 0 on all eight stages.
- Two 404s at boot: **CLOSED** — the font in 0811z, `ui_layout.json` in 0814g (shipped `null`
  default + the editor's wrong save path fixed; see the entry above).
- Stage 1: 2 of 29 units still appear on screen rather than entering, both at (21,67).
- `mfx_` (252 cells) is marked DELETE in the taxonomy but is the **live** art for every enemy
  pellet and missile. Confirm with Mike before removing.

**Cinematics are wired.** The arcade reel runs after the ColeForge logo (`GS.ATTRACT`, any button
to the title) and is a **demo, not a slideshow** — three beats per pilot: the authored `aintro_*`
plate with **nothing drawn over it**, a cross-fade to their card, then the real game. The demo sets
`run.pilot`, calls `beginStage`, and drives `updatePlay`+`drawWorld` directly the way the harness
does; the ship climbs in from below the bottom edge and `startSpecial()` fires the pilot's ability
on cue. Nothing is baked, so it cannot go stale when a weapon or a stage changes. `PRESS START`
blinks over the demo only — a cabinet never puts its chrome on the pilot art.

⚠ **`beginStage` drives the state.** It runs the stage card and launch sequence and hands the
screen to `GS.OPENING`, so anything calling it from another state must take the screen back
immediately (`setState`) or its own draw is never reached again. `updatePlay` has no state gate of
its own, which is why the demo runs fine under `GS.ATTRACT`.

⚠ **The arcade intro pack had Decker and Freezer swapped** — the pack's own folder names, not the
registration, which was byte-identical to source. Rule 1 one level further out: distrust the
*source directory* names too. The other seven check out against `port_*_idle`.

**The arcade plates are rebuilt as `background + pilot-layer` and their panels are DRAWN**
(`drawAintroPanels`). The pack's flattened composite carried both panels — a faux rounded box with
PILOT DEPLOYED in a mono face, and another with the name in a generic sans — and the bottom one was
painted directly over a proper authored HUD frame the background already had. Now the top is BOF
text with a rule under it and no box, and the bottom is `dlg_window`, per Mike. Both lines
shrink-to-fit; JUGGERNAUT and PRINCESSES OF THE SKY both reach the frame at nominal size.

Drawing the name from the pilot key makes the Decker/Freezer swap **structurally impossible** to
reintroduce. The affiliations ("ORDER OF THE MATRIX", "PRINCESSES OF THE SKY" …) only ever existed
as baked pixels — they are transcribed into `AINTRO_AFFIL` and exist nowhere else, so do not
regenerate the plates from the pack without carrying that table forward.

`attractIdleTick` is defined and **never called** — the 12-second idle trigger is dead code.

**The campaign is not backable.** k/backspace/escape no longer exit `CAMPHUB`/`STAGESEL`/`PILOT`
in campaign mode — they open `campPause`, a glowing `dlg_window` holding the four authored buttons
(`btn_save`, `btn_load`, `btn_options`, `btn_exit`; EXIT GAME *is* RETURN TO MAIN MENU, per Mike).
The point is `campaignEnd()`: one place that knows the campaign is over, which a stray back key
never gave us. Checked before `menuBackTick` so one press cannot be read as both.

⚠ **Campaign persistence already existed** — `campSnapshot`/`campWriteSlot`/`campReadSlot`/
`campApply`/`campSlotUsed`, keyed `bof_campaign_slot<i>`, with CAMPHUB's own save/load flow. I
duplicated the whole thing before noticing (`CAMP_SLOTS` redeclared). **Grep for `camp` before
adding campaign state** — the save system is far down the file, past the hub drawing code.

**Cutscene portraits face each other** — every pose in the pack is authored facing SCREEN-LEFT
(Axel's drawn pistol is the giveaway), so `drawCutscene` mirrors the LEFT slot only.

**`xartPalette(key, mode)` is the panel palette swap — use it, not `xartTint`.** `xartTint` is a
`source-atop` flood, the same overlay that flattened the font's drop shadow into the E→B bug; on
`dlg_window` it erases every bevel and rivet and leaves a coloured slab. `xartPalette` preserves
luminance per mode: `black` multiplies toward a dark neutral (`'color'` **cannot** darken — black
has no hue or saturation to donate, so it only desaturates), `white` strips the silver's blue cast
then lifts, and any hex uses `'color'` so the metal keeps its shading. Cached per key+mode.
The pause menu is full-screen: black frame on the root, silver kept on save/load, slots red /
white / blue. The Fury HQ scenes now have a state to run in
(`GS.CUTSCENE`): `HQ_SCENES` carries all eight ensemble scenes from ColeForge's own cutscene bible
verbatim, `drawCutsceneState` types a line at a time over `drawCutscene`, and `hqTrigger(when,
stage, next)` fires them at the boundaries the bible names — `pre` 1 and 8, `post` 1/3/4/6/7/9.
It is campaign-only, plays each scene once per run, and calls straight through to its continuation
when a stage has no scene, so arcade and every unscened stage are untouched.

Two slots, and a speaker keeps its side: whoever talks takes the slot the PREVIOUS speaker is not
in, so the listener stays on screen dimmed instead of the portraits swapping sides every line.

## THE ENTRY CONNECTORS ARE BUILT — all nine stages (drop 0810j)

Mike's 0810i brief is in `docs/HANDOFF_CONNECTORS.md`. The **entry** half is done and measured.

Every stage now flies a connecting section of its own animated flat, with the level's own first
frame **butted directly onto it**. One mechanism, both intro systems: `entryConnectorDraw(stage,dy)`
next to `TRANS_FLAT`, driven by `launchConnDy()` on the launch path and by `openingDrawArrival` on
stage 1's. It keeps the load-bearing decision from 0810e — it calls `drawBG(0)` under a translate
rather than reimplementing the master blit — so "the last cinematic frame IS the first play frame"
stays structurally true instead of a claim to re-verify.

**Measured, honestly this time: 0 differing pixels of 299,842 on six of eight stages** (stage 2: 13
px, stage 4: 6 px, stage 5: 0.64%). `python3 _BUILD_SOURCE/probe_arrival.py` runs all of them.

### ⚠⚠ THE OLD "0 of 393,600" NUMBER WAS NEVER REAL. Do not cite it.

`probe_arrival.py` grabbed the canvas on the `play` branch **without stepping first**. The state
flips at the END of `drawOpening`, inside a step that has already drawn a cinematic frame — so the
"first play frame" was that cinematic frame, and the probe compared two consecutive cinematic
frames. Both static by then, so it returned 0 differing pixels *whatever the handoff looked like*.
It could not fail. That number is quoted in this file's history and in the handoff doc as the bar
for this work, and it was measuring nothing.

Same family as the `probe_seam.py` lesson one step further out: that probe RECOMPUTED the value
under test, this one READ THE WRONG FRAME. **A probe must draw the frame it intends to measure,
then read it.** With that fixed, three real seams appeared that had been invisible for two drops:

- **CRT SCANLINES WERE PLAY-ONLY.** `drawWorld` ends with `drawScanlines()` — a black row every 2px
  at 8% alpha — and no cinematic ever drew them, so every other row darkened the instant PLAY took
  over. Invisible on a dark stage and to every state-based check; on stage 1's bright water it was
  **half the pixels in the frame** moving at the handoff. Both cinematics draw them now.
- **THE LEGACY RUNWAY DREW ON ALL NINE STAGES.** `seqRunway` returns null for every stage but 1
  (Mike, 0801bf: "only stage 1 gets the runway intro") and `drawLaunch`'s else-branch drew
  `X.get('runway')` anyway. The suite asserted "no OTHER stage flies a runway" and passed, because
  it asked the *table* while the pixels came from a different path. Rule 2, in one line.
- **STAGE 6's ENTRY WAS TWO DEAD REFERENCES AND A STALE COLOUR.** `nsky6_par` — the cloud deck its
  sky branch asked for — **is not a registered key** and never drew a pixel. What stage 6 actually
  showed for ten seconds was `SEQ[6].fill`, `#2a6ac0`, DAYLIGHT BLUE left over from before the
  stage became the night cloud sky fortress, and then it cut to a night level. That is "stage 6's
  is broken and horrible", entirely. Connectors read `_levelCfg`, never SEQ's stale copy.

`_drawLevelRegion`, `_region` and `_liquidFrame` are **deleted** — the widening-clip reveal and the
band tiler that served it. Six assertions moved with them (sections 47, 49, 62, 133b) rather than
being dropped; the camera guard now names `entryConnectorDraw`.

⚠ Source assertions that read `drawLaunch.toString()` see **comments too** — the first cut of the
new ones failed because the comment explaining what was removed named what was removed. They strip
comments now. A source assertion a docstring can defeat is not measuring anything.

### Still open on this brief

- **The craft draws twice at the join.** `drawLaunch` draws the ship and a hand-rolled `nthp_`
  plume itself; PLAY draws the player through its own path. Nothing forces them to agree — the same
  shape as the pose seam 0810a fixed, one layer in. It is the whole of the residual 2.5–4.3% in the
  probe's "whole band" column. The fix is 0810a's: one draw, read by both sides.
- **The ship is INVISIBLE on PLAY's first tick, every stage, every time.** `player.reset()` leaves
  `invuln` at 120 and the player draw hides it on a 4-on/4-off blink
  (`Math.floor(player.invuln/4)%2`). It was solid a frame earlier in the cinematic. This is a second
  live cause of "clips it in and out" — 0810a fixed the height pop, not this. Whether a fresh stage
  start should carry visible i-frames at all is **Mike's call**, so it is left alone.
- **Stage 5 is the only stage above 0.01%** (1.09%), and it is now diagnosed: `drawWorld` draws
`l5FieldDraw` (orbital hardware, asteroid belt) and `l5RocksDraw` for stage 5, and those live in
drawWorld rather than in `drawBG` — so the connector, which calls `drawBG(0)`, cannot include them
and the field pops in on PLAY's first tick. Fixing it means either moving the stage-5 field into
drawBG or having the connector call it; both are stage-specific and the field is dynamic, so it is
left recorded rather than guessed at.
- The seam between flat and level is a **hard butt-join**, not feathered. That reads as a direct
  connection and matches "no more fake transitions"; if Mike wants it blended it is a small change.
- Stage 9 has a `_levelCfg` case and a connector entry but **no `STAGES[]` entry**, so it is off the
  probe's default list and `beginStage(9)` has no `curStage`.

## THE STAGE-2 EXIT IS BUILT TOO (drop 0810k) — `probe_exit.py`

> "Level 2 boss cuts to the lava instead of a connecting section at the end of the level and
> another one to lead us to the cinematic that we can scroll infinitely."

**He was describing two cuts and both were real.** `outboundDrawLavaIce` drew the master through a
modulo loop keyed off `o.scroll`, which starts at 0 — and `sY = H - (0 % H) - VH` is `H - VH`, the
**bottom** of the plate. So the boss died at the top of the level and the volcano jumped straight
back to the level's **first frame**; then `tflat_lava` wiped down over it. Invisible to every state
check, because mapScroll, camX and the player were all exactly where they belonged. Only pixels can
see a wrong picture drawn in the right place.

`exitConnectorDraw(stage, dy)` is `entryConnectorDraw` run the other way: the join sits at screen
`y = dy`, the level below it via `drawBG(0)` under `translate(0,+dy)`, the connector surface above.
At `dy = 0` the outbound's first frame **IS** PLAY's last frame — **0 differing pixels of 299,842**,
measured. Past `dy = VH` the level is gone and the flat tiles on alone, so it scrolls for as long as
the cinematic wants and cannot run out. That is the "infinitely" half, as a property of the
construction rather than a length someone has to guess.

`levelScrollRange()` is new and was the missing piece: `drawLevelMaster` computed the level's length
inline and nothing else could ask, which is *why* the routes looped from an arbitrary offset. The
route now spends its travel on whatever scroll the level has LEFT first — the caldera genuinely
passes behind — and only then on `exitDy`.

⚠ **The ice-never-leads-the-lava ordering is structural now, not incidental.** It used to hold
because the lava arrived as a timed wash that always finished first. With the lava joined on, how
long it takes to own the screen depends on how much level was left when the boss died, and a boss
that dies early leaves scroll behind it. The freeze clock therefore does not start until
`exitDy >= VH`. Section 133b's assertion moved onto that quantity.

**Scanlines were missing on the way OUT as well** — `drawOutbound` now draws them, so leaving a
level no longer snaps them off just as arriving used to snap them on.

**Still open here:** the 1→2 water and 3→4 sky-town routes still use the old loop-and-wash and have
the same first-frame jump. They were not touched because Mike named level 2 and both are signed off,
but `exitConnectorDraw` is generic and they should move onto it. `probe_exit.py` defaults to stage 2
for exactly that reason — point it at 1 or 3 and it will fail honestly.

## THE MINIBOSS BUGS (drop 0810l) — one fixed, one NOT REPRODUCIBLE

**Miniboss 1's white flash is fixed, and the cause was an unreachable branch.** The hit always
registered — `hitSubBoss` took the hp and set `b.flash` — and nothing ever drew it, because the
quadlaser's body does not read `b.flash` at all. Its pulse is driven by `_qlArmor`, and `_qlArmor`
was only ever set on the BLOCKED path, which `return`s before the hull can open. So the draw's
`_sealed ? blue : amber` had an amber half that **could never run**: the hull could only pulse while
still sealed, the exact opposite of the point. One assignment makes it reachable, and the colour is
white per Mike (0807b's own rule was "do not let the hull flash white until you break all the
turrets" — by then they are broken). Its assertion moved with it.

**A `//` comment had swallowed a statement.** `b.hp-=dmg; b.flash=0.18;   // long enough that a
single hit registers visually if(typeof stageStats!=='undefined')stageStats.dmgDealt+=dmg;` — the
comment ran on past "visually" and ate the line. **No sub-boss damage has ever reached the stats
screen**, on any stage. Nothing threw; the number was just quietly wrong.

### ⚠ "The miniboss on level 2, broken" DID NOT REPRODUCE — and the probe that said it had lied

`probe_boss.py` first reported **0 blits** for BOTH minibosses, with the art polled ready, the body
key resolving, the unit alive and on screen, and `subBossActive` true — every branch the draw tests
was correct and the count still said nothing was drawn. **A screenshot showed both units drawn in
full, health bars and all** (`docs/proofs/miniboss_0810l_both.png`). Wrapping
`CanvasRenderingContext2D.prototype.drawImage` and then calling `drawSubBoss()` by hand does not
count what the real frame draws.

So the verdict in that probe is now a **frame diff** — render with the unit, render without it, see
whether the picture changed. Stage 1 moves 401,466 px, stage 2 moves 174,574 px. Both draw.

**This means level 2's miniboss is not invisible and not missing, and I could not find what Mike is
seeing.** It spawns, enters, reaches the playfield and draws its damage states. Ask him what
"broken" looks like — does it not take damage, not die, not block, arrive at the wrong point, or
something else. Do not "fix" it blind.

**DONE 0810n — see the gauge section below. Superseded note:** (handoff section 3, "The hud and fills, remove
and make your own please"). The `nbb_`/`nmb_` art fills are still what draws, through
`drawHealthBarV2`. ⚠ `drawHUDCustom` returns early and only `drawHUDCustomImg` reaches the boss
gauge — whatever replaces it must be reachable from the path that actually RUNS, and given the
above, prove that with a frame diff rather than a blit count.

## STAGE 2's MINIBOSS AND BOSS (drop 0810m) — Mike's 0810m report

> "It cuts to this broken drill tank I told you to remove, teleports me to a animated lava tileset
> section from where i was on the level and he does absolutely nothing."

**THE TELEPORT WAS ONE FLAG DOING TWO JOBS, and it fires on every stage, not just 2.** `_bossRun`
is `bossActive || _sbRun`, and the arena block keyed off it does two things that are both a hard
change of place: `arenaLiquid` stops drawing the master and leaves the animated lava bed (authored
for the stage-2 BOSS, 0806f), and `_loopDraw` maps the master by `mapScroll % H` instead of by
`scrollFrac` through `rangeSrc` — **a different mapping of the same plate**, so switching to it
jumps the terrain to an unrelated part of the level. Every miniboss on every stage was doing that.
Split into `_realBossRun` (arena) and `_bossRun` (hold the scroll). The miniboss hold was already
implemented where mapScroll stops advancing, which is all Mike's rule asks for.

**The Obsidian Drill Tank is retired** — `DEAD_SUBBOSS`, same as subreactor. "He does absolutely
nothing" was literal: it has no attack case of its own.

### The Magma Colossus build — one fixed, two diagnosed and NOT guessed at

**Fixed: the torso now draws LAST.** It was drawn first with every seated limb painted over it,
against this file's own note ("drawOrder is back-to-front for painting, torso last so it sits on
top"). That is "overlaying instead of underlaying" — nothing tucked behind anything.

⚠ **A NEAR-MISS WORTH KEEPING: there are TWO contracts in this file and the wrong one fits.** The
MECH BOSS header guarantees every component is a locked 384x384 canvas that composites at (0,0)
with 0 channel difference. I applied that to the genesis seated draw and it is WRONG — GENESIS's
own header says `mbg2_p_*` are "the sprites cut from Mike's sheet — the loose limbs, not the
position-locked damage canvases", and `BOFX.mechpieces` gives each its own size (head 142x173,
torso 274x334, leg 200x432). Centring them stacks the whole mech on one spot. Caught before it
shipped only by reading on. **The `_p_` set is loose art placed by sockets; the `<comp>_<state>`
set is position-locked. Never mix the two contracts.**

**FIXED: "his head is too close" was TWO HEADS.** `GEN_HAULS` hauled a `head` limb and genesis
never checked `MECH_SKIP_PART` — which exists precisely because 0801dy measured `mbg2_p_torso` ink
at 274x334 against a whole assembled master of 267x350: **the torso sheet piece IS the body and head
together.** So the chain fished a head out of the lava and seated it over the one that had already
risen with the torso. The fight honours the skip; genesis never got it — the same "grep for the CALL
SITE, not just the definition" lesson. Driven off `MECH_SKIP_PART` now rather than hand-listed, so
the two cannot disagree again, and the filtered list rides on `G.hauls` because `genesisUpdate`
indexes it to pick the next haul and to know when it is done. mbg2 hauls four times, ending on the
cannons. It costs no HP — 0809m moved that to `MECH_HP_SHARE` entirely — only the beat.
Proof: `docs/proofs/magmacolossus_0810n_genesis.png`.

**FIXED: the fused form was a scatter of oversized parts, and it was the FIGHT that was wrong.**
Rendered at full health, the Colossus came out as two enormous detached cannons, a shrunken torso
and one leg — most of the mech missing. Two causes, both the same mistake:

- `mechDraw` preferred `<tag>_p_<piece>` — the LOOSE sheet art — whenever a part was intact, and
  only fell back to the locked `<tag>_<comp>_<state>` once it took damage. The sheet pieces each
  carry their own socket region so they cannot tile flush, which is why 0731f hung them with
  `MECH_SEP` gaps and 0809l tried to fit each into its component box. Neither worked.
- The aimed-cannon rotation frames are in the loose set's coordinate system — `BOFX.mechrot` gives
  them a **538x538** canvas against the master's 384 — so at `S*0.85` one forearm drew ~257px
  against a 288px whole mech, docked by its own anchor well off the body.

The locked set needs none of that because the pack guarantees it, and I verified rather than
trusting: eight cells, all 384x384, composited at (0,0) give an ink bbox of exactly 267x350 — the
master's own size — and it draws as the complete machine (`docs/proofs/magmacolossus_0810m_fight_vs_reference.png`).
Intact now takes the same path damage always took: full canvas, shared rect, no seat maths, no gap.
The loose set stays as the fallback for any tag with no locked state, and genesis still uses it for
pieces in FLIGHT, where loose art is correct.

⚠ The trade: the cannon no longer visibly tracks its aim, because the rotation set is unusable
alongside the locked components. Re-fitting that set into the 384 master canvas buys both back and
is art work, not code. Mike's call whether it is worth it.

⚠ Still not identical to the reference — the torso reads narrower and the limbs sit slightly wider,
which is per-part idle motion (`mechPartMoves`), not placement. Worth a look next.

### One of the five standing failures was a stale assertion, not a bug

"0 components carry a limb HP pool (5 limbs x 20%)" counted parts stamped `_limb` — the flat share
the haul used to write. **0809m deleted that deliberately**: the legs arrive on one trunk and the
cannons together, so a group pool meant shooting the left cannon damaged the right. Mike asked for
six separate targets. It could only ever fail. Replaced with the contract that actually holds —
every part DOCKED (the 0809m fix for "957 probes found nothing hittable"), per-component shares,
summing to 100%, and the haul writing no pool. All four pass. **Standing failures: 5 → 4.**

## ⚠ MIKE'S 0810q LIST — WHAT IS DONE AND WHAT IS NOT

**Done and verified:** the transition regression (my clip band sat off-screen for the whole
cinematic — `probe_arrival` stayed green because it only measures the handoff FRAME); level 1 now
uses level 2's entry (`DBG.opening=false`); the game-over countdown is off the 3-2-1; the
"BOOOOO" on kills (a flag collision — the death-halt wrote `e._frozen=true` and `true>0` sent
EVERY enemy down the ice-shatter branch); barrels are scenery again; level 3's slow zig-zag is
replaced with committed moves; the fireball icon.

⚠ **THE WEAPON ICONS WERE NEVER LOST.** Every `micon_` family is registered — fireorb,
thermoshock, iceorb, icebreath, mg, spread, missile, laser, firewall. The HUD asked
`ASSETS.has(wIcon)`, and they live in **XART**. The legacy store has never held them, so the test
was false for every weapon on every frame and the else-branch drew the text "L3" where the icon
should be. **When art looks "basic", check which store is being asked before concluding anything
is missing.**

### NOT DONE — still owed to Mike from this list

1. ~~Scrap the level 2/3 bosses and the level 3 miniboss~~ **done in 0810s** — see THE SHIP
   BOSSES below. He cast the replacements himself off the South-Facing Ship sheet.
2. ~~Lasers from the beams on the level 1 miniboss~~ **done in 0810s** — see THE QUAD-LASER'S
   BEAMS below.
3. **More projectiles, and patterns that force the player to hold specific spots.** Five new boss
   patterns and the quad-laser's four lanes land this for BOSSES. The ordinary enemy roster is
   still the stage-3 change only, and is the rest of the ask.
4. ~~**Enemies still appearing out of thin air on level 1**~~ — **CLOSED 0822l, MEASURED CLEAN.**
   Drove all eight stages and recorded every unit on the frame it was born, in SCREEN space:
   **zero ENTERING units are on screen at birth, on any stage.** 0812k + 0813x did the job. The
   only units that appear in view are declared `inPlace` — stage 2's `ash` SPLIT halves (6) and
   stage 7's surfacing `maw` (2) — which the clamp exempts on purpose and which Mike authored to
   appear where they are (0811o).
   ⚠ **AND THE FIRST RUN OF THAT PROBE "FOUND" 17 POP-INS ACROSS FOUR STAGES.** It compared WORLD
   x against 0..VW without subtracting camX — the exact confusion this file already records as
   having bitten three times. A jet measured at x=-26 was 111.5px clear of a camera whose left edge
   was at world 100. **Before reporting a pop-in, subtract the camera.**

## STAGE 7 IS MIKE'S CORRECTED PLATE (drop 0810t)

*"replace stage 7 with that sheet as an overlay, clean up all purple and white specs and halos,
and use the sludge for the background."*

**No new draw path was needed.** The liquid bed is drawn UNDER the master and shows through
wherever the master is transparent, and stage 7 has declared `liquid:'nlq_sludgeF'` all along. So
the job was punching the plate's white background to alpha: **30 regions, 68.4% of the plate**,
up from 0.21%. 167 white specs (558 px) were FILLED rather than punched " a blob under 24px
inside the structure is a spec, and punching it opens a pinhole of sludge in the middle of a pipe.

⚠ **White was swept GLOBALLY, against the standing border-flood rule, and that is measured.**
A border flood cannot be used here because the ENCLOSED gaps must become channel too. A sweep is
only safe when the key is cleanly separated, and it is: 68.43% at pure 255, the structure topping
out at 229, and exactly **one pixel** in the 235-254 band between them. The build script
re-checks that gap every run and refuses if it closes.

⚠ **Two things I got wrong here, both caught by rendering, not by reading.** I built the
channel as literal `#FF00FF` first, on a reading that `drawStageBG` keys magenta at runtime " it
does not, the magenta in the RC2 plates is punched to alpha OFFLINE. Stage 7 rendered as a screen
of raw magenta with pipes on it. And I claimed the sludge had "never drawn" after measuring the
old master **converted to RGB, which DISCARDS ALPHA** " it has 8,412 alpha-0 px, the exact figure
game.js already records. **When a plate's channel is alpha, an RGB histogram cannot see it.**

⚠ `h:4062` is load-bearing and its absence is SILENT: every reader of `cfg.h` falls back to
4800, so omitting it mismaps the whole stage rather than throwing. Pinned by an assertion now.

## THE SHIP BOSSES (drop 0810s) — stages 2, 3, 5 and two minibosses

`BOF2_South_Facing_Ships_v1`, cast by Mike: the volcano hull is the lava boss, the ice hull the
ice boss, bottom-right is stage 5, and the two remaining bottom hulls are the stage 2 and 3
minibosses under palette swaps he specified ("fire red", "black/ice blue").

| kind | slot | pattern | what it denies |
|---|---|---|---|
| `infernoreaver` | stage 2 boss | `ember` | a wall of fire with one moving two-column gap |
| `cryospear` | stage 3 boss | `lance` | three lanes, two closed, the safe one rotates |
| `voidbat` | stage 5 boss | `void` | converging Vs from both wingtips |
| `siegeember` | stage 2 mini | `siege` | broadsides left then right — you cross on the beat |
| `thornrime` | stage 3 mini | `rime` | a slow spiral that closes every straight line |

One table (`SHIPBOSS`), one attack function, one draw. **None of the five aims at the player** —
the file already argues for that at `eshot`'s `push()`, and it is what "shmup patterns where I
have to keep myself at certain spots" asks for. All scale by `DIFF.ebSpeed`.

The magma/cryo rigs are **not deleted**, only unassigned, and the glacier rail is deliberately NOT
in `DEAD_SUBBOSS` — it was replaced rather than reported broken, and retiring it would empty
section 105's sectional-damage coverage, which protects machinery other rigs still use.

⚠ **`spawnSubBoss__inner` ASSIGNS the global and returns nothing.** It ends on `subBoss=b;
subBossActive=true;`. `probe_shipboss.py` read its return value and reported both minibosses as
failed spawns; every fixture in `test_fl.js` reads `subBoss` for exactly this reason.

⚠ **`spawnBoss` seeds `maxhp` from the stage, `spawnSubBoss__inner` seeds a flat 100.** One
multiplier across both means two completely different fights — the minis came out at **42 HP**
against the quad-laser's 210. They carry absolute HP now.

⚠ **A palette swap can pass its own numbers and still be wrong.** The first `ice_black` moved
mean hue to 0.55 and saturation to 0.25 — exactly on target — and rendered as uniform gunmetal
slate, dark everywhere and blue nowhere. Value and saturation have to curve in OPPOSITE
directions (`vv**1.9` and `vv**2`) so the hull crushes to black and only the lit edges carry the
ice. **Render the swap; the mean hue will lie to you.**

## THE QUAD-LASER'S BEAMS FIRE NOW (drop 0810s)

The four muzzle anchors were read into `_qlCan` at spawn and used for one thing — a muzzle
flash gated on `b._muz`, **which nothing ever set for this unit**, so even that never drew. The
guns were geometry and a health pool; the fight fell through to the generic sub-boss cases. That
is why shooting the turrets off changed nothing visible.

Each live cannon holds a **fixed vertical lane** and they fire together, so breaking one OPENS
its lane permanently — the arena widens as you earn it. Then the nose runs charge lasers.
`_qlChg` / `_qlChgN` were declared for that in 0801if and **read by nothing**; the charge phase
had never been built.

⚠ `_muz` was only ever decremented for ENEMIES. Any sub-boss setting it would hold its flash
lit for the whole fight. Ticked in `updateSubBoss` now.

⚠ `probe_quadlaser.py` failed all three live cases on its first run and **the game was
right**. It snapshotted the unit's x at setup, but `updateSubBoss` drifts an air miniboss to
WORLD centre, so a stage-1 unit placed at `VW/2`=240 is near 496 by the time it shoots — every
volley read as off by a constant 256. Lanes are computed at FIRE time now.

## ⚠ THERE ARE THREE ART STORES, AND micon_ IS IN THE THIRD ONE (drop 0810r)

This has now cost **three** wrong fixes, so it is going near the top.

    BOFX.img + BOFX.cells   -> XART.rdy / XART.get      (most art)
    ASSETS                  -> ASSETS.has / .blit       (legacy)
    BOFX.icons              -> iconDraw / _iconDrawCell (the 57 micon_ weapon icons)

**`micon_` keys are in NONE of the first two.** Measured: zero `micon_` entries in `BOFX.img`,
zero in `BOFX.cells`. They are 57 `[x,y,w,h]` rects in `BOFX.icons`, indexing the `nia_icons`
sheet, and `iconDraw()` exists to read exactly that. So `XART.rdy('micon_fireorb_3')` can only ever
be false, and so can `ASSETS.has()`.

Mike: "I see your using a basic graphic for fireball icon, Im assuming yuo lost the icons." Nothing
is lost. `drawHUDCustomImg` asked ASSETS, then (after my first wrong fix) XART, and never the one
function that knows — so it drew the text "L3" where the icon belongs. It calls `iconDraw` first
now, with XART and ASSETS behind it.

⚠ **BUT THAT IS PROBABLY NOT THE SURFACE HE IS LOOKING AT.** `drawHUDCustom` (the `nhud_bar` HUD)
returns before `drawHUDCustomImg` ever runs, and it shows the weapon as **pips**, not an icon —
confirmed by rendering it. ~~The world pickups already use `iconDraw` correctly.~~ **THAT WAS
FALSE and it cost two more drops** — the world pickup branch asked `XART.rdy()` for a `micon_` key,
which can only ever be false, so it never drew one in its life. Fixed in 0811m; see
`docs/PASSOVER_0811M.md`. **Every surface must go through `iconBlit`.**

**When art looks "basic" in this project, find out WHICH STORE owns the key before concluding
anything about the art.**

### 0810s — it WAS the equipped box, and it had this bug plus a second weapon table

Mike supplied refreshed fire orb / ice shard tier icons. Rendering the existing ones FIRST
(`docs/proofs/icons_existing_0810s.png`) settled that **nothing was lost** — `micon_fireorb_1..5`
are hexagon tier icons in the same house style. The art was never the fault; the SURFACE was.

The EQUIPPED box lives in `index.html` as its own classic script on its own canvas, and it:

- probed `micon_*` against **XART**, so the candidate was false for every weapon on every frame
  and it silently drew an older `*_icon_*` set. **Its own comment asserted "micon_* DOES NOT
  EXIST. NOT ONE OF THE 30 KEYS THIS ASKED FOR IS REGISTERED"** — which is how the wrong
  conclusion survived three drops. A confident comment is not a measurement.
- kept a **second weapon table** hard-coding `5:'iceorb'`, bypassing `weaponIconKey` entirely, so
  slot 5 could never show the fireball whichever store answered. Measured: stage 3 with the
  fireball equipped drew an ICE icon (`docs/proofs/icons_equipbox_0810s.png`). Drop 0806d fixed
  exactly this in `weaponIconKey`; this surface never asked it.

**`iconBlit(g, key, x, y, h, centred)`** is `iconDraw` into a caller-supplied context — the
reason the box could not simply call `iconDraw` — so both surfaces share one lookup and cannot
drift apart again.

Icon entries may now name their own sheet via a **5th element** on the rect (`_iconDrawCell` read
`'nia_icons'` as a literal, and that is a CELL inside `nca_28`, not a loose file). Every existing
4-element entry is untouched. New art: `assets/game/nia_icons2.png`, refreshing
`micon_fireorb_1..5` and `micon_icebreath_1..5`.

⚠ **The bottom row is ICE BREATH, and 0810s guessed it was a new "ice shard" family.** Mike
named it on the resend: *"heres your fireball and ice breath icoNS i FOUND THEM!"*. It is
Freezer's weapon and the family already existed, so the refreshed art reaches him purely by being
registered under the right name — `weaponIconKey` already routes `w===4` to `micon_icebreath_*`
for him, and for nobody else (Cole's slot 4 stays firewall). The invented `micon_iceshard_*` is
removed rather than left as a phantom family, which is the whole of Mike's atlas complaint in
miniature. Icon cells are back at 57. **When art arrives unlabelled, the family name is a
question for Mike, not an inference.**

## THE ATLAS REORG (drop 0810r) — STARTED, AND IT IS A NAMING PROBLEM FIRST

Mike: "I cant even find the icons on the atlas sheets ... make these atlas's easier to understand,
named properly, and sorted properly ... This is mandatory."

**Measured before touching anything:** 9,726 registered keys, 9,998 cell entries (the difference is
aliases), **86 sheets named `nca_0.png` .. `nca_86.png`, 317 MB**, with no relationship between a
sheet's number and its contents — `tflat_water`, a boss cannon and a pilot portrait share nca_77.

`_BUILD_SOURCE/atlas_reorg.py` is the tool. It is **table-driven, not prefix-guessed**: the game's
own `ENEMY_ART`, every per-stage roster, `STAGES[].boss`, `SUBBOSS[].kind` and `BOFX.mechboss` are
dumped to `assets/data/ART_INDEX_SOURCE.json`, plus the types each stage was *observed* to spawn in
a real 45s run. Run it with no arguments for a dry run; it writes nothing yet.

It already produces the shape Mike asked for — projectiles, missiles, per-stage enemies, **one sheet
per boss** (`BOFX.mechboss` turned out to be twelve separate boss rigs hiding behind `mbXX_`
prefixes), pickups/icons, portraits, ships, terrain, fx, ui.

### ⚠ THE BLOCKER, AND IT IS NOT PACKING

**5,064 of 9,726 keys cannot be classified by name at all — 316 families** like `nhxv`, `ntxl`,
`nvl`, `ovrotor`, `ncyc`, `nmrv`, `nslc`, `nlgt`, `nwf`, `nbs`, `nrmp`, `nsf`, `nel`, `nqv`. They
are not in `ENEMY_ART` and no roster names them.

Repacking those into well-named sheets would produce tidy files full of keys nobody can find — the
complaint would survive the fix. **The reorg needs a NAME MAP for those 316 families before the
repack is worth doing**, and the only reliable way to build one is rule 1: render a mid-reel frame
of each family and identify it. That is the next task, and it is the expensive half.

**Do NOT repack before the names exist.** Packing is a few hundred lines and is reversible; renaming
9,726 keys twice is not.

### Also from 0810r, not yet done
- ~~the stage-7 overlay~~ **done in 0810t**, see above.
- **The two stage-1 sheets are NOT on disk** — they came through as pasted images. They need saving
  as files before they can be used. The second one is the DAM BREACHED variant, which is the
  `cfg.destroyed` master this file has recorded as "RC2 does not ship" since 0801cr.
- `~/Desktop/3dmodel-Ref/CF_WeaponPickupsProjectiles-Vol.2.zip` (505 entries, per-weapon folders
  with pickup + projectile atlases and JSON) is almost certainly where the fireball icons live.
- Purple/white spec and halo cleanup on the new sheets.

## THE stageText FALLBACK RESTORED UI TEXT ACROSS THE WHOLE GAME (drop 0810o/p)

The guard added inside `stageText` for the stage-clear panel turned out to be load-bearing far
beyond it. Comparing the beta sweeps before and after (`docs/proofs/betapass_0810o_all_menus.png`
vs `betapass_0810p_all_menus.png`), text reappeared on:

TITLE (`INSERT COIN`) · DIFF (the difficulty blurbs) · PILOT (name, callsign, bio, FIRE RATE /
ATTACK RANGE) · CAMPHUB (`CAMPAIGN`, the control hints) · STAGESEL (the stage panel) · CREDITS (the
section headers) · STAGECLEAR (title and all nine rows) · CONTINUE (`PRESS FIRE TO CONTINUE`)

All of it was being *requested* and silently dropped, because `stageText` bails to nothing when its
glyph SHEET has not decoded while its glyph MAP has. Any screen that asked for authored text early
in its life drew none. **If a screen ever looks bare, check this first.**

## "THE ENEMIES BROKEN" — EVERY STAGE NOW FIELDS ITS WHOLE WAVE SCRIPT (drop 0810p)

Measured with `spawnEnemy` wrapped over 45s of real play per stage (`scratchpad/refused.py`):

| stage | before | after |
|---|---|---|
| 4 | asked 36, spawned 23 — **13 refused** | 26 / 26 |
| 6 | asked 28, spawned 23 — 5 refused | 26 / 26 |
| 3 | 2 refused | 25 / 25 |
| 8 | 1 refused | 18 / 18 |

**Stage 4 was running a third emptier than its script intended.** The refused names sit in
`spawnEnemy`'s inlined `_DELETE` set because their art resolves ZERO registered keys — the cull is
CORRECT and must stay; un-culling puts back units that spawn, fly, shoot and kill with nothing
drawn. The bug was that the WAVE SCRIPTS still named them.

⚠ **Both obvious repairs are wrong, and the file already records why.** Un-culling reintroduces the
invisible-enemy bug (fifteen reports). Remapping via `DEAD_TYPES`→`'drone'` is the fix Mike
explicitly rejected: *"the units he told me to delete were the ones my fix put back."* So the waves
were repointed at units that EXIST, keeping every wave's shape, count and route:

- stage 4 jets → `s1jetDelta` / `s1jetBomber` (the RC2 military jets)
- stage 6 jets → `s1jetDeltaB` / `s1jetBomberB`, the **black** variants — stage 6 is the night sky
- stage 4 mini tanks → `sandtank`, which 0801im built on the tnkM_ sprites *precisely so Mike's
  deletion of minitank could stand*
- stage 3 minishipA/B → `mdrone` / `frost` from NEF_S3
- stage 8 `el_hd` → `hauler`, stage 8's own live carrier

⚠ **RULE 1 EARNED ITS KEEP HERE.** `ENEMY_ART` aliases `jet1..jet5` onto `air_air1..7`, which
*sound* like the obvious jet replacements. Rendered, they are **alien drone-ships** — round, eyed,
podded — and would have been badly wrong on a military airbase. Render before substituting.

⚠ `DEAD_TYPES` and `liveType` are STILL function-scoped inside `spawnEnemy` and still unreachable
(0801ce measured it and worked around it by inlining `_DELETE` rather than hoisting). They are dead
weight now — the inlined set is the live mechanism. Left alone deliberately: hoisting them would
re-enable the remap-to-drone Mike rejected.

**Stage 9 still fields nothing** — no `buildStagePlan` branch, not in `STAGES[]`. Unchanged.

## DEAD_SUBBOSS IS IN SCOPE NOW, AND THE DRILL TANK IS ACTUALLY GONE (drop 0810p)

`const DEAD_SUBBOSS` sat BELOW `spawnEnemy`'s unclosed `if(base.art===undefined){`, so it was
function-scoped — the trap this file already records for `ARSENAL_DRONES`. Measured:
`typeof DEAD_SUBBOSS` was `"undefined"` at global scope, the guard in `spawnSubBoss__inner` was
permanently false, and **every retired sub-boss still spawned**. Drop 0810m's retirement of the
Obsidian Drill Tank was inert for two drops while its commit said the unit was gone.

Hoisted above `spawnEnemy`. Verified at runtime: `typeof` is `object`,
`spawnSubBoss('obsidiandrill')` returns null, `subBossDone` clears so stage 2 runs on to the Magma
Colossus, and `quadlaser` still spawns.

⚠ **The hoist alone takes the suite from 2,447 to 1,112 with ZERO failures printed** — five
fixtures spawned a retired kind and dereferenced the null. That is rule 3 twice over: the crash
wears a pass, and only the COUNT gives it away. All five now ask `sbRetired(kind)` first, and the
retirement contract is asserted on its own terms instead (reachable / refuses to spawn / clears the
gate / a live kind still spawns / the art stays registered). **Suite 2,443 / 4 failures** — the drop
from 2,447 is 5 added and ~9 skipped, and it is explainable, which is the only kind of count change
worth accepting.

**If you retire another sub-boss:** add it to the table, then run the suite and expect fixtures to
fall over. `sbRetired()` in test_fl.js is the pattern.

## THE BOSS / MINIBOSS GAUGE IS OURS NOW (drop 0810n)

> "The hud and fills, remove and make your own please for all bosses and mini bosses."

`drawHealthBarV2` keeps its name and signature — every call site already lands there, which is the
one change that cannot miss the path that actually runs — and its body is drawn, not blitted: a
bevelled plate, a segmented drain (26 for a boss, 16 for a miniboss), a white DAMAGE-LAG ghost that
trails the true value so a big hit reads as one, and colour carrying the state (green / amber / red,
pulsing under 25%). 168 `nbb_`/`nmb_` keys are off the screen; the art stays registered so reverting
is this one function. Proof: `docs/proofs/boss_gauge_0810n_states.png`.

⚠ **THERE WERE THREE BOSS BARS, not one**, and which one you saw depended on which art had decoded:
the `nhud_bar` block, the `hud_bar` block gated on `XART.rdy('nbb_frame_'+stage)`, and a hand-rolled
red-to-amber gradient with nine dividers in BOTH `drawHUDOverlay` and `drawHUDCustomLegacy`. That is
most of the history of this gauge being reported wrong in a different way each time. All of them
call the one drawn gauge now, and an assertion pins that no HUD path hand-rolls another.

Three assertions that pinned the art bar (clipped fill, per-stage theme, the PINS ITSELF note) moved
onto the behaviour they were protecting: drains by fraction, always draws, takes its space from the
caller.

**Next, in order:**
1. Mike's calls on the Colossus — the duplicate head, and whether the cannon rotation set is worth
   re-fitting to the 384 master canvas to buy back the aim pose.
2. Mike's two calls above on the Colossus (the head, and the fused-form swap).
3. "Almost no minibosses or bosses past level 1 truly work right" — the teleport above was a large
   part of it; the rest needs per-stage checking with `probe_boss.py`.
4. Move 1→2 and 3→4 onto `exitConnectorDraw`; then the 5→6, 6→7, 7→8 outbound joins.

**Waiting on Mike** (both from the beta tester's list, 0812a/b):
- ~~**The barrel roll fires on micro-adjustments.**~~ **CLOSED — Mike decided and it SHIPPED**
  (0814f, reading the code): `BR_COOL=5.0` with his words quoted at the constant ("lets do a 5
  second cooldown on barrel rolling") and the re-arm bar drawn on the HUD. Shift-suppress was NOT
  added, per "his call on which, not both". The trigger itself is still double-tap within
  `BR_WINDOW=0.26s` — if accidental rolls get re-reported, tune the WINDOW, not the cooldown.
- **A `%` in the BOF face.** There is none in any of the eight BOF sheets; the stats screen borrows
  stage 2's molten one, tinted to match. Authored art, so his call. `§217` pins the borrow and will
  fail the moment a real one exists, which is how it gets removed.

Still owed from the tester's list, no decision needed: ~~the miniboss that is still a hitbox
square~~ (**stage 8, CLOSED 0814e** — the herald wearing its own venom stream; now the SPAWN
CARRIER), ~~the stage 8 boss (4 forms, same pattern, very tanky)~~ (**CLOSED 0812o + 0814h** —
the four attack identities landed in 0812o; "very tanky" measured at **22,370 hp, 12.1× hpBase**,
because `hpx` was applied as a multiplier of the full `_vBase` instead of a share of it; normalised
to the 4,070 total the 2.2× budget always described, forms 740→1,332), ~~signs that scroll when told
not to~~, and ~~a waterfall in the middle of the road~~ — **BOTH CLOSED 0822b, by measurement.**
Zero fall blits on any of the eight stages; stage 4 is the ONLY stage with signs and they are
already retired via `SIGNS_OFF` (0813j), drawing nothing, with their master row measured INVARIANT
across 200 frames. That is six of the last eleven open-list entries found already dead. See
`docs/PASSOVER_0822A.md`.

**The `o.px` camera fix (0810c), for the record.**
`outboundStart` captures `o.px = player.x`, which is a **world** coordinate, and all three
`outboundDraw*` functions draw the held player at `o.px` in **screen** space with no `camX`
translate. On an 800-wide stage that puts the ship up to 160px off where it was when the boss
died. It is the same class of bug as the launch seam (0810a) — world coords drawn through no
camera — but 1→2 shipped this way and Mike has signed it off, so the fix is his call, not a
silent correction. If he wants it: subtract the `camX` that was live at `outboundStart`, captured
alongside `px`/`py`, rather than the current `camX`, which keeps drifting after the handoff.

⚠ **The bosses are being wired in another chat in this same tree.** Nothing has been committed
there since `73b3009`, but check `git log` before touching boss code.

## 0910a — debug mode, the recorder, and Boss Mode

**Title: UP UP DOWN DOWN A B C → the DEBUG button (F2).** 18 fights off `STAGES`/`SUBBOSS`; a pick
runs the REAL stage (`startRun → beginStage`) and raises the game's own warning, the way COLE1..9
do; every exit routes back to the menu through ONE hook at the top of `setState`. **R records** the
play canvas to a `.webm` (video only). `bossmode.html` is the editor: the real game in an iframe
(`index.html?bossmode=1` → `GS.BMHOST`) driven through `window.BOSSMODE`; edits are `SHIPBOSS`
overrides in `localStorage.bof_bossmode`. Read `docs/PASSOVER_0910A.md` and `assets/bossmode/README.md`.

⚠ **OVERRIDES ARE NEVER APPLIED ON A NORMAL BOOT** (Mike 0909, blank game state). The host arms
them; the game only while the debug menu's F4 toggle is on. Do not "fix" that.

⚠ **`anyTap()` WALKS `Input.keys`, SO `Input.injectTap(k)` IS INVISIBLE TO IT UNTIL `keys[k]`
EXISTS.** The host's boot gate sat on BOOT forever with a tap injected every frame. Set the key
false first. **And there is no `frameCount` global** — a cadence on it throws inside a try/catch and
looks like a gate that never opens.

⚠ **`hp=1` + `hitBoss()` DOES NOT KILL A BOSS WITH A BARRIER** (Magma Ward, quad-laser, Blacksteel
absorb the hit first). Force-kill is the death BRANCH: `boss.hp=0; bossDie()`, or the sub-boss dead
block — `BOSSMODE.kill()` is the worked example. 0814c said the same of modular bosses.

⚠ **`Input.menuLeft()` CONSUMES ITS TAP.** `if(menuLeft()||menuRight()){ d=menuLeft()?-1:1 }` is
always +1. Read each once into a local.

⚠ **THE BROWSER PANE STARVES AN IFRAME OF rAF** — the host showed 27 frames in 25 s and never left
BOOT there. Verify the editor with `probe_bossmode_editor.py` (real Chromium); use the pane only to
look, after driving the host by hand.

## 0910b — the gauges are the Boss Mode pack's bars

`drawHealthBarV2` dispatches to `drawHealthBarArt` (the pack: boss = lit frame + hazard stripes,
mini = plain frame + solid fill, stage colour by `xartPalette`, grey plate as the lag ghost) with
the 0810n drawn gauge as `drawHealthBarDrawn` underneath — it still always draws. **The fill is
CLIPPED at the fraction, never scaled** (Mike: "we do not want to shrink it"); §-pins check both
bodies. ⚠ **The pack's fills span the whole frame and COVER BOTH END CAPS if placed at the map's
offset** — the fill goes in the measured opening (x 139..1469 of 1609). Sheet
`assets/game/atlas/ui_bossbar.png`, baked at draw size; `probe_bossbar_0910b.py` renders all nine.

## 0910c — the name is off every gauge, and the fill goes in the BLACK

Mike: *"stop displaying the name of the boss entirely for ALL mini and regular bosses. Next, ensure
you dont overlay the line, but you center the fill graphic inside the black properly to fill."*

**Every HUD name label is gone** - the four boss-bar callers, both gauge bodies' miniboss label, the
miniboss fallback bar, both legacy `hbDraw` label arguments, and the `'!! NAME !!'` entrance banner
that flashed while a boss flew in. `run._lastBossName` (the debrief) and the `{BOSS_NAME}` radio
substitution stay: those are screens and dialogue, not the HUD.

⚠ **THE FRAME OPENING IS NOT THE BLACK.** 0910b fitted the fill to the opening between the cap
squares, which still ran the fill over the top and bottom RAILS. The interior is measured off each
frame's own pixels - the longest contiguous run of near-black - and the two frames differ: x
140..1468 on both, y **24..53** on the mini frame and **25..53** on the boss frame, whose lit top
rail is a row thicker. Each kind now draws its own rect. ⚠ **And take the LONGEST CONTIGUOUS run,
not min..max** - a dark strip above the rail made the mini well measure as y 2..53, i.e. the whole
frame, which is how the fill got over the rails in the first place.

## 0910d — the clip is the whole cabinet

The recorder captured `#screen` alone, so every clip dropped the score/lives/bombs strip and the
EQUIPPED box — the two surfaces that say how the fight is going. It composites all three canvases
now, in shoot.py's own layout (hud + equip on a row above the play field), so a frame of a clip and
a frame of the harness are the same picture. ⚠ **The composite runs at the END of `loop()`, after
`drawHUDStrip` has filled the strip for this frame** — composited any earlier it records the
PREVIOUS frame's HUD over this frame's play field, which is invisible until you go looking for a
number in a clip. One seed frame is painted before `captureStream`, or the clip opens on black.
Measured: 960x1152 composite against a 960x1024 screen, 31,509 lit pixels in the HUD row.
Audio is still not captured and is a bigger job — see the README.

## 0910e — SHIP DESTROYED is lettered in the stage you died on

Mike: *"remove this font, use the correct font here please for all stages."* It was drawing through
`msgText`, i.e. the DIALOGUE face — the same fault 0904af fixed on the debrief and 0904v on
GET READY / 3-2-1 / GO, still live on the banner the player sees most. It goes through
`stageText(curFontArt(), …)` now, shrink-to-fit (`stageFitH`) because the stage faces are wide and
this is fourteen characters on a 480px field. `msgText` survives only as the pre-decode fallback,
and `stageText` keeps its own BOFmil fallback, so a slow decode still costs letterforms and nothing
else. Rendered on all nine stages by killing the ship in each (`docs/proofs/`-style contact sheet):
every glyph resolves, including the S that the stage-5 CARD alphabet does not have — the borrow
chain covers it, which is the 0903 CHOO E YOUR PILOT bug not reappearing.

## 0911a — the scene director and the scene editor

A `scene` on a `SHIPBOSS` row (tracks of tiled keys with rot/scale/actions; safe/attack/boss zones)
is consumed by `sceneDirectorTick` inside `shipBossManoeuvre` — it OWNS the hull only while a track
is live, and the engine's own manoeuvre runs between tracks. `shipBossVisualPose` adds the scene's
rot: **authored rotation is Mike's own design, distinct from the engine-tilt rule.** Safe zones
cull enemy rounds; attack zones telegraph with the pack's cones/alerts (`ui_bossmode_fx`); boss
zones fence the manoeuvre. `kind:'boss'` fires through `_shipShot`. The editor is `scene.js` (the
SCENE tab) on the Complete pack's markers/guides/pattern icons. ⚠ `sceneWarm` at attach: a flash
family first asked for at the moment of firing is the first-call trap and measured 0 flashes.
Probes: `probe_scene_0911a.py` (engine, 23/23) and `probe_scene_editor_0911a.py` (mouse, 16/16).
Read `docs/PASSOVER_0910A.md` §0911A.

## 0911b — the editor is a theater

`bossmode.html` = RAIL (icon tabs) | THEATER (`#w-view`, ~76-80% of the width) | DOCK (`#dock`: the
fight inspector, or the SCENE inspector — `body[data-tab]` picks). The BOSS LIST is a drawer (L),
Tab folds the dock, T/F11 is theater; `localStorage.bof_bm_layout` remembers dock+theater. All the
probe selectors survive (`#tabs .tab[data-tab]`, `#insp`, `#sc-insp`, `#e-apply`, `#b-play`,
`#stage-overlay`, `#list-groups .li`). ⚠ body is a grid: keep `minmax(0,1fr)` on its column or the
header's min-content widens the page past the window. ⚠ never put `background-size` on `.ico` /
`.pb` / `.pk` — the atlas rules crop in atlas pixels. `probe_theater_0911b.py` 16/16. Read
`docs/PASSOVER_0910A.md` §0911B.

## 0912a — nine somersaults, Juggernaut's charge, the arcade opener, HELP

**All nine pilots somersault.** `SOMER_PILOTS` already listed nine; the manifest carried 64 `so`
cells, not 72 — Lizzie had none. Her reel is PITCH-TRANSFORMED from her own level plate on the
profile measured off Maverick's authored eight (`_BUILD_SOURCE/lizzie_somersault_0912a.py`).
⚠ `so` IS NOT `br`: maverick so2 is 196x78, br2 is 39x184 — a pitch presents the span, a roll the
chord. Aliasing one onto the other ships a barrel roll wearing a somersault's name; the suite pins
it. ⚠ Her reel is registered on BOTH her sheets and `_so0.._so7` added to `LIZZIE_B42_RECTS`,
because `applyLizzieSkin` only walks that table's keys and `_shipSheetOf` picks her page off a live
flag — a stock-only row crops the B-42 page at stock coordinates.

**Juggernaut's charge + wrecking balls.** His 15s special is now three things on one window:
six iron balls on chains in two counter-rotating rings (they cull enemy fire and carry the ram's
own damage calls), a CHARGE dash (hold CHARGE + UP, release; hold time buys distance), and a CHARGE
bar at row 0 under SOMERSAULT and ROLL that replaces the generic SPECIAL bar for him. ⚠ The wind-up
must be excluded from the mid-roll climb allowance — UP is half its own input, so leaving it in
flew him 189px into the ceiling and made a FULL charge measure SHORTER than a quick one. ⚠ The
inner ring is 58px and the chain starts at 24px: at 44/0 the six chains converged on the hull and
buried the aircraft. `barRows()` is the single source for which bar sits where.

**Binds.** Space was ALREADY on retina (0812a) — checked, then pinned. Added `mouse3` to retina and
a new `charge` action on `h`/`mouse4`/`pad_b3`, both seats, both control screens. ⚠ His "button 4
and 5" are `e.button` 3 and 4: a side button is 1-indexed to the human, 0-indexed to the browser.

**The arcade opener** is `GS.OPENER` (⚠ NOT `GS.INTRO`, which is the stage card). Nine beats off the
ColeForge logo: two silhouette cards, the nine-pilot sweep, the frontal portraits, three live
gameplay cuts, a nine-screen montage (3 die / 3 kill a boss / 3 evade), then the logo and PRESS
START. Any input skips it. ⚠ Silhouettes come from `cinship_<p>_2` (43% opaque cutouts), NOT
`port_cf_*` (77% opaque framed busts, which silhouette into a black box). ⚠ The logo is `nbl_logo`;
`ASSETS.menuLogo` and `'logo'` are both the ColeForge ENGINE plate. Music: `BOFA.music.opener` =
stage9_bonus_warp_run, the one file the manifest never registered.

**HELP** is a sixth title button (`btn_help`, generated against the existing buttons as a
`reference_asset_id`) opening `GS.HELP` — three pages, every label read from the live `keybind`
table. ⚠ FOUR places knew the title menu was five long: two wrap sites, the art draw loop and the
mouse hit-test. Fixing only the wraps left the sixth button invisible and unclickable — a
screenshot caught it, a code read did not.

⚠ `assets/game.js` is **LF**; `_BUILD_SOURCE/test_fl.js` is **CRLF**. Detecting the ending from the
file is not enough once a stray CRLF is in there — check both.
⚠ SpriteCook `raw_url` renders transparency as a CHECKERBOARD, not black. Cut sprites from
`pixel_url` and upscale; a luminance key on the raw shipped a chessboard that was invisible on a
transparency-checkered contact sheet and obvious in-engine.

Probes: `probe_somersault_0912a.py` 10/10, `probe_charge_0912a.py` 21/21,
`probe_opener_0912a.py` 8/8, `probe_help_0912a.py` 13/13, suite section 281.
Read `docs/PASSOVER_0910A.md` §0912A.

## 0912b — the proper stage face, and a floor under it

Mike, on the HELP controls page: "whatever font is being used here is bad. please use stage fonts
only the proper ones."

**Two faults, one symptom.** ⚠ `uiFontArt()` returns `ASSETS.stageArt['1']` — the stage-1 **card
alphabet**, a decorative set that stops at stage 5. `curFontArt()` returns `ASSETS.stageFontV4[n]`
— CF_BOFStageFonts Vol.2, the authored per-stage face, with the card sheet as its own
not-yet-decoded fallback (stageText draws NOTHING when its sheet has not landed — the 0810o trap).
⚠ AND THE SIZE WAS HALF OF IT: rendered both faces at 8/9/10/11/13/16px side by side
(`probe_font_compare.py`) — **both mush below ~11px**, and the page was drawing captions at 9 and
bind lines at 7–8. Switching the face alone would not have fixed the screenshot.

`HELP_MIN=11` is the floor; `helpLabel` and `opnText` both clamp to it and `stageFitH` shrinks long
lines only down to it — which means an over-long string **runs off the edge instead of shrinking**,
so `_helpWidest` records the widest line drawn and the probe asserts it fits the field.

⚠ This face has no usable apostrophe or middle dot at UI size — `'` sits on the baseline (LIZZIE'S
reads as LIZZIE,S) and `·` is a low period. Use hyphens and plain spaces in UI strings.

Pinned in suite 281 (face, floor, and every `helpLabel` size). `probe_help_0912a.py` 14/14,
`probe_opener_0912a.py` 8/8, suite still at the 90–91 baseline.


## 0912c — the suite audit, and the flame flicker that quietly died

**The suite's 91 standing failures were mostly one dead system.** 29 of them tested the star
thruster overlay that **0906s deleted at Mike's request** ("we can delete those ugly ass old
thrusters we were using") — `nthp_`, `drawShipThruster`, `'ntr_'+_tc`, `PILOT_TRAIL`, and the
source-comment markers and mount geometry of the deleted draw. Retired via `okThr()`, which keeps
every assertion in place and reversible (flip `THRUSTER_GONE`) and records the retirement — the
same idiom as the Magma Colossus mech block. **91 → 63.**

⚠ **AND RETIRING THEM SURFACED A REAL REGRESSION.** 0906s replaced the overlay with 144
`ship_<pilot><suffix>_g1/_g2` phase cells picked by `shipGlowKey()` — the flame's interior
brightness flickering inside a fixed silhouette. Those cells are in the manifest **at HEAD** and
**absent from the working tree**: the 0909 re-pack onto one sheet per pilot (`nsa_ship_<pilot>`)
rebuilt `BOFX.ships` and the phase rows did not survive it. `shipGlowKey` fails soft
(`return BOFX.ships[k2] ? k2 : key`), so nothing throws, nothing logs, and **every flame is
static**. Measured in Chromium on the eight keys that carried phases (base, `_l`, `_r`,
`_pv0.._pv4` — ⚠ NOT `_nf`, which never had one): one distinct key over a 300ms cycle, on all nine
pilots. 0906s measured three.

⚠ **The old cells cannot be re-pointed.** Rendered HEAD's `ship_axel`/`_g1`/`_g2` beside the
working tree's `ship_axel`: it is a different aeroplane (178x200 with a pale flame vs 136x155 with
a cyan one). The hull was replaced after HEAD, and a phase shares its plate's silhouette by
design, so those phases belong to the old hull only. Restoring the flicker means **re-baking** the
144 phases against the current plates — Mike's art, and his call. Suite section 282 carries the one
red that says so.

⚠ The B-42 propeller still flickers, because its 18 phase rows live in `LIZZIE_B42_RECTS` in
game.js rather than in the generated manifest — which is the proof that the picker is fine and the
cells are what went missing.


## 0912g/h — Bullets of Debug, and the world-vs-screen trap for the fifth time

**`bulletsofdebug.html` is Boss Mode's sibling, for everything that is not a boss.** Same host/guest
shape — the shipping game in an iframe at `index.html?bossmode=1`, driven through a new
**`window.BOFDEBUG`** bridge; same theater layout (rail | viewport | folding dock); cyan instead of
orange so a screenshot of one is never mistaken for the other. The bridge exists because every
roster table is a lexical `const`: it hands over **226 types across 22 tables** plus the 17
hand-coded `switch`-body types (reported with `row:null` rather than hidden), `PROJ`, `FIRETYPES`,
`ENEMY_VOLLEY`, `STAGE_AI_PROFILE`, `L6_FLEET`, the movement vocabulary read off `updatePlay`, the
scene-director shapes, and an in-memory sprite override/restore.

⚠⚠ **AND ITS FOV CONE MAPPED A WORLD COORDINATE STRAIGHT ONTO ITS OWN CANVAS.** That is the class
CLAUDE.md already records **four** times — the launch seam (0810a), the outbound routes (0810c), the
level-1 ship (0810e), and `probe_seam.py` recomputing `player.x - camX` instead of recording what was
drawn. This was the fifth. Three separate terms were missing and **each one is dormant in the case
you would screenshot first**:

- **`camX`** — zero at the left edge of every stage, so the cone looked perfect until the camera
  scrolled, then sat ~190px right of the ship.
- **the zoom** — `viewZoom()` is **1.00 on all nine stages today** (measured, every one: world 680
  against `VIEW_PLATE_W` 680). game.js's own comment at `viewZoom()` still says stages 1/2/3/7/8 are
  800 and is **stale**. So the term is dormant, and a plate-width change — "that is the whole dial" —
  would silently break every overlay in the editor.
- **the letterbox** — derived arithmetically it was **19.3px out across and 19.8px down**, because
  index.html places its canvas inside the iframe with its own layout. `bossmode.js` has always read
  `#screen`'s `getBoundingClientRect` and pinned its overlay there; doing the same makes the
  letterbox a MEASUREMENT. ⚠ **And the guest rect is in the IFRAME's coordinate system** — carrying
  it into page space by the iframe's own rect is a third term, worth exactly the iframe's page
  offset (measured **-51px, -106px**: the rail's width and the header+toolbar's height).

⚠ **`y` IS NOT `y*vz`.** `drawWorld` scales and then anchors the BOTTOM edge
(`translate(0, VH*(1-vz)/vz)`), so world y=VH stays on the bottom of the screen and the zoom reveals
rows ABOVE y=0. `bossmode.js:419` already had the correct pair; reading the sibling editor would have
been quicker than rediscovering it.
⚠ **AND `camX` ALONE IS NOT THE OFFSET THAT WAS DRAWN** — the translate is applied only while
`worldWidth() > viewW()`, so on a non-scrolling stage the variable can hold a value nothing
subtracted. `BOFDEBUG.snapshot().camX` reports the EFFECTIVE camera (`_camEff`), not the raw one.

**`BOFDEBUG.xform` is the general answer, and it is why the probe can be trusted.** It wraps
`ctx.drawImage` — ⚠ **on the INSTANCE, because the context carries its own copy and a
`CanvasRenderingContext2D.prototype` trap records nothing (0905h)** — and captures the live CTM
during a real frame while `_inWorldXform` is true. `probe_bod_overlay_0912h.py` compares that matrix
against `BOD.S._mark`, the point the overlay actually drew, **in page space, through
`getBoundingClientRect` on both sides** — so neither side's arithmetic is used to check the other.
Measured **0.3px across, 2.0px down**; the busted arm (`BOD.S.bustCam`) is **282px** off, so the
check can fail. Forcing `viewZoom` to 0.85 — it is a column-0 function, so it IS a window property —
exercises the dormant zoom term and still lands within tolerance.

⚠ **THREE PROBE FAULTS FOUND ON THE WAY, ALL WORTH KEEPING.** (1) The probe MOVED the unit and then
compared the engine's mapping of its new position against `S._mark` from the previous frame — that
measures the unit's own travel, reported **+71px across and +134px down on a correct build**. Seating
is its own step now, a frame earlier. (2) The subject was a fast mover in a lab that runs real time,
so across four measurements it flew off the bottom and was culled — which read as "the cone stopped
painting" and "FIRE fired nothing" rather than as a unit that was simply gone. (3) Writing `S.unit`
by hand does not render the inspector: `S.unit` is a FLAG (`unit()` re-fetches the live object every
time, because `enemies` is reassigned every frame by the cull) and the inspector is rendered by
`pick()`/`spawn()`. Drive the editor's own path.

⚠ **`FIRE ONCE` DEFAULTED TO `shapes()[0]`, WHICH IS `stream`, WHICH FIRES ONE ROUND.** The pattern
system was working perfectly and the first click a user ever makes looked like a broken button.
`FIRE_SHAPE0='fan'`.

⚠ **`art.override` MUST DELETE THE `BOFX.playercells`/`BOFX.cells` ROW BEFORE WRITING `XART.img[k]`**
(shelved for restore) — cells are checked before the cache, so writing the cache alone changes
nothing. Same shape as 0906g's `_flushShipCells`.

Probes: `probe_bofdebug_0912g.py` 18/18 (the bridge), `probe_bod_editor_0912g.py` 21/21 (the editor
driven like a user), `probe_bod_overlay_0912h.py` 13/13 (the mapping, with its busted arm). Suite
section 283 pins all three terms in SOURCE, with comments stripped — the notes explaining the fix
quote the wrong formulas by name, which is section 47's trap self-inflicted.

## 0912i — the FIRE tab, and the twelve dials it refuses to ship

Mike asked Bullets of Debug to cover *"projectiles ... muzzle flashes, firing speed, damage or
damage per second, projectile patterning ... anchor points"*. Seven subsystems were read before a
control was drawn — `PROJ`/`FIRETYPES`, `drawBullets`, the muzzle functions, `ENEMY_VOLLEY`, the
flash families, damage, and the scene director — and the finding that shaped the whole tab is that
**a literal reading of that list produces sliders that read back the value you wrote and change
nothing.**

⚠⚠ **THERE IS NO ENEMY-TO-PLAYER DAMAGE NUMBER IN THIS ENGINE.** `playerHit()` takes **zero
arguments**, there is no `player.hp` anywhere in the file, and the enemy-bullet collision never
looks at the bullet. Every enemy round costs exactly one shield pip or one life. Four `eBullets`
carry `dmg:1` and it is read by nothing — *"the worst kind of false positive"*. So a damage slider,
and the DPS that would follow from it, cannot exist; `BOFDEBUG.inert()` names them and eleven others
with the measurement that condemned each, and the tab RENDERS that list rather than shipping the
controls. The honest dials are cadence (rounds/second), pattern geometry, and how much screen a
pattern denies.

**The other eleven, all measured:** `curve` (`_curve` is read only by `updateRollers` over `rollers`,
Falva's player pinball pool — enemy bullets never enter it); `homing`/`turn` (gated on
`b.homing && run.stage===1`); `speed` on `emissile`/`_shootable` kinds (the steering block rewrites
`vx/vy` from `spd*DIFF.ebSpeed` every frame); `PROJ.slot/szMul/tint/spin/pal` (**only `.type` is ever
read** — PROJ is looked up in exactly one place in 61,812 lines); `SHIPBOSS[kind].dmg` (an array of
**sprite keys**, and it is in `BM_LIVE_FIELDS`, so Boss Mode can patch it and see no effect);
`ENEMY_VOLLEY` `n`/`spread` (neither key exists on any of the 52 rows); `_volSeed` (exists only in a
comment); `CFX_STAGE_PROJECTILE` (`Object.freeze`'d); FIRETYPES fields on a BPFX kind (the premium
path is an unconditional `return`, not a try-then-fall-back); and a new FIRETYPES row for a kind that
already has a PROJ row.

⚠ **FIVE OF THE TWELVE SHAPES EMIT ONE ROUND PER BEAT, BY DESIGN.** `sceneEmitBeat`'s switch has
cases for only ten — its `default:` comment names **stream and aimed** — and `spiral` and `sine` each
call `fire()` exactly once, while `mirrored` always calls it twice. The movement in `spiral` and
`sweep` comes from the incrementing `beat` index. So a one-shot preview renders five of twelve as a
single round, which is what made `FIRE ONCE` look like a broken button. `BOFDEBUG.burst()` is the
fix, and ⚠ **it is pumped from `updateEffects`, the game's own per-frame tick** — an editor-side
timer would run while the game is paused and on wall-clock time, so the preview would not match a
real fight.

⚠ **THE ANCHOR WAS INERT ON EVERY ORDINARY ENEMY.** Measured on a stage-1 delta jet: all twelve slot
names — C, L, R, LW, RW, nose, tail, bay, b1, b2, gunL, gunR — returned **one point**,
`(x, y + h*0.30)`, because `shipBossMount` reads `SHIPBOSS[b._ship].mounts` and an ordinary enemy has
no `_ship`. A real ship boss gives three distinct points. `shipBossMount` now also honours a per-unit
`_mounts` in the same normalised form, so it composes with the pose rotation and scale for free;
measured byte-identical on the Void Bat before and after.

⚠ **AND THE DEFAULT MUZZLE FLASH IS BOSS-ONLY AND FAILS SILENTLY.** With no `a.flash`,
`sceneEmitBeat` calls `shipBossMuzzleStart`, which returns immediately unless `b._ship` AND that
SHIPBOSS row has both `.proj` and `.mounts` — so firing off an ordinary enemy with the default
produces **zero** flashes. Measured: naming a family queues 1, the default queues 0. The tab has no
"default" option for that reason; the nine families that exist are read off the atlas with their
frame counts.

⚠ **`shadowed` IS A DERIVATION AND THE EDITOR MUST NOT RE-IMPLEMENT IT.** Resolution takes
`PROJ.type` first unless the kind is dedicated (`/^s[1-9]/`, or exactly `magma`/`lavaComet`), so a
row is unreachable only when it is not dedicated AND `PROJ.type` names a **different** row. The first
cut re-derived it in the UI, dropped that last clause, and labelled `blast` shadowed on screen — when
`PROJ.blast.type` IS `blast`, i.e. it resolves to itself. Derived in the bridge, it reproduces
exactly the eight the recon named — `emberGem`, `eshot`, `frostComet`, `kingPellet`, `laser`,
`railshot`, `venomDart`, `voidOrb` — and clears `blast` and `s3shard`. **That is eight authored
projectile rows nothing in the game can draw**, which is worth showing rather than hiding.

⚠ **`setVolley` MUST FIND ROWS BY NORMALISED KEY, NOT BY DERIVING SPELLINGS.** `ENEMY_VOLLEY` is
keyed in both spellings deliberately (0811l) and the roster hands the editor the lower one, so
building `[type, type.toLowerCase()]` never reaches `s1jetDelta`. That is exactly half the fix, which
is the shape of the bug that had stages 4 and 6 fielding 26x26 one-hp jets for six drops.
⚠ **And `enemyVolley` is `(e, force)` — two arguments.** There is no per-call pattern override; it
reads `ENEMY_VOLLEY[e.type]` and nothing else, so a third argument is silently dropped. Unforced it
takes the dead path and mostly returns false without firing.

⚠ **TWO BAD DEFAULTS, BOTH FIRST IMPRESSIONS.** `FIRE ONCE` defaulted to `shapes()[0]` = `stream`
(one round), and the projectile kind defaulted to `'e'`, **which is not a registered kind at all** —
it has no `PROJ` row and no `FIRETYPES` row, so it falls through the whole draw chain to the 12x11
fallback pip. Now `fan` and `pellet`.

Probe: `probe_bod_fire_0912h.py` **18 ok / 0 fail** — it asserts that the shipped controls move
something measurable (a fan lays n distinct headings; a spiral BURST rotates them 24° a beat; a wall
leaves the gap it is told to; the anchor slider moves the mount AND the round leaves from it) and
that the ones that cannot work are **named rather than shipped**. Suite section 284 pins both halves,
including that there is no damage slider.

## 0912j — the audio, and why every beeping complaint was the THROTTLE

Mike: *"get rid of those annoying sounds I've complained about and generate me proper 16-bit shield
impact noises, proper boss projectile noises for each one that we have and other improvement sounds
we need like alerts, when the firewall comes and more."*

⚠⚠ **EVERY BEEPING COMPLAINT IN THIS PROJECT'S HISTORY WAS REPETITION, NOT A BAD SAMPLE**, and the
mechanism is one table. `Snd.TAME` (game.js) carries `{g, lp, boost, min, native}` per KEY, and
**`min` is the only retrigger gate in the engine**. Measured before this drop: **118 of 189 keys had
no row at all**, so they played at `g=1`, unfiltered, with no gate.

- **`whip`** — 11 jet-manoeuvre call sites, **no row**. Four racers crossing is **16 unthrottled
  swooshes**. That is *"an annoying noise every time a jet flies"* (0807q), recorded as NOT STARTED
  and still live five drops later.
- **`lockAlert`** — Mike killed this on missile locks in 0813a (`enemyLockOn` is silent to this day,
  correctly) and **the same sample came straight back on boss beam telegraphs**: `l23WarnSound`
  fired it once per revealed arrow, `L23_WARN_ARROWS=7`, from **ten** beam-start sites, **no row**.
- ⚠ **AND THE THROTTLE 0822ae DOCUMENTS IS DEAD CODE.** Its `ESHOOT_GAP=90` guard lives inside the
  **synth** `enemyShoot` body — and `enemyShoot` is a `BOFA.sfx` key, so the sample bridge
  (`for(const m in BOFA.sfx){ Audio.SFX[m]=...Snd.play(m) }`) **overwrites it**. `ESHOOT_GAP` has
  exactly one reference in the file, inside the unreachable body. The dial that passover advertises
  does nothing; the live gate is `TAME.enemyShoot.min`.

So the deliverable is **a sound that cannot be spammed**, and the probe measures that directly: 40
rapid calls to `shieldHitLight` → **2 played, 38 refused**.

### The generator, and the two gates that earned their place

`_BUILD_SOURCE/sfx_gen.py` drives ElevenLabs `/v1/sound-generation`. ⚠ **It returns CINEMATIC sound
design** — a swell, a long tail, often a beat of silence first — which is the opposite of an arcade
cue. Two gates, both measured, both derived from cases already in this repo:

1. **THE TRANSIENT MUST LAND EARLY.** CLAUDE.md already records `reviewed_shadow_orb_launch.wav`
   peaking at 1.805 s of 2.250 s as *"Mike's 'delayed' complaint"*. Auditing the shipped library
   against that rule found **10 one-shots of 104 carry it — including `shield_hit_light.wav` at 68%**,
   the exact sound he asked me to replace. ⚠ **A FRACTION ALONE PUNISHES SHORT CUES**: a 0.18 s tick
   peaking at 40% peaks 72 ms in, which nobody perceives as delay. The gate is fraction **AND** 90 ms
   absolute — verified against all ten known-bad cues, which peak at 0.21 s or later, so the floor
   rescues none of them.
2. ⚠ **"MUFFLED" IS MEASURABLE AND THE NUMBERS ALONE MISSED IT.** `shield_hit_heavy` and
   `shield_low` came back with a perfect transient, a legal duration and a correct level — and a
   spectrogram **empty above 1 kHz**. A thud with no crack does not read as an impact at any volume.
   Only the *rendered picture* showed it (rule 1, in a medium with no habit of it), which is why
   `_BUILD_SOURCE/sfx_proof.py` exists — waveform over spectrogram, new against shipped. The
   threshold reproduces the known-good cases first: shipped impacts measure 0.156–0.176 of energy
   above 2 kHz, the two dead generations measured **0.000**.

⚠ **AND A CUE'S CLASS DECIDES WHICH RULES APPLY — forgetting that refused six good sounds.** A deep
klaxon *is* dark (0.009 above 2 kHz) and a lock-on sweep *is* supposed to rise. `class: impact |
swell | tone` fixes the gate rather than the sound. This is the same swells-vs-one-shots distinction
the tool's own library audit already made, which had not been carried into the generator.

⚠ **PROMPTS WHOSE SUBJECT IS INHERENTLY LOW-FREQUENCY COME BACK AS PURE BASS** — fire, a missile
launch, a fleshy organic thing measured 0.027 / 0.050 / 0.055 above 2 kHz. Naming the **bright
transient first and the body second** is what rescued them; `shield_hit_heavy` went **0.000 → 0.96**
on exactly that change.

### What landed

**22 new cues**, all gated, all registered in the **code-owned override block** and not in
`manifest.js` — ⚠ that file is GENERATED and has reverted hand-edited audio mappings before.

- **shields** — light / heavy / break / graze / up / low / boss-absorb.
- **nine boss ordnance voices**, one per stage boss. `BOSS_FIRE_SFX` buckets nine bosses into **four
  ordnance families**, which is why the Rime Wall and the Storm Sovereign sounded identical;
  `BOSS_KIND_SFX` is consulted first and anything without a row still falls through to the family.
  ⚠ **Keyed on `b.kind`, never the display name** — `SHIPBOSS.infernoreaver` is called *"MAGMA WARD"*
  and `SHIPBOSS.magmaward` is called *"INFERNO REAVER"*; the kinds and names are crossed, so keying
  on what is printed on screen gives two bosses each other's voice.
- **alerts + the firewall** — a boss klaxon (2.6 s gate), a danger blip, a lock-on sweep, a beam
  charge, and `firewallArrive`, which is the first cue the wall-of-fire has ever had of its own (it
  borrowed the flamethrower's ignition). The `blocked` rule is untouched — it is 0801ad's call.

**Two silences fixed.** ⚠ **The stage-6 carrier's shield was silent on ordinary fire** — it painted a
196 px field effect and played nothing, so the one mechanic the whole fight is built on had no
audible feedback. And ⚠ **the enemy-shield sound sat OUTSIDE its own 55 ms cooldown** (`s.impactCd`
throttles the visual only), so it fired once per intercepted bullet.

⚠ **A VACUOUS PASS IN MY OWN PROBE, worth keeping.** Reading `window.Snd.TAME` returns undefined —
`Snd` is a module-scope const, so it is in the global *lexical* environment and is **not** a window
property (CLAUDE.md records this exact trap). With the table read as `{}`, "every key has a TAME row"
failed while **"every one carries a `min`" PASSED** — because an empty list satisfies `all()`. Two
checks disagreeing about one table is the tell; the burst test was the honest one.

`probe_sfx_0912j.py` **13 ok / 0 fail**. Suite **3,427 ok / 65 fail**, zero new failures.


## 0912L — the STAGE tab, and the difference between a snapshot and a live table

Mike's Bullets of Debug brief opens with *"level backgrounds, waves"*. Both are reachable; **only
one of them is editable**, and the panel says so rather than pretending.

⚠ **`_levelCfg()` RETURNS A FRESH OBJECT LITERAL ON EVERY CALL**, so what the bridge hands back is a
SNAPSHOT — writing to it changes nothing. A background panel full of live-looking inputs would be
exactly the placebo the FIRE tab's inert list exists to prevent, so it is rendered **read-only with
the reason attached**, and the probe asserts it contains **zero** input elements.

**What IS live:** `STAGE_AI_PROFILE` (read every frame by the wave pump — measured writing `cap`
11 → 17 and taking effect), the scroll position, and the wave plan.

⚠ **A WAVE IS A FUNCTION THAT SPAWNS, NOT A LIST**, so the only way to know what one contains is to
run it. `stagePlan()` dry-runs all 28 and **saves and restores everything it touches** — `run.stage`,
`curStage`, and the whole `enemies` array. Without that, reading stage 6's plan while looking at
stage 1 would strand stage 6's units in stage 1 and move `run.stage` out from under everything else.
Measured: `run.stage` 1→1, field 0→0. ⚠ **And the restore assigns a fresh array** rather than
splicing the old one — `enemies` is reassigned every frame by the cull, so a spliced reference is a
corpse on the next frame.

⚠ **`mapScroll` IS ADVANCED INSIDE `drawLevelMaster`, NOT IN THE UPDATE** (CLAUDE.md records a
fixture that measured it as +0 and read the level as dead). So the scrub writes it and the next
DRAW picks it up; play moves it again the moment the stage runs.

The wave list doubles as a check on earlier work: **all nine `l6v_*` types are visible in stage 6's
plan from inside the editor**, which is the 0912d fleet fix seen from the other end. Clicking a wave
row fires that wave for real.

`probe_bod_stage_0912L.py` **12 ok / 0 fail**. Editor 21/21, FIRE 18/18, overlay 13/13, bridge 18/18
all unchanged. Suite 3,427 ok / 65 fail, zero new failures.


## 0912m — the ART round trip and the JSON tab: Bullets of Debug is feature-complete

Mike: *"allowing us to edit our frame/sprite and then save the frame/sprite as an image and also
save our change as a replacement in game if we select."*

⚠ **THE EDIT HAPPENS IN HIS TOOL, AND THAT IS THE HONEST SHAPE OF IT.** A pixel editor inside the
panel is its own project, and a crude one would quietly violate the palette rules this repo's art
history is built on — 0906o's value-range exchange **halved a pilot's palette, 7,666 colours to
3,707**, and did it while looking plausible. So what is built is the ROUND TRIP:

    browse → preview → EXPORT a PNG → edit it anywhere → IMPORT it → live in the game → RESTORE

**10,689 keys** across the five stores, filtered and previewed at nearest-neighbour zoom so what is
on screen is the real pixels. ⚠ **The preview POLLS `rdy()`** — it is false on its first call
because that call is what starts the lazy load, and a one-shot check reports good art as missing.

⚠ **THE ASSERTIONS ARE ON THE PIXELS THE ENGINE SERVES, NOT ON A FLAG.** CLAUDE.md records why:
`lizzieSkinOn` could not detect a missing `_flushShipCells` because the same function set the flag
and did the repoint, so it stayed true with the work deleted. The probe reads back through
`XART.get` at every step — measured 120×146 → import a 48×48 → the engine serves `[0,229,255,255]`
→ RESTORE → 120×146 again, with no reload.

⚠ **THE SWAP IS IN MEMORY AND THE PANEL SAYS SO.** Making it permanent means writing the file into
the atlas and regenerating the manifest — a build step, and not something an editor should do behind
your back.

**The JSON tab** emits everything the editor is looking at — roster row, live unit, fire action,
stage and its AI profile, what art is overridden — as parseable JSON, copyable and saveable. ⚠ It
strips engine internals per field (circular owner refs and canvases make `JSON.stringify` throw),
and it shows the authored row *and* the live unit side by side, because they differ on purpose:
`EHP()` re-projects hp against a shots-to-kill band.

⚠ **A FLAKE FIXED AT THE SOURCE RATHER THAN LIVED WITH.** The FIRE tab's mount-marker assertion
failed 1 run in 3 at "0 px" — the same fault `probe_bod_overlay_0912h` already records. `s1jetdelta`
is a mover and the lab runs real time, so by the time the ink is counted the unit can have drifted
off and been culled, at which point `drawOverlay` correctly returns early and the canvas is blank.
**"The marker is not drawn" and "there is no longer a unit to mark" are identical to a pixel count**,
so the probe now pins the subject and says which. Three consecutive clean runs, 19/19.

Probes: `probe_bod_art_0912m.py` 13/13, FIRE 19/19, STAGE 12/12, editor 21/21, overlay 13/13, bridge
18/18. Suite 3,427 ok / 65 fail, zero new failures.

## 0912n — the flame flicker is back, re-baked from the current plates

Mike: *"re-bake against the current plates."*

⚠ **BOTH ROUTES THIS FILE RECOMMENDS WERE UNAVAILABLE.** 0906s recovered the flame by DIFFING the
baked plate against a pre-bake backup; 0907u used the source pack's THROTTLE PAIR (each pose shipped
twice, hull registered between them). Neither exists here:

- **`ship_<pilot>_nf` IS AN ALIAS OF THE BASE ON ALL NINE** — identical rects, measured. So
  `base − _nf` is zero. That is 0907u's *"`_nf` MUST ACTUALLY BE FLAMELESS"* bug, reintroduced by
  the 0909 per-pilot re-pack.
- The 0909 pack has no phase art and no throttle pair, and ⚠ **its own build script records the
  deletion as DELIBERATE** — *"the pack has no phase art, and shipGlowKey falls back to the base
  frame when a phase is absent."* 0912c read it as a silent loss; it was a documented decision.

⚠ **AND A COLOUR DETECTOR CANNOT DO THIS — 0907u proved it with five of them**, each breaking a ship
the last one fixed (Cole's exhaust is GREEN, Freezer's and Maverick's CYAN, while Yuri's hull is RED
and Falva's PINK). **So the signal here is GEOMETRY FIRST, BRIGHTNESS SECOND**, and that ordering is
the whole idea. Rendering the nine tails at 3× *before writing a line* shows the plumes plainly: they
PROTRUDE BELOW THE METAL and are the lowest ink on the fuselage. Bound the search to the bell columns
(the 0906r detector) and inside that small region the flame is unambiguously the bright part whatever
its hue — the hull colours that defeated every previous attempt are elsewhere and never considered.

⚠ **VALIDATED ON JUGGERNAUT BEFORE BEING TRUSTED ANYWHERE.** 0906r measured his authored flames at
ink x **73.0 / 129.5** on a 203-wide hull = **0.360 / 0.638**. This detector returns **59.0 / 104.5**
on his current 164-wide hull = **0.360 / 0.637**. Exact once normalised. Falva's pink plume is caught
without her pink hull; Yuri's red without his red hull.

**Two modulation lessons, both found by rendering at 7× and neither by a number.**
⚠ **A HOTTER FLAME DOES NOT GET BRIGHTER, IT GOES WHITER** — the plume core is authored at V=1.0, so
every brightness gain simply CLIPS: measured, the flare moved **7,282** against the settle's 24,511,
then **501** after a headroom reweight. Saturation is where the room is, and pulling the core toward
white is what a flame gaining energy actually does.
⚠ **AND A COOLING FLAME DOES NOT GO GREY, IT GOES DEEPER IN ITS OWN COLOUR** — a flat value scale
turned Cole's white-green core ASHEN and Yuri's white-red to grey, because darkening a near-white
pixel walks it toward neutral. The settle is the true inverse: toward the fully saturated version of
its own hue, then dim. **Hue is untouched in both**, so 0906t's gradient survives.

⚠ **ALPHA IS NEVER WRITTEN — measured 0 delta on all nine.** *An animation must not move the
silhouette* (0906s); a phase shares its base frame's rect exactly, and the suite now asserts it.

⚠ **45 DISTINCT RECTS, NOT 72.** The 0909 pack aliases `_pv2` onto the base and `_pv1`/`_pv3` onto
`_l`/`_r`, so 8 phase-bearing keys per pilot resolve to 5 distinct frames: **90 baked cells, 144
rows** — the same count as 0906s by a different route.

⚠ **AND IT BROKE LIZZIE'S COSTUME TOGGLE, WHICH AN ASSERTION CAUGHT.** `applyLizzieSkin(false)` used
to DELETE `ship_lizzie_g1`, correctly, because the stock hull had no phase keys and a leftover B-42
rect would flicker her own ship into a bomber. With stock phases existing, the right behaviour is to
RESTORE — which `applyLizzieSkin` already does, since `_lizzieStockRects` snapshots every suffix. The
assertion's *expectation* was stale, not the code, and it is repointed to the stronger claim: the
rect must come back exactly AND her flicker must survive the round trip. Measured: it does, at 3 keys.
⚠ My first repoint of it read the stock value AFTER the costume was applied, so it compared the B-42
rect against the restored stock one — a check that could only ever fail, and did.

**Measured in Chromium: `shipGlowKey` returns 3 distinct keys on all nine pilots over a real 400ms
window, up from 1.** All 7,045 atlas cells still resolve. Suite **3,432 ok / 63 fail** — the lowest
it has been, with its one deliberate red now GREEN and nothing replacing it.

Tools: `_BUILD_SOURCE/flame_mask_0912n.py` (the detector, with its own proof render),
`_BUILD_SOURCE/bake_ship_glow_0912n.py` (the bake; refuses to run twice, since it appends).
Backups: `_BUILD_SOURCE/_backups/ships_pre0912n/` and `manifest.js.pre0912n`.


## 0912q — the retina lock is a HEADER RULE



Mike: *"when bosses want to fire homing missiles on you, target a retina on the player and make it

flash and beep with the retina noise and beep rapidly as they are about to fire off and then the

missiles come at us the retina stays locked until we either barrel roll to shake it off, dodge at the

last second, somersalt or shoot down the missiles. this should be a header rule for most enemies and

mini bosses and bosses."*



**Any unit that fires homing missiles goes through `enemyLockOn(src, delay, {fire})`.** A lock is

`arming` (the `retm_` retina on the player, shrinking, flashing on the beep) → `locked` (missiles

away, `retmb_` solid, its rounds STEER) → `broken` (a barrel roll, somersault or charge dash STARTED

after the lock) or `released` (every missile it launched is dead or culled). A locked round inside

`LOCK_COMMIT_PX` freezes its heading for good — that is the last-second dodge. `_lockLaunch` tags

whatever the fire callback pushed, so a caller never has to know the rule exists. Salvos routed

through it: `enemyVolley` salvo, `shipBossAttack` mslhome, `vileAttack`, `updateModularBoss` racks,

the helicopter's phase-3 pair and re-entry rockets, the mauler and every racer phase.



⚠⚠ **IT SUPERSEDES TWO RULINGS, EACH FOR LOCK-BOUND MISSILES ONLY.** 0813a's silent lock (the

complaint was a triple-beep PER LOCK stacking into a siren) and 0819e's *no homing past the

helicopter*. Rounds with no lock still fly the vector they launched on, and §230 now counts the two

populations apart so it still proves that.

⚠ **THE SIREN CANNOT COME BACK BY CONSTRUCTION.** `Audio.SFX.retinaLockBeep` has exactly ONE caller —

the scheduler in `updatePlayerLocks`, rescheduled off the SOONEST pending launch — and a unit that

is still arming queues further launches on the retina it already holds. §21's old "≥3 simultaneous

locks" assertion pinned the stack itself and now counts launches on one retina.

⚠ **THE EVASION IS AN EDGE.** A lock placed mid-roll is not broken by that roll, or every lock landing

in the 5 s roll window would evaporate on frame one.

⚠ **`ovReticleVolley` WAS A SECOND PUSHER OF THE OLD LOCK SHAPE** (`{delay,fired,_visualOnly}`), found

only because the suite crashed on `L.launches is not iterable` at section 20 — rule 3's zero-failure

crash, caught by the COUNT (179). Grep for `playerLocks.push` before changing the lock object again.

⚠ **The helicopter's own `homing` torpedoes keep their authored steering while locked**; the lock

only decides when they stop (`!b._committed` now gates the homing block too).



Sound: `retinaCharge` once at acquire (TAME min 0.80), `retinaLockBeep` = `nsp_console_beep.mp3`

(TAME min 0.045). `probe_retina_lock_0912q.py` 26/26 — every clause driven in real Chromium, including

a real player round shooting the missile down. Suite §285.

## 0912r/s — the Razorback is stage 1's miniboss; the Jungle Cruiser goes to stage 3 in ice; ALTBOSS3

Mike: *"the tank ... should replace the stage 1 miniboss entirely. Take THAT stage 1 miniboss, palette
swap to an icey combination, and use as the new stage 3 mini boss. store that stage 3 miniboss were
replacing for later as ALTBOSS3."*

**The RAZORBACK** is his approved standalone pack ported as a sub-boss rig (`razorbackInit/Update/Draw/
Hit/PartAt`, `b._rzb`), hooked like the Chaos Harrier: its own arrival, drive and weapons, per-part hit
geometry through `subBossHitPart`, damage routed into part pools through `hitSubBoss`. Guns -> turret ->
hull; Suppression, Sonic Hammer (rounds + a pressure wave, Cole's `coleSonicBoom`), Razor Rack, Resonance
Nova, Armored Rush. Art: 25 loose plates `rzb_*` from the forest swap (hue 87 -> 118, measured on the
file AND on the live canvas; the eye called it neon and was wrong).
⚠ **THE RAZOR RACK IS THE RETINA LOCK'S FIRST NATIVE USER** — ten launches queued on ONE retina, 0.22s
apart from alternating pods down a narrowing fan. Never three at once (Mike). Measured: max 1 missile
per frame, 10 distinct headings, 10/10 lock-bound.
⚠ **THE ENGINE RAISES A MINIBOSS TO ITS STAGE HP FLOOR AFTER SPAWN** — 890 in the part pools against a
938 maxhp, so the hull emptied with 48 hp on the bar and the tank could not die. `R.hpSync` re-proportions
the pools to whatever maxhp the engine settles on. Any future part-pool unit needs the same.
⚠ **THE PACK'S SHADOW WAS A TRANSLUCENT RECTANGLE** — on this engine's terrain that is exactly the
"hitbox square" Mike has reported before. It is the hull silhouette flooded black now.
⚠ **`debugFightList` REJECTS A NAME EQUAL TO ITS KIND IN CAPITALS**, so "RAZORBACK" failed the
authored-name check by construction. The debug table carries "RAZORBACK SIEGE TANK".

**The FROST CRUISER** is `frostcruiser`: the Jungle Cruiser's whole authored encounter on
`nsb_frost_cruiser.png`. ⚠ **THE CRUISER IS OLIVE DRAB, NOT GREEN** — 195 green pixels of 18,360;
the hull sits at hue 55-75 with rust trim at 18-30, so one rotation would have turned the trim teal.
`_BUILD_SOURCE/ice_swap_0912s.py` rotates TWO bands with gentle gains (palette 60 -> 59, alpha delta 0).
Every `b._ship==='junglecruiser'` branch (11 sites) now asks `jcShip(b)`, so the two cannot drift.
⚠ Ice on the ice field is lower contrast than jungle on jungle — his call, flagged, not changed.

**ALTBOSS3**: `const ALTBOSS={3:{kind:'rimewall',...}}`. Stored, NOT retired: its row, art and encounter
survive and it still spawns by kind; `DEAD_SUBBOSS` does not name it. (Its display name is CRYO SPEAR —
the kinds and names are crossed on these rows, as 0912j already recorded.)

⚠ **A LOCK MUST NOT CALL `Math.random()`** — the sand-tank ordering fixture reads the unseeded wave plan,
and every random draw shifts it. The retina's spin is derived from the lock id.

Probes: `probe_razorback_0912r.py` 19/19, `probe_frostcruiser_0912s.py` 6/6. Suite §286.

## 0912t — the Furnace Tyrant is stage 2's boss, wearing the Magma Ward's fire shield

Mike: *"the ember boss should be the new stage 2 boss, replacing our old one but use the old one's fire
shield instead of this ones. its pretty straight forward although the laser targetting could be better"*
and *"faster projectiles"*.

**His approved Chainborn encounter, ported as a boss rig** (`furnaceInit/Tick/Combat/Draw/Hit/HitTest`,
`b._furnace`, `b._fz`). ⚠ **IT TAKES OVER THE `infernoreaver` ID ON PURPOSE** — every Magma Ward barrier
function is gated on that id and `hitBoss` asks the barrier BEFORE the rig sees a round, so the old fire
shield arrives with the id. The pack's own shield plates are not shipped. The shield rearms once, at 70%,
as the core opens; the head phase carries none.
Phases as approved: ARMS (flamethrower 900-degree spin, cannon, cross-screen sweep) -> CORE (reactor nova
rings, furnace lance, double helix) -> HEAD, which flies alone — the named NO BOSS SPLITS exception above.

⚠ **THE PACK'S EYE LASERS COMMITTED TO A 0.23s GUESS**, so reversing during the charge missed every volley.
Now each eye slews onto the player through the charge (4.0 rad/s, 0.10s lead), holds a short lock, and
keeps a slow 0.85 rad/s track while burning. Measured: a player who reversed late is 0.000 rad off when
the beam opens; a committed 170px dodge takes 0 hits; standing still takes 29. The lance creeps toward
the player at 28px/s while it burns.
⚠ **THE ASSEMBLY DESCENDS FROM ABOVE** — the pack rose from below its arena, which here is the player.
Chains, latches and cue timing are the pack's (chain launch/reel, arm lock, power surge: its six
synthesized WAVs, registered as `furnace*` with TAME rows).
⚠ **THE WHOLE RIG SITS `FZT_YOFF` 38px LOWER THAN THE PACK MAPS TO.** The top 77 world px are the BOSS and
SHIELD gauges; at the pack's heights the predator head — phase 3's only target — flew half under the
SHIELD bar. Found in the probe's screenshot after 25 green assertions; no number could see it.
⚠ **A PROBE THAT CALLS `furnaceHit` DIRECTLY MOVES A PART POOL AND NEVER THE BOSS'S HP**, so it cannot reach
`bossDie`. Drive `hitBoss` with `_lastHitX/_lastHitY` set — the real path.
⚠ **THIS BASH TOOL COLLAPSES A DOUBLED BACKSLASH TO ONE INSIDE HEREDOCS.** A Python needle written as
two backslashes and an `n` arrived as a single backslash-escape, i.e. a real newline, and matched nothing;
the same collapse produced the `invalid escape sequence` warnings. Scripts containing backslashes go
through the Write tool, never a heredoc.

Projectiles: pack px/s x `FZT_S` (0.70) to per-frame, x `FZT_PFAST` 1.35 (cannon 3.09 -> 4.17 px/frame).
HP keeps the pack's proportions of whatever maxhp the engine settles on (the Razorback's hpSync lesson).
⚠ **A RIG THAT RETURNS EARLY FROM `shipBossManoeuvre` SILENCES BOSS MODE SCENES ON THAT BOSS.** The first cut
of the Furnace hook returned before `sceneDirectorTick`, so an authored scene moved, fired and culled nothing -
caught only because the scene fixtures happen to use the stage-2 boss. The director now runs first, the
rig between tracks, and `sceneClampTick` still fences it. Any future rig hook needs the same order.
Probe: `probe_furnace_0912t.py` 25/25. Suite §287.

## 0912u — the Tempest Leviathan is STAGED for Stage 6's miniboss (not wired)

Mike: *"snag the new tempest levithan, palette swap the red to black/dark gray. this is our new mini-boss
and fighting style for level 6's miniboss. upload this to the github as a seperate zip and file set with a
passover so my main pc can understadn waht to do"*

**Nothing in `assets/game.js` changed.** The playable encounter, black plates, proof and zip live in
`_STAGING/tempest_leviathan_0912u/` (+ `.zip`); the wiring plan is `docs/PASSOVER_TEMPEST_LEVIATHAN_0912U.md`.
Stage 6's miniboss is still `blacksteel` until someone follows that plan.

⚠ **A CHROMA-REMOVING SWAP CANNOT PASS THE 20%-PALETTE GUARD, AND THAT IS MEASURED, NOT ASSUMED.** Red to
dark gray lost 34-37% of RGB colours at every one of five settings (sat x0.10-0.22, value x0.52-0.66, with
and without a hue rotation). A ratio that does not move with the parameters is intrinsic, not a shredder.
`tempest_blackswap_0912u.py` guards on distinct VALUE levels in the painted band instead (182/255, 200/255),
alpha and leftover red — and the proof was read at full size on the live Stage 6 field first.
⚠ **`*.zip` IS GITIGNORED**; `!_STAGING/*.zip` is the one exception, for hand-off drops.
⚠ **`leviathan` IS ALREADY A `spawnBoss` KIND** (LEVIATHAN CORE) and five other units carry LEVIATHAN names —
the passover names the new kind `tempestleviathan`.

## 0912v — the Tempest Leviathan's light-gray brother is STAGED for Stage 8's miniboss (not wired)

Mike: *"remove the giant reaper mini boss, and add another levithan ship in there, but palette swap that one
ot be more light gray then black. this will be its brother ship that does diagonal motions and vertical
motions and horizontal motions, but overall flys across the screen up and down, side to side off screen and
returning to flake you out."*

⚠ **"THE GIANT REAPER" IS THE HERALD OF DEATH (`heralddeath`, SUBBOSS[8]) — FOUND BY RENDERING, NOT BY NAME.**
No stage table names a reaper (GRAY REAPER is only a mega-boss form). Four candidates were drawn side by side:
the Blacksteel Raptor is an F-22-style jet; the Herald is a bone-winged skull. `assets/game.js` is still
unchanged — the Herald keeps the slot until the brother is wired, so Stage 8 is never left without a miniboss.

The brother lives beside the black ship in `_STAGING/tempest_leviathan_0912u/encounter/`: `engine-brother.js`
(a subclass — `engine.js` and the black ship's axis-only test are untouched), `brother.html`,
`brother-test.cjs`, `assets/brother*.png`. Plan: `docs/PASSOVER_TEMPEST_LEVIATHAN_0912U.md` §7.
⚠ **LIFTING DARK METAL TO LIGHT GRAY IS A RANGE STRETCH** — `tempest_grayswap_0912v.py` uses an offset plus a
~1.3 gain (0906o), keeps the outer 2px outline dark, and was refused once for leaving a ~1,000px red rim in
that outline ring (paint there is now desaturated with its value kept).
⚠ **A HITTABLE FLAG SET BEFORE A MOVE IS WRONG FOR ONE FRAME PER EXIT** — measured 62 times per showcase run
by the brother's test; it is decided after the move now. Same trap anywhere a unit leaves the screen.

## 0913 — the Herald of Death is STORED (ALTBOSS[8]); the Tempest brothers fight together on Stage 6 only

Mike: *"store the hod. and yes they fight together. they are meant to fight together on stage 6 only. not used
on stage 8 at all.."*

**Game change:** `SUBBOSS[8]` is empty and `ALTBOSS[8]={kind:'heralddeath',…}` stores the Herald exactly like
`ALTBOSS[3]` — row, art, reels kept, still spawnable, NOT in `DEAD_SUBBOSS`. **Stage 8 has no miniboss** until Mike
picks one. ⚠ **An empty `SUBBOSS[n]` is safe, and that was checked before emptying it:** the trigger is guarded
(`if(SB && …)`), `debugJump`/`warmStage`/`debugFightList` all guard, and the boss gate is the stage clock
(`stageTimer>=curStage.length`), not `subBossDone` — the suite's 140-second stage-8 soak still reaches VILE EXISTENCE.
⚠ **FIVE suite assertions pinned the old slot, found in two passes** — §43's `SUBBOSS[8].kind` read (null-safe now),
§220's named-miniboss loop, §238's row pin, the debug menu's 18-fight count (17), and §218's "all eight stages name a
miniboss", which the first grep missed because its wording differs. Grep for the table INDEX (`SUBBOSS[8]`,
`i<=8`), not for a phrase, when a roster slot changes.

**Staged (not wired):** `duo.html` / `engine-duo.js` / `duo-test.cjs` — both brothers in one Stage-6 fight with
tag-team rules (no ram during a crossing; the gray waits off-screen while the black rams; pincer; survivor fights on;
one escape; the player is never moved). Passover §8 is the wiring plan.
⚠ **Two duo rules failed their first cut:** a hold checked BEFORE a regroup that exits and plans in the same call
never fires (0 held frames), and a run still inbound from off-screen must count as a crossing (310 conflict frames).

## 0912u — the fire themes, and a miniboss that never had music of its own

Mike: *"use fireboss for fireboss mini boss fight theme, store the miniboss fight theme and name it
unused_fire. Use bossfight3 for the 2nd level boss fight theme, store the 2nd level boss fight theme
as unusued_fire2. use cowboyfromhell as the boss fight for level 4, and scrap what we had for it."*

⚠ **A MINIBOSS AND ITS STAGE BOSS PLAYED THE SAME KEY.** The sub-boss spawn in `updatePlay` asked
for `'boss'+run.stage` — exactly what the boss spawn two lines below asks for — so no miniboss in
the game had a theme of its own: the Magma Ward and the stage-2 boss both played
`boss2_magma_colossus.mp3`. The spawn now asks for `'mini'+stage` first and falls back to
`'boss'+stage`, so only a stage that registers a `mini<N>` key changes. **Registering `mini<N>` in
the code-owned `BOFA.music` block is all it takes to give another miniboss its own theme.**
⚠ **SO "STORE THE MINIBOSS THEME" AND "STORE THE STAGE-2 BOSS THEME" WERE ONE FILE.** It is stored
once as `unused_fire.mp3`, and `unused_fire` and `unused_fire2` both resolve to it rather than
shipping the same 2.45 MB twice.
⚠ **THE STAGE-4 MINIBOSS RIDES THE FALLBACK**, so scrapping `boss4_iron_revenant.mp3` put Cowboy
From Hell on the Olive Warden as well. A `mini4` key is what separates them.
⚠ **THE NEW TRACKS ARRIVED ~5 dB HOTTER THAN THE BOSS SCORES BESIDE THEM** (`volumedetect` mean
-10.5..-11.3 dB on the WAVs with peaks at 0.0, against -16.1..-16.6 / -2.2..-3.0 for boss1-5). The
global music slider cannot fix one hot track, so they were gain-matched on encode — volume only, no
compression — landing at -16.7..-16.8 with peaks of -4.2..-4.9. Encoded at the format every boss
track uses, **112k CBR / 44.1 kHz stereo** (about 6 MB for the three, from 80 MB of WAV). Nothing on
PATH encodes MP3; `imageio_ffmpeg` in the system Python bundles an ffmpeg with `libmp3lame`.
⚠ **REGISTERED IN THE CODE-OWNED `BOFA.music` BLOCK IN game.js**, beside `cinematics` and
`opener`, because that block's own note records the generated manifest reverting hand-edited audio
mappings. `boss2` and `boss4` were ALSO repointed in manifest.js so nothing in it names a renamed or
deleted file.
⚠ **CLAUDE.md HAS MIXED LINE ENDINGS ON MAIN** (3265 CRLF / 374 bare LF, measured before this note).
`.gitattributes` only fixes game.js (LF) and test_fl.js (CRLF), so this file has no contract and an
append that assumed one was refused by its own assertion. This note matches the ending of the section
it follows; nothing else in the file was normalized.
Verified in Chromium with the rAF loop frozen so nothing could swap music under the test: the real
spawn path asks for `mini2` (stage-2 miniboss), `boss2`, `boss4` (stage-4 miniboss and boss) and
`boss1` (stage-1 miniboss, the control); all four tracks reach readyState 4 and advance, durations
137.2 / 124.8 / 155.6 / 174.8 s, HTTP 200, 0 console errors. Suite 3,488 ok / 64 fail before and
after, identical failure names.

## 0912v — the campaign map in pieces, its button bar, and the stage-5 warp drive

Mike: *"Use spritecook, regenerate the entire map but this time as seperate pieces, a parallax background
you can amke scrolll and animate, a better UI, instead of the pause menu you can put the buttons up top like
a menu to select by pressing up or down at any time and using left or right while on the stages to go stage
to stage, or button to button if you go up to the buttons. Next, we need proper warp gate effects when
entering the warp gate on stage 5, they are janky what you have. I need warp drive effects really, and warp
drive screen effects as we enter all 8 gates and eventually warp to stage 9."*

**The map is ten SpriteCook islands, an ocean tile, seven clouds and a button bar** (`assets/game/campaign_map_v2/`,
baked by `_BUILD_SOURCE/campaign_map_v2_0912v.py`, registered as `cm2_*` in code - manifest.js is generated).
Layers: ocean (parallax 0.38, drifting, a counter-drifting swell) -> island shadows -> bobbing islands, locked
ones in a slate luminance bake -> ambient FX from families cmapFxDraw already used -> cloud shadows -> clouds
(1.28). The camera flies to the screen's subject; the boot frames the whole world. The old plate path is kept
as the fallback, so every pinned string in `_drawStageSelectInner` still describes live code.
⚠ **world = SSEL_POS * 1.45 + 10 IS A UNIFORM SCALE, ON PURPOSE.** The screen-direction navigator
(`sselMoveHorizontal`) and every relation section 243 pins are preserved by construction, so Mike's "Left from
stage 6 flew right" regression cannot come back through the new layout.
⚠ **`sselFlagXY` RETURNS WORLD COORDINATES WHILE THE MAP IS ON.** Everything drawn on the map runs inside
`cmap2ApplyCamera`; the deploy zoom and the pointer are SCREEN space and ask `sselFlagScreenXY`. That is the
world-vs-screen trap this file has recorded five times, named at the split so it is not six. Markers keep
their screen size through `_fz` (1/zoom), or the boot overview shrinks every flag to a speck.
⚠ **THE SECRET'S STREAK (5 -> 9) IS 517 WORLD PX TALL AND NO SINGLE-ISLAND ZOOM HOLDS IT.** The first cut framed
the midpoint and the camera fence pinned it: the portal sat under the bar and stage 5 under the stage card, on
the probe's own frame. `cmap2Frame` fits both nodes between the bar and the card, with the fence lifted.

**The pause modal is now the bar across the top.** UP climbs to it from anywhere on the live map, DOWN comes back,
LEFT/RIGHT walk stage to stage on the map and button to button on the bar, FIRE presses, Start toggles, BACK
comes down. SAVE / LOAD / EXIT (still `CAMP_PAUSE_BTN`) open a drop-down that unrolls out of the bar and rides
the modal's own state (`campPause.bar`), so every gate that already stopped the map reading keys under the menu
holds unchanged. ⚠ **EXIT ASKS FIRST (STAY lit) - MY CALL, NOT MIKE'S:** the old modal needed Enter to open, the
bar is one UP away, and RETURN TO MAIN MENU loses the campaign session. One `if` to take out if he wants it gone.
⚠ The authored button plates are 52 backing px tall and the bar's blue channel is 30 (rows 26..57, measured):
the buttons sit ON the rails deliberately, which is what reads right in the render.
⚠ **THE FIRST CLOUD SHEET READ CHUNKY BESIDE THE ISLANDS** - seven small clouds at x3 is 3px grain against the
islands' 1px detail. The second plate (four large clouds, x2) is sliced by its empty GUTTERS, not by connected
alpha: a cloud's loose puffs are separate alpha islands and a component slice drops them or hands each its own
sprite. Mirrored for seven shapes. (9 credits; 134 left.)

**The warp drive.** What was janky, read out of the source first: `warpFxDraw` ran INSIDE drawWorld's camera and
pasted the canvas back through `translate(-camX)`, so the "refraction" was the stage re-drawn up to 200px
sideways; its tunnel, rings and the eight pips were in world space and slid with the camera; a pass changed an
alpha and played a tone; the warp-out lerped `player.x` (WORLD) toward `VW/2` (SCREEN) and drew its portal at a
fixed screen point while the gates vanished; the white faded back out over the frozen stage before the map cut in.
Now one drive level (gates passed / 8, 1.25 through the jump) drives: space accelerating (the stage-5 loop runs up
to 8x cruise), streaks pouring out of a vanishing point that leans toward the next gate, the authored tunnel web
(`nfx_warp_tunnel_`) turning around it - all UNDER the fight, in screen space via `_wdScreenM`, the matrix
drawWorld holds before its camera (never `setTransform(1,0,0,1,0,0)`, 0814b). Every pass: the gate flares and
implodes, `ch_warp_` fires in it, stage 5's own `nsr_comet_` ring throws off it, the camera kicks, one flash. The
jump: the portal forms IN gate eight (`nfx_wportal_`), the ship is carried under it in WORLD space and punched
through the mouth, `chrift_` tears open, the screen HOLDS white and the map resolves out of that white
(`drawStageSelect._whiteIn`). ⚠ **Gate speed, spacing, the 28px mouth and the pass test are untouched** - the run
is no easier or harder. ⚠ `_speedLines` is the streak renderer now, called from ONE place, which is exactly what
section 241 always pinned ("remain only in the Stage-5 interactive gate run") - it had been failing since the
gate run stopped calling it.

⚠⚠ **THREE PROBE FAULTS, ALL MINE, ALL WORTH KEEPING.**
1. **Pinning `invuln` at 99999 hid the ship for the whole recording.** The damage blink is
   `Math.floor(invuln/4)%2`, and 99999 sits on the hidden phase; eight gates were passed by nothing on screen,
   and every state check was green. Keep a probe pilot alive by stubbing `playerHit`, never by pinning invuln.
2. **Tagging the tunnel's blits by "the warp-out is live" mixed two callers** - through the jump the drive AND
   `warpFxDraw` both blit it - and two runs in a row reported a 105.6px "offset" that was |VW/2 - vpx| exactly.
   Tag by CALLER (wrap the function; a top-level declaration's binding is reassignable).
3. **The bar's three buttons WRAP.** The map probe pressed LEFT three times from EXIT, landed back on EXIT, and
   "confirmed" RETURN TO MAIN MENU - so every later check ran on the title screen and failed. Walk a wrapping
   menu by reading its index, not by counting presses.
⚠ **THE LEDGER'S `sha12` IS sha256 OF THE FILE IN THE REPO, first 12 hex** - verified against four Warden entries.
And it is 2-space CRLF JSON: a `json.dump` rewrite changes the formatting of every entry, so entries are appended
as text (the first attempt refused itself on exactly that check).

Probes: `probe_cmap2_0912v.py` 39 ok / 0 fail, `probe_warpdrive_0912v.py` 18 ok / 0 fail
(page errors: 0 and 0), both in real Chromium through shoot.py's server, TRAP_RAF and STEP, every input
a real key tap. Suite section 288 (33 assertions) and 215 updated for the bar. Suite **3,523 ok / 62
fail** against the 3,488 / 64 baseline: +33 new, 2 repaired (241's streak count, 156's arming pin), 0 new failures
- the one stage-select name in the red list ("the map prefetches the highlighted stage") pins `sselIndex`, a name
0807e removed on purpose, and predates this drop.

⚠ **THE MAP'S MOVE PING FIRED AT 60Hz, AND THE TRAILER CAPTURE'S SOUND LOG FOUND IT - NOT AN EAR, NOT A PROBE.**
`sselShipUpdate` played `mapMove` whenever its target point differed from last frame's: a test for "the cursor
moved" that was only true on a cursor change while the flags stood still. On the map in pieces `sselFlagXY` is
the island's bobbing world point (`cmap2FlagXY` adds `cmap2Bob`), so it was true on EVERY frame - **1,200 plays in
1,140 frames**, the three-element pool restarting `nsp_nav_ping.mp3` at 60Hz for as long as the map was up, and
`mapMove` has no TAME row, so no retrigger gate caught it. It compares the stage now (`sselShip.cur`); re-recorded,
**7 plays for 7 stage moves**. Suite unchanged at 3,523 ok / 62 fail.
⚠ **A POINT THAT MOVES FOR A COSMETIC REASON IS NOT AN EVENT.** Anything that diffs a flag position, or any `cmap2`
world point, to detect a change inherits exactly this fault.

## 0912w - two wrecking balls, not six

Mike: *"Juggernaut should only get two wrecking balls attached to him that swing in opposite circles around him like a
smashing shield."* `WB_RING` is two rings of ONE ball each - radii 62 and 92, the same 2.4 rad/s in opposite directions,
half a turn apart. 0912a's six (three to a ring) read as a cage of iron around him rather than two flails.
⚠ **THE RINGS KEEP DIFFERENT RADII ON PURPOSE.** At one radius, opposite spins put both balls on the same circle and
they would pass THROUGH each other twice a revolution; one ring outside the other, their paths cross in front of him and
behind him and never overlap. Ball size, hit radius, re-hit clock and damage are unchanged - two balls simply cover less
of the circle than six did, which is what he asked for.
`probe_charge_0912a.py` 21 ok / 0 fail in real Chromium (radii [62, 92], spins [-2.4, 2.4], balls cull rounds and hit
the boss); suite section 281's ball count now asserts two, one per ring. Suite 3,523 ok / 62 fail, unchanged.

## 0912x - the level-3 laser warns with the pack's FOV cones and alert frames

Mike: *"Use the proper pov frames for the level 3 boss that we have now"* and *"When the alert frames show the laser
about to fire. Use those new ones we got that were green yellow and red."*

⚠ **"POV FRAMES" ARE THE FOV CONES, AND A GREP FOR "pov" CANNOT FIND THEM** - it finds only Stop Resisting. 0905h
already records him calling the laser lane *"that ugly field view"*, and the Boss Mode pack ships
`fov-light-green/-yellow/-neon-red.png` beside `alerts-lightgreen/-yellow/-neonred.png`. Both were already cells on
`ui_bossmode_fx` (`bmfx_fov_<col>_tall`, `bmfx_alert_<col>_danger`), drawn by nothing but the scene director's zones.
A round went to asking him which frames he meant. **Search `assets/bossmode/ui/` by meaning before asking.**

**His own 0906 spec says how to use them:** green at 25% while the lane is safe, yellow while the attack is prepped
with the hazard flashing above it (*"the hazard shouold not be part of our warning area"*), red when it is
*"literally coming"* - *"not with arrows at all"*. `l23FovDraw` steps the cone green -> yellow -> red across
`L23_WARN_T`, a third each, and `l23WarnSymbolDraw` wears the alert frame in the same colour: green held steady at
0.62, yellow and red on the existing accelerating blink.
⚠ **KEYED BY FAMILY (`L23_FOV`), THE SAME WAY `L23_ALERT` IS.** Only `rime` has a row, so the lava and legion lanes
still draw exactly as they shipped. The arrow plate is the fallback while the frames decode - a laser is never left
without a tell.
⚠ **THE PLATES ARE ALPHA 128 BY AUTHORING** (every cell 0 or 128): opacity 1 is the pack's 50%, and his 25% green is 0.5.
⚠ **THE CONE IS SIZED TO THE BEAM, NOT BY `sceneDrawZone`'s MAPPING** (0.625x its height), which at a laser's length
warns a ~180px wedge for a 27px beam. Apex on the muzzle, the LIVE swept angle, curved base on the bottom edge of the
field, widest row 2x the beam's lane. Cell geometry measured, identical on all three colours: apex (159.5, 11),
widest row 126px at y 251, arc bottom y 278.
⚠ **SMOOTHED ON PURPOSE.** The cone is stretched ~4x down the lane, and nearest-neighbour turns its edge into a
staircase - exactly the "jagginess" he asked this art to remove.
⚠ **WARMED AT SPAWN AND AT EVERY WARN** - `XART.rdy` is false on its first call, and the green third is the first
frame asked for.

`probe_fov_telegraph_0912x.py` PASS in real Chromium: warn 3.00s; per third the cone drew on 27/27, 25/25 and 27/27
frames with 0 wrong colours, 0 arrow lanes and 0 old signs; the green frame held steady while yellow (13 on / 12 off)
and red (16 on / 11 off) flashed; the lava control still asked for `nwarn_lane` and never a cone; the lane below the C
cannon shifted R-B +141 in the yellow third and R-G +67 in the red against a no-beam baseline; 0 errors. Proof:
`docs/proofs/fov_telegraph_0912x/_phases.png`. Suite section 289, 8/8. Suite **3,531 ok / 62 fail** against 0912w's
3,523 / 62, failure names identical with the numbers masked.

## 0912y - every hit flashes, the Furnace Tyrant included

Mike: *"Ensure all weapons cause enemy flashes including our new stage 2 boss."*

⚠ **THE FLASH WAS SET AFTER THE ROUTERS.** `hitEnemy`, `hitSubBoss` and `hitBoss` all set a flash, but only after every
shield, barrier, wing pool and part router had its chance to swallow the hit. So the Furnace Tyrant never flashed under
the Magma Ward's fire shield (the whole opening, and again from the core phase), a round that missed its small part
circles returned before any flash, the Blacksteel's wings and a shielded Magma Ward took hits in silence, and ship
bosses drew a 0.08 flash against a 0.18 scale that burned down twice a frame - about 38% for two frames, i.e. invisible.
`markHit(t)` is called FIRST in all three and never shortens a longer flash.
⚠ **A RIG THAT DRAWS ITS OWN PARTS MUST HONOUR `b.flash` ITSELF** - `shipBossDraw` hands the Furnace to `furnaceDraw`
before its own tint runs. `furnaceDraw` now collects every plate it draws and re-blits them tinted through
`fztFlashSprite` (fztSprite's own pivot): 0.8, or 0.55 while the fire shield is up so steady fire does not strobe the
boss white.
⚠ **`furnaceHit` RETURNED 0 FOR ANY ROUND BESIDE A PART** - orbs, fireballs, blasts, shards: no damage and no flash, which
reads as "that weapon does nothing to the boss". The nearest open part within 2.6 radii takes it. And two impact points
read an undeclared `p` (strict mode: always null), throwing the real point away.
Six enemy draws had no hit tint at all - `drawTur360`, `drawBunker`, `drawElite` (a composite canvas: additive re-blit),
`sandTankDraw`, `drawS9VoidEnemy`, the kamikaze rotated branch - and two of them carried comments claiming one.
(0913: a sealed quad-laser is exempt - it keeps its blue shield pulse, 0807b.) `probe_hitflash_0912y.py` PASS in real Chromium: a shield-up Furnace hit 1,298 white px against 0 once burnt out, a
direct arm hit 634 vs 0 with the pool dropping, a hit 1.8 radii beside the arm now does damage, the cryospear 923 vs 523,
the sand tank tinted, a Blacksteel wing hit flashes 0.16, 0 errors. (The bunker and 360 turret did not spawn on stage 1
in the probe - source-pinned only.) Suite §291.

## 0912z - Juggernaut's balls stay on their chains, and the ram can be seen

Mike: *"Juggernauts wrecking balls need to be anchored to his chains and the chain anchored to the ship at all times.
The charge dash needs more visibility."*

⚠ **THE CHAIN WAS DRAWN POINTING AWAY FROM ITS BALL, ON EVERY FRAME.** `rotate(ang+PI/2)` with the links laid down local
+y puts them at ang+PI - 46-121px from the ball. The line fallback was right, so nothing looked wrong until the link art
decoded. Found by wrapping the game context's OWN `drawImage` and carrying each blit through `getTransform()`.
⚠ **A ONE-FRAME LAG.** `wreckTick` placed the balls before the roll, somersault, dash and movement moved the ship (3px in
flight, 13px in a roll, 29px on a dash's first frame). Both draws now place every ball from the LIVE ship
(`wreckPos`/`wreckSync`), which also carries them through the stage-exit flyover.
⚠ **THE DASH STRETCH SWITCHED** 1.18x on and off in one frame - a 17px pop each way. Eased (`b.st`).
⚠ **STALE BALLS.** The only clear lived inside `wreckTick`, which `updateSpecial` never reaches once `special` is null, so a
stage start or the attract demo left two frozen balls and 400px chains drawing under the next pilot. Both draws gate on
`wreckActive()`; `endSpecial`, `clearPilotFX` and `attractDemoEnd` empty the array.
The chain leaves from under the hull now (`WB_CHAIN0` 14). The ram: a shock ring and a burst where it launched, orange
afterimages every other frame (`drawChargeGhosts`, under the hull), speed streaks, the `jchg` plate stretched along the
run, a bigger wake allowed past the particle cap, a held shake, a ring and a thump where it lands, and the ram-boost
sample (`maverickHelixRelease`) instead of Cole's boom.
⚠ **A PROBE THAT COUNTS "LINKS ON THE FAR SIDE OF A BALL" FAILS ON CORRECT CODE** - the two balls often orbit opposite each
other, so ball B's chain sits behind ball A. Count links that point at NO ball instead.
`probe_wreckdash_0912z.py` 23/23: every chain points at its ball, last-link gap at most 16px, first link 14px from the
ship, 0 orphan links in hover, strafe and a full dash; 7 afterimages on one dash frame; 0 balls or links after switching
pilot. `probe_charge_0912a.py` 21/21 unchanged. Suite §292.

## 0913a - the spaceship is the ship everywhere in space, and the transformation flows

Mike: *"You must wire up the new space ship we have and do the palette swap for each player."* and *"Show the spaceship
transformation scene and make it properly fixed and working in-game."*

⚠ **THE WEAPONS AND THE HULL ASKED TWO DIFFERENT QUESTIONS.** The space weapons ask `run.spaceMode`; the hull asked
`gravityMode`, which only the stage-5 LAUNCH creates - so every route into space that skipped the cinematic (BOSSMODE,
`debugStartFight`, shoot.py's SETUP, the trailer harness) flew the pilot's PLANE firing space weapons: 44 of 91 play frames
drew the plane, the spaceship 1, 0 and 0. `spaceModeStage` now establishes the ship (`gravityModeRetain(num===9)`) and
`_drawPlayerCore` asks `spaceShipActive()` - the weapons' own test. One funnel, not a patch per caller.
⚠ **`run.gravityShipReady` WAS SET AND READ BY NOTHING**, so the stage-9 rift return replayed the whole build (832 plane
frames). `drawLaunch` latches `_build` from it.
⚠ **THE LAUNCH JANK, EACH MEASURED OFF `ctx.drawImage`:** the plane dropped 63 -> 34px on the kit's arrival (`gravityPlaneH`
keeps its height); a one-frame 92px flash at brake -> settle; a 42px jump at 3-2-1 and a 76 -> 48px drop (every space phase
now starts from the pose the last frame DREW, and a carried ship flies settle -> countdown as one 3.45s ease); **the frame
GO handed to PLAY was a cleared canvas** - `_setCinematicViewport` resized the canvas even when its size had not changed,
and resizing clears it; and the fusion's shake 14 and flash 0.72 landed on PLAY (decayed inside the transformation now).
⚠ **THE SWEEP WAS STILL CROSSFADING** the level in over 63 frames - the fade Mike ruled out. The space band draws the level
itself now (`stage5SweepFrac`), starting at the 40px/s scroll and finishing under the fusion white.
Death in space spins the SPACESHIP (`gravityDeathSpinDraw`: its level plate in the plane reel's 45-degree steps - the licensed
derivation), and a somersault walks a derived PITCH reel `ship_so_00..07` appended to the space atlas
(`_BUILD_SOURCE/spaceship_somersault_0913a.py`). ⚠ **Re-running `build_gravity_mode_v2.py` drops those frames - run the
somersault builder after it.**
Palettes are `GRAVITY_PILOT_PAL` plus a `GRAVITY_PILOT_LUM` lift (a multiply can only darken): Cole #7ad63a (was grey
#181b22, chroma 3.1), Maverick #3ad6c8 (wore Cole's green), Decker #ffe030 against Lizzie #b88a1c (4.6 dE apart, now
18.6), Juggernaut #e0662a, Yuri #ff3030, Freezer #a060ff, Falva #ff2a8f, Axel authored and untinted.
`probe_spaceship_0913a.py` 31/0 (the unchanged tree scored 11/17): kit arrival 0.08px, worst plane step 1.17px,
fusion -> play 0.31px, countdown 0px, GO hand-off 0/0/0 on a real picture, 0 crossfaded frames, the spaceship on 91/91 play
frames on all three direct routes, the rift return with 0 plane frames, death 74/74 spaceship frames;
`probe_gravity_stage5_stage9.py` still passes. Suite 3,586 / 63 against the tree's own 3,554 / 64 - the only name
difference is the repaired §256 pin; §293 31/31.
Open for Mike: re-entering stage 5 from the map no longer replays the build once it is earned (one condition to change);
the sweep speeds up to ~2x to finish under the white; the rift return holds the ship at the gate mouth through 3-2-1; the
fusion shake no longer reaches GO; authored pitch frames would beat the derived reel.

## 0913b - the Tempest Leviathan is stage 6's miniboss; ALTBOSS6

Mike: *"this is our new mini-boss and fighting style for level 6's miniboss"* (the 0912u staging on GitHub), then on the
trailer *"Showcase the new level 6 mini boss dual ship fight"* - one black jet dogfighting the player. Labelled 0913b
because 0912y/0912z were taken by the time it landed.

Ported from the approved pack (`_STAGING/tempest_leviathan_0912u/encounter`, `engine.js` + its `game.js` renderer;
`engine-v3.js` is an older snapshot) exactly the way the Razorback (0912r) and the Furnace Tyrant (0912t) were:
`tempestInit/Update/Draw/PartAt/Hit/ProjectileDraw` on `b._tlv`, beside the Razorback's code; `SUBBOSS[6].kind =
'tempestleviathan'`; the **Blacksteel Raptor kept as `ALTBOSS[6]`** (row, rig and art intact, not in `DEAD_SUBBOSS`);
`tlv_*` plates in `assets/game/bosses/tempest/`; `PROJ` rows `tlvBolt`/`tlvNeedle`; `_PACKOF`; `DEBUG_BOSS_NAMES`
('TEMPEST LEVIATHAN', not its kind in capitals); `enemyMachineShotHeavy` registered WITH a TAME row.
⚠ **ONE AXIS PER STEP, FIXED NOSE-UP - that is the fighting style.** `tempestMove()` is the only mover, called at most once
per update, on x OR y. Measured 0 diagonal of 1,720 steps and 0 rotated of 3,523 hull-sized blits.
⚠ **THE PACK MOVED THE PLAYER'S Y for overtake/return** - replaced by the jet crossing the player on its own column behind a
0.45s warning band (the passover's recommendation). **No escape cinematic** - the ordinary sub-boss death branch.
⚠ **GATES ARE SHARES OF THE SETTLED maxhp** (75/50/25%) - the engine raises a miniboss to its stage floor after spawn (the
Razorback's hpSync lesson) - and `tempestHullDamage` clamps a round at the gate.
⚠ **SCREEN SPACE:** x from `camLeftX()` scaled by VW/900; y = 78 + 0.45 x pack y, so nothing targetable parks in the 77px gauge
band (the hull top never above y 121 while targetable); rams park 47px in from the CAMERA edge, never the world edge.
⚠ **THE NEEDLES GO THROUGH THE RETINA LOCK** (0912q header rule): one retina, launches one at a time, steering while it holds.
They are 1-hit, not the pack's 2-hit (the engine's shootable-round contract kills on first contact), and at 7.49 px/frame
they are the fastest enemy round in the game - the first knob if it reads unfair.
⚠ **`subBossSolidAt` has a branch for it**, so a pellet over bare air beside the hull flies on. **The Razorback never got one**
(found in passing, not changed).
Known, not changed: the frenzy's front lasers draw over the MINI BOSS gauge lettering (the gauge draws before any rig); a
right-edge ram park can sit half under the EQUIPPED box when the player flies low; a player hugging the bottom (y > ~478)
cannot be cleared by the pursuer below; since 0912y `markHit` whitens the whole hull on aperture hits too (the quad-laser
precedent lit only the hit turret) - flagged for Mike.
`probe_tempest_0913b.py` 30/0 in real Chromium on the live tree, 0 page/console errors; suite §290.


## 0914 Arcade credit rules and request tally
Mike asked to continue unfinished work and maintain a tally. Read docs/REQUEST_CHECKLIST_0914.md: 135 entries, 44 complete / 11 partial / 80 pending. Its editable source is docs/REQUEST_CHECKLIST_0914.json; regenerate with python _BUILD_SOURCE/update_request_checklist.py. Do not count partial encounter passes as finished designs.
Arcade stocks now match Easy/Normal/Hard/Furious lives 7/5/3/3, continues 7/5/3/1, including a run-wide bank in Stage 9. Campaign/co-op tuning stays separate; campaign loads refresh DIFF. Native difficulty and credit prompts verified with real Enter input; the Stage-9 retreat cannot refund Arcade credits. Proof and limits: docs/ARCADE_RULES_0914.md and docs/qa/arcade_rules_0914.json.
Full suite 3804/60, exit 1, final summary reached, no new failing assertion names; section306 17/0. Native Chromium 22/0 with no page/console/loop errors. Runtime SHA256 41ee9c77220592dc818374cd5a1fba54d870ac22036c113c38284d48c9b15835. Runtime LF and test CRLF preserved. Current patch sources _BUILD_SOURCE/arcade_rules_0914; do not apply older integrators over this build. No commits, pushes or user-data deletion.
Next shared foundations remain universal no-one-shot damage and elemental/shield behavior; encounter variants, production assets and achievements remain on the checklist. The overnight schedule expired; this was Mike's resumed interactive request, not a new background automation.


## 0914 easiest-to-hardest queue — first two entries verified
Mike asked for the full list in chat and work ordered easiest to hardest. Current queue is docs/WORK_ORDER_0914.md, generated from workOrder/difficulty fields in docs/REQUEST_CHECKLIST_0914.json. Tally: 135 entries, 46 complete / 11 partial / 78 pending (89 unfinished). Follow ascending ready work; respect dependencies and skip unavailable external assets. This replaces the earlier foundation-first ordering.
Completed SPACE-15: eight supplied Space Fighter model announcements; Decker currently displays SPACE FIGHTER DECKER pending Mike's requested naming response (SPACE-16). Completed MODE-06: Hard/Furious Life Up chance +25% on both midpoint and ordinary death routes, without stealing ammo/shield outcomes. Midpoint pickups use visible camera bounds. New ship and Life Up replacement art remain pending.
Proof docs/EASY_QUEUE_0914.md and docs/qa/easy_queue_0914.json. Native Chromium25/0, no page/console/loop errors; section30715/0; full suite3818/61 exit1, final summary reached, no new failure names. Historical random sand-tank assertion failed this time. Runtime SHA256 e2e95dfbd9e0d65bfe55ac40d4989f3be1aba6d3ad4f33c9c89efe5f57674533. Sources _BUILD_SOURCE/easy_queue_0914; LF/CRLF preserved. No commits/pushes, new atlas art, data deletion or background automation.
Next ready item: MSL-09 remaining missile-supply frequency audit, then SPACE-11 source-ship inspection, S4-02 screenshot review and S2-05 actual flame shield from the opening frame. Decker naming is independently pending; do not invent a model.


## 0914 Draven and complete missile supply frequency
Mike named Decker's Space Fighter Draven and asked to continue. SPACE-16 and MSL-09 are now complete. Read docs/SUPPLY_AUDIT_0914.md and docs/qa/supply_audit_0914.json. Hard/Furious boss opening/repeat times 5.6/14.4s; fodder loose chance 12.5%; legacy single-ammo chance 7.75%; scheduled/scripted boxes receive one 25% bonus roll with a two-second, existing-box-clear queue. No recursive bonus or double bonus on the boss clock. Forced scripted x10 stays guaranteed.
Native27/0, real crate shooting/collection and real player death, zero page/console/loop errors. Full suite3839/61 exit1, final summary, section30821/0, no new failure names; historical random sand-tank assertion failed. One section307 fixture now allows the extra ammo interval above its life boundary. Current runtime SHA256 41a0790603c5e4d8320839e1083b19a6e123e9075fce334a744825dea888d7d5. Sources _BUILD_SOURCE/supply_audit_0914; LF/CRLF preserved. No commits/pushes/atlas edits/user-data deletion.
Tally 135: 48 complete / 10 partial / 77 pending. Follow docs/WORK_ORDER_0914.md. Next SPACE-11: distinct new SpriteCook ship concept not yet identified; current ledger contains Warden/map assets and the known active ship traces to _ART_SOURCES/gravity_mode_v2. Do not select the already-shipped ship or GPT component master as the new concept without evidence. Then S4-02 screenshot review and S2-05 actual flame shield opening.


## Codex update — September 14: Furyship source selected

Mike approved `assets/game/gravity_mode/furyship_somersault_13.png` as the top-down replacement reference. Actual PNG and the existing sixteen-frame reel were inspected. SPACE-11 is complete; new parts, perspective frames, transformation and speed effects remain pending. See `docs/FURYSHIP_REFERENCE_0914.md`. SpriteCook is unavailable; tool-choice clarification is pending. No runtime or atlas change in this pass.


## Codex update — September 14: Furyship generated candidates

Mike approved built-in image generation for the ship. Eight master sheets and 70 normalized transparent candidate frames are saved with prompts/build metadata. Native Chromium rendered 71 assets including the approved reference with zero browser errors. Interactive preview also checked. See `docs/FURYSHIP_ASSETS_0914.md`. Exact assembly fit, intermediate animation/palettes and gameplay integration remain; SPACE-12/13 are partial. Runtime unchanged, no gameplay-suite rerun.


## Codex update — September 14: somersault and nine palettes

Added 12 generated somersault candidate frames (82 total frames) and 50 blue/cyan masks. Verified all 450 pilot/frame palette combinations and preserved all unmasked pixels. Native render: 83 assets including reference, no browser errors. See `docs/FURYSHIP_SOMERSAULT_0914.md`. Runtime integration/assembly fit and some frame-width drift remain. SPACE-14 is now partial; runtime unchanged, no gameplay-suite rerun.


## Codex update — September 14: Furyship installed in the game

Read docs/FURYSHIP_LIVE_0914.md and docs/qa/furyship_live_0914.json. The approved frame-13 hull, six-part assembly, 12 somersault poses, both eight-frame rolls, transition/speed effects and all nine palettes now run in the game. SPCBOY selects the preserved original fighter; campaign snapshots save/restore the selection. New cannon anchors and space death/Stage 9 rendering verified. Sources _BUILD_SOURCE/furyship_live_0914; no atlas repack or shipping-manifest changes in this batch.

Native Chromium 26/0, no page/console/loop errors. Full suite 3,849 passed / 61 failed, exit 1, final summary reached; failure names exactly match docs/qa/supply_audit_0914.json. Section309 10/0; two older replacement-sensitive assertions updated with separate legacy checks. Runtime SHA256 3fc67f9238c635ee3367f574a2a57bd2a1094ffadcf52aae1b7e76de59a02e45. LF/CRLF preserved.

Video: _shots/furyship_live_0914/video/BulletsOfFury_Furyship_0914.mp4 (26 seconds, actual game sound events, export gain prevents clipping, full decode passed). Capture skips completed HQ dialogue/entrance and uses fixture-only invincibility; this is not a full balance run. SPACE-13/14 complete; SPACE-12 partial for wingspan/silhouette drift and smoother component turns/fit. Tally 135: 51 complete / 11 partial / 73 pending, 84 unfinished. Preserve docs/WORK_ORDER_0914.md; the larger encounter requests are still open. No commits/pushes/deletion/background automation.


## Codex update — September 14: cloud-flight intro revision

Mike rejected the small six-piece assembly and slow sweep. Read docs/FURYSHIP_CLOUD_INTRO_0914.md and docs/qa/furyship_cloud_intro_0914.json. The new Stage-5 intro now stays at 420px/s through sky, clouds, clearing, assembly, white fade and countdown. Twelve independent pieces use the existing authored kit; full-size loose cells draw at 194.7px around a 118px cinematic hull. The local energy ring is smaller. Space replaces sky only under opaque white, which also covers HQ and scanlines. Latest request explicitly supersedes the old no-fade rule for this intro. Retained new fighters skip rebuilding and stay 48px; other stages/legacy route unchanged.

Native full launch from t=0 including all HQ dialogue: 11/0; separate retained/animated-exhaust probe passed; zero page/console/loop errors. Full suite 3,850/60 exit1, final summary, no new failure names. Historical random sand-tank assertion passed; no fix claimed. Test file unchanged. Runtime SHA256 3d55604968cc2af62926ed8ef7ed296a03cf051c57d87686ad6434d9405e2978. LF/CRLF preserved. Video _shots/furyship_cloud_0914/BulletsOfFury_Cloud_Transformation_0914.mp4 (26 seconds, game sound effects, fully decoded). Sources _BUILD_SOURCE/furyship_cloud_0914; do not reapply prior integrators over this build.

Tally still 135: 51 complete / 11 partial / 73 pending. SPACE-12 retains art consistency/fit/perspective refinement; SPACE-13 evidence updated for the revised staging. No commit/push/atlas edits/user-data deletion/background automation.


## Codex update — September 14: solid parts, individual arrivals and faster sky

Mike rejected part fades, perspective flips and travelling top/bottom clouds. Read docs/FURYSHIP_SOLID_ASSEMBLY_0914.md and docs/qa/furyship_solid_assembly_0914.json. Parts now use opaque top plates only, rotated in evenly spaced orbits. Twelve individual bottom entrances begin in the cloud section, 0.54s apart, each with the new game-engine furyPartArrival sound. Incoming kit draws above clouds, plane beneath the holes. Entire kit stays opaque until the full white transition hides the completed-hull substitution. No per-part fade or mirrored transform. Side banks hold fixed positions; the central cloud deck passes once and does not wrap. Intro speed 1,000px/s, no braking. Flight roll/somersault frames unchanged.

Native full-launch checks 17/0, actual draw opacity/key/transform and twelve sound-cue timing audit passed; zero page/console/loop errors. Video _shots/furyship_solid_0914/BulletsOfFury_Solid_Assembly_0914.mp4 (26 seconds, game sound, full decode passed). Full suite 3,849/61 exit1, final summary, exact failure names from furyship_live_0914 baseline. Historical random sand-tank assertion failed. Test file unchanged; LF/CRLF preserved. Runtime SHA256 5150c9c4134da494bec2d2789b9e7fecfd4c022f8647302a470945f4072109b5. Sources _BUILD_SOURCE/furyship_solid_0914. Do not reapply old integrators over this build.

Checklist remains 51 complete / 11 partial / 73 pending. SPACE-12's assembly perspective blending is superseded by the opaque top-view rotation requirement; flight silhouette consistency and exact fit remain. No new bitmap/atlas/manifest changes, commit, push, user-data deletion or automation.


## 0914 - Solid space hazards and shared dialogue frame

See docs/DIALOGUE_HAZARDS_0914.md and docs/qa/dialogue_hazards_0914.json. Generated pilot-tinted rectangular dialogue plate, centered stable typewriter text, no decorative asteroid/comet ghosts, physical shootable hazards and real contact checks. Native 12/12, no browser errors. Full suite 3852 pass / 58 inherited failures, exit 1, no new failing assertion names. Preserve all working changes; no commit or push. Checklist updated.


## 0914 - Static projectile cells and pixel glow

Read docs/PROJECTILE_PIXEL_GLOW_0914.md and docs/qa/projectile_glow_0914.json. Stage-5 CFX rows now hold column 1; Stage-2 saws already held that column. Shared fixed-frame shots get stepped pixel lighting without blur or growing sprites. Spin/trajectory/collision unchanged. Native 19/19, zero browser errors. Full suite 3853/57, exit1, no new failure names. No atlas/test changes or commit/push.


## 0914 - New Yuri and readable typography

Read docs/READABLE_TYPE_YURI_0914.md and docs/qa/readable_type_yuri_0914.json. Legacy Yuri portrait routes now use the approved seven new expressions; talking holds the approved idle pose. All nine pilots have compact dialogue portraits. Added uppercase Command Signal dialogue/TrueType, Command Alloy game labels and nine biome stage font variants. In-play panels clear the bottom HUD. Native 9/9, zero browser errors. Full suite 3852 pass / 58 inherited failures, exit 1; no new failure names against recorded baselines. Font/portrait source assets retained, no existing atlases changed. Harness loads current font registrations and updated obsolete font/portrait expectations. Checklist: 57 complete, 11 partial, 70 pending (81 unfinished). No commit or push.


## 0914 - Pilot name flair

See docs/PILOT_NAME_FLAIR_0914.md and docs/qa/pilot_name_flair_0914.json. Shared bitmap nameplates now have pilot-colored edges, white highlights, dark keylines and a slow three-second halo in dialogue, cinematic dialogue, comms and pilot selection. Authored portraits/body lettering preserved. Native 11/11, no browser errors. Full suite 3853 pass / 57 inherited failures, exit 1; no new failing names. One obsolete source-call assertion now checks pilotNameDraw. No atlas changes, commit or push. Tally remains 57 complete / 11 partial / 70 pending.


## 0914 - Stage-4 visual audit and Furnace flame shield

Read docs/ENCOUNTER_VISUAL_0914.md and docs/qa/encounter_visual_0914.json. S4-02 closed by native visual review: the apparent orange beams are road markings; Warden emits short machine rounds at its mapped mounts and upper racks are part of the whole authored plate. S2-05 fixed: actual Magma Ward flame shield now draws throughout Furnace assembly; the intro-only overload-wave substitute is removed. Lazy cells hold a decoded flame frame; break, core rearm and vulnerable head lifecycle verified. Native 16/16, no browser errors; two silent gameplay clips under _shots/encounter_visual_0914. Syntax passed; full suite 3853 pass / 57 inherited failures, exit 1, no new names. No atlas/test edits or commit/push. Tally 59 complete / 10 partial / 69 pending (79 unfinished). Next ready item is S1-04 Razorback baseline speeds, then S3-07 Hard/Furious size/palette.


## 0914 - Razorback baseline speed

See docs/RAZORBACK_SPEED_0914.md and docs/qa/razorback_speed_0914.json. S1-04 done: travel +30%, turn +20%, shots and rocket acceleration/cap +20%, Sonic Hammer/Nova expansion +25%. Warning/attack timing, HP and authored art unchanged. Native 12/12, zero browser errors; standing-hit versus post-release keyboard escape verified. Syntax passed; suite 3852/58, exit 1, no new failure names against recorded baselines. No test/atlas edits or commit/push. Tally 60 complete / 10 partial / 68 pending (78 unfinished). Next S3-07: Hard/Furious miniboss royal-dark-blue/black palette and +35% size.


## 0914 - Frost Cruiser Hard/Furious hull variant

Read docs/FROST_CRUISER_VARIANT_0914.md and docs/qa/frost_cruiser_variant_0914.json. S3-07 complete: the actual stage-3 miniboss is Frost Cruiser, not alternate Cryo Spear. Hard/Furious hull dimensions increase 168 to 226.8 (+35%) and use cached black/royal-dark-blue armor, preserving alpha, linework and protected emitters. Actual mounts, ordnance origins, collision bounds and damage/enrage rendering verified; Easy/Normal and other encounters excluded. Native 12/12, zero browser errors. Syntax passed; full suite 3851/59, exit 1: 58 recorded failures plus one intermittent road-tank heading failure reproduced identically against the pre-change backup (nine controlled cases). No newly introduced failure found. Silent seven-second native preview under _shots/cryo_variant_0914. No source-art, atlas or test-harness edits; no commit/push. Tally 61 complete / 10 partial / 67 pending (77 unfinished). Next UI-09: pilot-select letter reveal and stat-bar fill, followed by UI-08 fullscreen presentation.


## 0914 - Three new boss music tracks stored

Mike supplied minderaser (Boss 1), Hazardous-Death (Boss 2), and Lie Down or Stay Down (Boss 3). Original WAV copies are in assets/game/music/newboss/; see docs/NEW_BOSS_MUSIC_0914.md and the folder inventory.json. SHA-256 verified against Desktop originals. Stored only: no existing music replaced, no runtime registration or encounter music assignments changed. Boss numbers are inventory labels pending future direction.


## 0914 - Frost Cruiser nose laser correction

Mike clarified the wing pods are missile turrets and the nose must shoot Falva-style black/blue lasers. Read docs/FROST_NOSE_LASER_0914.md and docs/qa/frost_nose_laser_0914.json. Nose now launches fixed-frame fllaser_0 bolts at 24x112 and 0.34s cadence, with cached black/blue palette, four-step pixel lighting, laser muzzle/audio, nose-tail launch anchoring, committed aim and oriented shaft collision. Wing missiles and shared Jungle Cruiser nose remain unchanged. Full-tail culling and lazy-ready release guard verified. Native15/15, zero browser errors; nine-second silent native preview under _shots/frost_nose_laser_0914. Syntax passed; full suite 3852/58, exit1, no new names. No source-art/atlas/test-harness/music changes or commit/push. Checklist S3-14 added complete: 139 entries, 62 complete / 10 partial / 67 pending (77 unfinished). The charged sweeping beam and new difficulty attacks remain pending; next queue item UI-09.


## 0914 - GitHub integration and publication

Mike authorized committing and pushing the complete current build. Local build commit 45174735 collects game changes, art, new boss music storage and verification notes. Integrated origin/main through f936f106, preserving the Stage-6 duo and both stored ALTBOSS6/ALTBOSS8 encounters; Stage 8 now has no miniboss as requested in the incoming commit. Both sets of development notes are retained. Post-merge syntax passed, native15/15 with no browser errors; suite 3850/58, exit1, no new names. Read docs/GITHUB_BUILD_0914.md and docs/qa/github_build_0914.json. Unrelated nested projects and ignored scratch remain local.


## 0914 - Pilot text and stat reveal (UI-09)

Read docs/PILOT_REVEAL_0914.md and docs/qa/pilot_reveal_0914.json. The composed drawPilot screen now consumes the existing pcard reveal state for names, subtitle, biography, special and stat labels, then fills each bar from its left edge. Layout uses full strings; styled names keep one cached plate. Screen re-entry resets the reveal; Enter skips without same-press confirmation. Nine-pilot VM checks pass. Native controlled-time screenshots cover partial text, intermediate bars, skip and roster layouts; ordinary intro path not completed, and a review tab crashed during a large synchronous render batch before recovery with bounded steps. Full suite 3850/58, exit 1, no new failure names. UI-09 complete; tally 63 complete / 10 partial / 66 pending (76 unfinished). Next UI-08 fullscreen pilot screen, then ACH-09 boss fight timer. No commit/push.

## 2026-09-14 — generated input prompts / B is Back

Implemented Mike's consistent generated D-pad/action/Start prompts and logical B navigation; Backspace is deletion only. See docs/CONTROL_HINTS_0914.md and docs/qa/control_hints_0914.json. Final focused checks 25/0; full suite 3851/57, exit 1, no new failure names. Campaign-hub native proof is limited by the pre-existing missing CAMPHUB_ITEMS definition. AGENTS.md preserves the convention. Existing UI-08 and later work remain queued; nothing committed or pushed.

## 0914 — Pilot fullscreen desktop pass (UI-08 partial)

Read docs/PILOT_FULLSCREEN_0914.md and docs/qa/pilot_fullscreen_0914.json. Pilot now owns a proportional browser-sized buffer; card/roster expand and pointer mapping follows. Desktop Axel/Lizzie five-stat layouts and B return verified. Portrait bounds and backing pixels are valid, but resize screenshots remain black; fresh default tabs recover. Keep UI-08 partial and first in queue until this is resolved. Viewport override reset. Syntax passes, reveal9/0, controls25/0, full suite3851/57 exit1 with no new names. No commit/push.

## 0914 — UI-08 complete and ACH-09 boss timer

Pilot resize verified in a real game iframe at 390x844 and 1100x620, both directions; earlier native viewport capture gap closed. Read docs/PILOT_FULLSCREEN_0914.md follow-up. Added upper-right unit-owned boss/miniboss timer: excludes initial entry/pause, includes respawns/later transforms, freezes on defeat. Read docs/BOSS_TIMER_0914.md and QA. Focused12/0, full3851/57 exit1 with no new names; native timer review no errors. 66 complete / 10 partial / 64 pending; 74 unfinished. Next ENG-03 shared gliding/follow integration, then S3-05 miniboss movement and S1-07 chopper movement. No commit/push.

## 0914 — Shared glide and two encounter movement fixes

ENG-03, S3-05 and S1-07 complete. Read docs/MOVEMENT_BATCH_0914.md and docs/qa/movement_batch_0914.json. Frost tracks sampled player X, returns vertically on a committed lane and follows 1.15s before beam charge. Chopper orbit phase latches once; pursuit and orbit-entry speeds are bounded. Weapon patterns retained. Focused23/0, suite3850/58 exit1, no new names; native both encounters no errors. 69 complete / 9 partial / 62 pending, 71 unfinished. Next S1-08 rotor audio, UI-10 ship frame alignment, UI-07 title silhouettes. No commit/push.


## 2026-09-14 Overlord rotor audio
Dedicated original helicopter rotor WAV replaces the servo placeholder. Native loop/release verified; syntax passes; full suite 3850 passed / 58 known failures, exit 1, no new names. See docs/ROTOR_AUDIO_0914.md. Checklist: 70 complete, 8 partial, 62 pending; UI-10 ship-frame alignment next. No commit or push.


## 2026-09-14 Pilot ship alignment
UI-10 complete: menu-only alpha-bound centers and shared reel scale. Native 72 stock frames, nine onion pairs, Axel/Decker menu verified. See docs/SHIP_ALIGNMENT_0914.md. Syntax passed; suite 3850/58 known failures, exit 1, no new names. 71 complete / 8 partial / 61 pending, 69 unfinished. UI-07 next. No commit or push.


## 2026-09-15 Opener pilot pairs
UI-07 complete: nine frontal bodies beside ships, Cole-first 12s sweep. Corrected Lizzie to current ship. Native nine pairs and Enter-to-title verified; full suite 3850/58 known failures, exit 1, no new names. See docs/OPENER_LINEUP_0915.md. 72 complete / 8 partial / 60 pending; 68 unfinished. No commit/push.


## 2026-09-15 Generated pause-button art
UI-06 complete, six rows share generated plate with preserved endcaps and bitmap labels. Native selection/resume verified; suite 3851/57 known failures, exit 1, no new names. See docs/PAUSE_ART_0915.md. SpriteCook spent 16, balance 118. 73 complete / 8 partial / 59 pending, 67 unfinished. MODE-08 Life/Continue Up art next. No commit/push.


## 2026-09-15 Stage 4 death / Stage 5 transformer
Read docs/BOSS_BATCH_0915.md and docs/BOSS_DESIGNS_0915.md. New Easy/Normal Stage 5 chrome hammer transformer, authored SpriteCook reels, distinct manual missile knockback, 15-second ball and warned hammer leaps. Stage 4 cinematic cookoff and regenerated reflected-edge highway loop. Stage 2 identity question unanswered; do not replace its boss or generate the wrong head. Full natural-play balance remains SPACE-06. QA in docs/qa/boss_designs_0915.json. Preserve all dirty work; no commit/push.
Final 0915 boss QA: syntax pass; focused 20/0; full suite 3850 pass / 58 recorded failures, exit 1, no new names. Checklist 148 total: 79 complete / 8 partial / 61 pending (69 unfinished). SpriteCook balance 22.


## 2026-09-15 Arcade route and campaign-isolation continuation

Main 7635330b installed. Read docs/ARCADE_ROUTES_0915.md and docs/ARCADE_ISOLATION_0915.md. Arcade skips map/outbound/pilot-ending routes, resumes earned Stage 5 bonus detours, and now receives Stage 7 solo/co-op results bonuses. Its Warden death keeps authored effects without story portal flight; Campaign retains its escape. Bonus/debug entry preserves campaign unlocks and pending arrival. Native24/24 plus earlier route20/20, no browser errors; nine main boss identities/HP match across four difficulties. Syntax passes; full suite 3851/57, exit1, no new names. Runtime LF and suite CRLF preserved. MODE-01 stays partial: pilot-specific dialogue (Stage 5 intro/Freezer), natural-play comparison, remaining co-op routes. Tally79 complete/8 partial/61 pending. No commit/push.

## 2026-09-15 Retina encounter-router audit
Read docs/RETINA_AUDIT_0915.md. The shared Retina list now follows and damages every authored live component family: Furnace phase plates, Genesis mechs, sectional rigs, Razorback phases, solo/dual Tempest apertures and hulls, quad-laser turrets, Blacksteel wings, Warden toxic canisters, Stage 4 nodes/helpers, Stage 6 nodes/bays, Xeno helpers and Stage 9 cores. Protected or transitional hulls never appear. Native Chromium 13/13 with actual Retina/missile keys and inspected pixels; suite section 304b 12/12. Complete suite 3862/58, exit 1, exact recorded 58-name baseline. ENG-06 complete. Checklist 148: 80 complete / 7 partial / 61 pending. No commit/push.

## 2026-09-15 shared same-element absorption
Read docs/ELEMENTAL_ABSORPTION_0915.md. Fire enemies retain 50% damage from fire attacks and ice enemies retain 50% from ice, across enemy/miniboss/boss damage boundaries. Popup text is throttled per target. Fire-Ice keeps its authored opposing-element response, and Stage 8's final boss remains exempt. Native Chromium combined pass 16/16 using actual held fire and inspected `FIRE DMG ABSORBED!` pixels. This pass also fixes the live `flameDraw` declaration-order crash exposed by the visual probe. Suite section 304c 10/10; full suite 3873/57, exit 1, no new baseline names. ENG-12 complete. Checklist 148: 81 complete / 7 partial / 60 pending. No commit/push.

Read docs/ELEMENTAL_WEAKNESS_0915.md. The shared damage boundary now applies exact 2x fire-on-ice and ice-on-fire damage through enemies, minibosses, bosses, authored part/helper routes and shield pools. Freezer's existing Stage-2 Ice Breath and Stage-3 Fire-Ice bonuses remain 2x rather than stacking to 4x. Opposing hits keep the authored red/light-blue silhouette and Stage 8's final boss exemption. Native Chromium combined pass 19/19 with actual held primary fire on an authored Stage-3 ice tank and inspected red-hit pixels. Suite section 304c 13/13; exact-runtime full suite 3875/58, exit 1, exact recorded failure-name baseline. ENG-13 complete. Checklist 148: 82 complete / 7 partial / 59 pending. No commit/push.

Read docs/ENEMY_SHIELD_STUN_0915.md. An ordinary enemy shield break now starts a shared 1.15-second movement/fire stun with a 14px lift, smooth rotation and exact anchor restoration. Four outward and three orbiting authored shield-impact plates show the dizzy state. Splash is clamped to 78-124px, 16 damage and six nearest ordinary enemies; tagged secondary breaks can stun but cannot chain splash. One-way shields enter existing frenzy only after the stun and do not repeat the break sound. Native Chromium 9/9 using actual held Freezer Ice Breath and inspected pixels. Suite section 304d 8/8; full suite 3884/57, exit 1, no new baseline names. ENG-11 complete. Checklist 148: 83 complete / 7 partial / 58 pending. No commit/push.

## 2026-09-15 Chrome Hammer one-hand boomerang

Read docs/CHROME_HAMMER_BOOMERANG_0915.md and docs/qa/hammer_boomerang_0915.json. The Stage-5 Chrome Hammer now alternates its warned leap with a committed vertical boomerang: a 1.55-second accelerating one-hand spin, 0.70-second outbound throw and visible magnetic return capped at 315 px/s. The weapon is dangerous on both legs and has distinct spin, release, magnet and catch sounds. Independent generated body/hammer layers avoid a duplicate attached weapon. Native Chromium captured 50 frames at 12 fps with both PNGs HTTP 200 and zero page/console errors; reviewed release, bottom turn and catch pixels. Focused section 304e 12/12; full suite 3897/57, exit 1, exact recorded failure-name baseline. SPACE-23 complete; checklist 149: 84 complete / 7 partial / 58 pending. SPACE-06 remains partial for full natural-play Stage-5 balance. No commit/push.

## 2026-09-15 Hard ordinary-enemy hull and shield health

Read docs/HARD_ENEMY_HP_0915.md and docs/qa/hard_enemy_hp_0915.json. MODE-04 complete: Hard ordinary-enemy hull scaling is exactly +15% over Normal at the shared shots-to-kill boundary in both Campaign and Arcade, replacing an older +35% value. Automatic shield energy derives from the scaled hull, so it receives the same increase. Bosses, minibosses and sectional encounters retain their explicit encounter scaling. Native Chromium shows the same Stage-5 frigate at Normal 12 hull / 4 shield and Hard 14 hull / 5 shield with zero page/console errors. Focused section 304f 6/6; full suite 3904/56, exit 1, no new failure name against the 57-name baseline. Checklist 149: 85 complete / 7 partial / 57 pending. No commit/push.

## 2026-09-15 Stage-2 thermal fodder durability and shields

Read docs/STAGE2_THERMAL_FODDER_0915.md and docs/qa/stage2_thermal_fodder_0915.json. S2-02 complete: all twelve volcanic combat hulls receive a 25% post-EHP durability lift plus weak one-way fire, hex or volt shields at 18-22% of the hull with a four-point minimum. Shield breaks preserve the hull hit and enter the shared splash, 1.15-second lift/rotation stun and frenzy handoff. Stage-2 props, bosses and minibosses are excluded. Native Chromium reviewed three representative authored hulls/families with zero bullets or browser errors. Focused section 304g 6/6; full suite 3909/57, exit 1, exact recorded failure-name baseline. Checklist 149: 86 complete / 7 partial / 56 pending. No commit/push.

## 2026-09-15 Stage-2 Hard encounter HP and fire absorption

Read docs/STAGE2_HARD_ENCOUNTERS_0915.md and docs/qa/stage2_hard_encounters_0915.json. S2-07 complete: the Stage-2 Hard encounter floor is exactly 1.25x Normal for the live Furnace Tyrant and Magma Ward. This corrects the floor clamp that turned the apparent table ratio into only about 10% in play. Both roles retain 50% same-element fire damage through the shared elemental gate and still take 2x opposing ice damage; Furious remains 1.30. Native Chromium shows Furnace Tyrant at Hard 3236 versus Normal 2589 with the actual FIRE DMG ABSORBED popup and zero browser errors. Focused section 304h 6/6; full suite 3916/56, exit 1, no new failure name against the 57-name baseline. Checklist 149: 87 complete / 7 partial / 55 pending. No commit/push.

## 2026-09-15 Shared no-one-shot enemy pools

Read docs/NO_ONE_SHOT_RULE_0915.md and docs/qa/no_one_shot_rule_0915.json. ENG-05 complete: fresh ordinary hulls, authored shields and destructible encounter components survive one lethal event at 1 HP/energy; later impacts or beam ticks can finish them. One-HP fodder becomes a real two-hit pool, and damage stats credit actual pool loss. Stage 4 wide piercing laser retains its approved dual-generator exception. Native Chromium 16 frames with inspected pixels and zero browser errors. Focused section 304i 14/14; confirmation suite 3931/56, exit 1, no new failure names against the 57-name baseline. Checklist 149: 88 complete / 7 partial / 54 pending. No commit/push.

## 2026-09-15 Manual missile tiers and caps

Read docs/MANUAL_MISSILE_TIERS_0915.md and docs/qa/manual_missile_tiers_0915.json. MSL-04 and MSL-05 complete: Standard/Super/Ultra/Uber manual missiles use exact 1/1.25/1.5625/1.953125 damage and visible size multipliers. Super/Ultra/Uber caps are 50/35/20 across pickups, firing, save/load, missile-rush restore and independent co-op state. Passive homing missiles remain unchanged. Native Chromium shows all four authored missiles, exact damage and caps with zero browser errors. Focused section 304j 18/18; suite 3949/56, exit 1, no new failure names against the 57-name baseline. Checklist 149: 90 complete / 7 partial / 52 pending. MSL-06 next. No commit/push.

## 2026-09-15 Manual missile upgrade lifecycle

Read docs/MISSILE_UPGRADE_LIFECYCLE_0915.md and docs/qa/missile_upgrade_lifecycle_0915.json. MSL-06/07 are partial: Standard upgrades immediately to Super; surviving the next authored wave makes Ultra eligible, and surviving the following wave makes Uber eligible. Death resets the equipped tier to Standard. Eligibility, wave serials and tier state persist in Campaign and remain independent per co-op seat. Ordinary-play upgrade boxes and their SpriteCook art remain MSL-08 work, so the lifecycle is not marked complete. Focused section 304j 30/30; suite 3960/57, exit 1; native 23 frames with zero browser errors. Checklist at that point: 90 complete / 9 partial / 50 pending. No commit/push.

## 2026-09-15 Persistent achievement registry

Read docs/ACHIEVEMENT_REGISTRY_0915.md and docs/qa/achievement_registry_0915.json. ACH-01/03/04/05/07/08/10/11 complete: one account/profile store owns 66 stable definitions, and the shared stage, encounter, weapon and run boundaries now award them. Stage clean rules cover co-op; Stage-1 speed tiers are exclusive; duplicate unlocks never score twice. ACH-06 is partial because its 1,000-point no-continue trigger works but the SpriteCook trophy avatar remains. Chromium trigger proof shows seven awards and exactly 1,630 points across 20 frames with zero browser errors. Focused 37/37; full suite 3998/56, exit 1, with no new failure names and the intermittent two-lance assertion absent. Checklist 149: 98 complete / 10 partial / 41 pending, 51 unfinished. No commit/push.
## 2026-09-15 Arcade natural-play parity

Read docs/ARCADE_NATURAL_PARITY_0915.md and docs/qa/arcade_natural_parity_0915.json. MODE-01 complete: real updatePlay/drawWorld Chromium runs consume every authored wave across Campaign and Arcade Stages 1-9, reach identical miniboss/boss identities, and co-op only repeats pressure from existing enemy families. Combined route evidence is 20/20 Arcade routes, 24/24 campaign isolation/Warden payouts, 14/14 Stage-5 dialogue and co-op results, and 64/64 natural encounters, all with zero browser errors. Syntax passes. Unchanged runtime full suite 3997/57, exit 1; 56 baseline names plus the headless Stage-1 sand-tank timing assertion, while the same runtime previously passed it and native Campaign/Arcade/co-op each consumed all 19 Stage-1 waves. Checklist 149: 99 complete / 9 partial / 41 pending, 50 unfinished. No commit/push.

## 2026-09-15 Shared non-laser warning repair

Read docs/SHARED_NONLASER_WARNING_0915.md and docs/qa/shared_nonlaser_warning_0915.json. ENG-02 remains partial. Jungle Overlord-X now uses the shared authored green/yellow/red FOV and overhead alert for its charge, locks during yellow and releases down the committed lane. Removed an unreachable generic ring whose `bossTelegraph` declaration was shadowed by the mech renderer; the mech function now has a distinct name and warnings use attack-owned simulation clocks. Native Chromium 12/12 with visually inspected phase/release frames and zero errors. Syntax passes; full suite 3999/56, exit 1, no new failure names. Checklist remains 149: 99 complete / 9 partial / 41 pending, 50 unfinished. No commit/push.

## 2026-09-15 locked Boss Rush and Time Attack cards

Read docs/LOCKED_MODES_0915.md and docs/qa/locked_modes_0915.json. ACH-12/13 complete: New Game now lists Campaign, Arcade, Co-op, Boss Rush and Time Attack. The two generated 16-bit mode plates render grayscale beneath the byte-identical Nexus II crossed-chain lock until a real final Campaign victory stores `bof_bonus_modes_v1`; Arcade and early-stage clears cannot unlock them. Confirmation while locked plays the blocked alert. Their playable routes remain ACH-14, so revealed cards state that development is in progress instead of entering unfinished content. ImageGen's baked checkerboard is excluded by a measured source crop and beveled runtime clip. Native Chromium 13/13 with inspected locked/revealed screens and zero page/console errors. Focused suite section 310 passes 15/15; full suite 4013/57, exit 1, exact recorded failure-name baseline. Checklist 149: 101 complete / 9 partial / 39 pending, 48 unfinished. No commit/push.

## 2026-09-15 Jungle Overlord-X gauge entrance

Read docs/OVERLORD_GAUGE_INTRO_0915.md and docs/qa/overlord_gauge_intro_0915.json. S1-10 complete: the Stage-1 helicopter approaches with its gauge hidden, fades the authored BOSS gauge in empty, fills it left-to-right across eight existing menu blips, holds the completed bar briefly, and only then enables damage, initializes combat AI and starts `boss1` music. The warning handoff stops stage music instead of starting boss music early; all other boss music routes remain unchanged. Native Chromium 15/15 with six inspected presentation frames and zero page/console errors. Focused suite section 311 passes 9/9; full suite 4023/56, exit 1, no new failure name. Checklist 149: 102 complete / 9 partial / 38 pending, 47 unfinished. No commit/push.

## 2026-09-15 Jungle Overlord-X dam flyover

Read docs/OVERLORD_FLYOVER_INTRO_0915.md and docs/qa/overlord_flyover_intro_0915.json. S1-09 complete: Overlord-X now starts below the dam, climbs through the player lane in 1.18 seconds with its full authored hull and rotor shadow layered over the player, then settles and executes a 0.48-second full whip spin before the empty boss gauge appears. Gauge, vulnerability, AI and boss music remain closed until the dependent S1-10 sequence completes. Native Chromium flyover 13/13 and gauge 15/15 with inspected frames and zero page/console errors. Focused sections 311 and 312 each pass 9/9. Full suite 4032/57, exit 1; all names match the established baseline and the intermittent Stage-1 sand-tank timing assertion failed this run. Checklist 149: 103 complete / 9 partial / 37 pending, 46 unfinished. No commit/push.

## 2026-09-15 Jungle Overlord-X eight-beat pass warning

Read docs/OVERLORD_EIGHT_BEAT_WARNING_0915.md and docs/qa/overlord_eight_beat_warning_0915.json. S1-12 complete: every Overlord-X charge now owns a 1.60-second, eight-beat Retina cadence. Each 0.20-second beat forces the authored lane and overhead alert red; the shared green/yellow progression remains between beats. The lane locks halfway through, the boss remains vulnerable throughout the shooting window, and the eighth beat releases a nontracking vertical charge. The shared one-shot alert is suppressed only for this cadence, preventing a ninth alarm. Native Chromium 14/14 plus shared-warning regression 12/12, with inspected frames and zero browser errors. Focused section 313 passes 10/10. Full suite 4042/57, exit 1; no new failure names and the intermittent Stage-1 sand-tank assertion failed this run. Checklist 149: 104 complete / 9 partial / 36 pending, 45 unfinished. No commit/push.

## 2026-09-15 Jungle Overlord-X four-pass frenzy

Read docs/OVERLORD_FOUR_PASS_FRENZY_0915.md and docs/qa/overlord_four_pass_frenzy_0915.json. S1-11 complete: the first below-half-health charge becomes four warned crossings over four distinct player-sampled lane bands, alternating south/north/south/north. Passes two and four alone rain authored orange machine rounds downward. Each leg turns the complete helicopter into its travel direction, goes fully off screen, receives the S1-12 eight-beat warning, and the fourth exits into the existing curved return. Native Chromium 16/16 with inspected frames, 32 counted beeps and zero browser errors. Focused section 314 passes 8/8. Full suite 4050/57, exit 1; no new failure names and the intermittent Stage-1 sand-tank assertion failed this run. Checklist 149: 105 complete / 9 partial / 35 pending, 44 unfinished. No commit/push.

## 2026-09-15 Furnace Tyrant accelerating rollerball

Read docs/FURNACE_ROLLERBALL_0915.md and docs/qa/furnace_rollerball_0915.json. S2-06 complete: the live Furnace core controller now warns and commits to one horizontal player lane, then accelerates through six whole-playfield crossings from slow to super-fast while its complete authored body/head plate spins progressively faster inside the real flame shield. The lane remains escapable by ordinary vertical movement and contact respects the existing roll/somersault invulnerability. It returns cleanly to the rotor attack. Native Chromium 14/14 with four inspected frames and zero errors. Focused section 315 passes 10/10. Full suite 4060/57, exit 1; every failure name matches the established baseline and the intermittent Stage-1 sand-tank assertion failed this run. Checklist 149: 106 complete / 9 partial / 34 pending, 43 unfinished. No commit/push.

## 2026-09-15 Frost Cruiser charged viewport sweep

Read docs/FROST_CRUISER_SWEEP_0915.md and docs/qa/frost_cruiser_sweep_0915.json. S3-06 complete: the Stage-3 Frost Cruiser now commits from the player's sampled side, charges for three seconds through the shared green/yellow/red FOV, darkens the arena under eleven authored lightning/crackle beats, then sweeps one dark-edged white-core beam monotonically across the complete viewport. Visual and collision width are both 52.5px, exactly 25% wider, and the attack disables before bounded recovery. Jungle Cruiser behavior remains unchanged. Native Chromium 16/16 with six inspected frames and zero browser errors. Focused section 316 passes 11/11. Full suite 4071/57, exit 1; every failure name matches the established baseline and the intermittent Stage-1 sand-tank assertion failed this run. Checklist 149: 107 complete / 9 partial / 33 pending, 42 unfinished. No commit/push.

## 2026-09-15 Frost Cruiser Retina spiral volley

Read docs/FROST_CRUISER_SPIRAL_VOLLEY_0915.md and docs/qa/frost_cruiser_spiral_0915.json. S3-08 complete: Hard and Furious replace the Frost Cruiser's opening missile burst with one 1.35-second player Retina charge and six independent rockets at 0.18-second intervals from alternating physical left/right pods. Each round has a distinct frame-time-independent spiral phase, remains shootable and belongs to the shared lock; a real player machine round destroys it. The authored pod lightning remains bright while the black/royal-blue hull stays readable. Normal retains its prior missile phase. Native Chromium 14/14 with four inspected frames and zero browser errors. Focused section 317 passes 15/15. Full suite 4086/57, exit 1; every failure name matches the established baseline and the intermittent Stage-1 sand-tank assertion failed this run. Checklist 149: 108 complete / 9 partial / 32 pending, 41 unfinished. No commit/push.

## 2026-09-15 Frost Cruiser Furious volley-charge combo

Read docs/FROST_CRUISER_FURIOUS_CHARGE_0915.md and docs/qa/frost_cruiser_furious_charge_0915.json. S3-09 complete: the first Furious below-25-percent enrage now follows its one-Retina six-rocket spiral volley with a 1.20-second shared green/yellow/red body-charge warning. It tracks the player until 0.86 seconds, commits for a final 0.34-second dodge window, rotates and dashes down that lane at 760 px/s, remains physically dangerous, exits fully and returns collision-safe from above at 260 px/s. Hard and later rage cycling remain unchanged. Native Chromium 16/16 with five inspected frames, a real dodge and a real hull hit; zero browser errors. Focused section 318 passes 10/10. Full suite 4096/57, exit 1; every failure name matches the established baseline and the intermittent Stage-1 sand-tank assertion failed this run. Checklist 149: 109 complete / 9 partial / 31 pending, 40 unfinished. No commit/push.

## 2026-09-15 Rime Wall Hard Retina laser balls

Read docs/RIME_WALL_HARD_LASER_BALLS_0915.md and docs/qa/stage3_hard_laser_balls_0915.json. S3-11 complete: below half health on Hard and Furious, the Rime Wall opens one Retina and releases two independently shootable two-HP laser balls from its physical left and right cannons. The pair uses the authored dark-blue Rime orb plate with a rigid silhouette and four-step additive pixel pulse, no missile exhaust, shared steering/commit behavior, roll or somersault lock break and clean offscreen culling. Normal and the Frost Cruiser miniboss remain excluded. Native Chromium 17/17 with five inspected frames and zero browser errors. Focused section 319 passes 12/12; full suite 4108/57, exit 1, exact established failure-name baseline. Checklist 149: 110 complete / 9 partial / 30 pending, 39 unfinished. No commit/push.

## 2026-09-15 Rime Wall Furious Simon-Says cannon feints

Read docs/RIME_WALL_FURIOUS_SIMON_0915.md and docs/qa/rime_furious_simon_0915.json. S3-13 complete: Furious uses five fast authored side-cannon FOV cues in the exact yellow/red/yellow/red/red-flash order, never green, with no overhead alert plate. Both mounts participate, only the final flashing cannon releases, and its dark-blue beam remains fixed to that committed lane. The same live-router trace found and repaired S3-11's unreachable historical calls; native `shipBossAttack` now opens the shared two-release Retina pair on Hard/Furious and excludes Normal. Native Chromium 21/21 with six inspected frames and zero errors. Focused section 320 passes 13/13; full suite 4122/56, exit 1, established baseline only. Checklist 149: 111 complete / 9 partial / 29 pending, 38 unfinished. No commit/push.

## 2026-09-15 Olive Warden Hard/Furious assault cycle

Read docs/OLIVE_WARDEN_HARD_ASSAULT_0915.md and docs/qa/olive_warden_hard_assault_0915.json. S4-06 complete: Hard/Furious now accelerate the Warden's side-turret spreads and dual center flurries, then flow through a continuous expanding orbit, horizontal firing glide, shared green/yellow/red lane warning, late lock and accelerating southbound body ram. The whole authored plate remains upright. After leaving the screen it follows a collision-safe cubic side return. Continuity measurement caught and removed a 63px circle-entry snap and a 30px warning-entry pull. Native Chromium 28/28 with nine inspected frames and zero errors. Focused section 321 passes 13/13; full suite records 57 failures, exit 1: 56 established baseline names plus the known intermittent Stage-1 sand-tank fixture. Checklist 149: 112 complete / 9 partial / 28 pending, 37 unfinished. No commit/push yet; Mike has now authorized committing and pushing the finished overnight batch.

## 2026-09-15 Hard/Furious difficulty elite aces

Read docs/DIFFICULTY_ELITE_ACES_0915.md and docs/qa/difficulty_elite_aces_0915.json. MODE-05 complete: all nine stages now add zero/one/two authored Expansion Vol. 1 aces on Normal/Hard/Furious. The Elite X controller supplies shield-first durability, predictive pursuit, incoming-fire rolls and aimed volleys; each stage has a deliberate authored primary palette and Furious secondary. A native pass exposed and fixed a cold-load race where a shield could appear before its hull by warming the exact `_idle` renderer key. Chromium 42/42 across every stage and difficulty, all nine screenshots inspected, zero errors. Focused section 322 passes 23/23. Checklist then reached 113 complete / 9 partial / 27 pending.

## 2026-09-15 Olive Warden difficulty escorts

Read docs/OLIVE_WARDEN_ESCORTS_0915.md and docs/qa/olive_warden_escorts_0915.json. S4-07 complete: Hard gets an authored Olive Carrier flank gunner plus a player-like missile protector; Furious gets the gunner and two protectors. The gunner owns a mounted rotary burst, protectors fly bounded approach/retreat legs and release shootable committed missiles, and every helper has independent shield/hull pools routed through the real miniboss hit test. Normal remains solo and the Stage-4 no-homing rule remains intact. Chromium 15/15 with two inspected formations and zero errors. Focused section 323 passes 14/14; full suite records the established 57 failures with no new names. Checklist 149: 114 complete / 9 partial / 26 pending, 35 unfinished. Mike authorized the final overnight commit and GitHub push.

## 2026-09-15 Continue Up rewards
MODE-07 complete. Hard/Furious authored aces and deathless miniboss/boss encounter sections now drop one physical Continue Up. Either co-op seat dying invalidates a deathless encounter reward. Collection extends finite banks, persists in campaign saves and appears on the Continue screen. Current presentation composes the authored Life Up with a cyan C/ring; dedicated SpriteCook art remains MODE-08. Focused section 324 passes 18/18; Chromium passes 18/18 with zero errors; full suite retains the exact 57-name baseline. See docs/CONTINUE_UP_REWARDS_0915.md.

## 2026-09-15 Sovereign helper blockade
S4-11 complete. Hard/Furious Storm Sovereign helpers have 50% more shield capacity, progressively faster turns/fire/rounds, and a timed forward horizontal row that tracks the player inside safe camera edges before withdrawing. Normal remains unchanged. Focused section 325 passes 14/14; Chromium passes 17/17 with zero errors; full suite retains the exact 57-name baseline. See docs/SOVEREIGN_HELPER_BLOCKADE_0915.md.

## 2026-09-15 Sovereign helper enrage
S4-12 complete. A Hard/Furious generator hit enrages the surviving Sovereign helpers once per node cycle: true red palette, glowing asterisk, opposite side stations, inward hull aim and staggered six-round rapid streams with repeated traversable gaps. The boss holds and pauses unrelated orb/final-gun pressure during the 5.6s Hard / 6.8s Furious phase. Focused section 326 passes 12/12; Chromium 19/19 with zero errors; repeat full suite exact 57-name baseline. See docs/SOVEREIGN_HELPER_ENRAGE_0915.md.

## 2026-09-15 Sovereign helper spider walk
S4-13 complete. Continued generator damage during the red side-stream phase synchronizes a bounded upward-and-back helper walk: 58px Hard, 72px Furious, one response per trigger without damage-tick resets, retriggerable after return. Edge stations, separated lanes and pause windows remain intact; Normal is unchanged. Focused section 327 passes 9/9; Chromium 13/13 zero errors; full suite has 56 established names and no new failures, with only the known flaky sand-tank spawn assertion absent. See docs/SOVEREIGN_HELPER_SPIDER_WALK_0915.md.

## 2026-09-15 Sovereign chain lightning
S4-14 complete. Normal retains 5 bolts/1 ball; Hard fires nine wider chain bolts; Furious widens and accelerates the nine-bolt cycle and launches three separately timed shootable balls from alternating L/R/L authored racks. Focused section 328 passes 10/10; Chromium 13/13 zero errors; full suite exact 57-name baseline. See docs/SOVEREIGN_CHAIN_LIGHTNING_0915.md.

## 2026-09-15 Sovereign giant lightning strike
S4-15 complete. Furious now follows its expanded chain phase with an exact five-second giant-lightning tell: shared yellow/red FOV and alert art, darkened screen, authored crackling core, final red flash, central seven-column strike, and 17% safe lanes at both camera edges. Helpers/final guns pause during the event; Normal/Hard are unchanged. Focused 13/13, Chromium 15/15 zero errors, full suite exact 57-name baseline. Tally 120 complete / 9 partial / 20 pending. See docs/SOVEREIGN_GIANT_LIGHTNING_0915.md.

## 2026-09-15 Hard Razorback duo
S1-05 complete. Hard Stage 1 now fields two complete Razorback siege tanks under one combined miniboss gauge. Each actor owns its authored rig, component pools, attack book, ordnance, locks and death; camera-relative lanes keep both readable and one tank continues after its partner dies. Normal and Furious remain single. Focused 14/14, Chromium 17/17 zero errors, full suite exact 57-name baseline. Tally 121 complete / 9 partial / 19 pending. See docs/RAZORBACK_DUO_0915.md.

## 2026-09-15 Furious Razorback hyper tank
S1-06 complete. Furious Stage 1 now fields one 150%-scale crimson Razorback with scaled hardpoints/hit geometry, a 62%-faster drivetrain, 55%-faster turning, 30%-faster attack clock, nine-round sonic fan, giant pressure wave, 28-round nova and fourteen-missile Razor Rack. Normal and the Hard duo remain unchanged. Focused 14/14, Chromium 17/17 zero errors, full suite exact 57-name baseline. Tally 122 complete / 9 partial / 18 pending. See docs/RAZORBACK_FURIOUS_0915.md.

## 2026-09-15 Sovereign shared ram warning
ENG-02 advances: the unpowered Stage-4 Sovereign ram now uses the shared green/yellow/red FOV and overhead alert while preserving early tracking, late lane commitment and its complete dive/flyover/return. A shared optional alert anchor keeps the sign below the dual boss/shield gauges. Focused 8/8, Chromium 14/14 zero errors, full suite 56 established names with no new failures. ENG-02 remains partial. See docs/SOVEREIGN_SHARED_RAM_WARNING_0915.md.

## 2026-09-15 Razorback shared ram warning
ENG-02 advances: Razorback body rams now use the shared green/yellow/red FOV and overhead alert, track only in green and commit for yellow/red through release. Normal, Hard pair actors and Furious all preserve their movement limits. Focused 9/9, Chromium 15/15 zero errors, full suite exact 57-name baseline. ENG-02 remains partial. See docs/RAZORBACK_SHARED_RAM_WARNING_0915.md.

## 2026-09-15 Chrome Hammer shared leap warning
ENG-02 advances: the Chrome Hammer leap/slam now uses the shared green/yellow/red FOV and overhead alert along its committed travel corridor while retaining the exact landing reticle. Late dodges do not redirect it, and the completed one-hand boomerang is unchanged. Focused 7/7, Chromium 16/16 zero errors, full suite 56-name subset of the 57-name baseline with no new failures. ENG-02 remains partial. See docs/HAMMER_SHARED_LEAP_WARNING_0915.md.

## 2026-09-15 Toxic Portal Warden shared rail warning
ENG-02 advances: the Stage-7 Warden commits its five-spear rail fan and safe-side gap at charge start, then previews the actual paths through shared green/yellow/red fields and one matching alert. Fields render behind the boss; the alert renders in front after Chromium exposed hull occlusion in the first capture. Focused 7/7 and corrected Chromium 15/15 pass with zero errors; the confirmation suite has the exact 57-name baseline. ENG-02 remains partial. See docs/STAGE7_WARDEN_SHARED_RAIL_WARNING_0915.md.

## 2026-09-15 Toxic Portal Warden shared minefield warning
ENG-02 advances: the Stage-7 Warden commits one safe minefield column at charge start, previews the other six columns through shared green/yellow/red fields and an unobscured overhead alert, then releases six mines to the exact previewed anchors. Late movement cannot relocate the gap. Focused 7/7 and Chromium 16/16 pass with zero errors; the confirmation suite has the exact 57-name baseline. ENG-02 remains partial. See docs/STAGE7_WARDEN_SHARED_MINE_WARNING_0915.md.

## 2026-09-15 Toxic Portal Warden shared cannon-burst warning
ENG-02 advances: the Stage-7 Warden commits its ten-round toxic cannon aim at the start of a 0.48-second charge, previews the five lanes used twice through shared green/yellow/red fields and an unobscured alert, and keeps the original alternating-cannon cadence. Opening and post-stun direct entries now arm the same warning. Focused 7/7 and Chromium 16/16 pass with zero errors; the complete suite has the exact 57-name baseline. ENG-02 remains partial. See docs/STAGE7_WARDEN_SHARED_BURST_WARNING_0915.md.

## 2026-09-15 Stage-8 Vile shared Annihilation warning
ENG-02 advances: Furious Death commits the center of its 0.78-second Annihilation cross at charge start, previews the exact four converging paths through shared green/yellow/red fields plus an unobscured alert, and retains its square target reticle. Late movement cannot move the cross; the first eight rounds follow the previewed paths. Focused 7/7 and corrected Chromium 16/16 pass with zero errors; the complete suite has a 56-name subset of the established 57-name baseline. ENG-02 remains partial. See docs/STAGE8_VILE_SHARED_ANNIHILATION_WARNING_0915.md.

## 2026-09-15 Stage-9 Horizon/Sentinel shared volley warnings
ENG-02 advances: Event Horizon and both Warp Sentinels now preview radial wheels and committed aimed fans through independent 0.62-second shared warnings. Focused 9/9, Chromium 14/14 zero errors, full suite exact 57-name baseline. See docs/STAGE9_HORIZON_SHARED_VOLLEY_WARNING_0915.md.

## 2026-09-15 dedicated Life Up and Continue Up art
MODE-08 complete. SpriteCook produced matched rugged-gunmetal `1UP` and cyan `C` pickup plates as separate transparent assets. The live renderer uses a proportional 48–50 px height and keeps the old Life Up only as a cold-load fallback. Focused 7/7 and native Chromium checks pass with zero errors; full suite exact 57-name baseline. Tally 123 complete / 9 partial / 17 pending. See docs/MODE_UP_ART_0915.md.

## 2026-09-15 Super, Ultra and Uber missile-tier art
MSL-08 complete. SpriteCook produced separate S/U/X upgrade badges and three matching armored tier boxes, including the distinct Super Missile Box. Six dedicated runtime keys preserve aspect and rising tier scale; existing quantity boxes are unchanged. Focused 15/15, native Chromium six-asset proof zero errors, full suite exact 57-name baseline. Tally 124 complete / 9 partial / 16 pending. See docs/MISSILE_TIER_ART_0915.md.

## 2026-09-15 ordinary-play missile-tier boxes
MSL-06 and MSL-07 complete. Authored waves offer Super from wave two, then Ultra and Uber after each required survived wave. Missed offers retry, duplicates are blocked, co-op pickups are seat-bound, tier caps share the existing grant path and death resets to Standard. Focused 12/12, native Chromium zero errors, full suite exact 57-name baseline. Tally 126 complete / 7 partial / 16 pending. See docs/MISSILE_UPGRADE_SPAWNS_0915.md.

## 2026-09-15 winged Life Up
Life Up now uses `life_up_wings.png`, a cache-safe transparent edit with symmetrical armored jet wings. The central `1UP` badge and Continue Up remain unchanged. Focused 7/7 and native Chromium proof pass with zero errors. Tally remains 126 complete / 7 partial / 16 pending. See docs/LIFE_UP_WINGS_0915.md.

## 2026-09-16 Stage-9 Tidal Cascade shared row warnings
ENG-02 advances: every Tidal Sovereign cascade row commits its two-column opening, previews the other six exact release columns through a 0.62-second shared green/yellow/red warning, and moves the opening one column only after release. Fields render behind the authored hull and the alert remains visible above it. Focused 9/9, Chromium 19/19 zero errors, full suite exact 57-name baseline after rebasing the incoming GitHub batches. Tally remains 128 complete / 7 partial / 16 pending. See docs/STAGE9_TIDAL_CASCADE_WARNING_0916.md.

## 2026-09-16 Stage-6 Thunderhead shared row warnings
ENG-02 advances: every live Thunderhead row on the Doomsday Carrier Mk II now uses a committed 0.66-second shared green/yellow/red warning over its exact six dangerous columns and two-column opening. Focused 12/12, Chromium 19/19 with zero errors, and post-rebase full suite 4,359 passes with the established 56-name baseline; incoming `02f38a6b` removed the intermittent Stage-1 sand-tank failure and Thunderhead added no new names. ENG-02 remains partial. See docs/STAGE6_THUNDERHEAD_WARNING_0916.md.

## 2026-09-16 active Archmage boomerang visual repair
SPACE-23 remains complete against the current Chrome Hammer Archmage controller. The Archmage art merge had preserved mechanics but bypassed the shared warning draw; the active authored one-hand twirl now restores its committed green/yellow/red lane and floor reticle. The alert clears the CHAINGUN label, and the outbound/return reel uses one solid hammer plus three faint authored motion echoes instead of six opaque clones. Focused sections 304e and 342 pass 12/12 and 6/6. Chromium passes 19/19 with zero errors. Full suite: 4,364 passes, the established 56 failures plus the known intermittent sand-tank fixture. See docs/ARCHMAGE_BOOMERANG_VISUAL_0916.md.

## 2026-09-16 Stage-7 DUAL SCOOP DREDGER minefield warning
ENG-02 advances: the Stage-7 miniboss now commits one safe column before its late minefield, previews the five dangerous trajectories through the shared green/yellow/red system for 0.86 seconds, and only then releases the original five slow shootable mines. The old mine gate required a nonexistent third Dredger phase; it now runs every fourth attack in the real damaged phase. The opening cannot chase late movement. Focused section 343 passes 10/10, Chromium passes 16/16 with zero errors, and the full suite reaches 4,375 passes with the exact established 56-name failure baseline. ENG-02 remains partial. See docs/STAGE7_DREDGER_MINE_WARNING_0916.md.

## 2026-09-16 Stage-8 BLACK COCOON crescent-wall warning
ENG-02 advances: the opening Stage-8 Vile form now commits its original wide center corridor, previews all eleven dangerous crescent columns through a 0.72-second shared green/yellow/red warning, and only then releases the original authored crescents. Later boss-clock changes and player movement cannot relocate the opening. Focused section 344 passes 10/10, Chromium passes 16/16 with zero errors, and the full suite reaches 4,384 passes with the established 56 failures plus the intermittent Stage-1 sand-tank fixture. ENG-02 remains partial. See docs/STAGE8_VILE_CRESCENT_WALL_WARNING_0916.md.

## 2026-09-16 Stage-8 Vile aimed-fan warnings
ENG-02 advances: RAVENOUS ASCENDANT commits five needle trajectories through a 0.62-second shared green/yellow/red warning, and FURIOUS DEATH commits seven gunship trajectories through a 0.58-second warning. Both preserve their authored ordnance, speeds, alternating hardpoints, muzzles and total cooldowns. The second form's even-step homing pair keeps the shared Retina rule and queues its lock at warned-fan release. Focused section 345 passes 10/10, Chromium passes 23/23 with zero errors, and the full suite reaches 4,395 passes with the exact established 56-name failure baseline. ENG-02 remains partial. See docs/STAGE8_VILE_AIMED_FAN_WARNING_0916.md.

## 2026-09-16 Stage-8 ABYSSAL LEVIATHAN solar-wheel warning
ENG-02 advances: ABYSSAL LEVIATHAN commits the original nine solar-wheel angles before a 0.62-second shared green/yellow/red warning. The 0.19-radian rotation step, equal spoke spacing, authored solar rounds, speed 2.45, center hardpoint, muzzle and 0.95-second total cadence remain intact. Focused section 346 passes 8/8, Chromium passes 16/16 with zero errors, and the full suite reaches 4,402 passes with the established 56 failures plus the intermittent Stage-1 sand-tank fixture. ENG-02 remains partial. See docs/STAGE8_VILE_SOLAR_WHEEL_WARNING_0916.md.

## 2026-09-16 Stage-8 FURIOUS DEATH straight-missile warning
ENG-02 advances: FURIOUS DEATH commits the original four vertical missile columns before a 0.58-second shared green/yellow/red warning. The missile budget, hull offsets, armored-gunship muzzles and 0.78-second cadence remain intact. Missiles remain shootable and straight with no Retina or homing state, preserving the post-Stage-1 rule. Focused section 347 passes 9/9, Chromium passes 16/16 with zero errors, and the full suite reaches 4,412 passes with the exact established 56-name failure baseline. ENG-02 remains partial. See docs/STAGE8_VILE_MISSILE_SALVO_WARNING_0916.md.

## 2026-09-16 Stage-6 Doomsday Carrier twin-cyclone warning
ENG-02 advances: the Doomsday Carrier Mk II commits the six original cyclone-tracer paths from its twin rotary batteries before a 0.62-second shared green/yellow/red warning. The field origins stay on their physical hardpoints while all six angles remain locked against late movement. Mirrored offsets, authored rounds, base speed, muzzles and phase cadences are preserved. Focused section 348 passes 10/10 and Chromium passes 16/16 with zero errors. The full suite reaches 4,421 passes and the established 56 failures plus the intermittent Stage-1 sand-tank fixture, with no new name. ENG-02 remains partial. See docs/STAGE6_CARRIER_CYCLONE_FAN_WARNING_0916.md.

## 2026-09-16 Stage-6 Doomsday Carrier storm-node warning
ENG-02 advances: both shield-down Carrier phases commit their alternating storm-node pair and six- or ten-lane fan before a 0.62-second shared green/yellow/red warning. Warning origins follow the live node positions while aim and parity stay committed. Destroying a warned node disarms only its lanes; phase transitions clear stale fan warnings. Original offsets, speed 3.15, phase cadences and the central prism-lance beat are preserved. Focused section 349 passes 11/11, Chromium passes 16/16 with zero errors, and the full suite reaches 4,432 passes with the established 56 failures plus the intermittent Stage-1 sand-tank fixture. ENG-02 remains partial. See docs/STAGE6_CARRIER_NODE_FAN_WARNING_0916.md.

## 2026-09-16 Stage-6 Doomsday Carrier prism-crossfire warning
ENG-02 advances: Phase 5 commits all four upper-barrel prism paths before a 0.62-second shared green/yellow/red warning. Origins follow the moving hull while both alternating angle layouts remain fixed. Authored `s6prism` rounds, speed 4.3, muzzle reels, cannon sound and the 1.25-second total cadence are preserved; phase transitions clear stale crossfire warnings. Focused section 350 passes 12/12, Chromium passes 16/16 with zero errors, and the full suite reaches 4,443 passes with the established 56 failures plus the previously documented intermittent Stage-1 sand-tank and road-tank fixtures. ENG-02 remains partial. See docs/STAGE6_CARRIER_PRISM_CROSSFIRE_WARNING_0916.md.

## 2026-09-16 Stage-6 Doomsday Carrier gravity-mine warning
ENG-02 advances: Phase 5 commits its paired gravity-mine paths before a 0.72-second shared green/yellow/red warning. Warning origins follow the moving left and right mounts while both crossing angles stay locked. Authored `s6gravity` art, base speed 1.35, acceleration 0.16, maximum speed 2.15, scale 1.05, muzzles, sound route and the 1.72-second total cadence are preserved; phase transitions clear stale mine warnings. Focused section 351 passes 11/11, Chromium passes 16/16 with zero errors, and the full suite reaches 4,455 passes with the established 56 failures plus the intermittent Stage-1 sand-tank fixture. ENG-02 remains partial. See docs/STAGE6_CARRIER_GRAVITY_MINE_WARNING_0916.md.

## 2026-09-16 Stage-6 Doomsday Carrier Last Run slide repair
The Carrier's sixth-phase sine traverse now runs before all attack-controller, cannon/beam and cooldown returns. The complete authored plate and its live hardpoints/effects therefore move every gameplay frame instead of stepping only when a fresh attack beat passed the cooldown gate. The original 0.85 motion rate, bounded amplitude and attack cadence are unchanged, and earlier phases remain scoped out. Focused section 352 passes 7/7, Chromium passes 12/12 with zero errors, and the full suite reaches 4,463 passes with the exact established 56-name failure baseline. Tally remains 128 complete / 7 partial / 16 pending. See docs/STAGE6_CARRIER_LAST_RUN_SLIDE_0916.md.

## 2026-09-16 Stage-6 Doomsday Carrier omega-bomb warning
ENG-02 advances: both Last Run omega-bomb variants commit their center corridor before a 0.66-second shared green/yellow/red warning. Its origin follows the continuously sliding center cannon while the downward angle remains locked. Authored `s6omega` art, base speeds 1.1/1.25, acceleration 1.05, maximum speed 5.2, scale 1.15, muzzle, sound route and 1.45/1.20-second total cadences are preserved; phase transitions clear pending omega warnings. Focused section 353 passes 11/11, Chromium passes 16/16 with zero errors, and the full suite reaches 4,473 passes with the established 56 failures plus the intermittent Stage-1 sand-tank fixture. ENG-02 remains partial. See docs/STAGE6_CARRIER_OMEGA_WARNING_0916.md.

## 2026-09-16 Stage-6 Doomsday Carrier mirrored cluster-fan warning
ENG-02 advances: the Last Run cluster fan commits all six original mirrored paths before a 0.62-second shared green/yellow/red warning. Origins follow the continuously sliding left and right mounts while the three angles per side remain locked and the center escape wedge stays open. Authored `s6cluster` bomblets, speed 3.35, twin cyclone muzzles, single release cue and the 1.18-second total cadence are preserved; phase transitions clear pending cluster warnings. Focused section 354 passes 11/11, Chromium passes 16/16 with zero errors, and the full suite reaches 4,484 passes with the established 56 failures plus the intermittent Stage-1 sand-tank fixture. ENG-02 remains partial. See docs/STAGE6_CARRIER_CLUSTER_WARNING_0916.md.

## 2026-09-16 Stage-6 Doomsday Carrier chrome-flak warning
ENG-02 advances: the Last Run chrome-flak pair commits both shell paths before a 0.62-second shared green/yellow/red warning. Origins follow the continuously sliding lower-inner hardpoints while both angles stay locked. The old `%4` selector made the outer `-18°/+18°` pair unreachable; it now alternates with the inner `+10°/-10°` pair. Authored `s6flak` shells and burst reel, speed 3.75, 0.64-second fuse, five fragments per shell, twin muzzles and the 1.08-second total cadence are preserved; phase transitions clear pending flak warnings. Focused section 355 passes 13/13, Chromium passes 19/19 with zero errors, and the full suite reaches 4,497 passes with the established 56 failures plus the intermittent Stage-1 sand-tank fixture. ENG-02 remains partial. See docs/STAGE6_CARRIER_FLAK_WARNING_0916.md.

## 2026-09-16 Stage-7 Toxic Portal Warden cripple-rail warning
ENG-02 advances: the Warden's cripple phase commits a complete rail group before a 0.58-second shared green/yellow/red warning. Four fields preview three alternating straight singles and the paired offset finisher. Their origins follow the crawling hull while their committed angles stay fixed. The original rail-spears, three `5.25`-speed singles, dual `4.65`-speed finisher, `-0.07/+0.07` offsets, muzzles and sound remain intact; phase transitions clear pending warnings. Focused section 356 passes 13/13, Chromium passes 18/18 with zero errors, and the full suite reaches 4,510 passes with the established 56 failures plus the intermittent Stage-1 sand-tank fixture. ENG-02 remains partial. See docs/STAGE7_WARDEN_CRIPPLE_RAIL_WARNING_0916.md.

## 2026-09-16 Stage-5 Chrome Hammer Archmage spiked-ball warning
ENG-02 advances: the Archmage commits its spiked-ball launch direction and exact first wall impact before a 1.25-second shared green/yellow/red warning. The warning and first bounce remain fixed through player-driven camera movement, then the original dynamic edge reflections resume. Authored `spiked_ball` art, `150/165` base velocity, 15-second duration, missile knockback and weapon-triggered rage remain intact; interrupted curls cancel their pending warning. Focused section 357 passes 10/10, Chromium passes 18/18 with zero errors, and the full suite reaches 4,521 passes with the exact established 56-name baseline. ENG-02 remains partial. See docs/ARCHMAGE_SPIKED_BALL_WARNING_0916.md.

## 2026-09-16 Stage-5 Archmage core recovery

The Chrome Hammer Archmage's Easy/Normal post-chaingun route no longer stalls in the previously unimplemented `core_orbit` state. It now runs a finite authored blue core convergence into the existing dual-Uzi/mega-wave loop, retires both old module targets, and gives the fused mega-wave a 1.65-second shared green/yellow/red corridor before damage. Hard/Furious retain their red enrage branch. Focused section 358 passes 10/10; Chromium passes 22/22 with zero errors; full suite reaches 4,530 passes and 57 failures, the established 56 plus the intermittent Stage-1 sand-tank fixture. See docs/ARCHMAGE_CORE_RECOVERY_0916.md.

## Codex update — 2026-09-16: Stage-2 Inferno Reaver role and shared shotgun warning

- The shieldless Stage-2 miniboss again runs its intended Inferno Reaver controller. The stable `magmaward` slot no longer dispatches into the retired Magma Ward shield/fire controller; its five-station laser pass and rolling-flamethrower finale now advance and render on the live identity. The Furnace Tyrant retains its real boss shield.
- ENG-02 advances: the nine-round shotgun commits seven center lanes plus two wing escorts before a 0.6888-second shared green/yellow/red warning. Late movement cannot redirect the fan; warning origins stay on the live hardpoints and release uses the authored Inferno shotgun family.
- Focused section 359 passes 16/16; Chromium passes 18/18 with zero errors; full suite reaches 4,547 passes / 56 failures, repairing the former Magma Ward opening-fan baseline name. The remaining failures are the reduced 55-name established set plus the intermittent Stage-1 sand-tank fixture. Evidence: docs/STAGE2_REAVER_SHARED_WARNING_0916.md. Tally remains 128 complete / 7 partial / 16 pending.

## 0916 — a deleted declaration block froze the whole game, and the front end Mike asked for

⚠⚠ **`45174735` DELETED SIX CAMPAIGN-HUB DECLARATIONS AND EVERY CONSUMER SURVIVED IT — THAT IS THE
"game locks up after selecting a pilot".** `CAMPHUB_ITEMS`, `campHubIndex`, `campPick`,
`campHubMsg`, `campHubMsgT` and `campHubEnabled` were referenced 41 times and declared nowhere.
game.js is `"use strict"`, so `campHubIndex=...` in `drawModeSelect`'s confirm is a **throw**, not
an implicit global — and that callback runs from `selFlashTick`, **the one call in `loop()` that
was outside the frame try/catch**. The exception escaped past `requestAnimationFrame(loop)` and the
rAF chain died: no error on screen, no state change, the canvas holding its last painted frame for
ever. The loop's own comment predicted exactly this. Restored verbatim from `45174735^`
(`campCanContinue`, `campAnySaved` and `campHubSay` survived — do not duplicate them), and
`selFlashTick`/`selFlashDraw` are now guarded, so a menu action can refuse a press but can never
again stop the game.
⚠ **AND IT READS AS A PILOT-SCREEN BUG BECAUSE OF WHERE THE FREEZE LANDS.** `drawPilot` suppresses
the roster while `pilotPending` is set (61017), so a frame frozen during the post-confirm slide is
a header, the hint row and an empty roster area — which is the screen Mike photographed. The pilot
code is innocent; anything that had passed through SELECT MODE -> CAMPAIGN was already dead.
⚠ **A STATE READ CANNOT FIND THIS.** `state` never changes, no draw error is logged (the throw is
upstream of the guard) and the last frame still looks like a live screen. Watch `pageerror` AND a
frame counter: the tell is frames stopping, not state.

**The front end (Mike, 0916).** Title: the backdrop scrolls (`scrollCoverBG` tiles the boot image
mirrored so a painted scene loops with no seam — `XART.cover` paints ONE fitted copy, so every
screen built on it is a still); `titleMenuLayout()` measures the plate and the draw, the fallback
row and the hit test all read it (TMENU_GAP was a literal 56 against art that draws ~62 tall, so
every row sat six pixels inside the one above it); INSERT COIN carries `stageText`'s 1px ring and
is **opaque** — it was drawn at alpha 0.7-1.0, so the jungle showed THROUGH the letters, which is
what read as a ghost. ⚠ **The copyright and the F1 line were both drawn at `VH-6`** — that smear is
two strings, not a broken font.
**Opener:** the pairs are the pilot body and `ship_<pilot>`, the nose-north LEVEL plate, drawn lit
with the cut-out kept only as the halo under them; the bed is stage 9's own starfield tile; the
letterbox bars are five flat red bands (a canvas gradient bands smoothly across 256 levels, which
is the one thing the era could not do).
**HELP:** the scheme is the six-button pad — `pad_a/b/c` and `pad_x/y/z` have all been on
`ui_help` since it landed and only four were ever drawn. **CHARGE is on X and the retina moved to
Y** (`pad_b2`/`pad_b3` swapped in both seats' defaults; the shell strip and the caps follow).
⚠ An existing player's saved `bof_keys` keeps the old pair — `keybindValidate` only repairs
missing entries. "RETINA / C" printed the keyboard bind twice: the caption said C and `helpBind`
drew C under it. ⚠ **The wheel was captured and read by exactly one thing in the file, the OPTIONS
scroll**, while this page advertised it; it cycles the retina lock now. New art
`input_key_wasd_0916` — there was no letter-key art at all before, only SPACE and R.
**SELECT MODE:** the caption under every plate is gone (both the art path and the no-art fallback
carried one) and a locked press answers with `blocked` plus a typed banner across the top.
**Music:** stage 1's boss is `boss1_minderaser.mp3` (the WAV from `music/newboss`, encoded at the
house 112k CBR 44.1k and gain-matched −4.8 dB to the boss-track mean: −11.5/0.0 became −16.8/−4.3)
and `mini1` is new, so the stage-1 miniboss no longer inherits the boss key. Four files renamed to
say what they are; both `manifest.js` and the code-owned block were repointed in the same write.
**Yuri's avatar** is a NEW portrait composited into an AUTHORED frame — the nine plates are not
pixel-identical, so no shared frame can be extracted; the donor's accents were hue-rotated to his
red OUTSIDE the portrait window, leaving the jacket alone.

Suite **57 fail**: the 56 established names plus the intermittent sand-tank fixture. Two assertions
failed on today's deliberate changes and were repointed rather than worked around — §281's title
pin now reads "one measured layout, read by both", and `test_locked_modes_0915.cjs` now looks for
the refusal text in `modeLockedDeny` and the banner call in `drawModeSelect`.

## 0916 (later) - the unlock page, the new wordmark, cover art, and the Forge concept

**NEW WEAPONS UNLOCKED** is `GS.UNLOCKS`, a second page of the debrief that fades in on the same
plate. It is keyed by the stage just CLEARED in `SC_UNLOCKS`; a pilot's own row REPLACES the `all`
row (Freezer never gets the fire orb). Stage 2 is Mike's words verbatim, stage 4 is Yuri's LIGHTNING
ORB and stage 5 the CHAINGUN because that is where `drawBullets` says those are granted; stage 3 has
no row and the page does not appear. ⚠ **THE DEBRIEF'S EXIT IS `scLeaveStage(R)` NOW** - the whole
branch ladder (bonus return, victory, stage 7 map, rival, arcade, campaign) moved into a function so
the unlock page can run it from its own CONTINUE. Anything else that wants a beat between the
debrief and the next stage (the Forge) hooks the same seam. ⚠ Any new state that shares the
debrief's plate has to be added in FOUR places or it draws at the 480-wide aspect: the GS enum, the
drawScene case, both `_setCinematicViewport` ar/CINEMA_VW lines, AND the `setState` predicate that
turns the cinematic viewport on - the last one is the one I missed first, and the plate came out
stretched into the play column.
⚠ **THE ICON MAY NOT SIT UNDER THE FIRST LETTER.** Lay the name out from the icon's right edge, not
from a fixed fraction of the bay.

**The wordmark** is `nbl_logo_0916` (`assets/game/ui/logo_0916/bof_logo.png`), keyed from Mike's
magenta plate by a border flood and its 3,650px pink rim converted to a black edge, never deleted.
Both draw sites (title, opener) prefer it and fall back to the `nbl_logo` cell. It is taller for its
width than the cell was, so the title draws it at 82 not 88.

**Cover art** candidates and the Forge plates are in `docs/marketing_0916/`; the Forge design is
`docs/UPGRADE_SYSTEM_CONCEPT_0916.md` - four concepts (fusion, mods, special tuning, arcade draft)
with the build order and the code seams they would use. Nothing of it is wired.

## 0916 (later still) - Mike's own rank plates, and the Forge's art inventory

**`rankplate_<letter>_0916`** are Mike's authored rank graphics - shield AND word banner in one
plate - keyed from his magenta the usual way. ⚠ **LOSER's plate has ENCLOSED key the border flood
cannot reach** (10,311px between its hanging chains), so it needs a second pass that punches pure
magenta to alpha ANYWHERE, then converts what is left of the pink fringe to a black edge. The
generated badges from earlier stay registered as the decode fallback.
⚠ **AND IT MAY NOT BE FITTED INSIDE THE SCORE BAR.** The plate is a shield ABOVE a banner (~1:1.3),
so at the bar's 32px the word renders at five pixels and cannot be read - which is the entire point
of the word being on the plate. It is drawn at 2.1x the bar, overhanging into the plating above and
below, after the row's own text. **D is DUMMY on his plate**, not SELF-DESTRUCTIVE; SC_RANK_NAME
follows the art.

**`assets/data/FORGE_TEMPLATES_0916.json`** + `docs/forge_0916/inventory_sheet.png` are the weapon
icon and projectile inventory for any weapon UI (Mike: *"use our in-game projectiles for these so we
dont waste credits"*). Every key was RENDERED through `iconBlit` in real Chromium and measured
there, with its store and size. ⚠ `micon_lasermist_*` does not resolve through `iconBlit` - it has
its own path, `laserMistAtlasBlit` - so slot 6 draws nothing unless a UI calls that. ⚠ And the
first pass reported 15 keys missing that are all fine: `XART.rdy` is false on its FIRST call, so a
catalogue has to touch every key, WAIT, and then measure.

## 0916 - the unlock page announces WHERE THE ENGINE GRANTS

Mike, answering the resume note's first open question: *"announcement should be after stage 4 victory
yes. The same should apply if you unlock the laser mist on stage 9 if you beat the level."*

`SC_UNLOCKS` had been written from his stage-2 brief verbatim, so it promised Yuri the LIGHTNING ORB
two stages before `bossDie` grants it - and LASER MIST, the one weapon the LAST stage grants, was
announced by nothing but an arcade banner fired during the boss's death cook-off. The page is keyed
to the grant sites now (stage 4 `yuriLightningOrbGrantStage4`, stage 5 `chaingunUnlock`, stage 9
`laserMistUnlock`), and suite section 361 reads BOTH sides - `bossDie.toString()` and
`unlockRowsFor` - so the copy and the code cannot drift apart again.
- **Stage 9 is the BONUS stage, not the campaign end.** `CAMPAIGN_STAGES` counts the entries without
  `bonus:true`, so its CONTINUE exits through `scLeaveStage`'s `curStage.bonus` branch to the map
  (measured: `stagesel`), not through `triggerVictory`.
- **A row whose art is not on `nia_icons` must warm its own sheet, or it draws a hole in silence.**
  `iconBlit` routes `micon_lasermist_*` to `laserMistAtlasBlit`, which reads
  `bof_laser_mist_weapon_atlas` - so `unlocksStart`'s per-row `XART.rdy(key)` touch, which is what
  starts every other row's decode, starts NOTHING for this family. It calls `laserMistWarm()` now.
  The probe's busted arm is exactly that: warm suppressed, **0** icon blits.
- ⚠ **AND THE PAGE HAD TO BE SCREENSHOT, TWICE.** 24 green assertions described a page whose name
  read "LASER" - the typewriter was mid-reveal at the frame the proof was taken, which no counter
  could see. It also showed what the assertions were never asked about: the briefing line wraps to
  three rows and its third row is clipped by the brief bay, on every stage that has a page. Not
  changed - it predates this drop and the plate's layout is Mike's.
`probe_unlocks_0916.py` 25/0 (real debrief, real key tap, icon identified by KEY and by the SHEET the
blit came from). Suite 4,568 ok / 57 fail against a clean worktree at `97265703`'s 4,552 / 57 -
failure names identical with the numbers masked. `docs/UNLOCK_ANNOUNCEMENTS_0916.md`.

## 0916 - S4-16 verified, and NaN defeating two guards at once

`8ed5f1a8` shipped the Stage-4 giant strike's escape arrows UNVERIFIED and said so; the resume note
made checking them the first job. **The arrows were right** - 234 of 330 charge frames, two per lit
frame, one drawn with a NEGATIVE x scale (it is one plate, mirrored), both inside the 17% safe lanes
at the camera edges, at the player's altitude, flashing in SEVEN bursts = `L23_WARN_ARROWS`.

⚠⚠ **WHAT WAS BROKEN WAS THE THING THEY WERE MEANT TO BE SYNCHRONIZED WITH.** `l23WarnSound(B)`
divides by `B.warm` - the field the BEAM warns carry - and the giant strike's object only ever had
`charge`. So `k` is NaN, `n` is NaN, and **NaN defeats both guards in that function**: the
`n===B._arrowN` "already fired on this arrow" test is false for ever because NaN equals nothing
including itself, and the `n>0 && B._warnSfx` "only the first arrow speaks" test is false too.
Measured on the shipped build: **279 alert calls across one five-second charge**, where the design
is ONE - audible only because `alertLockon` carries a 1.10s TAME row, which is the difference
between a shipped siren and a shipped near-siren. It also made S4-16's own headline claim
impossible: the arrows flash on `q=t/charge` and the sound had no beat at all. One field
(`warm:S4_GIANT_STRIKE.charge`) and both derive the same k from the same number: **2 calls now**,
the first-arrow alert plus the separate yellow->red danger alert.
⚠ **THE SHAPE IS THE LESSON, NOT THE FIELD.** `l23WarnSound` takes any warn-shaped object and
nothing checks it carries what the function divides by; section 362 pins a bare object STILL
producing NaN so the trap stays visible. Any new caller must carry `warm`.
⚠ **AND THE PROBE MADE THE WORLD-VS-SCREEN MISTAKE, THE SIXTH TIME IN THIS REPO** - it compared a
canvas-space blit against world-space lane bounds with `camX` (100) missing, and reported the RIGHT
arrow 59px inside the danger zone on correct code. ⚠ **Its first proof frame was also taken AFTER
the run**, so it showed the strike with no arrows in it at all - a picture indistinguishable from
"they never drew" on a build where they drew 234 times. Read the frame inside the rAF callback that
drew it.
`probe_escape_0916.py` 16/0, 0 errors. Suite 4,579 ok / 57 fail, names identical to a clean
worktree at `97265703`. `docs/ESCAPE_ARROWS_0916.md`, section 362.

## 0916 - the gauges: a centred label, the shield's own bar, our own fills

Mike, with a shot of the BOSS tab: *"text in boss bars and min boss bars shold centered all around
including vertically. Shield should get it's own shield like boss bar, not the same as the boss bar.
our own custom solid/shield fills too. and Shield should be colored Blue as text."*

⚠ **THE LABEL IS CENTRED IN THE SOCKET, NOT IN THE PLATE.** It was drawn at `ty+th*0.72`; the tab's
dark socket is rows **5..29 of 30** (the longest contiguous near-black run, identical on all three
tabs), so the centre is 17.5 and the word sat **4.6px low at plate scale** - the air above it and the
feet on the seam in his screenshot. `BMTAB.in` is that socket and the fit is against it too.
⚠ **`stageText`'s `cy` IS THE CENTRE OF THE CAP BOX** (it draws at `cy-H/2+gb.dy`), so handing it a
socket centre centres the lettering and nothing else needs an offset. Measured on the canvas:
**0.00px off centre** on BOSS, SHIELD and MINI BOSS.

**The shield's own bar** is `bmbar_frame_shield` + `bmbar_tab_shield`: the boss frame **hue-ROTATED**
+151 degrees to ice, never repainted - rails, bevels, rivets, lamp and hazard block all intact,
opaque colours 9,057 -> 8,279 (0.91), which the builder asserts before it writes (0906o). The two
bars are therefore the same object in two liveries and `BMBAR.boss` still describes the shield's well,
so 0910c's seating is untouched. Its well carries a faint hex lattice so an EMPTY shield bar still
reads as a field.
⚠ **AND THE TAB MUST BE BUILT FROM THE CLEAN FRAME.** `build_tab` samples a 60x8 patch of the well
and stretches it to 204x30 - harmless on flat black, catastrophic on a texture. Latticing the frame
first gave a tab of five stretched hexes the height of the plate: obvious at 2x in the `--check`
render, and **no number in the build said a word about it**.
⚠ **A FILL IS AUTHORED AT A LUMINANCE RAMP, NOT AT A COLOUR** - `xartPalette` composites in `'color'`
and takes luminosity from the plate, so a flat interior tints to a flat slab. `bmbar_fill_solid` (the
HP tube, replacing the pack's hazard stripes) and `bmbar_sf2_*` (the blue hex field, four charge
states from ONE construction) both carry the lit top row and shaded bottom rows this sheet's authored
fills carry. `bmbar_fill_seg` stays registered: the stripes are one key away.
⚠ **AND SIZE CANNOT IDENTIFY ANY OF THESE PLATES** - both frames are 700x33, all three tabs 204x30,
every fill 578x13. `probe_gauge_0916.py` wraps `XART.get` for the KEY and reads the label's ink back
out of the canvas with `getImageData`; a source assertion that the code passes a centre would pass on
a build that drew the word somewhere else. 25/0, 0 errors. Suite 4,598 ok / 56 fail, no new names.
`docs/BOSS_GAUGES_0916.md`, section 363.

**Also 0916 - the unlock page's rows, and FOUR cuts before it was right.** *"use square boxes plus
rectangle text next to them"* -> *"should be 4 LARGE boxes ... re-do"* -> (with a crop of the plate's
own rank box and word strip) *"I meant 4 of these like this. and stretch to fill icons inside the box"*
-> *"make it a flexible scrollable section ... show just 1, just 2, just 3 ... center all texts, make
them fit about the stage 2 clear message."*
⚠ **THE ANSWER WAS THE PLATE'S OWN ART, BLITTED** - the RANK bay and its word strip cut out of
`statpanel_full_0916` and repeated. Cut 1 borrowed the debrief's STAT BAYS, which are 0.0526 of the
plate, so a square at that height is a TEXT ROW tall. Cut 2 drew flat panels, which read as holes
punched in the art. Cut 3 dimmed the empty sockets (twice, 0.55 then 0.62) and the BAKED bays showed
through them. Cut 4 drew four sockets always; one unlock is ONE row now.
⚠ **VIEW AND CAP ARE TWO NUMBERS.** `UNLOCK_VIEW` 4 is what is on screen, `UNLOCK_MAX` 8 is what a
stage may announce; the section scrolls between them and the pitch is FIXED with the block centred -
sizing rows to the count would draw one unlock at four times the size of one in a list of four.
⚠ **THE SCROLL ARROWS ARE DRAWN, NOT LETTERED** - 25B2/25BC are absent from this face and a missing
glyph draws a SPACE, so an arrow written as text is an invisible affordance.
⚠ **`stageFitH` SOLVES A LINE'S WIDTH; `stageWrapCount` GIVES THE ROW COUNT** - the stage-clear
message wrapped to three rows and the third sat BELOW its bay, clipping CRATES. on every stage with a
page. Fitted by row count and centred, it sets in two lines. Same pairing 0811q needed for the
cutscene box.
⚠ **`iconBlit` CANNOT STRETCH, SO THE WIDTH IS MEASURED** - it takes a HEIGHT and derives width from
the art's aspect, and three art stores make that unknowable at the call site: one draw at alpha 0
off-screen returns the width it WOULD take, and the real draw runs under a horizontal scale.
⚠ **AND THREE PROBE FAULTS, ALL WORTH KEEPING.** It awaited `requestAnimationFrame` on a page that
TRAPS rAF and hung for ever; it chunked the page-BACKGROUND plate blit as a panel (same source image
as every panel cut from it), putting every row one slot out and reporting a constant **222px off
centre** on text that is dead centre; and it counted "gold pixels below the bay" with NO CONTROL,
reporting 948 where the plate's own warm metal lives. Every fault in the page AND in the probe was
found by rendering it; not one of them moved a number.

## 0916 - the chaingun's icons, and a name lettered in its own element

Mike, with a strip in which the chaingun is the odd one out: *"generatre new chaingun icons to match
our current style of icons. Recolor each text to match what the weapon type is - Bullet weapons -
Orange, Lightning - yellow, thermoshock - red/blue shade, laser mist - aqua blue, ice - ice blue,
fire - neon red etc."*

⚠ **THE WEAPON BADGES ARE COLOUR-CODED PER TIER, NOT PER WEAPON** - orange, blue, green, silver, red
for I..V. That is why every icon in the strip he sent is green: they are all tier 3. A cut that read
"green = the special family" found no ring at all on four of five tiers.

The new icons are **two pieces of authored art composited** - `micon_icebreath_N` for the frame and
its Roman-numeral tag, the existing `chaingun_icon_N` art as the emblem - because the standing rule
is to search the existing art before drawing anything. The old files are kept as `*.pre0916.png`.

⚠ **CLEARING THE BADGE'S INTERIOR TOOK FOUR CUTS AND EVERY ONE FAILED DIFFERENTLY:** flood from the
centre (the centre IS the emblem, so it flooded nothing); largest enclosed black island (the ring is
SEGMENTED and its joints are near-black, so the field and the outer outline are ONE region - it
returned 7x3px pockets); bounded by the green ring (see above); and a per-row layer walk
(outline -> ring -> field), which runs straight through the donor's crystal wherever a ray TOUCHES
the ring and leaves streaks in the lower corners. **What holds: the ring is a constant thickness on
a hex**, so the inset is measured once as the median over the unambiguous rows and applied to every
row - no row depends on its own pixels being clean.
⚠ **AND THE OLD ICON'S OWN TIER TAG TOUCHES THE GUN ON THREE OF FIVE TIERS**, so "largest connected
island" carried it inside the badge as a second, smaller numeral. It is cut at the gap in the row
profile, which all five files have.
⚠ **A TAG GUARD OF "anything bright in the bottom third" PROTECTS THE EMBLEM TOO** - the crystal
survived below a hard horizontal edge across the badge. Bound it to the tag's own measured geometry.

**`UNLOCK_TINT`** letters each name in its weapon's element, keyed off the icon key's FAMILY so a row
added later is coloured by existing code. Thermoshock is his "red/blue shade" as the violet fire and
ice mix to, since one tint can only be one colour. An unknown family keeps a VISIBLE default.

⚠ **AND THE THREE-STORE TRAP CAUGHT THE PROBE, NOT THE GAME.** `micon_*` icons are rects in
`BOFX.icons` - the store `iconBlit` exists to reach - so asking `XART` for the reference badge read
null and failed against art that is fine. The chaingun's OWN icons are loose XART files, which is
exactly why the two must be read differently. (It was also asked cold: `XART.rdy` is false on its
first call.)
`probe_unlocks_0916.py` 66/0, 0 errors - the table AND the pixels, one row per element read back off
the canvas. Suite 4,628 ok / 56 fail, no new names. `docs/CHAINGUN_ICONS_0916.md`.

## 0916 - the chaingun's emblem is a GENERATED chain barrel, in five tier colours

Mike, with a photo of a six-barrel minigun: *"chaingun icon should be a chain barrel icon with lvl1-5
upgrade color variants like our current scheme"*.

**SpriteCook, three variations, 36 credits** - and the balance is **6,288**, not the 22 this file
recorded on 0915. Do not plan around that number; ask `get_credit_balance`.
⚠ **THE VARIATION THAT READS AT ICON SIZE IS THE ONE WITH THE MUZZLE FACE SQUARE TO THE VIEWER** -
six circles in a ring, which is exactly what the MG badge's own authored emblem does with its
revolver face. The two angled-barrel variations are better pictures and worse icons.
⚠ **`pixel:true` STILL DOES NOT GIVE PIXEL ART** (0905's finding, unchanged): the plate came back at
**656 opaque colours**. It is snapped, DITHER OFF, to the palette of `micon_mg_4` - the SILVER tier,
the family's own neutral metal, chosen because it has no hue of its own to inject - which takes it to
**161**.
⚠ **AND THE TIER COLOUR IS A HUE ROTATION MEASURED OFF EACH BADGE'S OWN RING** (0.060 / 0.620 /
0.329 / - / 0.008), with VALUE untouched so the bevels and muzzle shadows survive. **Tier 4 is
silver and reports NO hue, so the barrel is left neutral there** rather than rotated onto noise -
a hue measured from a desaturated ring is whatever noise happens to be brightest.
`chaingun_barrel_0916.py` builds the barrels; `chaingun_icons_0916.py` seats them in the badges.
Probe 66/0. `docs/CHAINGUN_ICONS_0916.md` §4.

## 0916 - "generate it by scratch": when compositing is the wrong process

Mike, on the chaingun icons built by dropping a generated barrel into another weapon's badge: *"you
have to generate those chaingun icons by scratch, they look clearly edited."* He was right, and the
tell was in the process, not the picture: **four separate cuts at "find the badge's interior" and two
at "protect the tier tag"**. That much machinery to make one picture sit inside another is the job
telling you it is the wrong job.

**Generated COMPLETE instead** - frame, field, barrel and the Roman-numeral plate, one job per tier -
with three authored badges UPLOADED as a style reference asset, so the segmented ring and the tag
come back in the family's own language instead of being described in words and hoped for. Two
variations per tier, 120 credits, and the composite path is left on disk for its lessons.
⚠ **THE NUMERALS CAME BACK CORRECT AND THAT IS NOT GUARANTEED** - generated text usually is not.
Each tier was RENDERED AND READ before selection; one rejected variation had a gold V on a red frame.
⚠ **AND THE 0905 PALETTE-LOCK RULE DID NOT APPLY HERE, WHICH IS ALSO A MEASUREMENT.** That rule was
written against a boss plate whose authored counterpart is 61 colours. These badges are rich
anti-aliased art: `icebreath_3` is **6,329** opaque colours, `mg_5` 4,775, `thermoshock_3` 2,875, and
the generated ones land at 4,600-5,600 - INSIDE the family's range. Snapping would only flatten them.
Measure the family before applying a rule written for a different one.
⚠ `size_behavior` is still a hint: 112 was requested and 100, 106 and 200 came back. Scale to the
family's HEIGHT and keep the aspect - one tier was re-picked because it returned wider than its
siblings and would have drawn out of family.
`chaingun_badges_0916.py`. Probe 66/0, suite 4,627 ok / 57 fail, no new names.

## 0916 - ACH-02: the awards gallery, the unlock toast, and a dispatch that could have quit the game

The achievement registry has been complete since 0915 - 66 definitions, awards, points, persistence,
Steam keys - and **NOTHING DREW ANY OF IT**. `achievementUnlock` set a variable and dispatched a
`bof-achievement` window event that nothing listened to: a player could earn 1,630 points and never
be told once. A system that is fully built and has no surface is indistinguishable from one that
does not exist.

⚠ **THE TITLE DISPATCH WAS `if(m===0) .. else { tryExit(); }`** - index equality with a fallback -
so INSERTING a row before CREDITS would have repointed every row below it and made one of them QUIT
THE GAME. It is keyed by the label now, and an unrecognised row does nothing. `TITLE_ITEMS` and
`MENU_KEYS` were already one measured layout (0916), so a seventh button needed no geometry change.
⚠ **THE TOAST IS A QUEUE, NOT A SLOT** - a stage clear can award SEVEN at once (0915 measured it),
and one slot shows the last and silently drops six. It is drawn AFTER `drawScene` from the loop's one
call, so it appears over any screen and cannot be painted over by the screen that earned it.
⚠ **AND ITS MOTION CANNOT BE MEASURED AS LIT PIXELS IN A BAND**: the title screen fills the bottom
band with its own art, so "the topmost lit row" is 0 on every frame whatever the toast does - the
first cut of the probe reported no movement on a build where it moves its full height. Trap the
PANEL BLIT and read its destination y (502 -> 478).
⚠ **THE ACHIEVEMENT STORE IS localStorage AND PERSISTS** - a probe arm must clear it or the second
run measures a build where everything is already unlocked and nothing can fire.
⚠ **AND THE GENERATED BUTTON WAS REJECTED BY THE SCREENSHOT, NOT BY A CHECK.** A clean plate with
gold lettering and nothing else read as a flat bar beside neighbours that each carry an emblem panel
and an inset scene. Ask for the COMPOSITION, not just the subject and the style.
Two assertions failed and were REPOINTED: `HELP is the fourth title button` pinned the menu's COUNT
while claiming only HELP's position, and my own pin matched the COMMENT explaining its own fix
(section 47, self-inflicted - strip comments in every toString() assertion).
`probe_awards_0916.py` 22/0. Suite 4,647 ok / 57 fail, no new names. `docs/AWARDS_0916.md`, §364.

## 0916 - the title buttons are one generated sheet, and "too large" was an ASPECT

Mike: *"Regenerate all my other buttons here to match the current style of Bullets of Fury and
proper reference of ships and pilots please. The help button also is too large compared to the
rest."*

⚠⚠ **NOTHING ABOUT `btn_help` WAS BIG - IT WAS THE WRONG SHAPE, AND NO SIZE CHANGE COULD HAVE FIXED
IT.** `titleMenuLayout` measures ONE width for the whole menu and takes each row's height from its
own plate (`h = w * naturalHeight/naturalWidth`). Measured: the authored bars are 1090x222-233, i.e.
**4.68-4.91:1**, and `btn_help` is **446x112 = 3.98:1** - 19% squatter, so at the menu's common
width it drew **~23% taller** than every bar around it. A plate with the family's aspect is the only
fix, which means regenerating the family.
⚠ **AND THE ACHIEVEMENTS BAR WAS ABOUT TO BE THE SAME BUG ONE BUTTON OVER.** It was generated alone
for ACH-02 at 5.17; a six-bar replacement came back at 6.11-6.27, which would have made the newest
button the odd one out. Seven bars cut from ONE job share an aspect by construction: **5.739-5.925,
a 0.186 spread** on the live canvas, against the shipped family's 0.93.

⚠ **THE BETTER-LOOKING SHEET COULD NOT BE CUT, AND MY OWN PROOF RENDER HID THAT.** Of two correctly
lettered candidates, the one with the richer scenes had **9,423 alpha-0 px of 262,144 and ONE
connected island** - its background was never cut out, so the bars are joined by painted backdrop.
The other has 82,024 and seven clean row gutters. The `--check` card composites each cut onto a dark
background, which is right for colour (0906v) and **cannot show you that a plate has no alpha**; the
alpha histogram answered in one line. The shipped sheet's scenes turn out to run the game's own
stage order anyway - jungle and hangar, volcano, ice, circuitry, trophy, neon city, burning runway.

⚠ **THEY SHIP UNDER `btn_<name>_0916`.** `btn_newgame` and friends are ATLAS CELLS and cells are
checked BEFORE the loose-file cache (0912m), so a loose file under the same key is silently ignored
and the title goes on drawing the old plates with nothing failing. Registered in the CODE-OWNED
`XART._src` block; the atlas rows stay for `CAMP_PAUSE_BTN` and `CAMPHUB_ITEMS`, which draw their own.

⚠ **0912a's "FOUR PLACES KNEW THE TITLE MENU WAS FIVE LONG" WAS ONE PLACE SHORT.** The pre-decode
fallback's icon list was an inline SIX-entry array against a seven-row menu, so **EXIT GAME drew
with `icon` undefined** - it is `TITLE_ICONS` now, asserted the same length as `TITLE_ITEMS`. And
the gate above it read `XART.rdy('btn_newgame')`, a written-out key: with the menu repointed that
tests a plate the title no longer draws, so it is true for ever and the fallback can never run. It
reads `MENU_KEYS[0]`.

⚠ **THE PROBE FAILED THREE ASSERTIONS ON ITS FIRST RUN AND THE GAME WAS RIGHT BOTH TIMES.** It
stepped TWO frames and measured row pitch across the lot, so the wrap from the last row of one frame
to the first row of the next came out as **-288px** - a row apparently flying off the top of a menu
that is fine. And it asserted "every row draws at one measured box", which the layout does not
claim: it fixes the WIDTH and gives each plate its own height, so the honest quantity - and the one
Mike was actually looking at - is **not stretched**, max-minus-min 1.38px across the seven.

Two assertions repointed rather than worked around: `probe_help_0912a.py` pinned the whole six-row
menu while claiming only *"HELP is the fourth title button"*, so ACHIEVEMENTS failed it on a build
where HELP is exactly where it belongs; and `test_awards_0916.cjs`'s registration pin now names
`title_0916/`.

Seen in the proof and NOT fixed: the in-canvas control hint row draws the D-pad glyph over its own
label, so MENU reads as **MEWII** (the strip below the canvas is correct). That is the 0914 control
hints work, and which of the two moves is Mike's call.

`probe_title_0916.py` 16/0, 0 page or console errors - seven plates decoded, seven blitted in
MENU_KEYS order identified by KEY, pitch 48.0 x6 exactly even, 0 rows overlapping - **with a
busted arm on the fallback**, which no green run had ever reached: `MENU_KEYS[0]` repointed at an
unregistered key draws all seven rows with icons, and reports `EXIT GAME -> <undefined>` on the
code this replaces. ⚠ That arm first sat AFTER the probe navigated away, so `drawMenuButtons`
never ran and it read 0 rows - indistinguishable from a broken fallback. **Its CONTROL is what
said otherwise** (0 blits with the key restored = the title is not being drawn at all).
`docs/TITLE_BUTTONS_0916.md`, `docs/qa/title_buttons_0916.json`, suite section 365.
Suite **4,656 ok / 57 fail** against a clean worktree at `9f64e731`'s 4,647 / 57 - +9, exactly
section 365, with IDENTICAL failure names.
⚠ **AND THE SAND-TANK FIXTURE WAS CHASED RATHER THAN WAVED AWAY AS "THE KNOWN FLAKE", BECAUSE
THE EVIDENCE DID NOT SUPPORT THAT.** It passed on the baseline and failed on my tree TWICE - which
is what a regression looks like. What settled it: `git diff assets/game.js` touches **zero** lines
matching `random|spawn|wave|enemies|mapScroll`; the fixture records only `enemies.slice(-4)[0]` per
`waveIdx` increment off an UNSEEDED plan, so which unit it sees is spawn-order dependent (its own
passes print 2302 then 2296); and **a THIRD baseline run, with nothing changed, failed it**.
Measured this session: baseline 2 pass / 1 fail, mine 0 pass / 3 fail over five full runs. **A 2-2
split is not evidence either way** - the third run is what made it evidence.

## 0916 - the marquee lights, and a partial hue rotation is a DIFFERENT COLOUR

Mike: *"in each marquee, the lights should be palette swapped to different colors on the left and
right sides of the button ... You also palette swap the text in each button to match the color of
the lights. Options may need another generation as Ice has nothing to do with Options."*

Green / orange / blue / pink / red / black / white, lamps AND lettering, plus the CREDITS star.

⚠⚠ **A LINEAR SATURATION WEIGHT GAVE MID-TONES THE WRONG HUE, AND ONLY THE RENDER SAW IT.** Rotating
by `dh * s` sends a pale gold highlight at s=0.30 only 30% of the way: aiming HELP's lettering at
pink (+0.79) landed those pixels on **0.36, which is GREEN**, and the word came out violet.
ACHIEVEMENTS came out magenta the same way. **A partial hue rotation is not a paler version of the
target - it is a different colour**, which is the one thing a weight must never do. The weight was
there for a good reason (grey bezel metal must not gain colour) and it was applied to the wrong
thing: text rotates WHOLE, the lamp uses a sharpened ramp. Every number in the build was green
before and after; the picture is what separated them.

⚠ **NEITHER MASK IS A THRESHOLD, BECAUSE NEITHER COULD BE.** The bezel's saturation histogram has
**no empty band** - 716-986 px of grey metal in bin 0, 575-748 px of lit tube in bin 9, and 150-270
px in every bin between - so the lamps are bounded GEOMETRICALLY (the lit box inside each end's
bezel). And a gold colour mask for the lettering swallowed the sunset SKY on NEW GAME (1,692 px),
the trophy and medals on ACHIEVEMENTS, the star on CREDITS and the fire on EXIT GAME. What separates
a word from a painted scene is that **every glyph sits on the SAME TWO ROWS**: letters land at
y0 22-23 / y1 44-45 on all seven plates, against the sky at y11-48, the medal y32-52, the trophy
y20-39, the star y14-48, the fire y34-51. The band is the MEDIAN of the letter-sized components, so
a regenerated plate classifies itself - which the new OPTIONS plate then did, at 7 glyphs.

⚠ **BLACK AND WHITE CANNOT BE A ROTATION, AND A BLACK LAMP TAKES ITS HOUSING WITH IT.** Crushing
only the coloured pixels left the socket's lit metal at full brightness: the brightest pixel in the
bezel measured **0.47 against 0.78**, a dim tube in a bright socket, which does not read as "off" at
all. Dimming the whole box gives 0.31 against 0.71. ⚠ And the cold cast that makes the tube still
read as a tube turned the STAR and the LETTERING **plum** - a violet star is not "Star to Black", so
the cast is the lamp's only and those are crushed neutral. ⚠ The star also came out black down the
left and gold down the right, because its own bevel splits it into two components (n=174 at x27-45,
n=51 at x46-61) and I took "the tall one"; the third component in that panel, n=88 at x6-11, is the
LAMP, gold like everything else, excluded by geometry rather than by a size rule that needs retuning.

⚠⚠ **OPTIONS: A SINGLE-BAR GENERATION CANNOT MATCH THE FAMILY, AND SHIPPING ONE WOULD HAVE
REINTRODUCED THE EXACT BUG HE REPORTED LAST DROP.** Three good console scenes came back at **4.58,
4.17 and 11.67** against a family at 5.74-5.93 - and `titleMenuLayout` draws every row at one width
and takes height from the plate, so a 4.58 bar draws **27% taller** than its neighbours, which is
`btn_help` all over again one drop later. **The lever is the BAR COUNT, not the prompt**: three bars
in a square canvas come back at 3.56-4.46, seven bars give ~5.8, because the bars divide the canvas.
Regenerating the SEVEN-bar sheet with only the OPTIONS scene changed returned 396x69 / 397x69 /
397x68 / 397x67 - the shipped family's dimensions exactly - and only that one bar was taken. Family
spread 0.254. The ice plate is kept as `btn_options.ice.png`.

⚠ **AND THE PROBE FAILED FOUR ASSERTIONS ON A CORRECT BUILD BY ASKING THE WRONG QUESTION.** It
sampled "saturated bright pixels in the bezel" - but CREDITS is Neon Black and EXIT GAME is White
Light, so neither lamp HAS saturation: the sample came back EMPTY and it printed value **-1.000**,
which reads as "the lamp is gone" rather than "that metric cannot see this". The 431 and 553
"letter" pixels it did find on those two were the CITY LIGHTS and the RUNWAY FIRE, in the same band
and never meant to change. It diffs the live plate against the un-recoloured source on disk now, so
the mask is exactly what the builder touched, the scene cannot contaminate it, and a colourless lamp
is still findable. **A metric that returns empty is not a measurement of zero.**

The recoloured plates ship as `btn_<name>_lit.png` and the keys point there; the sheet's own cuts
stay un-recoloured so the builder always re-runs from a clean source (0907u: a script that consumes
its own output is not idempotent). Palette counts 0.84-1.05 - the two below 1.0 are the black and
the white, which collapse chroma by definition.

⚠ **AND THEN CREDITS BECAME NEON BROWN** (*"make credits neon brown instead with the star, text
and light"*), which is a harder colour than it sounds. **BROWN IS NOT ITS OWN HUE - IT IS DARK
ORANGE - AND THESE LAMPS WERE ALREADY AMBER**: the plates measure 0.100 against a brown target of
0.072, a rotation of 0.028, i.e. nothing. Hue alone leaves the bar as generated with every number
still green; the LUMINANCE is what makes brown read as brown.
⚠ **AND THE WEIGHTED DROP ALONE LEFT THE TUBE LOOKING GOLD.** The saturation weight spares
low-saturation pixels on purpose - that is what keeps the grey bezel grey - but a neon tube's
**white-hot core is low-saturation too**, so it kept nearly all its brightness: brightest lamp
pixels went 1.00 -> only **0.58-0.74** and the lamp still read amber at a glance while the medians
said it had moved. A brown lamp has no white-hot core to protect, so an unconditional dim brings
the whole tube down: **0.33 against 0.73**, lettering 0.46 against the gold's 0.79.
⚠ **AND A HUE ASSERTION HERE WOULD HAVE BEEN VACUOUS.** Measured absolutely - which is how this
probe's first cut worked - `|hue - 0.072| < 0.055` **passes on the untouched plate**. The diff mask
stops that by construction, and the luminance drop is what carries the assertion. The black build's
legibility worry is moot: brown reads far better on the night city, and the palette ratio went 0.84
-> 0.99.

`probe_title_0916.py` **40/0**, 0 errors, every colour read off the canvas the game serves. Suite
**4,658 ok / 56 fail** against a clean worktree at `9f64e731`'s 4,647 / 56 - the failure sets are
IDENTICAL. ⚠ The band is **56-57 on BOTH trees**, and over eight runs this session the extra name
was always one of two order-dependent fixtures and never both - the stage-1 sand tanks, and "a
second lance may destroy the wounded 3-drone column", which runs 200 frames of live `updatePlay`.
The baseline reproduces the first with zero code changes.
`docs/TITLE_LIGHTS_0916.md`, `docs/qa/title_lights_0916.json`, suite section 365.

## 0916 - the achievement tabs, and a filter that was right about data that was wrong

Mike: *"allow me to have a tab system and filter system to view our achievements by type, enemy,
player, completion etc."* Five tabs - ALL / TYPE / ENEMY / PILOT / STATUS - LEFT/RIGHT between them,
FIRE to cycle the value inside one.

⚠ **EVERY TAB'S VALUES ARE DERIVED FROM THE ROWS, NEVER HAND-LISTED.** This file's own history is the
argument: `_selfPat`, the edge-pin exemption list and the enemy-separation list were each a
hand-written list that went stale the moment something new arrived, and each cost a drop. Deriving
means a family added later appears in TYPE on its own, and a family with no rows cannot appear at
all. The suite asserts the stronger direction too: no family present in `achievementList()` may be
missing from the tab.

⚠ **"ENEMY" IS THE ENCOUNTER AXIS, NOT EVERY ROW THAT CARRIES A STAGE.** Clearing stage 4 without
dying is about the STAGE; beating its boss on Furious is about the BOSS. Offering every row with a
`stage` field would have made ENEMY a second copy of STAGE CLEAR.

⚠ **AND THE FOUR STAGE-1 SPEED AWARDS HAD NO `stage` FIELD AT ALL.** `stage1_boss_under_60` and its
three siblings say "Stage 1" in their ids AND their titles, and their definitions carried only
`{family, role, seconds}` - so the ENEMY tab showed stage 1 its two boss_difficulty rows and none of
its four speed rows. **The filter was right and the data was short a field.** Found by reading the
probe's own printed numbers; nothing failed, because the tab did exactly what it was written to do.

⚠⚠ **"BY PLAYER" NEEDED A FIX IN THE GRANT PATH, NOT IN THE FILTER: 60 OF THE 66 GRANTS NEVER
RECORDED WHO WAS FLYING.** The only pilot anywhere in this system was the `pilot` field on the NINE
campaign-clear DEFINITIONS. `achievementRunComplete` already put `pilot` in its unlock meta, but
`achievementStageComplete`, `achievementEncounterDefeat` and `achievementWeaponMax` built their meta
inline with mode/difficulty/stage only - so a PILOT tab over that data could only ever have shown one
row per pilot, and it would have looked like a working filter. `achievementMeta(extra)` is the single
funnel now (pilot, the co-op second seat, mode, difficulty) and all three go through it, so a grant
added later carries it for free. ⚠ **It cannot rewrite history**: unlocks already in a player's
localStorage have no pilot, so a pre-0916 save shows PILOT its campaign-clear rows and nothing else.
That is the stored data, not the filter, and the tab does not pretend otherwise.

⚠ **THE LOAD-BEARING PROBE ASSERTION IS THAT ONE PRESS MOVES EXACTLY ONE TAB.** `Input.menuLeft` and
`menuRight` CONSUME their tap, and this file already records the worked example of getting it wrong
(`d = menuLeft() ? -1 : 1` is always +1, because the second call was eaten by the first). **A probe
that only checked "the tab changed" would pass on that bug**, so it checks `start+1` exactly and that
LEFT comes straight back.

Two more the design had to get right: the header counts the FILTERED set (a "0 OF 66" over four rows
is a lie about what is on screen - the POINTS stay the profile total, because that is a score and not
a count), and an empty filter says NOTHING HERE YET rather than drawing a blank panel, which reads as
broken.

`probe_awards_0916.py` **38/0**, 0 errors, real key taps. Suite **4,669 ok / 56 fail** against a clean
worktree at `9f64e731`'s 4,647 / 56 - failure set IDENTICAL. `docs/ACH_TABS_0916.md`,
`docs/qa/ach_tabs_0916.json`, section 364.

**Still open on the ACH brief:** the Furious Points VAULT (dev videos, interviews, BOF2 sneak peeks),
Bunny mode for Falva, Bombshell mode for Lizzie, and INSANITY - the fifth difficulty, invisible and
unselectable until bought with points, with its own generated button.

## 0916 - Furious Points, INSANITY, and three tables that would have made it the EASIEST setting

Mike's ACH brief: the *"Furious"* points currency, and *"Insanity - a 5th difficulty and 5th
difficulty button you should generate. it will not show up unless you unlock it via achievement
points, so its an invisible button you cant even select until this condition is met."*

⚠⚠ **THREE HAND-WRITTEN PER-DIFFICULTY TABLES HAD NO INSANITY ROW, AND ALL THREE FALL BACK TO
NORMAL.** `FODDER_DIFF` is read as `FODDER_DIFF[k] || 1`; `DRONE_TELL` and `DRONE_RECOVER` fall back
to `.normal` BY NAME. So the hardest difficulty in the game would have shipped with **softer fodder
than HARD** (1.0 against 1.15, against FURIOUS's 1.60) and **longer warnings than HARD** (0.55s tell
against 0.46s). Nothing throws, nothing logs, the run just plays wrong. `achievementNormalOrHigher`
was the same shape - a hand-written list of "the hard ones" - so an INSANITY run would have earned
**no stage award at all**. ⚠ **And the boss grant was an EQUALITY ladder** (`diffKey==='furious'`),
so an INSANITY boss kill granted **nothing**: harder than Furious and worth less than Easy. Ranked
now (`difficultyRank`). **The durable fix is not that I remembered** - section 366 asserts EVERY key
in `DIFFS` has a row in EVERY per-difficulty table (`FODDER_DIFF`, `DRONE_TELL`, `DRONE_RECOVER`,
`ARCADE_STOCK`, `DIFF_META`), so the next difficulty cannot be half-added. Found by a grep while
chasing something else; nothing failed.

⚠ **`DIFF_KEYS` / `DIFF_IMG` / `DIFF_DESC` WERE THREE PARALLEL ARRAYS** and are one keyed
`DIFF_META` now - the lesson the title menu taught hours earlier, where a six-entry icon list against
a seven-row menu left EXIT GAME drawing with `icon` undefined.

⚠ **WHAT HAS BEEN SPENT IS DERIVED FROM WHAT IS OWNED, NEVER STORED AS A COUNTER.** Two numbers
describing one fact drift apart the moment anything writes one without the other - an interrupted
save, an item removed from the shop later, a hand-edited profile - and then the balance is wrong for
ever with nothing to check it against. Each purchase also records **the price it actually paid**, so
re-pricing an item cannot retroactively change an existing player's balance. `furiousBuy` returns a
WORD (`ok`/`owned`/`poor`/`unknown`), not a boolean, because the screen has to say which happened.
⚠ **`owned` WAS ADDED WITHOUT BUMPING `ACHIEVEMENT_STORE_VERSION`, DELIBERATELY:**
`achievementNormalize` returns an EMPTY store on a version mismatch, so bumping it to make room for a
new field would have **silently deleted every achievement every existing player has earned**.

⚠ **"YOU CANNOT SELECT IT" IS THREE CLAIMS, NOT ONE** - the cursor, the mouse hit test, and the
function that turns the cursor index into a key. INSANITY is simply not in the list the screen walks
(`diffList()`), and all four sites read that one list, so one fact closes three doors instead of
three guards that each have to remember. The probe drives all three, including forcing the index past
the last row and reading what `pickDiff` assigns (it gets FURIOUS).

⚠ **THE BUTTON HAD TO BE GENERATED AS A STACK OF THREE.** Asked for one bar it came back at
**7.7-8.2:1** against a family that runs 3.49-4.32, and the difficulty screen draws every row at one
WIDTH - a thin plate is a thin button. Three bars dividing a square canvas land at 3.40-3.55 by
construction. Same lever the OPTIONS bar needed the same day: **it is the bar COUNT that sets the
aspect, not the prompt.** ⚠ Its steel also came back **twice as bright as the family's** - grey
median 0.443 against 0.208-0.263, p90 0.992 against 0.62-0.78 - darkened x0.62 on the
low-saturation pixels only, so the violet lamps and lettering are untouched.

⚠ **AND THE SCREENSHOT FOUND TWO THINGS 24 GREEN ASSERTIONS DID NOT.** The rules line
`NO CONTINUES / NOTHING HELD BACK` was wider than the viewport at its fixed 15px, so it drew centred
with its first six characters **off the left edge**: `TINUES / NOTHING HELD BACK`. Shorter string AND
`stageFitH` now, so the next long one cannot repeat it. The plate's brightness was the other.
⚠ **The probe's own first run reported a bug that did not exist** - it read `DIFF` immediately after
`pickDiff` and printed *lives 4 / continues -1 / name NORMAL*, i.e. "picking INSANITY plays Normal".
`pickDiff` sets `diffKey`; **`DIFF` is assigned when the RUN starts**, at two other call sites.

`probe_insanity_0916.py` **24/0**, 0 errors, asserted on the BALANCE rather than on what `furiousBuy`
returned. Suite **4,685 ok / 57 fail**, section 366 17/17, no new failure names (the one over the
baseline's best run is the documented sand-tank fixture, which the baseline reproduces unmodified).
`docs/FURIOUS_POINTS_INSANITY_0916.md`, `docs/qa/furious_points_insanity_0916.json`.

**Still open:** BUNNY (Falva) and BOMBSHELL (Lizzie) have shop rows at 600 and buy correctly - what
they lack is the costume ART. The VAULT of dev media, and a SCREEN to spend points on: today a
purchase can only be made from code.

⚠ **AND THEN MIKE PICKED A DIFFERENT PLATE AND ASKED FOR THE WHOLE LADDER TO MATCH IT** - *"I LOVE
that Insanity Logo. Can you also remake our other difficulty options ... Faces that go from Normal to
Under Pressure to Furious to Insanity's Death ... use this one for Insanity btw."* One pilot, five
states: calm -> composed -> gritted -> enraged -> skull, keeping the family's green/blue/orange/red/
violet code. **His pick's steel measures grey median 0.824 against the old plates' 0.208-0.263, and
it ships UNMODIFIED.** Darkening my own earlier pick to match the old family was right while INSANITY
was one new plate joining four; it is wrong once he approves that look and asks for the other four to
be remade in its image - the FAMILY moves, not the plate. All five now ship as loose files under
`diff_<key>_0916`, because `diff_easy`..`diff_furious` are CELLS and a cell beats the loose-file
cache. Aspects 4.17-4.27 plus INSANITY's 3.43, a 0.84 spread - what the shipped family already had.
⚠ **A FOUR-BAR REQUEST SAYING "LEAVE MARGIN AT THE SIDES" COLLAPSED THE CROP TO 46x46 AND 94x94**,
unusable at a 210px draw; dropping that clause and reusing the phrasing that had worked gave 196 and
200.
⚠⚠ **AND THAT FIRST CUT WAS ONE PLATE RECOLOURED FOUR TIMES, WHICH IS EXACTLY WHAT MIKE CAUGHT:**
*"they should all be different styling in representation off their difficulty much like Insanity is.
Including faces."* All four shared a frame, a dark panel and a pose - only the hue and the eyebrows
moved - while INSANITY was the only one whose MATERIAL said what it was. **Asking for one construction
with per-bar colours gets you a colour swap; asking for a shared SKELETON and per-bar MATERIALS gets
you a family.** The skeleton is the riveted frame, the square emblem panel, a lamp slot at each end
and one word; everything else is per-difficulty - chrome and clear sky, olive drab with a radar
sweep, hazard-striped gunmetal gouged and sparking, then a half-molten frame over lava.
⚠ **AND THEN HE CAST THEM WITH OUR OWN PILOTS** - *"use Falva for the Easy person, use Freezer
for the Normal Person, Use Axel for the Hard Person and Use Cole in the Furious way ... based on our
pilots faces you should snippet and use as references."* The faces are the pilots' OWN authored
portraits, cut out of `port_<pilot>_<emotion>`, assembled into a strip and uploaded as the
generation reference. **Rendering all seven emotions for all four pilots FIRST is what cast them**:
Axel's `crash` reads as RATTLED, where his `anger` would have doubled Cole's roar one row up, and
Falva's `laugh` is the only one of hers that reads at emblem size.
⚠ **AND "NOT CUT OFF" WAS A PANEL PROBLEM AS WELL AS A PORTRAIT ONE.** Mike: *"ensure all
avatars face to the right ... We need an actual face view of Freezer not cut off, and Axel should be
grinning."* The reference crop had taken 62% of the portrait's height - which already lost Freezer's
jaw - and then the generation cropped what it was given, so **both ends had to move**: the strip now
takes 70% from the very top AND the prompt demands the whole skull inside the panel with margin on
four sides. Of three candidate sheets the one that shipped is the only one whose four heads are ALL
complete and centred; the other two clip at the right edge, which is the exact fault being fixed.
Axel moved `crash` -> `smile` for the grin, and Cole is crossed with a demonic berserker (eyes as
solid orange-white furnaces, scorched skin, smoke) while staying recognisably Cole.
⚠ **THE FAMILY'S ASPECT SPREAD IS NOW 1.10** (4.40-4.53 against INSANITY's 3.43), so INSANITY draws
~32% taller than HARD at the same width. That is the defect this whole ladder started from, tolerated
here because the plate is Mike's own pick and he has kept it twice - **flagged with the number every
time rather than quietly accepted.** Suite **4,687 ok / 57 fail**, no new failure names.

## 0916ab - the space stages were ONE shadowBlur, and it was the player's own laser

Mike's brief was "profile why the two SPACE stages are dramatically slower than every other stage".
They were - stage 9 ordinary play 1.1 fps against stage 3's 56.5 - and **the space rendering path
had nothing to do with it**. Full writeup: `docs/SPACE_LASER_GLOW_0916.md`.

`drawBullets`' `spaceLaser` arm set `ctx.shadowBlur=7` and blitted the pulse under it, ONCE PER
ROUND ON SCREEN. Stage 9 measured **138 shadow-blurred draws a frame**; stage 1 measured about one.
spaceLaser is the player's weapon on stages 5 and 9 ONLY, which is the whole of "the space stages".
The halo is baked into a small cached plate now (`spaceLaserGlowCanvas`) and the pulse is drawn by
the same call it always was. Interleaved A/B in one session, windows with >=20 live rounds:
stage 9 **8.9 -> 59.7 fps**, stage 5 **7.8 -> 58.7**, both now sitting on the 60 cap. `drawBullets`
went **663.4 -> 10.1 ms/frame**. Suite 4,687 ok / 57 fail against a baseline built by removing only
this drop's two hunks: failure names byte-identical.

⚠⚠ **A CPU PROFILE AND A DIRECT STOPWATCH AGREED ON THE WRONG FUNCTION, AND THE MICRO-BENCHMARK
SETTLED IT.** Both charged ~82% of the frame to `A.blit` - the profile 622 ms/frame, a timing trap
around the call 229 ms per call, worst 756. That exact blit, that exact rect, out of that exact
1024x9383 master, benchmarks at **0.005 ms**. Canvas2D rasterisation is DEFERRED: calls are recorded
and flushed later, and the flush is charged to whichever call triggers it. `A.blit` was where the
bill was PAID, not where it was INCURRED. Neither a sampling profiler nor a stopwatch can see that
distinction, which is why two independent instruments agreed and both were wrong. **Force the flush
while measuring** - `ctx.getImageData(0,0,1,1)` after each draw phase, which cannot be reordered past
queued work. `_BUILD_SOURCE/probe_segments_0916.py` does that and named `drawBullets` in one run:
663 ms against `drawBG`'s 3.1, which is also how the starfield, `l5FieldDraw`, `l5RocksDraw`,
`drawS9Void` and the 0912v warp-drive layer were all exonerated in the same run.

⚠ **THE shadowBlur WRITE COUNT IS NOT THE COST.** Stage 9 wrote it 167 times a frame at 1.4 fps;
stage 1 with the laser equipped wrote it 135 times a frame at 55.6. Nearly the same count, forty
times the cost - stage 1's writes are almost all ZEROS (resets), and a shadow's price is the blur
radius and the area under it. Trace the value and the site, never the call count.

⚠ **SEQUENTIAL fps RUNS ON THIS MACHINE DRIFT AND WILL INVENT A RESULT.** The same build gave 43.5
then 34.3 fps minutes apart; the control stage ranged 34.8-56.5 across one session. Both code paths
ship (the per-round blur is the fallback when `spaceLaserGlowCanvas` returns null), so the A/B runs
INSIDE one browser session, alternating arms every 4s with the order flipped each round -
`probe_lasarab_0916.py`. ⚠ **And it excludes windows with no rounds alive**: a per-round cost reads
as free whenever the screen is empty, and the first run reported the old path at 0.7, 8.2, 8.7 and
then **60.0** fps, that last window having zero laser rounds in it.

⚠ **BAKE ONLY THE SHADOW, NOT THE SPRITE WITH IT - THE PIXEL PROBE REFUSED TWO CUTS FIRST.**
Shadow+sprite in one plate blitted at a float origin measured **163/255** worst delta (a second
resample softening the pulse's edge); with the sub-pixel phase baked in, still **39/255** (storing
the composite 8-bit premultiplied and re-compositing quantises it). Under `'lighter'` the two draws
ADD and addition is associative, so halo-then-pulse reproduces the one shadowed draw while leaving
`drawImage(lp,...)` byte-identical: **19/255**, confined to the halo and the pulse's edge column.
⚠ **And the sub-pixel phase must still be baked into the halo** (quantised to a quarter pixel) with
the blit landing on an INTEGER origin, or the halo drifts off a pulse that moves in fractional steps.
⚠ **`SPACE_LASER_GLOW_PAD` IS MEASURED, NOT A RULE OF THUMB** - the pad is pure fill rate at 138
blits a frame. `probe_halopad_0916.py` bakes each plate with a 60px pad and finds the outermost lit
pixel: the halo reaches at most **8 px**. 20 (the first guess) cost 58% more fill than 10.
⚠ **AND THE PIXEL PROBE'S TRANSPARENT-DESTINATION ROW READS 255/255 AND IS AN ARTEFACT** -
`getImageData` returns UNPREMULTIPLIED colour, so a one-unit alpha difference in the faintest fringe
reconstructs as a 255-unit colour difference. The game never draws the playfield onto nothing; score
opaque destinations separately or the change looks twenty times worse than it is.

⚠ **`window.ASSETS` IS UNDEFINED WHILE BARE `ASSETS` WORKS** - a module-scope `const` is in the
global LEXICAL environment, not on `window`. Same trap this file already records for `Snd`/`Snd.TAME`.
The first trap on `A.blit` installed nothing and reported it silently.
⚠ **`ctx.drawImage` IS WRAPPED TWICE (0724dq, 0724dr) AND BOTH WRAPPERS ARE game.js FRAMES**, so the
nearest-game.js-ancestor of every blit in the game is a wrapper and a profile ranks `ctx.drawImage`
at 70% while naming nobody. Walk through them.
⚠ **`scratchpad/miniprof.py`, which this file names as the profiling route, IS GONE** - scratchpad/
is gitignored, so it never survived its own session. Rebuilt as `_BUILD_SOURCE/profile_space_0916.py`
and committed.

**Open:** `drawBullets` is still the largest single segment at 10.1 ms/frame and the other **237**
`shadowBlur` sites are unexamined; a stage with a different weapon mix could have its own. And the
absolute numbers are software rasterisation - a GPU machine never saw 1.4 fps, so it is the RATIO
that transfers, not the milliseconds.

## 0916 - the FURIOUS VAULT, and a system with no surface

⚠⚠ **THE LEDGER, THE PRICES AND THE INSANITY UNLOCK WERE ALL PROVABLY CORRECT AND A REAL PLAYER
COULD REACH NONE OF THEM**, because `furiousBuy` had no caller outside code. **A system with no
surface is indistinguishable from one that was never built** - the same hole ACH-02 found in the
achievement registry, where 66 awards with full persistence drew nothing. `GS.VAULT` is that
surface: every catalogue row, the balance in the sub-header, the price shown only on rows that can
actually be paid for. Reached from the gallery on its OWN button (CHARGE), because CONFIRM already
cycles the filter there and one button doing two jobs is a shape this file keeps being bitten by.

⚠ **A ROW THAT CANNOT DELIVER IS REFUSED BEFORE THE POINTS ARE CHECKED.** The four vault rows
(the making-of, the interview, the BOF2 peek, the other ColeForge games) carry `media:null` and the
two costumes carry `pending`, so `furiousBuy` returns `pending` and the screen prints what the row
is waiting for. Selling a video that does not exist leaves the player out the points with nothing
to show, and the refund path is exactly the bookkeeping the DERIVED balance exists to avoid. Each
row becomes buyable by filling one field. And every refusal has its OWN words - `NEED 2000 MORE
FURIOUS PTS` names the shortfall - because "it did not work" is the least useful thing a shop can
say.

⚠ **TWO FAULTS THE SCREENSHOT FOUND WITH 36 ASSERTIONS GREEN.** The status line was drawn at
`VH-34`, where the **achievement toast** - a 200x54 card pinned to the lower-left corner since
ACH-02 - sat straight on top of it, so the words explaining a refusal were invisible; it takes the
sub-header now, where neither the toast nor the hint row can reach it. And the rows read
`AWAITING MIKE'S FOOTAGE`, hitting the 0912b defect this file already records - **this face has no
usable apostrophe at UI size**, `LIZZIE'S` renders as `LIZZIE,S`. Reworded without one.

`probe_insanity_0916.py` **36/0**, including a purchase made entirely through the UI with a real
key press: refused while poor with the shortfall named, refused on a pending row with the balance
untouched, then bought - the points leaving and INSANITY appearing on the difficulty screen as a
result. Suite **4,695 ok / 57 fail**, section 366 27/27, no new failure names.

## 0917 - infusions: the element rides the round, and one hook fires it

Mike's overnight brief: elemental combinations on the orbs, lasers, missiles and pellet weapons, off on stages 5 and 9. `INFUSIONS` (fire/ice/lightning/prism/toxic/kinetic/water/dark) layers an element on whatever CARRIER is held - it is not a weapon slot. Stamped once as `b._inf` the first frame the round is live, fired from ONE hook in `_hitEnemyCore` where `_dmgBullet` already names the round. Three levels; level 3 is the NAMED combination (FIREBURST, GLACIAL STRIKE, GODS WRATH, PRISM WAVE, ERADICATION, SONIC WAVE, GEYSER, VOID). Death clears it with the gun. Water opens on `laserMistIsUnlocked`, dark on `run.ngplus`. `docs/INFUSIONS_0917.md`, section 367, `probe_infusion_0917.py` 31/0.
- **EVERY EFFECT REUSES A MECHANISM THE GAME ALREADY HAD** - fire is `dkBurnTick`'s `_burn`, ice stacks `_frozen`, lightning IS `chainZap`. A second burn beside the first is the 0810q two-flags-one-name bug.
- **THE ON-HIT HOOK MUST NOT RE-ENTER ITSELF.** `chainZap` calls `hitEnemy` while `_dmgBullet` is still the infused round; without `_infBusy` a lightning hit arcs, the arc hits, the hit arcs again. Guarded, released in `finally`.
- **PRISM SHARDS SPAWNED AT THE TARGET WERE EATEN BY IT THE SAME FRAME** - the probe counted ZERO shards on a build pushing five. They start past the target along the round's heading now, stamped `_inf:null` so they never split again.
- **THREE PROBE FAULTS, ALL MINE:** the target drones were SHOOTING the pilot, so the pickup test ran on a corpse and the death test passed on an infusion never granted (`shoots=false`, `player.dead=false`); a 12-frame window for a round that arrives on frame ~12; and demanding every `p87Body` call be fire when the MUZZLE FLASH legitimately draws through it with none.
- **WARM THE BOLT ART AT GRANT.** `XART.rdy` is false on its first call, so the first god's wrath of a run drew sixteen bolts through the thin fallback. The synchronous probe still cannot decode it; the proof shows the white-out and the struck hostiles.
- **A VARIATION CAN BAKE THE PROMPT'S OWN WORDS INTO THE ART** (k1: `FLAME`, `ICE CRYSTAL`) - the 0916 medal-sheet trap again. Read before slicing.
- **ARCADE KILL POINTS** (`killFeedback`): `+N` floaters through `stageText`, pop then settle, hotter colour and BIG at 1000+; `probe_killpoints_0917.py` 10/0. ENG-05 means a 9999 hit does not kill a fresh hull - a probe kill is two hits BY DESIGN.

## 0917 - NEW GAME +, the other carriers, CHROMIUM

**NEW GAME +** is the sixth mode row: the CAMPAIGN structure with `run.ngplus` set, and that flag is read by `infusionGateOpen('dark')` and nothing else. Unlocked by the final-clear signal BOSS RUSH uses, but PLAYABLE (`BONUS_MODE_PLAYABLE.ngplus`). `docs/NGPLUS_0917.md`, section 368, `probe_ngplus_0917.py` 15/0.
- **HIDDEN, NOT LOCKED, AND THAT IS ONE LIST.** `modeList()` is read by the cursor, the draw loop and the mouse hit test; a hidden row is absent from all three at once (the INSANITY / `diffList()` shape). Assigned on EVERY branch of the confirm like `coopOn`, cleared by a password start, carried by the campaign save.
- **SIX ROWS DO NOT FIT AT THE FIVE-ROW PITCH.** The mode plates run 3.37-5.23 in aspect, so a literal pitch either overlaps the tall ones or spills under the hint bar (first cut: last plate bottom at 518 on a 512 field). `modeRows()` lays them out from their OWN heights and the WIDTH gives when the stack cannot fit, never the gaps. Five rows keep the 0915 literal layout.
- **107 SWALLOWED DRAW ERRORS ON A 14/15 GREEN RUN.** The mouse hit test still read `gap` after the draw stopped declaring it - a ReferenceError inside the state draw's try/catch, invisible to every assertion. The probe's error COUNT caught it; nothing else could.
- Two 0915 pins repointed, not worked around: the mode-order string is a PREFIX now, and the crop pin names the two 0915 placeholder rows instead of "everything after CO-OP".
- **A BRIGHTNESS THRESHOLD CANNOT CROP A DARK FRAME** - it cut the plate's gunmetal rails off as "background". Crop by difference from the plate's own corner colour.

**Carriers and CHROMIUM** (`docs/INFUSIONS_0917.md` §7): the beam and missiles wear the element through `xartPalette`; ⚠ **the beam is ONE object reused across shots**, so a once-only stamp left it wearing its first element - restamped per frame. CHROMIUM (`chromeMirror`) turns enemy rounds near the impact into the player's own; L3 MIRROR SHELL turns the screen on a kill; shards wear `_inf:'chrome'` and carry `_mirror` so they never mirror again. Soaked targets killed by fire/lightning raise that element's geyser. Probes 7/0 and 10/0.

## 0917 - enemy AI: the evade and the denial, both per difficulty, both leaving NORMAL alone

`EVADE_DIFF` gives ordinary air units the incoming-fire read the droids and aces already had (`enemyEvadeTick`, from the one enemy loop); `BOSS_DENY_DIFF` makes the ship-boss denial patterns pick AGAINST the player's lane (`bossDenies()` / `playerLane(n)` in `shipBossAttack`: ember doorway opposite, lance safe lane never the player's, siege bank on the player's half). Both tables are zero on EASY and NORMAL and are checked by section 366 with the other per-difficulty tables. `docs/ENEMY_EVADE_0917.md`, section 369, probes 11/0 and 8/0.
- **A SIDESTEP THAT A PATTERN RE-ASSERTS IS A JITTER THAT NETS TO ZERO WHILE THE FLAG SAYS IT EVADED.** `jetTick` writes `e.x` in five places, so the probe measures the displacement THROUGH the live loop a frame at a time and demands monotonic; measured on seven unit classes across stages 1/2/4/6, all keep it (-20 to -33px over 14 frames).
- **THE PATTERN THE ROW NAMES IS NOT ALWAYS THE PATTERN IT FIRES.** Blacksteel's row says `pat:'lance'` and its first phase fires `stormbolts` (`pats:['stormbolts','lance']`); every volley the probe read was the wrong pattern and looked like the denial doing nothing. Drop the hp to reach the phase.
- **A VELOCITY FILTER ON `eBullets` CANNOT IDENTIFY A PATTERN'S ROUNDS** - `_shipShot` scales by `DIFF.ebSpeed` before the round lands, so the filter matched zero and every lane read "safe". Wrap `_shipShot` and count what the pattern ASKED for.

## 0917 - the giant beam, the sonic wave, the water orb

Three more of Mike's named combinations, all riding the infusion system rather than new weapons: KINETIC on the laser widens `beam.w` x1.5/x2.0/x2.5 (the draw and the hit test both read `beam.w`, so the wider column burns a wider lane - `probe_giantbeam_0917.py` 9/0, including a unit 38px off centre missed by the plain beam and burned by the giant one); KINETIC level 3 on the mg/spread releases Cole's own `sonicRelease(0.45)` every 24th ROUND, counted at the stamp site so the cadence is the gun's and not the wall clock; the orb and its shards are carriers and an infused orb is the authored 0825 ice wheel through `xartPalette` (`probe_infusion_carriers_0917.py` 10/0). `docs/INFUSIONS_0917.md` §7.
- **THE ENEMY DRAW-ERROR CATCH SWALLOWS A REFERENCE ERROR PER FRAME** (again): count errors in every probe.
- **A PROBE'S OFFSET MUST CLEAR THE UNIT'S OWN HALF-WIDTH** - "24px off centre" was inside the plain beam's reach (11 + the drone's 14.5) and read as a false hit; the geometry is in the assertion text now.
- **A SUITE RUN STARTED BEFORE A PATCH TESTS THE OLD game.js WITH THE NEW .cjs** - the vm loads the game once at start and requires each section later, so a pin added mid-run fails on code it never saw. Read the timeline before chasing.

⚠⚠ **CORRECTION TO THE 0917 INFUSION NOTE ABOVE: "WARM THE BOLT ART AT GRANT" WAS NOT THE CAUSE OF THE INVISIBLE WRATH BOLTS.** `probe_wrath_0917.py` waited for the reel in real time and still recorded ZERO bolt blits. `updatePlay` hard-clears `zaps` every frame unless Yuri's special is live (`if(!specialActive('yuri')) zaps.length=0`), so every infusion lightning arc and every GODS WRATH bolt died the frame it was born, for every pilot but Yuri mid-special - the damage and the white-out were real, the picture never had bolts. Infusion zaps carry `_inf` and only Yuri's untagged zaps are cleared now: 72 bolt-art asks in the wrath frame. **A "not decoded yet" explanation is a hypothesis until the reel is proven decoded and the sprite is still missing** - this file's own "a key-counting probe is not a pixel probe", one level up.

**0917 - the arcade kill chain.** `killChainStep()` on the STAGE clock (`stageTimer`, never `performance.now`): kills within 1.2s chain x2..x9 on the floater and pay a quarter of the kill per step. ⚠ A probe that reads `run.score` after chained kills measures the kills' own points AND the bonus - subtract the kills before asserting the bonus (it read 950 for a 150 bonus and looked like a wild multiplier).

**0917 - the playtest sweep (`probe_playtest_0917.py`): three probe faults worth keeping.** (1) ONE `evaluate` PER FRAME COST EIGHT MINUTES A STAGE - each round trip renders a software frame; pilot and step run inside one evaluate per 60-frame chunk, with a real pause between chunks for decode. (2) A COUNTER ACCUMULATED AT THE SOURCE IS CUMULATIVE ACROSS STAGES unless reset - stage 4's one infusion drop "appeared" in the stage-5 and stage-9 no-drop controls. (3) JUMPING STAGE 8 -> 9 THROUGH `SETUP` ON ONE PAGE LEFT STAGE 9 WITH 0 ROUNDS AND 0 KILLS while stage 9 alone scored 45 - state a real warp entry never carries. One fresh page per stage. And a `python` writing to a redirected file is BLOCK-BUFFERED - `python -u`, or the log is empty until exit. The sweep's one real finding: the infusion roll behind the 18% kill-drop gate was one pickup per 100 kills.

**0917 — a stage the infusion system could not reach, behind a green assertion.** `infusionEligible()` refused any stage whose `curStage.bg` is `'space'`; **three** stages wear that backdrop and only 5 and 9 hand out the space guns, so stage 8 — ordinary weapons, space wallpaper — dropped nothing for a ninth of the campaign, and the prism bias `INFUSION_STAGE_BIAS` reserves for stage 8 could never fire. ⚠ **The suite's own eligibility assertion passed throughout: it moved `run.stage` and left `curStage` alone, so the branch it was written to cover never ran.** Rule 2 of this file one level in — a green suite proves state, and a *stale* piece of state proves nothing at all; when an assertion covers a branch, set every variable that branch reads. The gate is the WEAPON SET (`spaceWeaponsActive`) plus the explicit 5/9 now, never the wallpaper. ⚠ And `drops > 0` over ~150 kills was a COIN FLIP DRESSED AS A PROOF (1 in 44 per eligible kill: zero one night in twenty) — it drew zero, and chasing that "flake" is what found the real bug. A rare event is measured at its source (`probe_infusion_rate_0917.py`: 4,000 real `dropPowerup` calls a stage, 0 → 513 on stage 8), never re-rolled in a playtest. ⚠ **THIRD TIME "WHAT COUNTS AS SPACE" HAS DISAGREED WITH ITSELF IN THIS FILE** — 0913a's hull asking `gravityMode` while the weapons asked `run.spaceMode`, then the same pair again at `_drawPlayerCore`, now the backdrop standing in for the weapon set. `spaceWeaponsActive()` is the one answer; audited 0917, and the other two `bg === 'space'` reads (the spacecraft explosion kind, the starfield) are genuinely about the wallpaper and are correct.

⚠⚠ **0917 - TWO PROBABILITIES MULTIPLIED WHERE THE CODE READ AS ONE, AND RAISING THE VISIBLE ONE DID NOTHING.** The infusion drop was a roll inside `dropPowerup`, which the two ordinary death paths only reach through their own `chance(0.18*DIFF.dropMul)` loot gate - so the real rate was 0.171 x 0.133 = **2.3% per drop-eligible kill**, and the nine-stage playtest measured **0 infusions across 229 kills** on the build where the constant had just been raised 0.055 -> 0.14. `killDrop(e)` is one funnel for both paths and rolls the infusion on its own, so `INFUSION_DROP_P` is now the rate it claims to be. **When a tuning constant does not move the outcome, find the OTHER gate between it and the event** - and measure the chain (kills -> dropOk -> dropPowerup calls -> pushes), not the endpoint. Measured 120s of real play per stage: 129 kills, 84 dropOk, 18 calls, 2 infusions.
⚠ **AND `dropOk` IS NOT A PROPERTY OF "AN ENEMY"** - over the same window stage 1 gave 50 drop-eligible kills of 50, stage 2 gave 28 of 43 and stage 3 only **6 of 36**. Any per-kill drop rate reads three different ways on three stages; size it against the stage that offers the fewest.

## 0917 - the economy Mike actually asked for, and a guaranteed reward nobody could catch

Two messages replaced the run-end score bank: 1,000 score = 1 FURIOUS PT converted at the end of
EVERY level with the remainder carrying; achievement points land in the same balance; a pickup is
250 and a STYLISH dodge 500; one upgrade ladder from 1,000 at x1.25; and combinations are earned
from bosses, not discovered in the field. Full writeup: `docs/FORGE_ECONOMY_0917.md`.

**THE COMBINATION COMES OFF THE BOSS.** A combination is ELEMENT x WEAPON SLOT - fire on the machine
gun is a different thing from fire on the laser - and it lives in the profile beside the Armory's
levels as `forge_<elem>_<slot>_C`, written with NO `cost`. The Armory sells only the LEVELS of a pair
you already own; an unearned row is dim, says BOSS DROP and shows no price.
⚠ **A FIELD PICKUP USED TO LICENSE AN ELEMENT ON ALL NINE SLOTS AT ONCE** - one crate on stage 1
opening nine combinations, which is exactly the "you dont unlock all these weapon combination
upgrades" he ruled out. `forgeDiscover` still records what has been SEEN and grants nothing;
`forgeElemsFor(w)` is what may be combined, and the Forge's element strip is now per SLOT (a global
list would offer what the screen behind it refuses).

⚠⚠ **"THE PICKUP EXISTS" AND "THE PICKUP IS CATCHABLE" ARE DIFFERENT CLAIMS, AND THE FIRST ONE
PASSED FOR TWENTY MINUTES WHILE THE REWARD WAS UNOBTAINABLE.** The drop was spawned at `boss.y`, and
the stage-1 helicopter reports **618.6 on a 512-tall playfield** - its DRAWN position is `boss._drawY`
- so the cull killed it on the frame it was born. Measured: **0 frames alive**. Every assertion about
it was green: it existed, it named an unowned pair, it was at the boss's position. The probe that
found it asks how long the thing stays reachable. It now spawns clamped into the field, descends to a
hover line and then closes on the player: collected at frame 107 of a fight that stays in PLAY until
346. ⚠ And that probe's own first cut could not tell COLLECTED from CULLED - both leave `powerups` -
so it reads the profile to say which.

⚠ **A REWARD MUST NOT ADVANCE A PRICE LADDER.** The ladder counts purchases that carry a `cost`,
which `furiousBuy` writes and nothing else does, so earning a combination cannot raise the price of
everything else. And each purchase records the price it PAID, so re-tuning the base or the step later
cannot re-price what an existing profile already bought.

⚠ **THE STYLISH AWARD IS MEASURABLE BECAUSE THE MANOEUVRE'S I-FRAMES ARE WHAT SPARE YOU.** A roll
and a somersault both set `player.invuln`, and the enemy-bullet loop returns on `invuln>0` BEFORE it
tests the hitbox - so "a projectile that would've impacted you" is exactly a round overlapping the
hitbox during those frames, and the check has to sit IN FRONT of that return. Gated on a live
manoeuvre, so ordinary post-hit i-frames pay nothing. One award per manoeuvre (flagged on the
manoeuvre object) - a roll through twenty rounds would otherwise pay more than the level converts.
⚠ **Its glow is offset copies at the SAME SIZE**: a 1.14x pass centred on the same point puts every
glyph's edge somewhere different from its core and reads as ghosting, which only the render showed.
⚠ **And it is drawn through `worldXformEscape`** - the first cut passed `player.x`, a WORLD x, into
a screen-space draw. Sixth time in this file.

⚠ **THE PICKUP SCORE MOVED INTO `applyPowerup`.** The old 50 was written at the one touch collision
that awards it, and that collision excludes the crate, the capsule and the missile boxes BY NAME
while those reach `applyPowerup` from elsewhere - so some collections paid and some did not.

⚠ **A TRIPLE-QUOTED PYTHON ANCHOR CANNOT END IN A QUOTE CHARACTER**, and several of these .cjs
lines do; build those anchors from pieces. ⚠ And an apostrophe inside a single-quoted JS assertion
message is a syntax error - this face has no usable apostrophe anyway (0912b).

Probes: `probe_bossdrop_0917.py` 34/0, `probe_armory_0917.py` 32/0, `probe_dropreach_0917.py` (the
reachability window), all real Chromium with 0 page or console errors. Proof frames in
`docs/proofs/bossdrop_0917/`. Suite section 372.

⚠ **THE INCOME MODEL ASSUMED AN ACHIEVEMENT THAT DID NOT EXIST.** Mike listed what a player earns on
Level 1 - "finishing on insanity, hard, normal, easy, defeating the level without dying and earning a
set amount of points thats 75% of what you could accuimalate if you were to kill all enemies, collect
as many items, powerups etc." - and the registry had no score award at all, while his whole "1-4
achievements on Level 1, therefore price an upgrade at 1000" argument rests on one. `stage_score_<n>`
(STAGE N THOROUGH, 200 pts, nine rows) is it; definitions 66 -> 75.
⚠ **ITS CEILING IS MEASURED FROM THE STAGE, NEVER HAND-WRITTEN.** `stageStats.scoreMax` accumulates
what the stage actually put on the field - every enemy's own score at spawn, every pickup at
PICKUP_SCORE as it appears, the boss bonus - so a wave re-tune cannot rot it. A table of per-stage
ceilings would go wrong SILENTLY, the award quietly becoming trivial or impossible. Measured on a real
30 s of stage 1: 19 units, 8 pickups, ceiling 9,240.
⚠ **AND IT IS HOOKED AT `enemies.push`, NOT BESIDE `stageStats.spawned++`** - the drone path
increments that counter before its object exists, so the counter is not a safe hook for anything that
needs `e.score`. Same family as this file's first standing rule about spawnEnemy's several exits.
⚠ **A CEILING OF ZERO MUST AWARD NOTHING**: `got >= 0 * 0.75` is TRUE, so a debug jump or an empty
fixture would hand out a free award on a score of zero. `probe_thorough_0917.py` (12/0) drives that arm
deliberately, along with 74% / exactly 75% / 99%, and a fat score carried in from an earlier level.

## 0917b - the Forge sequence in its beats, and a tainted canvas that stopped the pilot screen

Mike: "Defeat boss, end screen - currency conversion during end screen and stats given - weapons gained
screen/powers gained screen - the forge screen - the forging screen itself - the forged product screen -
the loadout selection screen - fade to next level." Plus: no box in the element icons, none in the field,
a selector that is not a square, and "the game crashed".

**The order now:** debrief (the conversion counted on bare plating under SCORE) -> WEAPONS / POWERS GAINED
(the boss-dropped pair, `run._stageCombos`, as a row with its forged badge in its element colour) -> THE
FORGE (a slot goes straight to its earned elements) -> THE FORGING (`GS.FORGING`, the weapon and element
welded 0-100% in the chamber) -> THE PRODUCT (`GS.FORGED`, same draw: the name typed, LEVEL I-V, and the
weapon's REAL rounds firing in the glass) -> THE LOADOUT (`GS.LOADOUT`, six bays and a scrolling pool; the
weapon picker moved here from the Forge) -> START fades to black -> the next stage.
Code: `_BUILD_SOURCE/forge_sequence_0917b.js` (inserted before `drawGameOver`) via
`patch_forge_sequence_0917b.py`. Plates `assets/game/ui/forge_0917b/` - SpriteCook, 1376x768 = the
debrief's 477:266 exactly; the chamber is an `edit_asset_id` of the 0916 concept plate, and every socket
in `FORGE_CHAMBER` / `LOADOUT_PLATE` is measured off the pixels (longest near-black runs), never guessed.
Probes: `probe_forge_sequence_0917b.py` 27/0, `probe_forge_0917.py` 47/0, `probe_armory_0917.py` 35/0,
`probe_bossdrop_0917.py` 34/0, all 0 page errors. Suite 4,895 ok / 57 - the committed tree's 56 plus the
sand-tank flake, names otherwise identical (baseline run by swapping in `git show HEAD:assets/game.js`).

⚠⚠ **THE PILOT-SCREEN CRASH WAS `getImageData` ON A file:// PAGE.** `dialogueFrame` (the 0914 comm-plate
tint) read pixels unguarded, and from disk every decoded image taints the canvas, so pilot select threw
`SecurityError` every frame. Four more unguarded sites were found by listing every `getImageData` with no
`try` in the 12 lines above it (two stage-3 frost plates, two stage-9 hammer tint caches); all fall back to
the authored image and cache it so the throw happens once. **Any new pixel read needs the guard; better,
composite instead** - the new traced pointer does (`source-in` / `destination-out`, no read).

⚠ **FOUR PLACES KNEW WHICH SCREENS SHARE THE DEBRIEF'S ASPECT, NOW ONE.** `debriefFamily(s)` is read by
both `_setCinematicViewport` lines, `setState` and `_hudStateWants`. 0916 records a state missing from one
of the four drawing its plate stretched into the play column; three new states would have been twelve edits.

⚠ **THE PREVIEW SWAPS THE GAME'S GLOBALS AND RESTORES THEM IN A `finally`.** `forgePreviewSwap` hands
`pShoot` / `drawBullets` the preview's own `pBullets`, `eBullets`, `particles`, player position, weapon
and infusion - measured: 13 rounds fired, all wearing the element, 0 leaked into the live list. It does NOT
run the stage's collision loop, so rounds move by their own velocity; beam and flame are anchored the way
that loop anchors them. A weapon whose rounds only move inside that loop would sit still in the glass.

⚠ **THE LOADOUT OPENS ONLY WHEN THERE IS A CHOICE OR THE FORGE RAN** (`pool > 6 || run._forgeShown`). The
first cut opened it for any pool over one, and the 0915 arcade route check caught it: a plain arcade clear
must still go straight to the next stage.

⚠ **FOUR OF THE NINE ELEMENT BADGES HAD AN EMPTY TAG BOX BAKED IN** (dark, kinetic, toxic, water - rendered,
not assumed; fire, ice, chrome, lightning and prism are clean). `inf_unbox_0917b.py` rebuilds the covered
apex from each badge's own mirrored top, re-toned by the measured bottom/top rim gain; originals in
`_BUILD_SOURCE/_backups/infusion_0917_boxed/`. **Field element drops are OFF** (`INFUSION_FIELD_DROPS`):
only `forgeBossDrop` puts one on the field.

⚠ **`probe_forge_0917.py` HAD BEEN STALE SINCE 32f4eac4** - it discovered elements through a field pickup
the economy had already stopped honouring, and a random boss drop made it pass by luck on one run in two.
It grants its pairs through `forgeComboGrant` now and takes the random boss drop off the field.

⚠ **THIS BASH TOOL MANGLES SOME HEREDOCS BEYOND THE BACKSLASH CASE ABOVE** - two Python patch heredocs
containing triple-quoted JS failed with "unexpected EOF while looking for matching quote". Put every
patch script through the Write tool.

⚠ **C: HIT 0 BYTES FREE AND GIT'S AUTO-REPACK WAS THE CAUSE** - a promisor-remote geometric repack
retried on every git command and left multi-GB `tmp_pack_*` files. `maintenance.auto=false` and
`gc.auto=0` are set in THIS repo's config; delete stray `.git/objects/pack/tmp_pack_*` if it recurs.

## 0917c - POWERS GAINED is its own screen, the FURIOUS coin, the Fury/Timed bombs, score bullets

Mike, on 0917b: no weapon LEVELS in the Forge sequence ("thats handled in game with the icons"); POWERS
GAINED gets "its own screen generated" with large boxes and must "not display what we can make with it";
WEAPONS GAINED is the weapon-unlock page (fire orb, ice breath, thermoshock, lightning orb...); a currency
graphic for Furious Points; icons centred in their boxes; a FURY bomb, a TIMED bomb and score bullets.

**Order now:** debrief -> WEAPONS GAINED (weapons only; skips itself) -> POWERS GAINED (`GS.POWERS`, one bay
per ELEMENT the boss dropped this stage, `powersGained()` deduplicates; no weapon, no forged badge) -> the
Forge -> forging -> product -> loadout -> fade. Code `_BUILD_SOURCE/forge_sequence_0917c.js` via
`patch_forge_sequence_0917c.py`; plate `forge_0917b/powers_bays.png`; pickups `ui/pickups_0917b/`.

**Pickups** roll in `bonusDrop(e)`, called at the top of `killDrop` - their OWN roll, never competing with
the 18% loot gate: score bullets 12% (100/250/500/1000 at 55/28/13/4%), Fury and Timed bombs 1.2% each, all
x `DIFF.dropMul`. A score bullet pays exactly its number (applyPowerup's PICKUP_SCORE is netted off).
**FURY BOMB** kills every enemy ON SCREEN and every enemy round at once. **TIMED BOMB** arms on pickup, the
ship glows and beeps with every gap shorter (`bombTick`, game clock), then a wave expands from where the
ship was and takes what it REACHES, breaking crates and capsules ("boxes and pills") OPEN via
`breakContainer`. ⚠ **Neither one-shots a boss**: `bombHitBosses` takes 10% / 14% of the bar through
`hitBoss` / `hitSubBoss`, so barriers and part routers still apply (ENG-05). The arcade overlay (18 Hz
palette flash + rolling scanline bands + KA-BOOM / FURY BOMB) draws in screen space at the tail of
`drawWorld`, before the CRT scanlines.
⚠ **`whiteBlast` NEVER DECAYS ON ITS OWN** - the boss death sets and clears it explicitly. A pickup that
sets it leaves the screen white for ever; the bombs use `bombFlash`, which does decay.
⚠ **The loadout bays were measured off the BEVEL box, not the well** - every icon sat ~6px high. The six
well interiors are at an even .14315 pitch (`LOADOUT_PLATE.bayX`), and icons are no longer stretched.

Proofs: `probe_forge_sequence_0917b.py` 34/0 (powers, weapons, bombs and bullets collected in play),
`probe_playable_0917c.py` 23/0 (from DISK: real Enter presses boot -> opener -> title -> mode -> diff ->
pilot -> stage 1, 20 real seconds flying and firing; then all nine stages x 45 s with both bombs, 0
errors), forge 47/0, armory 35/0, bossdrop 34/0, unlocks 66/0. Suite 4,908 ok / 57 = the committed
tree's 56 + the sand-tank flake.

## 0917d - the campaign map could not be deployed from the keyboard

Mike: "Continue upgrading and improving our new systems and ensure the campaign mode is playable."

⚠⚠ **ON THE CAMPAIGN MAP, ENTER NEVER DEPLOYED.** Enter is bound to START, and 0912v made START toggle the
map's button bar - so a keyboard player who reached the map by pressing Enter through every screen before it
pressed Enter here and watched the focus flip bar/map/bar. Measured: 60 presses over 54 s, no stage. FIRE (J)
always deployed, which is why every probe that tapped `j` called the map fine. `campMapStartTap()` is START
without Enter (P, controller START); Enter falls through to the map's own confirm like on every other screen,
and UP still climbs to the bar. The map hint reads FIRE / ENTER: DEPLOY. This reverses part of 0826's
"Enter/Start opens the menu" - flagged to Mike, one function to put back.
⚠ **The map's boot sequence locks input for ~7.2 s** (`sselBoot`, the terminal text, the zoom, the flag drop,
the retina sweep) and then opens on stage N's UNLOCK cinematic, which is what writes `campaign.unlockedMax` -
a check made the moment the map appears reads the OLD value. Wait for `sselUnlockCine==null && sselBoot===0`.

**`probe_campaign_0917d.py` (12/0, 0 errors) is the campaign, played:** real keys boot -> opener -> title ->
modesel -> camphub -> diff -> pilot -> campaignintro -> map -> cutscene -> intro -> launch -> stage 1 PLAY; the
boss killed through its death branch; debrief -> powers -> forge -> loadout -> cutscene -> map (stage 2
unlocked) -> stage 2 PLAY with the forged gun; a real death on the last life -> CONTINUE -> stage 2 again.

**The product preview runs each weapon's OWN tick** (lightning orb splitting into bolts, the laser mist's
cloud, space rounds), so all nine read true in the glass. ⚠ **Those ticks collide with `enemies`, `powerups`,
`boss`, `subBoss` and push `zaps`, so `forgePreviewSwap` empties all of them** (and `bossActive`/
`subBossActive`) for the duration and restores them in its `finally` - a preview round at x 65 would
otherwise strike a live unit at world x 65. ⚠ The LIGHTNING ORB is Yuri's alone (`yuriLightningOrbFire`
refuses any other pilot), so it previews empty for anyone else - correctly, no one else can hold it.
**Score bullets drift to a ship within 96 px** (`scoreMagnetTick`, from `bombTick`); the bombs do not.

## 0918 - generated effects: element bursts, burning fire, geyser columns

Mike: "fire effects in game like burst fire decals for our new upgrades, same with the other elements. We also
need actual fire effects that animate and we need flaming laser beam geysers that take up sections of the
screen. These should all be generated effects."

**13 SpriteCook animations** (a still per effect, then `animate_game_art`, spritesheet, 8 frames), installed as
8-frame horizontal strips in `assets/game/fx_0918/` by `_BUILD_SOURCE/fx_install_0918.py`, wired by
`patch_fx_0918.py`: `efx_burst_<elem>` x9 (one-shot, spawned from `infusionOnHit`, throttled 0.12 s per target
on `efxClock`), `efx_burn` (loop, on every unit with `e._burn`), `efx_geyser_{fire,water,lightning}` (loop).
All drawn in WORLD space from `_drawEffectsInner` via `efxDraw`. **Geysers are now columns**: `GEYSER_H` 360,
grow 1150 px/s, life 1.5 s, cap 4, damage lane = the drawn column's width; a level III+ FIRE kill raises one
(22/36/52% at III/IV/V), lightning III+ 18%, water and the soaked-kill route as before.
`probe_fx_0918.py` 9/0 (incendiary gun: 137 burst blits, 236 burn blits; all nine bursts; three geysers at
360 px hurting a unit in the lane; 0 errors). Suite 4,917 ok / 57 = baseline + the sand-tank flake.

⚠ **`animate_game_art` REFUSES SOURCES OUTSIDE 1:2..2:1**, and a pixel source above 256 px animates in the
smooth DETAILED style. The geyser stills came back 96x256 and 320-358 square; each was cropped to its ink,
padded to exactly 1:2 and nearest-scaled to 128x256 before upload. They still came back in 256-square cells,
so the installer crops each strip to the UNION of its frames' ink columns - one shared anchor, no sideways
jitter - and fades the top 22% because the source frame cut the fire column's crown flat.
⚠ **THE ANIMATOR'S #808080 MATTE LEAKS INTO TAIL FRAMES** (grey specks; a whole grey disc on the lightning
burst's 4th frame). Low-saturation mid-grey is punched to alpha - except on CHROME, whose silver IS that grey.
⚠ **CHROME COULD NOT BE ANIMATED CLEANLY**: both renders (grey matte; magenta matte + Pro removal + a negative
prompt) turned the scattering shards into a solid silver DISC from frame 4. Its strip is the first render's
three good frames plus the scatter frame flung outward and fading. Worth a regeneration if Mike dislikes it.

## 0918b - the bursts un-clipped, the geyser without its vent, stage-2 vents, zone columns, the Furnace's flame

Mike: "if these are our decal effects, they were spliced incorrectly and cut off ... this fire geyser is awesome,
we can use these on stage 2 like geysers that ... erupt on the sides of the mountains and launch fire debris up in
the air, then come flying down and can damage us ... remove the geyser bottom effect and just use the fire
animation, you can use that flipped for the stage boss's flamethrower and ... scaling it up 200% to be like a
screen fill 1/4th section ... 4 horizontal zones ... Same with the other effects too."

**Bursts**: all nine re-animated at `edge_margin` 25 (the tool's maximum) and STILL touched the cell edge on
frames 2-4 - an explosion grows to fill whatever cell it is given. So `fx_install_0918.py` now softens instead of
re-rolling: a circular alpha vignette (0.36 -> 0.5 of the cell) on every burst frame, the last two frames faded
(0.62 / 0.28), the grey matte punched on all nine (chrome with a narrow 0.40-0.62 band so its silver survives).
Worst edge alpha is now 0 on all nine. The chrome re-render is clean, so `chrome_strip`'s assembly no longer runs.
**Geysers**: the rock vent rows are cut (fire 20 / water 6 / lightning 12) and the new base fades in over 18 rows.
**Stage-2 vents** (`s2VentTick`/`s2VentSpawn`, stage 2 only, never while a boss is up): every 6.2-10.4 s x
difficulty, a vent 24-64 px in from a camera edge glows for 0.95 s (the generated `efx_burn` growing in it), then a
HOSTILE geyser (`g.hostile` - geyserTick hurts the player in 0.75 x its lane, never enemies) and five chunks of
`efx_debris_0/1` (own list `fireDebris` - enemy rounds have no gravity - per-frame units, g 0.25, drawn rotated to
their velocity) thrown toward the field; a chunk hurts on contact. `playerHit`, so i-frames still protect.
**Zone columns** (`zoneColumnSpawn(i,kind,hostile)`): the CAMERA split into four (measured: the live camera is
480 wide here, so a zone is 120 - a quarter of what is on screen, whatever the world width), the geyser drawn at
1.5x the zone's width and full screen height, clipped to how far it has grown. Hostile: 1.05 s telegraph (the zone
lit, edges flashing faster), then it POURS DOWN (flipped) and hurts the player in the zone. Friendly: rises from
the bottom after 0.3 s and hits enemies every 0.18 s (fire burns, water soaks). The Furnace Tyrant pours one on the
player's zone every 8-11 s x difficulty (`furnaceZoneTick`); a level IV+ fire / water / lightning KILL raises a
friendly one (10% / 16% at V, one at a time, 4 s apart).
**The Furnace's flamethrower** is `efx_geyser_fire` flipped in `fztBeamDraw` (base in the muzzle, 4.2 x beam width,
wider than the 1.25 x hit lane); the pack's jet is the decode fallback.
⚠ **A ZONE IS FIXED IN WORLD SPACE WHEN IT IS CALLED**, so when the camera pans it slides on screen with the ground
under it - its damage and its picture stay together. The probe's first cut placed its test unit relative to the
CURRENT camera after moving the player, put it outside the zone, and read "the friendly column does nothing".
⚠ **COUNT A WARNING IN FRAMES BEFORE STEPPING PAST IT**: 0.95 s is 57 frames; the first probe stepped 58 and
measured a column one frame old (38 px) as a failed eruption.
`probe_fx_0918b.py` 21/0 in real Chromium (bursts 0 edge alpha; vent warns, erupts to 360 px, burns the player 20
hits, five debris; a chunk falling on the player hurts; zone warns harmless, pours, spares the next zone; water
column hits + soaks; a level-V fire kill raises one; the Furnace flame draws the geyser 41/41 frames and it pours a
zone column; 0 errors). Frames `docs/proofs/fx_0918b/`.

## 0918c - the stage-2 boss arena is dimmed so the Furnace and his rounds read

Mike: "When we get to the boss fight, please darken our tileset ... that makes it easier to see our boss and his
projectiles." `bossDim:0.58` on stage 2's `_levelCfg` row; `arenaBossDimDraw` runs from `_drawBGCore` right after
the terrain (after `wfxDimDraw`, before any unit), a MULTIPLY fill that keeps the lava's hues and shading and takes
58% of its brightness, easing in over 1.6 s while the real boss is alive and back out when he dies. Measured on
the live fight: bed luminance 46.8 -> 23.0. Any stage opts in with the same field.
⚠ **STAGE 2's FIGHT IS NOT THE arenaLiquid BRANCH.** Its row carries `continuousBoss:true`, which skips the arena
block entirely - the lava-crack field under the Furnace is the TOP OF THE MASTER, not the `nlq3_lava` bed. The
first cut hooked the arena branch and the probe measured 0 calls. `drawLevelMaster` also has several return
paths, which is why the hook sits at its one caller instead.
⚠ **`probe_furnace_0912t.py` IS STALE**: it fails 9 on the committed tree (6 here) - its phase script predates the
later Furnace changes (rollerball, core). Not a 0918b/c regression; needs its own pass.
`probe_arena_dim_0918c.py` 6/0 (dim on the live arena, 49% bed luminance, eases out with no boss, 0 errors).

## 0918d - Enter on the arcade opener opened the PAUSE MENU

Found by playing the build in the browser pane with real keys. `updatePlay` has no state gate, and the opener's live
gameplay cuts (and the attract demo) drive it - so its `pauseTapped() -> setState('paused')` ate the Enter that should
skip the opener, and a first-time player pressing START landed in RESUME / RETURN TO MAIN MENU over the opener. The
pause is now refused while `state` is OPENER or ATTRACT. `probe_opener_0912a` never saw it because it skips with a
key only while the opener is on a still beat, never during a gameplay cut.
⚠ **THE BROWSER PANE'S `key` ACTION NAMED "Return" SENDS AN EMPTY `e.key`** - the game ignores it and it reads as a
dead menu. Use "Enter". And the pane runs the game at ~22 fps; read `state` with javascript_tool rather than
trusting a screenshot taken between frames.

## 0918f - the A / J button confirms every menu, whatever the pad reports and however it is mapped

Mike: "my A/J button doesnt press in the menu's even when I map it." Keyboard J already confirmed on a fresh load
(measured), so the fault was the PAD, three ways:
1. **A six-button / non-standard pad reports A as b2 or b5** - bound to CHARGE and RETINA, which no menu reads.
   Only Pilot Select accepted any face button (0916). `Input.menuFaceTap()` - every face/shoulder button that is not
   a BACK button - is now part of `menuConfirm` AND of the 16 screens that hand-roll `enter || fire || start`
   (mode select, camp hub, slots, stage select, co-op roster, options, intro, rival, stage clear, continue) plus
   Forging and Powers Gained. The Forge is excluded on purpose: it gives CHARGE and RETINA their own jobs.
   ⚠ **GREP FOR THE HAND-ROLLED CONFIRM, NOT JUST `menuConfirm`** - fixing menuConfirm alone left mode select, the
   very next screen after the title, deaf to the same button (the probe caught it).
2. **menuBack ran first and ate buttons bound to FIRE** - it hard-taps pad_b1 and Escape and reads the BOMB binds,
   so a pad whose A is b1 went BACK. FIRE now wins: menuBack skips anything on the fire list.
3. **A rebind APPENDED a pad button and left it on the action it came from**, so mapping A onto FIRE while it was
   still BOMB kept it on both. A rebound key/button now leaves every other action that has another binding.
Note binds still reset every load (`BOOT_DEFAULT_SETTINGS`) and an OPTIONS rebind only sticks after APPLY.
`probe_menu_confirm_0918f.py` 9/0 (a stubbed `navigator.getGamepads` read by the game's own pollGamepad: keyboard J,
pad b0, a pad whose A is b2/b5, b1 remapped onto FIRE confirming, B/Escape/K still backing out, 0 errors).
**`assets/data/FORGE_TEMPLATES_0916.json`** + `docs/forge_0916/inventory_sheet.png` are the weapon
icon and projectile inventory for any weapon UI (Mike: *"use our in-game projectiles for these so we
dont waste credits"*). Every key was RENDERED through `iconBlit` in real Chromium and measured
there, with its store and size. ⚠ `micon_lasermist_*` does not resolve through `iconBlit` - it has
its own path, `laserMistAtlasBlit` - so slot 6 draws nothing unless a UI calls that. ⚠ And the
first pass reported 15 keys missing that are all fine: `XART.rdy` is false on its FIRST call, so a
catalogue has to touch every key, WAIT, and then measure.

## 0918 - the WARHIVE CARRIER + NIGHTWING ACE is stage 6's boss

Mike's spec is verbatim in `docs/WARHIVE_BOSS_0918.md`, beside the build notes. `STAGES` stage 6 `boss:'warhive'`; the
Doomsday Carrier Mk II is kept whole and still spawns by kind. The rig is `warhive*`/`whv*` just above `updateBoss`. It is
hooked the same way as the Chrome Hammer, in 9 places, listed in the doc. The art is new SpriteCook art in
`assets/game/bosses/skycarrier/`. The escort is a new `ELITEX.hivewing` row.
Mike on the first escort pick: *"no, that was cole's ship recolored"* - `xelite_razorback` IS Cole's hull recoloured, so never
reach for it as "a black jet".
⚠ **THE CARRIER IS ONE PLATE, NOT A SPLIT.** The door states are `edit_asset_id` edits of the closed plate (IoU 0.994). The fans spin
inside their nacelles, and a wrecked-nacelle plate is drawn over a dead one. Its objectives are hit regions on the plate, the same shape as the Mk II's
bays that Mike asked for.
⚠ **THE ESCORTS DRAW UNDER THE BOSS** (enemies draw before `drawBoss`), so `whvDrawCarrier` redraws any escort still inside the
plate's footprint. Without that, a jet launching from the bay is invisible until it clears the hull.
⚠ **FALVA'S `florb_` IS PINK.** Any other owner must `xartPalette` it, never blit it raw. Two raw blits shipped pink glows in the
first proof.
⚠ **A PROBE ROUND WITH `kind:'mg'` NEVER REACHES `bossHitTest`.** Push `{x,y,vx:0,vy:0,w:4,h:8,dmg,t:0}` - the Tempest probe's shape.
⚠ **`Audio.cur` IS NULL HEADLESS.** Record `Audio.startMusic` calls instead.
§85's 'every boss fires' counts the Warhive's LAUNCHES: on Normal its attack is the escorts, which fire through the enemy loop that
the fixture does not run. `probe_warhive_0918.py --diff normal|hard`: 19/19 and 24/24, with 0 errors. Suite: 57 names, identical to
the HEAD baseline.

## 0918 - the combat sounds were silent on file://, and the explosions were cut to 40% on 0914

Mike: *"what happened to all my sounds?! my explosions and enemy and projectiles are practically gone!"*
⚠⚠ **A file:// PAGE MUST NEVER ROUTE A MEDIA ELEMENT THROUGH WEBAUDIO.** `Snd._shape` sends every TAME row with an `lp`
through `createMediaElementSource`; local media is cross-origin to the AudioContext, so that source outputs ZEROS while
`currentTime` keeps advancing - explosions, every enemy round and missiles played in SILENCE while the unfiltered player
gun was fine. Measured with an AnalyserNode on the graph: peak **0.000 on file://** against 0.08-0.25 over http for the
same keys. `_shape` now returns false on `file:` (native playback, TAME level and gate kept, only the filter skipped).
The per-key `native:true` rows (0914's pickups, "can advance currentTime while outputting silence") were patches over
this one cause.
⚠ **AND 0914 (`45174735`) GAVE `expBig`/`expSmall` THEIR FIRST TAME ROW** - g 0.40 behind a 4.6 kHz lowpass and
`_shape`'s -6 dB shelf, with a 0.20 s gate that dropped 15 of 23 explosions in a measured 20 s of stage 1. Before it they
had no row and played at full level. Native again at g 0.80 / 0.74, gates 0.07 / 0.04.
⚠ **A STATE AUDIT CANNOT SEE EITHER FAULT** - a wrap on `Snd.play` counted identical calls, plays and volumes on the
0916 and current builds, and `played:true` on every silent file:// sound. Only tapping the output did.
⚠ **THREE PROBE ARTEFACTS ON THE WAY:** `a.load()` before a play RESETS the element (reads currentTime 0 on a sound that
plays); a sample played seconds after boot can still be cold (only slot 0 of each 3-slot pool preloads - slots 1 and 2
load on first play, measured 50-125 ms, fine); and the FIRST media play of a page takes 265-642 ms on either build
(the device waking up - the menu blips always do that before combat).
`probe_sfx_output_0918.py`: 31/0 on the fix, **9 fail on the pre-fix build** (the busted arm). Suite 56 names = baseline.

## Codex update — 2026-09-18: Furious Razorback and global boss-element Forge repair

- The Furious Razorback is now the current authored tank at 150% scale with a reproducible green-panel-to-neon-red palette set; gray armor, black outlines, lights and ordnance remain authored. Furious sonic pressure draws five directional or eleven nova decibel lobes with collision-safe openings.
- Boss kills award one deterministic stage element rather than a random weapon pair. The element applies to all nine forgeable weapons, survives save/load and is available in Stage 5 space. Each stage retains two upgrades and two re-specs; every crafted form persists when another form or bare weapon is equipped.
- Loadout selection now exposes Ice Breath, Fire Orb, Ice Orb, Thermoshock and forged elemental forms as their requirements are earned. A new Forge/loadout plate shows Fury Points and embeds RE-SPEC; a separate four-row Weapon Found plate announces actual weapon systems.
- Fire Orb draws a dedicated Magma Orb plate without additive washout. Combat audio validation covers ordinary projectile families, boss-specific families, Razorback charge/release and Magma Orb launch through real-sample routes.
- Verification: syntax pass; full suite 4,921 pass / exact incoming 57-name failure baseline; real Chromium 9/9 with zero page or console errors. Evidence: docs/WEAPON_FORGE_REPAIR_0918.md and docs/qa/weapon_forge_repair_0918.json. Checklist: 156 entries, 133 complete / 7 partial / 16 pending.

## 0928 - HAMA: Hammer Time on the MC Hammer instrumental

Password HAMA -> Stage 5. docs/HAMA_0928.md. hammer_time_0927.js is variant-driven now (ht27Variant: song,
intro length, lock windows; null = the original HAMMER). assets/hama_0928.js adds the moonwalk intro, sung
captions on the bar, a double slam on HAMMER and on TIME at every measured STOP dropout, the lasso / jumping
360 breakdown, and the robot toss. Every cue comes from _BUILD_SOURCE/build_hama_0928.py measuring the file.
- The toss re-launched its hammer forever: the catch cleared flyHammer and the release keyed on "nothing in
  the air". Only a real-time run found it; pinned-clock runs re-seeded the mode after the first toss.
- msgText draws on every path but returns a width on only one; a fallback after it double-draws the line.
- stageText's 9th argument is letter SPACING, not a scale.
- SpriteCook had 1 credit; all poses are authored (troupe sheets + arch_hammer_throw_0926, the only
  empty-handed Hammer). HAMA_FRAMES is the one table dedicated lasso/moonwalk/carry frames replace.

## 0929 - HAMA authored frames integrated

The 15-reel / 128-frame hammer-only pack is now wired after hama_0928.js by
hama_frames_art_0929.js and hama_frames_0929.js. Do not generate the former
lasso/moonwalk/carry stand-ins again: see docs/HAMA_FRAMES_0929.md.
Body composites already contain their helper; independent copies are hidden.
The held target follows the authored carry pose, replacement summons occur once,
and thrown helpers use eight authored views instead of canvas rotation.
The registry owns atlas/source rectangles through hama_art_0928/build_runtime.py.
Original HAMMER, media cue timing and incoming combat changes retain their owners.
Native Chromium verified all 128 frames; real-time soundtrack playback also passed.
Changes are local and uncommitted; commit/push only when Mike asks.

## 0929 - Moonwalk appearance correction

Mike rejected the moonwalk appearance changing. The intro mistakenly selected
silver moonwalks whenever its dance shield rose. It now uses the regular
black-steel/cyan moonwalk in both directions for the whole intro. A dance shield
is not a Chromium armor transformation. Do not reintroduce that palette switch.
The source pack still has 128 frames; only 13 reels / 112 frames are active.
Silver moonwalks are preserved as unused art and no longer register or preload.
The native probe rejects silver draws before/after shield rise.

## 0929 - Stage 6/7 campaign and beam repair

See docs/MISSION_REPAIR_0929.md. mission_art_0929.js and mission_repair_0929.js
load after HAMA and before the widescreen HUD. Preserve the shared renderer hook.
- Stage 7 uses its ORIGINAL upright 16-frame toxic doorway for entry, escape and
  Stage 8 arrival. Seven-second anomaly beat darkens the field, shows generated
  radar static and green explosions, and uses Decker/Cole conditional comms.
- Dead Warden pose stays fixed to sewer coordinates; it leaves the screen with
  terrain movement. Do not reattach it to the player or hide it by fixed time.
- Stage 6 assault occupies the live opening slot after the Harrier flyover.
  Ordered warned right/left row gates, left/right ground-only bomber passes,
  then jets descending from the north. Safe lanes remain; Normal/Hard gates
  are unarmed, Furious adds selected guns/bombs. Cardinal authored blue jets
  are standard shootable/Retina-targetable enemies, with difficulty speed scaling.
- Campaign forms/elements and mist/chaingun/Yuri Orb gates use run-earned data,
  never profile recipes from another run. Manual saves, Armory, arcade profile
  and Cole session password remain intact. Preview permissions cannot leak.
- All nine authored beam reels share drawBullets with gameplay and Forge previews.
  Existing Fire Whip and Ice Lance retain their distinct attacks.
- Verified: full suite 5,817 / zero errors; real Chromium 45 / zero failures.
  Native observation uses immunity for complete-pattern inspection, not a claim
  of balanced survival. Captures/results: _shots/mission_0929.
Changes remain local and uncommitted. Existing HAMA work is preserved.

## 0929 - Stage 6-8 rendering and vent repair

See docs/PERFORMANCE_REPAIR_0929.md and _BUILD_SOURCE/performance_repair_0929.
P87 round halos, Cole trident filters/glows and main-context pickup/icon shadows
use a bounded small-plate cache. Keep alpha and body pivots with the callers.
Existing glow caches now evict instead of reverting to live blur after filling.
Stage 6 rain retains all drops, batched into three strokes. Do not restore one
Gaussian blur per round or one stroke per rain drop.
Stage 7 vent uses a fixed pipe and registered exhaust cells: last column X -33,
lower row Y -31 source pixels. Buildup/flow/retraction are frames 2 / 3-4 / 5-6.
Ordinary enemy warning triangles and their polish-lane arrows are removed;
boss/miniboss warnings, FOV lanes, ground reticles and jet-row asterisks remain.
Matched high-quality Chromium stress: Stage 6 ~54 FPS, Stage 7/8 ~60 FPS,
100 projectiles / 180 particles / 4 pickups. Nine native checks pass. These are
rendering workloads, not complete-stage balance or universal FPS guarantees.
Incoming HAMA and mission repairs remain preserved; no art/atlas was regenerated.

## 0929 - Stage 6/7 review (Mike's list) and the Hammer heal break

Read docs/STAGE67_REVIEW_0929.md. All in assets/stage67_review_0929.js (after mission_repair_0929.js);
derived art from _BUILD_SOURCE/warhive_modular_0929.py. Proof: probe_s67_0929.py 39/0, suite section 379.
- Warhive is MODULAR: open fan wells, fans spinning under the rim, coil beam cannons deploying under each
  nacelle (Hard/Furious); beams leave the cannon muzzle (tlv_beam art). Hull/fan/door hits all flash.
  Escorts 3/4/5/5. Ace 1.5x, fuselage + wing modules, longer cooldowns.
- Assault bombers 128px, flash, Lizzie's lz_bomb / lz_nuke / atomicLaunch / atomicDetonate.
- Stage-6 supply boxes removed; abilities granted at random.
- No triangles on enemies: S4/S6/S7 procedural damage overlays are no-ops; ordinary-enemy warnings are
  straight bands (bosses keep FOV cones and alert frames).
- Sluice: floor lane + outlet tell + authored splash; no striped boom.
- Furious Warden: chaingun scissor sweep, stomp-and-swat, core toxic mortar clouds.
- Stage-7 escape: analytic 880 px/s flight; the wreck and every escape FX are anchored to the terrain
  (s67Anchor / s67ShiftAnchored); visible portal entry. Stage-7 entrance uses the top-down connector,
  not the painted gate still.
Hammer heal break: docs/HAMMER_HEAL_BREAK_0929.md, section 378.
Traps: xartPalette caches (trap it, not XART.get); the Bash tool mangles JS heredocs; bossActive stays
true through the escape (supply boxes keep dropping); SpriteCook had 1 credit.

## 0930 - trailer v9 (City in the Sky), and a Stage X bug it found

Mike asked for a revised trailer on the stage-6 track: 10 levels, 9 pilots, 20 bosses, 1 hell of a campaign, the
Normal/Hard/Furious variants, the stage-6 opening, allies, the left/right choice, the Harrier, the Stage X rival duel,
plenty of the stage 1/2/5 bosses, stage 7's boss, then LAST BUT NOT LEAST / STOP? / HAMMERTIME? -> the HAMA breakdown
-> the logo, 11.1.26, Steam/PC/Mac/Linux, (c) 2026 ColeForge Productions. Pipeline and findings:
_BUILD_SOURCE/trailer_v9/README.md (capture9 = capture3 + difficulty, conditional events, one-run-many-takes windows,
the pinned HAMA clock, burst fire on bosses). The rendered video lives in _shots/trailer_v9/ (gitignored).
- FIXED: drawLaunch re-initialised s6Opening under a live Rival24 duel (deploy nulls it on purpose), so the whole
  stage-6 opening - its 26 s input lock and radio - replayed over every Stage X fight. Suite section 380.
- capture3's __audioDump kept only STRING BOFA.sfx entries; missile / enemyMissile / nuclearLaunch /
  spaceVolleyLaunch / volleyLaunch are variation ARRAYS, so every v7/v8 trailer rendered them silent. Fixed in the v9
  copy; fix_sfx_arrays.py repairs old takes.
- A gun on a boss every frame holds its hit flash for the whole take: filming bosses needs burst fire or they read
  as white silhouettes. The stage-7 Warden and the Warhive rebuild boss.hp from their modules every frame - forcing
  hp kills nothing; drive s7mHit / whvDeathStart. The no-one-shot rule floors a forced lethal event at 1 hp.
- Suite 5,871 ok / 0 errors, reaching the FALVA/LIZZIE banner; section 380 passes 7/7 and fails 3 with the fix
  removed. Its draw runs inside try/catch because the vm's stub canvas has no createImageData (rival art).

## 1001 - trailer v9 redone: real hits, a dodge autopilot, the pilot-select portrait boxes

Mike: "you shouldnt be invisible taking bullets. real gameplay" - every v7/v8/v9 take had flown an INVINCIBLE ship
(capture3 stubs playerHit and zeroes invuln/dead every frame). _BUILD_SOURCE/trailer_v9/real9.py restores the real
playerHit (lives held >= 3 so no game over) and flies a predictive dodge; probe_real9.py has a no-dodge CONTROL arm
(17 deaths in five 30 s fights) so a zero can never be a stubbed hit path. Portraits are pav_<pilot>, the box
psDrawLineup draws. README 'The redo' has the numbers.
- A death spin-out scores as ACTION (explosions, shake): edit9 needs DEATH_PEN 80/frame or deaths win shots.
- Hazards that are not eBullets kill a dodger: fireDebris (gravity), hostile geysers, groundTargetingFx, l23 beams,
  boss hulls (bossHitTest). The stack of a fatal playerHit names the system in one run.

## 1001b - trailer feedback: bomber flash, Falva's box, stage 9 entry/asteroids, stage 7 rift run, Stage X arena, stage 6 turn
Read docs/FEEDBACK_1001B.md. Runtime layer assets/feedback_1001b.js (after campaign_world_0930.js, before the widescreen HUD); stage 9 launch/clock in game.js.
- Falva's 256px portraits AND the 128px comm_ set the dialogue box really draws were sliced at the wrong pitch (244/122): rebuild only via _BUILD_SOURCE/fix_falva_portraits_1001b.py, which reads the _backups, never its own output.
- Stage 9 owns _stage9SpaceScroll at STAGE5_SPACE_CRUISE; its launch draws the stage-9 void (stage9LaunchBackdropDraw), never the water connector; the exit gate closes (it used to sit at 28% alpha forever).
- Stage 6's camera has only 200px of travel, so the left/right turn slides the SKY 340px (s6TurnOffset), tiled three across with mirrored outer copies.
- Stage X (Rival24 duel) draws assets/game/stagex_1001/stagex_arena.png (SpriteCook) instead of stage 6. Stage 9 meteors are the six s9_asteroids_1001 plates at 46-74px.
- Probe tool: _BUILD_SOURCE/scene1001.py drives a scripted scene and grabs frames. Do not pin player.invuln in a probe - the damage blink hides the ship; stub playerHit.

## 1001c - one ship size from intro to play, and no dead stops
Read docs/LAUNCH_SCALE_1001C.md. Change script _BUILD_SOURCE/patch_launch_scale_1001c.py; probe probe_launchscale_1001c.py; suite test_launch_scale_1001c.cjs.
- playShipPose().h is SHIP_DRAW_H (60), the height _drawPlayerCore actually blits. It was 0810a's 76.1 content formula, so every launch countdown drew the ship 27% big and PLAY cut it back at GO.
- Ground launches brake on DISTANCE to PLAY's 40 px/s, landing exactly when the level joins (LAUNCH_LAND / LAUNCH_BRAKE_DIST), and hold 40 into PLAY. Never a 0 px/s frame.
- Stage 5 plane 60 / fighter 48 throughout; the kit still orbits at its 0914 size (FURY_ORBIT_HULL) and closes onto the craft in the snap. Stage 9 fighter 48 from frame one; the space brake eases from its real speed. Outbound routes and the stage 8 rift arrival draw at play size.
- Probe trap: _drawPlayerCore asks XART.get for the hull, then pf27PlaneThrustDraw asks for more before the blit, so "last key requested" misses PLAY's ship. Tag the returned image object.

## 1002 - Stage 5 hammer fixes and arrival, Stage 6 stealth flights, squadron, team scene, turbulence
Read docs/FEEDBACK_1002.md. Runtime layer assets/feedback_1002.js (after feedback_1001b.js, before the widescreen HUD); game.js only gained the Chromium-pose white flash.
- Hammer: the passive volley never targets or strikes the hammer (manual missiles still break the heal); every ABSORBED hit flashes (hitBoss returned before markHit); HP floors at 8% until the recovery has started and, where live, the 15% twirl has played.
- The 0930 Cronos LIVE scene paused the world; the arrival is now in play (fb2Intro): stunned seats via s6OpeningControlsLocked (one caller), dark wash in drawBG, hammer held at unfold 1.95 s, generated hammer/dispatcher boxes in assets/game/dispatch_1002/. fb2Dispatcher is Mike's rule; never a pilot in the air.
- Stage 6: every s6bomber and s6StrikeSpawn becomes a WARNED stealth flight (box + asterisk + arrows): red = retina lock + missiles, green = atom bomb, orange (SpriteCook) = guns. Sheets baked offline by _BUILD_SOURCE/stealth_jets_1002.py - never getImageData at runtime (file://).
- Hivewing escorts: warned committed dive, lead aim, squadron plays (pincer/missile/bracket), lane discipline.
- The team scene + Callisto hold the W.fake beat and release into the choice. Cole's level-7 lasers are weapon 0 at tier 7 (not the LASER slot); a random Sonic Boom grant claims pShoot, so the demo suspends it per shot.
- Turbulence loop rides carrierTurbine's loopOn/loopOff; jet wash once per jet. A layer loaded after game.js must build its own Snd pools (fb2AddSfx) - BOFA.sfx alone is too late.
- Probe traps: ai27 holds point-blank shots (fewer rounds is intended); index-based round counting breaks when pushes are refused - tag by object.
- Suite 6,284 ok / 0 errors (with the follow-up); probes probe_hammer_1002, probe_hammer_intro_1002, probe_stealth_1002, probe_hivewing_1002, probe_teamscene_1002, probe_turbulence_1002.
- Follow-up: both fusion weapons draw the solid SpriteCook plasma column assets/game/fusion_1002/beam.png (helix scrolls, silhouette fixed). ICON ENGINE RULE: iconBlit fits each icon's measured INK (assets/icon_ink_1002.js, from _BUILD_SOURCE/icon_ink_1002.py --write, measured off the RAW iconBlit) to one box - ink height = request, width <= 0.93 x height, one reported box width. New icon family -> re-run the script; unmeasured keys draw as before.


## 2026-10-10 - LOCAL: Audio playthrough corrections

Processed all44:32.48 into307 speech segments and39 timestamped directions.
Source video samples are black; spoken direction and native gameplay evidence
are explicitly distinguished. Read docs/AUDIO_PLAYTHROUGH_1010.md and
docs/feedback/PLAYTHROUGH_AUDIO_1010.md before continuing.

Updated HUD/weapon integrity, Stage2/4 attacks, space return, Stage6 actual
stealth palettes/four allies/rebel demonstrations, StageX arrival/core-zero
HP gate/reward, nine Wind carriers and Prism-save migration, physical map
navigation, portal/consumption/early final attacks, copied-form breakup and
homecoming without extra upgrades. Existing Hammer1010/siege work remains.
Generated193 registered loose cells plus one HUD from13 accepted image_gen
sources; exact prompts, original RGBA, pivots and hashes in _ART_SOURCES/audio_1010.
No atlas edits. Assembly matches aircraft height, then the intended docking
tuck. Fusion uses measured row gutters and fixed nozzle anchors; next-row
bleed was caught in the native preview and fixed. No SpriteCook upload occurred.

Final full suite8170/0, final summary/exit0, versus8132/0 before audio work.
Native gameplay52/0 and preview7/0; page/console/asset errors0. Game.jsLF and
test_fl.jsCRLF retained. Five new cinematic lines use that owner's originalLF.
Controlled fixtures/immunity are not campaign wins or a human balance verdict.
Durable QA: docs/qa/audio_playthrough_1010.json. Local review:
http://127.0.0.1:8794/docs/previews/audio_1010/index.html

Unresolved identification: unnamed units15:50-17:44 and forms/poses40:38-42:53;
black video cannot identify the white map artifact or exact completion effect.
Current completion ship scale and panel aspect pass. No bespoke completion
reel or specific unnamed remake is claimed. Human Normal/Hard/Furious balance,
full audio mixing and hardware/gamepad checks remain.

Existing user work/staging and safety stash remain. No commit/push in this pass.


## 2026-10-10 - LOCAL: Live HQ cinematic radar and actual ship identities

Mike requested the HQ command-room map to happen live with acquisition, radar
fill, moving contacts and beeps, and actual ship references for future cinema.
The active Stage5 bridge now uses four clean generated environments with the
actual pilot/stealth sprites moving over them. Three radar fields,32 acquired/
held-sweep cells and the original signal waveform animate while dialogue types.
Fourteen hostile tracks,five real pilot tracks and an acquired alien source;
D-pad/pointer select,A scans,B goes Back to dialogue,A then reveals/continues.
Start retains scene skip. Clock-driven original sound cues do not duplicate
on redraw. HQ-only narrow viewport/bitmap-text fitting prevents squeezed
planes,radars,portraits and overflow. The default radar reading beat lasts15s.

Sources and exact built-in image_gen prompts:_ART_SOURCES/hq_live_1010.
Owner:_BUILD_SOURCE/build_hq_live_1010.py; runtime:assets/hq_live_1010.js.
36 new even shipping cells; native RGBA and fixed pivots preserved. No atlas
edits. Real-game reference exports and permanent guidance are documented in
docs/CINEMATIC_SHIP_REFERENCES_1010.md and the preserved AGENTS.md guide.

Full suite8174/0,final success summary/exit0,baseline8170/0; native25/0,
review9/0. Zero page/console/asset errors; native wide/narrow pixels inspected.
Read docs/HQ_LIVE_1010.md and docs/qa/hq_live_1010.json. Live review:
http://127.0.0.1:8794/docs/previews/hq_live_1010/index.html
Existing staging7/8 and all previous work preserved; old HQ art remains as
source history. Game.jsLF/test_fl.jsCRLF unchanged. Local only; no commit/push.


## 2026-10-10 - LOCAL: Selected-pilot Fury HQ landing and physical entry

Mike requested removal of the small parked aircraft, a level/grounded current
Furyship landing, then the selected pilot walking into Fury HQ. Implemented
in assets/hq_landing_1010.js after the daytime live-HQ owner. Clean sunset
runway/HQ and portal/Earth plates; all nine actual ship/body identities,
16 landing/gear/shutdown/hatch poses and8 exit/8 walk poses per pilot. HQ doors
open before entry and close after; craft stays fixed on its landing gear.
328 even native-alpha PNGs, physical engine/torso/ground pivots, scale1 crop/
pad/translation. Exact built-in image_gen prompts, inputs, source/PNG hashes
and correction prompts:_ART_SOURCES/hq_landing_1010. Owner:build_hq_landing_1010.py.
Axel's extra source-row body and Juggernaut's body-attached ladder were caught
in whole-sheet inspection and regenerated; only the corrected rows ship.

Ending now spends26.4s on homecoming before the original survivor stinger.
Normal campaign reaches its card after entry; Arcade keeps its direct card.
Timed original sound cues fire once; bounded loading never restores the old
small aircraft. Wide/narrow proportions and caption fit are retained.

Final full suite8243/0,final success banner/exit0,baseline8174/0. Syntax checks
pass; game.jsLF/test_fl.jsCRLF retained. Real Chromium18/0; review controls8/0;
prior HQ/live-radar probe25/0. Actual pilot pixels remain visible around the
nose/through the doorway, tested by rendering with/without the actor. All
nine native screenshots inspected.26.28s actual canvas recording reaches all
seven phases,errors0; silent MP4/WebM in _shots/hq_landing_1010, live review
plays original sounds. Notes:docs/HQ_LANDING_1010.md; QA:docs/qa/hq_landing_1010.json.
Review:http://127.0.0.1:8794/docs/previews/hq_landing_1010/index.html

Previous work/staging7/8 and safety stash preserved. No commit/push. This
verifies cinematic art/controls, not campaign balance or hardware/gamepad.


## October 10: Furious Level 1 missile/sonic correction (LOCAL ONLY)

Mike requested faster shootable Furious miniboss missiles and unshootable boss
sonic waves. Furious Razorback rack/flurry launch speeds are now 4.2/5.2 game
pixels per frame before the existing difficulty multiplier; one-hit interception,
original acceleration/Retina and committed flurry lanes are restored. Sonic
rounds stay protected; Normal/Hard Razorback behavior stays as previously authored.
Overlord broad/narrow waves explicitly reject interception and Juggernaut wrecking
balls, retain player damage, and leave the separate boss missiles interceptable.
Existing game.js/feedback_1009 owners; no new runtime layer or art. Full suite
8,256/0, final success banner, exit 0; native Chromium 33/0, zero page/console/asset
errors, actual travel, six weapon carriers, damage, active-defense control and
visible missile destruction verified. Sources retain LF/CRLF as required. See
[the correction](docs/STAGE1_ORDNANCE_1010.md) and
[portable QA](docs/qa/stage1_ordnance_1010.json). Historical October 9 all-round
protection expectation is superseded for Furious missiles. Protected fixtures
are not human Furious-clear balance proof. All prior work/staging retained;
local only, no commit/push.


## October 10: Fury HQ door onion registration (LOCAL ONLY)

Mike reported the HQ door frame shifting during the landing animation. The
owning build now anchors one authored open doorway and slides the two closed
panels inside its fixed aperture. All 16 opening/closing poses keep exactly
identical pillars, lintel and threshold; 384x384 cells, fixed pivot, native
integer crop/translate/composite. No repaint/resampling. Raw source preserved.
Only 16 door PNGs changed; all other registered images stayed byte-identical.
Registry and provenance rebuilt through build_hq_landing_1010.py. Renderer,
pilot art, dialogue and timing are unchanged. Native 21/0, zero page/console/
asset errors; zero changed fixed pixels, smooth panel reveal, actual door
opening/closing, all nine pilots and ending continuation verified. Onion and
native entry screenshots inspected. Full suite 8256/0, final success banner,
exit 0; syntax checks pass. See docs/HQ_LANDING_1010.md and
 docs/qa/hq_door_1010.json. Review:
http://127.0.0.1:8794/docs/previews/hq_landing_1010/index.html
Prior work/staging 7/8 and safety stash preserved. Local only, no commit/push.


## October 10: HQ landing camera and next-scene fade (LOCAL ONLY)

Mike requested dynamic zoom during landing and physical entry, then a fade to
the next scene. assets/hq_landing_1010.js now moves one proportional camera
from the wide approach to a 3x door close-up, following the authored pilot route.
Continuous cubic interpolation and source bounds prevent jumps/uncovered edges;
captions stay fixed. World roots and the stabilized doorway remain unchanged.
After door closure, homecoming fades out 25.70-26.40s; the survivor scene fades
in over 0.65s. Ordinary campaign final card also fades in; Arcade remains direct.
Preview adds Doorway/Next scene controls, endpoint30.8s. All nine pilots verified.
Full suite8256/0, final success summary/exit0; native32/0, preview9/0, zero page/
console/asset errors.28.40s actual-clock recording reaches the next scene and
its frame film was inspected. Media is silent; interactive review has sounds.
No sprite/registry/game.js/test_fl.js changes. LF/CRLF and staging7/8 retained.
See docs/HQ_LANDING_1010.md and docs/qa/hq_camera_1010.json; media/logs in
_shots/hq_camera_1010. Review:
http://127.0.0.1:8794/docs/previews/hq_landing_1010/index.html
Prior work and safety stash preserved. Local only, no commit/push.


## October 10: Generated and animated satellite survivor (LOCAL ONLY)

Mike requested better generation/animation for the survivor on the damaged
satellite dish. New wide and close plates preserve the setting;32 crawl,
16 coil/charge,16 upper-left launch and16 emerald contact-effect poses preserve
its black-liquid/metal-shard/emerald-core identity. All80 sprite cells are
384x384 with a fixed192,192 physical core. Original RGBA pixels are only cropped,
padded and translated; no per-frame fit, interpolation, rotation or drawn trails.
Builder build_survivor_1010.py owns82 loose cells and survivor_art_1010.js.
Runtime survivor_1010.js loads before homecoming so its fade captures the new
victoryDish owner; clocks26.4..33.8 and later ending beats are unchanged.
Active ending resize updates the native viewport. Preview has Symbiote/Charge/
Launch controls and runs to34.5s;?scene=survivor opens the close-up.

Full suite8,269/0,final success banner,exit0 (prior baseline8,256).
Native17/0+preview12/0,zero page/console/asset errors; all80 animation cells,
opaque-canvas pixel composites,subpixel core registration,all nine pilots,
narrow layout,cues and ordinary/Arcade branches verified. An8.99s native engine
recording and36 timed frames plus all-frame contact sheets were inspected.
Movie is silent;interactive preview plays original sounds. Sources/exact prompts/
accepted and rejected generations preserved in _ART_SOURCES/survivor_1010.
Details docs/SURVIVOR_1010.md;portable evidence docs/qa/survivor_1010.json.
game.js/test_fl.js/homecoming art unchanged;LF/CRLF retained. All previous
work/staged7/8 and safety stash preserved. No commit/push.


## October20 — targeted older boss banks, terminal effects and Cole performance

17 older native encounters visually audited; upgraded Stage5 Eclipse bomber cannon windup/recoil/recovery and Stage6 cargo/Warhive shared turret bank. Existing combat owners/timings/warnings/audio/collisions preserved; native hit flashes/expiry and opaque wrecks verified. Three new PixelLab laser/ice/dark player terminal effects use actual victim hull; irregular fragments replace ice tiles. Respawn now releases old contextual canvases in either seat. Cole-only face/gesture banks preserve fixed source head identity; reporting restores full-body512x1024 source, squad retains closer framing. Other8 pilots await Mike's requested Cole likeness review.9 atlases/160slots; runtime1,033,324bytes. Native75/75, full8940/0/exit0, syntax clean; core/test/CommandUI hashes unchanged. PixelLab$0.3528+2daily, no jobs pending. Review _shots/performance_finish_1020/review.html; docs/PERFORMANCE_FINISH_1020.md. No push requested.



## October21 — Instructor card text fitting and black/red portrait frame

Mike requested safe scaling/centering for every B.O.B. dossier label and a black/red Instructor Cole portrait box. `ic20CardDraw` now maps explicit text apertures from the1200x832 authored template, bounds its overall proportional size to the available screen, and separates the part title from the rotating model. Ten independently centered/fit/clipped text blocks cover the title/subtitle, part name, six statistics and retirement line. The model has its own viewport. Tutorial objective/footer labels now fit their own bounds. Inset dialogue retains enough vertical room for the three longest four-line lessons; all17 lesson texts and runtime reactor feedback fit completely. Native logical selection and deploy controls remain.

The built-in image generator supplied the charcoal/black steel and red lamp treatment. The owning builder applies its palette only to the original green frame pixels in an explicit rim mask, preserving the exact portrait artwork, expressions, alpha and frame geometry. Four256-square `*-black-red.webp` exports; old green exports archived outside game assets in `_ART_SOURCES/instructor_bob_1020/palette_black_red_1020/previous-green-exports`. Two naturally greenish eye pixels are deliberately preserved. No original photos uploaded; no PixelLab charge. Source image, palette export audit and notes saved beside originals.

Native UI verification:41/41, four card selections at390x844,1366x768,1920x1080,768x1024; all10 text blocks centered and bounded, model/title and card/prompts clear, all lesson text fits, all4 portrait states decoded, actual selection/deploy controls. No browser errors. During testing, repaired the existing locked-pilot hover font guard (`typeof _pilotFace` before access); no other core changes. Required full regression8940/0/exit0 and syntax clean. Core game LF and test harness CRLF preserved. Cache instructor-bob-fit-black-red-1020. Updated review `_shots/instructor_fit_1020/review.html`; previous instructor review redirects here. No GitHub push requested.


## Chronos modular chaingun (October23)

- Canonical visible name is CHRONOS. Preserve legacy cronos asset/function IDs.
- Mike explicitly approved one separate chaingun module for Stage5 Chronos:
  whole authored body + independent rotary gun + foreground grip, not new limbs.
  Eight source-preserving rotor poses rev before firing and coast during rest.
- Preserve the native gun HP/Retina target and actual alpha hit mask/muzzle.
  Gun break stops its rounds/target; Chronos continues his native arsenal.
- Alternate straight-down rakes and centered fan volleys (Normal5/Hard7/Furious9).
  Keep warning reaction windows, dodge gaps and all3 authored FOV colors loaded.
  Rounds remain ordinary unshootable bullets; one audible native launcher per fan.
- The pickup/throw/catch owns its complete transition. Retain acquired gun through
  Chromium. Salvage radio waits during portrait dialogue instead of covering it.
- Sources/selection and rebuild ownership: docs/CHRONOS_MODULAR_1023.md.


## October 24 — encounter review corrections

See `docs/ENCOUNTER_REVIEW_1023.md` for the current player-requested modular HP, reachable rear weapons, Chronos live-dialogue/hammer rules, Dredger/Herald attacks and Dracodia teleport/rebirth sequence. Runtime owners are `encounter_revision_1023.js` and `dracodia_rebirth_1023.js`, loaded after their art manifest and prior encounter owners. Sources/provenance: `_BUILD_SOURCE/encounter_revision_1023/`. Full core suite: zero errors; native contract, authored-bank, live-render and twelve-film playback checks passed. Never restore Chronos dialogue pauses or make sonic pressure waves interceptable. Preserve the canonical Stage 5 / corrupted hammer designs.


### October25 — Chronos generated wide wave
Added C41 and an eight-cell 320x640 broad electrical wave bank (1280 square, fixed pivot, proportional render). Blue normal and red-white rage versions use authored launch/sustain/release frames. Removed Chronos spell/pillar selection and mega-wave side energy bombs. Disabled glow interception during wave rendering to prevent treating effect art as the boss. Wave collision samples visible bright opaque pixels; no old broad invisible rectangle. Native Chromium probe: 4/4, no page/console errors. node syntax checks pass. Full suite exits 1 before final summary: missing _BUILD_SOURCE/retired_art_archive_1022.cjs. Existing full-fight recording predates these changes.


### October25 — PixelLab smooth wave
User explicitly authorized upload. PixelLab job a99208a6-648c-4232-99fd-fd2dd53f0386 supplied24 sustained wave frames, blue-white with runtime red-white palette. Fixed320x640 cells, shared pivot, proportional scale; authored launch and breakup retained, 28totalframes. New wave_smooth.png and manifest_smooth.json registered together. Native focused six-second silent comparison at docs/previews/chronos_wave_smooth_1025/index.html; both colors inspected. Smooth frame/browser checks2/2 and original collision/pillar checks4/4 pass. Syntax passes. Full suite exits1 before summary due existing missing retired_art_archive_1022.cjs. Full fight recording unchanged.


### October25 — Rage chest orb and PixelLab storm
C42 holds authored rage cast plate5 through charge/thrust/beam/recovery, measured chest orb [130,88]. Shared c30Hand origin now drives warning, target lock, beam and collision. Orb cyan pixels ramp to red over1.35s before existing1.7s gather ends; charge/wave/thunder audio ownership unchanged. Replaced old enlarged lightning with8 PixelLab animated thin-branch bolt frames64x256, proportional render and staggered frame phases. Rejected three object-like candidates. PixelLab source aa53bb75-123c-4a80-b8d1-a0451c3c6b4c, animation066c261e-0c5c-43e4-9a7c-581b8244f4f0. Focused native preview docs/previews/chronos_orb_1025/index.html; orb-before-blast and origin checks plus frame/browser checks. Syntax passes; full suite exits1 before summary due missing retired_art_archive_1022.cjs. Full recording unchanged.


### October25 — Sequential storm and full rage showcase
C42 storm renders at most one bolt per0.38s beat across eight committed screen lanes, revealing top-to-bottom over0.14s and releasing before the next strike. Existing ambient storm/audio and wave damage preserved. Audible36s native checkpoint recording includes rage transformation, foreground alternating/dual palm barrages, background barrages, depth travel and chest-orb charge/wave. Seven delivery checks pass, no browser errors, decoded contact inspected. docs/previews/chronos_rage_showcase_1025/index.html and record_chronos_rage_showcase_1025.py. Syntax passes. Full suite exits1 before summary on missing retired_art_archive_1022.cjs.


### October25 — Keep both rage waves
C42 now owns alternate wave cycles only (cycle modulo6 below3): first orb blast, next original hand charge/thrust wave. C30 original gather/pose/hand socket restored for hand cycle. Sequential lightning shared by both. New50s audible native showcase verifies transformation, both palm depths, both wave types, single bolt and zero errors (9/9). docs/previews/chronos_both_waves_1025/index.html. Decoded hand charge inspected. Syntax passes; full suite exits1 before summary due existing missing retired_art_archive_1022.cjs.


### October25 — South throw, lightning transformation, space drift
C43 owns rage transformation drawing: authored full throw bank, downward jump offset, detached hammer travels vertically south, then authored rage charge frames. Accelerating PixelLab strikes replace shock rings/swirl/burst; large finishing strike at92% locks red palette. Old C30 draw/CG burst functions retained via C43 legacy references for future reuse. Native low-health damage overlay suppressed only while transforming. Damage and hit-test guards reject hits until charge completion. Gentle live position bob applies at all Chronos depths/forms; native sockets follow. Probe4/4 including actual hammerBossDamage rejection; audible50s full rage showcase9/9, no browser errors. docs/previews/chronos_transform_1025/index.html. Syntax passes; full suite exits1 before summary on existing missing retired_art_archive_1022.cjs. No commit/push.


### October25 — Always hand-wave, longer explosive transformation
C44 disables the orb variant so every rage wave uses authored hip gather/thrust. Regular mega charge/beam now uses same pose banks with neutral metallic recolor preserving cyan lights, blue-white beam and updated muzzle/collision origin. C29 charge clock extended4.8 to7.2s. C44 blends matching regular/red authored rage plate RGB over24steps, preserving alpha, outlines and pivot. C43 restores saved red fxBurst once at92% alongside final lightning while invulnerable. New32s audible checkpoint clip and browser checks pass; normal beam4/4 and rage showcase8/8, no browser errors. docs/previews/chronos_kame_1025/index.html. Full test suite still exits1 before summary due missing retired_art_archive_1022.cjs.


## October26 Stage1 paired entrance
Mirrored jet arrival, brief row and outward aimed gunfire now owned by fb9SwoopTick. See docs/JUNGLE_PAIR_1026.md for verification and existing suite blocker.


## October26 rebel cloak / Decker wall / heavy projectile revision
assets/rebel_revision_1026.js replaces the team-cloak rescue with a live reflective wall supply box, adds frame-indexed spectre cloak, destructible energy attacks/Jace helix counterburst, and actual heading cells with separated north/south flight. See docs/REBEL_REVISION_1026.md for ownership, art provenance, probes and the existing full-suite blocker. Dark weapons remain deferred.

October26 wall correction: narrow center divider, ship crossing blocked, two-way reflected fire, beam clipping, actual 1015 pixel glow and independent shared-mixer energy hum. See docs/REBEL_REVISION_1026.md.


October26 rebel animation correction: authored forward attack/evasion frames, matched projectile sockets/muzzles, Rook chaingun art/recoil, Kaia charge/release, eased Voss dash/return, and Decker cast/build/10-second wall/fade. Owner assets/rebel_revision_1026.js; evidence docs/REBEL_REVISION_1026.md. No game.js or atlas changes. Required suite remains blocked by missing retired_art_archive_1022.cjs.
