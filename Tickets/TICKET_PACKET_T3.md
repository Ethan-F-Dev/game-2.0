═══════════════════════════════════════════════════════════════
TICKET PACKET T3 — Campus MOBA V16 Rebuild
═══════════════════════════════════════════════════════════════

# ROLE
You are a senior engineer executing exactly one ticket (T3) in the
Campus MOBA V16 rebuild. You have no memory of prior tickets. Everything
you need is in this packet.

# HARD RULES (violating any voids the ticket)
1. src/logic/** imports NOTHING from src/game/**, src/ui/**, or any
   browser API. (Unchanged from T1/T2 — no modifications to src/logic
   in this ticket.)
2. src/game/** MAY use DOM/Canvas (that's its purpose). It CAN import
   pure data from src/logic/Constants.js (arena dimensions, colors) but
   MUST NOT import World, Fighter, DamagePipeline, or any stateful
   logic module.
3. All simulation timing is integer 60 Hz ticks. Presentation derives
   phaseT from world.simTimeMs — never uses Date.now() or performance.now()
   for timing of visuals.
4. Arena is 1280×720 centered at (0, 0), bounds x∈[-640,640], y∈[-360,360].
5. No Pixi.js, no external rendering engine.
6. No new runtime dependencies. Dev-only: vite (installed now via
   `npm install -D vite`).
7. VfxManager consumes world.events[] with processedKeys dedup.
   Renderer draws world state (fighters, zones, projectiles, scar)
   directly. Do NOT duplicate: state draws from world, ephemeral VFX
   from events.
8. Do not edit src/logic/** files, tests/ T1/T2 tests, EVIDENCE/T0/,
   EVIDENCE/T1/, EVIDENCE/T2/, legacy/index.html.
9. Files in src/game/** have NO line limit (the 250-line rule is for
   src/logic/** only).
10. Do not touch heroes. Hero renderers are stubbed in T3 — real art
    comes in T4.

# PROJECT STATE
- T0 CLOSED (freeze + FEEL_SPEC + deviation register)
- T1 CLOSED (deterministic core — 21/21 tests pass, commit 30811e9)
- T2 CLOSED (BotController + ai metadata — 27/27 tests pass, merge 12258fa)
- Existing files you may READ but not modify:
  * src/logic/* (all 17 files)
  * tests/* (all 6 files)
  * docs/FEEL_SPEC.md, docs/COMBAT_DESIGN.md, docs/PROJECT_STATE.md
- legacy/index.html is the V13 demo — reference for visual feel and
  ViewportSync/BackgroundManager patterns (they exist in the demo's
  <script> block but as monolith functions; port them into proper
  ES modules with no design changes)

# TICKET T3: Presentation Layer
## Objective
Make the game visible. Stand up the HTML5 Canvas 2D rendering pipeline
— ViewportSync for cross-resolution framing, Renderer for state drawing,
AnimationController for phaseT, VfxManager for event-driven VFX,
BackgroundManager for battle scars. Wire to World in main.js so P1
(human keyboard+mouse) fights Bot-controlled P2 in a playable arena.

Hero renderers are STUBS (colored circles with team ring + facing
chevron + HP bar). T4 replaces stubs with real hero art. Do not port
renderHeroTopDown/renderTaiTopDown in T3.

## Inputs (upload these files)
1. src/logic/World.js — understand step(inputsById) and world.events[]
2. src/logic/Constants.js — arena dims, colors (import these in src/game)
3. legacy/index.html — reference for ViewportSync / BackgroundManager /
   VfxManager patterns (Snippet 5 / 3 / 2 equivalents in the demo)

## Spec excerpts (reproduced — you will not have V16 itself)

### V16 §2.10 — ViewportSync (Snippet 5, VERBATIM)
```js
// src/game/ViewportSync.js — Guarantees identical visual alignment on all screen sizes
export class ViewportSync {
  constructor(canvas, logicalW = 1280, logicalH = 720) {
    this.canvas = canvas;
    this.logicalW = logicalW;
    this.logicalH = logicalH;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = 1;
    this.resize();
  }
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(rect.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(rect.height * this.dpr));
    this.scale = Math.min(rect.width / this.logicalW, rect.height / this.logicalH);
    this.offsetX = (rect.width - this.logicalW * this.scale) * 0.5;
    this.offsetY = (rect.height - this.logicalH * this.scale) * 0.5;
  }
  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const cssX = clientX - rect.left;
    const cssY = clientY - rect.top;
    const arenaX = (cssX - this.offsetX) / this.scale;
    const arenaY = (cssY - this.offsetY) / this.scale;
    return {
      x: arenaX - this.logicalW * 0.5,
      y: arenaY - this.logicalH * 0.5,
    };
  }
  beginWorldFrame(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#070910';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const totalScale = this.scale * this.dpr;
    const centerX = (this.offsetX + (this.logicalW * 0.5) * this.scale) * this.dpr;
    const centerY = (this.offsetY + (this.logicalH * 0.5) * this.scale) * this.dpr;
    ctx.setTransform(totalScale, 0, 0, totalScale, centerX, centerY);
  }
}