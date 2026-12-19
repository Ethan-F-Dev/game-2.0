# Campus MOBA V16 — Feel & Combat Constants Specification

Simulation tick rate: **60 Hz** (`1 tick = 16.6667 ms`). All time values in `Chosen` are expressed in integer ticks (with equivalent seconds in parentheses) unless marked as rates (`px/s`, `rad/s`).

## Master Constants Table

| Constant | Demo value | V16 value | Chosen | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| `sim.tickRateHz` | Variable rAF (`dt <= 0.05s`) | `60 Hz` (`16.667 ms`) | `60 Hz` | Deterministic simulation & GGPO rollback requirement |
| `arena.logicalSize` | `2400 x 1440` (top-left origin) | `1280 x 720` centered `(0, 0)` | `1280 x 720` centered `(0, 0)` | Screen-independent location sync (`x in [-640,+640], y in [-360,+360]`) |
| `arena.roundDuration` | `90s` (`5400 ticks`) | `120–180s` max (`1:30` Overtime) | `5400 ticks` (`90s`) + Overtime | Preserves demo match pacing while adding V16 Overtime gate |
| `hitbox.coreBypassDist` | `48` px | `48` px | `48` px | Exact match; guarantees point-blank melee overlap never whiffs |
| `zAxis.projectileEvasionThreshold` | `0.4` (`zHeight > 0.4` evades) | `0.4` (`zHeight > 0.4` evades) | `0.4` | Exact match between demo projectile check and V16 Geometry2D |
| `zAxis.gravityDecayRate` | `1.9 /s` (`0.0317 /tick`) | Not specified | `0.0317 /tick` (`1.9 /s`) | Preserves demo knockup fall feel when not dashing |
| `abyss_claw.stats.maxHp` | `2400` (`3000` practice dummy) | `2400` | `2400` | Exact match |
| `abyss_claw.stats.moveSpeed` | `315 px/s` | `315 px/s` | `315 px/s` (`5.25 px/tick`) | Exact match |
| `abyss_claw.stats.radius` | `26` px | `26` px | `26` px | Exact match |
| `abyss_claw.atk.cooldown` | `0.42s` (`~25 ticks`; Zero CD `0.16s`) | `20 ticks` (`0.333s`) | `20 ticks` (`0.333s`) | V16 wins (see OVERRIDE) |
| `abyss_claw.atk.damage` | `240` | `240` | `240` | Exact match |
| `abyss_claw.atk.windup` | `0.07s` (`~4 ticks`) | `4 ticks` (`0.067s`) | `4 ticks` | Exact match at 60 Hz |
| `abyss_claw.atk.activeTicks` | Instant on hit tick (`1 tick`) | Instant on hit tick (`1 tick`) | `1 tick` | Single-frame sector hit test |
| `abyss_claw.atk.recoveryTicks` | `12 ticks` (`0.28s - 0.07s`) | Not specified | `12 ticks` | Preserves total `17 ticks` (`0.283s`) attack cycle |
| `abyss_claw.atk.sectorRange` | `135` px | `135` px | `135` px | Exact match |
| `abyss_claw.atk.sectorArcDeg` | `122.4 deg` (`0.68 * pi`) | `122 deg` | `122 deg` | V16 integer degree value matches demo within `0.4 deg` |
| `abyss_claw.empAtk.damage` | `390` | `390` | `390` | Exact match |
| `abyss_claw.empAtk.windup` | `0.08s` (`~5 ticks`) | `4 ticks` (shared `atk`) | `4 ticks` | Aligns with V16 `atk.windupTicks` |
| `abyss_claw.empAtk.activeTicks` | Instant (`1 tick`) | Instant (`1 tick`) | `1 tick` | Single-frame sector hit test |
| `abyss_claw.empAtk.recoveryTicks` | `15 ticks` (`0.34s - 0.08s`) | Not specified | `15 ticks` | Preserves `20 ticks` (`0.333s`) total anim feel |
| `abyss_claw.empAtk.sectorRange` | `155` px | `155` px | `155` px | Exact match |
| `abyss_claw.empAtk.sectorArcDeg` | `140.4 deg` (`0.78 * pi`) | `140 deg` | `140 deg` | V16 integer degree value matches demo within `0.4 deg` |
| `abyss_claw.empAtk.fluorescentMarkDuration` | `2.0s` (`120 ticks`) | `2.0s` (`120 ticks`) | `120 ticks` (`2.0s`) | Exact match between demo and V16 §2.6 |
| `abyss_claw.s1.cooldown` | `4.2s` (`252 ticks`; Zero CD `0.75s`) | `216 ticks` (`3.6s`) | `216 ticks` (`3.6s`) | V16 wins (see OVERRIDE) |
| `abyss_claw.s1.damage` | `0` | `0` | `0` | Utility dash + ATK cooldown reset + Empowered ATK buff |
| `abyss_claw.s1.windupTicks` | `0 ticks` | `0 ticks` | `0 ticks` | Immediate dash on cast |
| `abyss_claw.s1.dashDistance` | `215` px | `215` px | `215` px | Exact match |
| `abyss_claw.s1.dashDuration` | `0.17s` (`~10 ticks`) | `10 ticks` (`0.167s`) | `10 ticks` | Exact match at 60 Hz |
| `abyss_claw.s1.arcZHeight` | `0` | `0` | `0` | Ground dash; exact match |
| `abyss_claw.s1.recoveryTicks` | `4 ticks` (`0.24s - 0.17s`) | Not specified | `4 ticks` | Preserves `14 ticks` (`0.233s`) total anim |
| `abyss_claw.s1.empoweredBuffDuration` | `4.5s` (`270 ticks`) | `270 ticks` (`4.5s`) | `270 ticks` | Exact match (`claw_glow` buff) |
| `abyss_claw.s2.cooldown` | `5.0s` (`300 ticks`; Zero CD `0.95s`) | `312 ticks` (`5.2s`) | `312 ticks` (`5.2s`) | V16 wins (see OVERRIDE) |
| `abyss_claw.s2.damage` (R / L / R) | `165 / 165 / 220` | `165 / 165 / 220` | `165 / 165 / 220` | Exact match (total `550`) |
| `abyss_claw.s2.dashMaxDist` | `230` px (lock `< 380`, stop `44`) | `230` px | `230` px | Exact match |
| `abyss_claw.s2.dashDuration` | `0.18s` (`~11 ticks`) | `11 ticks` (`0.183s`) | `11 ticks` | Exact match at 60 Hz |
| `abyss_claw.s2.arcZHeight` | `0.78` | `0.75` | `0.75` | V16 wins (see OVERRIDE) |
| `abyss_claw.s2.hitTimeline` (R / L / R) | `0.20s / 0.34s / 0.48s` (`12/20/29t`) | `ticks 11 / 18 / 25` | `ticks 11 / 18 / 25` | V16 wins; minor feel change (see OVERRIDE) |
| `abyss_claw.s2.recoveryTicks` | `8 ticks` (after hit 3 to `0.62s`) | Not specified | `8 ticks` | Clean post-slash settle (`33 ticks` total) |
| `abyss_claw.s2.sectorRange` | `140` px | `140` px | `140` px | Exact match |
| `abyss_claw.s2.sectorArcDeg` | `129.6 deg` (`0.72 * pi`) | `130 deg` | `130 deg` | V16 integer degree value matches demo |
| `abyss_claw.s3.cooldown` | `8.5s` (`510 ticks`; Zero CD `1.6s`) | `510 ticks` (`8.5s`) | `510 ticks` (`8.5s`) | Exact match |
| `abyss_claw.s3.damage` (R / L / Uppercut) | `400 / 400 / 400` (`1200`) | `280 / 310 / 460` (`1050`) | `280 / 310 / 460` | V16 wins — **FLAG AS FEEL CHANGE (D1)** |
| `abyss_claw.s3.dashMaxDist` | `240` px (lock `< 420`, stop `52`) | `260` px | `260` px | V16 blueprint value |
| `abyss_claw.s3.dashDuration` | `0.22s` (`~13 ticks`) | `13 ticks` (`0.217s`) | `13 ticks` | Exact match at 60 Hz |
| `abyss_claw.s3.arcZHeight` | `0.9` | `1.0` | `1.0` | V16 wins (see OVERRIDE) |
| `abyss_claw.s3.hitTimeline` (R / L / Uppercut) | `0.26s / 0.72s / 1.18s` (`16/43/71t`) | `ticks 14 / 26 / 39` | `ticks 14 / 26 / 39` | V16 wins — **FLAG AS FEEL CHANGE (D1)** |
| `abyss_claw.s3.recoveryTicks` | `12 ticks` (to `1.38s` claw reset) | Not specified | `12 ticks` | Post-uppercut recovery (`51 ticks` total under V16 timeline) |
| `abyss_claw.s3.sectorRange` | `190` px | `185` px | `185` px | V16 blueprint value |
| `abyss_claw.s3.sectorArcDeg` (R & L) | `171 deg` (`0.95 * pi`) | `165 deg` | `165 deg` | V16 blueprint value |
| `abyss_claw.s3.sectorArcDeg` (Uppercut) | `129.6 deg` (`0.72 * pi`) | `115 deg` | `115 deg` | V16 blueprint value |
| `abyss_claw.s3.stunDuration` | `1.55s` (`93 ticks`) on hit 1 | `27 ticks` (`0.45s`) on hit 3 | `27 ticks` on hit 3 | V16 blueprint value — **FLAG AS FEEL CHANGE (D1)** |
| `abyss_claw.s3.knockupZ` | `0.55` on hit 3 | `0.72` on hit 3 | `0.72` on hit 3 | V16 blueprint value |
| `abyss_claw.s3.giantClawScale` | `1.88x` | `1.85x` (§3.2) | `1.85x` | V16 §3.2 specification |
| `abyss_claw.animDuration.idle` | Looping (`1.6 cycles/s`, `0.625s`) | Derived from `simTimeMs` | `38 ticks` (`0.625s` cycle) | Preserves demo idle cadence |
| `abyss_claw.animDuration.move` | Looping (`1.6 cycles/s`, `0.625s`) | Derived from `simTimeMs` | `38 ticks` (`0.625s` cycle) | Preserves demo stride cadence |
| `abyss_claw.animDuration.atk` | `0.28s` (`17 ticks`) | Not specified | `17 ticks` | Preserves demo slash visual duration |
| `abyss_claw.animDuration.empAtk` | `0.34s` (`20 ticks`) | Not specified | `20 ticks` | Preserves demo dual-claw duration |
| `abyss_claw.animDuration.s1` | `0.24s` (`14 ticks`) | Not specified | `14 ticks` | Covers `10t` dash + `4t` settle |
| `abyss_claw.animDuration.s2` | `0.62s` (`37 ticks`) | Timeline ends tick `25` | `33 ticks` (`0.55s`) | Aligned to V16 `11/18/25` timeline + `8t` recovery |
| `abyss_claw.animDuration.s3` | `1.38s` (`83 ticks`) | Timeline ends tick `39` | `51 ticks` (`0.85s`) | Aligned to V16 `14/26/39` timeline + `12t` recovery (**D1**) |
| `tai.stats.maxHp` | `2600` | Not in V16 yet | `2600` | Demo baseline for brawler durability |
| `tai.stats.moveSpeed` | `315 px/s` | Not in V16 yet | `315 px/s` (`5.25 px/tick`) | Matches shared hero locomotion speed |
| `tai.stats.radius` | `26` px | `26` px (standard §2.11) | `26` px | Standard fighter hurtbox radius |
| `tai.passive.healAmount` | `32` HP | Not in V16 yet | `32` HP | Demo passive spark heal |
| `tai.passive.interval` | `1.6s` (`96 ticks`; init `1.2s`/`72t`) | Not in V16 yet | `96 ticks` (`init 72 ticks`) | Preserves demo passive sustain cadence |
| `tai.atk.cooldown` | `0.42s` (`~25 ticks`; Zero CD `0.16s`) | Not in V16 yet (std `20t`) | `20 ticks` (`0.333s`) | Aligned with V16 standard ATK cooldown (shared in demo) |
| `tai.atk.damage` | `225` | Not in V16 yet | `225` | Demo baseline |
| `tai.atk.windupTicks` | `0.08s` (`5 ticks`) | Not in V16 yet | `5 ticks` | Demo flame-punch windup |
| `tai.atk.activeTicks` | Instant (`1 tick`) | Not in V16 yet | `1 tick` | Single-frame sector hit |
| `tai.atk.recoveryTicks` | `12 ticks` (`0.30s - 0.08s`) | Not in V16 yet | `12 ticks` | Preserves `18 ticks` (`0.30s`) punch cycle |
| `tai.atk.sectorRange` | `128` px | Not in V16 yet | `128` px | Demo melee reach |
| `tai.atk.sectorArcDeg` | `122.4 deg` (`0.68 * pi`) | Not in V16 yet | `122 deg` | Integer degree equivalent of demo |
| `tai.s1.cooldown` | `4.2s` (`252 ticks`; Zero CD `0.75s`) | Not in V16 yet | `252 ticks` (`4.2s`) | Demo baseline (Tai-specific S1 zone) |
| `tai.s1.windupTicks` | `0.11s` (`7 ticks`) | Not in V16 yet | `7 ticks` | Demo slam windup |
| `tai.s1.activeTicks` | `1 tick` (spawns zone) | Not in V16 yet | `1 tick` | Spawns persistent `magma_abyss` zone |
| `tai.s1.recoveryTicks` | `14 ticks` (`0.36s - 0.11s`) | Not in V16 yet | `14 ticks` | Preserves `22 ticks` (`0.36s`) cast anim |
| `tai.s1.castOffset` | `145` px forward | Not in V16 yet | `145` px | Demo zone center offset along facing angle |
| `tai.s1.zone.radius` (`magma_abyss`) | `165` px | Not in V16 yet | `165` px | Demo magma abyss radius |
| `tai.s1.zone.life` | `2.8s` (`168 ticks`) | Not in V16 yet | `168 ticks` | Demo zone lifetime |
| `tai.s1.zone.tickInterval` | `0.42s` (`25 ticks`; init `0.20s`/`12t`) | Not in V16 yet | `25 ticks` (`init 12 ticks`) | Demo DoT tick cadence |
| `tai.s1.zone.tickDamage` | `68` | Not in V16 yet | `68` | Demo DoT tick damage |
| `tai.s1.zone.pullSpeed` | `185 px/s` (stops at `dist <= 14`) | Not in V16 yet | `185 px/s` (`stop <= 14`) | Demo inward vortex pull speed |
| `tai.s2.cooldown` | `5.0s` (`300 ticks`; Zero CD `0.95s`) | Not in V16 yet | `300 ticks` (`5.0s`) | Demo baseline |
| `tai.s2.windupTicks` | `0.09s` (`5 ticks`) | Not in V16 yet | `5 ticks` | Demo cast delay before dragon spawn |
| `tai.s2.activeTicks` | `1 tick` (spawns projectile) | Not in V16 yet | `1 tick` | Spawns `fire_dragon_head` linear projectile |
| `tai.s2.recoveryTicks` | `14 ticks` (`0.34s - 0.09s`) | Not in V16 yet | `14 ticks` | Preserves `20 ticks` (`0.34s`) cast anim |
| `tai.s2.projectile.spawnOffset` | `42` px | Not in V16 yet | `42` px | Demo forward spawn offset |
| `tai.s2.projectile.speed` | `650 px/s` | Not in V16 yet | `650 px/s` (`10.833 px/tick`) | Demo linear projectile speed |
| `tai.s2.projectile.radius` | `26` px | Not in V16 yet | `26` px | Demo collision radius |
| `tai.s2.projectile.life` | `0.85s` (`51 ticks`) | Not in V16 yet | `51 ticks` | Demo flight lifetime (`~552 px` max range) |
| `tai.s2.projectile.damage` | `330` | Not in V16 yet | `330` | Demo direct impact damage |
| `tai.s2.stationaryZone.radius` | `118` px | Not in V16 yet | `118` px | Spawned when cast while stationary (`!isMoving && !dash`) |
| `tai.s2.stationaryZone.life` | `3.2s` (`192 ticks`) | Not in V16 yet | `192 ticks` | Demo stationary flame field lifetime |
| `tai.s2.stationaryZone.tickInterval` | `0.40s` (`24 ticks`; init `0.15s`/`9t`) | Not in V16 yet | `24 ticks` (`init 9 ticks`) | Demo eruption DoT cadence |
| `tai.s2.stationaryZone.tickDamage` | `72` | Not in V16 yet | `72` | Demo eruption DoT damage |
| `tai.s2.stationaryZone.pullSpeed` | `0` | Not in V16 yet | `0` | Damage-only field (no pull) |
| `tai.s3.cooldown` | `8.5s` (`510 ticks`; Zero CD `1.6s`) | Not in V16 yet (std `510t`) | `510 ticks` (`8.5s`) | Matches standard ultimate cooldown |
| `tai.s3.windupTicks` | `0 ticks` | Not in V16 yet | `0 ticks` | Instant buff activation |
| `tai.s3.activeTicks` | `360 ticks` (`6.0s` buff) | Not in V16 yet | `360 ticks` (`6.0s`) | Demo flame shield + orbiting dragon duration |
| `tai.s3.recoveryTicks` | `25 ticks` (`0.42s` cast pose) | Not in V16 yet | `25 ticks` | Cast pose anim duration |
| `tai.s3.damageMitigation` | `30%` (`0.7x` incoming dmg) | Not in V16 yet | `30%` (`0.7x`) | Demo flame shield damage reduction |
| `tai.s3.dragonOrbitRadius` | `76` px | Not in V16 yet | `76` px | Demo orbiting dragon radius |
| `tai.s3.dragonAngularSpeed` | `4.8 rad/s` (`0.08 rad/tick`) | Not in V16 yet | `4.8 rad/s` | Demo orbit velocity |
| `tai.s3.dragonHitRadius` | `26` px (`+ enemy.radius`) | Not in V16 yet | `26` px | Demo contact check radius |
| `tai.s3.dragonHitCd` | `0.48s` (`29 ticks`) | Not in V16 yet | `29 ticks` (`0.483s`) | Demo per-target contact lockout |
| `tai.s3.dragonTickDamage` | `145` | Not in V16 yet | `145` | Demo orbiting dragon contact damage |
| `tai.dash.*` | None | None | None | Tai has no dash/leap skills |
| `tai.animDuration.idle` | Looping (`1.6 cycles/s`, `0.625s`) | Derived from `simTimeMs` | `38 ticks` (`0.625s` cycle) | Preserves demo idle cadence |
| `tai.animDuration.move` | Looping (`1.6 cycles/s`, `0.625s`) | Derived from `simTimeMs` | `38 ticks` (`0.625s` cycle) | Preserves demo stride cadence |
| `tai.animDuration.atk` | `0.30s` (`18 ticks`) | Not in V16 yet | `18 ticks` | Demo punch animation duration |
| `tai.animDuration.empAtk` | N/A (Studio preview only) | N/A | N/A | Tai has no Empowered ATK |
| `tai.animDuration.s1` | `0.36s` (`22 ticks`) | Not in V16 yet | `22 ticks` | Demo magma slam pose duration |
| `tai.animDuration.s2` | `0.34s` (`20 ticks`) | Not in V16 yet | `20 ticks` | Demo dragon launch pose duration |
| `tai.animDuration.s3` | `0.42s` (`25 ticks`) | Not in V16 yet | `25 ticks` | Demo flame chains activation pose |

