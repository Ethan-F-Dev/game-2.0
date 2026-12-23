# TICKET PACKET T7 — Campus MOBA V16 Rebuild

## ROLE

You are a senior engineer executing exactly one ticket (T7) in the Campus MOBA V16 rebuild. You have no memory of prior tickets. Everything you need is in this packet.

## HARD RULES (violating any voids the ticket)

1. `src/logic/**` imports NOTHING from `src/game/**`, `src/ui/**`, or any browser API. **Do NOT modify `src/logic/**` in this ticket.**
2. `src/game/**` (top-level `.js`) imports only pure constants from `src/logic/Constants.js` + sibling `src/game/*` modules. Sub-folders like `src/game/managers/**` may import Canvas/DOM APIs (they're presentation).
3. `src/ui/**` (top-level `.js`) — MAY use `document`, `window`, `performance.now()`, `requestAnimationFrame`. CANNOT import `World`, `Fighter`, `DamagePipeline`, `BotController`. Only `src/logic/Constants.js` allowed from logic.
4. **`src/demo/**` (NEW folder in this ticket)** — MAY use `World`, `BotController`, `Renderer`, `VfxManager`, `BackgroundManager`, `AnimationController`, `ViewportSync`. This is a "decoration" layer for the main menu background demo. Not part of the game's actual state. It exists precisely because a bot-vs-bot background needs real `World` simulation but must live outside `src/ui/`'s import boundary. **Do NOT move files into src/demo/ without justified purpose** — T7 introduces exactly 2 files there.
5. `src/ui/pages/**` (sub-folder) — may use DOM APIs. Same logic import restriction as `src/ui/**` top-level.
6. All simulation timing is integer 60 Hz ticks.
7. No new dependencies. No new npm packages.
8. Do not edit `src/logic/**`, `src/game/**`, `src/ui/InputState.js`, `src/ui/LayoutManager.js`, `src/ui/TouchControls.js`, `src/ui/ModeSelector.js`, `src/ui/EmojiBar.js`, `tests/t1*..t6*`, `EVIDENCE/T0..T6/`, `legacy/index.html`, `docs/COMBAT_DESIGN.md`, `docs/FEEL_SPEC.md`, `docs/V16_DEVIATION_REGISTER.md`, `Tickets/*`.
9. Files in `src/game/**`, `src/ui/**`, `src/demo/**` — no LOC limit.
10. **Backwards compat: all 85 existing tests must still pass unchanged.**
11. Never `Math.random()` in `src/logic/**`, `src/game/**`, `src/demo/**`, `src/ui/**`. Use `world.rng()` or LCG.
12. `AudioManager.playUi('click')` should be called on menu button clicks (subtle UI feedback).

## PROJECT STATE

- T0–T6 CLOSED. **85/85 tests pass.**
- Playable in browser: bot 1v1 + 2P 180° modes. Real hero art, combat systems 2.0, mobile touch controls, audio (BGM + SFX), emoji system, icon module (dormant since T6).
- `src/main.js` currently boots directly into a bot_1v1 match. Game page is the entire app.
- `src/ui/ModeSelector.js` (from T5) — mode switcher. Exists but **is being replaced by menu** in T7.
- `src/ui/IconManager.js` (from T6) — dormant, T7 does NOT wire it (that's T8).
- `src/game/Renderer.js` — used by game; T7 also uses it for the background demo.
- `src/game/ViewportSync.js` — used by game; T7 needs a fixed-size viewport for the background demo (see Deliverable 6).
- `src/game/VfxManager.js` + `BackgroundManager.js` — T7 creates fresh instances for the demo (separate from game instances).
- **`src/ui/FeatureFlags.js` does NOT exist yet** — T7 creates it.
- **`src/ui/ThemeConfig.js` does NOT exist yet** — T7 creates it.
- **`src/ui/PageManager.js` does NOT exist yet** — T7 creates it.
- **`src/demo/` folder does NOT exist yet** — T7 creates it.

## T7: Page Foundation + Main Page + Animated Background

### Objective

Stand up the menu foundation. Replace direct-to-game boot with a page-based flow:

1. **`PageManager`** — pure-logic page state machine (navigate, history, back, onEnter/onExit callbacks)
2. **`ThemeConfig`** — single editable config file for title, background, menu items
3. **`FeatureFlags`** — boolean constants for future cloud/CrazyGames/leaderboard/story
4. **Main Page** — full-screen title page with animated bot-vs-bot arena background + title + menu
5. **BackgroundDemo** — isolated bot-vs-bot simulation running at 30 fps in a small canvas, endless restart loop
6. **Game Page** — existing game UI wrapped in a page; adds "← Main Menu" back button; mode chosen at menu (not via in-game mode selector)
7. **`docs/PROJECT_PLAN.md`** — records the Firebase decision + full roadmap

### Confirmed Design Decisions (from user Q&A)

- **Q1 = A** — Stacked title layout:
  ```
  巔峰對決 2.0     ← main title + "2.0" inline, "2.0" neon flicker
      demo          ← subtitle on its own line below
  ```
- **Q2 = A1** — Live bot-vs-bot background: full `World` simulation, small canvas (480×270) scaled via CSS to fill viewport, 35% opacity, 30 fps (not 60)
- **Achievements storage** — localStorage first (T9), Firebase cloud save later (T12). Feature flag `USE_CLOUD` defaults `false`.
- **Menu items (T7)** — Online (disabled placeholder), Bot, 1v1 (dual_180)
- **Mode selector (from T5)** — removed from game flow in T7. Mode is chosen at the menu. ModeSelector.js file stays (dormant, T8 may re-use or delete).
- **Character gallery** — deferred to roster expansion ticket (very late). Original art PNGs will live in `public/heroes/{id}/`. Not T7.
- **Order** — T7 (this) → T8 (match flow) → T9 (achievements + stats, localStorage) → T10 (polish) → T11 (online) → T12 (Firebase) → T13 (matchmaking) → T14 (roster) → T15 (2v2) → T16 (story). CrazyGames variant optional/deferred.

### Inputs (upload these 10 files)

1. `src/main.js` — file to modify
2. `index.html` — file to modify
3. `src/game/Renderer.js` — context (used by BackgroundDemo)
4. `src/game/ViewportSync.js` — context (BackgroundDemo uses fixed-size wrapper, not full ViewportSync — see Deliverable 6)
5. `src/game/AnimationController.js` — context (BackgroundDemo uses it)
6. `src/game/VfxManager.js` — context (BackgroundDemo creates its own instance)
7. `src/game/BackgroundManager.js` — context (BackgroundDemo creates its own instance)
8. `src/ui/LayoutManager.js` — context (MODES, computeArenaRotation — but BackgroundDemo doesn't need these; it's always bot_1v1-style landscape 0° rotation)
9. `src/logic/World.js` — context (BackgroundLoop creates a real World)
10. `src/logic/BotController.js` — context (BackgroundLoop creates two bot instances)

---

## DELIVERABLES

### 1. `docs/PROJECT_PLAN.md` (NEW)

A single markdown file recording the strategic decisions + roadmap. Content:

```markdown
# Campus MOBA — Project Plan

**Last updated:** T7 — 2026-12-23

## Strategic Decision: Firebase (not CrazyGames) as primary platform

**Decision date:** 2026-12-23
**Status:** Active

### Context

The team is three people:
- **Martin Chan** — founder, art + original lore author, mostly retired from active work
- **Terry** — original coder (past game's `tai`), mostly retired
- **You** — active developer, rewrite lead

Previous game: pure Google Sites → Google Script → GitHub monolith. Retired due to online lag (peer.js + inefficient rendering) and 2v2 infeasibility (game logic bottlenecks).

### Decision

**Go Firebase for online/sync infrastructure.** CrazyGames becomes an optional future variant, deferred.

### Rationale

| Goal | CrazyGames | Firebase |
|---|---|---|
| Real matchmaking | Impossible without backend | RTDB queue |
| Cross-device save | No cloud API for user games | Firestore |
| Sign-in persistence | Forbids custom sign-in | Google/Apple/anon auth |
| Leaderboard | Only if self-hosted | Built in |
| Initial popularity | Distribution boost | No discovery |

The real bottleneck for success is **fun × online play × shareability**, not CrazyGames distribution. A working online 1v1 brawler has more viral potential through Discord/Reddit than a single-player CrazyGames title (compare Pokésurvivor, which went viral organically).

### Feature Flags

`src/ui/FeatureFlags.js`:
- `USE_CLOUD` — Firebase integration (default `false` in T7–T11, `true` in T12)
- `USE_CRAZYGAMES` — CrazyGames SDK (default `false`, optional variant later)
- `USE_LEADERBOARD` — Cloud leaderboard (default `false`, T13)
- `USE_STORY_MODE` — Story mode (default `false`, T16 — very late)

### Storage Strategy

**localStorage first** for achievements/stats (T9), then **Firebase cloud sync** (T12). Use a `Storage` abstraction layer:
```js
export const Storage = {
  save: (key, val) => localStorage.setItem('cm_' + key, JSON.stringify(val)),
  load: (key, fallback) => { try { return JSON.parse(localStorage.getItem('cm_' + key)) ?? fallback; } catch { return fallback; } },
};
```
Migration path: swap `Storage.save/load` to Firebase without touching achievement code.

### Achievement Tracker Timing

**Event-hook based** — consume `world.events[]` (same pattern as VfxManager / AudioManager / processedKeys dedup). Not tick-polling, not post-match-only.

Achievement shape:
```js
{
  id: 'first_blood',
  title: 'First Blood',
  description: 'Land your first KO',
  condition: (event, world, stats) => event.type === 'KO' && event.killerId === 'p1',
}
```

### Why No Gacha / Coins

- Changes game genre (skill-based arena → collection loop)
- Onboarding friction (F2P players leave if heroes locked)
- CrazyGames real-money gacha needs SDK + approval
- Free progression via achievements is cleaner: "Win 5 matches → unlock next hero"

**Alternative if pursued later:** cosmetic-only (skins, emojis) — free-to-earn, never real money, never gameplay.

### Matchmaking Flow (T13 preview)

```
1. Player clicks "Online"
2. Client calls signInAnonymously (once, cached)
3. Client writes to queue: queue/1v1/{uid} = { joinedAt, heroId }
4. Client listens → finds eligible opponent → atomically create match/{id}
5. Both clients see match/{id}, connect via WebRTC (signaling via match/{id}/signals)
6. Match starts when WebRTC connected
```

Room codes (T11 v1) → real matchmaking (T13 v2) layered on top.

## Full Roadmap

| Ticket | Scope | Depends on |
|---|---|---|
| T0 | Freeze & Extract | — |
| T1 | Deterministic Core | T0 |
| T2 | BotController + AI Metadata | T1 |
| T3 | Presentation Layer | T2 |
| T4 | Hero Art | T3 |
| T4.5 | Combat Systems 2.0 | T4 |
| T4.6 | Balance Pass + Type Assignments | T4.5 |
| T5 | Mobile Controls + Same-Device 1v1 | T4.6 |
| T6 | Audio + Icons + Emoji | T5 |
| **T7** | **Page Foundation + Main Page + Animated BG** | T6 |
| T8 | Match Flow (Hero select, mode select, result) | T7 |
| T9 | Achievements + Stats + Settings (localStorage) | T8 |
| T10 | Polish (accessibility, responsiveness, final menu) | T9 |
| T11 | Online P2P (WebRTC + Firebase signaling + room codes) | T10 |
| T12 | Firebase Auth + cloud save + achievements sync | T11 |
| T13 | Real matchmaking + leaderboard | T12 |
| T14 | Roster expansion (2–4 more heroes, gallery) | T13 |
| T15 | 2v2 mode | T14 |
| T16 | Story mode (optional, very late) | T15 |
| *(deferred)* | CrazyGames variant (optional) | any post-T13 |

## Character Art Storage

`public/heroes/{heroId}/`:
- `portrait.png` (512×512) — gallery icon
- `ref.png` — original drawing
- `description.md` — Martin's lore text

Refinement workflow: Martin sends revised PNGs → drop into folder → commit → gallery updates.

## Reference: Pokésurvivor

Solo-dev success. Not perfect at first. Went viral via Discord + Reddit, not CrazyGames. Don't need to be on CrazyGames to succeed.
```

### 2. `src/ui/FeatureFlags.js` (NEW)

```js
// src/ui/FeatureFlags.js — Strategic feature toggles

export const USE_CLOUD = false;        // Firebase integration (T12)
export const USE_CRAZYGAMES = false;   // CrazyGames SDK (optional variant)
export const USE_LEADERBOARD = false;  // Cloud leaderboard (T13)
export const USE_STORY_MODE = false;   // Story mode (T16, very late)
```

### 3. `src/ui/ThemeConfig.js` (NEW)

**User-editable theme configuration.** Change title/background/menu here — no other code changes needed.

```js
// src/ui/ThemeConfig.js — Editable theme: title, background demo, menu items

export const THEME = {
  title: {
    main: '巔峰對決',
    version: '2.0',
    versionStyle: 'neon',   // 'neon' (flicker animation) | 'static'
    subtitle: 'demo',
    subtitleOnOwnLine: true,
  },
  background: {
    type: 'arena-demo',     // 'arena-demo' | 'color' | 'static'
    heroA: 'tai',           // P1 in demo (cyan, left)
    heroB: 'abyss_claw',    // P2 in demo (crimson, right)
    aiDifficulty: 'normal',
    opacity: 0.35,
    canvasSize: { w: 480, h: 270 },
    fps: 30,
    holdAfterMatchTicks: 60,  // 1s victory freeze before restart
  },
  menu: {
    items: [
      { id: 'online', label: '🌐 線上對戰', enabled: false },  // T11
      { id: 'bot',    label: '🤖 AI 對戰',  enabled: true },
      { id: 'dual',   label: '👥 雙人同機', enabled: true },
    ],
  },
};
```

### 4. `src/ui/PageManager.js` (NEW)

Pure-logic page state machine. **Must be Node-testable** (no DOM imports).

```js
// src/ui/PageManager.js — Pure-logic page state machine

export class PageManager {
  constructor() {
    this._pages = new Map();
    this._history = [];
    this._current = null;
    this._currentParams = null;
  }

  register(pageId, callbacks = {}) {
    this._pages.set(pageId, {
      onEnter: typeof callbacks.onEnter === 'function' ? callbacks.onEnter : () => {},
      onExit: typeof callbacks.onExit === 'function' ? callbacks.onExit : () => {},
    });
  }

  has(pageId) {
    return this._pages.has(pageId);
  }

  get current() {
    return this._current;
  }

  get history() {
    return this._history.map((entry) => ({ ...entry }));
  }

  goTo(pageId, params = null) {
    if (!this._pages.has(pageId)) {
      throw new Error(`PageManager: unknown page "${pageId}"`);
    }
    if (pageId === this._current) return;

    if (this._current !== null) {
      const prev = this._pages.get(this._current);
      prev.onExit();
      this._history.push({ pageId: this._current, params: this._currentParams });
    }

    this._current = pageId;
    this._currentParams = params;
    this._pages.get(pageId).onEnter(params);
  }

  back() {
    if (this._history.length === 0) return;
    const prev = this._history.pop();

    if (this._current !== null) {
      const curr = this._pages.get(this._current);
      curr.onExit();
    }

    this._current = prev.pageId;
    this._currentParams = prev.params;
    this._pages.get(this._current).onEnter(prev.params);
  }
}
```

### 5. `src/demo/BackgroundLoop.js` (NEW — pure logic, headless testable)

Isolated bot-vs-bot simulation loop. Uses real `World` + `BotController`.

```js
// src/demo/BackgroundLoop.js — Isolated bot-vs-bot loop for main menu background

import { World } from '../logic/World.js';
import { BotController } from '../logic/BotController.js';

const MS_PER_TICK = 1000 / 60;

export class BackgroundLoop {
  constructor({ seed = 999, heroA = 'tai', heroB = 'abyss_claw', holdTicks = 60 } = {}) {
    this._seed = seed;
    this._heroA = heroA;
    this._heroB = heroB;
    this._holdTicks = holdTicks;
    this._reset();
  }

  _reset() {
    this.world = new World({
      seed: this._seed,
      fighters: [
        { id: 'p1', heroId: this._heroA, team: 'cyan', x: -240, y: 0, facingAngle: 0 },
        { id: 'p2', heroId: this._heroB, team: 'crimson', x: 240, y: 0, facingAngle: Math.PI },
      ],
    });
    this.bot1 = new BotController({ fighterId: 'p1', difficulty: 'normal' });
    this.bot2 = new BotController({ fighterId: 'p2', difficulty: 'normal' });
    this._holdCounter = 0;
  }

  /**
   * Advances one tick.
   * Returns events array (may be empty during match-end hold phase).
   */
  step() {
    if (this.world.matchState.phase === 'FINISHED') {
      this._holdCounter += 1;
      if (this._holdCounter >= this._holdTicks) {
        this._reset();
      }
      this.world.simTimeMs = this.world.tick * MS_PER_TICK;
      return [];
    }

    const i1 = this.bot1.decide(this.world, 'p1');
    const i2 = this.bot2.decide(this.world, 'p2');
    const events = this.world.step({ p1: i1, p2: i2 });
    this.world.simTimeMs = this.world.tick * MS_PER_TICK;
    return events;
  }

  restart() {
    this._reset();
  }
}
```

**Key points:**
- `world.simTimeMs` set after each step (Renderer's `getSimTimeMs` falls back to tick-derived if absent — but explicit is safer)
- `step()` returns `[]` during the 60-tick hold phase (match finished) — no VFX spam
- After 60 ticks of hold, restarts with same seed (deterministic — always same fights)
- Headless testable — no canvas, no DOM

### 6. `src/demo/BackgroundDemo.js` (NEW)

Canvas wrapper around `BackgroundLoop`. Owns its own isolated `Renderer`, `VfxManager`, `BackgroundManager`, `AnimationController`, and a **FixedViewport** (not `ViewportSync` — see below).

```js
// src/demo/BackgroundDemo.js — Canvas wrapper around BackgroundLoop for main menu

import { BackgroundLoop } from './BackgroundLoop.js';
import { Renderer } from '../game/Renderer.js';
import { AnimationController } from '../game/AnimationController.js';
import { BackgroundManager } from '../game/BackgroundManager.js';
import { VfxManager } from '../game/VfxManager.js';

const MS_PER_TICK = 1000 / 60;

/**
 * Fixed-size viewport — canvas keeps its intrinsic 480×270 dimension.
 * CSS scales the canvas visually to fill the viewport (via object-fit: cover).
 * No resize listener needed — perf win.
 */
class FixedViewport {
  constructor(canvas, logicalW = 1280, logicalH = 720) {
    this.canvas = canvas;
    this.logicalW = logicalW;
    this.logicalH = logicalH;
    this.dpr = 1;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  resize() {
    // No-op — canvas intrinsic size is fixed
  }

  screenToWorld() {
    return { x: 0, y: 0 };  // Not used for background
  }

  beginWorldFrame(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#070910';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Letterbox 1280×720 logical arena into the 480×270 canvas
    const scale = Math.min(this.canvas.width / this.logicalW, this.canvas.height / this.logicalH);
    const cx = this.canvas.width * 0.5;
    const cy = this.canvas.height * 0.5;
    ctx.setTransform(scale, 0, 0, scale, cx, cy);
  }
}

export class BackgroundDemo {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.viewport = new FixedViewport(canvas, 1280, 720);
    this.animationController = new AnimationController();
    this.backgroundManager = new BackgroundManager();
    this.vfxManager = new VfxManager();
    this.renderer = new Renderer({
      ctx: this.ctx,
      viewport: this.viewport,
      backgroundManager: this.backgroundManager,
      vfxManager: this.vfxManager,
      animationController: this.animationController,
    });
    this.loop = new BackgroundLoop({
      seed: opts.seed ?? 999,
      heroA: opts.heroA ?? 'tai',
      heroB: opts.heroB ?? 'abyss_claw',
      holdTicks: opts.holdAfterMatchTicks ?? 60,
    });
    this._fps = opts.fps ?? 30;
    this._stepMs = 1000 / this._fps;
    this._accum = 0;
    this._lastTs = null;
    this._running = false;
    this._frame = this._frame.bind(this);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTs = null;
    this._accum = 0;
    requestAnimationFrame(this._frame);
  }

  pause() {
    this._running = false;
  }

  resume() {
    if (this._running) return;
    this._running = true;
    this._lastTs = null;
    requestAnimationFrame(this._frame);
  }

  _frame(ts) {
    if (!this._running) return;

    if (this._lastTs === null) {
      this._lastTs = ts;
    }
    const delta = Math.min(100, ts - this._lastTs);
    this._lastTs = ts;
    this._accum += delta;

    // Run bot-vs-bot simulation at _fps (30 Hz default)
    while (this._accum >= this._stepMs) {
      const prevTick = this.loop.world.tick;
      const events = this.loop.step();
      const newTick = this.loop.world.tick;

      // Detect restart (tick reset) → clear VFX/scars for fresh match
      if (newTick < prevTick) {
        this.vfxManager.reset();
        this.backgroundManager.clear();
      }

      const simTimeMs = newTick * MS_PER_TICK;
      if (events.length > 0) {
        this.vfxManager.consumeEvents(events, simTimeMs, this.backgroundManager);
      }
      this._accum -= this._stepMs;
    }

    // Render (Renderer also calls vfxManager.consumeEvents(world.events) internally
    // — that's a no-op since processedKeys already has them)
    this.renderer.render(this.loop.world, {
      showHitbox: false,
      hpBarDirections: { p1: 'up', p2: 'up' },
      arenaRotation: 0,
      emojis: null,
    });

    requestAnimationFrame(this._frame);
  }

  destroy() {
    this.pause();
    this.vfxManager.reset();
    this.backgroundManager.clear();
  }
}
```

**Why a `FixedViewport` instead of `ViewportSync`:**
- `ViewportSync.resize()` sets `canvas.width/height = rect.width*dpr` — a fullscreen background canvas would become 1920×1080 (heavy).
- `FixedViewport` keeps canvas intrinsic size at 480×270 (light), scales via CSS `object-fit: cover` to fill viewport.
- Renderer works unchanged — only needs `beginWorldFrame(ctx)`, `canvas`, `scale`, `dpr` (the last two only used for dual_180 rotation, which is `0` for background).

**Why separate `VfxManager` / `BackgroundManager` / `AnimationController`:**
- Background VFX state (particles, processedKeys, scars) must not collide with game VFX state.
- `AnimationController` is stateless per-call, but keeping separate avoids any future issues.

### 7. `src/ui/pages/MainPage.js` (NEW)

Builds the main page DOM from `THEME` config. Renders title + menu.

```js
// src/ui/pages/MainPage.js — Main page DOM builder from THEME config

export function createMainPage({ container, theme, onMenuClick }) {
  const title = theme.title;
  const menu = theme.menu;

  const versionClass = title.versionStyle === 'neon' ? 'title-version neon' : 'title-version';

  const html = `
    <h1 class="title-main">
      ${title.main} <span class="${versionClass}">${title.version}</span>
    </h1>
    ${title.subtitle ? `<p class="title-subtitle">${title.subtitle}</p>` : ''}
    <div class="menu-items">
      ${menu.items.map((item) => `
        <button
          type="button"
          class="menu-btn${item.enabled ? '' : ' disabled'}"
          data-menu="${item.id}"
          ${item.enabled ? '' : 'disabled'}
        >${item.label}${item.enabled ? '' : ' (soon)'}</button>
      `).join('')}
    </div>
  `;

  container.innerHTML = html;

  const buttons = container.querySelectorAll('.menu-btn');
  const handlers = [];
  buttons.forEach((btn) => {
    const handler = () => {
      if (btn.disabled) return;
      if (typeof onMenuClick === 'function') {
        onMenuClick(btn.dataset.menu);
      }
    };
    btn.addEventListener('click', handler);
    handlers.push({ btn, handler });
  });

  return {
    root: container,
    destroy() {
      for (const { btn, handler } of handlers) {
        btn.removeEventListener('click', handler);
      }
      container.innerHTML = '';
    },
  };
}
```

### 8. Modify `src/main.js`

**Changes:**

**a) Add imports:**
```js
import { PageManager } from './ui/PageManager.js';
import { THEME } from './ui/ThemeConfig.js';
import { createMainPage } from './ui/pages/MainPage.js';
import { BackgroundDemo } from './demo/BackgroundDemo.js';
```

**b) Remove ModeSelector import + usage:**
- Remove: `import { createModeSelector } from './ui/ModeSelector.js';`
- Remove: `let modeSelector = null;`
- Remove: the `modeSelector = createModeSelector({...})` creation block
- Remove: any `modeSelector.setMode()` calls (none currently)
- The `#modeSelectorRoot` div is being removed from index.html (see Deliverable 9)

**c) Add page manager + background demo setup** (after existing renderer setup, before HUD element refs):

