# TICKET PACKET T4.5 — Campus MOBA V16 Rebuild

## ROLE

You are a senior engineer executing exactly one ticket (T4.5) in the Campus MOBA V16 rebuild. You have no memory of prior tickets. Everything you need is in this packet.

## HARD RULES (violating any voids the ticket)

1. `src/logic/**` imports NOTHING from `src/game/**`, `src/ui/**`, or any browser API. NO `document`, `window`, `canvas`, `ctx`, `Math.random`, `Date.now`, `performance.now`, `requestAnimationFrame`, `setTimeout`, `setInterval`.
2. All simulation timing is integer 60 Hz ticks.
3. All randomness in `src/logic/**` comes from `world.rng()`.
4. Arena is 1280×720 centered at (0, 0), bounds x∈[-640,640], y∈[-360,360].
5. No new dependencies.
6. Canonical names: `fighter.facingAngle`, `fighter.cooldowns.{atk,s1,s2,s3}`, `fighter.customBag.*`, `fighter.status.*`.
7. No file in `src/logic/**` may exceed 250 lines.
8. Do not edit `legacy/index.html`, `EVIDENCE/T0..T4/`, `src/game/**`, `tests/` other than the new test file, or any file outside the deliverables list.
9. Every sim state change with a visual effect emits `world.events[]` with a deterministic `eventKey` (`${tick}:${TYPE}:${id}`).
10. **BACKWARDS COMPATIBILITY IS MANDATORY.** All 35 existing tests MUST still pass unchanged. Every new field on a buff/fighter defaults to a no-op value so existing behavior is preserved bit-for-bit.

## PROJECT STATE

