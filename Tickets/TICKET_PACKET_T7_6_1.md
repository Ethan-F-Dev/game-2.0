# TICKET PACKET T7.6.1 — Bug Fixes + Visual Polish

## ROLE

You are a senior engineer executing exactly one ticket (T7.6.1) in the Campus MOBA V16 rebuild. You delivered T7.6. Manual browser testing found 26 bugs/visual issues. **Fix all of them.** Self-aim is T7.6.2, not here.

## HARD RULES

1. `src/logic/**` imports NOTHING from `src/game/**`, `src/ui/**`, or any browser API.
2. All sim timing integer 60 Hz ticks.
3. No `Math.random()` in logic. No `Date.now`/`performance.now` in logic.
4. No file in `src/logic/**` > 250 lines.
5. No new dependencies.
6. Backwards compat: all 129 tests must pass at the end of this ticket.
7. Do NOT touch: `tests/t7_6_passive_hooks.test.js`, `EVIDENCE/T0..T7.6/`, `docs/*`, `Tickets/*`, `legacy/index.html`, `src/demo/**`.
8. **Legacy reference `legacy/index.html` may be READ** for porting V13 visual code (Tai S1, suction, etc.). Not modified.
9. Every change is minimal — don't refactor unrelated code.

## PROJECT STATE

- T0–T7.6 applied on branch `t7.6/hero-rewrite`. **129 tests, 3 failing** (from T7.6 delivery).
- 3 known test failures: `saveState/loadState rollback` (Fighter clone bug), `geometry_zheight.test.js` (stale numbers), `t7_5_engine_v21.test.js` (stale "no passive" assertion).
- Manual browser testing found 26 bugs. List below.
- **A1 (popup hpDamage field) already fixed manually** — popups now visible.
- **B10** (dual_180 rotation bug) — new, popups render sideways.
- 16 files will be uploaded for this ticket.

## ITEMS TO FIX (26 total)

### GROUP A — Critical Bugs

**A1. VfxManager HIT popup field mismatch** — ✅ ALREADY FIXED BY USER. Verify fix is present: `src/game/VfxManager.js` reads `ev.hpDamage ?? ev.amount ?? ev.damage ?? 0`. Skip if already correct.

**A2. Acceleration bug — Tai S1 flies away**
`src/logic/WorldInput.js` — find `const accel = fighter.moveSpeed * 0.35;`. Change to:
```js
const accel = fighter.baseMoveSpeed * 0.35;
```
Effect: self-slow (speedMult 0.0001) stops Tai within ~3 ticks. Channel damage fires all 15 ticks if enemy stays in range.

**A3. Tai S1 magnetic pull — port from legacy V13**
`src/logic/roster/tai-s1.js` — in `tickTaiS1` enemy loop, add pull toward Tai. Reference `legacy/index.html` for legacy "大範圍內吸" mechanic. Adapt: legacy pulled toward fixed zone, T7.6 pulls toward self.

Suggested implementation:
```js
const dx = fighter.x - enemy.x;
const dy = fighter.y - enemy.y;
const d = Math.hypot(dx, dy);
if (d > 14) {
  enemy.x += (dx / d) * 3;  // pull 3px/tick (legacy default ~185/60 ≈ 3px/tick)
  enemy.y += (dy / d) * 3;
}
```

**A4. Tai S1 enemy slow — port from legacy**
`src/logic/roster/tai-s1.js` — apply `speedMult: 0.0001` debuff to enemies in range during channel.

In `castTaiS1`, after starting channel, apply buff to enemies in range:
```js
for (let i = 0; i < world.fighters.length; i++) {
  const enemy = world.fighters[i];
  if (enemy.team === fighter.team || enemy.isDead) continue;
  const dist = Math.hypot(enemy.x - fighter.x, enemy.y - fighter.y);
  if (dist <= S.s1.channelRange) {
    applyBuff(enemy, {
      id: 'tai_s1_enemy_slow',
      durationTicks: S.s1.activeTicks,
      speedMult: 0.0001,
      category: 'debuff',
      cleansable: false,
    }, world);
  }
}
```
Remove buff in `endTaiS1`: `removeBuff(enemy, 'tai_s1_enemy_slow', world)` for each enemy in range.

**A5. Tai S1 knockback 150 → 50**
`src/logic/Constants.js` — `TAI_SPEC.s1.endKnockbackDist: 50` (was 150).

**A6. Tai S3 speed 4.0 → 2.5**
`src/logic/Constants.js` — `TAI_SPEC.s3.speedBoost: 2.5` (was 4.0). `speedBoostTicks: 192` unchanged.

