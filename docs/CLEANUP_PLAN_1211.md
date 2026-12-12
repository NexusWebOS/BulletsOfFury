# Code cleanup plan — 2026-12-11

**Goal:** make each change touch one obvious file, and make the test suite run the same
program the browser runs. **No gameplay changes.** Each step proves the game is identical
before and after, and lands as its own commit.

Scope: the whole game, Stages 1–9 (Mike, Dec 11: no demo scope).

## What was measured (commit 55bf7a8)

| Fact | Number |
| --- | ---: |
| Scripts loaded by `index.html` | 762 (+5 inline) |
| …of those, art-data files (`*_art_*.js`, frame tables only) | 277 (34 MB) |
| Engine functions in `game.js` | 3,041 |
| Engine functions reassigned by later layers | 687 |
| …reassigned 5 or more times | 93 |
| `stageLoadBegin` wrappers | 223 (221 just add asset keys) |
| `beginStage` / `updatePlay` wrappers | 100 / 98 |
| `drawEnemy` / `drawCombatFinalProjectile` / `drawBullets` wrappers | 52 / 53 / 21 |
| `*_OFF` kill switches | 35 |
| `assets/*.js` files not loaded at all | 9 |
| Scripts the Node suite (`test_fl.js`) actually boots | `game.js` + 16 hand-listed |
| `CLAUDE.md` size | 8,814 lines / 887 KB |
| Unmerged branches / outside worktrees | 23 / 3 (+1 prunable) |

Layer age by filename date: September 39, October 539, November 128, December 38, undated 17.

### What this costs today

- **Tests miss most of the game.** The suite boots 17 of 762 scripts, so ~745 layers are only
  checked by one-off browser probes. A green `BUILD OK` doesn't mean the browser runs the same code.
- **Every change is an archaeology job.** To know what `updatePlay` does you have to read 98
  wrappers in load order. Each new fix adds wrapper 99, which is why fixes keep getting slower.
- **The notes cost more than they save.** `CLAUDE.md` is a session log with newest entries
  prepended. At 887 KB, sessions only see a fraction of it, and the rules in it are buried.

## Ground rules for every step

1. Behaviour-identical. If a step finds a bug, write it down and fix it in a separate commit.
2. Each step has a mechanical before/after check (listed per phase). Fights aren't deterministic,
   so don't compare play sessions. Compare frozen state, lists and single drawn frames, as PFX13 did.
3. One commit per step, small enough to revert alone. Work on a branch (`cleanup-1211`), and merge
   to `main` after each phase passes.
4. Run `node --check`, `test_fl.js`, and the phase check before every commit.
5. Freeze feature work while Phases 3–4 run. Claude Code and Codex sessions often leave
   uncommitted edits in `assets/`, and a merge pass on top of them will collide. Start each
   phase from a clean `git status`.

## Phase 0 — safety net (1 session)

Build `_BUILD_SOURCE/golden_1211.py`, a headless-Edge recorder that loads the real `index.html`.
For every stage on Easy/Normal/Hard/Furious it records:

- the final asset key list from `stageLoadBegin(n)`, sorted
- the state snapshot right after `beginStage(n)`: enemy table, schedule, flags on `run`, boss config
- one frozen frame each of the title, pilot select, and each stage's first 3 s, drawn from the same
  seeded state, saved as PNG plus hash
- the console error list at boot

Serve the game with a `ThreadingHTTPServer` with a large `request_queue_size`. Plain
`python -m http.server` refuses most of the ~760 script requests and fails to boot at random.

Save the output as `docs/qa/golden_1211/` and record its own hash. Every later step re-runs it and
must match exactly, except entries the step explains.

## Phase 1 — free removals (half a session)

- Move the 9 unloaded `assets/*.js` files into `UNUSED_ASSETS/js_1211/`. Note: `s6_bomber_1206.js`
  was superseded by BC1206, and `stage9_schedule_1101.js` should get one check that nothing names it.
- Triage the 23 unmerged branches and 3 outside worktrees with Mike: merge, archive as a tag, or
  delete. Remove the prunable scratch worktree.
- Move the 17 `_shots`/scratch-style outputs out of the tree if they're tracked.

