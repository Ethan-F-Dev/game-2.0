// src/game/heroes/index.js — Hero renderer registry dispatcher

import { renderAbyssClaw } from './abyss_claw.js';
import { renderTai, drawFireDragonHead } from './tai.js';

export function renderHero(ctx, size, animState, phaseT, options = {}) {
  const heroId = options.heroId;
  if (heroId === 'tai') return renderTai(ctx, size, animState, phaseT, options);
  if (heroId === 'abyss_claw') return renderAbyssClaw(ctx, size, animState, phaseT, options);

  // Fallback: colored circle (should never happen for known roster)
  const r = size * 0.28;
  ctx.save();
  ctx.fillStyle = options.team === 'crimson' ? '#fb7185' : '#22d3ee';
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export { drawFireDragonHead };