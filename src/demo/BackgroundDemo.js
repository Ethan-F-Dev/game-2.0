// src/demo/BackgroundDemo.js — Canvas wrapper around BackgroundLoop for main menu

import { BackgroundLoop } from './BackgroundLoop.js';
import { Renderer } from '../game/Renderer.js';
import { AnimationController } from '../game/AnimationController.js';
import { BackgroundManager } from '../game/BackgroundManager.js';
import { VfxManager } from '../game/VfxManager.js';

const MS_PER_TICK = 1000 / 60;
const DEFAULT_FADE_OUT_TICKS = 30;
const DEFAULT_FADE_IN_TICKS = 30;

function smoothstep(t) {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}

/**
 * Fixed-size viewport — canvas keeps its intrinsic dimension (1280x720 from ThemeConfig).
 * CSS scales the canvas visually to fill the viewport (object-fit: cover).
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
    return { x: 0, y: 0 };
  }

  beginWorldFrame(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#070910';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Letterbox 1280x720 logical arena into the intrinsic canvas size
    const scale = Math.min(this.canvas.width / this.logicalW, this.canvas.height / this.logicalH);
    const cx = this.canvas.width * 0.5;
    const cy = this.canvas.height * 0.5;
    ctx.setTransform(scale, 0, 0, scale, cx, cy);
  }
}

function injectEventPositions(events, world) {
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (ev && ev.x === undefined && ev.y === undefined) {
      const lookupId = ev.targetId || ev.fighterId || ev.id;
      let f = lookupId ? world.getFighter(lookupId) : null;
      if (!f && typeof ev.id === 'string' && ev.id.includes('_')) {
        f = world.getFighter(ev.id.split('_')[0]);
      }
      if (f) {
        ev.x = f.x;
        ev.y = f.y;
      }
    }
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
    // BackgroundDemo owns hold + fade-out + restart + fade-in so reset happens behind full dark
    this.loop = new BackgroundLoop({
      seed: opts.seed ?? 999,
      heroA: opts.heroA ?? 'tai',
      heroB: opts.heroB ?? 'abyss_claw',
      holdTicks: Number.MAX_SAFE_INTEGER,
    });
    this._holdTicks = opts.holdAfterMatchTicks ?? 60;
    this._fadeOutTicks = opts.fadeOutTicks ?? DEFAULT_FADE_OUT_TICKS;
    this._fadeInTicks = opts.fadeInTicks ?? DEFAULT_FADE_IN_TICKS;
    this._phase = 'playing'; // 'playing' | 'holding' | 'fading_out' | 'fading_in'
    this._phaseTicks = 0;
    this._fadeAlpha = 1;

    this._fps = opts.fps ?? 30;
    this._stepMs = 1000 / this._fps;
    this._accum = 0;
    this._lastTs = null;
    this._running = false;
    this._rafId = null;
    this._frame = this._frame.bind(this);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTs = null;
    this._accum = 0;
    this._rafId = requestAnimationFrame(this._frame);
  }

  pause() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  resume() {
    if (this._running) return;
    this._running = true;
    this._lastTs = null;
    this._rafId = requestAnimationFrame(this._frame);
  }

  _stepSimulation() {
    const events = this.loop.step();
    if (events.length > 0) {
      injectEventPositions(events, this.loop.world);
      const simTimeMs = this.loop.world.tick * MS_PER_TICK;
      this.vfxManager.consumeEvents(events, simTimeMs, this.backgroundManager);
    }
  }

  _advanceVisualClock() {
    const base =
      typeof this.loop.world.simTimeMs === 'number'
        ? this.loop.world.simTimeMs
        : this.loop.world.tick * MS_PER_TICK;
    this.loop.world.simTimeMs = base + MS_PER_TICK;
  }

  _tickPhase() {
    if (this._phase === 'playing') {
      this._stepSimulation();
      if (this.loop.world.matchState.phase === 'FINISHED') {
        this._phase = this._holdTicks > 0 ? 'holding' : 'fading_out';
        this._phaseTicks = 0;
        this._fadeAlpha = 1;
      }
      return;
    }

    if (this._phase === 'holding') {
      this._advanceVisualClock();
      this._phaseTicks += 1;
      if (this._phaseTicks >= this._holdTicks) {
        this._phase = 'fading_out';
        this._phaseTicks = 0;
      }
      return;
    }

    if (this._phase === 'fading_out') {
      this._advanceVisualClock();
      this._phaseTicks += 1;
      const t = this._fadeOutTicks > 0 ? this._phaseTicks / this._fadeOutTicks : 1;
      this._fadeAlpha = 1 - smoothstep(t);

      if (this._phaseTicks >= this._fadeOutTicks) {
        this.loop.restart();
        this.loop.world.simTimeMs = 0;
        this.vfxManager.reset();
        this.backgroundManager.clear();
        this._phase = 'fading_in';
        this._phaseTicks = 0;
        this._fadeAlpha = 0;
      }
      return;
    }

    if (this._phase === 'fading_in') {
      this._stepSimulation();
      this._phaseTicks += 1;
      const t = this._fadeInTicks > 0 ? this._phaseTicks / this._fadeInTicks : 1;
      this._fadeAlpha = smoothstep(t);

      if (this.loop.world.matchState.phase === 'FINISHED') {
        this._phase = this._holdTicks > 0 ? 'holding' : 'fading_out';
        this._phaseTicks = 0;
        this._fadeAlpha = 1;
      } else if (this._phaseTicks >= this._fadeInTicks) {
        this._fadeAlpha = 1;
        this._phase = 'playing';
        this._phaseTicks = 0;
      }
    }
  }

  _frame(ts) {
    this._rafId = null;
    if (!this._running) return;

    if (this._lastTs === null) {
      this._lastTs = ts;
    }
    const delta = Math.min(100, Math.max(0, ts - this._lastTs));
    this._lastTs = ts;
    this._accum += delta;

    while (this._accum >= this._stepMs) {
      this._tickPhase();
      this._accum -= this._stepMs;
    }

    // Renderer also calls vfxManager.consumeEvents(world.events) — no-op via processedKeys
    this.renderer.render(this.loop.world, {
      showHitbox: false,
      hpBarDirections: { p1: 'up', p2: 'up' },
      arenaRotation: 0,
      emojis: null,
    });

    if (this._fadeAlpha < 1) {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(7, 9, 16, ${1 - this._fadeAlpha})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.restore();
    }

    this._rafId = requestAnimationFrame(this._frame);
  }

  destroy() {
    this.pause();
    this.vfxManager.reset();
    this.backgroundManager.clear();
    this._phase = 'playing';
    this._phaseTicks = 0;
    this._fadeAlpha = 1;
  }
}