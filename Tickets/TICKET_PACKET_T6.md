# TICKET PACKET T6 — Campus MOBA V16 Rebuild

## ROLE

You are a senior engineer executing exactly one ticket (T6) in the Campus MOBA V16 rebuild. You have no memory of prior tickets. Everything you need is in this packet.

## HARD RULES (violating any voids the ticket)

1. `src/logic/**` imports NOTHING from `src/game/**`, `src/ui/**`, or any browser API. **Do NOT modify `src/logic/**` in this ticket.**
2. `src/game/**` imports only pure constants from `src/logic/Constants.js` + sibling `src/game/*` modules.
3. `src/ui/**` — DOM/Canvas-adjacent. MAY use `document`, `window`, `performance.now()`, `requestAnimationFrame`. CANNOT import `World`, `Fighter`, `DamagePipeline`, `BotController`. MAY import from `src/logic/Constants.js` only.
4. All simulation timing is integer 60 Hz ticks. Presentation derives from `world.simTimeMs`.
5. No new dependencies. No audio asset files. All sounds are WebAudio-synthesized.
6. Do not edit `src/logic/**`, `src/game/heroes/**`, `src/game/ViewportSync.js`, `src/game/AnimationController.js`, `src/game/BackgroundManager.js`, `src/game/VfxManager.js`, `tests/t1*..t5*`, `EVIDENCE/T0..T5/`, `legacy/index.html`, `docs/*`, `Tickets/*`.
7. Files in `src/game/**` and `src/ui/**` — no LOC limit.
8. Every audio trigger fires once per unique `event.eventKey` (same dedup pattern as `VfxManager.processedKeys`).
9. **Backwards compat: all 70 existing tests must still pass unchanged.**
10. Audio must gracefully no-op when `AudioContext` is unavailable, when muted, or when not unlocked.

## PROJECT STATE

- T0–T5 CLOSED. **70/70 tests pass.**
- Playable in browser (bot 1v1 + same-device 2P 180°). Real hero art, combat systems 2.0, balanced heroes, mobile touch controls.
- **No audio exists yet.** No BGM. No SFX. No icon registry. No emoji system. All new in T6.
- `VfxManager.consumeEvents(world.events, simTimeMs, backgroundManager)` — same pattern to follow for AudioManager.
- `world.events[]` per tick: `HIT`, `KO`, `CAST_ATK`, `CAST_EMP_ATK`, `CAST_S1`, `CAST_S2`, `CAST_S3`, `HEAL`, `CC_IMMUNE`, `DEBUFF_IMMUNE`, `SHIELD_ABSORB`, `BUFF_APPLY`, `BUFF_EXPIRE`, `ZONE_SPAWN`, `ZONE_EXPIRE`, `PROJ_SPAWN`, `PROJ_EXPIRE`, `STATUS_STUN`, `STATUS_KNOCKUP`, `STATUS_MARK`, `DASH_END`, `AFTERIMAGE`, `CLEANSE`, `MATCH_END`, `OVERTIME_START`, `ANIM_START`, `S3_END`, `VFX_*`.
- `getHeroDef(heroId).skills.{atk,s1,s2,s3}.ai.intent` — semantic skill intent strings (e.g. `MELEE_POKE`, `GAP_CLOSE`, `EXECUTE_ULT`, `ZONE_CONTROL`, `SKILLSHOT`, `DEFENSIVE_ULT`).

## T6: Audio + Icons + Emoji

### Objective

Bring the game to life with sound and add the icon + emoji systems per V16 §2.8 and §1:

1. **AudioManager** — WebAudio-synthesized BGM + SFX (no asset files). 3 gain buses (bgm, sfx_combat, sfx_ui). Mute sync (user + platform). Event-driven via `world.events[]`. iOS Safari gesture unlock. Pause on `visibilitychange` / `cg:pause`.
2. **IconManager** — per-hero procedural vector icon badges (portrait + skill icons). Radial cooldown sweep rendering. Empowered glow ring. Disabled cross. Vector fallback for unknown heroes. **Module + tests only** — HUD wiring is T7 menu work.
3. **EmojiBar** — DOM overlay emoji selector. 12 emoji options. **90-tick (1.5s) per-player cooldown enforced.** Floating emoji display above fighter for ~90 ticks. Banter, skill-telegraph, victory-taunt.

### User Requirements (verbatim)

> "i do want to add music effect and bgm later"
> "you can't have no music"
> Rate-Limited Emoji System per V16 §1: 1.5-second (90-tick) cooldown per player

### Spec Excerpts

**V16 §2.8 AudioManager requirements:**

- Separate gain buses: `bgm`, `sfx_combat`, `sfx_ui`
- Strictly honor `(userMuted || platformMuted)` — muted = no sound at all
- Per-sound cooldown throttling (prevent spam)
- ±6% attack pitch jitter on combat SFX
- WebAudio synth fallbacks (no audio assets — generate with `OscillatorNode`)
- Automatic pause on `cg:pause` (CrazyGames SDK event) / `visibilitychange`
- User-gesture iOS Safari unlock (`audioCtx.resume()` on first pointerdown/keydown)

