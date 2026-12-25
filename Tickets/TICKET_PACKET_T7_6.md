# TICKET PACKET T7.6 — Claw + Tai Rewrite (Martin's Numbers + Passive Hooks Live)

## ROLE

You are a senior engineer executing exactly one ticket (T7.6) in the Campus MOBA V16 rebuild. You have no memory of prior tickets. Everything you need is in this packet.

## HARD RULES

1. `src/logic/**` imports NOTHING from `src/game/**`, `src/ui/**`, or any browser API.
2. All sim timing integer 60 Hz ticks.
3. All randomness in `src/logic/**` from `world.rng()`.
4. Arena 1280×720 centered at (0,0), bounds x∈[-640,640], y∈[-360,360].
5. No new dependencies.
6. Canonical: `fighter.facingAngle`, `fighter.cooldowns.{atk,s1,s2,s3}`, `fighter.customBag.*`, `fighter.status.*`.
7. No file in `src/logic/**` may exceed 250 lines. **`tai.js` is at 241 lines already** — splitting likely needed. Suggested split: `tai.js` (hero + basic mechanics) + `tai-s1.js` / `tai-s2.js` / `tai-s3.js` for skill handlers, OR extract flame/flame-consumption helpers to `taiHelpers.js`.
8. Do NOT touch `src/demo/**`, `src/ui/**` (except `HeroRegistry.js` descriptions), `tests/t1*..t7_5*`, `EVIDENCE/T0..T7.5/`, `docs/*`, `Tickets/*`, `legacy/index.html`.
9. **May modify**: `src/logic/Constants.js`, `src/logic/roster/abyssClaw.js`, `src/logic/roster/tai.js`, `src/logic/roster/helpers.js` (if adding lifesteal helper), `src/game/heroes/tai.js` (minimal visual update for untargetable), `tests/abyss_claw.test.js`, `tests/tai.test.js`, `src/ui/HeroRegistry.js` (descriptions only), and delete `tests/t4_6_balance.test.js`.
10. **Backwards compat**: all other T1–T7.5 tests must pass unchanged. Only the tests directly about Claw/Tai kit (abyss_claw.test.js, tai.test.js, t4_6_balance.test.js) may be modified.

## PROJECT STATE

- T0–T7.5 CLOSED. **124/124 tests pass.**
- Combat Systems 2.1 live: `USE_ACCELERATION`, `USE_BODY_COLLISION`, `USE_FRAME_DAMAGE`, `USE_ANGLE_DAMAGE` ON; `USE_STAMINA`, `USE_KNOCKDOWN` OFF (dormant).
- **Passive hooks exist in infrastructure** (T7.5): `hero.passive.onTick/onDealDamage/onTakeDamage/onKill/onDeath`, called via optional chaining. No hero uses them yet — **T7.6 is the first real usage.**
- `applyHeal(world, target, amount, opts)` exported from BuffSystem.js — single heal choke point (T7.5).
- `status.untargetableTicks`, `status.disarmTicks`, `status.groundedTicks`, `status.knockdownTicks` exist (T7.5).
- `mods.healMult` and `mods.vulnerable` exist (T7.5).
- `opts.trueDamage` and `opts.shieldPassPercentage` exist (T7.5).
- Hero art in `src/game/heroes/abyss_claw.js` + `tai.js` + `index.js` — Claw art unchanged this ticket (numbers only), Tai art needs minimal update (S3 no longer shows flame shield + orbiting dragon — mechanic changed).
- `src/ui/HeroRegistry.js` (from T8/T7 era) has hardcoded descriptions like "普攻：火焰包裹重拳 225 dmg" — descriptions now stale.

## T7.6: Claw + Tai Rewrite

### Objective

Replace Claw and Tai kits with Martin's original numbers and mechanics. Use T7.5's passive hook system for their passives (no hardcoding in World.step). Rewrite affected tests. This is the "Martin sees his game back" ticket.

**Claw** — numbers + lifesteal passive (kit mechanics mostly same)
**Tai** — full kit rework (S1/S2/S3 all change mechanics) + passive rework

**Tank and Mage are NOT in T7.6** — that's T7.7.

### Confirmed Numbers (from Martin's stat dump + user's description)

**Claw (Assassin):**
| Field | Old | New |
|---|---|---|
| `maxHp` | 2400 | **2300** |
| `moveSpeedPerTick` | 315/60 = 5.25 | **330/60 = 5.5** |
| `atk.cooldownTicks` | 32 | **60** (atkInt=1000ms) |
| `atk.damage` | 240 | **130** |
| `empAtk.damage` | 390 | **220** |
| `s1.cooldownTicks` | 216 | **360** (6000ms) |
| `s2.cooldownTicks` | 312 | **660** (11000ms) |
| `s2` hits | 165/165/220 | **110/110/110** |
| `s3.cooldownTicks` | 510 | **3300** (55000ms) |
| `s3` hits | 280/310/460 | **400/400/400** |