- T0–T4 CLOSED. 35/35 tests pass. Game is playable in browser with real hero art.
- `src/logic/**` is authoritative and unchanged since T2 except for T4 (which didn't touch logic either).
- Current combat systems (from T1/T2):
  - `BuffSystem`: timed buffs (add/remove/expire), stun (via `status.stunTicks`), shield (flat absorption), damage mitigation (additive), speedMult, empoweredAtk flag, dirty-flag recompute
  - `DamagePipeline`: 5-stage resolution (raw → mitigation → shield → HP → KO), fluorescent mark, knockup, stun
  - **No defence stats, no damage types, no attack types, no typed shields, no conditional shields, no permanent buffs, no CC immunity, no debuff immunity, no cleanse, no attackMult**

## T4.5: Combat Systems 2.0

### Objective

Add the advanced combat systems to `Fighter.js`, `BuffSystem.js`, and `DamagePipeline.js`, per the user's confirmed design decisions (Q1–Q4):

- **Damage types** (physical / special) — mechanism only; hero type assignments in T4.6
- **Attack types** (melee / ranged) — mechanism only
- **Defence stats** — `physicalDef` and `specialDef` per fighter, formula `100 / (100 + def)`
- **Superarmor** — `ccImmune` buff flag blocks CC (stun, root, silence, knockback, knockup)
- **Purification** — `debuffImmune` buff flag blocks non-CC debuffs (slow, attack-down, defence-shred)
- **Shield subtypes** — `shieldType`, `attackTypeFilter`, `maxDamagePerHit` (default `'all'` / `'all'` / `Infinity`)
- **Shield precedence** — specific type → smallest `maxDamagePerHit` → newest
- **Permanent buffs** — `durationTicks: Infinity`
- **Buff categories** — `category: 'buff' | 'debuff' | 'control'` with `cleansable` flag
- **Cleanse** — `cleanseDebuffs(fighter, world)` removes cleansable debuffs and control buffs
- **Attack boost/debuff** — `mods.attackMult`

**Backwards compatibility is the hard rule.** Every existing test must pass. Every new feature must default to a no-op that preserves T1–T4 behavior.

Do NOT assign damage types or defence values to existing heroes — that's T4.6. Do NOT change any existing skill or hero behavior.

### Inputs (upload these 6 files)

1. `src/logic/Fighter.js` — file to modify (add new fighter fields + clone)
2. `src/logic/BuffSystem.js` — file to modify (categories, immunities, shield eligibility, cleanse)
3. `src/logic/DamagePipeline.js` — file to modify (defence formula, type passing, CC guards)
4. `src/logic/Constants.js` — context only (see hero stat shapes, ABYSS_CLAW_SPEC / TAI_SPEC) — **do NOT modify**
5. `docs/COMBAT_DESIGN.md` — file to modify (expand §6 to v1.1)
6. `tests/pipeline_modes_rules.test.js` — context only (existing shield test — confirms backwards compat)

### CRITICAL — Backwards Compatibility Contract

Every new buff field defaults to preserve T1 behavior:

| New field on buff record | Default | Effect when default |
|---|---|---|
| `category` | `'buff'` | Treated as a normal buff (existing applyBuff calls work) |
| `cleansable` | `false` | Not removable by cleanse |
| `ccImmune` | `false` | No CC immunity |
| `debuffImmune` | `false` | No debuff immunity |
| `shieldType` | `'all'` | Absorbs all damage types |
| `attackTypeFilter` | `'all'` | Absorbs all attack types |
| `maxDamagePerHit` | `Infinity` | Absorbs any amount |

Every new fighter field defaults to preserve T1 behavior:

| New field on fighter | Default | Effect when default |
|---|---|---|
| `basePhysicalDef` / `physicalDef` | `0` | No physical damage reduction |
| `baseSpecialDef` / `specialDef` | `0` | No special damage reduction |
| `attackMult` | `1.0` | No attack scaling |
| `ccImmune` | `false` | No CC immunity |
| `debuffImmune` | `false` | No debuff immunity |

`resolveDamage` opts defaults:
- `damageType` defaults to `'physical'`
- `attackType` defaults to `'melee'`
- With def 0, attackMult 1, no shield filters — output is identical to T1 behavior

`consumeShield` signature change:
- Old: `consumeShield(fighter, incomingDamage)`
- New: `consumeShield(fighter, incomingDamage, damageType = 'physical', attackType = 'melee')`
- Old 2-arg callers still work (defaults)

### Damage Formula (confirmed by user)

```
rawDamage       = baseDamage × attacker.attackMult × opts.damageMult
afterDefence    = rawDamage × 100 / (100 + target[damageType + 'Def'])
afterMitigation = afterDefence × (1 - target.damageMitigation)
absorbed        = consumeShield(target, afterMitigation, damageType, attackType)
hpDamage        = max(0, afterMitigation - absorbed)
```

**Defence curve — LoL-style diminishing returns:**

| def | damage taken |
|---|---|
| 0 | 100% |
| 25 | 80% |
| 50 | 67% |
| 100 | 50% |
| 200 | 33% |
| 300 | 25% |

`100 / (100 + def)` — never zero, never negative, soft-capped.

### Shield Precedence (confirmed by user)

When multiple shields are eligible to absorb a hit:
1. **Specific `shieldType` first** — `'physical'` or `'special'` before `'all'`
2. **Smallest `maxDamagePerHit` first** — conditional shields pop before general shields
3. **Newest first** — higher index in `fighter.buffs[]` takes precedence on ties

### Two Immunity Flags (confirmed by user)

Two distinct flags — they are complementary:

| Flag | Blocks | Common on |
|---|---|---|
| `ccImmune: true` | Stun, Root, Silence, Knockback, Knockup | Superarmor / "iron body" / ult phases |
| `debuffImmune: true` | Slow, Attack-down, Defence-shred, other non-CC | Purification / cleanse aura |

Both flags can be active at once (full immunity). Neither blocks buffs.

**Guard points:**
- `ccImmune`: checked in `resolveDamage` before applying `opts.stunTicks` and `opts.knockupZ`; also in `applyBuff` when `category === 'control'`
- `debuffImmune`: checked in `applyBuff` when `category === 'debuff'`

When blocked, emit `CC_IMMUNE` or `DEBUFF_IMMUNE` event and return `null` (from applyBuff) or skip the apply (from resolveDamage).

---

## DELIVERABLES

### 1. Modify `src/logic/Fighter.js`

Add to `createFighter` return object (after existing fields):

```js
basePhysicalDef: hero.stats.physicalDef ?? 0,
physicalDef: hero.stats.physicalDef ?? 0,
baseSpecialDef: hero.stats.specialDef ?? 0,
specialDef: hero.stats.specialDef ?? 0,
attackMult: 1.0,
ccImmune: false,
debuffImmune: false,
```

Note: use `?? 0` — `hero.stats` doesn't have `physicalDef`/`specialDef` yet (T4.6 adds them). Defaults preserve behavior.

**Update `cloneFighter`** to copy these 7 new fields:

```js
basePhysicalDef: f.basePhysicalDef,
physicalDef: f.physicalDef,
baseSpecialDef: f.baseSpecialDef,
specialDef: f.specialDef,
attackMult: f.attackMult,
ccImmune: f.ccImmune,
debuffImmune: f.debuffImmune,
```

**No other changes** to Fighter.js. `canFighterAct`, `startFighterAnim`, `cloneFighter`'s existing field copies all stay.

### 2. Modify `src/logic/BuffSystem.js`

**a) `applyBuff(fighter, buffSpec, world = null)`** — add immunity checks and new fields:

```js
export function applyBuff(fighter, buffSpec, world = null) {
  const category = buffSpec.category ?? 'buff';

  // Immunity guards — return null + emit event on block
  if (category === 'debuff' && fighter.debuffImmune) {
    if (world) world.emitEvent('DEBUFF_IMMUNE', fighter.id, { buffId: buffSpec.id });
    return null;
  }
  if (category === 'control' && fighter.ccImmune) {
    if (world) world.emitEvent('CC_IMMUNE', fighter.id, { buffId: buffSpec.id, ccType: 'buff' });
    return null;
  }

  const existingIdx = fighter.buffs.findIndex((b) => b.id === buffSpec.id);
  const record = {
    id: buffSpec.id,
    sourceId: buffSpec.sourceId ?? fighter.id,
    remainingTicks: buffSpec.durationTicks === Infinity
      ? Infinity
      : Math.max(1, buffSpec.durationTicks | 0),
    appliedTick: world ? world.tick : -1,
    shieldRemaining: buffSpec.shield > 0 ? buffSpec.shield : 0,
    // NEW fields
    category,
    cleansable: Boolean(buffSpec.cleansable),
    ccImmune: Boolean(buffSpec.ccImmune),
    debuffImmune: Boolean(buffSpec.debuffImmune),
    shieldType: buffSpec.shieldType ?? 'all',
    attackTypeFilter: buffSpec.attackTypeFilter ?? 'all',
    maxDamagePerHit: buffSpec.maxDamagePerHit ?? Infinity,
    mods: {
      damageMitigation: buffSpec.damageMitigation ?? 0,
      speedMult: buffSpec.speedMult ?? 1,
      empoweredAtk: Boolean(buffSpec.empoweredAtk),
      attackMult: buffSpec.attackMult ?? 1,
      physicalDef: buffSpec.physicalDef ?? 0,
      specialDef: buffSpec.specialDef ?? 0,
    },
  };

  if (existingIdx >= 0) {
    fighter.buffs[existingIdx] = record;
  } else {
    fighter.buffs.push(record);
  }
  fighter.statsDirty = true;
  recomputeStats(fighter);

  if (world) {
    world.emitEvent('BUFF_APPLY', fighter.id, {
      buffId: record.id,
      durationTicks: record.remainingTicks,
      category: record.category,
    });
  }
  return record;
}
```

