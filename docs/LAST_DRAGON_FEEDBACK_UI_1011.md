# Last Dragon — reaction animation and arcade UI, October 11

Play `http://127.0.0.1:8787/last-dragon/`, or double-click `PLAY_LAST_DRAGON.bat`. The standalone demo lives in `last-dragon/`. This pass builds on the accepted combat revision described in `LAST_DRAGON_COMBAT_1011.md`.

## Visible behavior

Damage flashes Soku, the enemy, Kurogane, or the particular damaged boss module as a bright warm-white silhouette for 160 ms. Soku's protection blink starts after the solid hit flash. Light damage plays recoil, bracing and recovery; heavy damage launches Soku or a surviving enemy, then plays falling, prone and successive get-up poses. A fallen enemy's health indicator follows its lowered body.

Player and enemy deaths collapse into authored corpse poses, flash exactly three times, and disappear. The three flashes begin after the 480 ms collapse; each visible/off interval lasts 120 ms. The body disappears at 1.2 seconds. Soku spends a life and respawns at 1.4 seconds, or reaches game over when lives are exhausted. Head/leg finishers retain severed anatomy in the new prone corpse poses, with the existing option controlling severed parts.

Kurogane uses 32 complete authored plates for idle, eight walk phases, punch anticipation/contact/recovery, blade anticipation/contact/recovery, recoil and collapse. Both attacks apply damage on their visible contact pose. His body begins its three-flash disappearance at 1.38 seconds, disappears at 2.1 seconds, and completes the existing explosion sequence before stage clear at three seconds. The missile and laser pods follow registered shoulder sockets on every live pose and remain independently destructible. The projectile core rectangle now follows the leaning torso so it cannot intercept a shot before that shot reaches the visible rear shoulder socket.

Soku has separate complete hand, steel and fire reaction/traversal banks. Crouch walking has eight distance-driven phases with alternating leading legs in each stance. Normal walking retains its six authored phases. Launch, ascent, apex, mild/steep descent and four landing poses follow the actual trajectory. Up + Space reaches raised walkways; Down + Space plays step-off and falling poses before landing on the lower plane. A real floor-crossing bug that skipped landing frames near the floor was fixed by retaining the previous grounded state during integration. Folded airborne legs remain above the physical pivot instead of pulling the character's body down.

The four enemy types interleave their existing walk poses with new in-between poses for eight phases. Their anticipation, contact and follow-through have additional authored frames. Light recoil and heavy knockdown/get-up states use each enemy's own identity, colors and weapon. The new banks match the original body scale to avoid a size jump when switching frames.

## Interface

The generated blue/gold dragon logo and Soku key art introduce Begin Mission, Combat Manual and Options. The live HUD displays Soku's portrait, health with a delayed damage trail, three life jewels, chi and Dragon Fire readiness, guard, score, weapon stance, shuriken, combo progress and fire duration. Kurogane's panel shows core health, reactor overdrive and separate missile/laser health.

Pause, the Moves/Options tabs, game over and the mission report use the same palette and authored dragon insignia. The report displays actual score, enemies defeated, modules broken, parries and elapsed time. Sound, master volume, arcade finishers and scanlines apply immediately and persist on the device. Fullscreen is available from Options and the live footer. Returning from the manual restores its previous game phase.

The manual can also open from game over or stage clear without being covered by the report. Opening it during a pending death pauses that death clock; returning with B completes the same death and spends exactly one life. A corpse keeps its proper pose, flash state and disappearance while the manual is open.

Menus have one selected item and support keyboard, pointer and the existing gamepad adapter. Existing generated D-pad, A, B and Start art supplies prompts; physical keyboard assignments stay in the manual. B is Back and Backspace remains outside navigation. Small-screen help and settings scroll inside the 16:9 game surface. The desktop render remains 1920 × 1080, with the original encounter coordinates.

## Art ownership and export

Built-in imagegen generated the new original raster poses and UI art. The approved Soku and existing authored enemy/Kurogane designs were supplied as identity references. Sources and excluded candidates remain in `last-dragon/art/source/`. Exact new prompts are retained in `feedback_prompts_1011.json`, `feedback_corrections_1011.json` and `feedback_low_fire_prompt_1011.json`. The previous authorized SpriteCook imports are unchanged; no additional upload or SpriteCook animation was needed in this pass.

