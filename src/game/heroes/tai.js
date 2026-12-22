// src/game/heroes/tai.js — ~80° top-down renderer for 1.泰 (tai) + fire dragon head

import { TAI_SPEC } from '../../logic/Constants.js';

const PASSIVE_SPARKS = [0, 1.25, 2.5, 3.75, 5.0];

export function renderTai(ctx, size, animState, phaseT, options = {}) {
  const z = options.zHeight || 0;
  const team = options.team || 'cyan';
  const hand = options.hand || 'right';
  const ultActive = Boolean(options.ultActive);
  const simTimeSec = options.simTimeSec || 0;
  const baseScale = size / 96;
  const scale = baseScale * (1 + z * 0.35);

  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);

  // 1. Passive sparks (before shadow — orbiting sparks diving into body)
  if (!options.ghostTint) {
    ctx.save();
    ctx.scale(baseScale, baseScale);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < PASSIVE_SPARKS.length; i++) {
      const cycle = (((simTimeSec * 1.4 + PASSIVE_SPARKS[i]) % 1) + 1) % 1;
      const orbA = simTimeSec * 3.5 + i * 1.25;
      const orbR = 38 * (1 - cycle * 0.85);
      const sx = Math.cos(orbA) * orbR;
      const sy = Math.sin(orbA) * orbR;
      ctx.fillStyle = cycle > 0.7 ? '#4ade80' : '#fb923c';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.8 * (1 - cycle * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Layer 0: Ground Telemetry (shadow + ground ring + facing chevron)
  if (!options.ghostTint && !options.noGroundRing) {
    const shadowScale = baseScale * (1 - z * 0.42);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
    ctx.beginPath();
    ctx.ellipse(0, 6 * baseScale, 26 * shadowScale, 20 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (options.facingAngle !== undefined) ctx.rotate(options.facingAngle);
    const ringColor = team === 'crimson' ? '#fb7185' : '#22d3ee';
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = Math.max(2, 2.5 * baseScale);
    ctx.beginPath();
    ctx.arc(0, 0, 30 * baseScale, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = ringColor;
    ctx.beginPath();
    ctx.moveTo(38 * baseScale, 0);
    ctx.lineTo(31 * baseScale, -6 * baseScale);
    ctx.lineTo(31 * baseScale, 6 * baseScale);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 3 & 4. Body (Layers 1–5) + Ult flame chains (Layer 6) in facing-rotated space
  ctx.save();
  if (options.facingAngle !== undefined) ctx.rotate(options.facingAngle);
  ctx.scale(scale, scale);

  // Layer 1: Stride Feet
  if (animState === 'move') {
    const stride = Math.sin(phaseT * Math.PI * 2) * 9;
    ctx.fillStyle = '#fde6d8';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(stride, -10, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-stride, 10, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Layer 2: Flowing Crimson Cape behind torso
  if (!options.ghostTint) {
    const flutter = Math.sin(phaseT * Math.PI * 4) * 2.5;
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -17);
    ctx.quadraticCurveTo(-22, -23 + flutter, -26, -13);
    ctx.lineTo(-20, 0);
    ctx.lineTo(-26, 13);
    ctx.quadraticCurveTo(-22, 23 - flutter, -4, 17);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // Layer 3: Orange T-Shirt Torso
  ctx.fillStyle = options.ghostTint ? '#f97316' : '#f59e0b';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 15.5, 20.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Layer 4: Arms & Fists
  const isPunching = animState === 'atk' || animState === 'empAtk' || animState === 's1' || animState === 's2' || animState === 's3';
  if (!isPunching && animState !== 'move') {
    ctx.fillStyle = '#fde6d8';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(4, -16, 11, 22, 5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(6, -6, 11, 22, 5); ctx.fill(); ctx.stroke();
  } else {
    const punchExt = isPunching ? Math.sin(phaseT * Math.PI) * 19 : 0;
    const leftExt = (animState === 's1' || animState === 's3' || hand === 'left')
      ? punchExt
      : (animState === 'move' ? Math.sin(phaseT * Math.PI * 2) * 5 : 0);
    const rightExt = (animState === 's1' || animState === 's3' || hand === 'right' || animState === 's2')
      ? punchExt
      : (animState === 'move' ? -Math.sin(phaseT * Math.PI * 2) * 5 : 0);

    // Left Arm & Fist
    ctx.fillStyle = '#fde6d8';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(11 + leftExt, -16, 6.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Right Arm & Fist
    ctx.beginPath(); ctx.arc(11 + rightExt, 16, 6.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Fire-Wrapped Fist Aura
    if (isPunching) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const activeY = (animState === 's1' || animState === 's3') ? 0 : (hand === 'left' ? -16 : 16);
      const activeX = 14 + punchExt;
      const grad = ctx.createRadialGradient(activeX, activeY, 2, activeX, activeY, 18);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.5, '#f97316');
      grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(activeX, activeY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Layer 5: ~80° Head, Forehead Diamond Mark, Red Cheek Lines & Spiky Crimson Hair
  if (!options.ghostTint) {
    ctx.fillStyle = '#fde6d8';
    ctx.beginPath();
    ctx.ellipse(6, 0, 11, 11, 0, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.fill();

    // Calm half-lidded eyes + red under-eye markings
    ctx.fillStyle = '#18181b';
    ctx.fillRect(10.5, -6.5, 3, 2.5);
    ctx.fillRect(10.5, 4, 3, 2.5);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(9, -7.5); ctx.lineTo(9, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, 4); ctx.lineTo(9, 7.5); ctx.stroke();

    // Forehead Diamond Emblem
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(14.5, 0);
    ctx.lineTo(12, -2.2);
    ctx.lineTo(9.5, 0);
    ctx.lineTo(12, 2.2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Spiky Crimson Hair Crown
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(11, -7);
    ctx.lineTo(15, -13);
    ctx.lineTo(5, -12);
    ctx.lineTo(8, -20);
    ctx.lineTo(-2, -16);
    ctx.lineTo(-8, -21);
    ctx.lineTo(-11, -11);
    ctx.lineTo(-19, -8);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-19, 8);
    ctx.lineTo(-11, 11);
    ctx.lineTo(-8, 21);
    ctx.lineTo(-2, 16);
    ctx.lineTo(8, 20);
    ctx.lineTo(5, 12);
    ctx.lineTo(15, 13);
    ctx.lineTo(11, 7);
    ctx.lineTo(6, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // Layer 6: Ultimate Flame Chains Wrapped Around Body
  if (ultActive && !options.ghostTint) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#fb923c';
    ctx.shadowColor = '#ea580c';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2.2;
    for (let r = -14; r <= 14; r += 7) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 22, r * 0.06 + phaseT * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore(); // exit facingAngle + z-scale transform

  // 5. Ult Flame Shield + Orbiting Full-Body Fire Dragon (world orientation, after body)
  if (ultActive && !options.ghostTint) {
    ctx.save();
    ctx.scale(baseScale, baseScale);
    ctx.globalCompositeOperation = 'lighter';

    // Pale orange circular shield
    const shieldGrad = ctx.createRadialGradient(0, 0, 22, 0, 0, 52);
    shieldGrad.addColorStop(0, 'rgba(251, 146, 60, 0.05)');
    shieldGrad.addColorStop(0.75, 'rgba(253, 186, 116, 0.24)');
    shieldGrad.addColorStop(1, 'rgba(249, 115, 22, 0.55)');
    ctx.fillStyle = shieldGrad;
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(253, 186, 116, 0.75)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();

    // Orbiting Small Full-Body Fire Dragon
    const orbitR = TAI_SPEC.s3.dragonOrbitRadius;
    const headA = options.ultDragonAngle || 0;
    ctx.strokeStyle = '#f97316';
    ctx.shadowColor = '#ea580c';
    ctx.shadowBlur = 12;
    ctx.lineCap = 'round';

    // Serpentine body segments
    for (let seg = 10; seg >= 0; seg--) {
      const segA = headA - seg * 0.14;
      const wave = Math.sin(simTimeSec * 12 - seg * 0.9) * 5;
      const bx = Math.cos(segA) * (orbitR + wave);
      const by = Math.sin(segA) * (orbitR + wave);
      ctx.fillStyle = seg % 2 === 0 ? '#f97316' : '#facc15';
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(3, 9 - seg * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }

    // Dragon Head at tip
    const hx = Math.cos(headA) * orbitR;
    const hy = Math.sin(headA) * orbitR;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(headA + Math.PI * 0.5);
    drawFireDragonHead(ctx, 0.55, simTimeSec);
    ctx.restore();

    ctx.restore();
  }

  ctx.restore();
}

export function drawFireDragonHead(ctx, scale = 1.0, simTimeSec = 0) {
  ctx.save();
  ctx.scale(scale, scale);

  // Flame neck segments behind dragon head
  for (let i = 1; i <= 4; i++) {
    const wave = Math.sin(simTimeSec * 16 + i) * 5;
    ctx.fillStyle = i % 2 === 0 ? '#ea580c' : '#f97316';
    ctx.beginPath();
    ctx.ellipse(-i * 15, wave, 14 - i * 1.5, 11 - i * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Roaring Dragon Head silhouette
  ctx.fillStyle = '#f97316';
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, -4);
  ctx.lineTo(8, -14);
  ctx.lineTo(-14, -22);
  ctx.lineTo(-8, -10);
  ctx.lineTo(-18, -12);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-18, 12);
  ctx.lineTo(-8, 10);
  ctx.lineTo(-14, 22);
  ctx.lineTo(8, 14);
  ctx.lineTo(26, 4);
  ctx.lineTo(14, 0);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Glowing yellow dragon eyes
  ctx.fillStyle = '#fef08a';
  ctx.beginPath(); ctx.ellipse(4, -6, 4, 2, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4, 6, 4, 2, 0.3, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}