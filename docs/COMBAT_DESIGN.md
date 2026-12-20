# Combat Design Framework v1.0

**Version:** 1.0  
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

| Status | Effect | Counter | Preferred by |
| :--- | :--- | :--- | :--- |
| **Stun** | Cannot move or act | None (wait it out) | Tank, Bruiser |
| **Root** | Cannot move, CAN act | Cleanse, movement skills | Tank, Mage |
| **Silence** | Cannot cast skills, CAN move | None | Assassin, Mage |
| **Slow** | Reduced move speed (X%) | Sprint, dash | Mage, Marksman |
| **Knockback** | Forced position change | None | Tank, Bruiser |
| **Knockup** | Airborne + Z-height | None | Assassin, Tank |
| **Shield** | Absorbs damage (X HP) | Damage through it | Support, Tank |
| **Damage Buff** | +X% next hit | None | Bruiser |
| **Damage Mitigation** | -X% incoming damage | None | Tank, Support |
| **Taunt** | Must attack caster | None | Tank |

---

## 7. Range Bands

Distance in logical units (arena is 1280×720, half-width 640):

| Band | Range | Example |
| :--- | :--- | :--- |
| Melee | 0-80 | Basic attacks (most heroes) |
| Short | 80-150 | Assassin slashes, short projects |
| Medium | 150-280 | Signature melee, short-range mages |
| Long | 280-400 | Most skillshots, mages |
| Very Long | 400+ | Sniper marksman, ultimate-range |

**Rule:** A hero's "comfort zone" is the range where their BEST skill hits. Combat happens at one hero's comfort zone or the other's — the one who wins the spacing game chooses where.

---

## 8. Whiff Punish Rule (The Most Important Rule)

**Every skill has 3 phases:**
1. **Windup** — you committed, no effect yet
2. **Active** — the hitbox fires
3. **Recovery** — you're doing the post-action animation, cannot act

**If the active phase misses**, you're in recovery — enemy punishes.

**Rule (hard, from T4+):** Whiff-punishable window = recovery + 4 ticks. During recovery, the fighter is **rooted** (cannot move). This is the single mechanic that separates skilled play from spamming.

**Example (post-T4 Assassin basic ATK):**
- windup: 6 ticks
- active: 1 tick
- recovery: 14 ticks (rooted)
- **Whiff punishable: 18 ticks (0.30s)**

An enemy standing just outside your ATK range who baits your ATK can hit you back for 18 ticks of free damage. **Spam becomes a losing strategy automatically.**

**Implementation note:** this requires the engine to support a "root during anim" flag. Not yet implemented in T1. Add in a future ticket (T4 prep or a dedicated "combat feel" ticket).

---

## 9. Combo / Sequencer Rules

**Rule:** Signature skills should ENABLE combos. Combos are 2+ skills landing in sequence for bonus damage.

**Rule:** Every hero's optimal combo is documented. It must be achievable in ≤ 2 seconds. Longer combos are uncompetitive in micro-indie matches.

**Example (post-T4 Assassin):** ATK (basic) → S1 (dash + empower) → ATK (empowered, +damage) → S2 (triple) → escape. Total window ~2.2s.

**Example (post-T4 Bruiser):** ATK → S1 (zone pull) → ATK (burn in zone) → S2 (dragon projectile).

---

## 10. Design Checklist (Per New Hero, From T4+)

When adding a hero, answer these BEFORE writing code:

### Basic info
- [ ] Archetype (Assassin/Bruiser/Tank/Mage/Marksman/Support)
- [ ] Comfort zone (logical units, min-max)
- [ ] Win condition (burst / sustain / zone / poke / all-in)
- [ ] Identity: what does this hero do that NO OTHER can?

### Kit
- [ ] ATK — cooldown ∈ [30, 45] ticks (HARD RULE)
- [ ] ATK — damage range (relative to other heroes of same archetype)
- [ ] S1 — signature 1: what does it enable?
- [ ] S2 — signature 2: what's the follow-up?
- [ ] S3 — ultimate: what's the win condition?
- [ ] Passive — sustain pattern (must be HIT-GATED for Bruisers, not passive-over-time)
- [ ] Combo — optimal sequence in ≤ 2 seconds
- [ ] Status preferred (max 3 from §6 vocabulary)