**Tai (Bruiser):**
| Field | Old | New |
|---|---|---|
| `maxHp` | 2600 | **3400** |
| `moveSpeedPerTick` | 315/60 = 5.25 | **300/60 = 5.0** |
| `atk.cooldownTicks` | 36 | **36** (unchanged — atkInt=600ms) |
| `atk.damage` | 225 | **100** (+20 if enemy < 50% HP → 120) |
| `s1.cooldownTicks` | 252 | **540** (9000ms) |
| `s2.cooldownTicks` | 300 | **600** (10000ms) |
| `s3.cooldownTicks` | 510 | **2100** (35000ms) |

**Claw Passive — Lifesteal**

Ratios per skill (from user description):
- ATK: **90%** heal on damage dealt
- Enhanced ATK: **90%**
- S2 each hit: **70%**
- S3 each hit: **100%**

Implemented via `passive.onDealDamage` hook reading `opts.lifestealRatio` (default 0.9).

**Tai Passive — Regeneration + Flame counter**

Three behaviors:
1. **Regen below 50% HP:** onTick — if `self.hp / self.maxHp < 0.5` → accumulate `customBag.taiRegenTimer`. Every **60 ticks** (1s) → heal 40 HP. Timer resets when HP ≥ 50%.
2. **Heal when enemy below 50%:** onDealDamage — if `target.hp / target.maxHp < 0.5` → heal 80% of damage dealt (e.g., 100 ATK → 80 heal; 120 ATK → 96 heal).
3. **Flame counter:** `customBag.flame` — increments from specific damage sources. Consumed by S2 stationary case.

---

## DELIVERABLES

### 1. Modify `src/logic/Constants.js` — new hero specs

Rewrite `ABYSS_CLAW_SPEC` and `TAI_SPEC` with new numbers. Full replacement (structure preserved — old field names unchanged, values updated). Include `passive` field additions per hero (see below).

**New `ABYSS_CLAW_SPEC`:**
```js
export const ABYSS_CLAW_SPEC = Object.freeze({
  maxHp: 2300,
  moveSpeedPerTick: 330 / 60, // 5.5 px/tick
  radius: 26,
  idleAnimTicks: 38,
  moveAnimTicks: 38,
  physicalDef: 0,
  specialDef: 0,
  passive: Object.freeze({
    lifestealRatioDefault: 0.9,
  }),
  atk: Object.freeze({
    cooldownTicks: 60,
    damage: 130,
    windupTicks: 4,
    activeTicks: 1,
    recoveryTicks: 12,
    animTicks: 17,
    sectorRange: 135,
    sectorArcDeg: 122,
    damageType: 'physical',
    attackType: 'melee',
    lifestealRatio: 0.9,
  }),
  empAtk: Object.freeze({
    damage: 220,
    windupTicks: 4,
    activeTicks: 1,
    recoveryTicks: 15,
    animTicks: 20,
    sectorRange: 155,
    sectorArcDeg: 140,
    fluorescentMarkTicks: 120,
    damageType: 'physical',
    attackType: 'melee',
    lifestealRatio: 0.9,
  }),
  s1: Object.freeze({
    cooldownTicks: 360,
    dashDistance: 215,
    dashDurationTicks: 10,
    arcZHeight: 0,
    recoveryTicks: 4,
    animTicks: 14,
    empoweredBuffTicks: 270,
  }),
  s2: Object.freeze({
    cooldownTicks: 660,
    dashMaxDist: 230,
    lockRange: 380,
    lockStopDist: 44,
    dashDurationTicks: 11,
    arcZHeight: 0.75,
    recoveryTicks: 8,
    animTicks: 33,
    sectorRange: 140,
    sectorArcDeg: 130,
    damageType: 'physical',
    attackType: 'melee',
    lifestealRatio: 0.7,
    hits: Object.freeze([
      Object.freeze({ tick: 11, hand: 'right', damage: 110 }),
      Object.freeze({ tick: 18, hand: 'left', damage: 110 }),
      Object.freeze({ tick: 25, hand: 'right', damage: 110 }),
    ]),
  }),
  s3: Object.freeze({
    cooldownTicks: 3300,
    dashMaxDist: 260,
    lockRange: 420,
    lockStopDist: 52,
    dashDurationTicks: 13,
    arcZHeight: 1.0,
    recoveryTicks: 12,
    animTicks: 51,
    sectorRange: 185,
    sectorArcDegSlash: 165,
    sectorArcDegUppercut: 115,
    stunTicksHit3: 27,
    knockupZHit3: 0.72,
    giantClawScale: 1.85,
    damageType: 'special',
    attackType: 'melee',
    lifestealRatio: 1.0,
    hits: Object.freeze([
      Object.freeze({ tick: 14, style: 'right', damage: 400, stunTicks: 0, knockupZ: 0, hitstopTicks: 2 }),
      Object.freeze({ tick: 26, style: 'left', damage: 400, stunTicks: 0, knockupZ: 0, hitstopTicks: 2 }),
      Object.freeze({ tick: 39, style: 'uppercut', damage: 400, stunTicks: 27, knockupZ: 0.72, hitstopTicks: 3 }),
    ]),
  }),
});
```

