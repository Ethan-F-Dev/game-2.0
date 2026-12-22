# T4.5 Report — Combat Systems 2.0

## Acceptance Criteria

| AC | Criterion | Status | Evidence |
| --- | --- | --- | --- |
| **AC1** | All 5 deliverables exist | **PASS** | src/logic/Fighter.js, BuffSystem.js, DamagePipeline.js, docs/COMBAT_DESIGN.md, tests/t4_5_combat_v2.test.js |
| **AC2** | `npm test` passes (47/47, exit 0) | **PASS** | tests/output.txt: tests 47 / pass 47 / fail 0 |
| **AC3** | `src/logic/**` LOC ≤ 250 per file | **PASS** | max 241 (tai.js); Fighter 143, BuffSystem 212, DamagePipeline ~153 |
| **AC4** | `git diff src/game/**` is empty | **PASS** | audits/git_diff_pres_boundary.txt = 0 bytes |
| **AC5** | `git diff src/logic/roster/**` is empty | **PASS** | same boundary audit = 0 bytes |
| **AC6** | `git diff src/logic/Constants.js` is empty | **PASS** | same boundary audit = 0 bytes |
| **AC7** | Zero forbidden tokens in `src/logic/**` | **PASS** | audits/forbidden_tokens.txt empty (0 bytes) |
| **AC8** | All 35 existing tests pass unchanged | **PASS** | 35 T1–T4 tests still green + 12 T4.5 = 47 total |
| **AC9** | docs/COMBAT_DESIGN.md updated to v1.1 | **PASS** | §6 expanded (6.1–6.6), §6.5 Combat System Reference, §14 changelog |
| **AC10** | `cleanseDebuffs` exported from BuffSystem.js and tested | **PASS** | Exported; test 11 in t4_5_combat_v2.test.js |
| **AC11** | `consumeShield` supports 2-arg calls | **PASS** | Defaults `damageType='physical'`, `attackType='melee'` |
| **AC12** | Events `CC_IMMUNE`, `DEBUFF_IMMUNE`, `CLEANSE` emitted | **PASS** | Emitted via world.emitEvent; tested in tests 3 and 11 |

## Delivered Files (5)

### Modified (3 logic files)
- `src/logic/Fighter.js` — added physicalDef, specialDef, attackMult, ccImmune, debuffImmune; extended cloneFighter buff deep-copy
- `src/logic/BuffSystem.js` — categories, immunities, typed/conditional shields, cleanseDebuffs, permanent buffs, attackMult in mods
- `src/logic/DamagePipeline.js` — damageType/attackType opts, defence formula 100/(100+def), CC immunity guards, HIT event extended

### Modified (docs)
- `docs/COMBAT_DESIGN.md` — v1.1: §6 expanded, §6.5 Combat System Reference, §14 change log

### New (test)
- `tests/t4_5_combat_v2.test.js` — 12 new tests, 47 total

## Backwards Compatibility Verified

Manual trace of `pipeline_modes_rules.test.js` shield test:
- applyBuff(p2, { id:'test_shield', shield:100 }) → defaults shieldType:'all', attackTypeFilter:'all', maxDamagePerHit:Infinity, category:'buff'
- resolveDamage(world, p1, p2, 200, { skill:'test' }) → damageType default 'physical', attackType default 'melee'
- p1.attackMult = 1.0, p2.physicalDef = 0
- 200 × 1.0 × 1.0 × 100/(100+0) × (1−0.25) = 150 → shield absorbs 100 → hp damage 50 → hp 100−50 = 50
- All assertions pass: absorbed===100, finalDamage===50, shield===0, hp===50

Existing tests (abyss_claw.test.js, tai.test.js) don't use applyBuff return values — so null-on-immunity-block change is safe.

## Amendments (accepted at T4.5 close)

1. Test 9 conditional shield — packet math bug (shield 200 vs 250 damage overflows 50 HP). Fixed: shield 250.
2. cloneFighter buff deep-copy — packet missed new buff fields. Critical for T6 rollback.
3. Defensive guards — statsDirty checks at entry of applyBuff/resolveDamage; direct < comparison in consumeShield sort.

See deviations.md for details.

## Hard Rules Verification

- Zero forbidden tokens in src/logic/** ✅
- No file > 250 LOC in src/logic/** ✅
- src/game/**, src/logic/roster/**, src/logic/Constants.js untouched ✅
- All 35 existing tests pass unchanged ✅
- No new dependencies ✅

## Deferred to T4.6

- Assign damageType per skill (physical vs special)
- Assign attackType per skill (melee vs ranged)
- Assign physicalDef/specialDef to abyss_claw + tai
- Fix framework violations: abyss_claw atk cd 20→30-35, tai atk cd 25→35, tai passive heal → hit-gated
- Update tests/abyss_claw.test.js / tests/tai.test.js with new numbers
