# T7 Report — Page Foundation + Main Page + Animated Background

## Acceptance Criteria

| AC | Criterion | Status | Evidence |
| --- | --- | --- | --- |
| AC1 | All 10 deliverables exist (8 new + 2 modified) | PASS | docs/PROJECT_PLAN.md, src/ui/{FeatureFlags,ThemeConfig,PageManager}.js, src/demo/{BackgroundLoop,BackgroundDemo}.js, src/ui/pages/MainPage.js, tests/t7_page_manager.test.js, src/main.js, index.html |
| AC2 | npm test passes (103/103) | PASS | tests/output.txt: 103 pass, 0 fail, exit 0 |
| AC3 | git diff src/logic/ empty | PASS | audits/git_diff_logic.txt = 0 bytes |
| AC4 | git diff src/game/ empty | PASS | audits/git_diff_game.txt = 0 bytes |
| AC5 | All 85 existing tests pass unchanged | PASS | T1-T6 tests all green (85 + 18 new T7 = 103) |
| AC6 | src/ui/** import boundary preserved | PASS | T5 boundary test still passes; T7 files import zero logic/game modules |
| AC7 | src/demo/** uses only logic + game + canvas/DOM | PASS | BackgroundLoop imports World + BotController; BackgroundDemo imports BackgroundLoop + Renderer/AnimationController/BackgroundManager/VfxManager |
| AC8 | Main page default, 35% bg, neon 2.0, demo subtitle, 3 buttons | PASS | Manual check confirmed |
| AC9 | Menu nav: bot→bot_1v1, dual→dual_180, back→main | PASS | Manual check confirmed |
| AC10 | Background demo pauses on game page, resumes on main | PASS | Manual check confirmed |
| AC11 | Returning from game shows live background animation | PASS | Manual check confirmed |
| AC12 | Editing ThemeConfig updates main page after reload | PASS | Manual check: THEME.title.main changed → title updated on reload |

## Delivered Files (10)

### New (8)
- `docs/PROJECT_PLAN.md` — Firebase decision + full roadmap + character art storage strategy
- `src/ui/FeatureFlags.js` — USE_CLOUD, USE_CRAZYGAMES, USE_LEADERBOARD, USE_STORY_MODE (all false)
- `src/ui/ThemeConfig.js` — THEME.title, THEME.background, THEME.menu
- `src/ui/PageManager.js` — pure-logic page state machine (register, goTo, back, history)
- `src/demo/BackgroundLoop.js` — isolated bot-vs-bot World + 2 BotControllers, restart-on-finish
- `src/demo/BackgroundDemo.js` — canvas wrapper with FixedViewport (intrinsic canvas, CSS cover)
- `src/ui/pages/MainPage.js` — DOM builder from THEME
- `tests/t7_page_manager.test.js` — 18 tests (11 PageManager, 1 FeatureFlags, 3 ThemeConfig, 3 BackgroundLoop)

### Modified (2)
- `src/main.js` — PageManager wiring, BackgroundDemo lifecycle, page-based flow, game page onEnter/onExit, btnBackToMenu, background opacity/size from THEME, keydown guard
- `index.html` — page-based structure (pageMain/pageGame), neon title CSS, menu button CSS, removed modeSelectorRoot

## Fix Round (post-manual-check)

**Issue 1 — Background animation blurry + abrupt loop**

- **Blurriness:** `#bgDemoCanvas` intrinsic 480×270 was upscaled 4× to 1080p via CSS `object-fit: cover`. Fixed by bumping `THEME.background.canvasSize` to `{ w: 1280, h: 720 }` — matches logical arena, no upscale on 1080p.
- **Abrupt loop:** added fade-out → reset → fade-in phases in `BackgroundDemo`. After match-end hold, canvas fades to black over 30 ticks (0.5s), then resets, then fades back in over 30 ticks. No visible jump.

**Issue 2 — "Main page looks AI"** — NOT fixed per user ("no need to fix").

## Manual Verification (user-confirmed)

- Main page loads by default — background animates at 35% opacity ✅
- Title `巔峰對決 2.0` with neon flicker ✅
- `demo` subtitle on own line ✅
- 3 buttons — online disabled + bot + dual ✅
- Disabled button does nothing ✅
- Tab+Space on menu doesn't trigger s3 ✅
- `🤖 AI 對戰` → game page, bot_1v1, background paused ✅
- `👥 雙人同機` → game page, dual_180, portrait arena ✅
- `← 主頁` → back to main, background resumes ✅
- No stale touch controls / emoji bar after exit ✅
- ThemeConfig edit test — title updates after reload ✅
- Background now crisp (canvasSize bump) ✅
- Fade out → reset → fade in on match-end ✅

## Deferred

- Main page visual polish ("looks AI") — user accepts
- Background at 1280×720 CPU usage — if too heavy on mobile, drop to 960×540 in ThemeConfig
