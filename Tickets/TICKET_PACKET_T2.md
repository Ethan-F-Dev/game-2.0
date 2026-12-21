═══════════════════════════════════════════════════════════════
TICKET PACKET T2 — Campus MOBA V16 Rebuild
═══════════════════════════════════════════════════════════════

# ROLE
You are a senior engineer executing exactly one ticket (T2) in the
Campus MOBA V16 rebuild. You have no memory of prior tickets. Everything
you need is in this packet.

# HARD RULES (violating any voids the ticket)
1. src/logic/** imports NOTHING from src/game/**, src/ui/**, or any
   browser API. NO document, window, canvas, ctx, Math.random,
   Date.now, performance.now, requestAnimationFrame, setTimeout,
   setInterval.
2. All simulation timing is integer 60 Hz ticks.
3. All randomness in src/logic/** comes from world.rng() (Prng.js).
4. Arena is 1280×720 centered at (0, 0), bounds x∈[-640,640], y∈[-360,360].
5. No new dependencies. Vite + node --test only (node --test is built-in).
6. Canonical names: fighter.facingAngle, fighter.cooldowns.{atk,s1,s2,s3},
   fighter.customBag.*, fighter.status.*.
7. No file in src/logic/** may exceed 250 lines.
8. Do not edit legacy/index.html, docs/FEEL_SPEC.md, docs/PROJECT_STATE.md,
   EVIDENCE/T0/, EVIDENCE/T1/, or any T1 test file.
9. Every state change with a visual effect emits world.events[] with a
   deterministic eventKey (${tick}:${TYPE}:${id}).
10. BotController MUST NOT branch on heroId. It reads each skill's `ai`
    metadata only. Any `if (heroId === ...)` inside BotController.js
    is a hard-rule violation.

# PROJECT STATE
- T0 CLOSED (freeze + FEEL_SPEC + deviation register)
- T1 CLOSED (deterministic core — 21/21 tests pass, commit 30811e9)
- Existing T1 files in src/logic/ (you can read them, do NOT edit them
  except roster/abyssClaw.js and roster/tai.js which you extend with
  `ai` metadata):
  * Constants.js, Prng.js, Geometry2D.js, BuffSystem.js,
    DamagePipeline.js, Fighter.js, World.js, WorldInput.js,
    CombatResolver.js, Mode1v1.js, Mode2v2.js
  * roster/helpers.js, roster/abyssClaw.js, roster/tai.js, roster/index.js
- T1 tests in tests/ — 21 tests, all pass. Do NOT break them.
- Decision D1 (closed): abyss_claw S3 = 280/310/460 @ ticks 14/26/39,
  stun 27 hit 3, knockup 0.72. tai.atk.cooldown = 25 ticks.

# TICKET T2: BotController + AI Metadata
## Objective
Add declarative `ai` metadata to both heroes' skill definitions and build
a generic BotController that pilots ANY hero using only that metadata.
Prove bot determinism and hero-agnosticism via a bot-vs-bot 3-minute
headless match.

## Inputs (upload these files)
1. src/logic/Constants.js
2. src/logic/roster/abyssClaw.js
3. src/logic/roster/tai.js
4. src/logic/World.js  (to understand step() input shape)
5. src/logic/Fighter.js (to understand fighter state shape)
6. tests/abyss_claw.test.js (T1 test style reference)

## Spec excerpts (reproduced — you will not have V16 itself)

### V16 §2.11 — Reference Hero Blueprint (Snippet 7 — ai metadata shape)
```js
atk: {
  cooldownTicks: 20,
  windupTicks: 4,
  ai: { intent: 'MELEE_POKE', range: 135 },
  onCast(world, self) { ... }
},
s1: {
  cooldownTicks: 216,
  ai: { intent: 'GAP_CLOSE', minRange: 165, maxRange: 360 },
  onCast(world, self) { ... }
},
s2: {
  cooldownTicks: 312,
  ai: { intent: 'BURST_COMBO', maxRange: 320 },
  timeline: [ ... ]
},
s3: {
  cooldownTicks: 510,
  ai: { intent: 'EXECUTE_ULT', maxRange: 340, minHpRatioToCast: 0.65 },
  timeline: [ ... ]
}
═══════════════════════════════════════════════════════════════
TICKET T2 FIX — BotController.js LOC violation
═══════════════════════════════════════════════════════════════

npm test: 25/27 pass. 2 fail. Both fail on the same LOC violation:

  src/logic/BotController.js = 285 lines (hard limit 250)

Failing tests:
- tests/bot_controller.test.js  "Hard Rules 1, 7, 10"
- tests/pipeline_modes_rules.test.js  "Hard Rules static audit"

# Task

Split src/logic/BotController.js so it is <= 250 lines. All 27 tests
must pass after the split. Zero behavior change.

# Suggested split

Extract the 4 pure helper functions to a new file
src/logic/BotHelpers.js:

- evaluateSkill(skillDef, ctx)
- computePreferredRange(skills, selfHpRatio, enemyHpRatio)
- computeHazardVector(world, fighter, strafeDir)
- computeAimAngle(fighter, target, mem, dist, ai)

Also move the two constants:
- WALL_MARGIN
- PROJECTILE_LOOKAHEAD_TICKS

BotController.js imports them from BotHelpers.js and keeps only the
class + memory state. Target: ~180 lines.

# Hard rules (unchanged)

- No file in src/logic/** may exceed 250 lines
- No new dependencies
- Zero forbidden tokens (no document, window, canvas, ctx, Math.random,
  Date.now, performance.now, setTimeout, setInterval, WORLD_W, WORLD_H)
- BotController.js must still have ZERO heroId branching (no string
  literals 'abyss_claw' or 'tai', no `heroId ===` regex match)
- No behavior change — all 27 tests must pass

# Do NOT touch

- src/logic/roster/abyssClaw.js (237 LOC — under limit, leave alone)
- src/logic/roster/tai.js (241 LOC — under limit, leave alone)
- tests/bot_controller.test.js, tests/pipeline_modes_rules.test.js
- Any T1 core file
- tests/ — no test changes needed

# Deliverables

- New src/logic/BotHelpers.js (~90 lines)
- Modified src/logic/BotController.js (~180 lines)
- Reply with:
  1. npm test output (27/27 pass)
  2. wc -l src/logic/BotController.js src/logic/BotHelpers.js
  3. Updated deviations.md entry noting the split

# WHEN DONE
1. Paste npm test output (27 pass)
2. Paste wc -l output
3. STOP. T2 closes after my review.
═══════════════════════════════════════════════════════════════