### Balance
- [ ] Matchup vs each existing hero (win / lose / even)
- [ ] Win rate target across 4+ hero roster: 45-55%
- [ ] At least 2 "outs" vs each archetype it's supposed to lose to

### Distinctness
- [ ] What makes this hero UNIQUE vs current roster?
- [ ] What playstyle does it enable that no existing hero does?
- [ ] What does it "check" (what meta does it counter)?

---

## 11. Application to Current Roster (T1 Heroes — Grandfathered)

### `abyss_claw` (Assassin) — T1 numbers, don't change
- **Archetype:** Assassin ✓
- **Comfort zone:** 80-140 ✓
- **Win condition:** Burst ✓
- **`atk.cooldownTicks: 20`** — ⚠️ below framework minimum (30-45). Grandfathered at T1. Balance pass in T4.5+.
- **Status:** Fluorescent mark (signature) — OK
- **Diagnosis:** kit shape correct; only atk cd too short.

### `tai` (Bruiser) — T1 numbers, don't change
- **Archetype:** Bruiser ✓
- **Comfort zone:** 90-170 ✓
- **Win condition:** Zone control + sustain ✓
- **`atk.cooldownTicks: 25`** — ⚠️ below framework minimum. Grandfathered at T1.
- **Passive: 32 HP / 96 ticks = 20 HP/s** — ⚠️ VIOLATES §4.2 rule ("sustain must be hit-gated"). Grandfathered at T1. Balance pass in T4.5+.
- **Status:** Zone DoT, flame shield mitigation — good identity
- **Diagnosis:** kit shape correct; passive heal and atk cd too strong.

### Framework Violation Summary (Both Heroes, T1)

| Hero | Constant | Current | Framework requires | Action |
| :--- | :--- | :--- | :--- | :--- |
| `abyss_claw` | `atk.cooldownTicks` | 20 | 30-45 | T4.5 balance pass |
| `tai` | `atk.cooldownTicks` | 25 | 30-45 | T4.5 balance pass |
| `tai` | `passive.healAmount / interval` | 32 / 96 | hit-gated | T4.5 balance pass |

**Do NOT change T1 tests now.** These are documented as known framework violations. Balance pass ticket (T4.5) will fix them with new test assertions.

### Why the Game Is Still Good at T1 Despite Violations
The framework's *principles* apply to matchups, spacing, and combos. Even with short ATK cooldowns, the current heroes have:
- Different archetypes (Assassin vs Bruiser)
- Different win conditions (burst vs sustain+zone)
- Different status usage (mark vs zone DoT)
- Different ultimate patterns (single-target burst vs self-buff AoE)

The framework is not retroactively a "bug fix" — it's a **guidance document for all heroes from T4 forward**. The T1 heroes are the foundation; the T4+ heroes will expose the framework's depth.

---

## 12. Implementation Notes for Engineers

- All constants in `src/logic/Constants.js`
- Each new hero adds a file to `src/logic/roster/<hero_id>.js`
- Every hero's `ai` metadata includes intent + range conditions (established in T2 — `BotController` relies on this)
- Design checklists (§10) become test assertions in `tests/hero_<id>.test.js`
- Whiff-punish rule (§8) requires engine support — add in a future ticket

---

## 13. Open Design Questions (Future Decisions)

- [ ] Energy/mana resource? (Adds depth; complicates UI)
- [ ] "Safe" vs "committed" ATK variants? (Adds skill; more code)
- [ ] 2v2 comp synergy (tank + marksman vs assassin + mage)? (Needs 6+ roster)
- [ ] Macro objective for 2v2 (bell orb, tower)? (Out of scope for micro-indie)
- [ ] Cooldown warm-up (start cold)? (May feel bad in 2-min matches)
- [ ] Ranged auto-attack vs melee auto-attack distinction? (Design choice per hero)

---

## 14. Framework Change Log

- **v1.0** — Initial framework post T1. Addresses "just spam" feedback. Applies to T4+ heroes. T1 heroes grandfathered; balance pass in T4.5.
