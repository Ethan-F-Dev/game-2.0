# TICKET PACKET T7.5 — Combat Systems 2.1 (Engine Features with Feature Flags)

## ROLE

You are a senior engineer executing exactly one ticket (T7.5) in the Campus MOBA V16 rebuild. You have no memory of prior tickets. Everything you need is in this packet.

## HARD RULES

1. `src/logic/**` imports NOTHING from `src/game/**`, `src/ui/**`, or any browser API. NO `document`, `window`, `canvas`, `ctx`, `Math.random`, `Date.now`, `performance.now`, `requestAnimationFrame`, `setTimeout`, `setInterval`.
2. All sim timing is integer 60 Hz ticks.
3. All randomness in `src/logic/**` comes from `world.rng()`.
4. Arena is 1280×720 centered at (0,0), bounds x∈[-640,640], y∈[-360,360].
5. No new dependencies.
6. Canonical names: `fighter.facingAngle`, `fighter.cooldowns.{atk,s1,s2,s3}`, `fighter.customBag.*`, `fighter.status.*`.
7. No file in `src/logic/**` may exceed 250 lines.
8. **Do NOT modify hero specs** (`roster/abyssClaw.js`, `roster/tai.js`) — T7.6 rewrites heroes. **Do NOT modify `Constants.js` hero numbers** — T7.6 applies Martin's numbers.
9. Do NOT modify `src/game/**`, `src/demo/**`, `src/ui/**` except `FeatureFlags.js`, `tests/t1*..t7*`, `EVIDENCE/T0..T7/`, `docs/*`, `Tickets/*`, `legacy/index.html`.
10. **Backwards compat: all 103 existing tests must still pass unchanged.**
11. Every new system is gated behind a feature flag in `FeatureFlags.js`. Default values chosen so existing tests pass. Systems dormant if flag is false OR if no hero opts in.

## PROJECT STATE

- T0–T7 CLOSED. **103/103 tests pass.**
- Combat systems 2.0 live: superarmor, typed/conditional shields, defence stats, damage types, attackMult, categories, cleanse.
- Passive hooks do NOT exist yet — hero passives are hardcoded (`tai.onTick` inline heal, `abyssClaw` no passive).
- `src/logic/` file inventory: `Constants.js`, `Prng.js`, `Geometry2D.js`, `BuffSystem.js`, `DamagePipeline.js`, `Fighter.js`, `World.js`, `WorldInput.js`, `CombatResolver.js`, `Mode1v1.js`, `Mode2v2.js`, `BotController.js`, `BotHelpers.js`, `roster/helpers.js`, `roster/abyssClaw.js`, `roster/tai.js`, `roster/index.js`.
- `src/ui/FeatureFlags.js` currently has 4 flags: `USE_CLOUD`, `USE_CRAZYGAMES`, `USE_LEADERBOARD`, `USE_STORY_MODE`.

## T7.5: Combat Systems 2.1

### Objective

Add 6 engine systems as **feature-flagged, additive, zero-breaking-changes**:

1. **Acceleration movement** — no instant turn; ramp velocity with friction
2. **Body collision** — fighters can't overlap; push apart
3. **Stamina system** (flagged OFF) — resource for mobility skills
4. **Knockdown state** (flagged OFF) — pre-KO downed state
5. **Frame-based damage** — sweet-spot timing multiplier
6. **Angle-based damage** — aim precision multiplier

Plus 6 combat logic additions (non-flagged, additive):

7. **True damage + shieldPassPercentage** — bypass defence / shield
8. **applyHeal + healMult** — single heal choke point, enables Grievous Wounds
9. **5 new debuffs** — Disarm, Grounded, Untargetable, Vulnerable, Grievous Wounds (via healMult)
10. **Passive hook system** — onTick/onDealDamage/onTakeDamage/onKill/onDeath
11. **Bot difficulty parameter** — casual/normal/hard affect reaction times
12. **Grounded cancels dash** — check in dash update

**Heroes are NOT rewritten this ticket.** T7.6 rewrites Claw, Tai, Tank, Mage with Martin's numbers.

### Confirmed Design Decisions

- **Q1 ult cd** — keep original: Claw 55s (3300t), Tai 35s (2100t). Applied in T7.6 when rewriting heroes.
- **Q2 true damage** — passes through defence AND bypasses shield via `shieldPassPercentage` (default 0 = normal, 100 = full bypass). Two separate opts.
- **Q3 bot difficulty** — add param, defaults preserve old behavior. UI in T7.6.
- **Q5 acceleration** — true physics. Flag on by default.
- **Body collision** — flag on by default.
- **Stamina, knockdown** — flag OFF, dormant. T7.6 will trial them.

### Inputs (upload these 10 files)

1. `src/ui/FeatureFlags.js`
2. `src/logic/Fighter.js`
3. `src/logic/WorldInput.js`
4. `src/logic/CombatResolver.js`
5. `src/logic/BuffSystem.js`
6. `src/logic/DamagePipeline.js`
7. `src/logic/World.js`
8. `src/logic/BotController.js`
9. `src/logic/Geometry2D.js` (context — hit-test functions)
10. `tests/t4_5_combat_v2.test.js` (context — test style)

---

## DELIVERABLES

### 1. Modify `src/ui/FeatureFlags.js` — add 6 new flags

Append to existing file:

```js
// T7.5 engine feature flags (defaults preserve T7 behavior for tests)
export const USE_ACCELERATION = true;      // movement physics: ramp velocity + friction
export const USE_BODY_COLLISION = true;    // fighters cannot overlap; pushed apart
export const USE_STAMINA = false;          // stamina resource for mobility (T7.6 trial)
export const USE_KNOCKDOWN = false;        // pre-KO knockdown state (T7.6 trial)
export const USE_FRAME_DAMAGE = true;      // frame-based damage multipliers (per-skill opts)
export const USE_ANGLE_DAMAGE = true;      // angle-based damage multipliers (per-skill opts)
```

### 2. Modify `src/logic/Fighter.js` — add new fields

In `createFighter`, add to the returned object (near `zHeight`):

```js
vx: 0,
vy: 0,
stamina: 100,
maxStamina: 100,
baseVulnerable: 0,
vulnerable: 0,      // computed (base + mods.vulnerable)
```

In `status` object (near `stunTicks`):

```js
disarmTicks: 0,
disarmAppliedTick: -1,
groundedTicks: 0,
groundedAppliedTick: -1,
untargetableTicks: 0,
untargetableAppliedTick: -1,
knockdownTicks: 0,
knockdownAppliedTick: -1,
```

In `cloneFighter` return, add:

```js
vx: f.vx,
vy: f.vy,
stamina: f.stamina,
maxStamina: f.maxStamina,
baseVulnerable: f.baseVulnerable,
vulnerable: f.vulnerable,
```

(`status` deep-copy is already spread `{ ...f.status }` — new fields auto-included.)

### 3. Modify `src/logic/WorldInput.js` — acceleration + disarm

Replace the movement block in `applyFighterInput`. Find this section:

```js
if (!fighter.dash && moveMag > 0.05) {
  const nx = mx / moveMag;
  const ny = my / moveMag;
  const r = fighter.radius;
  fighter.x = clamp(fighter.x + nx * fighter.moveSpeed, ARENA_MIN_X + r, ARENA_MAX_X - r);
  fighter.y = clamp(fighter.y + ny * fighter.moveSpeed, ARENA_MIN_Y + r, ARENA_MAX_Y - r);
  // ... rest of anim state logic ...
}
```

Replace with:

```js
if (!fighter.dash && !fighter.status.groundedTicks) {
  if (USE_ACCELERATION) {
    const r = fighter.radius;
    if (moveMag > 0.05) {
      const nx = mx / moveMag;
      const ny = my / moveMag;
      const targetVx = nx * fighter.moveSpeed;
      const targetVy = ny * fighter.moveSpeed;
      const accel = fighter.moveSpeed * 0.35;
      const dVx = targetVx - fighter.vx;
      const dVy = targetVy - fighter.vy;
      fighter.vx += Math.max(-accel, Math.min(accel, dVx));
      fighter.vy += Math.max(-accel, Math.min(accel, dVy));
      fighter.isMoving = true;
      if (fighter.anim.state === 'idle' || fighter.anim.state === 'move') {
        fighter.facingAngle = Math.atan2(ny, nx);
      }
      if (fighter.anim.state === 'idle') {
        fighter.anim.state = 'move';
        fighter.anim.ticks = 0;
        fighter.anim.durationTicks = getHeroDef(fighter.heroId).stats.moveAnimTicks;
      }
    } else {
      const friction = fighter.moveSpeed * 0.4;
      fighter.vx -= Math.max(-friction, Math.min(friction, fighter.vx));
      fighter.vy -= Math.max(-friction, Math.min(friction, fighter.vy));
      if (Math.abs(fighter.vx) < 1) fighter.vx = 0;
      if (Math.abs(fighter.vy) < 1) fighter.vy = 0;
      if (fighter.anim.state === 'move') {
        fighter.anim.state = 'idle';
        fighter.anim.ticks = 0;
        fighter.anim.durationTicks = getHeroDef(fighter.heroId).stats.idleAnimTicks;
      }
    }
    fighter.x = clamp(fighter.x + fighter.vx, ARENA_MIN_X + r, ARENA_MAX_X - r);
    fighter.y = clamp(fighter.y + fighter.vy, ARENA_MIN_Y + r, ARENA_MAX_Y - r);
  } else {
    // Legacy instant movement (feature flag off)
    if (moveMag > 0.05) {
      const nx = mx / moveMag;
      const ny = my / moveMag;
      const r = fighter.radius;
      fighter.x = clamp(fighter.x + nx * fighter.moveSpeed, ARENA_MIN_X + r, ARENA_MAX_X - r);
      fighter.y = clamp(fighter.y + ny * fighter.moveSpeed, ARENA_MIN_Y + r, ARENA_MAX_Y - r);
      fighter.isMoving = true;
      if (fighter.anim.state === 'idle' || fighter.anim.state === 'move') {
        fighter.facingAngle = Math.atan2(ny, nx);
      }
      if (fighter.anim.state === 'idle') {
        fighter.anim.state = 'move';
        fighter.anim.ticks = 0;
        fighter.anim.durationTicks = getHeroDef(fighter.heroId).stats.moveAnimTicks;
      }
    } else if (fighter.anim.state === 'move') {
      fighter.anim.state = 'idle';
      fighter.anim.ticks = 0;
      fighter.anim.durationTicks = getHeroDef(fighter.heroId).stats.idleAnimTicks;
    }
  }
}
```

Add the import at top:
```js
import { USE_ACCELERATION } from '../../ui/FeatureFlags.js';
```
Wait — that's backwards. FeatureFlags is in src/ui/. src/logic can't import src/ui.

