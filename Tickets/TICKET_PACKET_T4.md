# TICKET PACKET T4 — Campus MOBA V16 Rebuild

## ROLE

You are a senior engineer executing exactly one ticket (T4) in the Campus MOBA V16 rebuild. You have no memory of prior tickets. Everything you need is in this packet.

## HARD RULES (violating any voids the ticket)

1. `src/logic/**` imports NOTHING from `src/game/**`, `src/ui/**`, or any browser API. (Unchanged from T1/T2 — do NOT modify `src/logic/**` in this ticket.)
2. `src/game/**` imports only pure constants from `src/logic/Constants.js` + sibling `src/game/*` modules. Never import `World`, `Fighter`, `DamagePipeline`, or any stateful logic module.
3. All simulation timing is integer 60 Hz ticks. Presentation derives `phaseT` from `world.simTimeMs` — no `Date.now()`, no `performance.now()` in `src/game/**`.
4. Arena is 1280×720 centered at (0, 0), bounds x∈[-640,640], y∈[-360,360].
5. No Pixi.js, no external rendering engine.
6. No new runtime dependencies. Vite already installed from T3.
7. Do not edit `src/logic/**` files, T1/T2/T3 tests, `EVIDENCE/T0..T3/`, `legacy/index.html`.
8. Files in `src/game/**` have NO line limit (250 LOC rule applies only to `src/logic/**`).
9. Do not add audio, mobile, input handling, netcode, or UI menus — those are T5+.

## PROJECT STATE

- T0–T3 CLOSED. 31/31 tests pass. Game is playable in browser (T3 stub art).
- `src/logic/**` is authoritative and unchanged since T2 (commit 12258fa).
- Stub hero renderer (T3) draws colored circles — T4 replaces with real art.
- T3 known visual bugs (T4 fixes):
  - StubHeroRenderer reads wrong field paths (`buffs.*` vs `customBag.*`)
  - Tai S3 ult shows no flame shield / orbiting dragon
  - Abyss_claw S1 doesn't show emp glow
  - Fluorescent marks not drawn on targets
  - Yellow arc on every action (stub hero animation) — legacy has no such arc
  - HP bar drawn inside stub — move to Renderer for T5 orientation control

## T4: Hero Art

### Objective

Replace `StubHeroRenderer.js` with real hero art ported from `legacy/index.html`. Adapt the legacy renderers to T1/T2 canonical field names. Move HP bar drawing from hero renderer into `Renderer.js` (with a `direction` param for future T5 control). Fix all T3 known visual bugs.

Do NOT add new heroes. Do NOT refactor VfxManager. Do NOT touch `src/logic/**`. Only port art + fix field paths + move HP bar.

### Inputs (upload these files)

1. `legacy/index.html` — source of `renderHeroTopDown`, `drawClawGauntlet`, `renderTaiTopDown`, `drawFireDragonHead` (lines ~592-940 and ~2261-2295)
2. `src/logic/Fighter.js` — canonical field names
3. `src/logic/Constants.js` — hero specs, arena dims, colors
4. `src/game/Renderer.js` — file to modify (draw order, current stub call)
5. `src/game/AnimationController.js` — `getPose(fighter, simTimeMs)` API
6. `src/game/StubHeroRenderer.js` — current stub (deleted in T4, but read for HP bar pattern & field access patterns)

### CRITICAL — Field Path Mapping (legacy → T1/T2)

The legacy demo uses flat fields on the fighter. T1/T2 uses nested bags. Every hero renderer MUST read from the correct path:

| Legacy field | T1/T2 equivalent (use this) |
|---|---|
| `f.angle` | `f.facingAngle` |
| `f.zHeight` | `f.zHeight` (same) |
| `f.hasEmpoweredAtk` | `f.customBag.hasEmpoweredAtk` |
| `f.empoweredTimer` | `f.customBag.hasEmpoweredAtk` (truthy check) |
| `f.ultActiveTimer` (seconds) | `f.customBag.ultActiveTicks > 0` (ticks) |
| `f.ultDragonAngle` | `f.customBag.ultDragonAngle` |
| `f.giantClawScale` | `f.customBag.giantClawScale` |
| `f.hitFlashTimer` | `f.status.hitFlashTicks > 0` |
| `f.squashTimer` | `f.status.squashTicks > 0` |
| `f.stunTimer` | `f.status.stunTicks > 0` |
| `f.fluorescentMarkTimer` | `f.status.fluorescentMarkTicks > 0` |
| `f.fluorescentMarkAngle` | `f.status.fluorescentMarkAngle` |
| `f.animState` | `f.anim.state` |
| `f.animHand` | `f.anim.hand` |
| `f.ultStage` | `f.anim.ultStage` |
| `f.koTimer` | `f.status.koTicks > 0` |