Check: golden identical (nothing loaded changed).

## Phase 2 — tests boot the real game (1 session)

Replace the hand-written `run(...)` list in `test_fl.js` with the script list parsed from
`index.html`, in order. Expect breakage: browser-only layers will need a small DOM/Image/Audio
stub, and old assertions written against bare `game.js` will fail where later layers changed behaviour.
Each failing assertion is either updated to the shipped behaviour, with a one-line note, or reveals
a real bug, which gets logged.

Check: suite boots all 762 scripts with 0 load errors; same assertion count or a listed delta.

## Phase 3 — hook tables for the hottest chains (2–3 sessions)

Add `assets/core/hooks_1211.js`, loaded right after `game.js`, with ordered registries:

```js
BOF.stageAssets[n]  // arrays of asset keys, replaces the 221 key-adding stageLoadBegin wrappers
BOF.onBeginStage    // [{id, fn}] in today's load order
BOF.onUpdatePlay    // pre/post lists
BOF.drawEnemyHooks  // per-kind draw overrides
```

`game.js` calls each registry once at the point where the wrappers ran.

Order, easiest and most checkable first:

1. **`stageLoadBegin` (223).** Convert to data with a script. Each wrapper's added keys become rows
   in `BOF.stageAssets`. Check: phase-0 key lists identical for every stage and difficulty. This
   step alone removes ~220 function wrappers and can be done mechanically.
2. **`beginStage` (100)** and **`setState` (35):** move to ordered hook lists, keeping order.
   Check: the post-`beginStage` snapshots are identical.
3. **`updatePlay` (98), `spawnEnemy` (39), `killEnemy` (17):** hook lists with the same order.
   Check: snapshots after N fixed `updatePlay` steps from frozen seeded state, both ways.
4. **Draw chains (`drawEnemy` 52, `drawCombatFinalProjectile` 53, `drawWorld` 37, `drawBG` 30,
   `drawBullets` 21):** per-kind lookup tables instead of "if not mine, call previous". Check:
   frozen-frame pixel diff = 0.

A wrapper that does something besides add-and-pass-through stays a wrapper for now, and gets listed.

## Phase 4 — one file per stage and concern (all nine stages)

Once Phase 3 has turned the wrappers into hook registrations, merge Stage 1–3 layers into
`assets/stages/stage1/{waves,bosses,fx}.js` (and so on), in the same order they register today.
Art-data files go into one `assets/art/<stage>.js` per stage, or JSON loaded by the existing
asset-path loader. Keep the old filenames in a comment header on each section so history is searchable.

Check: golden identical; script count per stage drops from hundreds to dozens.

## Phase 5 — kill switches and notes (half a session)

- 35 `*_OFF` flags: keep the ones that serve as a real option (accessibility, difficulty); delete
  the rest and their off-paths after Mike confirms each layer is approved.
- Split `CLAUDE.md`: move the dated session log to `docs/CHANGELOG.md` (no content lost), and keep
  `CLAUDE.md` under ~300 lines: rules, traps, routing, how to test. Do the same for `AGENTS.md`.

## Rules from now on (go into the slim CLAUDE.md)

- Never reassign a core engine function. Register a hook or add a data row.
- New stage behaviour goes in that stage's file, not a new dated top-level file.
- A change isn't done until `test_fl.js` (booting the full game) and the golden pass.

## Out of scope

- Splitting `game.js` (4.8 MB) itself. Worth doing after Phase 4, not before.
- (Stages 4–9 are in scope with 1–3; no separate later pass.)
- Any balance, art or content change.

## Rough cost

More focused sessions, since the whole game is in scope. Phases 0–2 (about 2.5 sessions) already pay back on every
later session, so they're worth doing even if nothing else is.

## Done on Dec 11 (QA1211)

QA and fixes ran ahead of the layer refactor: Phoenix, corrupted Chronos, brain, weapons, Storm Sovereign gate and the renderer perf pass. Details are in the CLAUDE.md entry for December 11. Phase 2 has started: `_BUILD_SOURCE/test_full_game.js` boots all 763 scripts, but its full sweep is not yet a passing gate. Phases 3–5 (hook tables, per-stage files, kill switches, splitting CLAUDE.md) are not started.
