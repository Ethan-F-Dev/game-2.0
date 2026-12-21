# T2 Deviations & Accepted Amendments

All items below are scope amendments relative to the T2 packet. Each was reviewed and accepted at T2 close (2026-12-21).

## Amendment 1 — BotController is stateful (not stateless)

**T2 packet said:** "Must be stateless across getInput calls... All decision state derives from world state on each call."

**Delivered:** BotController has `this.memory = new Map()` storing per-fighter:
- `strafeDir` — current strafe direction (1 or -1)
- `nextStrafeFlipTick` — next tick to flip strafe
- `nextCastAllowedTick` — cast pacing (reaction-time jitter)
- `stationaryWaitTicks` — wait counter for `preferStationary` skills
- `lastTargetId`, `lastTargetX/Y`, `lastTargetTick` — target position history
- `targetVx`, `targetVy` — target velocity for projectile lead

**Why accepted:** Determinism preserved via `saveState()` / `loadState()` on BotController. The 3-minute 10,800-tick test runs 3× with the same seed and produces identical `botState` snapshots across runs. Rollback compatibility (T5+) needs the same save/load. The temporal state enables better AI (strafe patterns, target lead) without breaking determinism.

**Spirit of original rule satisfied:** "no hidden nondeterminism that breaks rollback" — snapshot round-trip is tested.

## Amendment 2 — `ai` metadata enrichment beyond V16 Snippet 7

V16 §2.11 Snippet 7 showed: `ai: { intent, range, minRange, maxRange, minHpRatioToCast }`.

**Delivered additions** (all semantically declarative, no heroId branching):

| Field | On which skill | Purpose |
|---|---|---|
| `priority` | all skills | Rank skills by cast desirability (higher = prefer) |
| `idealRange` | tai s1 | Bot aims zone at the castOffset distance |
| `projectileSpeed` | tai s2 | Bot leads moving targets by `dist / speed` ticks |
| `preferStationary` | tai s2 | Bot briefly holds movement to trigger stationary-zone bonus |
| `maxSelfHpRatio` | tai s3 | Defensive ult gating (cast only when hp falls below) |

**Why accepted:** All are declarative metadata read by the generic bot. Zero heroId branching. Extends V16 pattern naturally.

## Amendment 3 — Test file renamed

**T2 packet said:** `tests/t2_bot.test.js`

**Delivered:** `tests/bot_controller.test.js` (288 LOC)

**Why accepted:** Clearer name — describes what's tested (BotController) not just the ticket number.

## Amendment 4 — 6 tests delivered instead of 3 minimum

**T2 packet said:** 3 minimum tests (ai metadata present, zero heroId branching, bot-vs-bot 3-min match).

**Delivered:** 6 tests (added: synthetic third hero agnosticism, hazard/projectile evasion, decisive duel determinism).

**Why accepted:** Better coverage. No LOC issue — test file is 288 lines (tests/ is not checked by the ≤250 rule; only `src/logic/**` is).

## Amendment 5 — `createEndlessDuelMode` test helper

**T2 packet said:** "3-minute headless bot-vs-bot match" — implied normal Mode1v1.

**Delivered:** Custom `World.mode` object with respawn behavior — so the full 10,800 ticks exercise combat instead of ending at first KO.

**Why accepted:** Tests the 3-minute determinism claim properly. `World` supports `config.mode` override (T1 design). Both heroes get multiple KOs, all 4 skills cast. No production behavior change.

## Amendment 6 — `BotHelpers.js` extraction (LOC fix)

**Problem:** Initial BotController.js = 285 LOC (failed Hard Rule 7's 250-line limit).

**Fix:** Extracted 4 pure helpers + 2 constants to `src/logic/BotHelpers.js` (133 LOC):
- `evaluateSkill(skillDef, state)`
- `computePreferredRange(skills, selfHpRatio, enemyHpRatio)`
- `computeHazardVector(world, fighter, strafeDir)`
- `computeAimAngle(fighter, target, mem, dist, ai)`
- Constants: `WALL_MARGIN`, `PROJECTILE_LOOKAHEAD_TICKS`

**Also renamed:** local variable `ctx` → `state` / `evalState` in BotController — `/\bctx\b/` matches the forbidden-token list (canvas context pattern). Caught before it became a failure.

**Result:** BotController.js 177 LOC, BotHelpers.js 133 LOC. All tests pass. Zero behavior change.

## What Was NOT Changed

- T1 core files untouched (World, Fighter, DamagePipeline, etc.)
- T1 tests untouched (all 21 still pass)
- Hero combat numbers untouched (abyss_claw S3 D1, tai atk cd 25, tai passive heal unchanged)
- No new dependencies
- No rendering code, no DOM, no browser APIs in `src/logic/**`

## Known Issues Deferred

None for T2. For future tickets:
- **T3**: renderer consumes `world.events[]` via `processedKeys` dedup — events are emitted by T1/T2 already
- **T5** (netcode): `BotController.saveState/loadState` ready for rollback snapshot inclusion
