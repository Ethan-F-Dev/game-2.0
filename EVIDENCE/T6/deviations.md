# T6 Deviations

## Accepted at T6 close

1. **AudioManager.resetEvents() helper** — added small `resetEvents()` method called in `createMatch`. Clears `processedKeys` + `sfxLastTick` on rematch, preventing reused eventKeys from being silenced. No public API change.

2. **Deterministic LCG for ±6% jitter** — used internal LCG in `AudioManager._nextJitter()` instead of `Math.random()` so `src/**` is fully Math.random-free.

3. **Headless DOM guard in EmojiBar** — `createEmojiBar()` skips DOM creation when `typeof document === 'undefined'`. Lets the 15 Node tests run without DOM mocking.

## Fix Rounds (post-manual-check)

4. **EmojiBar click → pointerdown** — changed emoji button event from `click` to `pointerdown` (4-line change in EmojiBar.js). Reason: iOS Safari suppresses `click` when another pointer is captured by the joystick. `pointerdown` fires per-pointer independently, so multi-touch (joystick + emoji) now works.

5. **dual_180 emoji rotation fix** — emoji drawn at world coords appeared sideways after -90° arena rotation. Counter-rotated in `Renderer._renderFighterOverlays` — same pattern as HP bar. Note: damage popups, stun stars, fluorescent mark use the same world-coordinate pattern in `VfxManager` — check if these also need counter-rotation (deferred to T7 if observed).

## Known Minor Deferred

- Tai passive heal UX (accepted, hero rework later)
- HUD p2 box vibrate on iPad, p2 box invisible on desktop in 180 (accepted; T7 menu/UI)
- Renderer.js comment mentions ±90° (cosmetic)
