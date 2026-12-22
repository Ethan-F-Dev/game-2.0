# TICKET PACKET T5 — Campus MOBA V16 Rebuild

## ROLE

You are a senior engineer executing exactly one ticket (T5) in the Campus MOBA V16 rebuild. You have no memory of prior tickets. Everything you need is in this packet.

## HARD RULES (violating any voids the ticket)

1. `src/logic/**` imports NOTHING from `src/game/**`, `src/ui/**`, or any browser API. **Do NOT modify `src/logic/**` in this ticket.**
2. `src/game/**` imports only pure constants from `src/logic/Constants.js` + sibling `src/game/*` modules. No stateful logic imports.
3. `src/ui/**` (NEW layer in this ticket) — DOM/Canvas-adjacent UI. MAY use `document`, `window`, `performance.now()`, `requestAnimationFrame`. **CANNOT import World, Fighter, DamagePipeline, BotController, or any stateful logic module.** MAY import from `src/logic/Constants.js` only.
4. All simulation timing is integer 60 Hz ticks. Presentation derives `phaseT` from `world.simTimeMs` (unchanged from T3).
5. Arena is 1280×720 centered at (0, 0).
6. No new dependencies.
7. Do not edit `src/logic/**`, `src/game/heroes/**`, `src/game/VfxManager.js`, `src/game/BackgroundManager.js`, `src/game/ViewportSync.js`, `src/game/AnimationController.js`, `tests/t1*`, `tests/t2*`, `tests/t3*`, `tests/t4*`, `tests/t4_5*`, `tests/t4_6*`, or `EVIDENCE/T0..T4.6/`.
8. Files in `src/ui/**` — no LOC limit (only `src/logic/**` has the 250 cap).
9. Rendering must not change except `Renderer._renderFighterOverlays` accepting `options.hpBarDirections`.

## PROJECT STATE

- T0–T4.6 CLOSED. **55/55 tests pass.**
- Playable in browser — bot P1 vs P2, real hero art, combat systems 2.0, balanced heroes.
- Current `src/main.js`: fixed 60 Hz accumulator loop, keyboard (WASD + J/Q/E/Space) + mouse aim for P1, BotController for P2. Single-player only.
- `src/game/Renderer.js` — `_drawHpBar(ctx, fighter, direction)` already accepts `'up' | 'down' | 'left' | 'right'` since T4, but `_renderFighterOverlays` hardcodes `'up'` at the call site (line ~165). **This ticket must plumb `options.hpBarDirections` through.**
- `src/game/ViewportSync.js` — has `resize()` listener wired on `window.resize` + `ResizeObserver` on `#stageWrap`. iPad rotation triggers `resize`. No changes needed for T5 rotation.
- `src/logic/World.js` — `world.step(inputsById)` where `inputsById = { p1: { moveX, moveY, aimAngle, cast }, p2: {...} }`. Same for both modes.
- **No touch controls exist yet.** No mode selector exists yet. All new in T5.

## T5: Mobile Controls + Same-Device 1v1

### Objective

Add touch input (virtual joystick + skill buttons) that works on mobile devices alongside existing keyboard+mouse. Add **three play modes** with a mode selector. Support **same-device 1v1** — two players on one iPad, each with their own controls, plus HP bar direction per seat so each player sees their own HP bar pointing toward the opponent's side.

### User Requirements (verbatim)

- "the game should be based on mobile"
- "the buttons and skill should be usable on both kinds of device, should also have a joystick and buttons on the screen for mobile when on mobile"
- "when on same device 1v1 mobile, there should be two sets of buttons and joystick on each side"
- "when in same device, Health bar of the character of the player should be on top of the character he controls, i.e. player1 should see character1 with health bar on top and see character2's with health bar on bottom. i.e. if player one(p1) plays on ipad's side 1(s1) and p2 at s2. Then character one(c1)'s hp bar should be between c1 and s2 while c2's hp bar is between c2 and s1."
- "While in online has not such limit, just all on top."
- "Note that be aware of ipad can turn screen directions, make sure no bug."

### Mode Definitions (3 modes)

| Mode ID | Description | P1 controls | P2 controls | HP bar directions |
|---|---|---|---|---|
| `bot_1v1` | P1 human vs bot | single touch or keyboard+mouse | bot (BotController) | `{ p1: 'up', p2: 'up' }` |
| `dual_180` | Same-device 2P — P1 bottom, P2 top (opposite sides) | P1 bottom half | P2 top half (rotated 180°) | `{ p1: 'up', p2: 'down' }` |
| `dual_90` | Same-device 2P — P1 left, P2 right | P1 left half | P2 right half | `{ p1: 'right', p2: 'left' }` |

