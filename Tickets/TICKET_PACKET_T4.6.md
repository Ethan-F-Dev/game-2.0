# TICKET PACKET T4.6 — Campus MOBA V16 Rebuild

## ROLE

You are a senior engineer executing exactly one ticket (T4.6) in the Campus MOBA V16 rebuild. You have no memory of prior tickets. Everything you need is in this packet.

## HARD RULES (violating any voids the ticket)

1. `src/logic/**` imports NOTHING from `src/game/**`, `src/ui/**`, or any browser API.
2. All simulation timing is integer 60 Hz ticks.
3. All randomness in `src/logic/**` comes from `world.rng()`.
4. Arena is 1280×720 centered at (0, 0).
5. No new dependencies.
6. Canonical names: `fighter.facingAngle`, `fighter.cooldowns.{atk,s1,s2,s3}`, `fighter.customBag.*`, `fighter.status.*`.
7. No file in `src/logic/**` may exceed 250 lines.
8. Do NOT edit `src/game/**`, `legacy/index.html`, `EVIDENCE/T0..T4.5/`, or any T4.5 test file.
9. Every sim state change with a visual effect emits `world.events[]` with a deterministic `eventKey`.
10. **T4.5 backwards compat must be preserved** — all 47 existing tests, except the 2 we explicitly update for atk cd / tai heal, must pass unchanged.
11. **Defence values stay at 0 for abyss_claw + tai in this ticket.** Do NOT assign non-zero def values. Placeholder `physicalDef: 0, specialDef: 0` fields may be added to hero specs for documentation purposes only.

## PROJECT STATE

- T0–T4.5 CLOSED. 47/47 tests pass.
- Combat Systems 2.0 live since T4.5: defence stats, damage types, attack types, superarmor, debuff immunity, typed/conditional shields, permanent buffs, cleanse, attackMult.
- Abyss_claw + tai are **grandfathered at T1 numbers** per COMBAT_DESIGN.md §11 — three known framework violations to fix in THIS ticket:
  - abyss_claw `atk.cooldownTicks = 20` → below 30-45 minimum
  - tai `atk.cooldownTicks = 25` → below 30-45 minimum
  - tai passive heal (32 HP / 96 ticks = 20 HP/s) → violates §4.2 "hit-gated sustain"

## T4.6: Balance Pass + Hero Type Assignments

### Objective

Fix the 3 framework violations from §11 and assign damage/attack type per skill. Assign `damageType` + `attackType` to every skill that deals damage. Keep def at 0 (T4.5 test compat). Add type passthrough in CombatResolver for zones/projectiles. Update affected test expectations. Document v1.2 in COMBAT_DESIGN.md.

### Inputs (upload these 7 files)

1. `src/logic/Constants.js` — file to modify (atk cds, type fields, def placeholders)
2. `src/logic/roster/abyssClaw.js` — file to modify (type passthrough)
3. `src/logic/roster/tai.js` — file to modify (type passthrough, hit-gated heal)
4. `src/logic/roster/helpers.js` — file to modify (`applySectorToEnemies` returns hit count)
5. `src/logic/CombatResolver.js` — file to modify (zones + projectiles type passthrough)
6. `tests/abyss_claw.test.js` — file to update (atk cd 20→32)
7. `tests/tai.test.js` — file to update (atk cd 25→36, hit-gated heal rewrite)

### CRITICAL — Backwards Compat Contract

Only these test expectations change in T4.6:

| Test | Old expected | New expected | Reason |
|---|---|---|---|
| `abyss_claw.test.js` test 1 — atk cd | `20` | `32` | atk cd change per §3 |
| `abyss_claw.test.js` test 1 — tick timing | `for (let t = 6; t <= 20; t++)` | `for (let t = 6; t <= 32; t++)` (or appropriate) | atk cd change |
| `tai.test.js` test 1 — passive heal | 32 HP / 96 ticks passive | hit-gated: 32 HP on ATK landing only | §4.2 rule |
| `tai.test.js` test 2 — atk cd | `25` | `36` | atk cd change per §3 |

All other 43 tests must pass **unchanged**.

**Damage outputs stay identical** because def stays 0 for both heroes (100/(100+0) = 1.0 multiplier). No balance change to damage numbers per hit.

### Balance Changes (specific numbers)