**New `TAI_SPEC`:**
```js
export const TAI_SPEC = Object.freeze({
  maxHp: 3400,
  moveSpeedPerTick: 300 / 60, // 5.0 px/tick
  radius: 26,
  idleAnimTicks: 38,
  moveAnimTicks: 38,
  physicalDef: 0,
  specialDef: 0,
  passive: Object.freeze({
    regenHpPerSec: 40,           // heal 40 per second when hp < 50%
    regenIntervalTicks: 60,      // 1s
    hpThresholdRatio: 0.5,
    lowHpEnemyHealRatio: 0.8,    // heal 80% of damage when enemy < 50%
  }),
  atk: Object.freeze({
    cooldownTicks: 36,
    damage: 100,
    lowHpEnemyDamageBonus: 20,   // +20 damage if enemy < 50% HP
    windupTicks: 6,
    activeTicks: 1,
    recoveryTicks: 12,
    animTicks: 18,
    sectorRange: 180,
    sectorArcDeg: 60,
    flameGain: 2,
    damageType: 'physical',
    attackType: 'melee',
  }),
  s1: Object.freeze({
    cooldownTicks: 540,
    windupTicks: 0,
    activeTicks: 180,            // 3s channel
    tickIntervalTicks: 12,       // 200ms
    recoveryTicks: 14,
    animTicks: 22,
    shieldAmount: 150,
    tickDamageBase: 20,
    tickHealAmount: 20,
    tickFlameGain: 2,
    channelRange: 300,
    naturalEndStunTicks: 48,     // 800ms
    earlyEndStunTicks: 72,       // 1200ms
    endDamageBase: 100,
    endKnockbackDist: 150,
    endFlameGain: 10,
  }),
  s2: Object.freeze({
    cooldownTicks: 600,
    windupTicks: 5,
    activeTicks: 1,
    recoveryTicks: 14,
    animTicks: 20,
    movingProjectile: Object.freeze({
      spawnOffset: 42,
      speedPerTick: 450 / 60,
      radius: 26,
      lifeTicks: 51,
      damage: 100,                // hits for damage
      flameGainOnHit: 15,
      damageType: 'special',
      attackType: 'ranged',
    }),
    stationaryProjectile: Object.freeze({
      spawnOffset: 42,
      speedPerTick: 300 / 60,
      radius: 26,
      lifeTicks: 51,
      damage: 60,                 // fixed damage; the flame zone is the main effect
      damageType: 'special',
      attackType: 'ranged',
    }),
    stationaryZone: Object.freeze({
      radius: 120,
      lifeTicks: 180,             // 6 ticks × 30t = 3s
      tickIntervalTicks: 30,      // 500ms
      tickDamageFormula: 'flame * 0.8',  // flame snapshot at cast time × 0.8 per tick
      pullSpeedPerTick: 0,
      damageType: 'special',
      attackType: 'melee',
    }),
  }),
  s3: Object.freeze({
    cooldownTicks: 2100,
    windupTicks: 0,
    activeTicks: 192,             // 3.2s untargetable dodge
    recoveryTicks: 25,
    animTicks: 25,
    speedBoost: 4.0,              // 4x speed during dodge
    speedBoostTicks: 192,
    warningRadius: 120,
    tickIntervalTicks: 30,        // 500ms
    tickDamageBase: 80,
    tickFlameGain: 10,
    postDodgeAttackMult: 1.2,
    postDodgeAttackMultTicks: 480,  // 8s
    damageType: 'special',
    attackType: 'melee',
  }),
});
```

**Note on ATK damage vs `atk` stat in Martin's dump:** Martin wrote "atk: 95" for Claw and "atk: 100" for Tai. User's description says Claw ATK deals 130 damage. These don't perfectly match — the `atk: 95` may be a base stat modified by skills, or outdated. **Use 130 for Claw's ATK damage** (per user's clear description of the numbers and heal ratio: 130 × 0.9 = 117 ✓). The `atk: 95` field from Martin's dump is NOT used in code — only `atk.damage` is.

**Damage type note:** Martin's original game had no attack types. The `damageType`/`attackType` fields stay in constants but are placeholder — actual values don't affect math when both heroes have `physicalDef: 0, specialDef: 0`. Keep defaults.

---

### 2. Rewrite `src/logic/roster/abyssClaw.js`

Full rewrite. Preserve structure (imports, exports, `abyssClawHero` object, `castSkill`, `onTick`, `onScheduledAction`, `createCustomBag`). Changes:

**a) Add `passive` field to `abyssClawHero`:**

