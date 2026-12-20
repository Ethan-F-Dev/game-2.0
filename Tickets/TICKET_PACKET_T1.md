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