**T1/T2 has no `fighter.buffs`** on the fighter object — buffs are internal to BuffSystem. Actual state lives in `customBag` and `status`. If legacy code reads `f.hasEmpoweredAtk`, T4 code reads `f.customBag.hasEmpoweredAtk`. Don't leave `f.buffs.*`.

### Layer Ownership (reference)

| Layer | Owner | Notes |
|---|---|---|
| Tai passive sparks | `renderTai` | Hero-specific |
| Tai S3 flame shield | `renderTai` (when `ultActive`) | Hero-specific |
| Tai orbiting dragon body + head | `renderTai` (when `ultActive`) | Hero-specific; calls `drawFireDragonHead` internally |
| Abyss_claw claws + glow | `renderAbyssClaw` | Hero-specific (via `clawsGlowing` option) |
| Shadow + ground ring + chevron | `renderHero` (each hero) | Legacy Layer 0 |
| Hit flash | `Renderer._renderFighterOverlays` | Universal — every hero gets it via `status.hitFlashTicks` |
| Fluorescent mark | `Renderer._renderFighterOverlays` | Universal overlay driven by `status.fluorescentMarkTicks` |
| Stun stars | `Renderer._renderFighterOverlays` | Universal — driven by `status.stunTicks` |
| HP bar | `Renderer._drawHpBar` | Universal — direction-aware for T5 |
| Squash/stretch | `Renderer._renderFighters` (wrapper transform) | `ctx.scale(1.16, 0.86)` around hero call |
| KO fade alpha | `Renderer._renderFighters` (wrapper) | `ctx.globalAlpha = koTicks/39` |
| S2 fire_dragon_head projectile | `Renderer._renderProjectiles` via `drawFireDragonHead` | Reuses Tai dragon head draw |

**Key principle:** Renderer has ZERO `heroId ===` branches in overlays. All hero-specific behavior is passed via options. Hero art is per-hero; overlays are universal (V16 §2.6 two-tier VFX).

---

## DELIVERABLES

### 1. `src/game/heroes/abyss_claw.js` (NEW)

Port `renderHeroTopDown` + `drawClawGauntlet` from legacy — verbatim body. Only adaptations listed below.

Export signature:

```js
export function renderAbyssClaw(ctx, size, animState, phaseT, options = {})
```

**Options shape (caller — Renderer — supplies):**

```js
{
  facingAngle,     // number (radians) — from fighter.facingAngle
  zHeight,         // number [0,1] — from fighter.zHeight
  team,            // 'cyan' | 'crimson'
  hand,            // 'right' | 'left' — from fighter.anim.hand
  clawsGlowing,    // boolean — from fighter.customBag.hasEmpoweredAtk
                   //           || fighter.anim.state === 's1' || 's3'
  giantClawScale,  // number — from fighter.customBag.giantClawScale
  ultStage,        // 'right' | 'left' | 'uppercut' — from fighter.anim.ultStage
  ghostTint,       // boolean (for afterimage; default false)
  noGroundRing,    // boolean (default false)
  simTimeSec,      // number (optional — abyss_claw doesn't use currently,
                   //           but pass for consistency)
}
```

**Port notes:**
- Legacy `renderHeroTopDown(ctx, size, animState, phaseT, options)` already reads all these via options — no field-path changes needed INSIDE `renderAbyssClaw`. The caller (Renderer) supplies the correct values from T1/T2 paths.
- No `heroId ===` branches inside — function is abyss_claw-specific by filename.
- Ground ring colors: cyan `#22d3ee` / crimson `#fb7185` (matches legacy).

### 2. `src/game/heroes/tai.js` (NEW)

Port `renderTaiTopDown` + `drawFireDragonHead` from legacy. **Also absorbs Tai's passive sparks + ult shield + orbiting dragon** (per Layer Ownership).

Export signatures:

```js
export function renderTai(ctx, size, animState, phaseT, options = {})
export function drawFireDragonHead(ctx, scale = 1.0, simTimeSec = 0)
```

**`renderTai` options shape:**