```js
passive: {
  onDealDamage(world, self, target, damage, opts) {
    const ratio = opts.lifestealRatio ?? 0.9;
    const heal = Math.round(damage * ratio);
    if (heal > 0) {
      applyHeal(world, self, heal, { source: 'claw_passive' });
    }
  },
},
```

**b) In `onScheduledAction` — pass `lifestealRatio` in opts for each damage call:**

`abyss_atk`:
```js
applySectorToEnemies(world, fighter, S.atk.sectorRange, degToRad(S.atk.sectorArcDeg), S.atk.damage, {
  skill: 'atk', shake: 2,
  damageType: S.atk.damageType,
  attackType: S.atk.attackType,
  lifestealRatio: S.atk.lifestealRatio,
});
```

`abyss_emp_atk`:
```js
applySectorToEnemies(world, fighter, S.empAtk.sectorRange, degToRad(S.empAtk.sectorArcDeg), S.empAtk.damage, {
  skill: 'empAtk',
  fluorescentMarkTicks: S.empAtk.fluorescentMarkTicks,
  shake: 5,
  damageType: S.empAtk.damageType,
  attackType: S.empAtk.attackType,
  lifestealRatio: S.empAtk.lifestealRatio,
});
```

`abyss_s2_hit`:
```js
applySectorToEnemies(world, fighter, S.s2.sectorRange, degToRad(S.s2.sectorArcDeg), action.damage, {
  skill: `s2_${action.hitIndex}`, shake: 3,
  damageType: S.s2.damageType,
  attackType: S.s2.attackType,
  lifestealRatio: S.s2.lifestealRatio,
});
```

`abyss_s3_hit`:
```js
applySectorToEnemies(world, fighter, S.s3.sectorRange, degToRad(arcDeg), action.damage, {
  skill: `s3_${action.hitIndex}`,
  stunTicks: action.stunTicks,
  knockupZ: action.knockupZ,
  hitstopTicks: action.hitstopTicks,
  shake: action.style === 'uppercut' ? 11 : 6,
  damageType: S.s3.damageType,
  attackType: S.s3.attackType,
  lifestealRatio: S.s3.lifestealRatio,
});
```

**c) Import `applyHeal`:** `import { applyBuff, removeBuff, applyHeal } from '../BuffSystem.js';`

**No other changes.**

**File size check:** Should stay around 240 lines (Claw was 247 — small additions, file gets close to limit). If it exceeds 250, extract the 4 `onScheduledAction` cases to `abyssClawHelpers.js` — Gemini's call.

---

### 3. Rewrite `src/logic/roster/tai.js`

**MAJOR rewrite.** Complete kit redesign. Currently 241 lines — will exceed 250. **Split into 2-3 files:**

Suggested structure:
- `src/logic/roster/tai.js` — hero object, `createCustomBag`, `castSkill`, `onTick` (passive + ult tracking)
- `src/logic/roster/tai-s1.js` — S1 channel handlers (start, tick, end)
- `src/logic/roster/tai-s2.js` — S2 projectile + flame-zone spawn
- `src/logic/roster/tai-s3.js` — S3 untargetable dodge handlers

Or consolidate helpers into `taiHelpers.js` — Gemini's discretion as long as each file ≤ 250 lines.

**`taiHero` structure:**

```js
export const taiHero = {
  id: 'tai',
  stats: { ... unchanged shape ... },

  passive: {
    onTick(world, self) {
      // Regen below 50% HP
      const ratio = self.hp / self.maxHp;
      if (ratio < 0.5) {
        self.customBag.taiRegenTimer = (self.customBag.taiRegenTimer ?? 0) + 1;
        if (self.customBag.taiRegenTimer >= 60) {  // 1s = 60 ticks
          self.customBag.taiRegenTimer = 0;
          applyHeal(world, self, 40, { source: 'tai_passive_regen' });
        }
      } else {
        self.customBag.taiRegenTimer = 0;
      }
    },
    onDealDamage(world, self, target, damage, opts) {
      // Flame gain
      const flameGain = opts.flameGain ?? 0;
      if (flameGain > 0) {
        self.customBag.flame = (self.customBag.flame ?? 0) + flameGain;
      }
      // Heal when enemy below 50%
      if (target.hp / target.maxHp < 0.5) {
        const heal = Math.round(damage * 0.8);
        if (heal > 0) {
          applyHeal(world, self, heal, { source: 'tai_passive_low_hp' });
        }
      }
    },
  },

  createCustomBag() {
    return {
      atkHand: 'right',
      taiRegenTimer: 0,
      flame: 0,
      taiS1Phase: 1,          // 1=idle, 2=channeling
      taiS1Active: false,
      taiS1TicksLeft: 0,
      taiS1ChannelTimer: 0,
      ultActiveTicks: 0,      // for S3 tracking
      ultDodgeAngle: 0,       // for S3 direction
    };
  },

  castSkill(world, fighter, slot) { ... },
  onTick(world, fighter) { ... },
  onScheduledAction(world, fighter, action) { ... },
};
```