**b) `recomputeStats(fighter)`** — extend to compute new stats:

```js
export function recomputeStats(fighter) {
  if (!fighter.statsDirty) return;

  let speedMult = 1;
  let mitigation = 0;
  let shieldTotal = 0;
  let empoweredAtk = false;
  let attackMult = 1;
  let physicalDefAdd = 0;
  let specialDefAdd = 0;
  let ccImmune = false;
  let debuffImmune = false;

  for (let i = 0; i < fighter.buffs.length; i++) {
    const b = fighter.buffs[i];
    speedMult *= b.mods.speedMult;
    mitigation += b.mods.damageMitigation;
    shieldTotal += b.shieldRemaining;
    if (b.mods.empoweredAtk) empoweredAtk = true;
    attackMult *= b.mods.attackMult;
    physicalDefAdd += b.mods.physicalDef;
    specialDefAdd += b.mods.specialDef;
    if (b.ccImmune) ccImmune = true;
    if (b.debuffImmune) debuffImmune = true;
  }

  fighter.moveSpeed = fighter.baseMoveSpeed * speedMult;
  fighter.damageMitigation = mitigation > 0.9 ? 0.9 : mitigation < 0 ? 0 : mitigation;
  fighter.shield = shieldTotal;
  fighter.attackMult = attackMult;
  fighter.physicalDef = Math.max(0, (fighter.basePhysicalDef || 0) + physicalDefAdd);
  fighter.specialDef = Math.max(0, (fighter.baseSpecialDef || 0) + specialDefAdd);
  fighter.ccImmune = ccImmune;
  fighter.debuffImmune = debuffImmune;

  if (fighter.heroId === 'abyss_claw') {
    fighter.customBag.hasEmpoweredAtk = empoweredAtk;
  }
  fighter.statsDirty = false;
}
```

**c) `tickBuffsAndStatus(fighter, world)`** — skip decrement for permanent buffs:

Find this loop in existing code:
```js
for (let i = fighter.buffs.length - 1; i >= 0; i--) {
  const b = fighter.buffs[i];
  if (b.appliedTick === world.tick) continue;
  b.remainingTicks -= 1;
  if (b.remainingTicks <= 0) {
    fighter.buffs.splice(i, 1);
    expiredAny = true;
    world.emitEvent('BUFF_EXPIRE', fighter.id, { buffId: b.id });
  }
}
```

Add one line after the appliedTick check:
```js
if (b.remainingTicks === Infinity) continue;
```

**d) `consumeShield(fighter, incomingDamage, damageType = 'physical', attackType = 'melee')`** — new signature, type-aware:

```js
export function consumeShield(fighter, incomingDamage, damageType = 'physical', attackType = 'melee') {
  if (incomingDamage <= 0 || fighter.shield <= 0) return 0;

  // Filter eligible shields
  const eligible = [];
  for (let i = 0; i < fighter.buffs.length; i++) {
    const b = fighter.buffs[i];
    if (b.shieldRemaining <= 0) continue;
    if (b.shieldType !== 'all' && b.shieldType !== damageType) continue;
    if (b.attackTypeFilter !== 'all' && b.attackTypeFilter !== attackType) continue;
    if (b.maxDamagePerHit !== Infinity && incomingDamage > b.maxDamagePerHit) continue;
    eligible.push({ b, idx: i });
  }

  // Sort: specific type → smallest maxDamagePerHit → newest
  eligible.sort((a, b) => {
    const aSpecific = a.b.shieldType === 'all' ? 1 : 0;
    const bSpecific = b.b.shieldType === 'all' ? 1 : 0;
    if (aSpecific !== bSpecific) return aSpecific - bSpecific;

    const aMax = a.b.maxDamagePerHit === Infinity ? 1e9 : a.b.maxDamagePerHit;
    const bMax = b.b.maxDamagePerHit === Infinity ? 1e9 : b.b.maxDamagePerHit;
    if (aMax !== bMax) return aMax - bMax;

    return b.idx - a.idx; // newest first
  });

  let remaining = incomingDamage;
  let absorbed = 0;
  for (let i = 0; i < eligible.length && remaining > 0; i++) {
    const b = eligible[i].b;
    const take = Math.min(b.shieldRemaining, remaining);
    b.shieldRemaining -= take;
    remaining -= take;
    absorbed += take;
  }

  if (absorbed > 0) {
    fighter.statsDirty = true;
    recomputeStats(fighter);
  }
  return absorbed;
}
```