```js
{
  facingAngle,        // radians
  zHeight,            // [0,1]
  team,               // 'cyan' | 'crimson'
  hand,               // 'right' | 'left'
  ultActive,          // boolean — fighter.customBag.ultActiveTicks > 0
  ultDragonAngle,     // radians — fighter.customBag.ultDragonAngle
  ghostTint,          // boolean
  noGroundRing,       // boolean
  simTimeSec,         // number — REQUIRED for passive sparks + dragon wave anim
}
```

**`renderTai` internal layer order (matches legacy):**
1. Passive sparks (before shadow — small orbiting spark ring)
2. Shadow + ground ring + facing chevron (legacy Layer 0)
3. Body (legacy Layers 1–5: feet, cape, torso, arms, head/hair crown)
4. Ult flame chains (if `options.ultActive` — legacy Layer 6)
5. Ult flame shield + orbiting dragon (if `options.ultActive`) — AFTER body

**Passive sparks** — legacy uses `simTime * 1.4 + f.passiveSparks[i]` and `simTime * 3.5 + i * 1.25` for orbit angle. T4 uses `options.simTimeSec` in place of global `simTime`. Spark positions `[0, 1.25, 2.5, 3.75, 5.0]` hardcoded (matches legacy).

**Ult shield + dragon** — legacy code shape:

```js
// shield
const shieldGrad = ctx.createRadialGradient(0, 0, 22, 0, 0, 52);
// ... radial orange gradient ...
// orbiting dragon
const orbitR = 76;  // TAI_SPEC.s3.dragonOrbitRadius
const headA = options.ultDragonAngle;
// serpentine body segments — use options.simTimeSec for wave
for (let seg = 10; seg >= 0; seg--) {
  const segA = headA - seg * 0.14;
  const wave = Math.sin(options.simTimeSec * 12 - seg * 0.9) * 5;
  // ... circle per segment ...
}
// dragon head at tip
ctx.save();
ctx.translate(Math.cos(headA) * orbitR, Math.sin(headA) * orbitR);
ctx.rotate(headA + Math.PI * 0.5);
drawFireDragonHead(ctx, 0.55, options.simTimeSec);
ctx.restore();
```

**`drawFireDragonHead` signature change:**
- Legacy: `drawFireDragonHead(ctx, scale = 1.0)` — used global `simTime`
- T4: `drawFireDragonHead(ctx, scale = 1.0, simTimeSec = 0)` — `simTimeSec` as 3rd param
- Backwards compatible: if `simTimeSec` omitted, waves render statically (fine for tests)

**`simTimeSec` derivation (by Renderer):**
- `simTimeSec = getSimTimeMs(world) / 1000` — derived from `world.tick`

### 3. `src/game/heroes/index.js` (NEW)

Registry dispatcher:

```js
import { renderAbyssClaw } from './abyss_claw.js';
import { renderTai, drawFireDragonHead } from './tai.js';

export function renderHero(ctx, size, animState, phaseT, options = {}) {
  const heroId = options.heroId;
  if (heroId === 'tai') return renderTai(ctx, size, animState, phaseT, options);
  if (heroId === 'abyss_claw') return renderAbyssClaw(ctx, size, animState, phaseT, options);
  // Fallback: colored circle (should never happen for known roster)
  const r = size * 0.28;
  ctx.save();
  ctx.fillStyle = options.team === 'crimson' ? '#fb7185' : '#22d3ee';
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export { drawFireDragonHead };
```

**Dispatcher only** — no hero art in this file. `renderHero` is what Renderer calls. `drawFireDragonHead` re-exported so Renderer imports from `./heroes/index.js` (single path).

### 4. Modify `src/game/Renderer.js`

**a) Imports:**

```js
// REMOVE:
// import { renderStubHero } from './StubHeroRenderer.js';

// ADD:
import { renderHero, drawFireDragonHead } from './heroes/index.js';
```

**b) `_renderFighters` — replace stub call with real hero render:**