**Key mechanic details (per user's original code analysis):**

**ATK** — 100 damage (120 if enemy < 50%), rect hitbox 180×60, windup 6t, flame +2 on hit.
- Uses `applySectorToEnemies` (sector with arc 60° — actually user's "rect 180×60" should use sector or a new rect primitive? User's code shows `activeWarning: { type: 'rect', l: 180, h: 60 }`. Current engine has sector, not rect. **Use sector 180 range × 60° arc as approximation** — or add rect primitive if simpler. For simplicity: sector.)
- Damage: `(target.hp/maxHp < 0.5) ? 120 : 100`
- Flame gain: 2

**S1 — Self-centered channel**
- First cast: set `taiS1Phase = 2`, `taiS1Active = true`, add shield 150 (via applyBuff), set self-slow (speedMult near 0 via buff), start timer (180t channel)
- During channel (every 12t tick): heal 20, damage 20 × atkMult to enemies in 300 range, flame +2
- Second cast during channel (early end) OR channel naturally ends at tick 180:
  - If target in 300 range: stun 72t (early) or 48t (natural), damage 100 × atkMult, knockback 150 units, flame +10
  - Reset self-slow, cd.s1 = 540t, taiS1Phase = 1

**S2 — Fireball + flame consumption**
- Moving (`fighter.isMoving`): spawn projectile 450/60 speed, 100 damage (fixed), on hit: flame +15
- Stationary: consume `flame` (set `customBag.flame = 0`), spawn projectile 300/60 speed, 60 damage, on hit: spawn zone (`stationary_flame_field`) that deals `flame × 0.8` per 30-tick tick for 6 ticks
  - If `flame === 0` at cast time — zone does 0 damage (0×0.8=0). Still spawns zone, just 0 damage.
  
Wait — user's code says `p.flame = 0` then creates the zone. So flame consumed at cast, zone damage = snapshotted flame × 0.8. If flame was 30, zone deals 24 per tick × 6 = 144 total damage.

**S3 — Untargetable dodge**
- Set `status.untargetableTicks = 192` (3.2s)
- Set `status.grounded`? No — that's for enemies. Set self speed boost 4x for 192t
- Every 30t: deal 80 × atkMult damage to enemies within 120 range, flame +10 per hit
- After 192t: remove untargetable, apply `attackMult: 1.2` buff for 480t, refresh S1 + S2 cooldowns (set to 0), set `customBag.ultActiveTicks` for renderer compatibility

Simplified S3 implementation via `onTick` on Tai:
- `onTick` checks `ultActiveTicks > 0`:
  - Decrement
  - Every 30t: deal 80 damage in 120 range
  - On expiry: refresh S1/S2 cds, apply attackMult buff, remove speed boost

Speed boost via a buff with `speedMult: 4.0` — apply on S3 cast, expires with S3.

**Renderer note:** Tai's old renderer draws shield + dragon when `customBag.ultActiveTicks > 0`. New S3 sets `ultActiveTicks` for tracking but should NOT draw shield/dragon. **Simplest fix:** don't set `ultActiveTicks` — use a different field name `s3DodgeTicks`. Then old renderer doesn't draw anything (good — new S3 is invisible/ghost).

Or set `ultActiveTicks` but note that renderer will draw old shield (wrong visual).

**Recommendation:** rename to `s3DodgeTicks` in customBag so old renderer stops drawing automatically. Add a NEW minimal visual: when `status.untargetableTicks > 0`, draw a translucent ghost. That's a small renderer change.

For simplicity, T7.6 can:
- **Not set `ultActiveTicks`** (avoids old shield draw)
- **Not add untargetable visual yet** (defer to T7.7 polish)
- Just note "untargetable has no visual — enemy players can't see they're untargetable"

**OR** minimal fix in `src/game/Renderer.js`:
- In `_renderFighters`, before `renderHero`: `if (f.status.untargetableTicks > 0) ctx.globalAlpha *= 0.4;`

I'll go with the minimal renderer change (alpha 0.4 when untargetable) — gives enemy player a visual cue.

---

### 4. Modify `src/game/Renderer.js` — untargetable visual (minimal)

In `_renderFighters`, before the hero render call (translate + renderHero):

```js
// T7.6 — Untargetable state alpha (Tai S3 dodge)
const untargetableAlpha = status.untargetableTicks > 0 ? 0.4 : 1.0;
```

Then wrap the hero call with globalAlpha if untargetable:

Find:
```js
ctx.save();
ctx.translate(f.x, f.y);
// ... existing ...
```

Change the alpha handling to include untargetable:
```js
ctx.save();
ctx.translate(f.x, f.y);
const baseAlpha = koTicks > 0 ? Math.max(0, Math.min(1, koTicks / STATUS_KO_TICKS)) : 1;
const untargetableAlpha = status.untargetableTicks > 0 ? 0.4 : 1.0;
ctx.globalAlpha = baseAlpha * untargetableAlpha;
```

(Replace the existing `if (koTicks > 0) ctx.globalAlpha = ...` with the combined logic.)

**Minimal one-line semantics change.** No new files, no new helpers.

---

### 5. Rewrite `tests/abyss_claw.test.js`

Full rewrite. Old 4 tests replaced with new tests covering Martin's numbers.

**6 tests recommended:**

1. `abyss_claw basic ATK deals 130 dmg at tick +4 with 60-tick cooldown and 90% lifesteal` — verifies new ATK cd 60, damage 130, heal = Math.round(130 × 0.9) = 117
2. `abyss_claw S1 dashes + empowers ATK to 220 dmg with 90% lifesteal at 360-tick cd` — verifies S1 cd 360, emp ATK 220 damage, heal 198
3. `abyss_claw S2 leaps with 0.75 zHeight and hits 110×3 at ticks 11/18/25 with 70% lifesteal` — verifies S2 hits 110/110/110, cd 660, heal 77 per hit
4. `abyss_claw S3 hits 400×3 at ticks 14/26/39 with 100% lifesteal, 3300-tick cd, stun 27 hit 3` — verifies S3 hits 400/400/400, cd 3300, lifesteal 400 per hit
5. `abyss_claw lifesteal does not heal past maxHp` — verifies clamp
6. `abyss_claw passive onDealDamage fires via hook` — verifies `customBag.hasEmpoweredAtk` → ATK deals 220, then passive heals

---

### 6. Rewrite `tests/tai.test.js`

Full rewrite. Old 7 tests replaced with new tests covering Tai's new mechanics.

**10 tests recommended:**

1. `tai ATK deals 100 dmg, 36t cooldown, flame +2 on hit` — basic ATK test
2. `tai ATK deals 120 dmg when enemy < 50% HP` — low-HP enemy bonus
3. `tai ATK heals 80% of damage when enemy < 50% HP` — passive low-HP heal
4. `tai passive regen +40 HP per second when self < 50% HP` — onTick regen
5. `tai passive regen stops when self back above 50%` — regen guard
6. `tai S1 starts self-centered channel with 150 shield and 20 dmg/12t` — S1 start
7. `tai S1 early end (double-cast) stuns 72t and refreshes cd 540t` — S1 early end
8. `tai S2 moving fires 450-speed fireball, flame +15 on hit` — S2 moving
9. `tai S2 stationary consumes flame, fireball 300 + zone deals flame×0.8 per 30t for 6 ticks` — S2 stationary
10. `tai S3 grants untargetable 192t, 4x speed, refreshes S1/S2 cd after` — S3 full

**Note:** might need a couple more — total 12 tests max.

---

### 7. Delete `tests/t4_6_balance.test.js`

This file tested old balance decisions (framework violations fixed, def placeholders 0, atk cd in [30, 45]). Now:
- Claw atk cd = 60 → outside [30, 45] — that rule no longer applies
- Tai atk cd = 36 → still in range
- Tai passive = hit-gated → now it's regen, different rule
- Hero-specific tests already cover this

**Delete the file.** Its assertions are now either obsolete or already covered in hero-specific tests.

---

### 8. Update `src/ui/HeroRegistry.js` — descriptions

Only the `description` and `skills[].desc` fields for tai + abyss_claw.

Change text like:
- Tai ATK: "225 dmg" → "100 dmg" or "100-120 dmg depending on enemy HP"
- Claw ATK: "240 dmg" → "130 dmg"
- Tai passive: "命中敵人回復 32 HP" → "半血以下回復 40 HP/秒"
- Claw passive: "無" → "吸血 90% (部分技能 100%)"
- Tai S1: "熔岩深淵" (magma_abyss zone) → "自身為中心的震懾通道 + 護盾"
- Tai S2: "炎龍撲擊" → "火焰彈（移動/靜止觸發不同效果）"
- Tai S3: "炎鏈護盾 + 盤旋火龍" → "無法選中閃避 + 刷新技能"
- Claw S3: "巨爪三連 280/310/460 + 暈眩 27t" → "巨爪三連 400×3 + 吸血 100% + 暈眩 27t"

**Only strings — no structural changes.** Keep `stats` fields (maxHp, moveSpeed, atkCooldown) in sync with Constants.js.

**If too tedious, note as deferred to T7.7** — but then descriptions become misleading.

---

### 9. `tests/t7_6_passive_hooks.test.js` (NEW — 5 tests)

Verify passive hook infrastructure works with real hero passives (Claw + Tai).

1. `Claw passive.onDealDamage heals 90% of damage`
2. `Claw passive.onDealDamage doesn't heal when damage is 0`
3. `Tai passive.onTick heals 40 HP per 60 ticks when below 50% HP`
4. `Tai passive.onTick resets timer when HP recovers above 50%`
5. `Tai passive.onDealDamage heals 80% when target below 50% HP`

---

## Test Count Estimate

| File | Before | After |
|---|---|---|
| `tests/abyss_claw.test.js` | 4 | 6 |
| `tests/tai.test.js` | 7 | 10 |
| `tests/t4_6_balance.test.js` | 6 | **DELETED** |
| `tests/t7_6_passive_hooks.test.js` | 0 | 5 |
| **Other tests (124 total)** | 107 | 107 (unchanged) |

**New total:** 107 + 6 + 10 + 5 = **128 tests**.

---

## ACCEPTANCE CRITERIA

- **AC1:** All deliverables exist — `Constants.js` (2 hero specs rewritten), `abyssClaw.js` (lifesteal + lifestealRatio opts), `tai.js` (full kit rework, likely split), `Renderer.js` (untargetable alpha), `HeroRegistry.js` (descriptions), `abyss_claw.test.js` (rewrite), `tai.test.js` (rewrite), `t7_6_passive_hooks.test.js` (new), `t4_6_balance.test.js` (deleted)
- **AC2:** `npm test` passes — **128/128**, exit 0 (or ±few depending on exact test count — do not force exact number, just all pass)
- **AC3:** `src/logic/**` LOC ≤ 250 per file (tai.js likely split needed)
- **AC4:** `git diff src/logic/Constants.js` — shows only hero spec changes (structure preserved)
- **AC5:** `git diff src/game/` — only Renderer.js (untargetable alpha)
- **AC6:** `git diff src/demo/` empty
- **AC7:** `git diff src/ui/` — only HeroRegistry.js (descriptions)
- **AC8:** Zero forbidden tokens in `src/logic/**`
- **AC9:** All T1–T7.5 non-hero-specific tests pass unchanged (T1 core, T2 bot, T3 presentation, T4 hero art, T4.5 combat, T5 UI, T6 audio, T7 page, T7.5 engine)
- **AC10:** Claw passive fires via `onDealDamage` hook — verify lifesteal tests
- **AC11:** Tai passive fires via `onTick` (regen) + `onDealDamage` (low-HP heal, flame gain)
- **AC12:** Tai S3 uses `status.untargetableTicks` — cannot be damaged during dodge

## OUT OF SCOPE

- Do NOT add Tank or Mage (T7.7)
- Do NOT touch `src/logic/FeatureFlags.js` (T7.5 flags preserved)
- Do NOT touch `src/logic/World.js`, `WorldInput.js`, `CombatResolver.js`, `BuffSystem.js`, `DamagePipeline.js`, `BotController.js`, `FeatureFlags.js` — no engine changes
- Do NOT add knockdown or stamina logic (flags still OFF)
- Do NOT touch `src/game/heroes/abyss_claw.js` (Claw art unchanged — numbers only)
- Do NOT touch `src/game/heroes/tai.js` renderer code (just untargetable alpha handled in Renderer.js)
- Do NOT modify any T1–T7.5 test file except `t4_6_balance.test.js` (delete) — other tests should pass unchanged
- Do NOT add new heroes
- Do NOT add new feature flags

---

## EVIDENCE PACKAGE

```
EVIDENCE/T7.6/
  manifest.json               { ticket, date_utc, files:[{path,sha256,loc}], commands_run:[...] }
  REPORT.md                   PASS/FAIL table per AC1-AC12
  tests/output.txt            raw node --test output (~128 pass, exit 0)
  audits/forbidden_tokens.txt raw grep src/logic/**
  audits/loc.txt              raw wc -l src/logic/**
  audits/git_diff_logic_other.txt  raw `git diff src/logic/World.js WorldInput.js CombatResolver.js BuffSystem.js DamagePipeline.js BotController.js FeatureFlags.js` (empty)
  deviations.md               any new deviation, or "none"
```

**Forbidden token audit** — same as T7.5.

---

## WHEN DONE

1. Reply with REPORT.md PASS/FAIL table.
2. Reply with manifest.json file list.
3. Reply with deviations.md entries.
4. Reply with manual browser check steps.
5. STOP. Do not start T7.7.

---

## QUICK REFERENCE — Pitfalls

1. **`tai.js` LOC limit** — currently 241 lines. Adding new mechanics will exceed 250. Split into multiple files (tai.js + tai-s1.js + tai-s2.js + tai-s3.js, or tai.js + taiHelpers.js). **Do the split BEFORE going over 250**, not after.

2. **`applySectorToEnemies` return value** — T7.5 helper returns hitCount. Use it for Tai's healing-on-hit logic (e.g., `if (hits > 0)` for Tai passive heal condition).

3. **Claw's `lifestealRatio` per skill** — pass via `opts.lifestealRatio`. Default in passive is 0.9. Explicit values in Constants per skill (ATK 0.9, empAtk 0.9, S2 0.7, S3 1.0).

4. **Claw's emp ATK lifesteal** — emp ATK is triggered by `customBag.hasEmpoweredAtk = true`. The damage call in `abyss_emp_atk` must pass `lifestealRatio: 0.9`. If forgot → emp ATK heals at default (0.9) — same value. Fine.

5. **Tai passive regen timing** — `taiRegenTimer` increments every tick when hp < 50%. At 60 → heal 40, reset to 0. If hp rises above 50% before 60, timer resets. Verify this in tests.

6. **Tai flame counter** — starts at 0. Gains from: ATK hit (+2), S1 channel tick (+2), S1 end (+10), S2 moving hit (+15), S3 range tick (+10). Consumed (set to 0) by S2 stationary. Verify.

7. **Tai S1 double-cast** — first press starts channel, second press during channel ends it early. Need to handle both cases. `taiS1Phase === 1` → start; `taiS1Phase === 2` → early end. **Not "press again to cancel" — it's "press again to fire the stun-damage".**

8. **Tai S1 self-slow** — during channel, apply a buff with `speedMult: 0.0001` (near-root). Remove on end. Or just set `fighter.status.groundedTicks`? No — grounded is for enemies. Use `applyBuff(fighter, { id: 'tai_s1_slow', durationTicks: 180, speedMult: 0.0001 }, world)`.

9. **Tai S2 moving vs stationary** — check `fighter.isMoving` at cast time (per `castSkill`). Moving → spawn moving projectile (450/60 speed). Stationary → consume flame, spawn stationary projectile (300/60). The projectile itself is always the same visual — the difference is speed + what happens on hit.

10. **Tai S2 zone damage from flame** — `flame × 0.8` snapshot at cast time. Store as `z.customBag.flameSnapshot` or pass `tickDamage: flame * 0.8` in the zone spec. The `flame` value might be 0 (never gained) → zone damage 0. Zone still spawns (visual effect), just no damage.

11. **Tai S3 — the big one** — untargetable via `status.untargetableTicks = 192`. During dodge: `speedMult: 4.0` buff. Every 30t: 80 damage in 120 range. After: `attackMult: 1.2` buff for 480t, S1 + S2 cooldown refresh (set to 0).

12. **Tai S3 timing** — could implement via:
    - **A)** `scheduledActions` on cast: push 6 tick actions + 1 end action (simpler)
    - **B)** `onTick` checks `customBag.s3DodgeTicks > 0` and handles timing (more flexible)
    
    Recommend B (matches existing Tai S3 pattern).