| Change | Old | New | Source |
|---|---|---|---|
| `abyss_claw.atk.cooldownTicks` | 20 | **32** | §3: must be in [30, 45] |
| `tai.atk.cooldownTicks` | 25 | **36** | §3: must be in [30, 45]; tai is heavy bruiser → slower than abyss_claw |
| `tai.passive` | 32 HP / 96 ticks (passive over time) | **32 HP on ATK landing only** | §4.2: hit-gated sustain |
| `tai.passive.intervalTicks` | 96 | **REMOVE** | no longer used |
| `tai.passive.initTicks` | 72 | **REMOVE** | no longer used |
| `tai.customBag.passiveHealTicks` | exists | **REMOVE** | no longer used |
| `tai` old `onTick` passive heal block | fires every 96 ticks | **REMOVE** | replaced by hit-gate in atk handler |
| `tai_atk` scheduled action | no heal | **+32 HP heal on hit landing** | hit-gated sustain |

**Rationale for different atk cds:** abyss_claw assassin = fast, tai bruiser = heavy. 32 vs 36 preserves identity while both land in [30, 45]. Order matters: within the range, the faster hero gets more chip pressure; the slower one gets heavier hits. (Damage per hit unchanged — only cadence changes.)

### Type Assignments (data only — no damage change since def=0)

Add `damageType` and `attackType` fields to each damaging skill in `Constants.js`.

#### `ABYSS_CLAW_SPEC`

| Skill | damageType | attackType | Notes |
|---|---|---|---|
| `atk` | `'physical'` | `'melee'` | claw slash |
| `empAtk` | `'physical'` | `'melee'` | dual claw |
| `s1` | n/a | n/a | dash + empower; no damage |
| `s2` | `'physical'` | `'melee'` | triple slash combo |
| `s3` | **`'special'`** | `'melee'` | chi-infused uppercut finisher (§6.5 example) |

#### `TAI_SPEC`

| Skill | damageType | attackType | Notes |
|---|---|---|---|
| `atk` | `'physical'` | `'melee'` | flame-wrapped fist |
| `s1.zone` | **`'special'`** | `'melee'` | magma_abyss — elemental DoT |
| `s2.projectile` | **`'special'`** | **`'ranged'`** | fire_dragon_head — elemental projectile |
| `s2.stationaryZone` | **`'special'`** | `'melee'` | stationary_flame_field — elemental DoT |
| `s3` (orbiting dragon) | **`'special'`** | `'melee'` | fire dragon close-range contact |

#### Defence placeholders (value 0)

Add to both `ABYSS_CLAW_SPEC` and `TAI_SPEC` (top level, not inside stats):
```js
physicalDef: 0,   // placeholder — assigned later when 3rd hero gives us balance data
specialDef: 0,
```
Fighter.js reads `hero.stats.physicalDef ?? 0` — hero spec defs go inside `stats`, OR at top level with a `stats` reference. **Check existing pattern: `Fighter.js` uses `hero.stats.physicalDef ?? 0`.** So placeholders go in `hero.stats.physicalDef` (not top-level). Verify by reading Fighter.js before writing.

---

## DELIVERABLES

### 1. Modify `src/logic/Constants.js`

**`ABYSS_CLAW_SPEC` changes:**
- `atk.cooldownTicks: 20` → `32`
- Add to `atk`: `damageType: 'physical', attackType: 'melee'`
- Add to `empAtk`: `damageType: 'physical', attackType: 'melee'`
- Add to `s2`: `damageType: 'physical', attackType: 'melee'`
- Add to `s3`: `damageType: 'special', attackType: 'melee'`
- Add to `stats` (or top-level, per Fighter.js pattern): `physicalDef: 0, specialDef: 0`

**`TAI_SPEC` changes:**
- `atk.cooldownTicks: 25` → `36`
- `passive` — remove `intervalTicks` and `initTicks`; keep `healAmount: 32` only
- Add to `atk`: `damageType: 'physical', attackType: 'melee'`
- Add to `s1.zone`: `damageType: 'special', attackType: 'melee'`
- Add to `s2.projectile`: `damageType: 'special', attackType: 'ranged'`
- Add to `s2.stationaryZone`: `damageType: 'special', attackType: 'melee'`
- Add to `s3`: `damageType: 'special', attackType: 'melee'`
- Add to `stats`: `physicalDef: 0, specialDef: 0`