```js
_renderFighters(ctx, world, simTimeMs, options) {
  const fighters = world.fighters || [];
  const simSec = simTimeMs / 1000;
  for (let i = 0; i < fighters.length; i++) {
    const f = fighters[i];
    const pose = this.animationController.getPose(f, simTimeMs);
    if ((f.isDead || f.hp <= 0) && f.status.koTicks <= 0) continue;

    ctx.save();
    ctx.translate(f.x, f.y);
    if (f.status.koTicks > 0) ctx.globalAlpha = Math.max(0, Math.min(1, f.status.koTicks / 39));

    // Squash/stretch wraps hero art (matches legacy)
    if (f.status.squashTicks > 0) {
      ctx.scale(1.16, 0.86);
    }

    // Hero art
    ctx.save();
    ctx.translate(-48, -48);
    renderHero(ctx, 96, f.anim.state, pose.phaseT, {
      heroId: f.heroId,
      team: f.team,
      facingAngle: f.facingAngle,
      zHeight: f.zHeight,
      hand: f.anim.hand,
      ultStage: f.anim.ultStage,
      clawsGlowing: f.heroId === 'abyss_claw'
        ? (f.customBag.hasEmpoweredAtk || f.anim.state === 's1' || f.anim.state === 's3')
        : false,
      giantClawScale: f.heroId === 'abyss_claw' ? f.customBag.giantClawScale : 1.0,
      ultActive: f.heroId === 'tai' ? (f.customBag.ultActiveTicks > 0) : false,
      ultDragonAngle: f.heroId === 'tai' ? f.customBag.ultDragonAngle : 0,
      simTimeSec: simSec,
    });
    ctx.restore();

    ctx.restore();

    // Universal overlays (drawn after hero body)
    this._renderFighterOverlays(ctx, f, simTimeMs);

    // Hitbox debug (T3 preserved)
    if (options.showHitbox && !f.isDead && f.hp > 0) {
      // T3 code unchanged
    }
  }
}
```

**c) New `_renderFighterOverlays`:**

```js
_renderFighterOverlays(ctx, f, simTimeMs) {
  // Hit flash — additive white circle
  if (f.status.hitFlashTicks > 0) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Fluorescent mark (abyss_claw emp ATK)
  if (f.status.fluorescentMarkTicks > 0) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.status.fluorescentMarkAngle || 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, f.status.fluorescentMarkTicks / 60);
    ctx.strokeStyle = '#f0abfc';
    ctx.shadowColor = '#d946ef';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-16, i * 7 - 4);
      ctx.lineTo(16, i * 7 + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Stun stars (orbit driven by simTimeMs)
  if (f.status.stunTicks > 0) {
    const simSec = simTimeMs / 1000;
    for (let i = 0; i < 3; i++) {
      const a = simSec * 6 + (i * Math.PI * 2) / 3;
      ctx.save();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(
        f.x + Math.cos(a) * 24,
        f.y + Math.sin(a) * 14 - 24,
        4,
        0, Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }
  }

  // HP bar
  this._drawHpBar(ctx, f, 'up');
}

_drawHpBar(ctx, fighter, direction = 'up') {
  const hpRatio = fighter.maxHp > 0
    ? Math.max(0, Math.min(1, fighter.hp / fighter.maxHp))
    : 0;
  const teamColor = fighter.team === 'crimson' ? '#fb7185' : '#22d3ee';

  const barW = 52, barH = 6;
  const offsets = {
    up:    { x: 0, y: -44 },
    down:  { x: 0, y: 32 },
    left:  { x: -40, y: 0 },
    right: { x: 40, y: 0 },
  };
  const off = offsets[direction] || offsets.up;

  ctx.save();
  ctx.translate(fighter.x + off.x, fighter.y + off.y);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(-barW / 2, -barH / 2, barW, barH);
  ctx.fillStyle = teamColor;
  ctx.fillRect(-barW / 2 + 1, -barH / 2 + 1, (barW - 2) * hpRatio, barH - 2);
  ctx.restore();
}
```

**HP bar `direction` contract:**
- Accepted values: `'up' | 'down' | 'left' | 'right'` (string cardinal, not radians)
- Default: `'up'`
- **T4: always `'up'`** — `_drawHpBar` is called with hardcoded `'up'`. No per-fighter variance.
- **T5 will extend:** `Renderer.render(world, options)` gains `options.hpBarDirections = { p1: 'up', p2: 'down' }`; `_renderFighterOverlays` will look up `options.hpBarDirections[f.id]` with fallback `'up'`.
- **T4's `_drawHpBar` already accepts all 4 cardinals** — T5 only changes the call site.
- **HP bar is NOT in `Renderer.render` options in T4** — that's T5's extension. T4's render options remain `{ showHitbox }` (T3's shape).

**d) `_renderProjectiles` — use `drawFireDragonHead`:**

```js
_renderProjectiles(ctx, world, simSec) {
  const projectiles = world.projectiles || [];
  for (let i = 0; i < projectiles.length; i++) {
    const pr = projectiles[i];
    const angle = pr.angle ?? Math.atan2(pr.vy || 0, pr.vx || 1);
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(angle);

    if (pr.type === 'fire_dragon_head') {
      drawFireDragonHead(ctx, 1.15, simSec);
    } else {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius || 20, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
```

