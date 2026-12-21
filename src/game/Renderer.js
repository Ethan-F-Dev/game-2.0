// src/game/Renderer.js — State-driven Canvas 2D arena renderer

import {
  ARENA_HEIGHT,
  ARENA_MIN_X,
  ARENA_MIN_Y,
  ARENA_WIDTH,
  TICK_RATE_HZ,
} from '../logic/Constants.js';
import { AnimationController, getSimTimeMs } from './AnimationController.js';
import { renderStubHero } from './StubHeroRenderer.js';

export class Renderer {
  constructor({
    ctx,
    viewport,
    backgroundManager,
    vfxManager,
    animationController = new AnimationController(),
  }) {
    this.ctx = ctx;
    this.viewport = viewport;
    this.backgroundManager = backgroundManager;
    this.vfxManager = vfxManager;
    this.animationController = animationController;
  }

  render(world, options = {}) {
    const ctx = this.ctx;
    const simTimeMs = getSimTimeMs(world);
    const simSec = simTimeMs / 1000;

    // Consume current tick's events (deduped by processedKeys) and advance visual timers
    this.vfxManager.consumeEvents(world.events, simTimeMs, this.backgroundManager);
    this.backgroundManager.update(simTimeMs);
    this.vfxManager.update(simTimeMs);

    // 1. Viewport world transform (1280x720 centered at (0, 0))
    this.viewport.beginWorldFrame(ctx);

    ctx.save();
    // Clip to logical arena bounds so camera shake / VFX stay inside letterbox frame
    ctx.beginPath();
    ctx.rect(ARENA_MIN_X, ARENA_MIN_Y, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.clip();

    const shake = this.vfxManager.getShakeOffset(simTimeMs);
    if (shake.x !== 0 || shake.y !== 0) {
      ctx.translate(shake.x, shake.y);
    }

    // 2. Arena floor + persistent battle scars
    this.backgroundManager.render(ctx);

    // 3. Persistent zones (state-driven from world.zones[])
    this._renderZones(ctx, world, simSec);

    // 4. Dash afterimages (event-driven from VfxManager)
    this.vfxManager.renderAfterimages(ctx);

    // 5. Fighters (state-driven from world.fighters[] via StubHeroRenderer)
    this._renderFighters(ctx, world, simTimeMs, options);

    // 6. Projectiles (state-driven from world.projectiles[])
    this._renderProjectiles(ctx, world, simSec);

    // 7. Ephemeral VFX, particles, and floating popups (event-driven from VfxManager)
    this.vfxManager.renderForeground(ctx);

    ctx.restore();
  }

  _renderZones(ctx, world, simSec) {
    const zones = world.zones || [];
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      const lifeSec = (z.lifeTicks ?? z.remainingTicks ?? 60) / TICK_RATE_HZ;
      const alpha = Math.max(0, Math.min(1, lifeSec * 1.4));

      ctx.save();
      ctx.translate(z.x, z.y);
      ctx.globalAlpha = alpha;

      if (z.type === 'magma_abyss') {
        const g = ctx.createRadialGradient(0, 0, 8, 0, 0, z.radius);
        g.addColorStop(0, 'rgba(220, 38, 38, 0.82)');
        g.addColorStop(0.55, 'rgba(249, 115, 22, 0.5)');
        g.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
        ctx.fill();

        // Inward swirling abyss rings driven strictly by simSec
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2.4;
        for (let ring = 0; ring < 3; ring++) {
          const p = (simSec * 1.4 + ring * 0.33) % 1;
          const r = z.radius * (1 - p);
          ctx.beginPath();
          ctx.arc(0, 0, r, simSec * 3 + ring, simSec * 3 + ring + Math.PI * 1.4);
          ctx.stroke();
        }
      } else if (z.type === 'stationary_flame_field') {
        const g = ctx.createRadialGradient(0, 0, 6, 0, 0, z.radius);
        g.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
        g.addColorStop(0.7, 'rgba(234, 88, 12, 0.3)');
        g.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(251, 146, 60, 0.78)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.25)';
        ctx.strokeStyle = 'rgba(216, 180, 254, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius || 80, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  _renderFighters(ctx, world, simTimeMs, options) {
    const fighters = world.fighters || [];
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      const pose = this.animationController.getPose(f, simTimeMs);
      renderStubHero(ctx, f, pose, simTimeMs);

      if (options.showHitbox && !f.isDead && f.hp > 0) {
        const angle = f.facingAngle ?? f.angle ?? 0;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, f.radius || 26, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(angle);
        ctx.fillStyle = 'rgba(168, 85, 247, 0.14)';
        ctx.strokeStyle = '#d946ef';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 135, -Math.PI * 0.34, Math.PI * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _renderProjectiles(ctx, world, simSec) {
    const projectiles = world.projectiles || [];
    for (let i = 0; i < projectiles.length; i++) {
      const pr = projectiles[i];
      const angle = pr.angle ?? Math.atan2(pr.vy || 0, pr.vx || 1);
      const radius = pr.radius || 20;

      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(angle);
      ctx.globalCompositeOperation = 'lighter';

      if (pr.type === 'fire_dragon_head') {
        // Stylized flame-head projectile silhouette
        for (let seg = 1; seg <= 3; seg++) {
          const wave = Math.sin(simSec * 16 + seg) * 4;
          ctx.fillStyle = seg % 2 === 0 ? '#ea580c' : '#f97316';
          ctx.beginPath();
          ctx.ellipse(-seg * 14, wave, radius * 0.55, radius * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#f97316';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(radius * 1.1, 0);
        ctx.lineTo(-radius * 0.6, -radius * 0.72);
        ctx.lineTo(-radius * 0.3, 0);
        ctx.lineTo(-radius * 0.6, radius * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }
}