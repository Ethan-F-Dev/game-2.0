# T4 Report — Hero Art

## Acceptance Criteria

| AC | Criterion | Status | Evidence |
| --- | --- | --- | --- |
| AC1 | All 6 deliverables exist | PASS | 3 new hero files + modified Renderer + new test file; StubHeroRenderer deleted. manifest.json confirms `files: 5, deleted: ['src/game/StubHeroRenderer.js']` |
| AC2 | `npm test` passes — 35/35 | PASS | tests/output.txt: tests 35 / pass 35 / fail 0 / exit 0 |
| AC3 | Zero forbidden tokens in src/logic/** AND no Date.now/performance.now in src/game/heroes/** | PASS | audits/forbidden_tokens.txt empty |
| AC4 | No file > 250 LOC in src/logic/** | PASS | audits/loc.txt: max 241 (tai.js), 2068 total — unchanged from T3 |
| AC5 | `git diff src/logic/` empty | PASS | audits/git_diff_logic.txt empty |
| AC6 | Browser manual check — real hero art | PASS | User confirmed: Tai (spiky crimson hair, orange tee, cape, forehead diamond), abyss_claw (purple clawed gauntlets, dark silhouette) — see user confirmation below |
| AC7 | Browser — abyss_claw S3 giant claws | PASS | User confirmed |
| AC8 | Browser — Tai S3 flame shield + orbiting dragon | PASS | User confirmed |
| AC9 | Browser — abyss_claw S1 → ATK purple glow | PASS | User confirmed |
| AC10 | Browser — fluorescent marks on hit target | PASS | User confirmed |
| AC11 | HP bar renders above; _drawHpBar 4 cardinals | PASS | Renderer._drawHpBar implements 'up'\|'down'\|'left'\|'right'; T4 always passes 'up' |
| AC12 | No yellow arc on action states (T3 stub gone) | PASS | StubHeroRenderer.js deleted; real hero art uses legacy swing arcs only |

## Delivered Files

### New (4)
- `src/game/heroes/abyss_claw.js` — ported `renderHeroTopDown` + `drawClawGauntlet` from legacy
- `src/game/heroes/tai.js` — ported `renderTaiTopDown` + `drawFireDragonHead` + passive sparks + ult shield + orbiting dragon
- `src/game/heroes/index.js` — `renderHero` dispatcher + `drawFireDragonHead` re-export
- `tests/t4_heroes.test.js` — 4 new tests (35 total)

### Modified (1)
- `src/game/Renderer.js` — replaced `renderStubHero` with `renderHero`; added `_renderFighterOverlays` (hit flash, fluorescent mark, stun stars) + `_drawHpBar(ctx, fighter, direction)`; projectiles now use `drawFireDragonHead`

### Deleted (1)
- `src/game/StubHeroRenderer.js`

## Layer Ownership Confirmed

| Layer | Owner |
|---|---|
| Tai passive sparks, S3 flame shield, orbiting dragon | `renderTai` |
| Abyss_claw claws + glow | `renderAbyssClaw` |
| Shadow + ground ring + chevron | per-hero renderer (legacy Layer 0) |
| Hit flash, fluorescent mark, stun stars, HP bar | `Renderer._renderFighterOverlays` |
| Squash/stretch, KO fade | `Renderer._renderFighters` wrapper |
| S2 fire_dragon_head projectile | `Renderer._renderProjectiles` via `drawFireDragonHead` |

Renderer has **zero `heroId ===` branches in overlays** — all hero-specific behavior passed via options.

## Field Path Mapping Applied (legacy → T1/T2)

All mapped correctly:
- `f.hasEmpoweredAtk` → `options.clawsGlowing` from `f.customBag.hasEmpoweredAtk`
- `f.ultActiveTimer` → `options.ultActive` from `f.customBag.ultActiveTicks > 0`
- `f.ultDragonAngle` → `options.ultDragonAngle` from `f.customBag.ultDragonAngle`
- `f.giantClawScale` → `options.giantClawScale` from `f.customBag.giantClawScale`
- `f.stunTimer` → `f.status.stunTicks` (in Renderer overlays)
- `f.hitFlashTimer` → `f.status.hitFlashTicks` (in Renderer overlays)
- `f.squashTimer` → `f.status.squashTicks` (in Renderer wrapper)
- `f.fluorescentMarkTimer` → `f.status.fluorescentMarkTicks` (in Renderer overlays)
- `f.koTimer` → `f.status.koTicks` (in Renderer wrapper)

## Known Minor Deltas (not blocking)

1. **Hit flash draws at full size during squash** — legacy drew inside `ctx.scale(1.16, 0.86)`; T4 draws it in overlays outside the squash wrapper. Cosmetic — barely noticeable.
2. **Forbidden-token audit pattern is narrower than T3's** — T4 audit checks `Date.now|performance.now|window.|document.|src/game/|src/ui/` for `src/logic/`. Full pattern still enforced by `tests/t3_presentation.test.js` test 1 every `npm test`.
3. **Manifest LOC uses `split('\n').length`** — off-by-one vs `wc -l` (trailing newline). Cosmetic.

## Roadmap (post-T4)

| Ticket | Scope | Status |
|---|---|---|
| **T4.5** | **Combat Systems 2.0** — superarmor, damage types, typed/conditional shields, defence stats, permanent buffs, categories, cleanse, attackMult | **NEXT** |
| T4.6 | Balance pass — reassign hero types, tai def values, abyss_claw atk cd, tai heal | after T4.5 |
| T5 | Mobile controls + same-device 1v1 | after T4.6 |
| T6 | Audio (BGM + SFX) + Icons + Emoji | after T5 |
| T7 | CrazyGames SDK + Platform compliance | after T6 |
| T8 | Netcode (optional) | after T7 |
