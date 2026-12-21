# Campus MOBA — Project State

Last updated: T3 — 2026-12-21

## Current Phase
Phase 3 (Presentation Layer) complete — game is visible and playable in browser

## Completed Tickets
- [x] T0 — Freeze & Extract — EVIDENCE/T0/ — commit 12b3c64
- [x] T1 — Deterministic Core — EVIDENCE/T1/ — commit 30811e9
- [x] T2 — BotController + AI Metadata — EVIDENCE/T2/ — merge 12258fa
- [x] T3 — Presentation Layer — EVIDENCE/T3/ — merge pending

## File Inventory

### Logic (src/logic/) — 17 files, 2068 LOC total
- `Constants.js` (179)
- `Prng.js` (27)
- `Geometry2D.js` (39)
- `BuffSystem.js` (129)
- `DamagePipeline.js` (123)
- `Fighter.js` (126)
- `World.js` (216)
- `WorldInput.js` (56)
- `CombatResolver.js` (174)
- `Mode1v1.js` (58)
- `Mode2v2.js` (76)
- `BotController.js` (177)
- `BotHelpers.js` (133)
- `roster/helpers.js` (57)
- `roster/abyssClaw.js` (237)
- `roster/tai.js` (241)
- `roster/index.js` (20)

### Presentation (src/game/) — 6 files
- `ViewportSync.js` (41)
- `AnimationController.js` (72)
- `BackgroundManager.js` (173)
- `VfxManager.js` (505) ← T3 new (no LOC limit on src/game/**)
- `StubHeroRenderer.js` (187) ← T3 stub — T4 replaces
- `Renderer.js` (205)

### Entry / Config
- `src/main.js` (235)
- `index.html` (172)
- `package.json` (18) — vite devDep + dev/build/preview scripts
- `vite.config.js` (2) — base: './'
- `.gitignore`

### Tests (tests/) — 7 files, 31 tests
- `determinism.test.js` (96)
- `geometry_zheight.test.js` (72)
- `abyss_claw.test.js` (122)
- `tai.test.js` (123)
- `pipeline_modes_rules.test.js` (140)
- `bot_controller.test.js` (288)
- `t3_presentation.test.js` (113) ← T3 new

### Docs
- `docs/FEEL_SPEC.md`
- `docs/V16_DEVIATION_REGISTER.md`
- `docs/COMBAT_DESIGN.md` (v1.0)
- `docs/PROJECT_STATE.md` (this file)
- `docs/PHASE_ROADMAP.md`

### Evidence
- `EVIDENCE/T0/` — closed
- `EVIDENCE/T1/` — closed (21/21 tests)
- `EVIDENCE/T2/` — closed (27/27 tests)
- `EVIDENCE/T3/` — closing now (31/31 tests)

### Frozen Demo
- `legacy/index.html` — SHA-256 `6cc7c99028685687fb7accaa1b6b26ba2bc3010c4c37703a0eb4b7486eb91dfb`

### Spec
- `v16_spec.docx`, `v17_spec.docx`

## Decisions (all closed)
- D1 — abyss_claw S3 = 280/310/460 @ ticks 14/26/39, stun 27 hit 3, knockup 0.72. CLOSED.
- D2–D5 — V16 sections verified. CLOSED.
- tai.atk.cooldown — 25 ticks. CLOSED.
- Combat Design Framework v1.0 — approved, applies to T4+ heroes. CLOSED.
- T4.5 balance pass — scheduled (fix T1 atk cd + tai passive heal per framework). SCHEDULED.
- **Roadmap re-scoped post-T3** — mobile requirements added. New sequence:
  T4 (hero art) → T4.5 (balance) → T5 (mobile) → T6 (audio + icons + emoji) → T7 (CrazyGames) → T8 (netcode)

## Known Issues Deferred to T4

Field-path bugs in `StubHeroRenderer.js` (visible bugs in T3 manual check):
1. Reads `fighter.buffs.ultActiveTicks` — should be `fighter.customBag.ultActiveTicks` (Tai S3 shield invisible)
2. Reads `fighter.buffs.hasEmpoweredAtk` — should be `fighter.customBag.hasEmpoweredAtk` (abyss_claw emp glow invisible)
3. Reads `fighter.buffs.fluorescentMarkTicks` — should be `fighter.status.fluorescentMarkTicks` (fluorescent marks invisible)
4. `meteor_ring` VFX fires on Tai S3 (bogus — legacy has no expanding ring; shield is body effect)
5. HP bar drawn inside StubHeroRenderer — T4 should move to `Renderer.js` (T5 needs to control orientation per seat)

Other deferred:
- **VfxManager 505 LOC** — refactor to per-hero VFX modules when T4 adds hero art (optional; not required)
- **T5 mobile**: virtual joystick, skill buttons, same-device 1v1 dual controls (180° top/bottom, ±90° left/right), HP bar orientation per seat, iPad rotation handling

## Next Ticket
T4 — Hero Art (port legacy renderers + fix stub field-path bugs + move HP bar to Renderer) — packet ready