The owner is `python last-dragon/tools/build_art.py`. It calls the prior motion/combat registrars and `build_feedback_1011.py`, then writes `art/manifest.json` and `js/art.js` together. Every new sprite cell is an even 512 × 512 canvas, with a fixed pivot and one proportional scale per source bank. Registration records preserve source rectangles, translations, physical anchors, scale and transparent bounds. The boss's two source banks each use one proportional scale and match the same body height. Cropped finisher corpses reuse the authored prone pixels.

| New banks | Registered cells |
|---|---:|
| Soku hand/steel/fire reactions | 48 |
| Soku hand/steel/fire traversal | 48 |
| Soku eight-phase hand/steel/fire crouch walk | 24 |
| Four enemy motion/reaction banks | 64 |
| Kurogane motion and combat plates | 32 |
| Authored prone finisher crops | 8 |
| Total | 224 |

This revision adds 18 banks and nine individual UI images. The retained manifest now contains 71 assets and 679 registered cells. Soku and enemy banks share pivot `(256, 448)`; Kurogane uses `(256, 464)`. Full weapon tips, flame blades, outlines, anatomy and transparent padding were retained. Rejected candidates remain as provenance and are excluded from playback.

The gunner's final prone source faces the opposite direction from its lead-in. Per-frame direction metadata, shared by its finisher crops, preserves head-side continuity without modifying the authored pixels or changing scale.

## Verification

Final native Chromium results and the preserved workspace/core checks are recorded in `qa/last_dragon_feedback_ui_1011.json`. Temporary screenshots, animation reels and logs live under ignored `_shots/last_dragon_feedback_1011/`.

| Probe | Final result | Evidence under `_shots/last_dragon_feedback_1011/` |
|---|---|---|
| `probe_last_dragon_regression_1011b.py` | 94 passed, 0 failed | `regression_current/results_full.json` |
| `probe_last_dragon_feedback_1011.py` | 61 passed, 0 failed | `focused/results.json` |
| `probe_last_dragon_art_1011b.py` | 5 passed, 0 failed; 224 cells | `art_native/results.json` |
| `probe_last_dragon_death_direction_1011.py` | 3 passed, 0 failed | `death_direction/results.json` |
| `probe_last_dragon_ui_edges_1011.py` | 8 passed, 0 failed | `ui_edges/results.json` |
| `probe_last_dragon_route_1011.py` | Full stage clear | `route/results.json` |

These total **171 passed browser checks and zero page, console or missing-asset errors**. All 224 new cells were rendered and every new bank inspected through the actual Phaser renderer. All 32 boss plates were also reviewed with attached pods. Native captures cover player/enemy reactions, knockdown/get-up, crouch walking, jump/ascent/descent/landing in three materials, raised-plane jumps and drops, three-flash deaths, both boss strikes, normal/fire combos and the UI at desktop, landscape and portrait sizes. The gunner follow-up compares actual sprite pixels against the same native scene with that actor hidden; its amber visor remains on the same side of the pivot through the prone-to-corpse transition in both facings.

The full-route input bot retained all twelve enemies and normal damage rules. It cleared in **66.8 simulated seconds**, destroyed both boss modules, took 58 damage before checkpoint healing, and finished with **100 HP and all three lives**. It used no teleport, forced kill, health edit, enemy removal or granted protection. Later changes only correct corpse direction and manual overlay/phase restoration; encounter, combat and physics rules are unchanged. Focused fixtures separately position actors, control clocks/phases and apply damage through live rules; some regression fixtures grant protection. They isolate mechanics rather than establish difficulty.

An intermediate focused run's five failures were fixture expectations: higher roofs catch the descent before steep-fall pose 7, and two boss reels ended just before recovery completed after hit pause. Its record remains in `focused/diagnostic_fixture_results.json`. The corrected trajectory expectations and complete recovery captures pass in the final 61-check run.

All ten standalone JavaScript modules and `assets/game.js` pass syntax checking. `node _BUILD_SOURCE/test_fl.js` exited 0 and reached its final banner with **8,464 successful assertions and zero failures**. The core runtime retains its initial SHA-256 hash. The shared test suite and root page changed independently during this session; their incoming local work was preserved. This Last Dragon work did not edit those core files, and the required suite ran after the current test file was saved. Existing staged, unstaged and untracked work was preserved. No commits, pushes, repository copies or worktrees were made.

Physical controller hardware and human difficulty/animation feel remain for human play. Virtual gamepad checks exercise the real adapter, and headless stepping does not establish a hardware frame-rate guarantee.
