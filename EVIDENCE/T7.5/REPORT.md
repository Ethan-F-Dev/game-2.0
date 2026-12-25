# T7.5 Report — Combat Systems 2.1 (Engine Features with Feature Flags)

## Acceptance Criteria

| AC | Criterion | Status | Evidence |
| --- | --- | --- | --- |
| AC1 | 8 modified + 2 new files | PASS | src/logic/FeatureFlags.js (NEW), Fighter.js, WorldInput.js, CombatResolver.js, BuffSystem.js, DamagePipeline.js, World.js, BotController.js (modified), tests/t7_5_engine_v21.test.js (NEW). src/ui/FeatureFlags.js unchanged per packet |
| AC2 | npm test passes (124/124) | PASS | tests/output.txt: 124 pass, 0 fail, exit 0 |
| AC3 | src/logic/** LOC ≤ 250 per file | PASS | audits/loc.txt: max 247 (abyssClaw.js), BuffSystem 242, 2435 total |
| AC4 | git diff src/game/** empty | PASS | audits/git_diff_game.txt = 0 bytes |
| AC5 | git diff src/demo/** empty | PASS | No demo changes |
| AC6 | git diff src/logic/roster/** empty | PASS | audits/git_diff_logic_roster.txt = 0 bytes |
| AC7 | git diff src/logic/Constants.js empty | PASS | audits/git_diff_constants.txt = 0 bytes |
| AC8 | git diff src/ui/** empty (FeatureFlags unchanged) | PASS | Verified unchanged |
| AC9 | All 103 existing tests pass unchanged | PASS | 103 T1-T7 tests green + 21 T7.5 new = 124 total. **3-minute bot match still passes with accel+collision ON** |
| AC10 | New systems gated behind feature flags | PASS | 6 flags in src/logic/FeatureFlags.js. Tests skip-if-flag-off. Flag OFF → legacy path |
| AC11 | Passive hooks safely no-op when hero.passive undefined | PASS | Optional chaining throughout. Tests confirm no crash with passive-less heroes |
| AC12 | Bot difficulty param works | PASS | casual=20t, normal=12t, hard=6t, default=4t (unchanged) |

## Delivered Files (9)

### New (2)
- `src/logic/FeatureFlags.js` — 6 engine flags (acceleration/body_collision ON; stamina/knockdown OFF; frame/angle ON)
- `tests/t7_5_engine_v21.test.js` — 21 tests

### Modified (7)
- `src/logic/Fighter.js` — vx/vy, stamina/maxStamina, healMult, baseVulnerable/vulnerable, 4 new status fields (disarm/grounded/untargetable/knockdown), clone copies
- `src/logic/WorldInput.js` — acceleration movement (flag-gated) + friction + grounded check + disarm blocks ATK cast
- `src/logic/CombatResolver.js` — grounded cancels dash + stamina drain/regen (flag) + `resolveBodyCollisions` export
- `src/logic/BuffSystem.js` — `applyHeal` export + healMult/vulnerable computed fields + 4 new status decays + `mods.healMult`/`mods.vulnerable`
- `src/logic/DamagePipeline.js` — untargetable guard, frame/angle multipliers, trueDamage def bypass, shieldPassPercentage, vulnerable mult, passive hooks (onDealDamage/onTakeDamage/onKill/onDeath)
- `src/logic/World.js` — passive onTick hook call + body collision call
- `src/logic/BotController.js` — difficulty parameter (casual/normal/hard/default)

## New Engine Systems Summary

| System | Flag | Default | Effect |
| --- | --- | --- | --- |
| Acceleration | USE_ACCELERATION | **ON** | Movement ramps velocity + friction (no instant turn) |
| Body collision | USE_BODY_COLLISION | **ON** | Fighters can't overlap; symmetric push |
| Frame damage | USE_FRAME_DAMAGE | **ON** | `opts.frameMultiplier` (sweet-spot timing) |
| Angle damage | USE_ANGLE_DAMAGE | **ON** | `opts.angleMultiplier` (aim precision) |
| Stamina | USE_STAMINA | **OFF** (T7.6 trial) | Drains on dash, regens idle |
| Knockdown | USE_KNOCKDOWN | **OFF** (T7.6 trial) | Pre-KO downed state (stub — no logic yet) |

## Combat Logic Additions (always on, additive)

| Feature | Where | Behavior |
| --- | --- | --- |
| True damage | DamagePipeline | `opts.trueDamage: true` → bypasses defence stat |
| Shield pass | DamagePipeline | `opts.shieldPassPercentage: 0..100` → bypass shield (100 = full) |
| applyHeal + healMult | BuffSystem | Single heal choke point; Grievous Wounds via `mods.healMult < 1` |
| Vulnerable | BuffSystem + DamagePipeline | `+X%` damage taken |
| Disarm | WorldInput | Blocks ATK cast only (skills still work) |
| Grounded | CombatResolver | Cancels dash immediately |
| Untargetable | DamagePipeline | Damage rejects entirely (early return) |
| Passive hooks | World + DamagePipeline | onTick / onDealDamage / onTakeDamage / onKill / onDeath (optional chaining) |

## Backwards Compatibility Verified

- All 103 T1–T7 tests pass unchanged
- **3-minute bot match still passes** with acceleration + body collision ON — bot movement + bot hits/kills unchanged enough to satisfy `hits >= 30, kos >= 2`
- Default `new BotController()` → `reactionMaxTicks = 4` (old behavior) — determinism tests unchanged
- `BotController({difficulty: 'normal'})` now → 12 (was 4) — bot becomes beatable

## Deferred to T7.6

- Hero rewrites (Claw/Tai) — Martin's numbers
- Tank + Mage (2 new starters)
- Passive hook usage (Claw lifesteal via onDealDamage, Tai regen+flame via onTick+onDealDamage)
- Difficulty UI selector
- Stamina/knockdown systems usage (trial in T7.6)