**No other Constants changes.**

### 2. Modify `src/logic/roster/helpers.js`

`applySectorToEnemies` returns hit count:

```js
export function applySectorToEnemies(world, attacker, range, arcRad, damage, opts) {
  let hitCount = 0;
  for (let i = 0; i < world.fighters.length; i++) {
    const enemy = world.fighters[i];
    if (enemy.team === attacker.team) continue;
    if (hitTestSector(attacker, enemy, range, arcRad, CORE_BYPASS_DIST)) {
      resolveDamage(world, attacker, enemy, damage, opts);
      hitCount += 1;
    }
  }
  return hitCount;
}
```

**No other changes** to helpers.js.

### 3. Modify `src/logic/roster/abyssClaw.js`

Pass `damageType` / `attackType` through `applySectorToEnemies` opts in the 4 damage-dealing scheduled action handlers:

**`abyss_atk`** — add to opts:
```js
applySectorToEnemies(world, fighter, S.atk.sectorRange, degToRad(S.atk.sectorArcDeg), S.atk.damage, {
  skill: 'atk', shake: 2,
  damageType: S.atk.damageType,
  attackType: S.atk.attackType,
});
```

**`abyss_emp_atk`** — add:
```js
applySectorToEnemies(world, fighter, S.empAtk.sectorRange, degToRad(S.empAtk.sectorArcDeg), S.empAtk.damage, {
  skill: 'empAtk', fluorescentMarkTicks: S.empAtk.fluorescentMarkTicks, shake: 5,
  damageType: S.empAtk.damageType,
  attackType: S.empAtk.attackType,
});
```

**`abyss_s2_hit`** — add:
```js
applySectorToEnemies(world, fighter, S.s2.sectorRange, degToRad(S.s2.sectorArcDeg), action.damage, {
  skill: `s2_${action.hitIndex}`, shake: 3,
  damageType: S.s2.damageType,
  attackType: S.s2.attackType,
});
```

**`abyss_s3_hit`** — add:
```js
applySectorToEnemies(world, fighter, S.s3.sectorRange, degToRad(arcDeg), action.damage, {
  skill: `s3_${action.hitIndex}`,
  stunTicks: action.stunTicks,
  knockupZ: action.knockupZ,
  hitstopTicks: action.hitstopTicks,
  shake: action.style === 'uppercut' ? 11 : 6,
  damageType: S.s3.damageType,
  attackType: S.s3.attackType,
});
```

**No other changes** to abyssClaw.js.

### 4. Modify `src/logic/roster/tai.js`

**a) `createCustomBag`** — remove `passiveHealTicks` line:
```js
createCustomBag() {
  return {
    atkHand: 'right',
    // passiveHealTicks: S.passive.initTicks,  <- REMOVE THIS LINE
    ultActiveTicks: 0,
    ultDragonAngle: 0,
    ultDragonHitCdByTarget: {},
  };
},
```

**b) `onTick`** — remove the "Passive spark heal" block entirely:
```js
onTick(world, fighter) {
  if (fighter.isDead || fighter.hp <= 0) return;

  // REMOVE THIS ENTIRE BLOCK:
  // fighter.customBag.passiveHealTicks -= 1;
  // if (fighter.customBag.passiveHealTicks <= 0) { ... }

  // S3 orbiting fire dragon (keep unchanged, but add types)
  if (fighter.customBag.ultActiveTicks > 0) {
    ...
    resolveDamage(world, fighter, enemy, S.s3.dragonTickDamage, {
      skill: 's3_dragon',
      shake: 3,
      damageType: S.s3.damageType,
      attackType: S.s3.attackType,
    });
    ...
  }
}
```