**HP bar direction contract** (from user requirement — "between c1 and s2"):
- `'up'` = bar above character (facing the top-seated player)
- `'down'` = bar below character (facing the bottom-seated player)
- `'left'` / `'right'` = bar to left/right of character (facing the left/right-seated player)

For `dual_180` (P1 at bottom, P2 at top):
- C1's bar goes **up** (toward P2/top)
- C2's bar goes **down** (toward P1/bottom)

For `dual_90` (P1 at left, P2 at right):
- C1's bar goes **right** (toward P2/right)
- C2's bar goes **left** (toward P1/left)

### Input Routing

| Mode | P1 input source | P2 input source |
|---|---|---|
| `bot_1v1` | human (keyboard+mouse or touch joystick+buttons) | BotController.decide |
| `dual_180` | P1 InputState (touch joystick bottom-left, buttons bottom-right) | P2 InputState (touch joystick top-right rotated 180°, buttons top-left rotated 180°) |
| `dual_90` | P1 InputState (touch joystick bottom-left, buttons top-left) | P2 InputState (touch joystick bottom-right, buttons top-right) |

**Aim on touch** — auto-aim at nearest enemy. Compute `aimAngle = atan2(nearestEnemy.y - self.y, nearestEnemy.x - self.x)` per tick. Keyboard+mouse keeps mouse aim.

### Touch Detection

Show touch controls if `navigator.maxTouchPoints > 0` OR `'ontouchstart' in window`. On non-touch desktops, controls hidden but keyboard+mouse still works. (User may be on a touchscreen laptop — both can work together, no harm.)

### Inputs (upload these 10 files)

1. `src/main.js` — file to modify (wire InputState + ModeSelector + TouchControls)
2. `src/game/Renderer.js` — file to modify (accept `options.hpBarDirections`)
3. `src/game/ViewportSync.js` — context (rotation handled via resize)
4. `src/game/AnimationController.js` — context
5. `src/logic/World.js` — context (step input shape)
6. `src/logic/WorldInput.js` — context (input shape confirmation)
7. `src/logic/Constants.js` — context (arena dimensions, spec defaults)
8. `index.html` — file to modify (add touch controls + mode selector markup)
9. `src/game/heroes/index.js` — context (renderer dispatcher)
10. `tests/t4_6_balance.test.js` — context (test style reference)

### Backwards Compat

- `bot_1v1` mode is the default on page load — same as current T4.6 behavior
- Keyboard W/A/S/D/arrows → P1 move (unchanged)
- Keyboard J/F/Q/G/E/H/Space/R → P1 atk/s1/s2/s3 (unchanged)
- Mouse aim → P1 aim (unchanged, bot_1v1 and dual modes)
- HP bar direction defaults to `'up'` if `options.hpBarDirections` is absent (T4 default preserved)

---

## DELIVERABLES

### 1. `src/ui/InputState.js` (NEW — pure logic, testable)

Per-player input state machine. No DOM.

```js
// src/ui/InputState.js — Per-player input state (pure logic, no DOM)

export class InputState {
  constructor() {
    this.moveX = 0;
    this.moveY = 0;
    this.pendingCast = null;
  }

  setMovement(x, y) {
    const mag = Math.hypot(x, y);
    if (mag > 0.05) {
      this.moveX = x / mag;
      this.moveY = y / mag;
    } else {
      this.moveX = 0;
      this.moveY = 0;
    }
  }

  queueCast(slot) {
    if (slot === 'atk' || slot === 's1' || slot === 's2' || slot === 's3') {
      this.pendingCast = slot;
    }
  }

  consume() {
    const out = {
      moveX: this.moveX,
      moveY: this.moveY,
      cast: this.pendingCast,
    };
    this.pendingCast = null;
    return out;
  }

  reset() {
    this.moveX = 0;
    this.moveY = 0;
    this.pendingCast = null;
  }
}
```

### 2. `src/ui/LayoutManager.js` (NEW — pure logic, testable)

Mode definitions + HP bar direction + spawn positions + control layout.