---

## OVERRIDE

Every conflict between `legacy_Index.html` (V13 demo) and `v16_spec.docx` (V16 canonical spec) is listed below with its chosen baseline and rationale:

1. **ATK cooldown (`abyss_claw`):** Demo `0.42s` (~25 ticks) vs V16 `20 ticks` (`0.333s`) -> **Chosen: `20 ticks` (V16 wins)** — matches deterministic 60 Hz blueprint snappiness.
2. **S1 cooldown (`abyss_claw`):** Demo `4.2s` (252 ticks) vs V16 `216 ticks` (`3.6s`) -> **Chosen: `216 ticks` (V16 wins)** — authoritative V16 roster value.
3. **S2 cooldown (`abyss_claw`):** Demo `5.0s` (300 ticks) vs V16 `312 ticks` (`5.2s`) -> **Chosen: `312 ticks` (V16 wins)** — authoritative V16 roster value.
4. **S3 cooldown (`abyss_claw`):** Demo `8.5s` vs V16 `510 ticks` (`8.5s`) -> **Chosen: `510 ticks` (Match)** — identical duration quantized to 60 Hz ticks.
5. **S3 damage (`abyss_claw`):** Demo `400 / 400 / 400` (`1200` total) vs V16 `280 / 310 / 460` (`1050` total) -> **Chosen: `280 / 310 / 460` (V16 wins) — FLAG AS FEEL CHANGE (see Open Decision D1)** — ramps damage into the uppercut finisher and reduces total burst by `150`.
6. **S3 hit timing (`abyss_claw`):** Demo `0.26s / 0.72s / 1.18s` (~16/43/71 ticks) vs V16 `ticks 14 / 26 / 39` (`0.233s / 0.433s / 0.650s`) -> **Chosen: `ticks 14 / 26 / 39` (V16 wins) — FLAG AS FEEL CHANGE (see Open Decision D1)** — compresses 3-hit combo window by `~0.53s`.
7. **S3 `arcZHeight` (`abyss_claw`):** Demo `0.9` vs V16 `1.0` -> **Chosen: `1.0` (V16 wins)** — full vertical leap peak per V16 spec.
8. **S2 `arcZHeight` (`abyss_claw`):** Demo `0.78` vs V16 `0.75` -> **Chosen: `0.75` (V16 wins)** — authoritative V16 roster value; negligible visual delta.
9. **S2 hit timing (`abyss_claw`):** Demo `0.20s / 0.34s / 0.48s` (~12/20/29 ticks) vs V16 `ticks 11 / 18 / 25` (`0.183s / 0.300s / 0.417s`) -> **Chosen: `ticks 11 / 18 / 25` (V16 wins, minor feel change)** — slightly tighter 7-tick cadence per slash.
10. **Fighter field naming:** Demo `fighter.angle` / `fighter.cd.*` vs V16 `fighter.facingAngle` / `fighter.cooldowns.*` -> **Chosen: `fighter.facingAngle` / `fighter.cooldowns.*` (V16 wins)** — required for `Geometry2D.js` and `roster/` API compatibility.
11. **S3 stun, knockup, dash distance & sector geometry (`abyss_claw` — additional finding):** Demo applies `1.55s` stun on hit 1, `knockupZ: 0.55` on hit 3, `maxDist: 240`, range `190`, arcs `171°/130°` vs V16 `stunTicks: 27` (`0.45s`) + `knockupZ: 0.72` on hit 3, `maxDist: 260`, range `185`, arcs `165°/115°` -> **Chosen: V16 blueprint — FLAG AS FEEL CHANGE (see Open Decision D1)**.
12. **Arena coordinate space (additional finding):** Demo `2400×1440` top-left scrolling camera vs V16 `1280×720` fixed centered `(0, 0)` -> **Chosen: V16 `1280×720` centered `(0, 0)`** — required for cross-screen location sync and 2P tabletop parity.
