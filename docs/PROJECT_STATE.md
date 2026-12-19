# Campus MOBA — Project State

Last updated: T0 — 2026-12-19

## Current Phase
Phase 0 (per docs/PHASE_ROADMAP.md) — baseline

## Completed Tickets
- [x] T0 — Freeze & Extract — EVIDENCE/T0/

## File Inventory
- `legacy/index.html` (byte-identical frozen copy of `legacy_Index.html`; SHA-256 `6cc7c99028685687fb7accaa1b6b26ba2bc3010c4c37703a0eb4b7486eb91dfb`)
- `docs/FEEL_SPEC.md`
- `docs/V16_DEVIATION_REGISTER.md`
- `docs/PROJECT_STATE.md`
- `docs/PHASE_ROADMAP.md`
- `EVIDENCE/T0/manifest.json`
- `EVIDENCE/T0/REPORT.md`
- `EVIDENCE/T0/audits/forbidden_tokens.txt`
- `EVIDENCE/T0/audits/loc.txt`
- `EVIDENCE/T0/tests/output.txt`
- `EVIDENCE/T0/deviations.md`

## Open Decisions (blocking)
- D1: S3 damage/timing — demo (`400/400/400`, `0.26/0.72/1.18s`, `1.55s` stun hit 1) vs V16 (`280/310/460`, ticks `14/26/39`, `27 ticks` stun hit 3). Owner: user. Status: OPEN.
- D2: V16 Master AI Prompt body not yet supplied. Blocks T1. *(Note: `v16_spec.docx` §3.3 supplied in T0 upload — pending manager confirmation to mark CLOSED.)*
- D3: V16 7-Phase Roadmap not yet supplied. Blocks phase labels. *(Note: `v16_spec.docx` §6 supplied in T0 upload — pending manager confirmation to mark CLOSED and replace `docs/PHASE_ROADMAP.md` placeholder.)*
- D4: V16 `campus-moba/` directory tree not yet supplied. Blocks T1. *(Note: `v16_spec.docx` §4 supplied in T0 upload — pending manager confirmation to mark CLOSED.)*
- D5: V16 Developer Mode spec not yet supplied. Blocks T5. *(Note: `v16_spec.docx` §5 supplied in T0 upload — pending manager confirmation to mark CLOSED.)*

## Known Deviations
See `docs/V16_DEVIATION_REGISTER.md`

## Next Ticket
T1 — Deterministic Core — BLOCKED on D2/D3/D4 (awaiting manager sign-off on `v16_spec.docx` sections and user resolution on D1)