```js
// T7 — Page manager + background demo
const pageManager = new PageManager();
const bgCanvas = document.getElementById('bgDemoCanvas');
const bgDemo = bgCanvas
  ? new BackgroundDemo(bgCanvas, {
      seed: 999,
      heroA: THEME.background.heroA,
      heroB: THEME.background.heroB,
      fps: THEME.background.fps,
      holdAfterMatchTicks: THEME.background.holdAfterMatchTicks,
    })
  : null;
```

**d) Add page registration + main page setup** (near the end of main.js, after existing setup, replacing `modeSelector` + boot calls):

Find the section that currently does:
```js
modeSelector = createModeSelector({
  container: modeSelectorRoot,
  initialMode: currentMode,
  onChange: onModeChange,
});
syncStageOrientation();
rebuildTouchControls();
createMatch(1337);
rebuildEmojiBar();
```

Replace it all with:

```js
// T7 — Page-based flow (replaces ModeSelector)
const mainPageRoot = document.getElementById('pageMain');
const gamePageRoot = document.getElementById('pageGame');

function setPageVisibility() {
  const onMain = pageManager.current === 'main';
  if (mainPageRoot) mainPageRoot.classList.toggle('hidden', !onMain);
  if (gamePageRoot) gamePageRoot.classList.toggle('hidden', onMain);
}

pageManager.register('main', {
  onEnter: () => {
    setPageVisibility();
    if (bgDemo) bgDemo.start();
  },
  onExit: () => {
    if (bgDemo) bgDemo.pause();
  },
});

pageManager.register('game', {
  onEnter: (params) => {
    setPageVisibility();
    if (bgDemo) bgDemo.pause();
    const newMode = params?.mode ?? MODES.BOT_1V1;
    currentMode = newMode;
    audioManager.playUi('mode_switch');
    syncStageOrientation();
    rebuildTouchControls();
    createMatch(1337);
    rebuildEmojiBar();
  },
  onExit: () => {
    // Clean up per-page touch controls + emoji bar
    if (p1Controls) { p1Controls.destroy(); p1Controls = null; }
    if (p2Controls) { p2Controls.destroy(); p2Controls = null; }
    if (emojiBar) { emojiBar.destroy(); emojiBar = null; }
  },
});

// Build main page DOM
const mainPageContent = document.getElementById('mainPageContent');
if (mainPageContent) {
  createMainPage({
    container: mainPageContent,
    theme: THEME,
    onMenuClick: (menuId) => {
      audioManager.playUi('click');
      if (menuId === 'bot') {
        pageManager.goTo('game', { mode: MODES.BOT_1V1 });
      } else if (menuId === 'dual') {
        pageManager.goTo('game', { mode: MODES.DUAL_180 });
      }
      // 'online' is disabled — click handler doesn't fire
    },
  });
}

// Back button on game page
const btnBackToMenu = document.getElementById('btnBackToMenu');
if (btnBackToMenu) {
  btnBackToMenu.addEventListener('click', () => {
    audioManager.playUi('click');
    pageManager.back();
  });
}

// Initial page
pageManager.goTo('main');
```