**e) New export `cleanseDebuffs(fighter, world = null)`:**

```js
export function cleanseDebuffs(fighter, world = null) {
  const removed = [];
  for (let i = fighter.buffs.length - 1; i >= 0; i--) {
    const b = fighter.buffs[i];
    if ((b.category === 'debuff' || b.category === 'control') && b.cleansable) {
      removed.push(b.id);
      fighter.buffs.splice(i, 1);
    }
  }
  if (removed.length > 0) {
    fighter.statsDirty = true;
    recomputeStats(fighter);
    if (world) world.emitEvent('CLEANSE', fighter.id, { removed });
  }
  return removed;
}
```

### 3. Modify `src/logic/DamagePipeline.js`

**Update `resolveDamage(world, attacker, target, baseDamage, opts = {})`:**

Replace the current stage 1–3 logic with:

```js
export function resolveDamage(world, attacker, target, baseDamage, opts = {}) {
  // Stage 1: Validate + compute raw (with attacker's attackMult)
  if (!target || target.isDead || target.hp <= 0) {
    return { applied: false, finalDamage: 0, absorbed: 0, killed: false };
  }
  const attackerMult = attacker ? (attacker.attackMult ?? 1) : 1;
  const rawDamage = Math.max(0, baseDamage * attackerMult * (opts.damageMult ?? 1));

  // Stage 2: Defence stat by damage type (100 / (100 + def))
  if (target.statsDirty) recomputeStats(target);
  const damageType = opts.damageType ?? 'physical';
  const attackType = opts.attackType ?? 'melee';
  const defStat = damageType === 'special'
    ? (target.specialDef ?? 0)
    : (target.physicalDef ?? 0);
  const afterDefence = rawDamage * 100 / (100 + Math.max(0, defStat));

  // Mitigation
  const mitigation = target.damageMitigation || 0;
  const mitigatedDamage = afterDefence * (1 - mitigation);

  // Stage 3: Shield absorption (type-aware)
  const absorbed = consumeShield(target, mitigatedDamage, damageType, attackType);
  const hpDamage = Math.max(0, mitigatedDamage - absorbed);
  if (absorbed > 0) {
    world.emitEvent('SHIELD_ABSORB', target.id, {
      sourceId: attacker ? attacker.id : null,
      absorbed,
      remainingShield: target.shield,
      damageType,
      attackType,
    });
  }

  // Stage 4: HP + status flags + CC (with immunity guards)
  target.hp = Math.max(0, target.hp - hpDamage);
  target.status.hitFlashTicks = STATUS_HIT_FLASH_TICKS;
  target.status.hitFlashAppliedTick = world.tick;
  target.status.squashTicks = STATUS_SQUASH_TICKS;
  target.status.squashAppliedTick = world.tick;

  if (opts.stunTicks > 0) {
    if (target.ccImmune) {
      world.emitEvent('CC_IMMUNE', target.id, {
        sourceId: attacker ? attacker.id : null,
        ccType: 'stun',
        attemptedTicks: opts.stunTicks,
      });
    } else {
      if (opts.stunTicks >= target.status.stunTicks) {
        target.status.stunTicks = opts.stunTicks;
        target.status.stunAppliedTick = world.tick;
      }
      world.emitEvent('STATUS_STUN', target.id, {
        sourceId: attacker ? attacker.id : null,
        stunTicks: target.status.stunTicks,
      });
    }
  }

  if (opts.knockupZ > 0) {
    if (target.ccImmune) {
      world.emitEvent('CC_IMMUNE', target.id, {
        sourceId: attacker ? attacker.id : null,
        ccType: 'knockup',
        attemptedZ: opts.knockupZ,
      });
    } else {
      if (opts.knockupZ >= target.zHeight) {
        target.zHeight = opts.knockupZ;
        target.status.knockupAppliedTick = world.tick;
      }
      world.emitEvent('STATUS_KNOCKUP', target.id, {
        sourceId: attacker ? attacker.id : null,
        zHeight: target.zHeight,
      });
    }
  }

  if (opts.fluorescentMarkTicks > 0) {
    target.status.fluorescentMarkTicks = opts.fluorescentMarkTicks;
    target.status.fluorescentMarkAppliedTick = world.tick;
    target.status.fluorescentMarkAngle = attacker ? attacker.facingAngle : 0;
    world.emitEvent('STATUS_MARK', target.id, {
      sourceId: attacker ? attacker.id : null,
      markTicks: opts.fluorescentMarkTicks,
      angle: target.status.fluorescentMarkAngle,
    });
  }

  // HIT event — adds damageType + attackType to payload
  world.emitEvent('HIT', target.id, {
    sourceId: attacker ? attacker.id : null,
    skill: opts.skill ?? 'unknown',
    rawDamage,
    mitigatedDamage,
    absorbed,
    hpDamage,
    remainingHp: target.hp,
    hitstopTicks: opts.hitstopTicks ?? 0,
    shake: opts.shake ?? 0,
    damageType,
    attackType,
  });

  // Stage 5: KO check
  let killed = false;
  if (target.hp <= 0) {
    killed = true;
    triggerKO(world, target, attacker);
  }
  return { applied: true, finalDamage: hpDamage, absorbed, killed };
}
```