**V16 §1 Emoji System:**

- First-class banter, skill-telegraph, victory-taunt layer
- Strictly enforced 1.5-second = 90-tick cooldown per player
- Prevent network and rendering spam

**V16 §2.4 IconManager contract:**

- Maps every `charId` → `{ portrait, passive, atk, s1, s2, s3 }` + shared UI icons
- Radial cooldown sweeps
- Empowered-attack glow rings (e.g. abyss_claw's 強普 / hasEmpoweredAtk)
- Silenced/stunned lock overlays
- Automatic vector fallback badges for missing icons

### Inputs (upload these 10 files)

1. `src/main.js` — file to modify (wire AudioManager + EmojiBar + emoji state)
2. `src/game/Renderer.js` — file to modify (draw emoji above fighter)
3. `src/ui/InputState.js` — context (input state contract)
4. `src/ui/LayoutManager.js` — context (mode definitions — emoji visible per mode)
5. `src/ui/TouchControls.js` — context (button style reference for emoji bar)
6. `src/ui/ModeSelector.js` — context (button style reference)
7. `src/game/VfxManager.js` — context (processedKeys dedup pattern to mirror)
8. `src/logic/World.js` — context (world.events[] shape, world.tick)
9. `src/logic/Constants.js` — context (arena dims, spec shapes)
10. `tests/t5_ui.test.js` — context (test style reference)

---

## DELIVERABLES

### 1. `src/game/managers/AudioManager.js` (NEW)

Pure WebAudio engine. Testable in Node with mock context.

**Required exports:**
```js
export const BUS = Object.freeze({
  BGM: 'bgm',
  SFX_COMBAT: 'sfx_combat',
  SFX_UI: 'sfx_ui',
});

export class AudioManager { ... }
```

**Constructor:**
```js
constructor({
  platformMuted = () => false,     // returns boolean — e.g. CrazyGames SDK muted state
  audioContextFactory = null,       // returns a fresh AudioContext-like object — for tests
} = {})
```

**Public API:**
- `unlock()` — creates `audioCtx` (via factory or `new (window.AudioContext || window.webkitAudioContext)()`), sets up buses, calls `resume()` if suspended. Idempotent — safe to call repeatedly. Returns `Promise<void>`.
- `playEvent(world, event)` — deduplicates by `event.eventKey`; cooldown throttles per event type (3-tick minimum between same-type plays); plays the matching synth. No-ops if muted, no ctx, or ctx not running.
- `startBgm(track = 'combat')` — starts the looping synth track. `track` supports `'combat'` only in T6. No-op if muted or no ctx. Idempotent.
- `stopBgm()` — clears the BGM timer.
- `setBusGain(bus, value)` — sets gain [0, 1] on one of the 3 buses.
- `setUserMuted(muted)` — sets `this.userMuted`.
- `isEffectivelyMuted()` — returns `this.userMuted || this.platformMuted()`.
- `pause()` — suspends audioCtx + stops BGM.
- `resume()` — resumes if unlocked and previously paused.
- `destroy()` — stops BGM + closes ctx.

**Buses on setup:**
- `masterGain` → `ctx.destination`, gain 0.6
- `buses.bgm` → `masterGain`, gain 0.4
- `buses.sfx_combat` → `masterGain`, gain 0.8
- `buses.sfx_ui` → `masterGain`, gain 0.6

**SFX synth map (approximate — tune to taste):**

| Event type | Synth | Bus |
|---|---|---|
| `HIT` | square wave 220Hz → 80Hz sweep, 0.08s | sfx_combat |
| `KO` | sine 180Hz → 40Hz sweep, 0.35s + sub thud | sfx_combat |
| `CAST_ATK` / `CAST_EMP_ATK` | short square 300→200Hz, ±6% jitter | sfx_combat |
| `CAST_S1` | noise burst via triangle + filter | sfx_combat |
| `CAST_S2` | sine 500→250Hz sweep | sfx_combat |
| `CAST_S3` | 3-note harmonic chord (root, fifth, octave) | sfx_combat |
| `HEAL` | two-note arpeggio up (C→E), sine | sfx_combat |
| `CC_IMMUNE` | metallic ping (triangle 800Hz, short) | sfx_combat |
| `SHIELD_ABSORB` | soft sine 400Hz pulse | sfx_combat |
| `BUFF_APPLY` | triangle 660Hz short blip | sfx_combat |
| `ZONE_SPAWN` | low rumble (sine 60Hz + vibrato) | sfx_combat |
| `PROJ_SPAWN` | sine 350→250Hz | sfx_combat |
| `MATCH_END` | victory fanfare 3-note arpeggio | sfx_ui |
| `OVERTIME_START` | tension two-note | sfx_ui |
| (UI) mode switch, click | short blips | sfx_ui |

**BGM `combat` track — simple synth loop:**
- 120 BPM, 16-step 16th-note pattern
- Bass line: `[55, 55, 65.4, 55, 55, 55, 49, 55, 55, 55, 65.4, 55, 55, 55, 73.4, 55]` Hz (A1, A1, C2, A1...) — sawtooth wave, 100ms envelope
- Kick drum: sine 60Hz → 30Hz sweep on steps 0, 4, 8, 12
- Hihat (optional): short noise burst on odd steps
- Timer: `setInterval(() => this._bgmStep(), (60/120) * 1000 / 4)` — 125ms per 16th
- Each `_bgmStep()` advances `this.bgmStep`, plays the pattern for that step

**Dedup state:**
```js
this.processedKeys = new Set();  // bounded to 1024 (drop oldest)
this.sfxLastTick = new Map();    // event type → last tick played
```

**Cooldown throttling:**
- If `world.tick - this.sfxLastTick.get(event.type) < 3` → skip playing
- Update `sfxLastTick` on play

**iOS unlock:** handled by `src/main.js` — call `audioManager.unlock()` on first `pointerdown` / `keydown` listener. Do NOT auto-unlock in AudioManager constructor.

**Graceful no-op:**
- If `audioCtx` is null (before unlock) → all `playEvent` / `startBgm` calls are no-ops
- If `isEffectivelyMuted()` is true → no sound
- If `audioCtx.state !== 'running'` → no sound
- If any `createOscillator` etc. throws → wrap in try/catch, log warning once, disable future audio

---

### 2. `src/game/managers/IconManager.js` (NEW)

Procedural vector icon badges — no PNG assets.

**Required exports:**
```js
export class IconManager { ... }
```

**Public API:**
- `getIcon(charId, slot)` — returns `{ glyph, bgColor, fgColor, slot, charId }`. Slots: `portrait`, `passive`, `atk`, `s1`, `s2`, `s3`. Unknown charId/slot → fallback glyph `'?'`, color `#94a3b8`.
- `drawSkillButton(ctx, cx, cy, radius, options)` — draws a circular skill button badge at canvas position `(cx, cy)`:
  - `options = { charId, slot, cooldownRatio = 0, empowered = false, disabled = false }`
  - Draw order: bg circle (bgColor) → emp glow ring (if empowered, `#f0abfc` ring, 3px) → glyph text (fgColor, `800 ${radius*0.9}px sans-serif`, center) → cooldown sweep (dark overlay pie from top, `cooldownRatio` 0..1) → disabled cross (if disabled, red X)
- `drawPortrait(ctx, cx, cy, radius, { charId })` — draws hero portrait badge:
  - Circle with hero color + single-character CJK label
  - `tai` → orange `#f59e0b`, label `泰`
  - `abyss_claw` → purple `#c084fc`, label `爪`
  - Unknown → grey `#94a3b8`, label `?`

**Icon glyph map (default registry — can extend later):**
- `atk` → `'A'`
- `s1` → `'1'`
- `s2` → `'2'`
- `s3` → `'3'`
- `passive` → `'P'`
- `portrait` → hero-specific (see above)

**Colors:**
- `tai` skills → amber `#f59e0b`
- `abyss_claw` skills → purple `#c084fc`
- Fallback → grey `#94a3b8`

**No HUD wiring in T6** — this module is tested + ready for T7 menu/UI. `Renderer` and `main.js` do NOT call `IconManager` in T6 (no visible icons yet — that's T7).

---

### 3. `src/ui/EmojiBar.js` (NEW)

DOM overlay emoji selector bar. Per-player cooldown enforced.

**Required exports:**
```js
export const EMOJI_SET = Object.freeze([
  '😂', '😎', '🔥', '⚔️', '💀', '👏',
  '🤔', '😱', '👍', '👎', '🎉', '🙏',
]);

export function createEmojiBar({
  container,
  getWorldTick,       // () => number — returns current world.tick
  onEmoji,            // (playerId, emojiChar) => void
  cooldownTicks = 90, // 1.5s @ 60 Hz
  players = ['p1', 'p2'],
}) { ... }
```

**Returns:**
```js
{
  root,                             // DOM element (attach to container)
  trySend(playerId, emojiChar),     // returns boolean (true if sent, false if on cooldown)
  isReady(playerId),                // returns boolean
  getCooldownRemaining(playerId),   // returns ticks remaining (0 if ready)
  destroy(),
}
```

**DOM structure:**
- Fixed bottom-center bar (or side — pick for mobile-friendliness)
- 12 emoji buttons in a horizontal row
- Two player tabs (p1 / p2) OR two separate bars (one per player) — **recommended: two separate mini-bars, one per player, anchored to each seat's control area** so dual-mode makes sense
- Actually — **single bar per player position** — P1's bar near P1's controls, P2's near P2's controls. If in bot_1v1 mode, only P1's bar shows.

**Cooldown behavior:**
- On `trySend(playerId, char)`:
  - Check `getWorldTick() - lastEmojiTick[playerId] < cooldownTicks` → return `false`
  - Else: set `lastEmojiTick[playerId] = getWorldTick()`, call `onEmoji(playerId, char)`, return `true`
- Visual feedback: while on cooldown, buttons greyed out. Cooldown indicator text or progress bar shown.

**Player visibility (per mode):**
- `bot_1v1` — only P1 bar visible
- `dual_180` — both P1 and P2 bars visible, P2's bar rotated 180° for top seat

The `players` array determines which bars are created. `main.js` passes `players: currentMode === DUAL_180 ? ['p1', 'p2'] : ['p1']`.

**Cooldown UI update:** `main.js` calls a method each tick (or every N ticks) to update the cooldown visual. Add:
- `tick()` method — called each frame; updates cooldown progress on all bars
- Or — `main.js` calls `bar.refresh()` occasionally. Simplest: `refresh()` called each frame.

**No emoji spam:** cooldown is per-player, 90 ticks (1.5s).

**Note on layout:** use `position: fixed` similar to TouchControls. Anchors computed from `players` list. For bot_1v1 → bottom-center. For dual_180 → P1 bottom-center-left, P2 top-center-right (or similar). Gemini decides final positioning — just make sure it doesn't overlap touch controls or mode selector.

---

### 4. Modify `src/main.js`

**Changes:**

**a) Imports:**
```js
import { AudioManager } from './game/managers/AudioManager.js';
import { createEmojiBar, EMOJI_SET } from './ui/EmojiBar.js';
```

**b) State additions:**
```js
const audioManager = new AudioManager({
  platformMuted: () => {
    // CrazyGames SDK — but not wired yet in T6. Return false for now.
    return false;
  },
});
let audioUnlocked = false;
let audioBgmStarted = false;

const emojis = {
  p1: { char: null, ttlTicks: 0 },
  p2: { char: null, ttlTicks: 0 },
};
let emojiBar = null;
const EMOJI_TTL_TICKS = 90;  // 1.5s
```