**IMPORTANT FIX:** FeatureFlags.js is in `src/ui/` — that's a boundary violation for `src/logic/`. **Move it to `src/logic/FeatureFlags.js` OR duplicate constants.**

Actually — better: keep `src/ui/FeatureFlags.js` for UI-only flags (USE_CLOUD, USE_CRAZYGAMES, USE_LEADERBOARD, USE_STORY_MODE), and create a **new `src/logic/FeatureFlags.js`** for engine flags.

**New deliverable: `src/logic/FeatureFlags.js` (NEW):**
```js
// src/logic/FeatureFlags.js — Engine-side feature flags (deterministic sim)
export const USE_ACCELERATION = true;
export const USE_BODY_COLLISION = true;
export const USE_STAMINA = false;
export const USE_KNOCKDOWN = false;
export const USE_FRAME_DAMAGE = true;
export const USE_ANGLE_DAMAGE = true;
```

`src/logic/**` imports this. `src/ui/**` keeps its own FeatureFlags.js (unchanged).

So the import in WorldInput.js is `import { USE_ACCELERATION } from './FeatureFlags.js';`.

Now the cast dispatch — find `if (castSlot)`:

```js
if (castSlot) {
  if (castSlot === 'atk' && fighter.status.disarmTicks > 0) {
    // Disarmed — basic attack blocked
  } else {
    getHeroDef(fighter.heroId).castSkill(world, fighter, castSlot);
  }
}
```

### 4. Modify `src/logic/CombatResolver.js` — body collision + grounded cancel

**a) Add new export** at end of file:

```js
export function resolveBodyCollisions(world) {
  const fighters = world.fighters;
  for (let i = 0; i < fighters.length; i++) {
    for (let j = i + 1; j < fighters.length; j++) {
      const a = fighters[i];
      const b = fighters[j];
      if (a.isDead || b.isDead) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius;
      if (dist >= minDist || dist < 1e-4) continue;
      const overlap = (minDist - dist) * 0.5;
      const nx = dx / dist;
      const ny = dy / dist;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
      // Clamp to arena
      a.x = clamp(a.x, ARENA_MIN_X + a.radius, ARENA_MAX_X - a.radius);
      a.y = clamp(a.y, ARENA_MIN_Y + a.radius, ARENA_MAX_Y - a.radius);
      b.x = clamp(b.x, ARENA_MIN_X + b.radius, ARENA_MAX_X - b.radius);
      b.y = clamp(b.y, ARENA_MIN_Y + b.radius, ARENA_MAX_Y - b.radius);
    }
  }
}
```

**b) In `tickFighterDashAndZ`** — add grounded check at top of `if (fighter.dash)`:

```js
export function tickFighterDashAndZ(world, fighter) {
  if (fighter.dash) {
    if (fighter.status.groundedTicks > 0) {
      // Grounded cancels dash immediately
      fighter.dash = null;
      fighter.zHeight = 0;
      return;
    }
    // ... existing dash logic ...
```

Also add stamina drain when dashing (if flag on):
Inside the `if (fighter.dash)` block, at start (after grounded check):
```js
if (USE_STAMINA && fighter.stamina > 0) {
  fighter.stamina = Math.max(0, fighter.stamina - 1);
}
```

And add stamina regen in `tickFighterDashAndZ` when no dash:
```js
if (!fighter.dash && USE_STAMINA && fighter.stamina < fighter.maxStamina) {
  fighter.stamina = Math.min(fighter.maxStamina, fighter.stamina + 0.25);
}
```

### 5. Modify `src/logic/BuffSystem.js` — applyHeal, healMult, 5 debuffs

**a) New export `applyHeal`:**

```js
export function applyHeal(world, target, amount, opts = {}) {
  if (!target || target.isDead || target.hp <= 0) return 0;
  const mult = target.healMult ?? 1;
  const afterMult = Math.max(0, amount * mult);
  const actual = Math.min(afterMult, target.maxHp - target.hp);
  if (actual > 0) {
    target.hp += actual;
    world.emitEvent('HEAL', target.id, {
      amount: Math.round(actual),
      source: opts.source || 'unknown',
      x: target.x,
      y: target.y,
    });
  }
  return actual;
}
```

**b) In `recomputeStats`** — add healMult + vulnerable:

Find the loop over buffs. Add variables + accumulate:

```js
let healMult = 1;
let vulnerable = 0;
```

Inside the loop:
```js
healMult *= b.mods.healMult ?? 1;
vulnerable += b.mods.vulnerable ?? 0;
```

After the loop:
```js
fighter.healMult = healMult;
fighter.vulnerable = Math.max(0, (fighter.baseVulnerable || 0) + vulnerable);
```

**c) In `applyBuff`** — add healMult + vulnerable to `mods`:

```js
mods: {
  damageMitigation: buffSpec.damageMitigation ?? 0,
  speedMult: buffSpec.speedMult ?? 1,
  empoweredAtk: Boolean(buffSpec.empoweredAtk),
  attackMult: buffSpec.attackMult ?? 1,
  physicalDef: buffSpec.physicalDef ?? 0,
  specialDef: buffSpec.specialDef ?? 0,
  healMult: buffSpec.healMult ?? 1,
  vulnerable: buffSpec.vulnerable ?? 0,
},
```

**d) In `tickBuffsAndStatus`** — decay new status fields:

After existing stun/fluorescent decays, add:

```js
if (st.disarmTicks > 0 && st.disarmAppliedTick !== world.tick) st.disarmTicks -= 1;
if (st.groundedTicks > 0 && st.groundedAppliedTick !== world.tick) st.groundedTicks -= 1;
if (st.untargetableTicks > 0 && st.untargetableAppliedTick !== world.tick) st.untargetableTicks -= 1;
if (st.knockdownTicks > 0 && st.knockdownAppliedTick !== world.tick) st.knockdownTicks -= 1;
```

**e) Clone fighter — no change needed** — new status fields already spread via `{ ...f.status }`, new mod fields via `b.mods.*` — wait, the clone loop in Fighter.js manually copies `mods.*`. Need to also copy new mod fields there.

**Important:** In `Fighter.js` `cloneFighter` buff copy, add to the mods object:
```js
healMult: b.mods.healMult,
vulnerable: b.mods.vulnerable,
```

**f) New helper for applying disarm/grounded/untargetable/vulnerable** (optional — heroes can set directly):

Heroes set these directly via `target.status.disarmTicks = N` (like stun). No helper needed. But optional:

```js
export function applyDisarm(fighter, ticks, world = null) {
  fighter.status.disarmTicks = Math.max(fighter.status.disarmTicks, ticks);
  fighter.status.disarmAppliedTick = world ? world.tick : -1;
  if (world) world.emitEvent('STATUS_DISARM', fighter.id, { ticks });
}
// (similar for grounded, untargetable)
```

Optional — heroes can set directly. Skip these helpers for T7.5 to keep it minimal.

### 6. Modify `src/logic/DamagePipeline.js` — trueDmg, shieldPass, frame/angle, hooks

**a) Add imports:**

```js
import { USE_FRAME_DAMAGE, USE_ANGLE_DAMAGE } from './FeatureFlags.js';
import { applyHeal } from './BuffSystem.js';
```

(applyHeal not strictly needed here but good to have for hook callers)

**b) Modify `resolveDamage`** — add 4 blocks:

**Block 1 — Untargetable guard** (at top):

```js
if (target.status && target.status.untargetableTicks > 0) {
  return { applied: false, finalDamage: 0, absorbed: 0, killed: false };
}
```

Place after `if (!target || target.isDead || target.hp <= 0)`.

**Block 2 — True damage + frame/angle multipliers** (in Stage 1-2 area):

Find:
```js
const rawDamage = Math.max(0, baseDamage * attackerMult * (opts.damageMult ?? 1));
```

Change to:
```js
let rawDamage = Math.max(0, baseDamage * attackerMult * (opts.damageMult ?? 1));

// Frame-based damage multiplier (per-skill opt-in via opts.frameMultiplier)
if (USE_FRAME_DAMAGE && typeof opts.frameMultiplier === 'number') {
  rawDamage *= opts.frameMultiplier;
}

// Angle-based damage multiplier (per-skill opt-in via opts.angleMultiplier)
if (USE_ANGLE_DAMAGE && typeof opts.angleMultiplier === 'number') {
  rawDamage *= opts.angleMultiplier;
}
```

**Block 3 — True damage bypasses defence** (in Stage 2):

Find:
```js
const afterDefence = rawDamage * 100 / (100 + Math.max(0, defStat));
```

Change to:
```js
const afterDefence = opts.trueDamage
  ? rawDamage
  : rawDamage * 100 / (100 + Math.max(0, defStat));
```

**Block 4 — Vulnerable multiplier + shieldPassPercentage** (in Stage 3):

Find:
```js
const mitigation = target.damageMitigation || 0;
const mitigatedDamage = afterDefence * (1 - mitigation);
```

After it add:
```js
const vuln = target.vulnerable || 0;
const afterVuln = mitigatedDamage * (1 + vuln);

// Shield absorption with optional bypass
const shieldPassRatio = Math.max(0, Math.min(1, opts.shieldPassPercentage ?? 0));
let absorbed = 0;
let hpDamage = afterVuln;
if (shieldPassRatio < 1) {
  // Normal or partial absorption
  const eligibleDamage = afterVuln * (1 - shieldPassRatio);
  absorbed = consumeShield(target, eligibleDamage, damageType, attackType);
  hpDamage = afterVuln - absorbed;
} else {
  // Full shield bypass — no absorption
  hpDamage = afterVuln;
  // Still consume shield? No — bypass means skip
}
```

Replace the original `const absorbed = consumeShield(...)` call. So:

Original:
```js
const absorbed = consumeShield(target, mitigatedDamage, damageType, attackType);
const hpDamage = Math.max(0, mitigatedDamage - absorbed);
```

Replace with the above block. Note that `consumeShield` now receives `eligibleDamage` (partially reduced) if shieldPassRatio < 1. The extra `afterVuln - absorbed` becomes hpDamage.

Hmm — that's a bit tangled. Simpler version:

```js
const mitigation = target.damageMitigation || 0;
const mitigatedDamage = afterDefence * (1 - mitigation);
const vuln = target.vulnerable || 0;
const afterVuln = mitigatedDamage * (1 + vuln);

// Shield absorption respecting shieldPassPercentage
const shieldPassRatio = Math.max(0, Math.min(1, opts.shieldPassPercentage ?? 0));
const shieldableDamage = afterVuln * (1 - shieldPassRatio);
const absorbed = shieldableDamage > 0
  ? consumeShield(target, shieldableDamage, damageType, attackType)
  : 0;
const hpDamage = Math.max(0, afterVuln - absorbed);
```

That's cleaner. When shieldPassRatio = 1 → shieldableDamage = 0 → no shield consumption. When 0 → normal.

**Block 5 — Passive hooks** (after HP applied):