```js
// src/ui/LayoutManager.js — Mode definitions & layout math (pure logic, no DOM)

export const MODES = Object.freeze({
  BOT_1V1: 'bot_1v1',
  DUAL_180: 'dual_180',
  DUAL_90: 'dual_90',
});

export const VALID_MODES = Object.freeze([MODES.BOT_1V1, MODES.DUAL_180, MODES.DUAL_90]);

export function isDualMode(mode) {
  return mode === MODES.DUAL_180 || mode === MODES.DUAL_90;
}

export function computeHpBarDirections(mode) {
  if (mode === MODES.DUAL_180) return { p1: 'up', p2: 'down' };
  if (mode === MODES.DUAL_90) return { p1: 'right', p2: 'left' };
  return { p1: 'up', p2: 'up' };
}

export function computeSpawnPositions(mode) {
  // Same spawn for all modes — P1 left of arena, P2 right
  return {
    p1: { x: -240, y: 0, facingAngle: 0 },
    p2: { x: 240, y: 0, facingAngle: Math.PI },
  };
}

export function computeControlLayout(mode) {
  // Returns CSS-fragment anchor hints (not pixel-exact — CSS handles final placement)
  // Each seat: { joystick: anchor, buttons: anchor, rotated: bool }
  if (mode === MODES.BOT_1V1) {
    return {
      p1: { joystick: 'bottom-left', buttons: 'bottom-right', rotated: false, visible: true },
      p2: null,
    };
  }
  if (mode === MODES.DUAL_180) {
    return {
      p1: { joystick: 'bottom-left', buttons: 'bottom-right', rotated: false, visible: true },
      p2: { joystick: 'top-right', buttons: 'top-left', rotated: true, visible: true },
    };
  }
  if (mode === MODES.DUAL_90) {
    return {
      p1: { joystick: 'bottom-left', buttons: 'top-left', rotated: false, visible: true },
      p2: { joystick: 'bottom-right', buttons: 'top-right', rotated: false, visible: true },
    };
  }
  return { p1: null, p2: null };
}
```

### 3. `src/ui/TouchControls.js` (NEW — DOM, joystick + buttons)

Creates DOM elements for a single player's controls (joystick + 4 skill buttons). Binds pointer events to callbacks.

```js
// src/ui/TouchControls.js — Virtual joystick + skill buttons for one player

export function createTouchControls({
  container,
  playerId,
  onMove,
  onCast,
  anchor = 'bottom-left',
  rotated = false,
  visible = true,
}) {
  // Anchor CSS: bottom-left | bottom-right | top-left | top-right
  const anchorCss = {
    'bottom-left': 'bottom:20px;left:20px;',
    'bottom-right': 'bottom:20px;right:20px;',
    'top-left': 'top:20px;left:20px;',
    'top-right': 'top:20px;right:20px;',
  }[anchor] || 'bottom:20px;left:20px;';

  const root = document.createElement('div');
  root.className = 'touch-controls';
  root.dataset.player = playerId;
  root.style.cssText = `position:absolute;${anchorCss}z-index:50;pointer-events:none;` +
    (rotated ? 'transform:rotate(180deg);' : '');
  root.style.display = visible ? 'block' : 'none';

  // Joystick
  const joy = document.createElement('div');
  joy.className = 'touch-joystick';
  joy.style.cssText = `
    position:absolute;bottom:0;left:0;width:110px;height:110px;
    border-radius:50%;background:rgba(30,41,59,0.45);
    border:2px solid rgba(148,163,184,0.5);
    pointer-events:auto;touch-action:none;
  `;
  const knob = document.createElement('div');
  knob.style.cssText = `
    position:absolute;width:44px;height:44px;border-radius:50%;
    background:rgba(216,180,254,0.75);
    left:33px;top:33px;pointer-events:none;
  `;
  joy.appendChild(knob);
  root.appendChild(joy);

  let activePointerId = null;
  const maxR = 34;

  const onJoyDown = (e) => {
    activePointerId = e.pointerId;
    joy.setPointerCapture(activePointerId);
    e.preventDefault();
    handleJoyMove(e);
  };
  const onJoyMove = (e) => {
    if (e.pointerId !== activePointerId) return;
    handleJoyMove(e);
  };
  const onJoyUp = (e) => {
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
    knob.style.transform = 'translate(0px,0px)';
    onMove(0, 0);
  };
  const handleJoyMove = (e) => {
    const rect = joy.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const nx = dx / maxR;
    const ny = dy / maxR;
    // Account for rotated controls (P2 top seat sees rotated screen)
    onMove(rotated ? -nx : nx, rotated ? -ny : ny);
  };

  joy.addEventListener('pointerdown', onJoyDown);
  joy.addEventListener('pointermove', onJoyMove);
  joy.addEventListener('pointerup', onJoyUp);
  joy.addEventListener('pointercancel', onJoyUp);

  // Skill buttons row (positioned to the right of joystick)
  const buttons = document.createElement('div');
  buttons.className = 'touch-buttons';
  buttons.style.cssText = `
    position:absolute;bottom:0;left:130px;display:flex;gap:8px;
    pointer-events:auto;
  `;

  const slots = [
    { slot: 'atk', label: 'ATK', color: '#a855f7' },
    { slot: 's1',  label: 'S1',  color: '#7e22ce' },
    { slot: 's2',  label: 'S2',  color: '#7e22ce' },
    { slot: 's3',  label: 'S3',  color: '#c026d3' },
  ];
  for (const { slot, label, color } of slots) {
    const btn = document.createElement('button');
    btn.className = `touch-btn touch-btn-${slot}`;
    btn.textContent = label;
    btn.style.cssText = `
      width:56px;height:56px;border-radius:50%;border:2px solid ${color};
      background:rgba(36,21,59,0.85);color:#fff;font-weight:800;font-size:11px;
      touch-action:manipulation;cursor:pointer;
    `;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onCast(slot);
    });
    buttons.appendChild(btn);
  }
  root.appendChild(buttons);

  container.appendChild(root);

  return {
    root,
    setVisible(v) { root.style.display = v ? 'block' : 'none'; },
    destroy() {
      joy.removeEventListener('pointerdown', onJoyDown);
      joy.removeEventListener('pointermove', onJoyMove);
      joy.removeEventListener('pointerup', onJoyUp);
      joy.removeEventListener('pointercancel', onJoyUp);
      root.remove();
    },
  };
}
```