**e) Frame loop — early return on non-game page:**

Find the `frame(nowTs)` function. Add early-return at top:

```js
function frame(nowTs) {
  requestAnimationFrame(frame);

  // T7 — Only run game simulation when on game page
  if (pageManager.current !== 'game') {
    lastFrameTs = nowTs;
    accumulatorMs = 0;
    return;
  }

  if (lastFrameTs === null) lastFrameTs = nowTs;
  const frameDeltaMs = Math.min(MAX_FRAME_DELTA_MS, Math.max(0, nowTs - lastFrameTs));
  lastFrameTs = nowTs;
  accumulatorMs += frameDeltaMs;

  // ... existing game loop code unchanged ...
}
```

**Important:** The `requestAnimationFrame(frame)` call must be at the TOP now (before early return). Currently it's at the bottom of frame(). Move to top.

**f) `onModeChange` function — no longer needed as a standalone**

It was called by ModeSelector. Now the game page's `onEnter` does the same steps inline. Either:
- Delete `onModeChange` entirely
- Or keep it and call from `onEnter`

Recommendation: **delete `onModeChange`** — the `onEnter` body is explicit.

**g) Boot sequence — remove direct createMatch**

The bottom of main.js currently ends with something like:
```js
syncStageOrientation();
rebuildTouchControls();
createMatch(1337);
rebuildEmojiBar();

let lastFrameTs = null;
...
requestAnimationFrame(frame);
```

