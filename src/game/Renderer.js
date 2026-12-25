// src/game/Renderer.js — State-driven Canvas 2D arena renderer

import {
  ARENA_HEIGHT,
  ARENA_MIN_X,
  ARENA_MIN_Y,
  ARENA_WIDTH,
  STATUS_KO_TICKS,
  TICK_RATE_HZ,
} from '../logic/Constants.js';
import { AnimationController, getSimTimeMs } from './AnimationController.js';
import { renderHero, drawFireDragonHead } from './heroes/index.js';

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
    // Optional ±90° portrait arena rotation (used by dual_180 without touching ViewportSync)
    if (options.arenaRotation === 90 || options.arenaRotation === -90) {
      const canvasEl = this.viewport && this.viewport.canvas;
      if (canvasEl && this.viewport.scale > 0) {
        const dpr = this.viewport.dpr || 1;
        const cssW = canvasEl.width / dpr;
        const cssH = canvasEl.height / dpr;
        const rotatedScale = Math.min(cssW / ARENA_HEIGHT, cssH / ARENA_WIDTH);
        if (Number.isFinite(rotatedScale) && rotatedScale > 0) {
          const scaleFactor = rotatedScale / this.viewport.scale;
          ctx.scale(scaleFactor, scaleFactor);
        }
      }
      ctx.rotate((options.arenaRotation * Math.PI) / 180);
    }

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

    // 5. Fighters (state-driven from world.fighters[] via heroes/index.js)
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
    const simSec = simTimeMs / 1000;

    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      const status = f.status || {};
      const anim = f.anim || {};
      const bag = f.customBag || {};
      const koTicks = status.koTicks || 0;
      const pose = this.animationController.getPose(f, simTimeMs);
      if ((f.isDead || f.hp <= 0) && koTicks <= 0) continue;

      const animState = anim.state || pose.state || 'idle';

      ctx.save();
      ctx.translate(f.x, f.y);
      const baseAlpha = koTicks > 0 ? Math.max(0, Math.min(1, koTicks / STATUS_KO_TICKS)) : 1;
      const untargetableAlpha = status.untargetableTicks > 0 ? 0.4 : 1.0;
      ctx.globalAlpha = baseAlpha * untargetableAlpha;

      // Squash/stretch wraps hero art (matches legacy)
      if (status.squashTicks > 0) {
        ctx.scale(1.16, 0.86);
      }

      // Hero art
      ctx.save();
      ctx.translate(-48, -48);
      renderHero(ctx, 96, animState, pose.phaseT, {
        heroId: f.heroId,
        team: f.team,
        facingAngle: f.facingAngle ?? 0,
        zHeight: f.zHeight ?? 0,
        hand: anim.hand || pose.hand || 'right',
        ultStage: anim.ultStage || 'right',
        clawsGlowing: f.heroId === 'abyss_claw'
          ? Boolean(bag.hasEmpoweredAtk || animState === 's1' || animState === 's3')
          : false,
        giantClawScale: f.heroId === 'abyss_claw' ? (bag.giantClawScale ?? 1.0) : 1.0,
        ultActive: f.heroId === 'tai' ? (bag.ultActiveTicks > 0) : false,
        ultDragonAngle: f.heroId === 'tai' ? (bag.ultDragonAngle ?? 0) : 0,
        simTimeSec: simSec,
      });
      ctx.restore();

      ctx.restore();

      // Universal overlays (drawn after hero body)
      this._renderFighterOverlays(ctx, f, simTimeMs, options);

      // Hitbox debug (T3 preserved)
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

  _renderFighterOverlays(ctx, f, simTimeMs, options = {}) {
    const status = f.status || {};

    // Hit flash — additive white circle
    if (status.hitFlashTicks > 0) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.arc(0, 0, f.radius || 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Fluorescent mark (abyss_claw emp ATK)
    if (status.fluorescentMarkTicks > 0) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(status.fluorescentMarkAngle || 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, status.fluorescentMarkTicks / 60);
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
    if (status.stunTicks > 0) {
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
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      }
    }

    // HP bar direction (defaults to 'up' if options.hpBarDirections is absent)
    const dir = (options.hpBarDirections && options.hpBarDirections[f.id]) || 'up';
    const arenaRotation = options.arenaRotation || 0;
    this._drawHpBar(ctx, f, dir, arenaRotation);

    // Emoji overlay (T6) — floating emoji above fighter's HP bar for 90 ticks
    if (options.emojis && options.emojis[f.id]) {
      const em = options.emojis[f.id];
      if (em.char && em.ttlTicks > 0) {
        const alpha = Math.min(1, em.ttlTicks / 20); // fade out last 20 ticks
        const emojiOffsets = {
          up:    { x: 0,   y: -70 },
          down:  { x: 0,   y: 60 },
          left:  { x: -68, y: 0 },
          right: { x: 68,  y: 0 },
        };
        const off = emojiOffsets[dir] || emojiOffsets.up;

        ctx.save();
        ctx.translate(f.x + off.x, f.y + off.y);
        if (arenaRotation === 90 || arenaRotation === -90) {
          // Undo portrait arena rotation so emoji stays upright for P1 (bottom seat)
          ctx.rotate((-arenaRotation * Math.PI) / 180);
          // Flip 180° for the opposite seat (P2 at top) to match P2's controls & emoji bar
          if (
            (arenaRotation === -90 && dir === 'left') ||
            (arenaRotation === 90 && dir === 'right')
          ) {
            ctx.rotate(Math.PI);
          }
        }
        ctx.globalAlpha = alpha;
        ctx.font = '36px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(em.char, 0, 0);
        ctx.restore();
      }
    }
  }

  _drawHpBar(ctx, fighter, direction = 'up', arenaRotation = 0) {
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
    if (arenaRotation === 90 || arenaRotation === -90) {
      // Keep the 52x6 HP bar horizontal on screen in rotated portrait arena
      ctx.rotate((-arenaRotation * Math.PI) / 180);
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(-barW / 2, -barH / 2, barW, barH);
    ctx.fillStyle = teamColor;
    ctx.fillRect(-barW / 2 + 1, -barH / 2 + 1, (barW - 2) * hpRatio, barH - 2);
    ctx.restore();
  }

  _renderProjectiles(ctx, world, simSec) {
    const projectiles = world.projectiles || [];
    for (let i = 0; i < projectiles.length; i++) {
      const pr = projectiles[i];
      const angle = pr.angle ?? Math.atan2(pr.vy || 0, pr.vx || 1);
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(angle);
      ctx.globalCompositeOperation = 'lighter';

      if (pr.type === 'fire_dragon_head') {
        drawFireDragonHead(ctx, 1.15, simSec);
      } else {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius || 20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}