**A7. Fighter cloneFighter — deep-copy pendingS2ZoneDamages**
`src/logic/Fighter.js` — after `if (f.customBag.ultDragonHitCdByTarget)` block in `cloneFighter`, add:
```js
if (Array.isArray(f.customBag.pendingS2ZoneDamages)) {
  customBag.pendingS2ZoneDamages = [...f.customBag.pendingS2ZoneDamages];
}
```

**A8. Stale test numbers** — `tests/geometry_zheight.test.js`:
- Line ~45: `2400 - 330` → `2300 - 100`
- Line ~51: `2400,` → `2300,`

**A9. Stale test assertion** — `tests/t7_5_engine_v21.test.js`:
- Delete line: `assert.equal(getHeroDef(p1.heroId)?.passive, undefined, 'T7.5 hero has no passive yet');`

### GROUP B — Missing Visuals

**B1. Tai S3 — restore surrounding dragon**
`src/game/Renderer.js` — in `_renderFighters`, when passing options to `renderHero`:
```js
ultActive: f.heroId === 'tai' ? (f.customBag.s3DodgeTicks > 0) : false,
ultDragonAngle: f.heroId === 'tai' ? (f.customBag.ultDodgeAngle ?? 0) : 0,
```
Existing `renderTai` in `heroes/tai.js` draws dragon + shield when `ultActive` is true. No changes to `heroes/tai.js` needed.

**B2. 👻 emoji for untargetable**
`src/game/Renderer.js` — `_renderFighterOverlays`:
```js
if (status.untargetableTicks > 0) {
  ctx.save();
  ctx.font = '32px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('👻', f.x, f.y - 70);
  ctx.restore();
}
```

**B3. Shield visual ring**
`src/game/Renderer.js` — `_renderFighterOverlays`:
```js
if (f.shield > 0) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, f.radius + 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
```

**B4. CD timers on touch buttons**
`src/ui/TouchControls.js` — each skill button gets a cooldown display. Simplest: text overlay showing remaining seconds when cd > 0.

Add per-button child `<span class="cd-overlay">` and return `updateCooldowns(cdBySlot)` method. `main.js` calls `p1Controls.updateCooldowns(fighter.cooldowns)` each frame.

Display: `${(cd / 60).toFixed(1)}s` in bright color when cd > 0, hidden when 0.

**B5. Tai S1 / S3 hitbox in dev debug**
`src/game/Renderer.js` — hitbox debug currently only shows generic sector. Add:
- If `options.showHitbox` and `f.heroId === 'tai'` and `f.customBag.taiS1Active` → draw circle radius `S.s1.channelRange` (300) around Tai
- If `options.showHitbox` and `f.heroId === 'tai'` and `f.customBag.s3DodgeTicks > 0` → draw circle radius `S.s3.warningRadius` (120) around Tai

Need `TAI_SPEC` import in Renderer (likely already there for `STATUS_KO_TICKS` etc — verify).

**B6. Tai S2 fireball visual — currently looks like a mouse**
`src/game/heroes/tai.js` — update `drawFireDragonHead` OR the S2 projectile draw. Redraw as proper fireball: circle with radial gradient (white center → yellow → orange → red) + trailing flame particles. Simple fix.

Or in `Renderer._renderProjectiles` for `fire_dragon_head` — draw filled fire circle instead of dragon head shape.

