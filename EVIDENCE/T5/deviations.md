# T5 Deviations & Fix Round

## Original T5 Deviations (accepted at T5 close)

1. TouchControls: buttonsAnchor param + 2×2 grid → later changed to arc layout (see FIX round)
2. Joystick screen-aligned (not rotated 180° in dual_180) — thumb maps 1:1 to movement
3. ModeSelector pointer-events: auto (wrapper has pointer-events: none)
4. ModeSelector visible on desktop — allows mode switching for testing

## FIX Round Deviations (after manual browser check)

1. **Arena rotation units standardized to degrees** (-90 / 0). Packet mixed radians and degrees; Gemini unified via computeArenaRotation(mode) helper.

2. **Portrait stage wrapper + scale compensation** — added .stage-wrap.portrait-arena CSS class (aspect-ratio 9/16) + ctx.scale(scaleFactor) before rotation in Renderer.render so 720×1280 vertical arena fills viewport without clip. ViewportSync untouched (AC5).

3. **HP bar counter-rotation** — _drawHpBar added arenaRotation param; bar counter-rotated by +90° in dual_180 so 52×6 stays horizontal on screen.

4. **Screen↔world movement rotation** — screenMoveToWorld (inverse transform when arenaRotation === -90) so joystick/WASD moves fighters in exact screen direction in dual_180.

5. **Issue 1 Option B (main.js event injection)** — inject x/y onto events missing them by looking up fighter.id. Handles _N suffixed ids from World.emitEvent dedup. Zero src/logic/ or VfxManager changes.

6. **Issue 2 gesture prevention** — both JS listeners AND CSS touch-action (dual defense).

7. **Issue 3 button layout** — 80px ATK at corner + 48px S1/S2/S3 in arc. Matches MOBA UX. Kept rotated:true behavior for P2 seat.

8. **Issue 4 arena rotation -90°** — mathematically verified: (x,y) → (y, -x); P1 (-240, 0) → screen (0, +240) bottom, P2 (+240, 0) → screen (0, -240) top.

9. **Issue 5 DUAL_90 removal** — removed everywhere; test count 70→70 (removed 1 HP bar test, added 1 computeArenaRotation test).

## Known Minor Deferred

- Tai passive heal UX gap (accepted for now, hero rework later)
- HUD p2 box + clock vibrate on iPad, p2 box invisible on desktop in 180 (user accepts; T7 menu/UI)
- Renderer.js:43 comment mentions ±90° (cosmetic)