**Note on coordinates:** The packet leaves final pixel positions loose — the anchors (`bottom-left`, `top-right`, etc.) determine which corner of the viewport the controls sit in. Gemini may tune the button row offset (currently `left:130px` from joystick anchor). If the touch controls feel cramped on iPad portrait mode, Gemini may adjust. Non-blocking.

### 4. `src/ui/ModeSelector.js` (NEW — DOM, mode toggle)

Simple 3-button selector. Emits mode change.

```js
// src/ui/ModeSelector.js — Mode selector UI (bot_1v1 | dual_180 | dual_90)

import { MODES } from './LayoutManager.js';

export function createModeSelector({ container, initialMode = MODES.BOT_1V1, onChange }) {
  const root = document.createElement('div');
  root.className = 'mode-selector';
  root.style.cssText = `
    position:fixed;top:8px;left:50%;transform:translateX(-50%);
    display:flex;gap:6px;z-index:60;background:rgba(15,23,42,0.8);
    padding:6px;border-radius:8px;border:1px solid #334166;
  `;

  const labels = {
    [MODES.BOT_1V1]: '🤖 Bot 1v1',
    [MODES.DUAL_180]: '👥 2P 180°',
    [MODES.DUAL_90]:  '👥 2P ±90°',
  };

  let current = initialMode;
  const buttons = {};

  for (const mode of Object.values(MODES)) {
    const btn = document.createElement('button');
    btn.textContent = labels[mode];
    btn.dataset.mode = mode;
    btn.style.cssText = `
      padding:6px 10px;font-size:11px;font-weight:700;border-radius:6px;
      border:1px solid #334166;background:#1a2238;color:#cbd5e1;cursor:pointer;
    `;
    btn.addEventListener('click', () => {
      if (mode === current) return;
      current = mode;
      updateActive();
      onChange(mode);
    });
    buttons[mode] = btn;
    root.appendChild(btn);
  }

  function updateActive() {
    for (const [mode, btn] of Object.entries(buttons)) {
      if (mode === current) {
        btn.style.background = '#4c1d95';
        btn.style.borderColor = '#d8b4fe';
        btn.style.color = '#ffffff';
      } else {
        btn.style.background = '#1a2238';
        btn.style.borderColor = '#334166';
        btn.style.color = '#cbd5e1';
      }
    }
  }
  updateActive();

  container.appendChild(root);

  return {
    root,
    setMode(mode) { current = mode; updateActive(); },
    destroy() { root.remove(); },
  };
}
```