The `createMatch(1337)` and `rebuildEmojiBar()` at boot need to be removed — they now happen on game page enter. But `syncStageOrientation()` and `rebuildTouchControls()` can stay (they're cheap and idempotent, and `onEnter` will re-call them).

Or simpler — remove ALL FOUR from boot, keep only `requestAnimationFrame(frame)` + `pageManager.goTo('main')`.

Then the first `onEnter('main')` will call `setPageVisibility()` — game page hidden, main visible. World is still null. Frame loop early-returns (not on 'game'). Good.

When user clicks bot → `pageManager.goTo('game')` → onEnter → `createMatch(1337)`. World created. Frame loop sees 'game' → runs game logic. Good.

**h) Check `updateHud` safety**

`updateHud()` is called from inside `createMatch` (at end) and from frame (during game render). If world is null at boot:

- `createMatch` isn't called at boot in T7 → no updateHud at boot
- Frame loop early-returns on 'main' → no updateHud at boot

But: on first frame on 'game' page, after `createMatch`, world exists. updateHud works.

But during page transition, is there any frame where page='game' but world=null? Order:
1. `pageManager.goTo('game')` called
2. History push, onExit(main)
3. `current = 'game'`
4. onEnter('game') → creates world via createMatch

Between steps 3 and 4 (synchronously), current='game' and world='null'. But no async gap — the frame loop can only run between JS ticks. Within one synchronous goTo call, no frame can run. So next frame after goTo completes → world exists. Safe.

