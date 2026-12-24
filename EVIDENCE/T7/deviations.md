# T7 Deviations

## Accepted at T7 close

1. **Test count 18 not 17** — packet said "17 tests / 102 total" but the test file defines 18 tests. Actual total: 85 + 18 = 103. My miscount, Gemini counted correctly.

2. **BackgroundDemo 30 ticks/s (0.5× slowmo)** — packet pitfall #14 mentioned 60 ticks/s. Kept at 30 for lighter CPU + calmer feel. `THEME.background.fps: 30`. Change to 60 if faster desired.

3. **BotController constructor `{ fighterId, difficulty }` ignored** — BotController reads only `{ reactionMaxTicks, getHeroDef }`. Kept same pattern as existing main.js — behavior unaffected.

4. **Event x/y injection in BackgroundDemo** — same helper as T6 main.js. Popups/bursts spawn at fighters, not center.

5. **Defensive guards (DEV-T7-5)** — RAF cancelAnimationFrame tracking, keydown guard `pageManager.current !== 'game'`, keys cleared on game exit, `!world` guard in frame, THEME syncs canvasSize+opacity before instantiating BackgroundDemo.

6. **Safe DOM in MainPage (DEV-T7-6)** — document.createElement instead of innerHTML string. Same DOM tags, safe against HTML chars in ThemeConfig text.

## Fix Round (post-manual-check)

7. **Background canvasSize 480×270 → 1280×720** — matches logical arena, no 4× upscale blurriness on 1080p.

8. **Fade-out → reset → fade-in phases** in BackgroundDemo — 30 ticks fade-out, reset + clear VFX/scars, 30 ticks fade-in. Eliminates the abrupt jump visible at match-end.

## Not fixed (accepted)

- "Main page looks AI" — user accepts, no fix
