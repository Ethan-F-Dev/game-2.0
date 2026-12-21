# Campus MOBA — Project State

Last updated: T2 — 2026-12-21

## Current Phase
Phase 1 (Deterministic Core complete) → transitioning to Phase 2 (Character Data Layer complete) → next: Phase 3 (Presentation)

## Completed Tickets
- [x] T0 — Freeze & Extract — EVIDENCE/T0/ — commit 12b3c64
- [x] T1 — Deterministic Core — EVIDENCE/T1/ — commit 30811e9
- [x] T2 — BotController + AI Metadata — EVIDENCE/T2/ — merge pending

## File Inventory

### Logic (src/logic/) — 17 files
- `Constants.js` (179 LOC)
- `Prng.js` (27 LOC)
- `Geometry2D.js` (39 LOC)
- `BuffSystem.js` (129 LOC)
- `DamagePipeline.js` (123 LOC)
- `Fighter.js` (126 LOC)
- `World.js` (216 LOC)
- `WorldInput.js` (56 LOC)
- `CombatResolver.js` (174 LOC)
- `Mode1v1.js` (58 LOC)
- `Mode2v2.js` (76 LOC)
- `BotController.js` (177 LOC) ← **T2 new**
- `BotHelpers.js` (133 LOC) ← **T2 new**
- `roster/helpers.js` (57 LOC)
- `roster/abyssClaw.js` (237 LOC) ← **T2 modified** (ai metadata added)
- `roster/tai.js` (241 LOC) ← **T2 modified** (ai metadata added)
- `roster/index.js` (20 LOC)

### Tests (tests/) — 6 files, 27 tests
- `determinism.test.js` (96 LOC)
- `geometry_zheight.test.js` (72 LOC)
- `abyss_claw.test.js` (122 LOC)
- `tai.test.js` (123 LOC)
- `pipeline_modes_rules.test.js` (140 LOC)
- `bot_controller.test.js` (288 LOC) ← **T2 new**

### Config
- `package.json` (8 LOC) — test script only

### Docs
- `docs/FEEL_SPEC.md`
- `docs/V16_DEVIATION_REGISTER.md`
- `docs/COMBAT_DESIGN.md` (v1.0 — framework for T4+ heroes)
- `docs/PROJECT_STATE.md` (this file)
- `docs/PHASE_ROADMAP.md`

### Evidence
- `EVIDENCE/T0/` — closed
- `EVIDENCE/T1/` — closed (21/21 tests pass)
- `EVIDENCE/T2/` — closing now (27/27 tests pass)

### Frozen Demo
- `legacy/index.html` — SHA-256 `6cc7c99028685687fb7accaa1b6b26ba2bc3010c4c37703a0eb4b7486eb91dfb`

### Spec
- `v16_spec.docx`, `v17_spec.docx` — source of truth

## Decisions (all closed)
- D1 — abyss_claw S3 = 280/310/460 @ ticks 14/26/39, stun 27 hit 3, knockup 0.72. CLOSED.
- D2–D5 — V16 sections verified. CLOSED.
- tai.atk.cooldown — 25 ticks (demo value). CLOSED.
- Combat Design Framework v1.0 — approved, applies to T4+ heroes. CLOSED.
- T4.5 balance pass — planned (fix T1 atk cd + tai passive heal per framework). SCHEDULED.

## T1 Amendments (accepted, recorded in EVIDENCE/T1/deviations.md)
- MovementSystem.js → CombatResolver.js
- tests/t1_core.test.js → 5 test files
- Added Constants.js, package.json, WorldInput.js, roster/helpers.js
- Delivered T2 roster + modes early

## T2 Amendments (accepted, recorded in EVIDENCE/T2/deviations.md)
- BotController stateful (saveState/loadState for rollback)
- ai metadata enrichment: priority, idealRange, projectileSpeed, preferStationary, maxSelfHpRatio
- Test file renamed: t2_bot.test.js → bot_controller.test.js
- 6 tests delivered instead of 3 minimum
- createEndlessDuelMode test helper (respawn mode for 10,800-tick test)
- BotHelpers.js split (4 helpers + 2 constants)
- ctx → state rename in BotController (forbidden token avoidance)

## Known Issues Deferred
- **T4.5 balance pass**: abyss_claw atk cd 20→30-35, tai atk cd 25→35, tai passive heal must be hit-gated (per COMBAT_DESIGN.md §11)
- **Whiff-punish rule**: engine support needed (root during recovery frames) — future ticket, T4 prep or dedicated
- **BotController state in rollback**: saveState/loadState ready, integrate in T5 netcode

## Next Ticket
T3 — Presentation Layer (Renderer + ViewportSync + AnimationController + VfxManager + BackgroundManager) — packet ready