**i) Add `syncStageOrientation` + `rebuildTouchControls` idempotency check**

They're called at boot. Then again in `onEnter('game')`. Calling twice is fine:
- `syncStageOrientation` — toggles a class, calls `viewport.resize()`. Idempotent.
- `rebuildTouchControls` — destroys existing controls, creates new ones. Idempotent but slightly wasteful. Fine for one-time transitions.

Actually — at boot `rebuildTouchControls` would create controls (even though game page is hidden). They'd be invisible (inside hidden page) but they'd exist.

Better: remove the boot calls to `syncStageOrientation` and `rebuildTouchControls`. Let the `onEnter('game')` handle everything.

Boot becomes:
```js
// T7 — Boot sequence (page-based)
pageManager.goTo('main');
requestAnimationFrame(frame);
```

Everything else happens on page transitions.

But `viewport.resize()` needs to have happened for the game canvas to be sized correctly. `createMatch` (in onEnter('game')) calls `syncStageOrientation` which calls `viewport.resize()`. So on game enter, viewport is resized. Good.

Also — the `window.addEventListener('resize', ...)` is still there for continuous resizing. Good.

**j) Remove `syncStageOrientation()` and `rebuildTouchControls()` from boot**

Delete the lines:
```js
syncStageOrientation();
rebuildTouchControls();
```
near the end of main.js (before `requestAnimationFrame(frame)`).

### 9. Modify `index.html`

**Two changes:**

**a) Restructure to page-based flow**

Replace the body contents with:

```html
<body>
  <!-- Main page -->
  <div id="pageMain" class="page">
    <canvas id="bgDemoCanvas" width="480" height="270"></canvas>
    <div class="main-content">
      <div id="mainPageContent"></div>
    </div>
  </div>

  <!-- Game page (initial: hidden) -->
  <div id="pageGame" class="page hidden">
    <div class="stage-wrap" id="stageWrap">
      <canvas id="arenaCanvas"></canvas>
      <div class="hud-overlay">
        <div class="hud-top">
          <div class="fighter-card p1">
            <div class="name-row">
              <span id="p1NameLabel">P1: tai (Cyan)</span>
              <span id="p1HpText">2600 / 2600</span>
            </div>
            <div class="hp-track"><div class="hp-fill p1" id="p1HpBar" style="width:100%"></div></div>
          </div>
          <div class="clock-pill" id="matchClockPill">01:30 • TICK 0</div>
          <div class="fighter-card p2">
            <div class="name-row">
              <span id="p2HpText">2400 / 2400</span>
              <span id="p2NameLabel">BOT: abyss_claw (Crimson)</span>
            </div>
            <div class="hp-track"><div class="hp-fill p2" id="p2HpBar" style="width:100%"></div></div>
          </div>
        </div>
      </div>
      <div class="banner-overlay hidden" id="matchBanner">
        <h2 id="bannerTitle">MATCH COMPLETE</h2>
        <p id="bannerSub"></p>
        <button class="act" id="btnRematch">↻ Rematch</button>
      </div>
    </div>
    <div class="toolbar">
      <button class="act" id="btnBackToMenu">← 主頁</button>
      <span>Controls: <strong>WASD</strong> Move • <strong>Mouse</strong> Aim • <strong>Click / J / F</strong> ATK • <strong>Q / G</strong> S1 • <strong>E / H</strong> S2 • <strong>Space / R</strong> S3</span>
      <div class="btn-row">
        <button class="act" id="btnMute">🔊 Sound</button>
        <button class="act" id="btnToggleHitbox">Hitbox: OFF</button>
        <button class="act" id="btnClearScars">Clear Scars</button>
        <button class="act" id="btnResetMatch">↻ Reset</button>
      </div>
    </div>
  </div>

  <!-- Overlay containers -->
  <div id="touchRoot" style="position:fixed;inset:0;pointer-events:none;z-index:40;"></div>

  <script type="module" src="/src/main.js"></script>
</body>
```

