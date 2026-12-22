# T4.5 Deviations & Accepted Amendments

Reviewed and accepted at T4.5 close (2026-12-22).

## Amendment 1 — Test 9 conditional shield math fix

Packet had: shield: 200, maxDamagePerHit: 300 vs 250 damage → expected hp 500 / shield 0. Broken math — 200 shield vs 250 damage overflows 50 HP.

Fix: changed shield: 200 → 250. Now 250 damage fully absorbed → hp 500, shield 0. Second hit 400 > 300 threshold bypasses → hp 100, shield 250. Assertions pass.

Impact: test-only correction. Simulation math unchanged.

## Amendment 2 — cloneFighter buff deep-copy

Packet had: "Update cloneFighter to copy these 7 new fighter fields". Missed buff-level new fields.

Fix: extended the buff-copy loop in cloneFighter to also copy:
- Buff fields: category, cleansable, ccImmune, debuffImmune, shieldType, attackTypeFilter, maxDamagePerHit
- Mods fields: attackMult, physicalDef, specialDef

Why critical: without this, saveState/loadState (T6 rollback) drops shield filters and immunity flags. recomputeStats(cloneFighter) would compute NaN for attackMult and lose defence values.

Impact: rollback correctness for T6.

## Amendment 3 — Defensive guards

- if (fighter.statsDirty) recomputeStats(fighter) at entry of applyBuff
- if (attacker && attacker.statsDirty) recomputeStats(attacker) in resolveDamage
- Direct < comparison in consumeShield maxDamagePerHit sort (replaces 1e9 sentinel)

Impact: correctness for edge cases. Safe additions.

## Backwards Compatibility

All 35 existing tests pass unchanged. Manual trace confirms defaults preserve T1–T4 behavior.

## What Was NOT Changed

- src/game/** — untouched
- src/logic/roster/** — untouched (T4.6)
- src/logic/Constants.js — untouched
- Hero combat numbers — untouched
- No new dependencies

## Deferred to T4.6

- Damage type / attack type per skill
- Defence values per hero
- Balance pass (atk cd, tai heal)
- Update hero test files
