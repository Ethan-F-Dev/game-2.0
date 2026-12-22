cat >> docs/COMBAT_DESIGN.md <<'EOF'

---

## 7. Range Bands

Distance in logical units (arena is 1280×720, half-width 640):

| Band | Range | Example |
| --- | --- | --- |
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
| --- | --- | --- | --- | --- |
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

**T4.6 status update:** the 3 framework violations above are now fixed — abyss_claw atk cd = 32, tai atk cd = 36, tai passive heal now hit-gated (32 HP on ATK landing). Def values remain 0 for both heroes; will be tuned in a future balance pass after a 3rd hero exists.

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

- **v1.2** (T4.6) — Balance pass + type assignments applied. `abyss_claw.atk.cooldownTicks` 20→32, `tai.atk.cooldownTicks` 25→36 (both in §3 framework range [30, 45]). `tai` passive hit-gated: 32 HP healed on ATK landing only (no more passive over-time sustain — §4.2 rule satisfied). Damage/attack type assignments: abyss_claw atk/empAtk/s2 = physical+melee, abyss_claw s3 = special+melee (chi-infused uppercut finisher); tai atk = physical+melee, tai s1.zone / s2.stationaryZone / s3 = special+melee, tai s2.projectile = special+ranged. Defence values remain 0 (deferred — will tune when 3rd hero provides balance reference).
- **v1.1** (T4.5) — Combat Systems 2.0. Added: damage types (physical/special), attack types (melee/ranged), defence stats (LoL-style diminishing returns), superarmor (`ccImmune`), purification (`debuffImmune`), typed shields, conditional shields (`maxDamagePerHit`), attack-type filter shields, shield precedence rules, permanent buffs (`durationTicks: Infinity`), buff categories (buff/debuff/control), cleanse API. §6 expanded; §6.5 Combat System Reference added.
- **v1.0** — Initial framework post T1. Addresses "just spam" feedback. Applies to T4+ heroes. T1 heroes grandfathered; balance pass in T4.5.
EOF