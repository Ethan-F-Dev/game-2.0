# T3 Report — Presentation Layer

## Acceptance Criteria

| AC | Status | Evidence |
| --- | --- | --- |
| AC1 — All 10 deliverables exist at paths | PASS (amended) | 11 files delivered. `vite.config.js` missing from Gemini output — user added manually (3 lines, `base: './'`). See deviations. |
| AC2 — `npm test` passes | PASS | 31/31 pass, exit 0 (21 T1 + 6 T2 + 4 T3) |
| AC3 — Zero forbidden tokens in src/logic/** | PASS | `audits/forbidden_tokens.txt` empty |
| AC4 — No file > 250 LOC in src/logic/** | PASS | max 241 (tai.js); 2068 total — unchanged from T2 |
| AC5 — `npm run dev` starts vite, arena visible | PASS | User manual check: arena floor, grid, purple border, center ring, HP bars all render |
| AC6 — Resize window → uniform scaling + letterbox | PASS | User manual check at multiple aspect ratios |
| AC7 — Keyboard input works | PASS | WASD moves P1; mouse aims; J/F/Q/G/E/H/Space/R cast; damage popups on hit |
| AC8 — Bot P2 fights | PASS | Bot moves, casts skills, visible combat |
| AC9 — ViewportSync + VfxManager tests pass | PASS | 4 new T3 tests — all green |
| AC10 — `src/logic/**` unmodified from T2 | PASS | `audits/git_diff_logic.txt` empty |

## Delivered Files (11)

### Config (3)
- `package.json` (18 LOC) — added vite devDependency + dev/build/preview scripts
- `index.html` (172 LOC) — canvas + HUD overlay + toolbar
- `vite.config.js` (2 LOC) — `base: './'` (added manually by user; missing from Gemini)

### Presentation (7)
- `src/game/ViewportSync.js` (41 LOC) — V16 §2.10 verbatim, no dprOverride param
- `src/game/AnimationController.js` (72 LOC) — phaseT from simTimeMs, `getPose()` API
- `src/game/BackgroundManager.js` (173 LOC) — arena floor + grid + scars + fade
- `src/game/VfxManager.js` (505 LOC) — event-driven VFX, processedKeys dedup
- `src/game/StubHeroRenderer.js` (187 LOC) — placeholder circles (T4 replaces)
- `src/game/Renderer.js` (205 LOC) — state-driven draw orchestration
- `src/main.js` (235 LOC) — fixed 60 Hz accumulator loop, wire World + Bot + Renderer

### Tests (1)
- `tests/t3_presentation.test.js` (113 LOC, 4 tests)

## Manual Verification (user-confirmed)

| Item | Result |
|---|---|
| Arena visible (dark floor, grid, purple border, center ring) | YES |
| 2 circles — cyan (P1 tai) vs crimson (P2 abyss_claw) | YES |
| HP bars above fighters | YES |
| WASD / arrows move P1 | YES |
| Mouse aims — chevron rotates toward cursor | YES |
| J / F → basic attack + damage popup | YES |
| Q / G → S1 (tai zone; abyss_claw dash) | YES |
| E / H → S2 (tai dragon; abyss_claw leap) | YES |
| Space / R → S3 | YES (placeholder arc — expected T3 behavior) |
| Bot P2 moves and fights | YES |
| Resize window — scales + letterbox | YES |
| Match ends → banner shows winner | YES |

## Known Visual Gaps (expected from T3 stub layer, fixed in T4)

1. **Tai S3 ult shows no flame shield / orbiting dragon** — `StubHeroRenderer.js` reads `fighter.buffs.ultActiveTicks` but T1 stores in `fighter.customBag.ultActiveTicks`. T4 hero renderer reads correct path.
2. **Abyss_claw S1 emp-ATK doesn't show purple glow ring** — same wrong path (`buffds` vs `customBag`).
3. **Fluorescent marks not drawn on target** — stub reads `fighter.buffs.fluorescentMarkTicks` vs stored in `fighter.status`.
4. **`meteor_ring` VFX fires on Tai S3** — legacy has no expanding ring; shield is a body effect not a VFX event. T4 removes this branch and lets the hero renderer draw the shield.
5. **HP bar is drawn in StubHeroRenderer** — T5 (mobile layout) needs to control HP bar orientation per seat. T4 should move HP bar rendering into `Renderer.js`.

## Deviations (accepted at T3 close)

See `deviations.md`.

## Roadmap Update (post-T3)

T5 scope redefined to **Mobile Controls + Same-Device 1v1** (was: Audio + Icons + Emoji). Subsequent tickets shift:
- T4 → hero art (unchanged)
- T4.5 → balance pass (unchanged)
- **T5 → mobile controls** (new requirement)
- **T6 → audio (BGM + SFX) + icons + emoji** (was T5)
- **T7 → CrazyGames SDK + platform compliance** (was T6)
- **T8 → netcode (optional)** (was T7)

## Hard Rules Verification

- Zero forbidden tokens in `src/logic/**` ✅
- All logic files ≤ 250 LOC ✅
- `src/logic/**` untouched from T2 ✅
- No Pixi.js, no external rendering engine ✅
- `src/game/**` imports only `Constants.js` from logic ✅ (verified by T3 test 1)
- No `Date.now()` or `performance.now()` in `src/game/**` ✅ (verified by T3 test 1)
