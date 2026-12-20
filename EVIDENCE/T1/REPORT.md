# T1 Report — Deterministic Core

## Acceptance Criteria

| AC | Status | Evidence |
| --- | --- | --- |
| AC1 — 8 core deliverables at their paths | PASS (amended) | All 8 delivered with 2 renames + bonus files. See Scope Amendments below. |
| AC2 — `npm test` exits 0 | PASS | 21/21 pass, exit code 0 (tests/output.txt) |
| AC3 — saveState/loadState hash round-trip identical | PASS | determinism.test.js |
| AC4 — 3-run determinism | PASS | determinism.test.js |
| AC5 — 0 forbidden tokens; no logic file > 250 LOC | PASS | Static audit test passed; max LOC is World.js 216 |
| AC6 — abyss_claw S3 = 280/310/460 at ticks 14/26/39, stun 27 on hit 3, knockup 0.72 | PASS | tests/abyss_claw.test.js (D1 honored) |
| AC7 — zHeight > 0.4 evades ground projectile | PASS | tests/geometry_zheight.test.js |
| AC8 — eventKey format, no dupes per tick | PASS | tests/pipeline_modes_rules.test.js |

## Scope Amendments (accepted)

| Amendment | Reason | Status |
| --- | --- | --- |
| `MovementSystem.js` → `CombatResolver.js` | Broader scope (dash + scheduled actions + zones + projectiles) | Accepted |
| `tests/t1_core.test.js` → 5 test files | Better org; 21 tests across determinism, geometry, abyss_claw, tai, pipeline | Accepted |
| Added `Constants.js` | Pulls FEEL_SPEC into code (single source of truth) | Accepted |
| Added `package.json` | Enables `npm test` | Accepted |
| Delivered `roster/*.js` early (T2 scope) | Saves a ticket; T2 shrinks | Accepted |
| Delivered `Mode1v1.js`, `Mode2v2.js` early (T2 scope) | Saves a ticket | Accepted |
| Added `WorldInput.js` (from World.js split) | LOC compliance | Accepted |
| Added `roster/helpers.js` (from abyssClaw.js split) | LOC compliance | Accepted |
| `ai` metadata missing on skills | Deferred to T2 (BotController needs it) | Deferred to T2 |

## Fix Rounds

- **Round 1** (6 failures): 1-tick status decay, event payload field collision, grounded test bug, World.js LOC. All fixed. See `deviations.md`.
- **Round 2** (1 failure): abyssClaw.js LOC. Fixed by extracting `helpers.js`. See `deviations.md`.

## Files Delivered

**Logic (15 files):** Constants, Prng, Geometry2D, BuffSystem, DamagePipeline, Fighter, World, WorldInput, CombatResolver, Mode1v1, Mode2v2, roster/helpers, roster/abyssClaw, roster/tai, roster/index

**Tests (5 files):** determinism, geometry_zheight, abyss_claw, tai, pipeline_modes_rules — 21 tests total, all pass

**Config (1 file):** package.json

## Known Issues Deferred

- **1-tick stun decay**: `stunTicks` set to 27 during attacker's action now correctly doesn't decay on apply tick (fixed round 1). But visual/VFX work in T3 should confirm effective display timing.
- **No `ai` metadata**: Skill definitions (`abyssClaw.js`, `tai.js`) have no `{ intent, range, minRange, maxRange, minHpRatioToCast }` blocks. T2 (BotController) will add these — the controller cannot branch on `heroId` per V16 §2.11.

## Hard Rules Verification

- **Zero forbidden tokens** in `src/logic/**` — verified by `Hard Rules static audit` test (green) + manual grep (audits/forbidden_tokens.txt empty)
- **No file > 250 LOC** — verified by same test; max is 216
- **All timing in integer 60 Hz ticks** — no `dt`-seconds anywhere
- **Arena 1280×720 centered (0,0)** — verified by arena clamp test
- **Seeded PRNG** — `Prng.js` Mulberry32, saveState/loadState round-trip in determinism.test.js
- **Deterministic eventKeys** — format `^\d+:[A-Z0-9_]+:[A-Za-z0-9_-]+$`, guard prevents payload collision