### 5. Modify `src/game/Renderer.js` — accept `options.hpBarDirections`

**Only change is in `_renderFighterOverlays` call chain.** Find this section:

```js
_renderFighters(ctx, world, simTimeMs, options) {
  // ...
  this._renderFighterOverlays(ctx, f, simTimeMs);  // ← needs options
  // ...
}

_renderFighterOverlays(ctx, f, simTimeMs) {
  // ...
  this._drawHpBar(ctx, f, 'up');  // ← hardcoded
  // ...
}
```

**Change to:**

```js
_renderFighters(ctx, world, simTimeMs, options) {
  // ...
  this._renderFighterOverlays(ctx, f, simTimeMs, options);
  // ...
}

_renderFighterOverlays(ctx, f, simTimeMs, options = {}) {
  // ... (hit flash, fluorescent mark, stun stars — unchanged)
  const dir = (options.hpBarDirections && options.hpBarDirections[f.id]) || 'up';
  this._drawHpBar(ctx, f, dir);
}
```

**No other Renderer changes.** All existing T3/T4 tests still pass (`options.hpBarDirections` absent → defaults `'up'`).

### 6. Modify `src/main.js` — wire mode + input + controls

**Key changes:**

**a) Import additions:**
```js
import { InputState } from './ui/InputState.js';
import {
  MODES, computeHpBarDirections, computeSpawnPositions,
  computeControlLayout, isDualMode,
} from './ui/LayoutManager.js';
import { createTouchControls } from './ui/TouchControls.js';
import { createModeSelector } from './ui/ModeSelector.js';
```

**b) State additions:**
```js
let currentMode = MODES.BOT_1V1;
const inputStates = {
  p1: new InputState(),
  p2: new InputState(),
};
let p1Controls = null;
let p2Controls = null;
let modeSelector = null;
```

**c) Touch detection:**
```js
const IS_TOUCH = (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
  || (typeof window !== 'undefined' && 'ontouchstart' in window);
```

**d) Rebuild controls on mode change:**
```js
function rebuildTouchControls() {
  if (p1Controls) { p1Controls.destroy(); p1Controls = null; }
  if (p2Controls) { p2Controls.destroy(); p2Controls = null; }

  const layout = computeControlLayout(currentMode);
  if (!IS_TOUCH || !layout.p1) return;

  if (layout.p1.visible) {
    p1Controls = createTouchControls({
      container: document.body,
      playerId: 'p1',
      onMove: (x, y) => inputStates.p1.setMovement(x, y),
      onCast: (slot) => inputStates.p1.queueCast(slot),
      anchor: layout.p1.joystick,
      rotated: layout.p1.rotated,
    });
  }
  if (layout.p2 && layout.p2.visible) {
    p2Controls = createTouchControls({
      container: document.body,
      playerId: 'p2',
      onMove: (x, y) => inputStates.p2.setMovement(x, y),
      onCast: (slot) => inputStates.p2.queueCast(slot),
      anchor: layout.p2.joystick,
      rotated: layout.p2.rotated,
    });
  }
}
```

**e) Mode change handler:**
```js
function onModeChange(newMode) {
  currentMode = newMode;
  rebuildTouchControls();
  createMatch();  // reset match with new mode
}

modeSelector = createModeSelector({
  container: document.body,
  initialMode: currentMode,
  onChange: onModeChange,
});
rebuildTouchControls();
```

**f) `createMatch` — use spawn positions:**
```js
function createMatch(seed = 1337) {
  const spawns = computeSpawnPositions(currentMode);
  world = new World({
    seed,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', ...spawns.p1 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', ...spawns.p2 },
    ],
  });
  syncSimTime(world);
  // Reset input states
  inputStates.p1.reset();
  inputStates.p2.reset();
  // (bot logic — only used in bot_1v1)
  if (currentMode === MODES.BOT_1V1) {
    botP2 = new BotController({ fighterId: 'p2', difficulty: 'normal' });
  } else {
    botP2 = null;
  }
  // (clear scars, reset VFX, hide banner — unchanged from T4)
  // ...
}
```