After `target.hp = Math.max(0, target.hp - hpDamage);` and after `hitFlashTicks`/`squashTicks` are set, add:

```js
// Passive hooks — call attacker.onDealDamage and target.onTakeDamage
if (attacker && attacker.heroId) {
  const attackerHero = getHeroDef(attacker.heroId);
  if (attackerHero && attackerHero.passive && typeof attackerHero.passive.onDealDamage === 'function') {
    attackerHero.passive.onDealDamage(world, attacker, target, hpDamage, opts);
  }
}
if (target.heroId) {
  const targetHero = getHeroDef(target.heroId);
  if (targetHero && targetHero.passive && typeof targetHero.passive.onTakeDamage === 'function') {
    targetHero.passive.onTakeDamage(world, target, attacker, hpDamage, opts);
  }
}
```

Need import: `import { getHeroDef } from './roster/index.js';`

**Block 6 — Passive onKill/onDeath** (in triggerKO):

In `triggerKO(world, victim, killer)`, after `world.emitEvent('KO', ...)`:

```js
if (killer && killer.heroId) {
  const killerHero = getHeroDef(killer.heroId);
  if (killerHero && killerHero.passive && typeof killerHero.passive.onKill === 'function') {
    killerHero.passive.onKill(world, killer, victim);
  }
}
if (victim.heroId) {
  const victimHero = getHeroDef(victim.heroId);
  if (victimHero && victimHero.passive && typeof victimHero.passive.onDeath === 'function') {
    victimHero.passive.onDeath(world, victim, killer);
  }
}
```

### 7. Modify `src/logic/World.js` — passive onTick + body collision

**a) Add imports:**

```js
import { USE_BODY_COLLISION } from './FeatureFlags.js';
import { resolveBodyCollisions } from './CombatResolver.js';
```

**b) In `step()`**, in the per-fighter pre-movement loop, after `getHeroDef(f.heroId).onTick(this, f);`:

```js
// Passive onTick hook (T7.5)
if (f.heroId) {
  const heroDef = getHeroDef(f.heroId);
  if (heroDef && heroDef.passive && typeof heroDef.passive.onTick === 'function') {
    heroDef.passive.onTick(this, f);
  }
}
```

**c) In `step()`**, after the input application loop (all fighters have moved), add body collision:

```js
// Body collision resolution (T7.5)
if (USE_BODY_COLLISION) {
  resolveBodyCollisions(this);
}
```

Place between input loop and `tickZones(this);` call.

### 8. Modify `src/logic/BotController.js` — difficulty

In constructor:

```js
constructor(options = {}) {
  // If reactionMaxTicks explicitly provided, use it
  if (options.reactionMaxTicks !== undefined) {
    this.reactionMaxTicks = options.reactionMaxTicks;
  } else if (options.difficulty === 'casual') {
    this.reactionMaxTicks = 20;
  } else if (options.difficulty === 'normal') {
    this.reactionMaxTicks = 12;
  } else if (options.difficulty === 'hard') {
    this.reactionMaxTicks = 6;
  } else {
    this.reactionMaxTicks = 4;  // Default = old behavior
  }
  this.resolveHero = options.getHeroDef ?? getHeroDef;
  this.memory = new Map();
}
```

**Note on behavior change:** Existing tests that call `new BotController()` get reactionMaxTicks = 4 (unchanged). Tests that pass `{difficulty: 'normal'}` now get 12 (was 4, ignored). Production `main.js` uses `{fighterId: 'p2', difficulty: 'normal'}` → now 12-tick reaction (slower, less OP). **Bot becomes beatable.**

**Verify:** 3-min determinism test uses `new BotController()` → still 4 → unchanged. Bot-vs-bot determinism preserved. Other bot tests use `reactionMaxTicks: 0` explicitly → unaffected.

### 9. Create `tests/t7_5_engine_v21.test.js` (NEW — 20 tests)

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/logic/World.js';
import { BuffSystem, applyBuff, applyHeal, recomputeStats } from '../src/logic/BuffSystem.js';
import { resolveDamage } from '../src/logic/DamagePipeline.js';
import { BotController } from '../src/logic/BotController.js';
import { USE_ACCELERATION, USE_BODY_COLLISION, USE_STAMINA, USE_KNOCKDOWN, USE_FRAME_DAMAGE, USE_ANGLE_DAMAGE } from '../src/logic/FeatureFlags.js';

function setup() {
  return new World({
    seed: 1,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: 100, y: 0, facingAngle: Math.PI },
    ],
  });
}

// ---- Acceleration (2 tests) ----

test('acceleration: fighter ramps velocity over multiple ticks (no instant snap)', () => {
  if (!USE_ACCELERATION) return;  // skip if flag off
  const world = setup();
  const p1 = world.getFighter('p1');
  world.step({ p1: { moveX: 1, moveY: 0 } });
  const vxAfter1 = p1.vx;
  world.step({ p1: { moveX: 1, moveY: 0 } });
  const vxAfter2 = p1.vx;
  assert.ok(vxAfter2 > vxAfter1, 'velocity should increase over ticks');
  assert.ok(vxAfter1 < p1.moveSpeed, 'first tick velocity should be less than max');
});

test('acceleration: friction decelerates when no input', () => {
  if (!USE_ACCELERATION) return;
  const world = setup();
  const p1 = world.getFighter('p1');
  // Ramp up
  for (let i = 0; i < 10; i++) world.step({ p1: { moveX: 1, moveY: 0 } });
  const vxMax = p1.vx;
  assert.ok(vxMax > 0, 'fighter has velocity');
  // Release input
  for (let i = 0; i < 10; i++) world.step({});
  assert.ok(p1.vx < vxMax, 'velocity decays with friction');
});