**c) First-gesture audio unlock** — add near top after imports:
```js
function unlockAudioOnce() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  audioManager.unlock().then(() => {
    if (!audioBgmStarted) {
      audioBgmStarted = true;
      audioManager.startBgm('combat');
    }
  }).catch(() => {
    // Audio unavailable — silently ignore, game still works
  });
}

document.addEventListener('pointerdown', unlockAudioOnce, { once: true });
document.addEventListener('keydown', unlockAudioOnce, { once: true });
```

**d) Visibility + cg:pause handling:**
```js
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    audioManager.pause();
  } else {
    audioManager.resume();
  }
});
// CrazyGames SDK event (T7 will emit it — hook now for forward-compat)
window.addEventListener('cg:pause', () => audioManager.pause());
window.addEventListener('cg:resume', () => audioManager.resume());
```

**e) Emoji bar creation** — inside `onModeChange` or after `createMatch`:
```js
function rebuildEmojiBar() {
  if (emojiBar) { emojiBar.destroy(); emojiBar = null; }
  const players = isDualMode(currentMode) ? ['p1', 'p2'] : ['p1'];
  emojiBar = createEmojiBar({
    container: document.body,
    getWorldTick: () => world.tick,
    onEmoji: (playerId, char) => {
      emojis[playerId].char = char;
      emojis[playerId].ttlTicks = EMOJI_TTL_TICKS;
    },
    cooldownTicks: 90,
    players,
  });
}
```

