# T7.5 Deviations

All items below are corrections to the ticket packet made during implementation. Reviewed and accepted at T7.5 close (2026-12-25).

## Accepted at T7.5 close

1. **shieldPassPercentage / 100 normalization** — packet's test used 0-100 scale (`100` = full bypass) but DamagePipeline snippet clamped `0..1`. Fixed: `const shieldPassRatio = Math.max(0, Math.min(1, (opts.shieldPassPercentage ?? 0) / 100))`. Partial bypass (50) now works correctly.

2. **Broken imports fixed in test file** — removed nonexistent `BuffSystem` named export from import; replaced CommonJS `require()` with ESM `import`. Would have thrown at Node load.

3. **Test count 21 not 20** — packet said 20 tests (123 total). Actually 21 tests (124 total). My miscount, Gemini counted correctly.

4. **USE_STAMINA scope conflict** — packet said both "add stamina drain/regen" and "don't implement". Gemini put drain/regen behind flag (dormant — flag=false by default). Correct resolution.

5. **Missing USE_STAMINA import in CombatResolver** — packet's snippet used USE_STAMINA but didn't add the import. Gemini added `import { USE_STAMINA } from './FeatureFlags.js'`.

6. **healMult initialized on fighter factory & clone** — added `healMult: 1` in createFighter and healMult copy in cloneFighter (packet omitted).

7. **applyHeal defensive guards** — recomputes dirty stats before reading healMult; guards `Math.max(0, target.maxHp - target.hp)` so actual can't go negative.

8. **Passive hook placement before KO check** — onDealDamage/onTakeDamage placed after HIT event emission, before Stage 5 KO trigger. So HIT precedes passive side-effect events (HEAL, etc).

9. **Grounded blocks walking too** — `!fighter.status.groundedTicks` in movement guard blocks normal movement, not just dashes. Note for T7.6: may want Grounded = dash-only block (currently root-like).

10. **BotController nullish check** — used `options.reactionMaxTicks != null` instead of `!== undefined` — handles both undefined and null.

11. **Body collision arena clamp** — clamped both fighters inside resolveBodyCollisions (packet omitted clamp).

## Packet test math bug (I wrote it — user fixed)

12. **applyHeal test typo** — my packet said `applyHeal(world, p1, 500)` expecting `healed === maxHp - 100` (2300). Math is wrong — 500 heal only raises HP by 500. User fixed to `5000` → correct.

## What Was NOT Changed

- `src/logic/roster/**` (Claw, Tai, helpers, index) — T7.6 rewrites heroes
- `src/logic/Constants.js` — Martin's numbers in T7.6
- `src/game/**`, `src/demo/**` — presentation untouched
- `src/ui/FeatureFlags.js` — UI flags unchanged (separate from new src/logic/FeatureFlags.js)
- `src/ui/**` — UI untouched

## Deferred to T7.6

- Hero rewrites (Claw → Assassin with lifesteal passive, Tai → Bruiser with regen+flame passive)
- Tank + Mage creation
- Passive hook usage
- Stamina/knockdown system trials
- Difficulty UI selector
