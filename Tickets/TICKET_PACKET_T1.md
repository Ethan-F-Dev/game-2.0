═══════════════════════════════════════════════════════════════
TICKET PACKET T1 — Campus MOBA V16 Rebuild
═══════════════════════════════════════════════════════════════

# ROLE
You are a senior engineer executing exactly one ticket (T1) in the
Campus MOBA V16 rebuild. You have no memory of prior tickets. Everything
you need is in this packet.

# HARD RULES (violating any voids the ticket)
1. src/logic/** imports NOTHING from src/game/**, src/ui/**, or any
   browser API. NO document, window, canvas, ctx, Math.random, Date.now,
   performance.now, requestAnimationFrame, setTimeout, setInterval.
2. All simulation timing is integer 60 Hz ticks (1 tick = 16.6667 ms).
   No floats for time, no dt-seconds anywhere in src/logic/**.
3. All randomness in src/logic/** comes from world.rng() — a seeded PRNG
   from src/logic/Prng.js. Never Math.random().
4. Arena is 1280×720 centered at (0, 0). Logical bounds:
   x ∈ [-640, +640], y ∈ [-360, +360]. No camera. No WORLD_W/WORLD_H.
5. No Pixi.js, no external engine, no dependency beyond: none. This
   ticket is pure ES modules + node --test. Do NOT add package.json
   dependencies.
6. Canonical field names: fighter.facingAngle (NOT angle),
   fighter.cooldowns.{atk,s1,s2,s3} (NOT cd.*), fighter.customBag.*,
   fighter.status.*.
7. No file in src/logic/** may exceed 250 lines.
8. Do not edit legacy/index.html or docs/FEEL_SPEC.md.
9. Every sim state change with a visual effect emits world.events[] with
   a deterministic eventKey of form "${tick}:${TYPE}:${id}".

# PROJECT STATE
- T0 CLOSED. legacy/index.html frozen. docs/FEEL_SPEC.md is the source
  of truth for all constants. docs/V16_DEVIATION_REGISTER.md lists
  B1-B28 (the demo's deviations — you are fixing B1-B19 in this ticket).
- All decisions D1-D5 closed. D1: abyss_claw S3 = 280/310/460 at ticks
  14/26/39, stun 27 ticks hit 3, knockup 0.72 hit 3. tai.atk.cooldown =
  25 ticks (0.42s, demo value).

# TICKET T1: Deterministic Core
## Objective
Build the headless, tick-based, deterministic simulation core for two
heroes (abyss_claw + tai). Prove it is reproducible via node --test.
No rendering. No DOM. No Canvas. This ticket builds the layer every
later ticket depends on.

## Inputs (read these two files)
1. docs/FEEL_SPEC.md — every constant you need. Read it fully first.
2. legacy/index.html — feel reference ONLY. Do NOT port its structure
   (it's a DOM-coupled monolith). Port only the numbers already captured
   in FEEL_SPEC; if any number is missing from FEEL_SPEC, use the demo.

## Spec excerpts (reproduced from V16 — you will not have V16 itself)

### V16 §2.1 — Headless simulation contract
src/logic/** is 100% decoupled from HTML5 Canvas, DOM, WebRTC, and
DevTools. Manages authoritative 60 Hz ticks (World.js), per-instance hero
states and custom bags (Fighter.js), dirty-flag stat recomputation and CC
flags (BuffSystem.js), shield-aware 5-stage hit resolution
(DamagePipeline.js), seeded PRNG (Prng.js), and modular match win rules
(Mode1v1.js, Mode2v2.js). World.saveState() and World.loadState(snapshot)
serialize the complete simulation state in < 0.2 ms so RollbackEngine.js
(Phase 6B) can rewind and resimulate ticks seamlessly.

### V16 §2.2 — Z-Height Leaps
Fighters track a logical zHeight ∈ [0, 1]. Visually their top-down
sprite scales up (1.0x → 1.35x) while their ground shadow shrinks;
logically, fighters with zHeight > 0.4 evade ground-level linear
projectiles while remaining vulnerable to ground AoE zones and anti-air
skills.

### V16 §2.11 — Analytical 2D Hitbox Math (Snippet 6, VERBATIM)
```js
// src/logic/Geometry2D.js — Pure headless 2D collision math (zero DOM/Canvas dependencies)
export function normalizeAngle(rad) {
  while (rad > Math.PI) rad -= Math.PI * 2;
  while (rad < -Math.PI) rad += Math.PI * 2;
  return rad;
}
export function circlesOverlap(ax, ay, ar, bx, by, br) {
  const dx = bx - ax;
  const dy = by - ay;
  const maxR = ar + br;
  return dx * dx + dy * dy <= maxR * maxR;
}
export function hitTestSector(attacker, target, range, arcRad, coreBypassDist = 48) {
  if (!target || target.isDead || target.hp <= 0) return false;
  const dx = target.x - attacker.x;
  const dy = target.y - attacker.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range + target.radius) return false;
  if (dist < coreBypassDist) return true; // Point-blank overlap forgiveness
  const angleToTarget = Math.atan2(dy, dx);
  const diff = Math.abs(normalizeAngle(angleToTarget - attacker.facingAngle));
  return diff <= arcRad * 0.5;
}
export function hitTestGroundProjectile(proj, target) {
  if (!target || target.isDead || target.hp <= 0) return false;
  if (target.zHeight > 0.4) return false; // Leaping fighter clears ground skill-shot
  return circlesOverlap(proj.x, proj.y, proj.radius, target.x, target.y, target.radius);
}
═══════════════════════════════════════════════════════════════
TICKET T1 FIX — 6 Test Failures
═══════════════════════════════════════════════════════════════

You delivered T1. `npm test` reports 15 pass / 6 fail. Fix exactly these
6 failures. Do not change design or add features. Do not touch legacy/,
docs/, EVIDENCE/T0/. Do not install dependencies.

# Failures to fix

## A. 1-tick status decay on apply (2 tests)

Failing:
- "abyss_claw S1 ... fluorescent mark" — expected 120, got 119
- "abyss_claw S3 ... stun 27t" — expected 27, got 26

Root cause: tickBuffsAndStatus runs in World.step step 1 before/alongside
scheduled actions, so status values set during a scheduled action decay
by 1 in the same tick.

Fix (choose one — document choice in deviations.md):
  (a) Decay statuses at END of tick, after scheduled actions fire.
  (b) Store appliedTick on each status; skip decay on the apply tick.
  (c) Apply statuses with +1 margin (27 set = 26 effective; adjust tests).

Recommendation: (b). It's explicit and rollback-obvious.

## B. Event field collision (2 tests)

Failing:
- "tai S1 spawns magma_abyss zone" — expected zoneSpawnTick 8, got null
- "tai S2 ... stationary_flame_field" — expected 1 ZONE_SPAWN, got 0

Root cause: World.emitEvent spreads payload AFTER setting type.
spawnZone/spawnProjectile payloads include `type: zone.type` / `type:
proj.type` — which overwrites the event type. So ev.type === 'magma_abyss'
not 'ZONE_SPAWN'. Tests checking ev.type === 'ZONE_SPAWN' never match.
Same bug is latent in PROJ_SPAWN.

Fix:
  1. In spawnZone: rename payload `type` → `zoneType`
  2. In spawnProjectile: rename payload `type` → `projType`
  3. Add guard in emitEvent: throw if payload.type, payload.eventKey,
     payload.tick, or payload.id is defined (prevents future collisions)
  4. Update tests to use ev.zoneType / ev.projType for specific type
     checks (but keep `ev.type === 'ZONE_SPAWN'` for the event kind)

## C. Test bug (1 test)

Failing:
- "abyss_claw S2 leap clears Tai S2 ground projectile" — expected claw HP
  2070, got 1998

Root cause: Test bug, not code bug. Tai cast S2 while stationary →
stationaryZone=true → projectile hit (330 dmg) → flame field spawned →
field ticked 72 DoT within the 30-tick window. Total 402 not 330.

Fix: add `moveX: 1` (or moveY) to the Tai cast input in the grounded
control run. Moving while casting sets stationaryZone=false → no field
spawns → only 330 damage lands → test matches.

## D. Hard-rule violation (1 test)

Failing:
- "Hard Rules static audit" — World.js is 263 lines, limit is 250

Fix: split World.js to stay <= 250 lines per file. Suggested split:
- Move _applyFighterInput out of World.js. Best target: CombatResolver.js
  (already handles combat ticking) or new WorldInput.js. Call as
  `applyFighterInput(world, fighter, input)` from World.step.
- Result target: World.js ~180-200 lines.

# Acceptance after fix

- `npm test` exits 0 with 21/21 pass
- No new files outside src/logic/** and tests/**
- No file in src/logic/** exceeds 250 lines
- Zero forbidden tokens still
- Update EVIDENCE/T1/deviations.md with:
  * which fix option you chose for bucket A
  * the payload field renames for bucket B
  * that bucket C was a test bug (not code)
  * how you split World.js for bucket D

# Deliverables

- Fixed src/logic/*.js files
- Fixed tests (only the 3 test files that need it)
- Updated EVIDENCE/T1/deviations.md
- Reply with full `npm test` output

# WHEN DONE
1. Paste the full `npm test` output (should show 21 pass)
2. Paste the updated EVIDENCE/T1/deviations.md
3. STOP. Do not start T2.

═══════════════════════════════════════════════════════════════
═══════════════════════════════════════════════════════════════
TICKET T1 FIX ROUND 2 — Single LOC violation
═══════════════════════════════════════════════════════════════

npm test: 20 pass / 1 fail. The only remaining failure is:

  src/logic/roster/abyssClaw.js exceeds 250 lines (261)

All functional tests pass. This is purely a line-count limit fix.

# Task

Split src/logic/roster/abyssClaw.js so it is <= 250 lines, keeping
all behavior identical (the tests for abyss_claw are currently green
and must remain green).

# Suggested approach

Extract hero-agnostic helper functions to a shared module:
- src/logic/roster/helpers.js (new file, pure ES module, no DOM)
- Move: applySectorToEnemies, aimAtNearestEnemy, computeLockDashDest,
  clampArenaPos, cdValue — OR a subset if they're the biggest win
- Update abyssClaw.js to import them
- If tai.js uses the same helpers, update tai.js to import from the
  same module (don't duplicate)
- Update roster/index.js if needed

# Hard rules (unchanged from T1)

- No file in src/logic/** may exceed 250 lines
- Zero forbidden tokens (no document, window, canvas, ctx, Math.random,
  Date.now, performance.now, setTimeout, setInterval, WORLD_W, WORLD_H)
- No new dependencies
- Do not change any game behavior — all 21 tests must pass after the split
- Do not touch: legacy/, docs/, EVIDENCE/T0/, EVIDENCE/T1/ (I update those)

# Acceptance

- `npm test` exits 0 with 21/21 pass
- Every file in src/logic/** is <= 250 lines
- No forbidden tokens

# Deliverables

- New src/logic/roster/helpers.js (or wherever you put shared code)
- Modified src/logic/roster/abyssClaw.js
- Modified src/logic/roster/tai.js if it now imports helpers
- Modified src/logic/roster/index.js if it needs re-exports
- Reply with the full `npm test` output (should show 21 pass)
- Reply with `wc -l src/logic/**/*.js` so I can see all files are under 250

# WHEN DONE
1. Paste npm test output (21 pass)
2. Paste the wc -l output
3. Append a short note to your reply about what was extracted
4. STOP. T1 closes after my review.
═══════════════════════════════════════════════════════════════