Call `rebuildEmojiBar()` after `createMatch(1337)` initial + in `onModeChange`.

**f) Per-tick audio + emoji TTL:**
```js
// Inside fixed-step loop, after `world.step(...)` and `syncSimTime(world)`:

// Play SFX for events (deduped by AudioManager.processedKeys)
for (let i = 0; i < tickEvents.length; i++) {
  audioManager.playEvent(world, tickEvents[i]);
}

// Decrement emoji TTL
if (emojis.p1.ttlTicks > 0) {
  emojis.p1.ttlTicks -= 1;
  if (emojis.p1.ttlTicks <= 0) { emojis.p1.char = null; }
}
if (emojis.p2.ttlTicks > 0) {
  emojis.p2.ttlTicks -= 1;
  if (emojis.p2.ttlTicks <= 0) { emojis.p2.char = null; }
}
```

**g) Renderer options — pass emojis:**
```js
renderer.render(world, {
  showHitbox,
  hpBarDirections: computeHpBarDirections(currentMode),
  arenaRotation: computeArenaRotation(currentMode),
  emojis,
});
```

**h) Emoji bar refresh** — after `updateHud()`:
```js
if (emojiBar) emojiBar.refresh?.();
```

**i) Optional — mute toggle:**
Add a mute button to the toolbar (in index.html). Wire in main.js:
```js
const btnMute = document.getElementById('btnMute');
if (btnMute) {
  btnMute.onclick = () => {
    const nowMuted = !audioManager.userMuted;
    audioManager.setUserMuted(nowMuted);
    btnMute.textContent = nowMuted ? '🔇 Muted' : '🔊 Sound';
  };
}
```