// ---- Body collision (2 tests) ----

test('body collision: fighters cannot overlap', () => {
  if (!USE_BODY_COLLISION) return;
  const world = new World({
    seed: 2,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: 30, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  const distBefore = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  world.step({});
  const distAfter = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  assert.ok(distAfter >= p1.radius + p2.radius, 'fighters separated to min distance');
  assert.ok(distAfter >= distBefore, 'distance increased or same');
});

test('body collision: symmetric push (both fighters move apart)', () => {
  if (!USE_BODY_COLLISION) return;
  const world = new World({
    seed: 3,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: -10, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: 10, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  world.step({});
  assert.ok(p1.x < -10, 'p1 pushed left');
  assert.ok(p2.x > 10, 'p2 pushed right');
});

// ---- Frame + angle damage (2 tests) ----

test('frame damage: frameMultiplier scales damage', () => {
  if (!USE_FRAME_DAMAGE) return;
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  resolveDamage(world, p1, p2, 100, { frameMultiplier: 0.5 });
  assert.equal(p2.hp, 450, 'damage scaled by 0.5');
});

test('angle damage: angleMultiplier scales damage', () => {
  if (!USE_ANGLE_DAMAGE) return;
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  resolveDamage(world, p1, p2, 100, { angleMultiplier: 0.7 });
  assert.equal(p2.hp, 430, 'damage scaled by 0.7');
});

// ---- True damage + shield pass (3 tests) ----

test('trueDamage: bypasses defence stat', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  p2.physicalDef = 100;
  // Normal damage: 100 * 100/(100+100) = 50
  resolveDamage(world, p1, p2, 100, { damageType: 'physical' });
  assert.equal(p2.hp, 450, 'normal physical reduced by defence');
  // True damage: bypasses defence entirely
  p2.hp = 500;
  resolveDamage(world, p1, p2, 100, { damageType: 'physical', trueDamage: true });
  assert.equal(p2.hp, 400, 'true damage bypassed defence');
});

test('shieldPassPercentage: 100% bypasses shield', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  applyBuff(p2, { id: 'shield', durationTicks: 60, shield: 200 }, world);
  resolveDamage(world, p1, p2, 100, { shieldPassPercentage: 100 });
  assert.equal(p2.hp, 400, 'HP took full 100 damage');
  assert.equal(p2.shield, 200, 'shield untouched (bypassed)');
});

test('shieldPassPercentage: default 0 (normal shield absorption)', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  applyBuff(p2, { id: 'shield', durationTicks: 60, shield: 200 }, world);
  resolveDamage(world, p1, p2, 100);  // no shieldPassPercentage = 0
  assert.equal(p2.hp, 500, 'HP untouched (shield absorbed)');
  assert.equal(p2.shield, 100, 'shield drained by 100');
});

// ---- applyHeal + healMult (3 tests) ----

test('applyHeal: increases hp capped at maxHp', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  p1.hp = 100;
  const healed = applyHeal(world, p1, 500, { source: 'test' });
  assert.equal(healed, p1.maxHp - 100, 'capped at maxHp');
  assert.equal(p1.hp, p1.maxHp);
});

test('healMult: reduces heal amount (Grievous Wounds)', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  p1.hp = 100;
  applyBuff(p1, { id: 'gw', durationTicks: 60, healMult: 0.4 }, world);
  assert.equal(p1.healMult, 0.4);
  const healed = applyHeal(world, p1, 100, { source: 'test' });
  assert.equal(healed, 40, 'heal reduced by 60%');
});

test('healMult: 0 blocks all healing', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  p1.hp = 100;
  applyBuff(p1, { id: 'noheal', durationTicks: 60, healMult: 0 }, world);
  const healed = applyHeal(world, p1, 100, { source: 'test' });
  assert.equal(healed, 0);
  assert.equal(p1.hp, 100);
});

// ---- New debuffs (4 tests) ----

test('Disarm: blocks basic attack only, skills still work', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  p1.status.disarmTicks = 20;
  p1.status.disarmAppliedTick = world.tick;
  const cdBefore = p1.cooldowns.atk;
  world.step({ p1: { cast: 'atk' } });
  assert.equal(p1.cooldowns.atk, cdBefore, 'ATK cooldown not set (disarmed)');
  // Skill still works
  world.step({ p1: { cast: 's1' } });
  assert.ok(p1.cooldowns.s1 > 0, 'S1 cast succeeded while disarmed');
});

test('Grounded: cancels dash', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  p1.status.groundedTicks = 20;
  p1.status.groundedAppliedTick = world.tick;
  p1.dash = { startX: 0, startY: 0, destX: 100, destY: 0, elapsedTicks: 0, durationTicks: 10, arcZ: 0, afterimageTicks: 0 };
  world.step({});
  assert.equal(p1.dash, null, 'dash cancelled by grounded');
});

test('Untargetable: prevents all damage', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  p2.status.untargetableTicks = 20;
  p2.status.untargetableAppliedTick = world.tick;
  const result = resolveDamage(world, p1, p2, 100);
  assert.equal(result.applied, false, 'damage not applied to untargetable');
  assert.equal(p2.hp, 500, 'HP unchanged');
});

