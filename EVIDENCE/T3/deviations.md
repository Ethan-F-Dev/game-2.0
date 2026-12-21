# T3 Deviations & Accepted Amendments

All items below are scope amendments relative to the T3 packet. Each was reviewed and accepted at T3 close (2026-12-21).

## Amendment 1 — `vite.config.js` missing from Gemini output

**T3 packet said:** Create `vite.config.js` with `base: './'` for static export.
**Delivered:** Not in Gemini output.
**Fix:** User created file manually (2 lines: `import { defineConfig } from 'vite'; export default defineConfig({ base: './' });`). Included in T3 commit.

**Impact:** Zero functional difference. `npm run dev` works either way; `base: './'` matters only for T6 static export.

## Amendment 2 — Flat structure in `src/game/` (no `managers/` subfolder)

**T3 packet said:** `src/game/managers/{AnimationController,VfxManager,BackgroundManager}.js`
**Delivered:** Flat `src/game/{AnimationController,VfxManager,BackgroundManager}.js`

**Accepted because:** Simpler for a small project. No functional difference. T3 test 1 checks files exist in `src/game/` (works either way). Easy to reorganize later if it grows.

## Amendment 3 — Test file name

**T3 packet said:** `tests/viewport_vfx.test.js`
**Delivered:** `tests/t3_presentation.test.js` (more descriptive — covers import boundaries, ViewportSync, AnimationController, VfxManager)

## Amendment 4 — ViewportSync has no `dprOverride` parameter

**T3 packet said:** Add optional 4th constructor param `dprOverride` for Node testability.
**Delivered:** Verbatim V16 Snippet 5 — no `dprOverride`. Tests instead set `globalThis.window = { devicePixelRatio: 2 }` mock before constructing ViewportSync.

**Accepted because:** The test works — `resize()` reads `window.devicePixelRatio` at call time (not at import time), so the mock is honored. Slightly less clean than dprOverride but functionally equivalent and keeps ViewportSync verbatim to V16.

## Amendment 5 — VfxManager signature and method names

**T3 packet said:** `consumeWorldEvents(world)` + `update(dt)` + `render(ctx, simTimeSec)`.
**Delivered:**
- `consumeEvents(events, simTimeMs, backgroundManager)` — takes `world.events` directly + sim time + optional bg manager
- `update(simTimeMs)` — takes sim time (not dt) — derives dt internally from lastSimTimeMs
- `renderAfterimages(ctx)` + `renderForeground(ctx)` — split render

**Accepted because:** Cleaner API. Deriving dt from simTimeMs keeps VfxManager stateless about wall-clock. Same semantics, better contract.

## Amendment 6 — AnimationController API

**T3 packet said:** `triggerHitReaction(id, opts)` + `tick(world, dt)` + `getHitFlash(id)` + `getSquash(id)` + `getPhaseT(fighter)`
**Delivered:** Single `getPose(fighter, simTimeMs)` returning `{ state, hand, phaseT, durationMs }`. Hit flash / squash rendered directly from `fighter.status.hitFlashTicks` / `fighter.status.squashTicks` in StubHeroRenderer.

**Accepted because:** Simpler API. Hit flash is a state-driven visual (fighter.status already holds the counter), not an event-driven one — so reading from state in renderer is correct. `getPose` centralizes phaseT derivation.

## Amendment 7 — Added `StubHeroRenderer.js`

Not in packet. Reasonable addition — isolates the stub hero art from Renderer. T4 replaces this module with `src/game/heroes/abyss_claw.js` + `src/game/heroes/tai.js`.

## Amendment 8 — Vite version

**T3 packet said:** `"vite": "^5.0.0"`
**Delivered:** `"vite": "^6.0.0"` (and user `npm install -D vite` installed 6.x)

**Accepted because:** Vite 6 is current stable. Works fine with Node 20+.

## Amendment 9 — AnimationController JSDoc contained forbidden string

**Problem:** JSDoc comment said "Never reads Date.now() or performance.now()." — the literal strings matched the forbidden-token regex in `tests/t3_presentation.test.js` test 1.
**Fix:** User edited comment to "Never reads wall-clock time."

**Not a code issue** — a comment-only false positive. Fixed in place.

## Amendment 10 — VfxManager 505 LOC

**Question:** Is 505 LOC too big?
**Verdict:** No. The 250-LOC limit applies to `src/logic/**` only (determinism/rollback concern). `src/game/**` has no LOC limit. VfxManager's size is inherent — it handles 15+ event types (ZONE_SPAWN, PROJ_SPAWN/HIT, DAMAGE, HEAL, STATUS_STUN, KO, AFTERIMAGE, SINGLE_CLAW, DUAL_CLAW, GIANT_ULT_CLAW, TEARING_WIND, TAI_FLAME_PUNCH, METEOR_RING, ULT_ACTIVATE) plus update + render + hash + rng helpers.

**Future refactor note:** When T4 adds real hero VFX, split into per-hero VFX modules (`vfx/abyssClaw.js`, `vfx/tai.js`, `vfx/generic.js`) + thin dispatcher. Not required for T3 or T4.

## Known Visual Gaps (deferred to T4)

Documented in REPORT.md — 4 field-path bugs in `StubHeroRenderer.js` + `meteor_ring` VFX on Tai S3 + HP bar placement:

1. `fighter.buffs.ultActiveTicks` → should be `fighter.customBag.ultActiveTicks`
2. `fighter.buffs.ultDragonAngle` → should be `fighter.customBag.ultDragonAngle`
3. `fighter.buffs.hasEmpoweredAtk` → should be `fighter.customBag.hasEmpoweredAtk`
4. `fighter.buffs.fluorescentMarkTicks` → should be `fighter.status.fluorescentMarkTicks`
5. `meteor_ring` VFX firing on `ULT_ACTIVATE` — remove in T4; Tai's real S3 shield is a body effect rendered by hero renderer, not a VFX event
6. HP bar drawn in StubHeroRenderer — move to `Renderer.js` so T5 can control per-seat orientation

These are all **presentation-layer** bugs. `src/logic/**` is correct — the hero data paths are `customBag.*` / `status.*` as designed in T1/T2. The stub renderer simply reads wrong paths.

## Roadmap Change (post-T3)

User added mobile requirements at T3 close. New scope for T5 (mobile controls + same-device 1v1 + iPad orientation) promoted ahead of audio. Updated sequence:

- T4 — Hero Art (port legacy renderers)
- T4.5 — Balance Pass (per COMBAT_DESIGN.md)
- **T5 — Mobile Controls + Same-Device 1v1** (new, was: audio)
- **T6 — Audio (BGM + SFX) + Icons + Emoji** (was T5)
- **T7 — CrazyGames SDK + Platform Compliance** (was T6)
- **T8 — Netcode (optional)** (was T7)

## What Was NOT Changed

- `src/logic/**` — untouched (verified by `git diff src/logic/` empty)
- T1/T2 tests — untouched (27 tests still pass)
- Hero combat numbers — untouched
- No new runtime dependencies (vite is devDependency only)