**j) Cleanup on mode switch** — `emojiBar` needs to be rebuilt when `currentMode` changes. Already covered by `rebuildEmojiBar` call in `onModeChange`.

---

### 5. Modify `src/game/Renderer.js`

**Add emoji rendering to `_renderFighterOverlays`:**

Find the `_renderFighterOverlays(ctx, f, simTimeMs, options = {})` method. Add at the end (after HP bar):

```js
// Emoji overlay (T6) — floating emoji above fighter for 90 ticks
if (options.emojis && options.emojis[f.id]) {
  const em = options.emojis[f.id];
  if (em.char && em.ttlTicks > 0) {
    const alpha = Math.min(1, em.ttlTicks / 20);  // fade out last 20 ticks
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '36px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Draw above the fighter (world-space)
    ctx.fillText(em.char, f.x, f.y - 70);
    ctx.restore();
  }
}
```

**No other changes to Renderer.**

Note: `ctx.fillText` on Canvas works with emoji. On iPad in rotated arena, emoji will rotate with the world — that's acceptable (P2 in dual_180 sees emoji rotated 180° which is correct since they're at the top). T7 may improve.

---

### 6. Modify `index.html`

**Add mute button to toolbar:**

Find the toolbar `<div class="btn-row">` in the existing toolbar and add:
```html
<button class="act" id="btnMute">🔊 Sound</button>
```

**Add CSS for emoji bar** (optional — EmojiBar sets inline styles so CSS is not strictly needed, but nice to have for consistency):

Add to the existing `<style>` block:
```css
.emoji-bar {
  position: fixed;
  display: flex;
  gap: 6px;
  background: rgba(15, 23, 42, 0.85);
  padding: 6px;
  border-radius: 12px;
  border: 1px solid #334166;
  z-index: 55;
}
.emoji-btn {
  font-size: 26px;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 4px;
  border-radius: 8px;
  touch-action: manipulation;
}
.emoji-btn:hover:not(:disabled) { background: rgba(76, 29, 149, 0.5); }
.emoji-btn:disabled { opacity: 0.3; cursor: not-allowed; }
```

---

### 7. `tests/t6_audio_emoji.test.js` (NEW — 15 tests)

`node --test` file. All pure logic + mock contexts — no real DOM, no real AudioContext, no real timers.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioManager, BUS } from '../src/game/managers/AudioManager.js';
import { IconManager } from '../src/game/managers/IconManager.js';
import { EMOJI_SET, createEmojiBar } from '../src/ui/EmojiBar.js';

// ===== Mock AudioContext (minimal, tracks calls) =====

function makeMockCtx() {
  const calls = { createGain: 0, createOscillator: 0, createBiquadFilter: 0, createBufferSource: 0, createBuffer: 0, resumeCalls: 0, suspendCalls: 0 };
  const gain = () => ({
    gain: { value: 0, setValueAtTime: () => {}, linearRampToValueAtTime: () => {} },
    connect: () => {},
  });
  const osc = () => ({
    type: 'sine',
    frequency: { value: 0, setValueAtTime: () => {}, linearRampToValueAtTime: () => {} },
    connect: () => {},
    start: () => {},
    stop: () => {},
  });
  const filter = () => ({
    type: 'lowpass',
    frequency: { value: 0, setValueAtTime: () => {} },
    Q: { value: 0 },
    connect: () => {},
  });
  return {
    _calls: calls,
    currentTime: 0,
    destination: {},
    state: 'running',
    createGain: () => { calls.createGain++; return gain(); },
    createOscillator: () => { calls.createOscillator++; return osc(); },
    createBiquadFilter: () => { calls.createBiquadFilter++; return filter(); },
    createBufferSource: () => { calls.createBufferSource++; return { buffer: null, connect: () => {}, start: () => {}, stop: () => {} }; },
    createBuffer: (ch, len, rate) => { calls.createBuffer++; return { getChannelData: () => new Float32Array(len) }; },
    resume: () => { calls.resumeCalls++; return Promise.resolve(); },
    suspend: () => { calls.suspendCalls++; return Promise.resolve(); },
    close: () => Promise.resolve(),
  };
}

// ===== AudioManager tests =====

test('AudioManager: isEffectivelyMuted combines user and platform mute', () => {
  let platformMutedState = false;
  const am = new AudioManager({ platformMuted: () => platformMutedState });
  assert.equal(am.isEffectivelyMuted(), false);
  am.setUserMuted(true);
  assert.equal(am.isEffectivelyMuted(), true);
  am.setUserMuted(false);
  assert.equal(am.isEffectivelyMuted(), false);
  platformMutedState = true;
  assert.equal(am.isEffectivelyMuted(), true);
});

