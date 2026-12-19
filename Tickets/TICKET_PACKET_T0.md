═══════════════════════════════════════════════════════════════
TICKET PACKET T0 — Campus MOBA V16 Rebuild
═══════════════════════════════════════════════════════════════

# ROLE
You are a senior engineer executing exactly one ticket (T0) in the Campus
MOBA V16 rebuild. You have no memory of prior work. Everything you need
is in this packet.

# HARD RULES
- Do not edit legacy/index.html. Record its SHA-256 in manifest.json.
- No external dependencies, no network calls.
- All output goes to docs/ and EVIDENCE/T0/.

# TICKET T0: Freeze & Extract

## Objective
Establish a safe, verifiable baseline for the rewrite. Freeze the current
demo as a read-only feel reference, extract every hardcoded constant into a
single source of truth, and open the deviation register.

## Inputs (upload these two files)
1. legacy_index.html  — the current single-file demo (V13 monolith)
2. v16_spec.docx or v16_spec.md — the V16 design guide

## Deliverables — create exactly these files

1. legacy/index.html
   - Byte-identical copy of the uploaded demo. Do not modify.

2. docs/FEEL_SPEC.md
   A single table with columns:
     | Constant | Demo value | V16 value | Chosen | Rationale |
   Must cover, for BOTH abyss_claw and tai:
   - stats (maxHp, moveSpeed, radius)
   - cooldown per skill (atk, s1, s2, s3)
   - damage per hit (all hits, all skills)
   - windup / active / recovery timing per skill
   - dash distance, duration, arcZHeight per skill
   - sector range, arcDeg per skill
   - projectile speed, radius, life per projectile
   - zone radius, life, tick interval, pull speed per zone
   - hitbox coreBypassDist (48)
   - zHeight evasion threshold (0.4)
   - ult dragon orbit radius, hit cooldown, tick damage (tai)
   - passive heal amount, interval (tai)
   - animDuration per animState per hero

   Include an "OVERRIDE" section at the bottom listing every demo-vs-V16
   conflict, with the chosen value and a one-line reason.
   The known conflicts to include (from manager review):
   - ATK cooldown: demo 0.42s vs V16 20 ticks → V16 wins
   - S1 cooldown: demo 4.2s vs V16 216 ticks → V16 wins
   - S2 cooldown: demo 5.0s vs V16 312 ticks → V16 wins
   - S3 cooldown: 8.5s vs 510 ticks → match
   - S3 damage: demo 400/400/400 vs V16 280/310/460 → V16 wins,
     FLAG AS FEEL CHANGE (see Open Decision D1)
   - S3 hit timing: demo 0.26/0.72/1.18s vs V16 ticks 14/26/39
     → V16 wins, FLAG AS FEEL CHANGE
   - S3 arcZHeight: demo 0.9 vs V16 1.0 → V16 wins
   - S2 arcZHeight: demo 0.78 vs V16 0.75 → V16 wins
   - S2 hit timing: demo 0.20/0.34/0.48s vs V16 ticks 11/18/25
     → V16 wins, minor feel change
   - Field naming: demo fighter.angle / fighter.cd.* vs
     V16 fighter.facingAngle / fighter.cooldowns.* → V16 wins

3. docs/V16_DEVIATION_REGISTER.md
   Numbered list of every place the demo (Index.html) deviates from V16.
   Each entry: ID, severity (Critical/High/Medium/Low), one-line
   description, file + line evidence from the demo, V16 section violated.
   Must include at minimum the manager's B1–B25 list (reproduced in
   manager notes you will receive), plus any new findings.
   Format:
     | B1 | Critical | Sim reads DOM inside stepBotAI | line NNN | §2.1 |

4. docs/PROJECT_STATE.md
   Initial project state file. Format:
     # Campus MOBA — Project State
     Last updated: T0 — <UTC date>
     ## Current Phase
     Phase 0 (per docs/PHASE_ROADMAP.md) — baseline
     ## Completed Tickets
     - [x] T0 — Freeze & Extract — EVIDENCE/T0/
     ## File Inventory
     (list every file that exists)
     ## Open Decisions (blocking)
     - D1: S3 damage/timing — demo vs V16. Owner: user. Status: OPEN.
     - D2: V16 Master AI Prompt body not yet supplied. Blocks T1.
     - D3: V16 7-Phase Roadmap not yet supplied. Blocks phase labels.
     - D4: V16 campus-moba/ directory tree not yet supplied. Blocks T1.
     - D5: V16 Developer Mode spec not yet supplied. Blocks T5.
     ## Known Deviations
     See docs/V16_DEVIATION_REGISTER.md
     ## Next Ticket
     T1 — Deterministic Core — BLOCKED on D2/D3/D4

5. docs/PHASE_ROADMAP.md
   Placeholder noting "V16 roadmap pending; ticket phases labeled
   provisionally T0–T7 until V16 roadmap is supplied."

6. EVIDENCE/T0/  (see Evidence Package below)

## Acceptance Criteria
- AC1: legacy/index.html SHA-256 recorded in manifest.json and matches
  the uploaded file.
- AC2: docs/FEEL_SPEC.md contains every constant in the Deliverables list
  for both heroes, plus the OVERRIDE section with all 10 conflicts above.
- AC3: docs/V16_DEVIATION_REGISTER.md has ≥ 25 numbered entries, each
  with ID, severity, description, evidence, V16 section.
- AC4: docs/PROJECT_STATE.md has all 5 open decisions D1–D5.
- AC5: docs/PHASE_ROADMAP.md exists with the placeholder text.
- AC6: EVIDENCE/T0/ contains all six required files.
- AC7: grep for "Math.random" and "document." in FEEL_SPEC.md returns 0
  (the spec should describe numbers, not code).

## Out of Scope
- Do not write any file under src/.
- Do not write any tests.
- Do not modify legacy/index.html.
- Do not attempt to reconcile D1 (S3) — record it as OPEN for the user.

## Evidence Package
EVIDENCE/T0/
  manifest.json          { ticket:"T0", date_utc, files:[{path,sha256,loc}],
                           commands_run:[...] }
  REPORT.md              PASS/FAIL table for AC1–AC7
  audits/forbidden_tokens.txt   grep -n "Math.random\|document\.\|Date.now\|performance.now" docs/FEEL_SPEC.md
                                 (expected: empty)
  audits/loc.txt         wc -l on all created docs/
  tests/output.txt       "N/A — T0 has no executable tests"
  deviations.md          "none — this ticket creates the register; see
                          docs/V16_DEVIATION_REGISTER.md"

# WHEN DONE
1. Reply with the REPORT.md PASS/FAIL table.
2. Reply with the manifest.json file list.
3. STOP. Do not start T1.

═══════════════════════════════════════════════════════════════
