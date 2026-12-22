# T4.6 Report — Balance Pass + Hero Type Assignments

## Acceptance Criteria

| AC | Criterion | Status | Evidence |
| --- | --- | --- | --- |
| AC1 | All 9 deliverables exist | PASS | 5 logic files + 2 updated test files + 1 new test file + COMBAT_DESIGN.md |
| AC2 | npm test passes (55/55) | PASS | tests/output.txt: 55 pass, 0 fail, exit 0 |
| AC3 | src/logic/** LOC ≤ 250 | PASS | audits/loc.txt — max ≤ 250 |
| AC4 | git diff src/game/ empty | PASS | audits/git_diff_pres_boundary.txt = 0 bytes |
| AC5 | Zero forbidden tokens | PASS | audits/forbidden_tokens.txt empty (incl passiveHealTicks) |
| AC6 | No def > 0 assigned | PASS | Constants.js: physicalDef=0, specialDef=0; t4_6 test 4 asserts 0 |
| AC7 | atk cds = 32 (abyss_claw) / 36 (tai) | PASS | Constants.js; t4_6 test 1 |
| AC8 | tai passive hit-gated | PASS | tai.js tai_atk heal block; t4_6 tests 5-6; tai.test.js 3 new hit-gate tests |
| AC9 | Damage/attack types assigned per skill | PASS | Constants.js; t4_6 tests 2-3 |
| AC10 | applySectorToEnemies returns hitCount | PASS | helpers.js |
| AC11 | passiveHealTicks removed | PASS | tai.js createCustomBag + onTick; t4_6 test 6 asserts undefined |
| AC12 | docs/COMBAT_DESIGN.md v1.2 | PASS | §11 T4.6 status line 138; §14 v1.2 changelog line 163 |

## Delivered Files

### Modified logic (5)
- `src/logic/Constants.js` — atk cd 20→32 (abyss_claw), 25→36 (tai); damage/attack types per skill; def placeholders=0; tai passive intervalTicks/initTicks removed
- `src/logic/roster/helpers.js` — applySectorToEnemies returns hitCount
- `src/logic/roster/abyssClaw.js` — type passthrough on all 4 damaging skills; physicalDef/specialDef forwarded to hero.stats
- `src/logic/roster/tai.js` — hit-gated heal (32 HP on atk landing); passiveHealTicks removed; type passthrough; def forwarded
- `src/logic/CombatResolver.js` — zone + projectile damageType/attackType passthrough

### Modified tests (2)
- `tests/abyss_claw.test.js` — test 1 atk cd 20→32 + tick loop bounds
- `tests/tai.test.js` — test 1 replaced with 3 hit-gate tests; test 2 atk cd 25→36

### New tests (1)
- `tests/t4_6_balance.test.js` — 6 tests (atk cd, types abyss, types tai, def=0, hit-gate hit/miss, no idle heal)

### Docs (1)
- `docs/COMBAT_DESIGN.md` — v1.2 changelog + §11 T4.6 status block

## Balance Changes (from COMBAT_DESIGN.md §11 violations)

| Change | Old | New |
|---|---|---|
| abyss_claw.atk.cooldownTicks | 20 | 32 |
| tai.atk.cooldownTicks | 25 | 36 |
| tai.passive | 32 HP / 96 ticks (passive) | 32 HP on ATK landing only (hit-gated) |
| tai.passive.intervalTicks | 96 | removed |
| tai.passive.initTicks | 72 | removed |
| tai.customBag.passiveHealTicks | present | removed |

## Type Assignments

### abyss_claw
| Skill | damageType | attackType |
|---|---|---|
| atk | physical | melee |
| empAtk | physical | melee |
| s2 | physical | melee |
| s3 | **special** | melee |

### tai
| Skill | damageType | attackType |
|---|---|---|
| atk | physical | melee |
| s1.zone | **special** | melee |
| s2.projectile | **special** | **ranged** |
| s2.stationaryZone | **special** | melee |
| s3 (dragon) | **special** | melee |

## Backwards Compat

- **Damage output unchanged** (def=0 for both heroes → 100/(100+0) = 1.0 multiplier)
- All 12 T4.5 combat tests pass unchanged (`t4_5_combat_v2.test.js` untouched)
- All 4 T3 presentation tests pass unchanged
- All 4 T4 hero tests pass unchanged
- 8 other T1/T2 tests pass unchanged (bot 3-min still passes)
- **5 tests updated** for atk cd changes (abyss_claw test 1; tai tests 1-2 → 3 new hit-gate + atk cd 36)
- **6 new tests** added (t4_6_balance.test.js)

## Known Limitations

- Defence values remain 0 for abyss_claw + tai (def placeholders in Constants.js — will tune when 3rd hero provides balance reference)
- Whiff-punish rule (§8) not yet implemented (root-during-recovery engine support — future ticket)
- Bot 3-min match still passes (atk cd increase didn't break hit/kill thresholds — verified)