**c) `onScheduledAction` → `tai_atk`** — add hit-gated heal:
```js
if (action.kind === 'tai_atk') {
  const fx = fighter.x + Math.cos(fighter.facingAngle) * 32;
  const fy = fighter.y + Math.sin(fighter.facingAngle) * 32;
  world.emitEvent('VFX_FLAME_PUNCH', fighter.id, {
    x: fx, y: fy, facingAngle: fighter.facingAngle, hand: action.hand,
  });
  const hits = applySectorToEnemies(world, fighter, S.atk.sectorRange, degToRad(S.atk.sectorArcDeg), S.atk.damage, {
    skill: 'atk', shake: 3,
    damageType: S.atk.damageType,
    attackType: S.atk.attackType,
  });
  // Hit-gated passive heal (T4.6 §4.2 fix — heal only on ATK landing)
  if (hits > 0 && fighter.hp < fighter.maxHp) {
    const heal = Math.min(S.passive.healAmount, fighter.maxHp - fighter.hp);
    fighter.hp += heal;
    world.emitEvent('HEAL', fighter.id, {
      amount: heal,
      hp: fighter.hp,
      source: 'tai_atk_lifesteal',
    });
  }
}
```

**d) `tai_s1_zone`** — add zone type fields:
```js
world.spawnZone({
  type: 'magma_abyss',
  ownerId: fighter.id,
  team: fighter.team,
  x: action.x,
  y: action.y,
  radius: zSpec.radius,
  lifeTicks: zSpec.lifeTicks,
  tickTimerTicks: zSpec.initTickTicks,
  tickIntervalTicks: zSpec.tickIntervalTicks,
  tickDamage: zSpec.tickDamage,
  pullSpeedPerTick: zSpec.pullSpeedPerTick,
  pullStopDist: zSpec.pullStopDist,
  damageType: zSpec.damageType,     // NEW
  attackType: zSpec.attackType,     // NEW
});
```

**e) `tai_s2_projectile`** — add projectile type fields:
```js
world.spawnProjectile({
  type: 'fire_dragon_head',
  ownerId: fighter.id,
  team: fighter.team,
  stationaryZone: Boolean(action.stationaryZone),
  x: fighter.x + Math.cos(fighter.facingAngle) * pSpec.spawnOffset,
  y: fighter.y + Math.sin(fighter.facingAngle) * pSpec.spawnOffset,
  vx: Math.cos(fighter.facingAngle) * pSpec.speedPerTick,
  vy: Math.sin(fighter.facingAngle) * pSpec.speedPerTick,
  angle: fighter.facingAngle,
  radius: pSpec.radius,
  damage: pSpec.damage,
  lifeTicks: pSpec.lifeTicks,
  damageType: pSpec.damageType,     // NEW
  attackType: pSpec.attackType,     // NEW
});
```

**No other changes** to tai.js.

### 5. Modify `src/logic/CombatResolver.js`

**a) `tickZones`** — pass zone types through to resolveDamage:

Find the resolveDamage call inside the zone damage block and add two lines:
```js
if (shouldDealDamage) {
  resolveDamage(world, owner, target, z.tickDamage, {
    skill: z.type,
    shake: 0,
    damageType: z.damageType ?? 'physical',   // NEW
    attackType: z.attackType ?? 'melee',      // NEW
  });
}
```

**b) `tickProjectiles`** — same for projectile hit:

```js
resolveDamage(world, owner, target, pr.damage, {
  skill: pr.type,
  shake: 7,
  damageType: pr.damageType ?? 'physical',    // NEW
  attackType: pr.attackType ?? 'melee',       // NEW
});
```

**c) `tickProjectiles` — stationaryZone spawn** — pass type fields from `TAI_SPEC.s2.stationaryZone`:

Find the `world.spawnZone` call for `stationary_flame_field` and add:
```js
world.spawnZone({
  type: 'stationary_flame_field',
  ownerId: pr.ownerId,
  team: pr.team,
  x: clamp(pr.x, ARENA_MIN_X + margin, ARENA_MAX_X - margin),
  y: clamp(pr.y, ARENA_MIN_Y + margin, ARENA_MAX_Y - margin),
  radius: sZone.radius,
  lifeTicks: sZone.lifeTicks,
  tickTimerTicks: sZone.initTickTicks,
  tickIntervalTicks: sZone.tickIntervalTicks,
  tickDamage: sZone.tickDamage,
  pullSpeedPerTick: sZone.pullSpeedPerTick,
  pullStopDist: 0,
  damageType: sZone.damageType,     // NEW
  attackType: sZone.attackType,     // NEW
});
```

**No other changes** to CombatResolver.js.

### 6. Update `tests/abyss_claw.test.js`

**Test 1 (`abyss_claw basic ATK ... 20-tick cooldown`) — update:**