**Removed:**
- `#modeSelectorRoot` div (no longer needed — menu replaces mode selector)
- Nothing else (existing HUD elements, banner, toolbar structure preserved)

**b) Add CSS for pages, main page, neon title, menu, background**

Add to `<style>` block:

```css
/* === T7 Page-based layout === */
.page {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px;
}
.page.hidden {
  display: none;
}

/* Main page — full bleed */
#pageMain {
  padding: 0;
  overflow: hidden;
}

#bgDemoCanvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.35;
  z-index: 0;
  pointer-events: none;
}

.main-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
  padding: 20px;
  text-align: center;
}

/* Neon title */
.title-main {
  font-size: clamp(32px, 8vw, 64px);
  font-weight: 900;
  letter-spacing: 0.04em;
  color: #f0abfc;
  text-shadow:
    0 0 12px #e879f9,
    0 0 24px #a855f7,
    0 0 48px #7e22ce;
  margin: 0;
  line-height: 1.1;
}

.title-version {
  color: #fde047;
  text-shadow: 0 0 10px #fde047, 0 0 20px #f97316;
}

.title-version.neon {
  animation: neon-flicker 2s ease-in-out infinite;
}

.title-subtitle {
  font-size: clamp(11px, 2vw, 14px);
  color: #cbd5e1;
  letter-spacing: 6px;
  text-transform: uppercase;
  opacity: 0.7;
  margin: 0;
  padding-left: 6px; /* visual balance from letter-spacing */
}

@keyframes neon-flicker {
  0%, 100% { opacity: 1; filter: brightness(1); }
  45% { opacity: 1; filter: brightness(1.15); }
  50% { opacity: 0.92; filter: brightness(0.95); }
  55% { opacity: 1; filter: brightness(1.15); }
  60% { opacity: 0.95; filter: brightness(1); }
}

/* Menu */
.menu-items {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 16px;
  min-width: 240px;
}

.menu-btn {
  padding: 14px 32px;
  font-size: 16px;
  font-weight: 700;
  color: #ffffff;
  background: rgba(76, 29, 149, 0.75);
  border: 2px solid #a855f7;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.15s ease;
  letter-spacing: 1px;
  touch-action: manipulation;
}

.menu-btn:hover:not(:disabled) {
  background: rgba(147, 51, 234, 0.9);
  border-color: #e879f9;
  box-shadow: 0 0 20px rgba(232, 121, 249, 0.5);
  transform: translateY(-2px);
}

.menu-btn:active:not(:disabled) {
  transform: translateY(0);
}

.menu-btn.disabled,
.menu-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  background: rgba(51, 65, 85, 0.6);
  border-color: #475569;
  color: #94a3b8;
}

/* Body adjustments — no flex column needed for page layout */
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  background: #070910;
  color: #eef2ff;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  overflow: hidden;
  touch-action: manipulation;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
}
```

**Note:** the existing body CSS has `display: flex; flex-direction: column;` etc. Replace it with the version above (no flex on body — the pages are `position: fixed` and handle their own layout).

**Also:** the `#stageWrap` / `.stage-wrap` styles stay unchanged (used inside `#pageGame`).

### 10. `tests/t7_page_manager.test.js` (NEW — 17 tests)

All Node-runnable (no DOM). Covers `PageManager`, `FeatureFlags`, `ThemeConfig`, `BackgroundLoop`.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { PageManager } from '../src/ui/PageManager.js';
import {
  USE_CLOUD,
  USE_CRAZYGAMES,
  USE_LEADERBOARD,
  USE_STORY_MODE,
} from '../src/ui/FeatureFlags.js';
import { THEME } from '../src/ui/ThemeConfig.js';
import { BackgroundLoop } from '../src/demo/BackgroundLoop.js';

// ===== PageManager =====

test('PageManager: new instance has null current and empty history', () => {
  const pm = new PageManager();
  assert.equal(pm.current, null);
  assert.deepEqual(pm.history, []);
});

test('PageManager: register + has', () => {
  const pm = new PageManager();
  pm.register('foo', {});
  assert.equal(pm.has('foo'), true);
  assert.equal(pm.has('bar'), false);
});

test('PageManager: goTo unknown page throws', () => {
  const pm = new PageManager();
  assert.throws(() => pm.goTo('nope'), /unknown page/);
});

test('PageManager: goTo first page triggers onEnter, no history', () => {
  const pm = new PageManager();
  let entered = 0;
  pm.register('a', { onEnter: () => { entered += 1; } });
  pm.goTo('a');
  assert.equal(entered, 1);
  assert.equal(pm.current, 'a');
  assert.deepEqual(pm.history, []);
});

test('PageManager: goTo different page triggers exit + enter, pushes history', () => {
  const pm = new PageManager();
  let aEnter = 0, aExit = 0, bEnter = 0;
  pm.register('a', { onEnter: () => { aEnter += 1; }, onExit: () => { aExit += 1; } });
  pm.register('b', { onEnter: () => { bEnter += 1; } });
  pm.goTo('a');
  pm.goTo('b');
  assert.equal(aEnter, 1);
  assert.equal(aExit, 1);
  assert.equal(bEnter, 1);
  assert.equal(pm.current, 'b');
  assert.equal(pm.history.length, 1);
  assert.equal(pm.history[0].pageId, 'a');
});

test('PageManager: goTo same page is no-op', () => {
  const pm = new PageManager();
  let enterCount = 0, exitCount = 0;
  pm.register('a', { onEnter: () => { enterCount += 1; }, onExit: () => { exitCount += 1; } });
  pm.goTo('a');
  pm.goTo('a');
  assert.equal(enterCount, 1);
  assert.equal(exitCount, 0);
});