test('AudioManager: unlock creates buses via factory exactly once', async () => {
  let factoryCalls = 0;
  const am = new AudioManager({ audioContextFactory: () => { factoryCalls++; return makeMockCtx(); } });
  assert.equal(factoryCalls, 0);
  await am.unlock();
  assert.equal(factoryCalls, 1);
  assert.ok(am.audioCtx);
  await am.unlock();  // idempotent
  assert.equal(factoryCalls, 1);
});

test('AudioManager: playEvent before unlock is a silent no-op', () => {
  const am = new AudioManager({ audioContextFactory: () => makeMockCtx() });
  // Should not throw
  am.playEvent({ tick: 0 }, { eventKey: '0:HIT:p1', type: 'HIT' });
  assert.equal(am.audioCtx, null);
});

test('AudioManager: playEvent dedups by eventKey', async () => {
  const mockCtx = makeMockCtx();
  const am = new AudioManager({ audioContextFactory: () => mockCtx });
  await am.unlock();
  const oscBefore = mockCtx._calls.createOscillator;
  const ev = { eventKey: '0:HIT:p1', type: 'HIT' };
  am.playEvent({ tick: 0 }, ev);
  const oscAfterFirst = mockCtx._calls.createOscillator;
  assert.ok(oscAfterFirst > oscBefore, 'first playEvent should create oscillator');
  am.playEvent({ tick: 1 }, ev);  // same eventKey
  assert.equal(mockCtx._calls.createOscillator, oscAfterFirst, 'duplicate eventKey must not create new oscillator');
});

test('AudioManager: playEvent throttles same event type within 3 ticks', async () => {
  const mockCtx = makeMockCtx();
  const am = new AudioManager({ audioContextFactory: () => mockCtx });
  await am.unlock();
  const oscBefore = mockCtx._calls.createOscillator;
  am.playEvent({ tick: 10 }, { eventKey: '10:HIT:a', type: 'HIT' });
  const oscAfter1 = mockCtx._calls.createOscillator;
  am.playEvent({ tick: 11 }, { eventKey: '11:HIT:b', type: 'HIT' });  // within 3 ticks
  assert.equal(mockCtx._calls.createOscillator, oscAfter1, 'HIT within 3 ticks should be throttled');
  am.playEvent({ tick: 15 }, { eventKey: '15:HIT:c', type: 'HIT' });  // outside throttle window
  assert.ok(mockCtx._calls.createOscillator > oscAfter1, 'HIT after 3 ticks should play');
});

test('AudioManager: playEvent no-op when muted', async () => {
  const mockCtx = makeMockCtx();
  const am = new AudioManager({ audioContextFactory: () => mockCtx });
  await am.unlock();
  am.setUserMuted(true);
  const oscBefore = mockCtx._calls.createOscillator;
  am.playEvent({ tick: 10 }, { eventKey: '10:HIT:a', type: 'HIT' });
  assert.equal(mockCtx._calls.createOscillator, oscBefore, 'no oscillator when muted');
});

test('AudioManager: pause and resume toggle ctx state', async () => {
  const mockCtx = makeMockCtx();
  const am = new AudioManager({ audioContextFactory: () => mockCtx });
  await am.unlock();
  mockCtx.state = 'running';
  am.pause();
  // mockCtx.suspend should have been called
  assert.ok(mockCtx._calls.suspendCalls >= 1, 'pause should call suspend');
  am.resume();
  // mockCtx.resume should have been called
  assert.ok(mockCtx._calls.resumeCalls >= 1, 'resume should call resume');
});

test('AudioManager: startBgm no-ops without unlock', () => {
  const am = new AudioManager({ audioContextFactory: () => makeMockCtx() });
  // Should not throw, should not set timer
  am.startBgm('combat');
  assert.equal(am.bgmTimer, null);
});

test('AudioManager: setBusGain clamps to [0, 1]', async () => {
  const mockCtx = makeMockCtx();
  const am = new AudioManager({ audioContextFactory: () => mockCtx });
  await am.unlock();
  am.setBusGain(BUS.SFX_COMBAT, 0.5);
  assert.equal(am.buses.sfx_combat.gain.value, 0.5);
  am.setBusGain(BUS.SFX_COMBAT, 2.0);
  assert.equal(am.buses.sfx_combat.gain.value, 1);
  am.setBusGain(BUS.SFX_COMBAT, -0.5);
  assert.equal(am.buses.sfx_combat.gain.value, 0);
});

// ===== IconManager tests =====

test('IconManager: getIcon returns metadata for known hero and slot', () => {
  const im = new IconManager();
  const icon = im.getIcon('tai', 'atk');
  assert.ok(icon, 'should return icon object');
  assert.equal(icon.charId, 'tai');
  assert.equal(icon.slot, 'atk');
  assert.equal(typeof icon.glyph, 'string');
  assert.ok(icon.glyph.length > 0);
  assert.ok(icon.bgColor);
  assert.ok(icon.fgColor);
});