- Rename test title: `'abyss_claw basic ATK deals 240 dmg at tick +4 with 32-tick cooldown and alternating hands'`
- Assertion `assert.equal(p1.cooldowns.atk, 20);` → `assert.equal(p1.cooldowns.atk, 32);`
- The tick advance loop:
  ```js
  for (let t = 6; t <= 20; t++) world.step({});   // old
  ```
  → change to:
  ```js
  for (let t = 6; t <= 31; t++) world.step({});   // wait until cd = 1
  ```
  Then assert `p1.cooldowns.atk === 1` at tick 31 (or the equivalent timing — the exact structure depends on the existing test's loop). Then next cast at tick 32 when cd reaches 0.
  
  **Pitfall:** the existing test uses `for (let t = 6; t <= 20; t++) world.step({})` then `world.step({ p1: { cast: 'atk' } })` (tick 21 = recast). With atk cd 32, recast window opens at tick 33 (32 + 1). Adjust accordingly. Read the test file to match exact indices.

**No other tests in abyss_claw.test.js change.**

### 7. Update `tests/tai.test.js`

**Test 1 — rewrite entirely.** Replace the passive-heal timing test with hit-gated heal tests:

Suggested replacement:
```js
test('tai ATK heals 32 HP on hit landing (hit-gated passive)', () => {
  const world = makeTaiDuel(90);  // p1 tai at 0,0, p2 abyss_claw at 90,0
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p1.hp = 2000;

  // Cast atk; windup 5 ticks → hit at tick 6
  world.step({ p1: { aimAngle: 0, cast: 'atk' } });  // tick 1
  for (let t = 2; t <= 6; t++) world.step({});       // through tick 6 (hit lands)

  // Verify HEAL event fired and hp increased
  assert.equal(p1.hp, 2000 + 32);
});

test('tai ATK does not heal when it misses', () => {
  const world = makeTaiDuel(500);  // p2 far away
  const p1 = world.getFighter('p1');
  p1.hp = 2000;

  world.step({ p1: { aimAngle: 0, cast: 'atk' } });
  for (let t = 2; t <= 6; t++) world.step({});

  assert.equal(p1.hp, 2000, 'no heal — ATK missed');
});

test('tai no longer passive heals when idle', () => {
  const world = makeTaiDuel(500);
  const p1 = world.getFighter('p1');
  p1.hp = 2000;

  for (let t = 0; t < 300; t++) world.step({});

  assert.equal(p1.hp, 2000, 'no passive heal over time — moved to hit-gated');
});
```

**Test 2 (`tai ATK uses D1 25-tick cooldown`) — update:**

- Rename test title: `'tai ATK uses 36-tick cooldown and deals 225 damage after 5-tick windup'`
- Assertion `assert.equal(p1.cooldowns.atk, 25);` → `assert.equal(p1.cooldowns.atk, 36);`
- Verify the damage assertion `p2.hp === 2400 - 225` still holds (def 0, unchanged)

**No other tests in tai.test.js change.**

### 8. Create `tests/t4_6_balance.test.js`

6 new tests:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/logic/World.js';
import { ABYSS_CLAW_SPEC, TAI_SPEC } from '../src/logic/Constants.js';
import { getHeroDef } from '../src/logic/roster/index.js';

test('T4.6 balance: atk cooldowns in framework range [30, 45]', () => {
  assert.equal(ABYSS_CLAW_SPEC.atk.cooldownTicks, 32);
  assert.equal(TAI_SPEC.atk.cooldownTicks, 36);
  // Both within range
  assert.ok(ABYSS_CLAW_SPEC.atk.cooldownTicks >= 30 && ABYSS_CLAW_SPEC.atk.cooldownTicks <= 45);
  assert.ok(TAI_SPEC.atk.cooldownTicks >= 30 && TAI_SPEC.atk.cooldownTicks <= 45);
});

test('T4.6 type assignment: abyss_claw skills have damage/attack type', () => {
  assert.equal(ABYSS_CLAW_SPEC.atk.damageType, 'physical');
  assert.equal(ABYSS_CLAW_SPEC.atk.attackType, 'melee');
  assert.equal(ABYSS_CLAW_SPEC.empAtk.damageType, 'physical');
  assert.equal(ABYSS_CLAW_SPEC.s2.damageType, 'physical');
  assert.equal(ABYSS_CLAW_SPEC.s3.damageType, 'special');
  assert.equal(ABYSS_CLAW_SPEC.s3.attackType, 'melee');
});

test('T4.6 type assignment: tai skills have damage/attack type', () => {
  assert.equal(TAI_SPEC.atk.damageType, 'physical');
  assert.equal(TAI_SPEC.atk.attackType, 'melee');
  assert.equal(TAI_SPEC.s1.zone.damageType, 'special');
  assert.equal(TAI_SPEC.s1.zone.attackType, 'melee');
  assert.equal(TAI_SPEC.s2.projectile.damageType, 'special');
  assert.equal(TAI_SPEC.s2.projectile.attackType, 'ranged');
  assert.equal(TAI_SPEC.s2.stationaryZone.damageType, 'special');
  assert.equal(TAI_SPEC.s2.stationaryZone.attackType, 'melee');
  assert.equal(TAI_SPEC.s3.damageType, 'special');
  assert.equal(TAI_SPEC.s3.attackType, 'melee');
});

test('T4.6 def placeholders remain 0 for abyss_claw + tai', () => {
  const world = new World({
    seed: 1,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: 100, y: 0, facingAngle: Math.PI },
    ],
  });
  assert.equal(world.getFighter('p1').physicalDef, 0);
  assert.equal(world.getFighter('p1').specialDef, 0);
  assert.equal(world.getFighter('p2').physicalDef, 0);
  assert.equal(world.getFighter('p2').specialDef, 0);
});