13. **`customBag.ultActiveTicks` vs new name** — old Tai used `ultActiveTicks` for renderer. If new S3 sets `ultActiveTicks`, old renderer draws flame shield + dragon (WRONG visual). Use a new name like `s3DodgeTicks` OR `s3ActiveTicks` to avoid old renderer drawing. **Deleting old renderer code is deferred — just don't set `ultActiveTicks`.**

14. **Renderer untargetable alpha** — in `_renderFighters`, `ctx.globalAlpha = baseAlpha * untargetableAlpha`. `baseAlpha = koTicks > 0 ? koTicks/39 : 1`. `untargetableAlpha = status.untargetableTicks > 0 ? 0.4 : 1`. Combined.

15. **`applyHeal` cap** — heals return actual healed amount (capped at maxHp). Lifesteal tests should verify cap when hp = maxHp.

16. **Test count** — no fixed number required. Just ensure all pass. Estimate ~128.

17. **`HeroRegistry.js` descriptions** — only update `description` and `skills[].desc` text for both heroes. Keep `stats` fields (maxHp, moveSpeed, atkCooldown) synced with Constants.js. If skip, note in deviations.

18. **Don't break T4.6 tests** — `tests/t7_6_passive_hooks.test.js` is new; the old `tests/t4_6_balance.test.js` gets deleted. Verify no other test imports from it or relies on its assertions.

19. **Claw ATK damage 130 vs stat atk 95** — from Martin's dump `atk: 95` but user's description "atk -130, heal 117 (90%)". Use 130 for actual damage. The `atk` stat field isn't used in damage computation in our codebase — only `atk.damage` in Constants. Just verify the tests assert 130.

20. **Tai S1 shield duration** — 150 shield buff expires when channel ends (180t). Use `applyBuff(fighter, { id: 'tai_s1_shield', durationTicks: 180, shield: 150 }, world)`. Shield auto-removed on expiry via existing BuffSystem logic.