### 5. Delete `src/game/StubHeroRenderer.js`

```bash
rm src/game/StubHeroRenderer.js
```

### 6. `tests/t4_heroes.test.js` (NEW)

4 tests, `node --test`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { renderAbyssClaw } from '../src/game/heroes/abyss_claw.js';
import { renderTai, drawFireDragonHead } from '../src/game/heroes/tai.js';
import { renderHero } from '../src/game/heroes/index.js';

function mockCtx() {
  const calls = [];
  const track = (name) => (...args) => { calls.push([name, args]); };
  return {
    _calls: calls,
    save: track('save'), restore: track('restore'),
    translate: track('translate'), rotate: track('rotate'), scale: track('scale'),
    beginPath: track('beginPath'), closePath: track('closePath'),
    moveTo: track('moveTo'), lineTo: track('lineTo'),
    quadraticCurveTo: track('quadraticCurveTo'),
    arc: track('arc'), ellipse: track('ellipse'),
    fill: track('fill'), stroke: track('stroke'),
    fillRect: track('fillRect'), strokeRect: track('strokeRect'),
    roundRect: track('roundRect'),
    fillText: track('fillText'), strokeText: track('strokeText'),
    createRadialGradient: () => ({ addColorStop() {} }),
    drawImage: track('drawImage'),
    setTransform: track('setTransform'),
    clip: track('clip'), rect: track('rect'),
    globalCompositeOperation: 'source-over',
    globalAlpha: 1,
    fillStyle: '', strokeStyle: '',
    lineWidth: 1, shadowColor: '', shadowBlur: 0,
    lineCap: 'butt', font: '', textAlign: 'center',
  };
}

test('hero renderers and dispatcher are functions', () => {
  assert.equal(typeof renderAbyssClaw, 'function');
  assert.equal(typeof renderTai, 'function');
  assert.equal(typeof drawFireDragonHead, 'function');
  assert.equal(typeof renderHero, 'function');
});

test('hero renderers draw across all animStates', () => {
  const states = ['idle', 'move', 'atk', 'empAtk', 's1', 's2', 's3'];
  for (const state of states) {
    const ctx1 = mockCtx();
    renderAbyssClaw(ctx1, 96, state, 0.5, {
      facingAngle: 0, zHeight: 0, team: 'cyan',
      hand: 'right', clawsGlowing: state === 's1', giantClawScale: 1.0,
      ultStage: 'right', simTimeSec: 1.0,
    });
    assert.ok(ctx1._calls.length > 0, `abyss_claw ${state} drew nothing`);

    const ctx2 = mockCtx();
    renderTai(ctx2, 96, state, 0.5, {
      facingAngle: 0, zHeight: 0, team: 'crimson',
      hand: 'right', ultActive: state === 's3', ultDragonAngle: 0,
      simTimeSec: 1.0,
    });
    assert.ok(ctx2._calls.length > 0, `tai ${state} drew nothing`);
  }
});

test('renderHero dispatches heroId and falls back for unknown', () => {
  const ctx1 = mockCtx();
  renderHero(ctx1, 96, 'idle', 0.5, { heroId: 'tai', team: 'cyan', facingAngle: 0, simTimeSec: 1 });
  assert.ok(ctx1._calls.length > 0);

  const ctx2 = mockCtx();
  renderHero(ctx2, 96, 'idle', 0.5, { heroId: 'abyss_claw', team: 'crimson', facingAngle: 0, simTimeSec: 1 });
  assert.ok(ctx2._calls.length > 0);

  const ctx3 = mockCtx();
  renderHero(ctx3, 96, 'idle', 0.5, { heroId: 'unknown_hero_xyz', team: 'cyan', facingAngle: 0 });
  assert.ok(ctx3._calls.length > 0, 'unknown hero must still draw fallback');
});