**g) `buildHumanInput` → use `inputStates.p1` + auto-aim on touch:**
```js
function buildPlayerInput(playerId, fighter) {
  const state = inputStates[playerId];

  // Keyboard state for P1 only (unchanged)
  if (playerId === 'p1' && !IS_TOUCH) {
    // ... existing keyboard + mouse logic ...
    // returns { moveX, moveY, aimAngle, cast }
  }

  // Touch input path
  const baseInput = state.consume();

  // Aim: auto-aim at nearest enemy if touch. Keyboard+mouse keeps mouse aim.
  let aimAngle = fighter ? fighter.facingAngle : 0;
  if (IS_TOUCH) {
    const enemy = world.findNearestEnemy(fighter);
    if (enemy) aimAngle = Math.atan2(enemy.y - fighter.y, enemy.x - fighter.x);
  } else if (pointerWorld.active && fighter) {
    aimAngle = Math.atan2(pointerWorld.y - fighter.y, pointerWorld.x - fighter.x);
  }

  return {
    moveX: baseInput.moveX,
    moveY: baseInput.moveY,
    aimAngle,
    cast: baseInput.cast,
  };
}
```

**h) Loop input routing — dual vs bot:**
```js
// Inside fixed-step while loop:
const p1 = world.getFighter('p1');
const p2 = world.getFighter('p2');

const p1Input = buildPlayerInput('p1', p1);

let p2Input;
if (isDualMode(currentMode)) {
  p2Input = buildPlayerInput('p2', p2);
} else if (botP2) {
  p2Input = botP2.decide(world, 'p2');
} else {
  p2Input = null;
}

world.step({ p1: p1Input, p2: p2Input });
```

**i) Render options — hp bar directions:**
```js
// In render call:
renderer.render(world, {
  showHitbox,
  hpBarDirections: computeHpBarDirections(currentMode),
});
```

**j) Keyboard bindings — must set `inputStates.p1` directly (not just `queuedActions`):**
```js
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  // Movement handled in buildHumanInput via `keys` lookup (unchanged)
  // Casts → route to input state
  if (k === 'j' || k === 'f') inputStates.p1.queueCast('atk');
  if (k === 'q' || k === 'g') inputStates.p1.queueCast('s1');
  if (k === 'e' || k === 'h') inputStates.p1.queueCast('s2');
  if (k === ' ' || k === 'r') {
    e.preventDefault();
    inputStates.p1.queueCast('s3');
  }
});
```

**Note:** the previous `queuedActions` mechanism can be removed — `InputState.queueCast` replaces it. `buildHumanInput` must NOT re-consume `inputStates.p1` twice; keyboard path should consume via the same `inputStates.p1.consume()` used by touch path (single source of truth). Simplify: keyboard sets `inputStates.p1.queueCast(slot)` and movement is read from `keys`; touch sets state directly. Both paths converge on `inputStates.p1.consume()` in `buildPlayerInput`.

**k) Match end banner — unchanged behavior.**

**Full integration is a significant refactor of `main.js`.** Gemini should preserve all T4.6 behavior (bot_1v1 as default, keyboard+mouse working) while adding the new modes and touch controls. Existing 55 tests do not test main.js directly, so they will pass unchanged.

### 7. Modify `index.html` — add touch controls + mode selector containers

Add a `<div id="touchRoot">` for touch controls and `<div id="modeSelectorRoot">` for mode selector, before the `<script>` tag:

```html
<!-- Touch controls container -->
<div id="touchRoot" style="position:fixed;inset:0;pointer-events:none;z-index:40;"></div>
<!-- Mode selector container -->
<div id="modeSelectorRoot" style="position:fixed;inset:0;pointer-events:none;z-index:50;"></div>
```

`pointer-events:none` on the outer wrappers so touches pass through to canvas; actual control elements set `pointer-events:auto` inline (done in TouchControls.js).

`src/main.js` uses `document.getElementById('touchRoot')` and `document.getElementById('modeSelectorRoot')` as containers.

### 8. `tests/t5_ui.test.js` (NEW)

Pure logic tests for InputState + LayoutManager + Renderer option plumbing. No DOM needed.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { InputState } from '../src/ui/InputState.js';
import {
  MODES, VALID_MODES,
  computeHpBarDirections, computeSpawnPositions,
  computeControlLayout, isDualMode,
} from '../src/ui/LayoutManager.js';

test('InputState: setMovement normalizes non-zero vectors', () => {
  const s = new InputState();
  s.setMovement(3, 4);
  assert.ok(Math.abs(s.moveX - 0.6) < 1e-6);
  assert.ok(Math.abs(s.moveY - 0.8) < 1e-6);
});