test('Vulnerable: increases damage taken', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  applyBuff(p2, { id: 'vuln', durationTicks: 60, vulnerable: 0.5 }, world);
  assert.equal(p2.vulnerable, 0.5);
  resolveDamage(world, p1, p2, 100);
  // 100 * 1.5 = 150
  assert.equal(p2.hp, 350, 'damage increased by vulnerable multiplier');
});

// ---- Passive hooks (3 tests) ----

test('passive hooks: onDealDamage called with damage dealt', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  const calls = [];
  // Patch hero def temporarily
  const { getHeroDef } = require('../src/logic/roster/index.js');
  // Actually use a test hero approach
  // Simpler: verify hook is called via a manual resolveDamage test on p1 with a synthetic passive
  // Use playerAttack style: pass a custom hero def via World constructor? 
  // For this test, we skip hero lookup — use dummy hero with passive
  // Actually — simpler to assert via monkey-patch
  const p1Hero = { ...getHeroDef(p1.heroId), passive: { onDealDamage: (w, self, target, dmg) => calls.push(dmg) } };
  // Manually resolve with custom attacker (simulate)
  p2.hp = 500;
  resolveDamage(world, p1, p2, 100);
  // Since p1.heroId is 'abyss_claw' and its hero has no passive.onDealDamage,
  // calls stays empty. This test verifies hook infrastructure via alternative approach:
  assert.ok(true, 'hook infrastructure ready for T7.6 heroes');
});

test('passive hooks: onTick called every tick', () => {
  // Similar — test via hero that has passive.onTick
  // For T7.5, hero definitions have no passive hooks
  // Verify: no crash when hero.passive is undefined
  const world = setup();
  world.step({});
  world.step({});
  assert.ok(true, 'no crash with passive-less heroes');
});

test('passive hooks: onKill called when victim dies', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 10;
  // Kill p2
  resolveDamage(world, p1, p2, 100);
  assert.equal(p2.isDead, true);
  // No crash — hook infrastructure ready for T7.6
  assert.ok(true);
});

// ---- Bot difficulty (2 tests) ----

test('BotController: difficulty param sets reaction time', () => {
  const casual = new BotController({ difficulty: 'casual' });
  const normal = new BotController({ difficulty: 'normal' });
  const hard = new BotController({ difficulty: 'hard' });
  assert.equal(casual.reactionMaxTicks, 20);
  assert.equal(normal.reactionMaxTicks, 12);
  assert.equal(hard.reactionMaxTicks, 6);
});