test('IconManager: getIcon fallback for unknown hero', () => {
  const im = new IconManager();
  const icon = im.getIcon('unknown_hero_xyz', 'atk');
  assert.ok(icon, 'should return fallback icon');
  assert.equal(icon.glyph, '?');
  assert.equal(icon.bgColor, '#94a3b8');
});

test('IconManager: drawSkillButton and drawPortrait do not throw with mock ctx', () => {
  const im = new IconManager();
  const mockCtx = {
    save: () => {}, restore: () => {}, beginPath: () => {}, arc: () => {},
    fill: () => {}, stroke: () => {}, fillText: () => {}, moveTo: () => {},
    lineTo: () => {}, closePath: () => {},
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '',
    textAlign: 'center', textBaseline: 'middle',
  };
  // Should not throw
  im.drawSkillButton(mockCtx, 100, 100, 30, { charId: 'tai', slot: 'atk', cooldownRatio: 0.3, empowered: true, disabled: false });
  im.drawSkillButton(mockCtx, 100, 100, 30, { charId: 'abyss_claw', slot: 's3', cooldownRatio: 0, empowered: false, disabled: true });
  im.drawPortrait(mockCtx, 50, 50, 30, { charId: 'tai' });
  im.drawPortrait(mockCtx, 50, 50, 30, { charId: 'abyss_claw' });
});

// ===== EmojiBar tests =====

test('EMOJI_SET contains 12 emoji strings', () => {
  assert.equal(EMOJI_SET.length, 12);
  for (const e of EMOJI_SET) {
    assert.equal(typeof e, 'string');
    assert.ok(e.length > 0);
  }
});

test('EmojiBar: trySend enforces 90-tick cooldown per player', () => {
  let currentTick = 0;
  const sent = [];
  const bar = createEmojiBar({
    container: { appendChild: () => {} },
    getWorldTick: () => currentTick,
    onEmoji: (pid, char) => sent.push({ pid, char, tick: currentTick }),
    cooldownTicks: 90,
    players: ['p1'],
  });
  assert.equal(bar.trySend('p1', '😂'), true);
  currentTick = 30;
  assert.equal(bar.trySend('p1', '😂'), false, 'should be on cooldown at tick 30');
  assert.equal(sent.length, 1, 'only first emoji sent');
  currentTick = 90;
  assert.equal(bar.trySend('p1', '🔥'), true, 'cooldown expired at tick 90');
  assert.equal(sent.length, 2);
});