**Keep `triggerKO` unchanged** (no new fields needed there).

**No changes to `STATUS_*` imports.** All `STATUS_*_TICKS` from Constants are unchanged.

### 4. Modify `docs/COMBAT_DESIGN.md`

Update to **v1.1**. Replace §6 Status Effect Vocabulary with the expanded version below. Add a new §6.5 Combat System Reference. Update §14 Change Log. **Preserve everything else** (§1–5, §7–13).

**New §6 (replace old §6):**

```markdown
## 6. Status Effect Vocabulary

Every hero uses at most **3 distinct statuses**. This creates identity through status choice.

### 6.1 Status Catalog

| Status | Category | Effect | Preferred by |
| :--- | :--- | :--- | :--- |
| **Stun** | control | Cannot move or act | Tank, Bruiser |
| **Root** | control | Cannot move, CAN act | Tank, Mage |
| **Silence** | control | Cannot cast skills, CAN move | Assassin, Mage |
| **Knockback** | control | Forced position change | Tank, Bruiser |
| **Knockup** | control | Airborne (zHeight) — evades ground projectiles | Assassin, Tank |
| **Slow** | debuff | Reduced speedMult (< 1) | Mage, Marksman |
| **Attack Boost** | buff | mods.attackMult > 1 | Bruiser, Assassin |
| **Attack Debuff** | debuff | mods.attackMult < 1 | Support, Tank |
| **Defence Shred** | debuff | mods.physicalDef / specialDef negative | Assassin |
| **Shield** | buff | Absorbs damage (see §6.3) | Support, Tank |
| **Damage Mitigation** | buff | -X% incoming (stacks multiplicatively) | Tank, Support |
| **Superarmor** | buff | ccImmune — blocks CC only | Bruiser, Tank |
| **Purification** | buff | debuffImmune — blocks non-CC debuffs | Support |
| **Taunt** | control | Must attack caster | Tank |

### 6.2 Two Immunity Flags

- **Superarmor** (`ccImmune: true`) — blocks Stun, Root, Silence, Knockback, Knockup
- **Purification** (`debuffImmune: true`) — blocks Slow, Attack-Debuff, Defence-Shred, other non-CC debuffs

Both can coexist — a target with both flags blocks everything. A target with only `ccImmune` blocks stun but still takes slow. A target with only `debuffImmune` blocks slow but still takes stun. **Neither blocks buffs.**

### 6.3 Shield Subtypes

Shields carry 3 filter properties (all optional, all default to unrestricted):

| Filter | Values | Behavior |
| :--- | :--- | :--- |
| `shieldType` | `'physical' \| 'special' \| 'all'` | Only absorbs matching damage type (`'all'` default) |
| `attackTypeFilter` | `'melee' \| 'ranged' \| 'all'` | Only absorbs matching attack type (`'all'` default) |
| `maxDamagePerHit` | `number \| Infinity` | Shield only absorbs when incoming ≤ threshold (`Infinity` default) |

**Precedence** when multiple shields are eligible:
1. **Specific type first** — `'physical'` or `'special'` shield absorbs physical/special damage before `'all'`
2. **Smallest `maxDamagePerHit` first** — conditional shields pop before general shields
3. **Newest first** — most recently applied shield takes precedence on ties

Shields can also have `durationTicks: Infinity` (permanent) or `cleansable: true` (removable by cleanse).

### 6.4 Defence Stats (per type)

Each fighter has base defence + buff modifiers:
- `physicalDef` — reduces physical damage
- `specialDef` — reduces special damage

Formula: **`damage × 100 / (100 + def)`** — LoL-style diminishing returns.

| def | damage taken |
| :--- | :--- |
| 0 | 100% |
| 25 | 80% |
| 50 | 67% |
| 100 | 50% |
| 200 | 33% |
| 300 | 25% |

Default `physicalDef: 0, specialDef: 0` — no reduction for unarmored heroes. Future heroes assign values per archetype (Tank high, Assassin low).

### 6.5 Damage Type & Attack Type

Each damage instance has two optional tags (both default):

| Field | Values | Default |
| :--- | :--- | :--- |
| `damageType` | `'physical' \| 'special'` | `'physical'` |
| `attackType` | `'melee' \| 'ranged'` | `'melee'` |

**Design freedom:** the assignment of types to skills is a **per-hero design decision**. There is no forced system rule. Examples:
- abyss_claw S1 dash = physical + melee
- abyss_claw S3 uppercut = special + melee (chi-infused finisher)
- tai S2 dragon = physical + ranged (or special + ranged if elemental)

Hero authors document their type choices in the hero file comments. The mechanism is universal; the assignments are creative.

**Damage flows through:**
1. `baseDamage × attacker.attackMult × opts.damageMult` → `rawDamage`
2. `rawDamage × 100 / (100 + target[damageType + 'Def'])` → `afterDefence`
3. `afterDefence × (1 - target.damageMitigation)` → `afterMitigation`
4. `consumeShield(target, afterMitigation, damageType, attackType)` → `absorbed`
5. `afterMitigation - absorbed` → `hpDamage` (min 0)

### 6.6 Combat System Reference (JS shapes)

**Buff record** (in `fighter.buffs[]`):

```js
{
  id, sourceId, remainingTicks, appliedTick, shieldRemaining,
  category: 'buff' | 'debuff' | 'control',  // default 'buff'
  cleansable: boolean,                       // default false
  ccImmune: boolean,                         // default false (superarmor)
  debuffImmune: boolean,                     // default false (purification)
  shieldType: 'physical' | 'special' | 'all',   // default 'all'
  attackTypeFilter: 'melee' | 'ranged' | 'all', // default 'all'
  maxDamagePerHit: number | Infinity,        // default Infinity
  mods: {
    damageMitigation, speedMult, empoweredAtk,
    attackMult,   // default 1
    physicalDef,  // default 0 (flat add to base)
    specialDef,   // default 0 (flat add to base)
  },
}
```

**Fighter stats** (computed by `recomputeStats`):

```js
{
  basePhysicalDef, physicalDef,   // base + sum(mods.physicalDef), min 0
  baseSpecialDef, specialDef,
  attackMult,     // product of mods.attackMult (default 1)
  damageMitigation, // sum of mods.damageMitigation, clamped [0, 0.9]
  shield,         // sum of shieldRemaining
  ccImmune,       // boolean — any buff with ccImmune: true
  debuffImmune,   // boolean — any buff with debuffImmune: true
}
```

**`applyBuff(fighter, buffSpec, world)` extended fields** (all optional, defaults preserve T1 behavior):
- `category`, `cleansable`, `ccImmune`, `debuffImmune`
- `shieldType`, `attackTypeFilter`, `maxDamagePerHit`
- `durationTicks: Infinity` for permanent buffs
- `attackMult`, `physicalDef`, `specialDef` (top-level shortcuts for `mods.*`)
```

