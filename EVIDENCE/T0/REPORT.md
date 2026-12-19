# T0 Report — Campus MOBA V16 Rebuild

## Acceptance Criteria

| Criterion | Status | Evidence |
| --- | --- | --- |
| **AC1** | **PASS** | `legacy/index.html` on disk, SHA-256 `6cc7c99028685687fb7accaa1b6b26ba2bc3010c4c37703a0eb4b7486eb91dfb`, 114,144 bytes, 2,737 LOC, byte-identical to input `legacy_Index.html`. |
| **AC2** | **PASS** | `docs/FEEL_SPEC.md` (141 lines) — every required constant for both `abyss_claw` and `tai`, plus OVERRIDE section with all conflicts. `tai.atk.cooldown` reverted to `25 ticks` (demo value) per manager ruling. |
| **AC3** | **PASS** | `docs/V16_DEVIATION_REGISTER.md` (34 lines) — 28 numbered entries B1–B28, each with ID, severity, description, evidence lines, V16 section. |
| **AC4** | **PASS** | `docs/PROJECT_STATE.md` (35 lines) — D1–D5 all present and closed. |
| **AC5** | **PASS** | `docs/PHASE_ROADMAP.md` (3 lines) — placeholder present. |
| **AC6** | **PASS** | All 11 required files on disk: legacy/index.html, docs/ (4 files), EVIDENCE/T0/ (manifest.json, REPORT.md, audits/forbidden_tokens.txt, audits/loc.txt, tests/output.txt, deviations.md). |
| **AC7** | **PASS** | `audits/forbidden_tokens.txt` is empty — 0 matches for `Math.random\|document\.\|Date.now\|performance.now` in `docs/FEEL_SPEC.md`. |

## Decision Closure

- D1: S3 adopts V16 blueprint — damage 280/310/460 at ticks 14/26/39, stun 27 ticks on hit 3, knockup 0.72 on hit 3. CLOSED.
- D2: Master AI Prompt — verified present in v16_spec.docx. CLOSED.
- D3: 7-Phase Roadmap — verified present in v16_spec.docx. CLOSED.
- D4: campus-moba/ directory tree — verified present in v16_spec.docx. CLOSED.
- D5: Developer Mode spec — verified present in v16_spec.docx. CLOSED.
