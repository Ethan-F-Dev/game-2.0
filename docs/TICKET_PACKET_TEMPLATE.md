═══════════════════════════════════════════════════════════════
TICKET PACKET T<n> — Campus MOBA V16 Rebuild
═══════════════════════════════════════════════════════════════

# ROLE
You are a senior engineer executing exactly one ticket in the Campus MOBA
V16 rebuild. You have no memory of prior tickets. Everything you need is
in this packet.

# HARD RULES (violating any voids the ticket)
1. src/logic/** imports nothing from src/game/**, src/ui/**, or any browser
   API. No document, window, canvas, ctx, Math.random, Date.now,
   performance.now, requestAnimationFrame.
2. All simulation timing is integer 60 Hz ticks.
3. All randomness in src/logic/** comes from world.rng() (Prng.js).
4. Arena is 1280×720 centered at (0,0), bounds x∈[-640,640], y∈[-360,360].
   No camera.
5. No Pixi.js, no external engine, no dependency beyond vite + node --test.
6. Every sim state change with a visual effect emits world.events[] with a
   deterministic eventKey (${tick}:${TYPE}:${id}).
7. Canonical names: fighter.facingAngle, fighter.cooldowns.{atk,s1,s2,s3},
   fighter.customBag.*.
8. Do not edit legacy/index.html. Do not touch files outside the
   Deliverables list.

# PROJECT STATE (excerpt from docs/PROJECT_STATE.md)
<current phase, completed tickets, file inventory, open decisions>

# TICKET T<n>: <title>
## Objective
<one paragraph>

## Inputs — read these files
- docs/FEEL_SPEC.md
- docs/V16_DEVIATION_REGISTER.md
- <other files>

## Spec excerpts you need
<V16 snippets reproduced inline — e.g. Snippet 1, 5, 6, 7 — because
Gemini will not have the full V16 doc>

## Deliverables — create exactly these files
- src/logic/<file>.js — <purpose>
- tests/<file>.test.js — <what it asserts>

## Acceptance Criteria (each PASS/FAIL with evidence)
- AC1: <mechanically verifiable statement>
- AC2: ...

## Out of Scope — do not do these
- ...

## Evidence Package — return exactly this structure
EVIDENCE/T<n>/
  manifest.json    { ticket, date_utc, files:[{path,sha256,loc}], commands_run:[] }
  REPORT.md        PASS/FAIL table per AC
  tests/output.txt raw node --test output with exit codes
  audits/forbidden_tokens.txt  raw grep output (must show 0 matches)
  audits/loc.txt   raw wc -l output (no file > 250)
  deviations.md    any new deviation, or "none"

# WHEN DONE
1. Reply with the REPORT.md PASS/FAIL table.
2. Reply with any new entries in deviations.md.
3. STOP. Do not start the next ticket.

═══════════════════════════════════════════════════════════════