**Also update §14 Change Log:**

```markdown
## 14. Framework Change Log

- **v1.1** (T4.5) — Combat Systems 2.0. Added: damage types (physical/special), attack types (melee/ranged), defence stats (LoL-style diminishing returns), superarmor (`ccImmune`), purification (`debuffImmune`), typed shields, conditional shields (`maxDamagePerHit`), attack-type filter shields, shield precedence rules, permanent buffs (`durationTicks: Infinity`), buff categories (buff/debuff/control), cleanse API. §6 expanded; §6.5 Combat System Reference added.
- **v1.0** — Initial framework post T1.
```

### 5. Create `tests/t4_5_combat_v2.test.js`

12 tests. `node --test`. Use `World` and `applyBuff` / `resolveDamage` / `cleanseDebuffs`.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/logic/World.js';
import { applyBuff, cleanseDebuffs } from '../src/logic/BuffSystem.js';
import { resolveDamage } from '../src/logic/DamagePipeline.js';

function setup() {
  const world = new World({
    seed: 1,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: 100, y: 0, facingAngle: Math.PI },
    ],
  });
  return {
    world,
    p1: world.getFighter('p1'),
    p2: world.getFighter('p2'),
  };
}

test('defence formula: 100/(100+def) reduces physical and special separately', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  p2.basePhysicalDef = 100;
  p2.baseSpecialDef = 0;
  p2.statsDirty = true;
  // Force recompute via applyBuff+remove, or use direct field
  // Simpler: set physicalDef directly (recompute happens on applyBuff)
  // Let's set via a defense buff to force recompute path
  p2.physicalDef = 100;  // direct (recompute also sets it)
  p2.specialDef = 0;
  // physical 100 raw → 100 * 100/(100+100) = 50 damage
  resolveDamage(world, p1, p2, 100, { damageType: 'physical' });
  assert.equal(p2.hp, 450);
  // special 100 raw → 100 * 100/(100+0) = 100 damage (specialDef 0)
  resolveDamage(world, p1, p2, 100, { damageType: 'special' });
  assert.equal(p2.hp, 350);
});

test('attackMult buff multiplies raw damage', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p1, { id: 'atk_boost', durationTicks: 60, attackMult: 1.5 }, world);
  assert.equal(p1.attackMult, 1.5);
  resolveDamage(world, p1, p2, 100);  // 100 * 1.5 = 150
  assert.equal(p2.hp, 350);
});

test('ccImmune blocks stun and knockup, emits CC_IMMUNE', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'superarmor', durationTicks: 60, ccImmune: true }, world);
  assert.equal(p2.ccImmune, true);

  let ccImmuneEvents = 0;
  const origEmit = world.emitEvent.bind(world);
  world.emitEvent = (type, id, payload) => {
    if (type === 'CC_IMMUNE') ccImmuneEvents += 1;
    return origEmit(type, id, payload);
  };

  resolveDamage(world, p1, p2, 100, { stunTicks: 27, knockupZ: 0.72 });
  assert.equal(p2.status.stunTicks, 0, 'stun must be blocked by ccImmune');
  assert.equal(p2.zHeight, 0, 'knockup must be blocked by ccImmune');
  assert.ok(ccImmuneEvents >= 2, 'CC_IMMUNE events for both stun and knockup');
  world.emitEvent = origEmit;
});