test('src/game/heroes/** respects import boundary and timing rules', () => {
  const dir = path.resolve('src/game/heroes');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
  assert.ok(files.length >= 3, 'Expected abyss_claw.js, tai.js, index.js');

  for (const file of files) {
    const content = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.equal(/\bDate\.now\s*\(/.test(content), false, `${file} must not call Date.now()`);
    assert.equal(/\bperformance\.now\s*\(/.test(content), false, `${file} must not call performance.now()`);

    const importMatches = content.matchAll(/from\s+['"]([^'"]+)['"]/g);
    for (const m of importMatches) {
      const spec = m[1];
      if (spec.includes('/logic/')) {
        assert.ok(
          spec.endsWith('/logic/Constants.js'),
          `${file} imported disallowed logic module: ${spec}`
        );
      }
    }
  }
});
```

---

## ACCEPTANCE CRITERIA

- **AC1:** All 6 deliverables exist (3 new hero files, modified Renderer, deleted StubHeroRenderer, new test file)
- **AC2:** `npm test` passes — expect **35/35** (31 T1–T3 + 4 T4), exit 0
- **AC3:** Zero forbidden tokens in `src/logic/**` (unchanged) AND no `Date.now()` / `performance.now()` in `src/game/heroes/**`
- **AC4:** No file > 250 LOC in `src/logic/**` (unchanged)
- **AC5:** `git diff src/logic/` is empty (T4 must not touch logic)
- **AC6:** Browser manual check — heroes show real art (spiky crimson hair for Tai, purple clawed gauntlets for abyss_claw)
- **AC7:** Abyss_claw S3 (Space/R) shows giant 1.85× claws
- **AC8:** Tai S3 shows orange flame shield + orbiting dragon
- **AC9:** Abyss_claw S1 → ATK shows purple glow on claws (emp path works)
- **AC10:** Fluorescent marks show on hit target after abyss_claw emp ATK
- **AC11:** HP bar renders above each fighter; `_drawHpBar(ctx, fighter, direction)` accepts `'up' | 'down' | 'left' | 'right'` (T4 always passes `'up'`)
- **AC12:** No yellow arc on action states (T3 stub animation gone)

---

## OUT OF SCOPE

- No audio
- No mobile controls / joystick / touch
- No Studio / preview UI
- No VfxManager refactor
- No new heroes beyond abyss_claw + tai
- No UI menus / HUD changes beyond what's needed
- No `src/logic/**` changes
- No T1/T2/T3 test changes
- **No HP bar direction wiring in `Renderer.render` options yet** — that's T5. T4 only adds the `_drawHpBar` param.

---

## EVIDENCE PACKAGE

```
EVIDENCE/T4/
  manifest.json               { ticket, date_utc, files:[{path,sha256,loc}], commands_run:[...] }
  REPORT.md                   PASS/FAIL table per AC1-AC12
  tests/output.txt            raw node --test output (35 pass, exit 0)
  audits/forbidden_tokens.txt raw grep src/logic/** + src/game/heroes/**
  audits/loc.txt              raw wc -l src/logic/**
  audits/git_diff_logic.txt   raw git diff src/logic/ (must be empty)
  deviations.md               any new deviation, or "none"
```

---

## WHEN DONE

1. Reply with the REPORT.md PASS/FAIL table.
2. Reply with the manifest.json file list.
3. Reply with any deviations.md entries.
4. Reply with manual browser-check steps the user should run.
5. STOP. Do not start T4.5.

---

## QUICK REFERENCE — Common Legacy → T4 Pitfalls

1. **`f.hasEmpoweredAtk`** in legacy → read from `options.clawsGlowing` (caller passes `f.customBag.hasEmpoweredAtk`). Do NOT read `f.hasEmpoweredAtk` or `f.buffs.*` inside hero renderer.
2. **`f.ultActiveTimer`** (seconds in legacy) → `options.ultActive` boolean (caller passes `f.customBag.ultActiveTicks > 0`).
3. **`f.ultDragonAngle`** → `options.ultDragonAngle` (caller passes `f.customBag.ultDragonAngle`).
4. **`f.giantClawScale`** → `options.giantClawScale` (caller passes `f.customBag.giantClawScale`).
5. **Global `simTime`** in legacy → `options.simTimeSec` (caller passes `simTimeMs / 1000`).
6. **`f.angle`** → `options.facingAngle` (caller passes `f.facingAngle`).
7. **`f.stunTimer`** etc. → NOT read in hero renderer. Overlays (stun stars, hit flash, fluorescent marks) are in `Renderer._renderFighterOverlays`, driven by `f.status.stunTicks` etc.
8. **`f.animState` / `f.animHand` / `f.ultStage`** → `animState` is a param (2nd arg = `f.anim.state`), `options.hand` = `f.anim.hand`, `options.ultStage` = `f.anim.ultStage`.
9. **Legacy HP bar** in stub hero renderer → REMOVED. HP bar is now drawn in `Renderer._drawHpBar`.
10. **Legacy "yellow action arc"** in stub hero renderer → REMOVED. Real hero art has swing arcs only for specific states (abyss_claw empAtk, s2, s3, tai atk, s1, s2, s3 — all in the legacy renderers themselves).