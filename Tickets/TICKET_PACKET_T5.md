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
# TICKET PACKET T5 FIX — Campus MOBA V16 Rebuild

## ROLE

You are the senior engineer who delivered T5. Automated tests pass 70/70 but manual browser verification found 5 issues. Fix all 5, re-verify, and stop. This packet is your complete specification.

## HARD RULES (unchanged from T5)

1. `src/logic/**` imports NOTHING from `src/game/**`, `src/ui/**`, or any browser API — **with one exception for Issue 1 if you choose Option A**.
2. `src/game/**` imports only pure constants from `src/logic/Constants.js` + sibling `src/game/*` modules.
3. `src/ui/**` — DOM/Canvas-adjacent UI. MAY use `document`, `window`, `performance.now()`, `requestAnimationFrame`. CANNOT import `World`, `Fighter`, `DamagePipeline`, `BotController`. MAY import from `src/logic/Constants.js` only.
4. All simulation timing is integer 60 Hz ticks.
5. No new dependencies.
6. Files in `src/logic/**` must stay ≤ 250 LOC.
7. Files in `src/game/**` and `src/ui/**` have no LOC limit.
8. Every sim state change with a visual effect emits `world.events[]` with deterministic `eventKey`.
9. **All 55 non-UI tests (T1–T4.6) must still pass unchanged.** Only `tests/t5_ui.test.js` is allowed to be modified.
10. Do not touch `EVIDENCE/T0..T4.6/`, `legacy/index.html`, `Tickets/TICKET_PACKET_T4.6.md` or earlier packets, `docs/COMBAT_DESIGN.md`, `docs/FEEL_SPEC.md`, `docs/V16_DEVIATION_REGISTER.md`.

## CURRENT STATE

- Branch: `t5/mobile-controls`
- Tests: **70/70 pass** (55 T1–T4.6 + 15 T5 UI tests)
- Files delivered in T5: `src/ui/InputState.js`, `src/ui/LayoutManager.js`, `src/ui/TouchControls.js`, `src/ui/ModeSelector.js`, modified `src/game/Renderer.js`, `src/main.js`, `index.html`, new `tests/t5_ui.test.js`
- Manual browser verification found 5 issues (below)

## THE 5 ISSUES TO FIX

### Issue 1 — Stun / hit effects render at arena center (not on character)

**Symptom:** Hit particles + damage popups + stun stars appear at arena center `(0, 0)` for BOTH characters instead of at the character's position.

**Root cause:** `VfxManager.consumeEvents` reads `ev.x ?? 0, ev.y ?? 0`. The `HIT`, `HEAL`, `STATUS_STUN`, `STATUS_KNOCKUP`, `STATUS_MARK` events emitted by `DamagePipeline.js` and `tai.js` do NOT include `x, y` in their payload — so they fall back to `(0, 0)`.

**Fix — pick ONE option:**

**Option A (clean, touches `src/logic/`):**
Add `x, y` to the event payloads:
- In `src/logic/DamagePipeline.js` — the `HIT` event, `STATUS_STUN`, `STATUS_KNOCKUP`, `STATUS_MARK` events. Each currently emits `{ sourceId, ..., remainingHp, ... }`. Add `x: target.x, y: target.y`.
- In `src/logic/roster/tai.js` — the `HEAL` event in `tai_atk` handler. Currently emits `{ amount, hp, source: 'tai_atk_lifesteal' }`. Add `x: fighter.x, y: fighter.y`.

This is an **explicit allowed exception to Hard Rule 1** — payload field additions to existing events, no behavior change, no new imports. The `HIT` event already has `id` and `sourceId`, we're just adding position.

**Option B (scoped, touches only `src/main.js`):**
Before calling `vfxManager.consumeEvents(tickEvents, ...)` in the fixed-step loop, iterate `tickEvents` and inject `x, y` for events that have `id` but no `x`:

```js
for (const ev of tickEvents) {
  if (ev.id && ev.x === undefined && ev.y === undefined) {
    const f = world.getFighter(ev.id);
    if (f) { ev.x = f.x; ev.y = f.y; }
  }
}
```

Add right before `vfxManager.consumeEvents(tickEvents, ...)`.

**Recommendation: Option B.** Cleanest scoping — zero `src/logic/` changes, zero `VfxManager.js` changes. But Option A is also acceptable.

**Verify:** After fix, hit particles + damage popups appear at the character's body position, not arena center. Test in browser by hitting P2 and watching where the number spawns.

---

### Issue 2 — iPad double-tap zooms in (cannot zoom back out)

**Symptom:** Double-tapping on iPad Safari zooms the viewport. Pinch-zoom gesture affects the canvas.

**Fix:**

In `src/main.js`, near the top (after imports, before first event listener), add:

```js
// Prevent iOS Safari double-tap zoom + pinch gestures on the game surface
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('gesturechange', (e) => e.preventDefault());
document.addEventListener('gestureend', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
```

In `index.html`, add to the existing CSS (near the top, inside `<style>`):

```css
html, body {
  touch-action: manipulation;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
}
```

**Verify:** On iPad (or DevTools device emulation), double-tap no longer zooms. Pinch with two fingers also does not zoom the page.

---

### Issue 3 — Button layout redesign (1 big ATK + 3 small S1/S2/S3)

**Symptom:** Current 2×2 grid (all buttons equal size 56px) doesn't match mobile MOBA UX. User wants:
- **1 big ATK button** (~80×80px) — the primary action
- **3 smaller S1, S2, S3 buttons** (~48×48px) arranged around ATK

**Fix in `src/ui/TouchControls.js`:**

Replace the 2×2 button grid with a layout where ATK is the largest button at the cluster corner, with S1/S2/S3 in a small arc or 3-button row adjacent.

Suggested arrangement (bottom-right anchor; mirrored for other anchors via CSS):
```
   [S1][S2][S3]           (48×48 each, arranged horizontally above)
       [ATK]             (80×80, biggest, at the corner)
```

OR arc arrangement:
```
                [S2]
        [S1]  [ATK]  [S3]
```

Pick whichever fits both portrait and landscape iPad without clipping or overlapping the mode selector. The joystick remains 110×110.

Keep `rotated: true` behavior for P2 in dual_180 — when rotated, the button cluster rotates 180° so labels read right-side-up from P2's seat.

Update CSS inline styles accordingly. Tests don't cover button sizes — only logic — so `t5_ui.test.js` needs no changes for this issue.

**Verify:** On iPad emulation, ATK is visibly bigger than S1/S2/S3. Buttons don't clip off-screen. In dual_180, P2's buttons still read right-side-up from P2's seat.

---

### Issue 4 — Arena should be vertical in dual_180

**Symptom:** User: *"the arena should be vertical in this case."* In dual_180 (tabletop 2P with P1 bottom seat, P2 top seat), the arena should render **portrait** (720 wide × 1280 tall visually) so each player sees the arena extending away from their seat, not left-to-right.

**Fix — pick the layout that works:**

The world arena is 1280 wide × 720 tall. In `dual_180` mode we rotate the world render 90° so:
- World 1280×720 becomes visually **720 wide × 1280 tall** (portrait)
- P1's spawn `(-240, 0)` in world coords → appears at screen **BOTTOM** (near P1's seat)
- P2's spawn `(+240, 0)` in world coords → appears at screen **TOP** (near P2's seat)

**Three changes required:**

**4a. `ViewportSync` — logical dimensions for dual_180**

`ViewportSync` currently uses `logicalW = 1280, logicalH = 720` fixed at construction. For dual_180, the visual frame is 720×1280. Two approaches:

- **Option i:** Add `viewport.setLogicalSize(w, h)` method — call from `main.js` on mode change. When DUAL_180, set `(720, 1280)`; otherwise `(1280, 720)`. Resize handles letterbox math.
- **Option ii:** Keep viewport at 1280×720, but apply a 90° rotation transform to the drawing context inside `Renderer.render` when mode is DUAL_180. The visual output ends up portrait because the whole rendered 1280×720 rectangle is rotated inside the letterbox frame.

