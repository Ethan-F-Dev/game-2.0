// src/game/heroes/abyss_claw.js — ~80° top-down renderer for 0.駭爪 (abyss_claw)

export function renderAbyssClaw(ctx, size, animState, phaseT, options = {}) {
  const z = options.zHeight || 0;
  const team = options.team || 'cyan';
  const hand = options.hand || 'right';
  const glowing = Boolean(options.clawsGlowing || animState === 'empAtk' || animState === 's1' || animState === 's3');
  const clawScale = options.giantClawScale || (animState === 's3' ? 1.88 : 1.0);
  const scale = (size / 96) * (1 + z * 0.35);

  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);

  // Layer 0: Ground Telemetry
  if (!options.ghostTint && !options.noGroundRing) {
    const shadowScale = (size / 96) * (1 - z * 0.42);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
    ctx.beginPath();
    ctx.ellipse(0, 6 * (size / 96), 26 * shadowScale, 20 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (options.facingAngle !== undefined) ctx.rotate(options.facingAngle);
    const ringColor = team === 'crimson' ? '#fb7185' : '#22d3ee';
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = Math.max(2, 2.5 * (size / 96));
    ctx.beginPath();
    ctx.arc(0, 0, 30 * (size / 96), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = ringColor;
    ctx.beginPath();
    ctx.moveTo(38 * (size / 96), 0);
    ctx.lineTo(31 * (size / 96), -6 * (size / 96));
    ctx.lineTo(31 * (size / 96), 6 * (size / 96));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (options.facingAngle !== undefined) ctx.rotate(options.facingAngle);
  ctx.scale(scale, scale);

  let leftSwing = 0, rightSwing = 0, leftExt = 0, rightExt = 0;
  if (animState === 'move') {
    const stride = Math.sin(phaseT * Math.PI * 2);
    leftSwing = stride * 0.25;
    rightSwing = -stride * 0.25;
  } else if (animState === 'atk' || animState === 's2') {
    const activeHand = animState === 's2'
      ? (phaseT < 0.34 ? 'right' : phaseT < 0.67 ? 'left' : 'right')
      : hand;
    const localT = animState === 's2' ? (phaseT * 3) % 1 : phaseT;
    const swingArc = Math.sin(localT * Math.PI) * 1.45;
    if (activeHand === 'right') {
      rightSwing = 0.7 - swingArc;
      rightExt = Math.sin(localT * Math.PI) * 12;
    } else {
      leftSwing = -0.7 + swingArc;
      leftExt = Math.sin(localT * Math.PI) * 12;
    }
  } else if (animState === 'empAtk') {
    const snap = Math.sin(phaseT * Math.PI);
    rightSwing = 0.85 - snap * 1.25;
    leftSwing = -0.85 + snap * 1.25;
    rightExt = snap * 15;
    leftExt = snap * 15;
  } else if (animState === 's1') {
    const dashT = Math.sin(phaseT * Math.PI);
    rightSwing = 0.45;
    leftSwing = -0.45;
    rightExt = dashT * 10;
    leftExt = dashT * 10;
  } else if (animState === 's3') {
    const stage = options.ultStage || (phaseT < 0.34 ? 'right' : phaseT < 0.67 ? 'left' : 'uppercut');
    const localT = (phaseT * 3) % 1;
    const s = Math.sin(localT * Math.PI);
    if (stage === 'right') {
      rightSwing = 0.95 - s * 1.65;
      rightExt = s * 18;
    } else if (stage === 'left') {
      leftSwing = -0.95 + s * 1.65;
      leftExt = s * 18;
    } else {
      rightSwing = 0.35 - s * 0.55;
      leftSwing = -0.35 + s * 0.55;
      rightExt = s * 24;
      leftExt = s * 24;
    }
  }

  if (animState === 'move') {
    const stride = Math.sin(phaseT * Math.PI * 2) * 9;
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath(); ctx.ellipse(stride, -11, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-stride, 11, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = options.ghostTint ? '#a855f7' : '#1e1633';
  ctx.strokeStyle = '#090712';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 16, 21, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  drawClawGauntlet(ctx, 4, -18, leftSwing, leftExt, -1, clawScale, glowing);
  drawClawGauntlet(ctx, 4, 18, rightSwing, rightExt, 1, clawScale, glowing);

  if (!options.ghostTint) {
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.ellipse(6, 0, 11, 11, 0, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.fill();

    ctx.fillStyle = '#d946ef';
    ctx.fillRect(10, -6, 3.5, 3);
    ctx.fillRect(10, 3, 3.5, 3);

    ctx.fillStyle = '#2e1065';
    ctx.strokeStyle = '#090712';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(5, -5); ctx.lineTo(9, -13); ctx.lineTo(-2, -14);
    ctx.lineTo(-10, -18); ctx.lineTo(-13, -7); ctx.lineTo(-18, 0);
    ctx.lineTo(-13, 7); ctx.lineTo(-10, 18); ctx.lineTo(-2, 14);
    ctx.lineTo(9, 13); ctx.lineTo(5, 5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  if (glowing && !options.ghostTint) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(217, 70, 239, 0.58)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 23, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawClawGauntlet(ctx, sx, sy, swingAngle, extend, sideSign, clawScale, glowing) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(swingAngle);
  ctx.translate(extend, 0);
  ctx.scale(clawScale, clawScale);

  ctx.fillStyle = '#3b0764';
  ctx.strokeStyle = '#090712';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-2, -4.5, 14, 9, 3);
  ctx.fill(); ctx.stroke();

  if (glowing) {
    ctx.shadowColor = '#d946ef';
    ctx.shadowBlur = 14;
  }

  ctx.fillStyle = glowing ? '#f0abfc' : '#c084fc';
  ctx.strokeStyle = glowing ? '#a21caf' : '#1e1b4b';
  ctx.lineWidth = 1.4;
  for (let i = -1; i <= 1; i++) {
    const yOff = i * 4.2;
    const len = i === 0 ? 22 : 18;
    ctx.beginPath();
    ctx.moveTo(10, yOff - 1.5);
    ctx.quadraticCurveTo(10 + len * 0.65, yOff - sideSign * 2.5, 10 + len, yOff);
    ctx.quadraticCurveTo(10 + len * 0.65, yOff + 1.5, 10, yOff + 1.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}