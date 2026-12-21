// src/game/BackgroundManager.js — Arena floor, markings, and persistent battle-scar layer

import {
  ARENA_HEIGHT,
  ARENA_MIN_X,
  ARENA_MIN_Y,
  ARENA_WIDTH,
  TICK_RATE_HZ,
} from '../logic/Constants.js';

const SCAR_FADE_INTERVAL_TICKS = 6;
const SCAR_FADE_ALPHA = 0.025;
const GRID_STEP = 64;

export class BackgroundManager {
  constructor(canvasFactory = null) {
    this.width = ARENA_WIDTH;
    this.height = ARENA_HEIGHT;
    this.lastTick = 0;
    this.lastFadeBucket = 0;

    if (typeof canvasFactory === 'function') {
      this.scarCanvas = canvasFactory(this.width, this.height);
    } else if (typeof document !== 'undefined') {
      this.scarCanvas = document.createElement('canvas');
      this.scarCanvas.width = this.width;
      this.scarCanvas.height = this.height;
    } else {
      this.scarCanvas = null;
    }
    this.scarCtx = this.scarCanvas ? this.scarCanvas.getContext('2d') : null;
  }

  worldToScarX(x) {
    return x - ARENA_MIN_X;
  }

  worldToScarY(y) {
    return y - ARENA_MIN_Y;
  }

  clear() {
    this.lastTick = 0;
    this.lastFadeBucket = 0;
    if (this.scarCtx) {
      this.scarCtx.clearRect(0, 0, this.width, this.height);
    }
  }

  /**
   * Advances battle-scar fade strictly on 60 Hz simulation ticks derived from simTimeMs.
   */
  update(simTimeMs) {
    const tick = Math.floor((simTimeMs * TICK_RATE_HZ) / 1000 + 1e-6);
    if (tick < this.lastTick) {
      this.lastTick = tick;
      this.lastFadeBucket = Math.floor(tick / SCAR_FADE_INTERVAL_TICKS);
      return;
    }
    this.lastTick = tick;

    const bucket = Math.floor(tick / SCAR_FADE_INTERVAL_TICKS);
    if (bucket > this.lastFadeBucket && this.scarCtx) {
      const steps = Math.min(bucket - this.lastFadeBucket, 12);
      this.scarCtx.save();
      this.scarCtx.globalCompositeOperation = 'destination-out';
      this.scarCtx.fillStyle = `rgba(0, 0, 0, ${SCAR_FADE_ALPHA})`;
      for (let i = 0; i < steps; i++) {
        this.scarCtx.fillRect(0, 0, this.width, this.height);
      }
      this.scarCtx.restore();
    }
    this.lastFadeBucket = bucket;
  }

  stampClawScar(x, y, angle = 0, heavy = false) {
    if (!this.scarCtx) return;
    const ctx = this.scarCtx;
    ctx.save();
    ctx.translate(this.worldToScarX(x), this.worldToScarY(y));
    ctx.rotate(angle);
    ctx.strokeStyle = heavy ? 'rgba(192, 132, 252, 0.34)' : 'rgba(168, 85, 247, 0.22)';
    ctx.lineWidth = heavy ? 3.2 : 2.0;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-18, i * (heavy ? 11 : 8));
      ctx.quadraticCurveTo(0, i * (heavy ? 14 : 9), 22, i * (heavy ? 9 : 6));
      ctx.stroke();
    }
    ctx.restore();
  }

  stampMagmaCrater(x, y, radius = 155) {
    if (!this.scarCtx) return;
    const ctx = this.scarCtx;
    ctx.save();
    ctx.translate(this.worldToScarX(x), this.worldToScarY(y));
    ctx.strokeStyle = 'rgba(234, 88, 12, 0.35)';
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + 0.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a + 0.15) * (radius * 0.55), Math.sin(a + 0.15) * (radius * 0.55));
      ctx.lineTo(Math.cos(a - 0.1) * (radius * 0.9), Math.sin(a - 0.1) * (radius * 0.9));
      ctx.stroke();
    }
    ctx.restore();
  }

  stampKoScorch(x, y) {
    if (!this.scarCtx) return;
    const ctx = this.scarCtx;
    ctx.save();
    ctx.translate(this.worldToScarX(x), this.worldToScarY(y));
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
    g.addColorStop(0, 'rgba(244, 63, 94, 0.4)');
    g.addColorStop(0.6, 'rgba(88, 28, 135, 0.24)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  render(ctx) {
    // Base arena floor
    ctx.fillStyle = '#0d1220';
    ctx.fillRect(ARENA_MIN_X, ARENA_MIN_Y, ARENA_WIDTH, ARENA_HEIGHT);

    // Tactical grid centered on (0, 0)
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let x = ARENA_MIN_X; x <= -ARENA_MIN_X; x += GRID_STEP) {
      ctx.beginPath();
      ctx.moveTo(x, ARENA_MIN_Y);
      ctx.lineTo(x, -ARENA_MIN_Y);
      ctx.stroke();
    }
    for (let y = ARENA_MIN_Y; y <= -ARENA_MIN_Y; y += GRID_STEP) {
      ctx.beginPath();
      ctx.moveTo(ARENA_MIN_X, y);
      ctx.lineTo(-ARENA_MIN_X, y);
      ctx.stroke();
    }

    // Arena perimeter border
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.55)';
    ctx.lineWidth = 6;
    ctx.strokeRect(ARENA_MIN_X + 3, ARENA_MIN_Y + 3, ARENA_WIDTH - 6, ARENA_HEIGHT - 6);

    // Center duel ring & axis markers
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 180, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, ARENA_MIN_Y + 16);
    ctx.lineTo(0, -ARENA_MIN_Y - 16);
    ctx.stroke();
    ctx.restore();

    // Persistent battle scars overlay
    if (this.scarCanvas) {
      ctx.drawImage(this.scarCanvas, ARENA_MIN_X, ARENA_MIN_Y);
    }
  }
}