test('ccImmune expires — subsequent stun applies', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'superarmor', durationTicks: 10, ccImmune: true }, world);
  // First hit — blocked
  resolveDamage(world, p1, p2, 100, { stunTicks: 27 });
  assert.equal(p2.status.stunTicks, 0);
  // Advance world past duration
  for (let t = 0; t < 15; t++) world.step({});
  assert.equal(p2.ccImmune, false);
  // Now stun applies
  resolveDamage(world, p1, p2, 100, { stunTicks: 27 });
  assert.ok(p2.status.stunTicks > 0, 'stun should apply after ccImmune expires');
});

test('debuffImmune blocks debuffs, allows buffs', () => {
  const { world, p2 } = setup();
  applyBuff(p2, { id: 'purification', durationTicks: 60, debuffImmune: true }, world);
  assert.equal(p2.debuffImmune, true);

  const slowed = applyBuff(p2, { id: 'slow', durationTicks: 60, category: 'debuff', speedMult: 0.5 }, world);
  assert.equal(slowed, null, 'debuff must be blocked');
  assert.equal(p2.buffs.some(b => b.id === 'slow'), false);

  const buffed = applyBuff(p2, { id: 'atk_boost', durationTicks: 60, attackMult: 1.3 }, world);
  assert.notEqual(buffed, null, 'buff must NOT be blocked');
  assert.ok(p2.buffs.some(b => b.id === 'atk_boost'));
});

test('permanent buff (durationTicks Infinity) never expires', () => {
  const { world, p2 } = setup();
  applyBuff(p2, { id: 'perma', durationTicks: Infinity, attackMult: 1.2 }, world);
  assert.equal(p2.buffs.find(b => b.id === 'perma').remainingTicks, Infinity);
  for (let t = 0; t < 1000; t++) world.step({});
  assert.ok(p2.buffs.some(b => b.id === 'perma'), 'permanent buff must survive 1000 ticks');
});

test('typed shield: physical blocks physical, not special', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'phys_shield', shield: 100, shieldType: 'physical', durationTicks: 60 }, world);
  // physical — absorbed
  resolveDamage(world, p1, p2, 80, { damageType: 'physical' });
  assert.equal(p2.hp, 500, 'hp untouched — shield absorbed physical');
  assert.equal(p2.shield, 20, 'shield drained by 80');
  // special — not absorbed
  resolveDamage(world, p1, p2, 100, { damageType: 'special' });
  assert.equal(p2.hp, 400, 'hp took 100 — shield did not absorb special');
  assert.equal(p2.shield, 20, 'shield untouched by special');
});

test('attackTypeFilter: ranged shield blocks ranged, not melee', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'ranged_shield', shield: 100, attackTypeFilter: 'ranged', durationTicks: 60 }, world);
  resolveDamage(world, p1, p2, 80, { attackType: 'ranged' });
  assert.equal(p2.hp, 500, 'hp untouched — ranged shield absorbed ranged');
  assert.equal(p2.shield, 20);
  resolveDamage(world, p1, p2, 100, { attackType: 'melee' });
  assert.equal(p2.hp, 400, 'hp took 100 — ranged shield did not absorb melee');
  assert.equal(p2.shield, 20);
});

test('conditional shield (maxDamagePerHit) absorbs only ≤ threshold', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'cond', shield: 200, maxDamagePerHit: 300, durationTicks: 60 }, world);
  resolveDamage(world, p1, p2, 250);
  assert.equal(p2.hp, 500, '250 damage absorbed');
  assert.equal(p2.shield, 0, 'shield drained fully');
  applyBuff(p2, { id: 'cond2', shield: 200, maxDamagePerHit: 300, durationTicks: 60 }, world);
  resolveDamage(world, p1, p2, 400);
  assert.equal(p2.hp, 100, '400 damage bypassed conditional shield');
  assert.equal(p2.shield, 200, 'shield untouched');
});

test('shield precedence: specific type absorbs before generic', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'general', shield: 100, durationTicks: 60 }, world);      // 'all'
  applyBuff(p2, { id: 'specific', shield: 100, shieldType: 'physical', durationTicks: 60 }, world);
  resolveDamage(world, p1, p2, 80, { damageType: 'physical' });
  // Specific should absorb first
  assert.equal(p2.buffs.find(b => b.id === 'specific').shieldRemaining, 20);
  assert.equal(p2.buffs.find(b => b.id === 'general').shieldRemaining, 100);
  assert.equal(p2.hp, 500);
});

test('cleanseDebuffs removes cleansable debuffs + control, keeps buffs', () => {
  const { world, p2 } = setup();
  applyBuff(p2, { id: 'slow', durationTicks: 60, category: 'debuff', cleansable: true, speedMult: 0.5 }, world);
  applyBuff(p2, { id: 'atk_down', durationTicks: 60, category: 'debuff', attackMult: 0.8 }, world); // not cleansable
  applyBuff(p2, { id: 'stun_buff', durationTicks: 60, category: 'control', cleansable: true, ccImmune: false }, world);
  applyBuff(p2, { id: 'atk_up', durationTicks: 60, category: 'buff', attackMult: 1.3 }, world);

  const removed = cleanseDebuffs(p2, world);
  assert.ok(removed.includes('slow'), 'slow removed');
  assert.ok(removed.includes('stun_buff'), 'control buff removed');
  assert.ok(!removed.includes('atk_down'), 'non-cleansable debuff kept');
  assert.ok(!removed.includes('atk_up'), 'buff kept');
  assert.ok(p2.buffs.some(b => b.id === 'atk_down'));
  assert.ok(p2.buffs.some(b => b.id === 'atk_up'));
});