**Recommendation: Option ii** — less invasive; one place (`Renderer.render`) handles it; `ViewportSync` untouched. The ViewportSync letterbox math still positions a 1280×720 rectangle in the center. Inside it, we rotate 90°. Result: on a portrait screen, the rotated arena fills the tall orientation. On a landscape screen (if dual_180 is played on a phone in landscape), it fills the wide orientation — but user's intent was iPad portrait, so the important case is portrait.

**4b. `Renderer.render` — rotate transform in dual_180**

Find `render(world, options = {})` in `src/game/Renderer.js`. Currently it calls `viewport.beginWorldFrame(ctx)` and then `ctx.save(); ctx.rect(clip); ctx.translate(shake); ... draw ... ctx.restore();`.

Add — right after `viewport.beginWorldFrame(ctx)` and before the main clip:

```js
if (options.arenaRotation === 90 || options.arenaRotation === -90) {
  ctx.rotate((options.arenaRotation * Math.PI) / 180);
}
```

`main.js` computes `arenaRotation` and passes in `options` on every render call:
```js
arenaRotation: currentMode === MODES.DUAL_180 ? -Math.PI / 2 : 0,  // try -90° first; if P1 is at top not bottom, flip to +90°
```

**Test visually:** after applying, check that in dual_180:
- P1's character (world `-240, 0`) appears at screen BOTTOM (near the bottom edge of the viewport)
- P2's character (world `+240, 0`) appears at screen TOP

If flipped (P1 at top, P2 at bottom), change `-Math.PI / 2` → `+Math.PI / 2`. The sign is a canvas convention; verify visually.

**4c. HP bar directions in dual_180**

After 90° rotation, world directions map differently to screen directions:
- World `'up'` (negative Y) — after 90° rotation — appears left or right on screen
- World `'right'` (positive X) — after 90° rotation — appears up or down on screen

The user's requirement: P1's HP bar should appear between P1 and P2 (above P1 on screen), and P2's HP bar should appear between P2 and P1 (below P2 on screen). After 90° rotation:
- For P1 (screen bottom, needs bar ABOVE on screen) → world direction `'right'` or `'left'` depending on rotation sign
- For P2 (screen top, needs bar BELOW on screen) → opposite world direction

**Try first:** `computeHpBarDirections(DUAL_180)` returns `{ p1: 'right', p2: 'left' }`.
**Verify visually.** If P1's bar appears on the screen LEFT or RIGHT (wrong), or on the wrong side of P1, try `{ p1: 'left', p2: 'right' }`. Pick whichever places:
- P1's HP bar visually between P1 and the screen's TOP edge (toward P2)
- P2's HP bar visually between P2 and the screen's BOTTOM edge (toward P1)

**4d. Touch control positions in dual_180**

The control layout already places P1 controls bottom-left, P2 controls top-right (with P2 rotated 180°). No change needed — those are screen-anchored, not world-anchored. After arena rotation, controls stay where they are, and characters appear where P1/P2 expect them.

**Note on camera shake / clip rect:**

The `ctx.rect(ARENA_MIN_X, ARENA_MIN_Y, ARENA_WIDTH, ARENA_HEIGHT)` clip inside `Renderer.render` is applied in world space. After 90° rotation, the clip rectangle rotates with the transform, which is correct — no change needed.

**Verify:** dual_180 mode now shows a portrait-oriented arena. P1 bottom, P2 top. HP bars point toward the opponent's seat.

---

### Issue 5 — Remove DUAL_90 mode entirely

**Symptom:** User: *"±90 mode is useless. Only need 180."* Drop the mode from the UI, logic, and tests.

**Changes:**

**5a. `src/ui/LayoutManager.js`:**

