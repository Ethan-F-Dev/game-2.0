// src/game/VfxManager.js — Event-driven ephemeral VFX with processedKeys dedup

const MAX_PROCESSED_KEYS = 2048;

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function makeKeyRng(key) {
  let state = hashString(key) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export class VfxManager {
  constructor() {
    this.processedKeys = new Set();
    this.processedOrder = [];
    this.effects = [];
    this.particles = [];
    this.afterimages = [];
    this.popups = [];
    this.shakeTimerSec = 0;
    this.shakeMag = 0;
    this.lastSimTimeMs = null;
  }

  reset() {
    this.processedKeys.clear();
    this.processedOrder.length = 0;
    this.effects.length = 0;
    this.particles.length = 0;
    this.afterimages.length = 0;
    this.popups.length = 0;
    this.shakeTimerSec = 0;
    this.shakeMag = 0;
    this.lastSimTimeMs = null;
  }

  _rememberKey(key) {
    this.processedKeys.add(key);
    this.processedOrder.push(key);
    if (this.processedOrder.length > MAX_PROCESSED_KEYS) {
      const oldest = this.processedOrder.shift();
      this.processedKeys.delete(oldest);
    }
  }

  _addShake(mag, durationSec = 0.16) {
    if (!mag || mag <= 0) return;
    this.shakeTimerSec = Math.max(this.shakeTimerSec, durationSec);
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  _spawnBurst(x, y, count, primaryColor, secondaryColor, rng, opts = {}) {
    const minSpeed = opts.minSpeed ?? 65;
    const maxSpeed = opts.maxSpeed ?? 260;
    const minSize = opts.minSize ?? 2.5;
    const maxSize = opts.maxSize ?? 6.0;
    const life = opts.life ?? 0.55;
    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2;
      const spd = minSpeed + rng() * (maxSpeed - minSpeed);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: minSize + rng() * (maxSize - minSize),
        color: rng() > 0.35 ? primaryColor : secondaryColor,
        life,
        maxLife: life,
      });
    }
  }

  /**
   * Consumes world.events[] once per unique eventKey.
   * Ephemeral effects live here; persistent entities are drawn by Renderer from world state.
   */
  consumeEvents(events, simTimeMs, backgroundManager = null) {
    if (!Array.isArray(events) || events.length === 0) return;

    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (!ev) continue;
      const key = ev.eventKey ?? `${ev.tick ?? 0}:${ev.type ?? 'UNK'}:${ev.id ?? i}`;
      if (this.processedKeys.has(key)) continue;
      this._rememberKey(key);

      const rng = makeKeyRng(key);
      const type = String(ev.type || '').toUpperCase();
      const x = ev.x ?? 0;
      const y = ev.y ?? 0;
      const angle = ev.angle ?? ev.facingAngle ?? 0;

      if (type === 'ZONE_SPAWN') {
        if (ev.zoneType === 'magma_abyss') {
          this._addShake(8, 0.24);
          backgroundManager?.stampMagmaCrater(x, y, (ev.radius ?? 165) * 0.94);
          this.effects.push({
            type: 'meteor_ring',
            x,
            y,
            angle: 0,
            life: 0.38,
            maxLife: 0.38,
          });
          this._spawnBurst(x, y, 14, '#f97316', '#fde047', rng, { life: 0.45 });
        } else if (ev.zoneType === 'stationary_flame_field') {
          this._spawnBurst(x, y, 12, '#fb923c', '#fde047', rng, { life: 0.42 });
        }
      } else if (type === 'PROJ_SPAWN') {
        this._spawnBurst(x, y, 6, '#f97316', '#fde047', rng, {
          minSpeed: 40,
          maxSpeed: 130,
          life: 0.28,
        });
      } else if (type === 'PROJ_HIT' || type === 'PROJ_EXPIRE') {
        this._addShake(type === 'PROJ_HIT' ? 7 : 3, 0.16);
        this._spawnBurst(x, y, type === 'PROJ_HIT' ? 20 : 10, '#f97316', '#fde047', rng);
      } else if (type === 'DAMAGE' || type === 'HIT' || type === 'MELEE_HIT') {
        const dmg = Math.round(ev.hpDamage ?? ev.amount ?? ev.damage ?? 0);
        const heavy = dmg >= 350 || Boolean(ev.applyFluorescentMark) || Boolean(ev.knockupZ);
        const primary = ev.color || (ev.heroId === 'tai' ? '#f97316' : '#c084fc');
        const secondary = ev.secondaryColor || (ev.heroId === 'tai' ? '#fde047' : '#f0abfc');
        this._spawnBurst(x, y, ev.particleCount ?? (heavy ? 15 : 8), primary, secondary, rng);
        this._addShake(ev.shake ?? (heavy ? 5 : 2), 0.16);

        if (dmg > 0) {
          this.popups.push({
            x: x + (rng() - 0.5) * 24,
            y: y - 38,
            text: `-${dmg}`,
            color: heavy ? '#f0abfc' : '#ffffff',
            scale: heavy ? 1.26 : 1.0,
            life: 0.95,
          });
        }
        if (ev.stunTicks > 0 || ev.statusTag) {
          this.popups.push({
            x,
            y: y - 62,
            text: ev.statusTag || 'STUNNED!',
            color: '#fde047',
            scale: 0.92,
            life: 1.05,
          });
        }
      } else if (type === 'HEAL' || type === 'PASSIVE_HEAL') {
        const heal = Math.round(ev.amount ?? ev.heal ?? 0);
        if (heal > 0) {
          this.popups.push({
            x: x + (rng() - 0.5) * 18,
            y: y - 44,
            text: `+${heal}`,
            color: '#4ade80',
            scale: 0.88,
            life: 0.75,
          });
        }
      } else if (type === 'STUN' || type === 'STATUS_STUN') {
        this.popups.push({
          x,
          y: y - 62,
          text: 'STUNNED!',
          color: '#fde047',
          scale: 0.92,
          life: 1.05,
        });
      } else if (type === 'KO' || type === 'FIGHTER_KO') {
        const teamColor = ev.team === 'crimson' ? '#fb7185' : '#22d3ee';
        this._spawnBurst(x, y, 30, teamColor, '#f8fafc', rng, {
          minSpeed: 95,
          maxSpeed: 315,
          minSize: 4,
          maxSize: 9,
          life: 0.7,
        });
        this._addShake(9, 0.25);
        backgroundManager?.stampKoScorch(x, y);
      } else if (type === 'AFTERIMAGE' || type === 'DASH_AFTERIMAGE') {
        this.afterimages.push({
          x,
          y,
          facingAngle: angle,
          team: ev.team || 'cyan',
          heroId: ev.heroId || 'abyss_claw',
          zHeight: ev.zHeight ?? ev.z ?? 0,
          life: 0.22,
          maxLife: 0.22,
        });
      } else if (
        type === 'VFX' ||
        type === 'ATTACK_VFX' ||
        type === 'SKILL_VFX' ||
        type === 'CLAW_SLASH' ||
        type === 'SINGLE_CLAW' ||
        type === 'DUAL_CLAW' ||
        type === 'GIANT_ULT_CLAW' ||
        type === 'TEARING_WIND' ||
        type === 'TAI_FLAME_PUNCH' ||
        type === 'METEOR_RING'
      ) {
        const vfxType = (ev.vfxType || type).toLowerCase();
        if (vfxType === 'single_claw' || vfxType === 'claw_slash') {
          this.effects.push({
            type: 'single_claw',
            x,
            y,
            angle,
            hand: ev.hand || 'right',
            life: 0.3,
            maxLife: 0.3,
          });
          backgroundManager?.stampClawScar(
            x + Math.cos(angle) * 56,
            y + Math.sin(angle) * 56,
            angle,
            false
          );
        } else if (vfxType === 'dual_claw') {
          this.effects.push({
            type: 'dual_claw',
            x,
            y,
            angle,
            life: 0.36,
            maxLife: 0.36,
          });
          backgroundManager?.stampClawScar(
            x + Math.cos(angle) * 65,
            y + Math.sin(angle) * 65,
            angle,
            true
          );
        } else if (vfxType === 'giant_ult_claw') {
          this.effects.push({
            type: 'giant_ult_claw',
            x,
            y,
            angle,
            style: ev.style || 'right',
            life: 0.44,
            maxLife: 0.44,
          });
          this.effects.push({
            type: 'tearing_wind',
            x: x + Math.cos(angle) * 42,
            y: y + Math.sin(angle) * 42,
            vx: Math.cos(angle) * 240,
            vy: Math.sin(angle) * 240,
            angle,
            life: 0.46,
            maxLife: 0.46,
          });
          backgroundManager?.stampClawScar(
            x + Math.cos(angle) * 75,
            y + Math.sin(angle) * 75,
            angle,
            true
          );
        } else if (vfxType === 'tearing_wind') {
          this.effects.push({
            type: 'tearing_wind',
            x,
            y,
            vx: ev.vx ?? Math.cos(angle) * 240,
            vy: ev.vy ?? Math.sin(angle) * 240,
            angle,
            life: 0.46,
            maxLife: 0.46,
          });
        } else if (vfxType === 'tai_flame_punch') {
          this.effects.push({
            type: 'tai_flame_punch',
            x,
            y,
            angle,
            life: 0.28,
            maxLife: 0.28,
          });
        } else if (vfxType === 'meteor_ring') {
          this.effects.push({
            type: 'meteor_ring',
            x,
            y,
            angle: 0,
            life: 0.45,
            maxLife: 0.45,
          });
          this._addShake(6, 0.2);
        }
      } else if (type === 'ULT_ACTIVATE' || type === 'TAI_ULT') {
        this.effects.push({
          type: 'meteor_ring',
          x,
          y,
          angle: 0,
          life: 0.45,
          maxLife: 0.45,
        });
        this._addShake(6, 0.2);
        this.popups.push({
          x,
          y: y - 54,
          text: ev.label || 'ULTIMATE!',
          color: '#fdba74',
          scale: 1.05,
          life: 1.0,
        });
      }
    }
  }

  /**
   * Advances ephemeral VFX strictly from simulation time delta (no wall clock).
   */
  update(simTimeMs) {
    if (this.lastSimTimeMs === null) {
      this.lastSimTimeMs = simTimeMs;
      return;
    }
    if (simTimeMs < this.lastSimTimeMs) {
      // Match reset or rewind
      this.reset();
      this.lastSimTimeMs = simTimeMs;
      return;
    }

    const dt = (simTimeMs - this.lastSimTimeMs) / 1000;
    this.lastSimTimeMs = simTimeMs;
    if (dt <= 0) return;

    if (this.shakeTimerSec > 0) {
      this.shakeTimerSec = Math.max(0, this.shakeTimerSec - dt);
      if (this.shakeTimerSec === 0) this.shakeMag = 0;
    }

    for (let i = this.effects.length - 1; i >= 0; i--) {
      const v = this.effects[i];
      v.life -= dt;
      if (v.vx) v.x += v.vx * dt;
      if (v.vy) v.y += v.vy * dt;
      if (v.life <= 0) this.effects.splice(i, 1);
    }

    const drag = Math.pow(0.92, dt * 60);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      p.vy *= drag;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y -= 34 * dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  getShakeOffset(simTimeMs) {
    if (this.shakeTimerSec <= 0 || this.shakeMag <= 0) {
      return { x: 0, y: 0 };
    }
    const t = simTimeMs * 0.085;
    return {
      x: Math.sin(t * 1.7) * this.shakeMag,
      y: Math.cos(t * 2.3) * this.shakeMag,
    };
  }

  renderAfterimages(ctx) {
    for (let i = 0; i < this.afterimages.length; i++) {
      const g = this.afterimages[i];
      const alpha = Math.max(0, (g.life / g.maxLife) * 0.42);
      const scale = 1 + (g.zHeight || 0) * 0.35;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.scale(scale, scale);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g.heroId === 'tai' ? '#f97316' : '#a855f7';
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  renderForeground(ctx) {
    for (let i = 0; i < this.effects.length; i++) {
      const v = this.effects[i];
      const p = 1 - v.life / v.maxLife;
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(v.angle || 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, 1 - p);

      if (v.type === 'tai_flame_punch') {
        const r = 34 + p * 38;
        const g = ctx.createRadialGradient(16, 0, 4, 16, 0, r);
        g.addColorStop(0, '#fef08a');
        g.addColorStop(0.5, '#f97316');
        g.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(16, 0, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (v.type === 'single_claw' || v.type === 'giant_ult_claw') {
        const isGiant = v.type === 'giant_ult_claw';
        const r = isGiant ? 150 : 102;
        const dir = v.hand === 'left' || v.style === 'left' ? -1 : 1;
        ctx.strokeStyle = isGiant ? '#e879f9' : '#a855f7';
        ctx.shadowColor = '#c026d3';
        ctx.shadowBlur = isGiant ? 22 : 12;
        for (let k = -1; k <= 1; k++) {
          ctx.lineWidth = isGiant ? 6.5 - Math.abs(k) : 3.2 - Math.abs(k) * 0.6;
          ctx.beginPath();
          if (v.style === 'uppercut') {
            ctx.moveTo(25, k * 18);
            ctx.quadraticCurveTo(100, k * 24, r + 24, k * 10);
          } else {
            ctx.arc(0, 0, r + k * (isGiant ? 13 : 8), -0.85 * dir, 0.85 * dir, dir < 0);
          }
          ctx.stroke();
        }
      } else if (v.type === 'dual_claw') {
        ctx.strokeStyle = '#f0abfc';
        ctx.shadowColor = '#d946ef';
        ctx.shadowBlur = 16;
        ctx.lineWidth = 4;
        for (const dir of [-1, 1]) {
          for (let k = -1; k <= 1; k++) {
            ctx.beginPath();
            ctx.arc(10, dir * 8, 108 + k * 9, -0.75 * dir, 0.65 * dir, dir < 0);
            ctx.stroke();
          }
        }
      } else if (v.type === 'tearing_wind') {
        ctx.strokeStyle = '#d8b4fe';
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 16;
        ctx.lineWidth = 3.5;
        for (let k = -2; k <= 2; k++) {
          const yOff = k * 18;
          const wave = Math.sin(p * 10 + k) * 9;
          ctx.beginPath();
          ctx.moveTo(-25, yOff);
          ctx.quadraticCurveTo(20, yOff + wave, 68, yOff - wave * 0.5);
          ctx.stroke();
        }
      } else if (v.type === 'meteor_ring') {
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, 42 + p * 85, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < this.popups.length; i++) {
      const pop = this.popups[i];
      ctx.save();
      ctx.translate(pop.x, pop.y);
      ctx.globalAlpha = Math.min(1, pop.life * 1.4);
      ctx.font = `900 ${Math.round(18 * pop.scale)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
  }
}