test('backwards compat: defaults preserve T1 behavior', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  // Old-style buff: no category, no shield type, no maxDamagePerHit
  applyBuff(p2, { id: 'legacy_shield', durationTicks: 60, shield: 100 }, world);
  // Old-style damage: no damageType, no attackType
  const res = resolveDamage(world, p1, p2, 80);
  assert.equal(res.absorbed, 80);
  assert.equal(p2.hp, 500);
  assert.equal(res.finalDamage, 0);
  // Verify attacker defaults
  assert.equal(p1.attackMult, 1.0);
  // Verify defender def defaults (0 → no reduction)
  assert.equal(p2.physicalDef, 0);
  assert.equal(p2.specialDef, 0);
});
```

---

## ACCEPTANCE CRITERIA

- **AC1:** All 5 deliverables exist (3 modified logic files, 1 modified COMBAT_DESIGN.md, 1 new test file)
- **AC2:** `npm test` passes — expect **47/47** (35 T1–T4 + 12 T4.5), exit 0
- **AC3:** `src/logic/**` file LOC ≤ 250 — verify BuffSystem.js, DamagePipeline.js, Fighter.js stay under limit (if any exceeds, extract `ShieldSystem.js` as new module)
- **AC4:** `git diff src/game/**` is empty — T4.5 does NOT modify presentation layer
- **AC5:** `git diff src/logic/roster/**` is empty — no hero type assignments in T4.5 (that's T4.6)
- **AC6:** `git diff src/logic/Constants.js` is empty — no constants changed (def defaults via `?? 0` in createFighter)
- **AC7:** Zero forbidden tokens in `src/logic/**` (unchanged from T4)
- **AC8:** All 35 existing tests still pass unchanged (backwards compatibility)
- **AC9:** `docs/COMBAT_DESIGN.md` updated to v1.1 with expanded §6 + new §6.5 Combat System Reference + §14 Change Log
- **AC10:** `cleanseDebuffs` exported from BuffSystem.js and tested
- **AC11:** `consumeShield` new signature `(fighter, incomingDamage, damageType, attackType)` — old 2-arg call still works
- **AC12:** New events `CC_IMMUNE`, `DEBUFF_IMMUNE`, `CLEANSE` emitted when applicable

---

## OUT OF SCOPE

- Do NOT assign damage types to existing skills (T4.6)
- Do NOT assign defence values to abyss_claw / tai (T4.6)
- Do NOT modify any file in `src/game/**` or `src/logic/roster/**`
- Do NOT modify `Constants.js`
- Do NOT change any existing combat numbers
- Do NOT add new heroes
- Do NOT change VfxManager / Renderer / main.js
- Do NOT add audio, mobile, netcode, or UI
- Do NOT add tests beyond the 12 specified

---

## EVIDENCE PACKAGE

```
EVIDENCE/T4.5/
  manifest.json               { ticket, date_utc, files:[{path,sha256,loc}], commands_run:[...] }
  REPORT.md                   PASS/FAIL table per AC1-AC12
  tests/output.txt            raw node --test output (47 pass, exit 0)
  audits/forbidden_tokens.txt raw grep src/logic/**
  audits/loc.txt              raw wc -l src/logic/**
  audits/git_diff_pres_boundary.txt  raw `git diff src/game/ src/logic/roster/ src/logic/Constants.js` (must be empty)
  deviations.md               any new deviation, or "none"
```

---

## WHEN DONE

1. Reply with the REPORT.md PASS/FAIL table.
2. Reply with the manifest.json file list.
3. Reply with any deviations.md entries.
4. Reply with verification commands the user should run (`npm test`, `wc -l`, `git diff`).
5. STOP. Do not start T4.6.

---

## QUICK REFERENCE — Pitfalls

1. **Backwards compat is the whole point.** Every existing test MUST pass. If any of the 35 fail, revert the change.
2. **`applyBuff` return value** changed — now returns `null` on immunity block. Existing callers ignore return value. Verify no test uses it.
3. **`consumeShield` old 2-arg calls** — default to `'physical'` + `'melee'` — preserves T1 behavior.
4. **`applyBuff` with no category** defaults to `'buff'` — existing hero applyBuff calls work unchanged.
5. **`shield` field** on buff spec is unchanged — default `'all'` shieldType means all damage types absorbed (T1 behavior preserved).
6. **`damageType`/`attackType` in HIT event payload** are additive — existing tests don't check for their absence. Fine.
7. **`ccImmune` guard** only checks in `resolveDamage` for `stunTicks` and `knockupZ`. Other CC paths (e.g. future taunt, silence) need guards added when those features land. For T4.5, guard the existing CC paths.
8. **T4.6 assignments deferred.** Do NOT set `damageType` on abyss_claw S3 to `'special'` even if COMBAT_DESIGN.md gives it as an example. That's a design decision for T4.6.
9. **`applyBuff` with `category: 'debuff'` on a target with `debuffImmune: true`** returns `null`, not throws. Callers should treat `null` as "blocked but not an error".
10. **`cleanseDebuffs` returns array of removed buff ids** — for logging/UI in future tickets.