test('InputState: setMovement clears sub-threshold input', () => {
  const s = new InputState();
  s.setMovement(0.03, 0.02);
  assert.equal(s.moveX, 0);
  assert.equal(s.moveY, 0);
});

test('InputState: queueCast + consume returns cast once', () => {
  const s = new InputState();
  s.setMovement(1, 0);
  s.queueCast('atk');
  const first = s.consume();
  assert.equal(first.cast, 'atk');
  assert.equal(first.moveX, 1);
  const second = s.consume();
  assert.equal(second.cast, null);
  assert.equal(second.moveX, 1);  // movement persists
});

test('InputState: only valid cast slots accepted', () => {
  const s = new InputState();
  s.queueCast('invalid');
  assert.equal(s.consume().cast, null);
  s.queueCast('s3');
  assert.equal(s.consume().cast, 's3');
});

test('InputState: multiple queueCast in same tick — last one wins', () => {
  const s = new InputState();
  s.queueCast('atk');
  s.queueCast('s2');
  assert.equal(s.consume().cast, 's2');
});

test('InputState: reset clears everything', () => {
  const s = new InputState();
  s.setMovement(1, 1);
  s.queueCast('s1');
  s.reset();
  const out = s.consume();
  assert.equal(out.moveX, 0);
  assert.equal(out.moveY, 0);
  assert.equal(out.cast, null);
});

test('LayoutManager: VALID_MODES contains all 3', () => {
  assert.equal(VALID_MODES.length, 3);
  assert.ok(VALID_MODES.includes(MODES.BOT_1V1));
  assert.ok(VALID_MODES.includes(MODES.DUAL_180));
  assert.ok(VALID_MODES.includes(MODES.DUAL_90));
});

test('LayoutManager: computeHpBarDirections for BOT_1V1', () => {
  assert.deepEqual(computeHpBarDirections(MODES.BOT_1V1), { p1: 'up', p2: 'up' });
});

test('LayoutManager: computeHpBarDirections for DUAL_180', () => {
  assert.deepEqual(computeHpBarDirections(MODES.DUAL_180), { p1: 'up', p2: 'down' });
});

test('LayoutManager: computeHpBarDirections for DUAL_90', () => {
  assert.deepEqual(computeHpBarDirections(MODES.DUAL_90), { p1: 'right', p2: 'left' });
});

test('LayoutManager: computeSpawnPositions returns left/right arena positions', () => {
  for (const mode of VALID_MODES) {
    const sp = computeSpawnPositions(mode);
    assert.equal(sp.p1.x, -240);
    assert.equal(sp.p2.x, 240);
    assert.equal(sp.p1.facingAngle, 0);
    assert.equal(sp.p2.facingAngle, Math.PI);
  }
});

test('LayoutManager: computeControlLayout p2 null for bot_1v1', () => {
  const l = computeControlLayout(MODES.BOT_1V1);
  assert.notEqual(l.p1, null);
  assert.equal(l.p2, null);
});

test('LayoutManager: computeControlLayout p2 present for dual modes', () => {
  for (const mode of [MODES.DUAL_180, MODES.DUAL_90]) {
    const l = computeControlLayout(mode);
    assert.notEqual(l.p1, null);
    assert.notEqual(l.p2, null);
    assert.equal(l.p1.visible, true);
    assert.equal(l.p2.visible, true);
  }
});

test('LayoutManager: isDualMode', () => {
  assert.equal(isDualMode(MODES.BOT_1V1), false);
  assert.equal(isDualMode(MODES.DUAL_180), true);
  assert.equal(isDualMode(MODES.DUAL_90), true);
});

