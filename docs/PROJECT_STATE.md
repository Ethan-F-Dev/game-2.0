# Campus MOBA — Project State

Last updated: T0 — 2026-12-19

## Current Phase
Phase 0 (per docs/PHASE_ROADMAP.md) — baseline

## Completed Tickets
- [x] T0 — Freeze & Extract — EVIDENCE/T0/

## File Inventory
- `legacy/index.html` (frozen copy; SHA-256 `6cc7c99028685687fb7accaa1b6b26ba2bc3010c4c37703a0eb4b7486eb91dfb`, 114,144 bytes, 2,737 lines)
- `docs/FEEL_SPEC.md` (141 lines)
- `docs/V16_DEVIATION_REGISTER.md` (34 lines)
- `docs/PROJECT_STATE.md` (this file)
- `docs/PHASE_ROADMAP.md` (3 lines)
- `EVIDENCE/T0/manifest.json`
- `EVIDENCE/T0/REPORT.md`
- `EVIDENCE/T0/audits/forbidden_tokens.txt` (empty; 0 matches)
- `EVIDENCE/T0/audits/loc.txt` (213 total lines)
- `EVIDENCE/T0/tests/output.txt`
- `EVIDENCE/T0/deviations.md`

## Decisions (all closed 2026-12-19)
- D1 — S3 adopts V16 blueprint: damage 280/310/460 at ticks 14/26/39, stun 27 ticks on hit 3, knockup 0.72 on hit 3. CLOSED.
- D2 — Master AI Prompt: verified present in v16_spec.docx §3.3. CLOSED.
- D3 — 7-Phase Roadmap: verified present in v16_spec.docx §6. CLOSED.
- D4 — campus-moba/ directory tree: verified present in v16_spec.docx §4. CLOSED.
- D5 — Developer Mode spec: verified present in v16_spec.docx §5. CLOSED.
- tai.atk.cooldown — kept at 25 ticks (0.42s, demo value); V16 does not specify Tai. CLOSED.

## Known Deviations
See `docs/V16_DEVIATION_REGISTER.md` (B1–B28)

## Next Ticket
T1 — Deterministic Core — UNBLOCKED. Awaiting packet.
