# Combat Design Framework v1.1

**Version:** 1.1  
**Status:** Living document. Applies to all heroes created from T4 forward.  
**Reference games:** Honor of Kings, Brawl Stars, Street Fighter, League of Legends  
**Purpose:** Define the skill-expression layer that separates a real brawler from a button-masher.

---

## 1. Problem Statement

A brawler with 2 melee heroes and 20-tick cooldowns degenerates into "spam to win" for six mechanical reasons:

1. Basic ATK cooldown too short (20 ticks = 3 hits/second — no cost)
2. No movement lock during attack windup/recovery (no commitment)
3. No whiff-punish window (missing an attack has no consequence)
4. Both heroes in the same range band (no spacing game)
5. Tai's passive heal (20 HP/s) sustains through burst even if burst lands
6. 2-hero roster = 1 matchup = no archetype diversity, no RPS

This framework is the fix. Every hero added from T4 forward must follow it. `abyss_claw` and `tai` are grandfathered at T1 numbers (see §11).

---

## 2. The Five Dimensions of Skill

Every fight is decided by 5 variables. Skill = managing all 5.

### 2.1 Position (where you stand)
- Every hero has a **comfort zone** (range where best skill hits)
- Standing outside comfort zone = disadvantage
- "Footsies" — dancing at the edge of your range

### 2.2 Timing (when you commit)
- Every attack has windup → active → recovery
- Commit during enemy windup = trade
- Commit during enemy recovery = punish
- Commit when nothing is ready = waste

### 2.3 Cooldowns (what's available)
- Cooldowns are INFORMATION you track in your head
- "He used his escape 2s ago — now I all-in"
- "My ult isn't ready — I hold position"
- The mental model of "what's up on whose side" IS the strategic layer

### 2.4 Resource (what you've spent)
- HP is a resource (trade HP to gain position)
- Optional future: energy/mana/ammo
- Ultimate = big resource (spend once per fight)

### 2.5 Ult Economy (win condition)
- Every hero's ult = their win condition
- Whoever has ult up in a fight usually has advantage
- Baiting the enemy ult = win condition denial

---

## 3. Cooldown Tiers (Mandatory Structure)

Every hero kit has exactly 3 tiers:

| Tier | Cooldown | Commitment | Purpose |
| :--- | :--- | :--- | :--- |
| **Basic (Neutral)** | **30-45 ticks (0.5-0.75s)** | Low | Poke, chip, position-test |
| **Signature (S1, S2)** | 180-300 ticks (3-5s) | Medium | Utility, setup, escape, burst |
| **Ultimate (S3)** | 480-600 ticks (8-10s) | High | Win condition |

**Rule (hard):** Basic ATK cooldown must be 30-45 ticks. A 20-tick basic attack (3/s) is TOO SHORT for skilled play — the enemy gets no window to punish. When a new hero is added, its `atk.cooldownTicks` must land in `[30, 45]`.

**Example optimal combo (post-T4):** basic → basic → signature → basic → escape → re-engage.

---

## 4. Archetype System

Every hero gets ONE archetype. Kit follows the archetype's rules.

### 4.1 Assassin
- **Role:** Kill squishy targets fast
- **Strength:** Burst, mobility, surprise
- **Weakness:** Low HP, no sustained fights
- **Range:** Melee (60-140)
- **Signature tools:** Gap-close dash, combo-empowered burst, escape
- **Status preferred:** Silence, brief Stun
- **Matchup:** Beats Mage/Marksman. Loses to Tank. Neutral vs Bruiser.

### 4.2 Bruiser (Fighter)
- **Role:** Win the sustained fight
- **Strength:** Balanced damage + defense, sustain
- **Weakness:** No extreme reach; outlasted by tanks in long fights
- **Range:** Melee (80-170)
- **Signature tools:** Self-heal (HIT-GATED, not passive), area denial, one CC
- **Status preferred:** Slow, Knockback
- **Matchup:** Neutral vs most. Slight edge over Assassin. Loses to ranged poke.

**Rule (important):** Bruiser's sustain must be **hit-gated** — heal only on landing attacks. Passive healing over time creates "afk win" (Tai's current passive is the counter-example — see §11).

### 4.3 Tank
- **Role:** Absorb, disrupt, enable team
- **Strength:** HP, CC, damage mitigation
- **Weakness:** Low damage, can't solo kill
- **Range:** Melee (80-140)
- **Signature tools:** AoE CC, shield, damage reduction
- **Status preferred:** Stun (long), Root, Taunt
- **Matchup:** Beats Assassin. Loses to Mage. Beats Marksman.

### 4.4 Mage
- **Role:** Ranged damage, area control
- **Strength:** Range, AoE burst, zoning
- **Weakness:** Low HP, immobile
- **Range:** Medium-Long (250-400)
- **Signature tools:** Skillshots, AoE zones, teleport
- **Status preferred:** Slow, Root, AoE
- **Matchup:** Beats Tank (outrange). Loses to Assassin (gap close). Beats Bruiser.

### 4.5 Marksman
- **Role:** Sustained ranged damage
- **Strength:** Range, sustained DPS
- **Weakness:** Low HP, no escape, must stay away
- **Range:** Long (350-450)
- **Signature tools:** Line skillshots, reposition, slow
- **Status preferred:** Slow, Root
- **Matchup:** Beats Tank (outrange). Loses to Assassin (burst). Beats Bruiser.

### 4.6 Support
- **Role:** Enable team, heal, buff
- **Strength:** Utility, sustain, protection
- **Weakness:** Low damage, needs teammate (1v1 weak)
- **Range:** Varies
- **Signature tools:** Heal, shield, buff, CC
- **Status preferred:** Stun (short, frequent), Slow
- **Matchup:** N/A in 1v1 solo. Designed for 2v2.

---

## 5. Matchup Matrix (RPS at Archetype Level)

Reads as "Type A beats Type B" (~55-60% win-rate advantage — not hard counters):

| ↓ beats → | Assassin | Bruiser | Tank | Mage | Marksman | Support |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Assassin** | — | neutral | lose | **win** | **win** | win |
| **Bruiser** | neutral | — | neutral | lose | neutral | win |
| **Tank** | **win** | neutral | — | lose | **win** | win |
| **Mage** | lose | **win** | **win** | — | neutral | win |
| **Marksman** | lose | **win** | **win** | neutral | — | win |
| **Support** | lose | lose | lose | lose | lose | — |

**For a 2-hero roster:** RPS is incomplete. `abyss_claw` (Assassin) vs `tai` (Bruiser) = "Assassin vs Bruiser" — should be near-even. Roster diversity from 4+ heroes is what makes RPS actually work.

---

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