test('PageManager: back returns to previous page', () => {
  const pm = new PageManager();
  pm.register('a', {});
  pm.register('b', {});
  pm.goTo('a');
  pm.goTo('b');
  pm.back();
  assert.equal(pm.current, 'a');
  assert.equal(pm.history.length, 0);
});

test('PageManager: back on empty history is no-op', () => {
  const pm = new PageManager();
  pm.register('a', {});
  pm.goTo('a');
  pm.back();
  assert.equal(pm.current, 'a');
});

test('PageManager: goTo passes params to onEnter', () => {
  const pm = new PageManager();
  let received = null;
  pm.register('a', { onEnter: (p) => { received = p; } });
  pm.goTo('a', { foo: 'bar' });
  assert.deepEqual(received, { foo: 'bar' });
});

test('PageManager: back passes stored params to previous onEnter', () => {
  const pm = new PageManager();
  let aParams = null;
  pm.register('a', { onEnter: (p) => { aParams = p; } });
  pm.register('b', {});
  pm.goTo('a', { x: 1 });
  pm.goTo('b');
  pm.back();
  assert.deepEqual(aParams, { x: 1 });
});

test('PageManager: history returns a copy (mutation-safe)', () => {
  const pm = new PageManager();
  pm.register('a', {});
  pm.register('b', {});
  pm.goTo('a');
  pm.goTo('b');
  const h = pm.history;
  h.push({ pageId: 'fake' });
  assert.equal(pm.history.length, 1);
});

// ===== FeatureFlags =====

test('FeatureFlags: all exported flags are booleans', () => {
  assert.equal(typeof USE_CLOUD, 'boolean');
  assert.equal(typeof USE_CRAZYGAMES, 'boolean');
  assert.equal(typeof USE_LEADERBOARD, 'boolean');
  assert.equal(typeof USE_STORY_MODE, 'boolean');
});

// ===== ThemeConfig =====

test('ThemeConfig: has title, background, menu sections', () => {
  assert.ok(THEME.title);
  assert.ok(THEME.title.main);
  assert.ok(THEME.title.version);
  assert.ok(THEME.title.subtitle);
  assert.ok(THEME.background);
  assert.ok(THEME.menu);
  assert.ok(Array.isArray(THEME.menu.items));
});

test('ThemeConfig: menu items each have id, label, enabled', () => {
  for (const item of THEME.menu.items) {
    assert.equal(typeof item.id, 'string');
    assert.equal(typeof item.label, 'string');
    assert.equal(typeof item.enabled, 'boolean');
  }
});

test('ThemeConfig: exactly one disabled item (online placeholder)', () => {
  const disabled = THEME.menu.items.filter((i) => !i.enabled);
  assert.equal(disabled.length, 1);
  assert.equal(disabled[0].id, 'online');
});

// ===== BackgroundLoop =====

test('BackgroundLoop: creates World with two fighters', () => {
  const loop = new BackgroundLoop({ seed: 1, heroA: 'tai', heroB: 'abyss_claw' });
  assert.equal(loop.world.fighters.length, 2);
  assert.equal(loop.world.fighters[0].heroId, 'tai');
  assert.equal(loop.world.fighters[1].heroId, 'abyss_claw');
});

test('BackgroundLoop: step advances the world', () => {
  const loop = new BackgroundLoop({ seed: 1 });
  const tickBefore = loop.world.tick;
  loop.step();
  assert.equal(loop.world.tick, tickBefore + 1);
});

