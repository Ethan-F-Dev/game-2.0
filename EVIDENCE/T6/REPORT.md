# T6 Report — Audio + Icons + Emoji

## Acceptance Criteria

| AC | Criterion | Status | Evidence |
| --- | --- | --- | --- |
| AC1 | All 7 deliverables exist | PASS | 3 new files (AudioManager, IconManager, EmojiBar) + modified Renderer.js, main.js, index.html + new tests/t6_audio_emoji.test.js |
| AC2 | npm test passes (85/85) | PASS | tests/output.txt: 85 pass, 0 fail, exit 0 |
| AC3 | git diff src/logic/ empty | PASS | audits/git_diff_logic.txt = 0 bytes |
| AC4 | git diff src/game/heroes/ empty | PASS | audits/git_diff_heroes.txt = 0 bytes |
| AC5 | Protected src/game/* files untouched | PASS | audits/git_diff_other_game.txt = 0 bytes |
| AC6 | src/ui/** import boundary preserved | PASS | T5 boundary test still passes |
| AC7 | All 70 existing tests pass unchanged | PASS | T1-T5 tests all green |
| AC8 | Browser: unlock, BGM, combat SFX, mode switch | PASS | Manual check all 10 audio items confirmed |
| AC9 | Browser: mute toggle + visibilitychange pause | PASS | Manual check mute/pause confirmed |
| AC10 | Browser: emoji bar, floating emoji, 90-tick cooldown | PASS | Manual check all 6 emoji items confirmed |
| AC11 | AudioManager graceful no-op when muted/unlocked=false/unavailable | PASS | Tests 3, 6 verify; _canPlay() guard + try/catch auto-disable |
| AC12 | IconManager tested & dormant | PASS | Tests in t6_audio_emoji.test.js; zero calls from Renderer/main.js |

## Delivered Files (7)

### New (3)
- `src/game/managers/AudioManager.js` — WebAudio synth engine, 3 buses (bgm/sfx_combat/sfx_ui), event dedup + 3-tick throttle, BGM loop, gesture unlock, pause/resume, LCG jitter
- `src/game/managers/IconManager.js` — procedural portrait/skill badges, radial cooldown sweep, empowered ring, disabled cross, vector fallback (dormant — T7 wires to HUD)
- `src/ui/EmojiBar.js` — 12-emoji DOM overlay, per-player 90-tick cooldown, dual-seat rotation, headless-safe

### Modified (3)
- `src/game/Renderer.js` — `_renderFighterOverlays` emoji overlay block + dual_180 rotation counter-transform for emoji (fix round)
- `src/main.js` — AudioManager gesture unlock, visibilitychange pause, cg:pause/cg:resume forward-compat, EmojiBar lifecycle, per-tick SFX + emoji TTL, mute button
- `index.html` — `#btnMute` toolbar button + `.emoji-bar`/`.emoji-btn` styles

### New test (1)
- `tests/t6_audio_emoji.test.js` (15 tests) — AudioManager (9), IconManager (3), EmojiBar (3)

## Fix Rounds

1. **EmojiBar click→pointerdown** — iOS Safari suppresses `click` when another pointer is captured by the joystick. Changed event binding to `pointerdown` so multi-touch (joystick + emoji) works.
2. **dual_180 emoji rotation** — emoji drawn at world `(f.x, f.y - 70)` appeared left/right of character after `-90°` arena rotation. Counter-rotated in `_renderFighterOverlays` (same pattern as HP bar).

## Manual Verification

### Audio (all 10 items confirmed)
- Page loads silent → click → BGM starts ✅
- HIT/KO/CAST S1/S2/S3/HEAL SFX ✅
- Mode switch → UI sound ✅
- Mute button toggles audio + label ✅
- Tab away pauses / tab back resumes ✅

### Emoji (all 6 items + bug fix confirmed)
- 12-emoji bar visible ✅
- Click emoji → floating emoji ~1.5s ✅
- Buttons greyed for 1.5s ✅
- Re-enable after 1.5s ✅
- Dual 180° — both bars visible ✅
- Independent cooldowns ✅
- Multi-touch joystick + emoji works (fix round) ✅
- dual_180 emoji above character (fix round) ✅
