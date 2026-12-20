# T1 Deviations & Fix Log

## T1 Test Fix Pass (6 Failures Resolved)

### Bucket A — Same-Tick Status & Knockup Decay on Apply
- **Chosen Option:** **(b) Store `appliedTick` on each status/buff and skip decay on the apply tick.**
- **Implementation:**
  - Added `stunAppliedTick`, `hitFlashAppliedTick`, `squashAppliedTick`, `koAppliedTick`, `fluorescentMarkAppliedTick`, and `knockupAppliedTick` (initialized to `-1`) in `src/logic/Fighter.js`, plus `appliedTick` on buff records in `src/logic/BuffSystem.js` (and preserved in `cloneFighter` for rollback parity).
  - Updated `src/logic/DamagePipeline.js` to record `world.tick` when setting status timers or `zHeight` knockups.
  - Updated `src/logic/BuffSystem.js` (`tickBuffsAndStatus`) and `src/logic/CombatResolver.js` (`tickFighterDashAndZ`) to skip 1-tick decay when `appliedTick === world.tick`.
- **Rationale:** Explicit, order-independent across fighter iteration indices, and fully captured in `saveState()`/`loadState()` snapshots for GGPO rollback.

### Bucket B — Event Payload Field Collision
- **Payload Field Renames:**
  - `World.spawnZone` (`ZONE_SPAWN`) and `CombatResolver.tickZones` (`ZONE_EXPIRE`): renamed payload `type` -> `zoneType`.
  - `World.spawnProjectile` (`PROJ_SPAWN`) and `CombatResolver.tickProjectiles` (`PROJ_EXPIRE`): renamed payload `type` -> `projType`.
  - `Mode1v1` and `Mode2v2` (`OVERTIME_START`): renamed payload `tick` -> `overtimeStartTick` to prevent collision with reserved `event.tick`.
- **Guard Added:** `World.emitEvent` now throws immediately if `payload` defines any reserved envelope field (`type`, `eventKey`, `tick`, or `id`).
- **Tests Updated:** `tests/tai.test.js` checks `ev.type === 'ZONE_SPAWN'` with `ev.zoneType` (`'magma_abyss'`, `'stationary_flame_field'`) and `ev.type === 'PROJ_SPAWN'` with `ev.projType === 'fire_dragon_head'`; `tests/pipeline_modes_rules.test.js` asserts the reserved-field guard.

### Bucket C — Grounded Control Run HP Delta (Test Bug, Not Code Bug)
- **Root Cause:** Test bug in `tests/geometry_zheight.test.js`. Tai cast S2 while stationary (`stationaryZone = true`), correctly spawning `stationary_flame_field` on projectile impact and dealing `330 + 72 = 402` damage within the 30-tick window instead of `330`.
- **Fix:** Added `moveX: 1` to Tai's cast input in the grounded control run (`tests/geometry_zheight.test.js`) so `stationaryZone = false` and only the `330` direct projectile hit applies. No simulation code changed.

### Bucket D — `World.js` 250-Line Hard-Rule Split
- **Root Cause:** `src/logic/World.js` reached 263 lines (exceeding the 250-line hard limit).
- **Split:** Extracted `_applyFighterInput` into a new pure headless module `src/logic/WorldInput.js` (~52 lines) exporting `applyFighterInput(world, fighter, input)`, called from `World.step()`.
- **Result:** `src/logic/World.js` reduced to ~204 lines; all files in `src/logic/**` remain strictly `<= 250` lines with zero forbidden tokens.