- Remove `DUAL_90: 'dual_90'` from `MODES` object. `MODES` becomes:
  ```js
  export const MODES = Object.freeze({
    BOT_1V1: 'bot_1v1',
    DUAL_180: 'dual_180',
  });
  ```
- Update `VALID_MODES`:
  ```js
  export const VALID_MODES = Object.freeze([MODES.BOT_1V1, MODES.DUAL_180]);
  ```
- `isDualMode(mode)` — remove DUAL_90 check:
  ```js
  export function isDualMode(mode) {
    return mode === MODES.DUAL_180;
  }
  ```
- `computeHpBarDirections(mode)` — remove DUAL_90 branch. Note: dual_180's direction depends on the arena rotation from Issue 4. Update per Issue 4c.
- `computeControlLayout(mode)` — remove DUAL_90 branch.

**5b. `src/ui/ModeSelector.js`:**

Remove the `±90°` button. The `labels` object only has bot_1v1 and dual_180.

**5c. `src/main.js`:**

Any `MODES.DUAL_90` reference → removed. Search for `DUAL_90` in `main.js` and clean.

**5d. `tests/t5_ui.test.js`:**

- `test('LayoutManager: VALID_MODES contains all 3')` → `test('LayoutManager: VALID_MODES contains bot_1v1 and dual_180')`, assertions expect 2 modes
- `test('LayoutManager: computeHpBarDirections for DUAL_90')` → **DELETE** this test
- `test('LayoutManager: computeHpBarDirections for DUAL_180')` → update expected value if Issue 4c changes it (was `{ p1: 'up', p2: 'down' }`, may become `{ p1: 'right', p2: 'left' }`)
- `test('LayoutManager: computeControlLayout p2 present for dual modes')` → only test DUAL_180 (remove DUAL_90 iteration)
- `test('LayoutManager: isDualMode')` → remove DUAL_90 assertion

**Test count impact:** removing 1 test (DUAL_90 HP bar) = 15 → 14 T5 tests. Total 70 → 69. If Issue 4 adds a new testable pure function (e.g. `computeArenaRotation(mode)`), add 1 test → 70 stays. Otherwise expect **69 tests**.

---

## DELIVERABLES

Modified files (all in T5 scope):

| File | Changes |
|---|---|
| `src/ui/InputState.js` | No change |
| `src/ui/LayoutManager.js` | Issue 5 — remove DUAL_90; Issue 4c — update DUAL_180 HP bar directions; possibly add `computeArenaRotation(mode)` pure helper |
| `src/ui/TouchControls.js` | Issue 3 — button layout redesign (big ATK + 3 small S1/S2/S3) |
| `src/ui/ModeSelector.js` | Issue 5 — remove ±90 button |
| `src/game/Renderer.js` | Issue 4b — arena rotation transform |
| `src/main.js` | Issue 1 — event x/y injection (if Option B); Issue 2 — gesture prevention; Issue 4 — pass `arenaRotation` option, update mode selection logic; Issue 5 — remove DUAL_90 references |
| `src/logic/DamagePipeline.js` | Only if Issue 1 Option A chosen — add x, y to HIT / STATUS_* events |
| `src/logic/roster/tai.js` | Only if Issue 1 Option A chosen — add x, y to HEAL event |
| `index.html` | Issue 2 — CSS gesture prevention |
| `tests/t5_ui.test.js` | Issue 5 — remove DUAL_90 tests, update DUAL_180 HP bar direction expected value |

## ACCEPTANCE CRITERIA