test('EmojiBar: cooldown is per-player independent', () => {
  let currentTick = 0;
  const sent = [];
  const bar = createEmojiBar({
    container: { appendChild: () => {} },
    getWorldTick: () => currentTick,
    onEmoji: (pid, char) => sent.push({ pid, char, tick: currentTick }),
    cooldownTicks: 90,
    players: ['p1', 'p2'],
  });
  assert.equal(bar.trySend('p1', '😂'), true);
  assert.equal(bar.trySend('p2', '😂'), true, 'P2 independent cooldown');
  currentTick = 30;
  assert.equal(bar.trySend('p1', '😂'), false, 'P1 still on cooldown');
  assert.equal(bar.trySend('p2', '😂'), false, 'P2 still on cooldown');
  currentTick = 95;
  assert.equal(bar.trySend('p1', '🔥'), true, 'P1 cooldown expired');
  assert.equal(bar.trySend('p2', '🔥'), true, 'P2 cooldown expired');
});
```

**Note on test count:** the above has 15 tests. Total expected after T6: **70 + 15 = 85 tests**.

If Gemini finds that a test can't run cleanly without DOM (e.g. EmojiBar's `document.createElement` usage in constructor), it should:
- Option A: refactor EmojiBar to accept a `document` or `documentFactory` param (default global)
- Option B: make the DOM creation lazy — constructor doesn't call `document.createElement` until a `mount()` method is invoked; tests skip `mount()`
- Option C: mock `globalThis.document = { createElement: () => ({ style: {}, appendChild: () => {}, addEventListener: () => {}, ... }) }` at top of test file

**Recommendation: Option B** — `createEmojiBar` returns an object without DOM until `mount(container)` is called; or Option C with a minimal document stub. Gemini picks whichever is cleanest.

---

## ACCEPTANCE CRITERIA

- **AC1:** All 7 deliverables exist (3 new files, modified Renderer + main.js + index.html, new test file)
- **AC2:** `npm test` passes — expect **85/85** (70 T1–T5 + 15 T6), exit 0
- **AC3:** `git diff src/logic/` is empty (T6 must not touch logic)
- **AC4:** `git diff src/game/heroes/` is empty
- **AC5:** `git diff src/game/VfxManager.js src/game/ViewportSync.js src/game/AnimationController.js src/game/BackgroundManager.js` is empty
- **AC6:** `src/ui/**` import boundary preserved (test "src/ui/** respects import boundary" from T5 still passes)
- **AC7:** All 70 existing tests pass unchanged
- **AC8:** Browser check — first click/tap unlocks audio; BGM starts; hit/ko/cast events trigger SFX; mode switch plays UI sound
- **AC9:** Browser check — mute button toggles all sound off/on; visibility hidden pauses audio
- **AC10:** Browser check — emoji bar visible on iPad + desktop; tap emoji shows floating emoji above fighter; cooldown greys out buttons for 90 ticks
- **AC11:** AudioManager gracefully no-ops when muted, unlocked=false, or audio unavailable
- **AC12:** IconManager tested (drawSkillButton + drawPortrait + fallback) — **not wired to HUD in T6** (T7 does)

## OUT OF SCOPE

- Do NOT modify `src/logic/**`
- Do NOT modify any T1–T5 test file
- Do NOT wire IconManager into HUD/Renderer draw calls (that's T7 menu)
- Do NOT add menu screens / character select / pause menu (T7)
- Do NOT add CrazyGames SDK hooks (T7)
- Do NOT add audio asset files (WebAudio synth only)
- Do NOT add netcode / online (T8)
- Do NOT add new heroes
- Do NOT refactor VfxManager, BackgroundManager, ViewportSync, AnimationController

---

## EVIDENCE PACKAGE

```
EVIDENCE/T6/
  manifest.json               { ticket, date_utc, files:[{path,sha256,loc}], commands_run:[...] }
  REPORT.md                   PASS/FAIL table per AC1-AC12
  tests/output.txt            raw node --test output (85 pass, exit 0)
  audits/forbidden_tokens.txt raw grep src/logic/** + src/game/heroes/** + src/ui/** (Math.random only checked in ui; logic full pattern)
  audits/loc.txt              raw wc -l src/logic/**
  audits/git_diff_logic.txt   raw git diff src/logic/ (empty)
  audits/git_diff_heroes.txt  raw git diff src/game/heroes/ (empty)
  deviations.md               any new deviation, or "none"
```

---

## WHEN DONE

1. Reply with the REPORT.md PASS/FAIL table.
2. Reply with the manifest.json file list.
3. Reply with any deviations.md entries.
4. Reply with manual browser verification steps (music plays, SFX on hit, emoji works, mute toggles).
5. STOP. Do not start T7.

---

## QUICK REFERENCE — Pitfalls

1. **Audio unlock must be gesture-driven** — do NOT call `audioManager.unlock()` in module top-level. It must be inside a `pointerdown`/`keydown` listener. Browsers block audio until gesture.

2. **AudioManager must not crash when AudioContext is unavailable** — Node tests, headless browsers, or pre-unlock state. Wrap `new AudioContext()` in try/catch; on failure, set `this.audioCtx = null` and all methods become no-ops.

3. **`playEvent` before `unlock()`** — must be a silent no-op, not throw. Tests verify this (test 3).

4. **`processedKeys` bounded size** — cap at ~1024 entries; drop oldest when exceeded. Prevents memory leak in long sessions.

5. **EmojiBar DOM in tests** — pure logic tests must not require real DOM. Either mock `document` at top of test file OR make EmojiBar constructor not create DOM (defer to `mount()`).

6. **`src/ui/EmojiBar.js` import boundary** — can import from `../game/managers/` **only if** it doesn't create a cycle. Actually — EmojiBar should NOT import AudioManager or anything from game/. It's DOM-only. Its only external import should be (optionally) `../../logic/Constants.js` for constants. Recheck T5's import-boundary test — it checks `src/ui/**` imports — must still pass.

7. **EmojiBar `onEmoji` callback** — `main.js` uses this to set `emojis[playerId].char` and `ttlTicks`. `Renderer` reads `options.emojis`. Make sure `main.js` passes the current `emojis` object into `renderer.render(...)` on every call.

8. **BGM timer — `setInterval` in Node tests** — if a test starts BGM, the interval keeps node alive. Tests should either: (a) not test BGM timer at all (test the sync parts only), (b) call `am.destroy()` at end of test to clear timer, or (c) skip BGM timer tests. **Recommendation: no BGM timer test.** Test `startBgm` no-op before unlock + `setBusGain` behavior + `pause`/`resume` — skip the timer path.

9. **Mute toggle in toolbar** — `index.html` needs the button. If the button element doesn't exist when `main.js` runs, guard with `if (btnMute)`. Don't crash on missing element.

10. **Renderer emoji rendering** — `ctx.fillText(char, ...)` with 36px font draws at `(f.x, f.y - 70)`. In dual_180 rotated arena, emoji rotates with the world (correct — P2 at top sees emoji upside-down which matches world orientation). Not a bug.

11. **`emojis` in Renderer options** — the `options` object passed to `renderer.render(world, options)` must contain `emojis: { p1: { char, ttlTicks }, p2: { char, ttlTicks } }`. When `ttlTicks <= 0` or `char === null`, no emoji drawn. Make sure the shape matches what Renderer reads.

12. **IconManager is DORMANT in T6** — the module exists and is tested, but `Renderer` and `main.js` do NOT call it. That's T7's job. Don't add invisible icon draws.