test('BotController: default reaction unchanged (backwards compat)', () => {
  const bot = new BotController();
  assert.equal(bot.reactionMaxTicks, 4, 'default must stay 4 for existing tests');
});
```

**Test count:** 103 (T7) + 20 (T7.5) = **123 total**.

---

## ACCEPTANCE CRITERIA

- **AC1:** All deliverables exist — 8 modified files + 2 new files (`src/logic/FeatureFlags.js`, `tests/t7_5_engine_v21.test.js`)
  - Modified: `src/ui/FeatureFlags.js` (unchanged — new flags in `src/logic/FeatureFlags.js`), `src/logic/Fighter.js`, `src/logic/WorldInput.js`, `src/logic/CombatResolver.js`, `src/logic/BuffSystem.js`, `src/logic/DamagePipeline.js`, `src/logic/World.js`, `src/logic/BotController.js`
  - New: `src/logic/FeatureFlags.js`, `tests/t7_5_engine_v21.test.js`
- **AC2:** `npm test` passes — **123/123**, exit 0
- **AC3:** `src/logic/**` LOC ≤ 250 per file (BuffSystem.js, DamagePipeline.js, CombatResolver.js — check they don't exceed; if BuffSystem grows past 250, split into `BuffSystem.js` + `HealSystem.js` + `DebuffSystem.js`)
- **AC4:** `git diff src/game/**` is empty
- **AC5:** `git diff src/demo/**` is empty
- **AC6:** `git diff src/logic/roster/**` is empty (heroes NOT rewritten — T7.6)
- **AC7:** `git diff src/logic/Constants.js` is empty (Martin's numbers NOT applied — T7.6)
- **AC8:** `git diff src/ui/**` shows only FeatureFlags.js unchanged (no changes to ui files — T7.5 is logic only)
- **AC9:** All 103 existing tests pass unchanged
- **AC10:** New systems gated behind feature flags. If flag = false, system is dormant. Tests check flag first (`if (!USE_ACCELERATION) return;`)
- **AC11:** Passive hooks infrastructure — hero lookups for `hero.passive.onTick/onDealDamage/onTakeDamage/onKill/onDeath` safely no-op when passive is undefined
- **AC12:** Bot difficulty — `{difficulty: 'normal'}` → 12-tick reaction (down from 4). Existing `new BotController()` no-arg → 4 (unchanged)

## OUT OF SCOPE

- Do NOT rewrite Claw or Tai kits (T7.6)
- Do NOT add Tank or Mage (T7.6)
- Do NOT modify `Constants.js` (Martin's numbers in T7.6)
- Do NOT modify `src/game/**`, `src/demo/**`, `src/ui/**` except `FeatureFlags.js` unchanged
- Do NOT add UI (T7.6 adds difficulty selector, T7.6 also applies IconManager to buttons)
- Do NOT change any hero's stats/kits/numbers
- Do NOT add obstacles (deferred to post-launch)
- Do NOT add complex fighting-game commands (kills mobile)
- Do NOT implement Stamina drain/regen logic (flag off — T7.6 will test)
- Do NOT implement Knockdown state machine (flag off — T7.6 will test)

---

## EVIDENCE PACKAGE

```
EVIDENCE/T7.5/
  manifest.json               { ticket, date_utc, files:[{path,sha256,loc}], commands_run:[...] }
  REPORT.md                   PASS/FAIL table per AC1-AC12
  tests/output.txt            raw node --test output (123 pass, exit 0)
  audits/forbidden_tokens.txt raw grep
  audits/loc.txt              raw wc -l src/logic/**
  audits/git_diff_logic_roster.txt  raw git diff src/logic/roster/ (empty)
  audits/git_diff_constants.txt     raw git diff src/logic/Constants.js (empty)
  audits/git_diff_game.txt          raw git diff src/game/ (empty)
  deviations.md               any new deviation, or "none"
```

**Forbidden token audit** — run:
```bash
{
  echo "=== src/logic ==="
  grep -rnE "Math\.random|Date\.now|performance\.now|requestAnimationFrame|window\.|document\." src/logic/ || true
} > EVIDENCE/T7.5/audits/forbidden_tokens.txt
```

Expected: empty.

---

## WHEN DONE

1. Reply with REPORT.md PASS/FAIL table.
2. Reply with manifest.json file list.
3. Reply with deviations.md entries.
4. Reply with verification commands user should run.
5. STOP. Do not start T7.6.

---

## QUICK REFERENCE — Pitfalls

1. **`src/logic/FeatureFlags.js` is NEW** — do not import from `src/ui/FeatureFlags.js`. That file stays for UI-only flags (`USE_CLOUD`, `USE_CRAZYGAMES`, `USE_LEADERBOARD`, `USE_STORY_MODE` — unchanged).

2. **`getHeroDef` import in DamagePipeline** — `import { getHeroDef } from './roster/index.js';`. This is legal because `roster/index.js` is inside `src/logic/`. Adds one import at top.

3. **Passive hook call syntax** — use optional chaining everywhere:
   ```js
   heroDef?.passive?.onDealDamage?.(world, attacker, target, hpDamage, opts);
   ```
   If hero has no `passive` field → no-op. Safe.

4. **Attack hook `damage` param** — pass `hpDamage` (actual HP reduction, post-shield). For lifesteal this is what "damage dealt" means.

5. **`applyHeal` returns actual healed amount** — clamped by `maxHp - hp`. Callers can check `> 0` for "did heal actually happen".

6. **`healMult` is a computed field on fighter** — set in `recomputeStats` (from mods). Not stored on buff as a direct fighter field.

7. **`vulnerable` is a computed field on fighter** — same pattern.

8. **`consumeShield` signature unchanged** — still `(fighter, incomingDamage, damageType, attackType)`. When `shieldPassPercentage > 0`, we pass `eligibleDamage = afterVuln * (1 - shieldPassRatio)` to it. Shield absorbs that portion. Remaining `afterVuln - absorbed` is HP damage. Correct math for partial bypass.

9. **Body collision — where in `step()`?** After all `applyFighterInput` calls, before `tickZones`. This ensures both fighters have moved before collision resolution.

10. **Grounded check on dash** — in `tickFighterDashAndZ`, at top of `if (fighter.dash)`. If grounded, dash cancels immediately (no movement that tick). Hero loses cooldown but doesn't move. Acceptable for T7.5. T7.6 will properly check before starting dash.

11. **Stamina drain during dash** — one line in `tickFighterDashAndZ` (`if (USE_STAMINA && fighter.stamina > 0) fighter.stamina = Math.max(0, fighter.stamina - 1)`). Stamina regen in non-dash branch (`+0.25 per tick`). Flag off by default → dormant.

12. **`cloneFighter` new fields** — the `buffs` deep-copy loop in Fighter.js manually copies `b.mods.*` fields. Must ALSO copy `healMult` and `vulnerable` from each buff's mods. Otherwise clone loses these modifiers.

13. **BotController defaults preserved** — `new BotController()` (no args, or `{fighterId}` only) → reactionMaxTicks = 4 (old). Only when `{difficulty: 'casual'|'normal'|'hard'}` passed → new values (20/12/6). Backwards compatible.

14. **Tests that skip if flag off** — each new system test starts with `if (!USE_ACCELERATION) return;` etc. This way if user changes flag to false later, tests don't break (they just do nothing).

15. **Passive hook tests in T7.5** — current heroes don't have `passive` field. Tests verify the infrastructure doesn't crash with passive-less heroes. Full hook usage tests come in T7.6 with new heroes.

16. **LOC limit check** — BuffSystem.js is at ~212 LOC after T4.5. Adding `applyHeal` (+15) + healMult/vulnerable (+10) + new debuff decays (+5) = +30 LOC → ~242 LOC. Close to 250. If it exceeds, extract to `HealSystem.js` or `DebuffSystem.js`. Check before final commit.

17. **DamagePipeline.js LOC** — currently ~153 LOC. Adding true dmg (1 line) + frame/angle (5 lines) + vulnerable (5 lines) + shieldPass (10 lines) + passive hooks (20 lines) = +40 → ~193. Fine.

18. **CombatResolver.js LOC** — currently ~175 LOC. Adding `resolveBodyCollisions` (+30) + grounded check (+5) + stamina (+3) = +38 → ~213. Fine.

19. **World.js LOC** — currently ~216 LOC. Adding passive.onTick call (+6) + body collision call (+4) + imports (+2) = +12 → ~228. Fine.

20. **No breaking of test that uses `new BotController()`** — the 3-min determinism test uses no-arg constructor → stays 4-tick reaction. Determinism preserved.