test('src/ui/** respects import boundary (only Constants.js from logic)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const dir = path.resolve('src/ui');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
  assert.ok(files.length >= 3, 'Expected InputState, LayoutManager, TouchControls, ModeSelector in src/ui/');

  for (const file of files) {
    const content = fs.readFileSync(path.join(dir, file), 'utf8');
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

**Note:** 15 tests added — total expected **55 + 15 = 70 tests** after T5.

---

## ACCEPTANCE CRITERIA

- **AC1:** All 8 deliverables exist (3 new `src/ui/*.js`, modified `main.js` + `Renderer.js` + `index.html`, new test file)
- **AC2:** `npm test` passes — expect **70/70** (55 T1–T4.6 + 15 T5), exit 0
- **AC3:** `git diff src/logic/` is empty (T5 must not touch logic)
- **AC4:** `git diff src/game/heroes/` is empty
- **AC5:** `git diff src/game/VfxManager.js src/game/BackgroundManager.js src/game/ViewportSync.js src/game/AnimationController.js` is empty
- **AC6:** `src/ui/**` import boundary — only `Constants.js` from logic
- **AC7:** All 55 existing tests pass unchanged
- **AC8:** `bot_1v1` mode still works — default on load, keyboard+mouse, BotController for P2
- **AC9:** `dual_180` mode — HP bars `{ p1: 'up', p2: 'down' }` — verified by test
- **AC10:** `dual_90` mode — HP bars `{ p1: 'right', p2: 'left' }` — verified by test
- **AC11:** Touch controls + mode selector visible on touch devices, hidden on desktop
- **AC12:** Browser manual check — mode switch resets match; 2P modes work with two sets of touch controls; HP bars point correct direction per seat; iPad rotation triggers resize

---

## OUT OF SCOPE

- Do NOT modify `src/logic/**`
- Do NOT modify `src/game/heroes/**` (hero renderers unchanged)
- Do NOT modify `src/game/VfxManager.js`, `BackgroundManager.js`, `ViewportSync.js`, `AnimationController.js`
- Do NOT add new heroes
- Do NOT add audio
- Do NOT add netcode / online mode (T8)
- Do NOT add full menu / character select UI (T7)
- Do NOT change any existing test file (only add `t5_ui.test.js`)
- Do NOT change VfxManager / Renderer draw order

---

## EVIDENCE PACKAGE

```
EVIDENCE/T5/
  manifest.json               { ticket, date_utc, files:[{path,sha256,loc}], commands_run:[...] }
  REPORT.md                   PASS/FAIL table per AC1-AC12
  tests/output.txt            raw node --test output (70 pass, exit 0)
  audits/forbidden_tokens.txt raw grep src/logic/** + src/game/heroes/** + src/ui/** (UI allowed window/document but not Math.random)
  audits/loc.txt              raw wc -l src/logic/**
  audits/git_diff_logic.txt   raw `git diff src/logic/` (empty)
  audits/git_diff_heroes.txt  raw `git diff src/game/heroes/` (empty)
  deviations.md               any new deviation, or "none"
```

---

## WHEN DONE

1. Reply with the REPORT.md PASS/FAIL table.
2. Reply with the manifest.json file list.
3. Reply with any deviations.md entries.
4. Reply with manual browser verification steps.
5. STOP. Do not start T6.

---

## QUICK REFERENCE — Pitfalls

1. **`bot_1v1` is default mode** — page load must work same as T4.6, no regression. Keyboard+mouse for P1, BotController for P2.
2. **Renderer HP bar direction** — only `_renderFighterOverlays` call site needs `options` added. Don't change the `_drawHpBar` signature or body (T4 already supports all 4 cardinals).
3. **`inputStates.p1.consume()` is single source of truth** — keyboard AND touch both route through it. Don't leave the old `queuedActions` mechanism in parallel with `inputStates.p1.queueCast` — pick one (recommend `InputState`).
4. **Aim mode** — touch uses auto-aim (nearest enemy), keyboard+mouse uses mouse aim. Detect via `IS_TOUCH` constant computed once at startup.
5. **Dual mode P2** — BotController is set to null when mode is dual (both players are human). Check `isDualMode(currentMode)` before using `botP2`.
6. **Mode selector on top** — `z-index` for mode selector (60) must be above touch controls (50) so clicking mode buttons doesn't accidentally hit a skill button.
7. **Match reset on mode switch** — `createMatch()` must reset `inputStates.p1` and `inputStates.p2` (via `.reset()`), and clear BotController reference for dual mode.
8. **Touch controls rotation** — P2's controls in 180° mode should have `transform: rotate(180deg)` on the wrapper so P2's joystick input vector is inverted correctly (up = up from P2's view).
9. **Container pointer-events** — `#touchRoot` and `#modeSelectorRoot` are `pointer-events: none` so canvas gets all touches. Only the actual buttons/joystick elements set `pointer-events: auto`.
10. **Test 15 (import boundary) — `src/ui/**`** — UI modules can use `document`, `window`, `performance.now` (they're UI). Only the import boundary matters: no `World`/`Fighter`/`DamagePipeline` imports, only `Constants.js` from logic.