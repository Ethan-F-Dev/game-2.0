# T5 Report — Mobile Controls + Same-Device 1v1

## Acceptance Criteria

| AC | Criterion | Status | Evidence |
| --- | --- | --- | --- |
| AC1 | All 8 deliverables exist | PASS | 4 new src/ui/*.js + modified Renderer.js + main.js + index.html + new tests/t5_ui.test.js |
| AC2 | npm test passes (70/70) | PASS | tests/output.txt: 70 pass, 0 fail, exit 0 |
| AC3 | git diff src/logic/ empty | PASS | audits/git_diff_logic.txt = 0 bytes |
| AC4 | git diff src/game/heroes/ empty | PASS | audits/git_diff_heroes.txt = 0 bytes |
| AC5 | VfxManager/BackgroundManager/ViewportSync/AnimationController unchanged | PASS | audits/git_diff_other_game.txt = 0 bytes |
| AC6 | src/ui/** import boundary | PASS | Test "src/ui/** respects import boundary" passes |
| AC7 | All 55 existing tests pass unchanged | PASS | T1-T4.6 tests all green |
| AC8 | bot_1v1 default, keyboard+mouse works | PASS | Manual browser check — WASD/mouse/J/Q/E/Space work, bot resumes |
| AC9 | dual_180 HP bars { p1: 'up', p2: 'down' } (then rotated) | PASS | Test "computeHpBarDirections for DUAL_180"; manual check — P1 bar above P1, P2 bar below P2 |
| AC10 | (was dual_90 HP bars) — REMOVED per user feedback | N/A | DUAL_90 mode removed (Issue 5) |
| AC11 | Touch controls on touch devices, hidden on desktop | PASS | Manual iPad emulation — joystick + buttons visible; desktop — hidden |
| AC12 | Browser manual — mode switch reset, 2P controls, HP bars, iPad rotation | PASS | All manual checks confirmed |

## Delivered Files (8)

### New (4)
- `src/ui/InputState.js` (~40 LOC) — pure per-player input state, no DOM
- `src/ui/LayoutManager.js` (~49 LOC) — mode defs, HP bar direction, spawn positions, control layout, arena rotation
- `src/ui/TouchControls.js` (~183 LOC) — virtual joystick + 1 big ATK + 3 small S1/S2/S3 in arc
- `src/ui/ModeSelector.js` (~67 LOC) — Bot 1v1 / 2P 180° toggle

### Modified (3)
- `src/game/Renderer.js` (~316 LOC) — arena rotation in render(); hp bar direction per option; hp bar counter-rotation in rotated arena
- `src/main.js` (~341 LOC) — mode selector wiring, touch controls, dual input routing, event x/y injection, gesture prevention, screen↔world transform for rotated arena
- `index.html` (~162 LOC) — portrait-arena CSS, touch-action CSS, mode selector + touch containers

### New test file (1)
- `tests/t5_ui.test.js` (15 tests)

## Issues Fixed in FIX Round

All 5 manual-check issues resolved:

| Issue | Fix |
|---|---|
| VFX at arena center | Option B — main.js injects x/y into HIT/HEAL/STATUS_* events before VfxManager consumes |
| iPad double-tap zoom | gesturestart/change/end + dblclick preventDefault + CSS touch-action: manipulation |
| Button layout | 80px ATK at corner + 48px S1/S2/S3 in arc (matches MOBA UX) |
| Vertical arena in dual_180 | -90° rotation in Renderer + portrait-arena CSS + HP bar counter-rotation + screen↔world movement mapping |
| Drop DUAL_90 | Removed from all modes/layout/tests; only bot_1v1 + dual_180 remain |

## Accepted Minor Deferred Items

- Tai passive heal UX — only visible in bot 1v1 (no enemy to hit in dual_180 start); accepted for now, will revisit in hero rework
- HUD p2 box + clock vibrate on iPad; p2 box invisible on desktop in 180 — user accepts; log for T7 menu/UI ticket
- `src/game/Renderer.js:43` comment mentions ±90° — cosmetic only, no code