**B7. Tai S1 visual — port from legacy V13**
Port legacy V13 `magma_abyss` render code from `legacy/index.html`. Self-centered (drawn around Tai's position). Distinct from S2.

Look for `magma_abyss` render in legacy: swirling abyss rings, vortex gradient. Adapt to centered on Tai.

Draw in `Renderer._renderZones` (as an active effect during `taiS1Active`) OR in `heroes/tai.js` `renderTai` for `animState === 's1'` case.

**B8. Tai S2 stationary — flame consumption indicator**
`src/logic/roster/tai-s2.js` — in `castTaiS2`, when `stationaryZone && flameSnapshot > 0`, emit:
```js
world.emitEvent('FLAME_CONSUMED', fighter.id, { amount: flameSnapshot, x: fighter.x, y: fighter.y });
```
`src/game/VfxManager.js` — handle `FLAME_CONSUMED` event: popup `-${amount} 🔥` (orange).

**B9. ATK hitbox too wide — both heroes**
`src/logic/Constants.js`:
- `ABYSS_CLAW_SPEC.atk.sectorArcDeg`: 122 → **90**
- `TAI_SPEC.atk.sectorArcDeg`: 60 → **45**

**B10. Popup position in dual_180 — sideways**
Same rotation bug as emoji/HP bar.

`src/game/VfxManager.js` — `renderForeground(ctx)` → add 3rd param `arenaRotation = 0`. In popup loop, when `arenaRotation === -90`, translate and counter-rotate:
```js
renderForeground(ctx, simTimeSec, arenaRotation = 0) {
  // ... effects, particles ...
  const rot = arenaRotation === -90 || arenaRotation === 90 ? arenaRotation : 0;
  for (let i = 0; i < this.popups.length; i++) {
    const pop = this.popups[i];
    ctx.save();
    if (rot === -90) {
      ctx.translate(pop.x + 38, pop.y + 38);
      ctx.rotate(Math.PI / 2);
    } else {
      ctx.translate(pop.x, pop.y);
    }
    // ... draw text ...
    ctx.restore();
  }
}
```

`src/game/Renderer.js` — pass `arenaRotation`:
```js
this.vfxManager.renderForeground(ctx, simSec, options.arenaRotation || 0);
```

**B11. Verify stun stars / fluorescent mark / hit flash position in dual_180**
Test in browser — switch to 2P 180°, stun enemy, check:
- Stun stars should orbit above enemy's head (not left/right)
- Fluorescent mark should appear on enemy body (symmetric so likely fine)
- Hit flash circle at enemy body (symmetric so likely fine)

If stun stars appear sideways, apply same rotation counter-transform. Hit flash and fluorescent mark are symmetric — likely fine as-is. Fix only what's actually visually wrong. **Document in deviations what was checked and what was fixed.**

### GROUP C — UI

**C1. Round timer — dev mode only**
`index.html` — hide `#matchClockPill` by default (`style="display:none"`). Add a duplicate or move element into `#devPanel` (see C2).

`src/main.js` — `updateHud` still updates matchClockPill textContent. Element just hidden in non-dev mode.

**C2. Dev mode UI section**
`index.html`:
- Add `#btnDev` button in main toolbar (label: "🛠 Dev")
- Add `<div id="devPanel" class="hidden">` (initially hidden) with all debug controls inside:
  - Hitbox toggle `#btnToggleHitbox`
  - Bot Intent toggle `#btnBotIntent`
  - No-CD toggle `#btnNoCd`
  - Clear Scars `#btnClearScars`
  - Round timer display `#matchClockPill` (from C1)

Move existing debug buttons OUT of main toolbar into `#devPanel`. Main toolbar becomes just: back button, mute button, dev toggle.

`src/main.js`:
- `#btnDev` click toggles `#devPanel` visibility
- All handlers for moved buttons unchanged

**C3. Add no-cd dev option back**
In `#devPanel` — add `#btnNoCd` button. Toggle label "No-CD: OFF/ON". Clicking:
- Sets `zeroCooldowns = !zeroCooldowns` (new module-level bool)
- Next `createMatch(seed)` passes `zeroCooldowns` to `World` constructor

Verify: with No-CD ON, cooldowns stay at 0 (never increment) — but still respect current cooldowns? Or all skills always castable? Use `world.zeroCooldowns = true` (existing World feature — T1 had this).

### GROUP D — Optional Stretch

**D1. Timing-dependent damage on ATKs** — flag-gated (`USE_FRAME_DAMAGE`)
Optional. Add `frameMultiplier` to ATK damage opts in Claw (abyssClawHelpers.js) and Tai (tai.js) ATK handlers. Use `USE_FRAME_DAMAGE` flag check — no-op if flag off.

Mechanism exists in `DamagePipeline.resolveDamage` — `opts.frameMultiplier` multiplies damage. Currently no hero passes it. Add at minimum:
- Claw ATK: pass `frameMultiplier: 1.0` (default) — no change yet
- Structure ready for future tuning

**Or skip D1 entirely** — mechanism already ready, just no hero uses it. Note in deviations if skipped. This is optional.

**Simpler value-add**: compute `angleMultiplier` from center-of-arc distance. In `applySectorToEnemies` or ATK handler, pass `angleMultiplier = 1.0 - (angleDiff / arcHalf) * 0.3` — center hits full, edge hits -30%. Uses existing `USE_ANGLE_DAMAGE` flag. But requires per-target computation — modifies `applySectorToEnemies` signature. **Skip if complexity too high** — flag exists, hero just doesn't use yet.

## ACCEPTANCE CRITERIA

- AC1: All GROUP A + B + C items fixed (D optional)
- AC2: `npm test` passes — **129/129**, exit 0 (all 3 previous fails fixed)
- AC3: `src/logic/**` LOC ≤ 250 per file
- AC4: No new logic imports from src/ui or src/game (legacy `import` exception not needed — only `legacy/index.html` read)
- AC5: Rollback test passes (A7 fix verified)
- AC6: Manual browser:
  - Damage popups show `-130` (A1 already done — verify)
  - Heal popups show `+117` green
  - Tai S1 stays put during channel (A2)
  - Tai S1 pulls enemy toward Tai (A3)
  - Tai S1 slows enemy to near-0 (A4)
  - Tai S1 knockback 50px on end (A5)
  - Tai S3 speed 2.5× (A6)
  - Tai S3 dragon visible during dodge (B1)
  - 👻 emoji above untouchable Tai (B2)
  - Shield ring visible (B3)
  - CD numbers visible on buttons (B4)
  - Hitbox debug shows Tai S1/S3 circles (B5)
  - S2 fireball visual improved (B6)
  - Tai S1 self-centered magma visual (B7)
  - Flame consumed popup (B8)
  - ATK hitboxes narrower (B9)
  - **Popups appear above character in dual_180** (B10)
  - **Stun stars position correct in dual_180** (B11 — verify)
  - Round timer only in dev panel (C1)
  - Dev panel groups debug toggles (C2)
  - No-CD option works (C3)

## OUT OF SCOPE

- Do NOT implement self-aim swipe system (T7.6.2)
- Do NOT touch `tests/t7_6_passive_hooks.test.js`
- Do NOT touch `src/demo/**`
- Do NOT add new heroes
- Do NOT touch `src/logic/BuffSystem.js`, `DamagePipeline.js`, `BotController.js`, `FeatureFlags.js`, `World.js`, `CombatResolver.js` — unchanged this ticket

## EVIDENCE PACKAGE

```
EVIDENCE/T7.6.1/
  manifest.json               { ticket, date_utc, files:[{path,sha256,loc}], commands_run }
  REPORT.md                   PASS/FAIL per AC
  tests/output.txt            raw node --test output (129 pass, exit 0)
  audits/forbidden_tokens.txt raw grep src/logic/**
  audits/loc.txt              raw wc -l src/logic/**
  deviations.md               any new deviation
```

## WHEN DONE

1. Reply with REPORT.md PASS/FAIL per AC
2. Reply with manifest.json file list
3. Reply with deviations.md entries
4. Reply with manual browser verification steps
5. STOP. T7.6.2 (self-aim) not started.

## QUICK REFERENCE — Pitfalls

1. **`baseMoveSpeed` on Fighter** — confirmed exists since T1. Don't confuse with `moveSpeed` (which is computed = base × speedMult).
2. **Legacy porting** — read `legacy/index.html` for reference code (magma_abyss render, pull logic, slow logic). Port to modern structure. Don't copy the whole monolith.
3. **`customBag.taiS1Active`** — set to true during S1 channel (existing field from T7.6). Used by B5 (hitbox debug) and B7 (visual).
4. **`customBag.s3DodgeTicks`** — counts down from 192 during S3 (existing field). Used by B1 (dragon) and B5 (hitbox).
5. **`customBag.ultDodgeAngle`** — S3 facing direction (existing field). Used by B1 for dragon orbit angle.
6. **B10 popup rotation** — different fix path than B1/B2/B3. B10 is in `renderForeground` (VfxManager), not `_renderFighterOverlays` (Renderer). Two separate code paths.
7. **B11 — verify first** — don't blindly add rotation counter-transforms. Check in browser first. Stun stars are symmetric-ish (3 dots in circle) — might be fine. Hit flash is circle — definitely fine. Fluorescent mark is 3 diagonal lines rotated by `fluorescentMarkAngle` — may be fine. Only fix what's visibly wrong.
8. **B5 requires `TAI_SPEC` in Renderer** — check existing imports. If not imported, add: `import { TAI_SPEC } from '../logic/Constants.js';` (this is allowed — Constants.js is the only logic import allowed).
9. **D1 is optional** — if time short, skip. Note in deviations. The flag + mechanism exist; no hero uses yet.
10. **No-CD toggle** — World already has `zeroCooldowns` option (T1). Verify: `new World({ zeroCooldowns: true })` makes cd always 0. If so, C3 just toggles that flag on next `createMatch`.
11. **Dev panel HTML structure** — keep it simple: `<div id="devPanel" class="hidden">` + `<button id="btnDev">🛠 Dev</button>` in toolbar. CSS `#devPanel { position:fixed; top:60px; right:20px; background:rgba(15,23,42,0.9); padding:12px; border-radius:8px; border:1px solid #334166; z-index:70; }`. Toggle via class `hidden`.
12. **Round timer text format** — currently `01:30 • TICK 0` or new format `01:30 • ACTIVE • T1234`. Keep whatever `updateHud` currently writes — just hide the element in non-dev.
13. **CD overlay text** — `${(cd / 60).toFixed(1)}s` for readability. Hide when `cd === 0`. Position: centered on the button or below label.
14. **All 129 tests must pass at the end** — don't break existing tests. A8+A9 fix stale ones. New visual changes don't affect tests (they're canvas/renderer, tests are logic).
15. **Verify A1 fix present** — user fixed manually. Check `grep -n "hpDamage\|ev.amount" src/game/VfxManager.js`. If line reads `ev.hpDamage ?? ev.amount ?? ev.damage ?? 0` — already correct. Skip A1.