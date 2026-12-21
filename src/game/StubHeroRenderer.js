// src/game/StubHeroRenderer.js — T3 placeholder fighter renderer (replaced in T4)

import { STATUS_KO_TICKS, TAI_SPEC } from '../logic/Constants.js';

const TEAM_COLORS = {
  cyan: '#22d3ee',
  crimson: '#fb7185',
};

const HERO_FILL_COLORS = {
  tai: '#f59e0b',
  abyss_claw: '#7e22ce',
};

function readField(fighter, primary, nestedGroup, fallback = 0) {
  if (fighter[primary] !== undefined) return fighter[primary];
  if (nestedGroup && fighter[nestedGroup] && fighter[nestedGroup][primary] !== undefined) {
    return fighter[nestedGroup][primary];
  }
  return fallback;
}

export function renderStubHero(ctx, fighter, pose, simTimeMs) {
  const koTicks = readField(fighter, 'koTicks', 'status', 0);
  if ((fighter.isDead || fighter.hp <= 0) && koTicks <= 0) return;

  const radius = fighter.radius || 26;
  const facingAngle = fighter.facingAngle ?? fighter.angle ?? 0;
  const zHeight = fighter.zHeight ?? fighter.z ?? 0;
  const teamColor = TEAM_COLORS[fighter.team] || '#94a3b8';
  const fillColor = HERO_FILL_COLORS[fighter.heroId] || '#64748b';
  const hitFlashTicks = readField(fighter, 'hitFlashTicks', 'status', 0);
  const squashTicks = readField(fighter, 'squashTicks', 'status', 0);
  const stunTicks = readField(fighter, 'stunTicks', 'status', 0);
  const fluorescentMarkTicks = readField(fighter, 'fluorescentMarkTicks', 'buffs', 0);
  const empoweredTicks = readField(fighter, 'empoweredBuffTicks', 'buffs', 0);
  const hasEmpowered = Boolean(fighter.hasEmpoweredAtk || empoweredTicks > 0);
  const ultActiveTicks = readField(fighter, 'ultActiveTicks', 'buffs', 0);
  const simSec = simTimeMs / 1000;

  ctx.save();
  ctx.translate(fighter.x, fighter.y);

  if (koTicks > 0) {
    ctx.globalAlpha = Math.max(0, Math.min(1, koTicks / STATUS_KO_TICKS));
  }

  // Ground shadow (shrinks with Z elevation)
  const shadowScale = Math.max(0.45, 1 - zHeight * 0.42);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 6, radius * shadowScale, radius * 0.76 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Team ring + facing chevron on ground plane
  ctx.save();
  ctx.rotate(facingAngle);
  ctx.strokeStyle = teamColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = teamColor;
  ctx.beginPath();
  ctx.moveTo(radius + 13, 0);
  ctx.lineTo(radius + 5, -6);
  ctx.lineTo(radius + 5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Body circle (scaled by Z height and squash/stretch)
  const zScale = 1 + zHeight * 0.35;
  const sx = (squashTicks > 0 ? 1.16 : 1.0) * zScale;
  const sy = (squashTicks > 0 ? 0.86 : 1.0) * zScale;

  ctx.save();
  ctx.scale(sx, sy);

  // Subtle idle/move breathing or action extension driven by phaseT
  const isAction = pose.state !== 'idle' && pose.state !== 'move';
  const pulse = isAction ? Math.sin(pose.phaseT * Math.PI) : Math.sin(pose.phaseT * Math.PI * 2) * 0.04;
  const bodyR = radius * 0.82 * (1 + (isAction ? pulse * 0.12 : pulse));

  ctx.fillStyle = fillColor;
  ctx.strokeStyle = '#090712';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, bodyR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Action swing arc indicator driven strictly by phaseT
  if (isAction) {
    ctx.save();
    ctx.rotate(facingAngle);
    ctx.strokeStyle = fighter.heroId === 'tai' ? '#fde047' : '#f0abfc';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.85 * Math.sin(pose.phaseT * Math.PI);
    ctx.beginPath();
    ctx.arc(0, 0, radius + 9 + pulse * 8, -0.65, 0.65);
    ctx.stroke();
    ctx.restore();
  }

  // Empowered claw glow ring
  if (hasEmpowered) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, bodyR + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Hit flash overlay
  if (hitFlashTicks > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(0, 0, bodyR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // Tai active ultimate flame shield + orbiting dragon stub (state-driven)
  if (fighter.heroId === 'tai' && ultActiveTicks > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(251, 146, 60, 0.22)';
    ctx.strokeStyle = 'rgba(253, 186, 116, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const orbitR = TAI_SPEC.s3.dragonOrbitRadius;
    const dragonAngle = fighter.ultDragonAngle ?? simSec * 4.8;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(Math.cos(dragonAngle) * orbitR, Math.sin(dragonAngle) * orbitR, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Fluorescent mark overlay
  if (fluorescentMarkTicks > 0) {
    ctx.save();
    ctx.rotate(fighter.fluorescentMarkAngle ?? 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#f0abfc';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-16, i * 7 - 4);
      ctx.lineTo(16, i * 7 + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Stun stars (orbit driven strictly by simTimeMs)
  if (stunTicks > 0) {
    for (let i = 0; i < 3; i++) {
      const a = simSec * 6 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 24, Math.sin(a) * 12 - 26, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Overhead HP bar (upright in world space)
  const hpRatio = fighter.maxHp > 0 ? Math.max(0, Math.min(1, fighter.hp / fighter.maxHp)) : 0;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(-26, -44, 52, 6);
  ctx.fillStyle = teamColor;
  ctx.fillRect(-25, -43, 50 * hpRatio, 4);

  ctx.restore();
}