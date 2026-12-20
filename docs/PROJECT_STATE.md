# Campus MOBA — Project State

Last updated: T1 — 2026-12-20

## Current Phase
Phase 1 (per docs/PHASE_ROADMAP.md) — Deterministic Core complete

## Completed Tickets
- [x] T0 — Freeze & Extract — EVIDENCE/T0/
- [x] T1 — Deterministic Core — EVIDENCE/T1/

## File Inventory

### Logic (src/logic/)
- `Constants.js` (179 LOC) — canonical 60 Hz sim & arena constants
- `Prng.js` (27 LOC) — Mulberry32 seeded PRNG
- `Geometry2D.js` (39 LOC) — V16 §2.11 analytical collision
- `BuffSystem.js` (129 LOC) — dirty-flag stats, buffs, shields, CC
- `DamagePipeline.js` (123 LOC) — shield-aware 5-stage resolution
- `Fighter.js` (126 LOC) — canonical fighter state factory
- `World.js` (216 LOC) — 60 Hz deterministic engine + saveState/loadState
- `WorldInput.js` (56 LOC) — input handler (extracted from World.js)
- `CombatResolver.js` (174 LOC) — dashes, scheduled actions, zones, projectiles
- `Mode1v1.js` (58 LOC) — 1v1 win rules + Overtime gate
- `Mode2v2.js` (76 LOC) — 2v2 team elimination + Overtime gate
- `roster/helpers.js` (57 LOC) — shared hero-agnostic helpers
- `roster/abyssClaw.js` (212 LOC) — 0.駭爪 hero (D1 S3: 280/310/460 @ 14/26/39)
- `roster/tai.js` (200 LOC) — 1.泰 hero (D1: atk cd 25 ticks)
- `roster/index.js` (20 LOC) — ROSTER_BY_ID registry

### Tests (tests/)
- `determinism.test.js` (96 LOC) — bit-exact replay + rollback + perf
- `geometry_zheight.test.js` (72 LOC) — sector, projectile, Z-evasion
- `abyss_claw.test.js` (122 LOC) — full kit + D1 S3 assertion
- `tai.test.js` (123 LOC) — full kit + D1 atk cd assertion
- `pipeline_modes_rules.test.js` (140 LOC) — pipeline + modes + static audit

### Config
- `package.json` (8 LOC) — test script only

### Evidence
- `EVIDENCE/T0/` — closed
- `EVIDENCE/T1/` — closed (21/21 tests pass)

### Frozen Demo
- `legacy/index.html` — SHA-256 `6cc7c99028685687fb7accaa1b6b26ba2bc3010c4c37703a0eb4b7486eb91dfb`

### Spec
- `v16_spec.docx` — V16 guide, source of truth
- `docs/FEEL_SPEC.md`
- `docs/V16_DEVIATION_REGISTER.md`

## Decisions (all closed 2026-12-19/20)
- D1 — S3 = 280/310/460 @ ticks 14/26/39, stun 27 hit 3, knockup 0.72. CLOSED.
- D2–D5 — V16 sections verified present. CLOSED.
- tai.atk.cooldown — 25 ticks (demo value). CLOSED.

## T1 Scope Amendments (accepted)
- `MovementSystem.js` → `CombatResolver.js` (broader scope)
- `tests/t1_core.test.js` → 5 test files (21 tests)
- Added `Constants.js`, `package.json`, `WorldInput.js`, `roster/helpers.js`
- Delivered T2 roster + modes early: `roster/*.js`, `Mode1v1.js`, `Mode2v2.js`

## Known Issues Deferred
- **No `ai` metadata on skills** — must be added in T2 (BotController needs `{ intent, range, minRange, maxRange, minHpRatioToCast }`; V16 §2.11 forbids BotController branching on `heroId`)
- **1-tick stun decay** — fixed in T1 round 1 (appliedTick guard). VFX work in T3 may want to verify display timing.

## Next Ticket
T2 — BotController + AI metadata — packet ready
