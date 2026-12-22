# T4.6 Deviations

## Def forwarding chain (Gemini-flagged)

ABYSS_CLAW_SPEC and TAI_SPEC store hero base stats at top level (maxHp, radius, etc). Hero files `stats: {...}` map those fields. `physicalDef: 0, specialDef: 0` added to both specs' top level in Constants.js and forwarded into `hero.stats` in abyssClaw.js / tai.js. `Fighter.js` reads `hero.stats.physicalDef ?? 0` (verified — lines 56-59).

## COMBAT_DESIGN.md prior truncation restored

Before T4.6, docs/COMBAT_DESIGN.md was truncated at §6.6 (261 lines) — §7–§14 were missing from the T4.5 paste (paste size cutoff). Restored §7–§14 in a separate command, then applied the T4.6 patches (§11 status update at line 138; §14 v1.2 changelog at line 163).

## No runtime in chat

All EVIDENCE files generated locally. Tests=55.