test('T4.6 tai ATK landing heals 32 HP; miss does not heal', () => {
  const world = new World({
    seed: 2,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: 90, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  p1.hp = 2000;
  world.step({ p1: { aimAngle: 0, cast: 'atk' } });
  for (let t = 2; t <= 6; t++) world.step({});
  assert.equal(p1.hp, 2000 + 32, 'hit-gated heal applies');
});

test('T4.6 tai passive is no longer over-time (no idle heal)', () => {
  const world = new World({
    seed: 3,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: 500, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  p1.hp = 2000;
  for (let t = 0; t < 200; t++) world.step({});
  assert.equal(p1.hp, 2000, 'no idle passive heal');
});
```

**Note on test count:** the rewritten tai.test.js has 3 tests replacing 1 (net +2). t4_6_balance.test.js adds 6. Total expected: 47 (T4.5) - 1 (old tai passive test removed) + 3 (new hit-gate tests) + 6 (T4.6 new) = **55** tests.

Also — verify `customBag.passiveHealTicks` no longer exists anywhere via grep in the tests.

### 9. Modify `docs/COMBAT_DESIGN.md`

Update **§14 Change Log** — prepend:

```markdown
- **v1.2** (T4.6) — Balance pass + type assignments applied. `abyss_claw.atk.cooldownTicks` 20→32, `tai.atk.cooldownTicks` 25→36 (both in §3 framework range [30, 45]). `tai` passive hit-gated: 32 HP healed on ATK landing only (no more passive over-time sustain — §4.2 rule satisfied). Damage/attack type assignments: abyss_claw atk/empAtk/s2 = physical+melee, abyss_claw s3 = special+melee (chi-infused uppercut finisher); tai atk = physical+melee, tai s1.zone / s2.stationaryZone / s3 = special+melee, tai s2.projectile = special+ranged. Defence values remain 0 (deferred — will tune when 3rd hero provides balance reference).
```

Update **§11** — add a note at the end:

```markdown
**T4.6 status update:** the 3 framework violations above are now fixed — abyss_claw atk cd = 32, tai atk cd = 36, tai passive heal now hit-gated (32 HP on ATK landing). Def values remain 0 for both heroes; will be tuned in a future balance pass after a 3rd hero exists.
```

No other COMBAT_DESIGN.md changes.

---

## ACCEPTANCE CRITERIA

- **AC1:** All 9 deliverables exist (5 modified logic files, 2 modified test files, 1 new test file, 1 modified COMBAT_DESIGN.md)
- **AC2:** `npm test` passes — expect **55/55** (47 T4.5 → -1 removed +3 new hit-gate = 49; +6 T4.6 balance = 55), exit 0
- **AC3:** `src/logic/**` LOC ≤ 250 per file (verify BuffSystem.js, tai.js, CombatResolver.js stay under — gemini should count before finalize)
- **AC4:** `git diff src/game/**` is empty — T4.6 does NOT modify presentation
- **AC5:** Zero forbidden tokens in `src/logic/**`
- **AC6:** No `def > 0` values assigned (defence stays at 0 for both heroes) — verified by test 4 in t4_6_balance.test.js
- **AC7:** `atk.cooldownTicks` values = 32 (abyss_claw) and 36 (tai) — verified by test 1
- **AC8:** `tai` passive is hit-gated — verified by tests 5, 6 in t4_6_balance.test.js + rewritten tai.test.js
- **AC9:** Damage/attack types assigned per skill — verified by tests 2, 3
- **AC10:** `applySectorToEnemies` returns hit count — used by tai_atk heal gate
- **AC11:** `taI_SPEC.passive.intervalTicks` and `initTicks` removed; `customBag.passiveHealTicks` removed
- **AC12:** docs/COMBAT_DESIGN.md updated to v1.2

---

## OUT OF SCOPE

- Do NOT assign `physicalDef`/`specialDef` values > 0 (T4.5 test compat)
- Do NOT modify `src/game/**`, `src/logic/World.js`, `src/logic/Fighter.js`, `src/logic/DamagePipeline.js`, `src/logic/BuffSystem.js`, `src/logic/Mode1v1.js`, `src/logic/Mode2v2.js`, `src/logic/Prng.js`, `src/logic/Geometry2D.js`, `src/logic/WorldInput.js`
- Do NOT add a 3rd hero
- Do NOT touch `tests/t4_5_combat_v2.test.js` — all 12 tests must still pass (def=0 makes them pass automatically)
- Do NOT add whiff-punish / root-during-recovery (separate future ticket)
- Do NOT touch audio / mobile / netcode / UI

---

## EVIDENCE PACKAGE

```
EVIDENCE/T4.6/
  manifest.json               { ticket, date_utc, files:[{path,sha256,loc}], commands_run:[...] }
  REPORT.md                   PASS/FAIL table per AC1-AC12
  tests/output.txt            raw node --test output (55 pass, exit 0)
  audits/forbidden_tokens.txt raw grep src/logic/**
  audits/loc.txt              raw wc -l src/logic/**
  audits/git_diff_pres_boundary.txt  raw `git diff src/game/` (must be empty)
  deviations.md               any new deviation, or "none"
```

---

## WHEN DONE

1. Reply with the REPORT.md PASS/FAIL table.
2. Reply with the manifest.json file list.
3. Reply with any deviations.md entries.
4. Reply with verification commands the user should run.
5. STOP. Do not start T5.

---

## QUICK REFERENCE — Pitfalls

1. **Defence stays 0.** Do NOT assign def > 0. T4.5 tests assume tai def=0 (attackMult test asserts hp 350 with 150 damage; shield tests assert specific absorbed amounts). Def assignment is deferred to a later balance pass when 3rd hero exists.
2. **Test 1 of abyss_claw.test.js** — the tick loop bounds need updating for atk cd 32. Read the test carefully — it's not just a single number change, the `for` loop end-tick changes too.
3. **`applySectorToEnemies` return value** — the 4 existing abyss_claw callers ignore return value; only tai_atk uses it (for heal gate). Safe change.
4. **`passiveHealTicks` in customBag** — remove BOTH the `createCustomBag()` return entry AND the `onTick` block that reads it. If only one is removed, either NaN or dead code.
5. **HEAL event source** — use `source: 'tai_atk_lifesteal'` (or similar) to distinguish from any other HEAL source. Old source was `'tai_passive'`.
6. **`TAI_SPEC.passive.healAmount`** — keep value 32 (consumed by new hit-gated heal); only `intervalTicks` and `initTicks` are removed.
7. **Test count math** — expect 55 total: 47 (T4.5) − 1 (old tai passive test removed) + 3 (new hit-gate tests in tai.test.js) + 6 (new t4_6_balance tests) = 55. Verify before declaring victory.
8. **Do NOT modify `tests/t4_5_combat_v2.test.js`** — all 12 must pass unchanged (def=0 keeps damage math identical).
9. **`applySectorToEnemies` return value** — now returns hit count; abyss_claw's 4 callers ignore it, only tai_atk uses it.