- **AC1:** All 5 issues fixed
- **AC2:** `npm test` passes — expect **69/69** (55 T1–T4.6 + 14 T5, after removing DUAL_90 tests), exit 0. If you add a new test for arena rotation helper → 70/70
- **AC3:** `git diff src/logic/` is empty — **unless** you picked Option A for Issue 1 (then only `DamagePipeline.js` and `tai.js` may show diff; show them clearly)
- **AC4:** `git diff src/game/heroes/` is empty
- **AC5:** `git diff src/game/VfxManager.js src/game/BackgroundManager.js src/game/ViewportSync.js src/game/AnimationController.js` is empty
- **AC6:** `src/ui/**` import boundary preserved (test 15 must still pass)
- **AC7:** All 55 T1–T4.6 tests pass unchanged
- **AC8:** Hit particles + damage popups render at character body position (not arena center) — verify in browser
- **AC9:** iPad double-tap no longer zooms — verify in DevTools emulation or iPad
- **AC10:** ATK button is visually bigger than S1/S2/S3; layout fits portrait + landscape
- **AC11:** dual_180 renders portrait arena — P1 at screen bottom, P2 at screen top; HP bars between each character and the opponent's side
- **AC12:** No ±90 mode anywhere — mode selector shows only "Bot 1v1" and "2P 180°"; no DUAL_90 in any file

## OUT OF SCOPE

- Do NOT touch `src/logic/**` except Option A files (DamagePipeline.js + tai.js) if that option is chosen
- Do NOT modify `src/game/VfxManager.js` (even for Issue 1 — use main.js injection or logic-layer payload fix)
- Do NOT modify `src/game/heroes/**`, `ViewportSync.js`, `AnimationController.js`, `BackgroundManager.js`
- Do NOT modify any test file other than `tests/t5_ui.test.js`
- Do NOT add audio / netcode / new heroes
- Do NOT refactor unrelated code

## QUICK REFERENCE — Pitfalls

1. **Issue 1 — pick ONE option, state which in your reply.** Do NOT mix Option A and Option B. Do NOT modify VfxManager.
2. **Issue 4 — arena rotation sign.** After `ctx.rotate(-Math.PI/2)`, P1 (`-240, 0`) may appear at top OR bottom depending on canvas convention. Verify visually, flip the sign if needed. Same for HP bar direction — start with `{ p1: 'right', p2: 'left' }` for dual_180 and flip if wrong.
3. **Issue 4 — ViewportSync is NOT modified.** Only `Renderer.render` gets the rotation transform. Letterbox math handles the frame size; the rotated world draws inside it.
4. **Issue 5 — remove DUAL_90 cleanly.** Search entire codebase for `DUAL_90` — must be zero hits after fix. Same for `'dual_90'` string.
5. **Issue 5 — test count math.** Was 15 T5 tests → 14 after removing DUAL_90 HP bar test (plus maybe +1 if you add arena rotation test = 15, total 70). Verify `npm test` shows the exact expected count.
6. **Issue 3 — button redesign must not break `rotated: true`.** P2's button cluster in dual_180 still rotates 180° so labels read right-side-up from P2's seat. Big ATK stays big and at the corner position after rotation.
7. **Issue 2 — gesture prevention.** Add to both `main.js` (JS listeners) AND `index.html` (CSS `touch-action`). Both are needed for full iPad Safari fix.
8. **Issue 1 — after fix, re-verify in browser.** Hit particles and damage numbers should appear at the character's body position, not arena center. This is a visual check that tests can't confirm.

## EVIDENCE PACKAGE

Return the same `EVIDENCE/T5/` structure — overwrite or add:

```
EVIDENCE/T5/
  manifest.json               updated (add src/logic files if Option A chosen)
  REPORT.md                   updated with FIX section (5 issues resolved)
  tests/output.txt            new npm test output (~69/69 or 70/70)
  audits/forbidden_tokens.txt regenerated
  audits/loc.txt              regenerated
  audits/git_diff_logic.txt   regenerated (empty or only Option A files)
  audits/git_diff_heroes.txt  regenerated (empty)
  deviations.md               append FIX round deviations
```

## WHEN DONE

1. Reply with a summary of each fix (which option was chosen for Issue 1, what arena rotation sign works, what HP bar direction works).
2. Reply with full `npm test` output (expected 69/69 or 70/70 pass, exit 0).
3. Reply with updated manual browser verification steps (confirm each issue is fixed).
4. Reply with updated file list + hashes if manifest changed.
5. STOP. Do not start T6.