test('BackgroundLoop: restarts after match ends', () => {
  const loop = new BackgroundLoop({ seed: 1 });
  // Force match to finish
  loop.world.matchState.phase = 'FINISHED';
  let restarted = false;
  for (let i = 0; i < 70; i++) {
    loop.step();
    if (loop.world.tick <= 1 && loop.world.matchState.phase === 'ACTIVE') {
      restarted = true;
      break;
    }
  }
  assert.equal(restarted, true, 'loop must restart after 60-tick hold');
});
```

**Expected:** 85 + 17 = **102 tests total** after T7.

---

## ACCEPTANCE CRITERIA

- **AC1:** All 10 deliverables exist (7 new + 3 modified: main.js, index.html, docs/PROJECT_PLAN.md is new — actually 8 new + 2 modified = 10 total)
  - New: `docs/PROJECT_PLAN.md`, `src/ui/FeatureFlags.js`, `src/ui/ThemeConfig.js`, `src/ui/PageManager.js`, `src/demo/BackgroundLoop.js`, `src/demo/BackgroundDemo.js`, `src/ui/pages/MainPage.js`, `tests/t7_page_manager.test.js` (8 new)
  - Modified: `src/main.js`, `index.html` (2 modified)
- **AC2:** `npm test` passes — **102/102**, exit 0
- **AC3:** `git diff src/logic/` is empty (T7 must not touch logic)
- **AC4:** `git diff src/game/` is empty (T7 must not touch game layer)
- **AC5:** All 85 existing tests pass unchanged
- **AC6:** `src/ui/**` import boundary preserved — T5 boundary test still passes (T7 doesn't add imports that break it; `MainPage.js` in `src/ui/pages/` is in a sub-folder so unrestricted, but even top-level would be safe since it only imports nothing external)
- **AC7:** `src/demo/**` uses only `src/logic/*` + `src/game/*` + canvas/DOM (allowed by hard rule 4)
- **AC8:** Browser check — main page loads by default; animated bot-vs-bot background at 35% opacity; title "巔峰對決 2.0" with neon flicker on "2.0"; "demo" subtitle below; 3 menu buttons (online disabled + bot + dual)
- **AC9:** Browser check — clicking "🤖 AI 對戰" navigates to game page (bot_1v1 mode); clicking "👥 雙人同機" navigates to game page (dual_180 mode); clicking "← 主頁" returns to main page
- **AC10:** Browser check — background demo pauses when on game page (CPU drops), resumes when back to main page
- **AC11:** Browser check — after returning from game, main page still shows background animation running
- **AC12:** ThemeConfig edits — changing `THEME.title.main` text or `THEME.menu.items` updates main page after reload (no code changes needed to rebrand)

## OUT OF SCOPE

- Do NOT touch `src/logic/**`
- Do NOT touch `src/game/**` (all 8 files untouched)
- Do NOT touch `src/ui/InputState.js`, `LayoutManager.js`, `TouchControls.js`, `ModeSelector.js`, `EmojiBar.js`
- Do NOT touch `tests/t1*..t6*`
- Do NOT wire `IconManager` (that's T8)
- Do NOT add hero select, mode select, result screens (T8)
- Do NOT add achievements (T9)
- Do NOT add settings page (T10)
- Do NOT add online mode (T11)
- Do NOT add Firebase (T12)
- Do NOT add character gallery (deferred to roster expansion ticket)
- Do NOT add new heroes
- Do NOT modify `docs/COMBAT_DESIGN.md`, `docs/FEEL_SPEC.md`, `docs/V16_DEVIATION_REGISTER.md`, `docs/PROJECT_STATE.md` (main will update PROJECT_STATE manually after T7 closes)
- Do NOT delete `src/ui/ModeSelector.js` file — leave it dormant (T8 or later may delete)
- Do NOT touch `legacy/index.html`

---

## EVIDENCE PACKAGE

```
EVIDENCE/T7/
  manifest.json               { ticket, date_utc, files:[{path,sha256,loc}], commands_run:[...] }
  REPORT.md                   PASS/FAIL table per AC1-AC12
  tests/output.txt            raw node --test output (102 pass, exit 0)
  audits/forbidden_tokens.txt raw grep (see command block below)
  audits/loc.txt              raw wc -l src/logic/**
  audits/git_diff_logic.txt   raw git diff src/logic/ (empty)
  audits/git_diff_game.txt    raw git diff src/game/ (empty)
  deviations.md               any new deviation, or "none"
```

**Forbidden token audit** — run:
```bash
{
  echo "=== src/logic ==="
  grep -rnE "Math\.random|Date\.now|performance\.now|requestAnimationFrame|window\.|document\." src/logic/ || true
  echo "=== src/game ==="
  grep -rnE "Math\.random|Date\.now|performance\.now" src/game/ || true
  echo "=== src/ui ==="
  grep -rnE "Math\.random" src/ui/ || true
  echo "=== src/demo ==="
  grep -rnE "Math\.random" src/demo/ || true
} > EVIDENCE/T7/audits/forbidden_tokens.txt
```
All sections should be **empty** (0 matches).

---

## WHEN DONE

1. Reply with the REPORT.md PASS/FAIL table.
2. Reply with the manifest.json file list.
3. Reply with any deviations.md entries.
4. Reply with manual browser verification steps.
5. STOP. Do not start T8.

---

## QUICK REFERENCE — Pitfalls

1. **`src/demo/` is the escape hatch for T7** — this is the ONE new folder allowed to use `World` + `BotController` + `Renderer` for a decorative bot-vs-bot demo. It's exempt from the `src/ui/**` and `src/game/**` boundary tests because those tests only check top-level files. Do not move files into `src/demo/` unless they are background-demo-specific.

2. **`FixedViewport` in BackgroundDemo** — do NOT use `ViewportSync`. `ViewportSync.resize()` sets canvas intrinsic size = CSS size × dpr → a fullscreen bg canvas becomes 1920×1080. `FixedViewport` keeps the canvas at its 480×270 intrinsic size (fixed in HTML attributes) and CSS `object-fit: cover` scales visually. Small canvas = fast.

3. **VfxManager dedup during restart** — `BackgroundLoop._reset()` creates a fresh `World`. Event keys reset to tick-0-based. If you don't clear `VfxManager.processedKeys`, the new match's events would be silently ignored (same keys as previous match). **Detect restart in BackgroundDemo** (via `newTick < prevTick`) and call `vfxManager.reset()` + `backgroundManager.clear()`.

4. **VfxManager.consumeEvents per step** — `World.step()` clears `world.events` at the start of each call. If BackgroundDemo runs multiple steps per frame, intermediate events are lost. **Consume events after each step**, not once at frame end. (Renderer also calls `consumeEvents(world.events)` internally, but that's a no-op via `processedKeys` dedup.)

5. **`world.simTimeMs` sync** — `World` doesn't set `simTimeMs` internally. `Renderer.render` uses `getSimTimeMs(world)` which falls back to `tick * MS_PER_TICK`. But `VfxManager.consumeEvents(events, simTimeMs, ...)` needs the param explicitly. **Set `world.simTimeMs = world.tick * MS_PER_TICK`** after each step (or pass computed value to consumeEvents).

6. **Move `requestAnimationFrame(frame)` to TOP of frame()** — T7 adds an early return when `pageManager.current !== 'game'`. RAF must be scheduled BEFORE the early return, otherwise the loop dies after first non-game frame.

7. **`onModeChange` function removal** — the existing function is no longer called from ModeSelector (removed). Either delete it or inline its body into the game page's `onEnter`. Recommendation: delete `onModeChange`, put the 5 lines directly in `onEnter`.

8. **Emoji bar / touch controls cleanup on game page exit** — when leaving game page, destroy `emojiBar`, `p1Controls`, `p2Controls`. Otherwise they remain in the DOM and would render on main page (since `#touchRoot` is fixed-position outside any page container).

9. **Boot sequence simplification** — remove the direct `createMatch(1337)` / `rebuildEmojiBar()` / `syncStageOrientation()` / `rebuildTouchControls()` calls from boot. Only `pageManager.goTo('main')` and `requestAnimationFrame(frame)` happen at boot. The first `goTo('main')` triggers main page onEnter (background demo starts). Then when user clicks bot/dual menu, `goTo('game')` triggers game onEnter (creates match).

10. **`modeSelectorRoot` DOM element removed** — T7 removes the `#modeSelectorRoot` div from `index.html`. ModeSelector.js file stays in `src/ui/` (dormant), but main.js no longer imports or uses it. Only `#touchRoot` remains as a floating overlay container.

11. **Menu `disabled` buttons** — Online button is `disabled` in HTML AND has `disabled` CSS class. MainPage's click handler must check `btn.disabled` before calling `onMenuClick`. Otherwise disabled button still fires click in some browsers.

12. **`mainPageContent` innerHTML** — MainPage renders HTML into `#mainPageContent`. Title text "巔峰對決" and "2.0" are from `THEME.title`. `main.js` does NOT hardcode title strings. Rebrand = edit `ThemeConfig.js` only.

13. **`Menu` onMenuClick for `dual` mode** — the mode ID is `MODES.DUAL_180` (from LayoutManager.js). Menu uses id `'dual'` (not `'dual_180'`). Map in `main.js`'s onMenuClick handler: `if (menuId === 'dual') pageManager.goTo('game', { mode: MODES.DUAL_180 });`. Also `if (menuId === 'bot') pageManager.goTo('game', { mode: MODES.BOT_1V1 });`.

14. **Background loop CPU** — `BackgroundDemo` runs 30 fps × ~2 sim ticks per frame = 60 ticks/sec actual sim. It uses a full `World` + 2 `BotController`s + `VfxManager` + `BackgroundManager`. Expect ~5-10% CPU on mid-range hardware. If too heavy, `THEME.background.fps` can be lowered to 20 (change in ThemeConfig, no code change).

15. **Do not use `Math.random()` anywhere in T7 code** — the audit checks all 4 src folders (`logic`, `game`, `ui`, `demo`). Use `world.rng()` from the demo's world, or just don't need randomness (bot behavior is deterministic via seed).