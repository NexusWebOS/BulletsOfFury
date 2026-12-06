# Chronos living body (CM1206) and committed fighter charge, December 6, 2026 (Claude Code)

Took over the in-progress Stage 5 Chronos rebuild (CA1205: `chronos_arsenal_1205.js`,
`chronos_strike_1206.js`, uncommitted Codex work in this checkout). Codex's last write was
06:28; nothing below edits its art, and the only edit inside its owner is the charge-steering fix.

## 1. Living body: PixelLab hover, recoil and glide lean

**Problem.** Through the gun form and the Chromium form, Chronos was one frozen stance cell
(`unfold_identity` 14 / `chromium_identity` 6). He glided between firing lanes like a statue;
only the held rotor turned.

**Art.** Six PixelLab `animate_image` jobs, each made from the exact stance cell (128x216 crop
at (104,56) of the 336 cell), through the repo's own client (`_BUILD_SOURCE/pixellab_mcp.py`,
credentials stay in the Codex config). The helper is `_BUILD_SOURCE/chronos_pixellab_1206.py`.
Requests, job ids and every returned frame are kept in `_ART_SOURCES/chronos_pixellab_1206/`.
About 24 generations used.

| Loop | Frames | Notes |
|---|---|---|
| hover | 8 | Gentle bob, breath, core pulse. Pinned to the stance as the last frame so it loops. |
| fire | 6 | Shoulder and arm recoil. The first prompt was **rejected**: PixelLab invented muzzle blasts and darkened the core (`*_fire/`). The kept jobs are `*_fire2/`, with "no effects, core stays bright". |
| lean | 3 | Progressive bank to the right. Frames 4–6 of that job turned into a stumbling leg kick and are not used. Left lean is the whole-pose mirror. |

`_BUILD_SOURCE/build_chronos_motion_1206.py` places each frame back at its crop offset, so the
cell, pivot [168,104] and scale are unchanged. It makes alpha hard and writes per-frame `spans`
and white hit masks. Against the stance it measures:
- the **gun** offset, which the rotor and shot origin follow;
- the **torso** offset, which the stance's own lamp/core light overlay follows on hover and fire frames.

The output is 20 frames per form, in `assets/game/shared/combat/chronos_motion_1206/` and
`assets/chronos_motion_art_1206.js`.

**Runtime** (`assets/chronos_motion_1206.js`, after `chronos_strike_1206.js`) is draw and
silhouette only:
- **Pose:** firing → recoil (16 fps); lateral speed → eased lean; otherwise hover (9 fps).
- **Scope:** active only in the gun and Chromium forms, outside transforms, intro, repair,
  hover, ball and every rotary/strike pose.
- **Overlays:** on lean frames the gun is redrawn at an angle, so the spinning rotor overlay sits out.
- **Hits:** the hit test swaps in the drawn frame's silhouette, and the white flash uses that frame's mask.
- **A/B:** `window.CM1206_OFF=1` restores the frozen stance.

## 2. The fighter charge flies its warned lane

**Problem.** After the fighter's warning committed, `ca1205FlightTick` kept steering the charge
toward the ship at 46–58°/s, at up to about 905 px/s on Furious. A player who left the warned
column was still run down.

| Furious run (telegraph-respecting pilot) | Charge hits | All hits |
|---|---|---|
| Before | 25 | 38 |
| After | **0** | **7** |

**Fix.** The charge now flies straight down the committed lane. Pre-commit aim steering,
speed, rounds and payloads are unchanged, and the charge still kills anyone who stays in the lane.

Finding it took call stacks: the hits were the generic boss body contact
(`game.js` `updatePlay` → `target17BossContact` → `bossHitTest`, the jet's real silhouette),
not the rounds or bombs. The plasma bomb's reticle was checked and matches its blast radius
(37–45 px, 1.04 s fuse).

## Verification (real Edge Chromium, `tools/qa/chronos_1206/`)

- **`play.py`** plays the whole fight with a pilot that dodges rounds and leaves a warned fighter column.
  - Observer run: no errors.
  - Mortal Normal: dead at 309 s with 6 hits.
  - Mortal Furious: dead at 336 s with 7 hits.
  - Each hit is logged with the form, attack, nearest round, boss distance and call stack.
- **`clip.py`** films a CM1206 off/on GIF. Fights aren't deterministic, so it is a side-by-side, not a frame-matched A/B.
- **`node _BUILD_SOURCE/test_fl.js`:** 8,973 ok, exit 0.

## Seen but not changed (for the next pass)

- **Normal:** the gun form barely plays. Chromium starts at full HP right after the intro (by design, "chromium-opening").
- **Off-screen:** in some hover, rotary and rage moments Chronos sits partly off-screen or behind asteroids.
- **Hit flash:** the whole-body white flash blanks him in about 1 of 9 frames under steady fire.
- **Not playtested by hand:** the remaining hits are rotary chaingun rounds my simple dodger misses.

Nothing here is committed: this checkout also holds Codex's uncommitted rebuild.
