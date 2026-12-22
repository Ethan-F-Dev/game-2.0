# Campus MOBA — Project State

Last updated: T4 — 2026-12-22

## Current Phase
Phase 3 (Presentation Layer) — hero art complete

## Completed Tickets
- [x] T0 — Freeze & Extract — EVIDENCE/T0/ — commit 12b3c64
- [x] T1 — Deterministic Core — EVIDENCE/T1/ — commit 30811e9
- [x] T2 — BotController + AI Metadata — EVIDENCE/T2/ — merge 12258fa
- [x] T3 — Presentation Layer — EVIDENCE/T3/ — merge 8245a87
- [x] T4 — Hero Art — EVIDENCE/T4/ — merge pending

## File Inventory

### Logic (src/logic/) — 17 files, 2068 LOC total (unchanged since T2)
- Constants.js (179), Prng.js (27), Geometry2D.js (39), BuffSystem.js (129),
  DamagePipeline.js (123), Fighter.js (126), World.js (216), WorldInput.js (56),
  CombatResolver.js (174), Mode1v1.js (58), Mode2v2.js (76), BotController.js (177),
  BotHelpers.js (133), roster/helpers.js (57), roster/abyssClaw.js (237),
  roster/tai.js (241), roster/index.js (20)

### Presentation (src/game/) — 8 files
- ViewportSync.js (41), AnimationController.js (72), BackgroundManager.js (173),
  VfxManager.js (505), Renderer.js (~230) ← T4 modified
- heroes/abyss_claw.js ← T4 new
- heroes/tai.js ← T4 new
- heroes/index.js ← T4 new

### Entry / Config
- src/main.js (235), index.html (172), package.json (18), vite.config.js (2), .gitignore

### Tests (tests/) — 8 files, 35 tests
- T1: determinism, geometry_zheight, abyss_claw, tai, pipeline_modes_rules
- T2: bot_controller
- T3: t3_presentation
- T4: t4_heroes ← new

### Docs
- docs/FEEL_SPEC.md
- docs/V16_DEVIATION_REGISTER.md
- docs/COMBAT_DESIGN.md (v1.0)
- docs/PROJECT_STATE.md (this file)
- docs/PHASE_ROADMAP.md

### Evidence
- EVIDENCE/T0..T4 — all closed

### Frozen Demo
- legacy/index.html — SHA-256 `6cc7c99028685687fb7accaa1b6b26ba2bc3010c4c37703a0eb4b7486eb91dfb`

### Spec
- v16_spec.docx, v17_spec.docx

## Decisions (all closed)
- D1 — abyss_claw S3 = 280/310/460 @ 14/26/39, stun 27 hit 3, knockup 0.72. CLOSED.
- D2–D5 — V16 sections verified. CLOSED.
- tai.atk.cooldown — 25 ticks. CLOSED.
- Combat Design Framework v1.0 — approved, applies to T4+ heroes. CLOSED.
- **T4.5 Combat Systems 2.0 design** (from user Q&A):
  - Damage types: per-hero/per-skill design choice (physical vs special)
  - Superarmor: `ccImmune` (blocks CC only) + separate `debuffImmune` (blocks non-CC debuffs)
  - Defence stats: physicalDef + specialDef, formula **`100 / (100 + def)`** (LoL-style diminishing)
  - Shield precedence: specific type → smallest `maxDamagePerHit` → newest
  - Permanent buffs: `durationTicks: Infinity`
  - Attack boost/debuff: via `attackMult`
  - All CLOSED for T4.5 execution

## Roadmap
| Ticket | Scope | Status |
|---|---|---|
| T4.5 | Combat Systems 2.0 — superarmor, damage types, typed/conditional shields, defence stats, permanent buffs, categories, cleanse, attackMult | **NEXT** |
| T4.6 | Balance pass — hero type assignments, def values, atk cd, heal tuning | after T4.5 |
| T5 | Mobile controls + same-device 1v1 | after T4.6 |
| T6 | Audio (BGM + SFX) + Icons + Emoji | after T5 |
| T7 | CrazyGames SDK + Platform compliance | after T6 |
| T8 | Netcode (optional) | after T7 |

## Known Minor Issues (deferred)
- Hit flash draws at full size during squash frame (cosmetic)
- T4 audit script narrower than T3's (T3 test still enforces full pattern)
- VfxManager 505 LOC — refactor into per-hero modules optional post-T4
- Balance pass (T4.6) — abyss_claw atk cd 20→30-35, tai atk cd 25→35, tai passive heal hit-gated, hero def value assignment, damage type assignment per skill

## Next Ticket
T4.5 — Combat Systems 2.0 — packet ready
