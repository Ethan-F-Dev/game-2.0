// src/logic/BotHelpers.js — Pure deterministic helper functions for BotController

import { ARENA_MAX_X, ARENA_MAX_Y, ARENA_MIN_X, ARENA_MIN_Y } from './Constants.js';
import { clamp, normalizeAngle } from './Geometry2D.js';

export const WALL_MARGIN = 64;
export const PROJECTILE_LOOKAHEAD_TICKS = 24;

export function evaluateSkill(skillDef, state) {
  const ai = skillDef && skillDef.ai;
  if (!ai) return -1;

  const minRange = ai.minRange ?? 0;
  const maxRange = ai.maxRange ?? ai.range ?? 140;
  if (state.dist < minRange || state.dist > maxRange) return -1;

  switch (ai.intent) {
    case 'EXECUTE_ULT':
      return state.enemyHpRatio <= (ai.minHpRatioToCast ?? 0.65) ? (ai.priority ?? 100) : -1;
    case 'DEFENSIVE_ULT':
      return state.selfHpRatio <= (ai.maxSelfHpRatio ?? 0.85) ? (ai.priority ?? 95) : -1;
    case 'SKILLSHOT':
      return ai.priority ?? 85;
    case 'BURST_COMBO':
      return ai.priority ?? 80;
    case 'ZONE_CONTROL':
      return ai.priority ?? 75;
    case 'GAP_CLOSE':
      return ai.priority ?? 70;
    case 'MELEE_POKE':
      return ai.priority ?? 20;
    default:
      return ai.priority ?? 50;
  }
}

export function computePreferredRange(skills, selfHpRatio, enemyHpRatio) {
  let meleeRange = null;
  let fallbackRange = Infinity;
  const slots = Object.keys(skills);
  for (let i = 0; i < slots.length; i++) {
    const ai = skills[slots[i]] && skills[slots[i]].ai;
    if (!ai) continue;
    if (ai.intent === 'MELEE_POKE') {
      const r = ai.range ?? ai.maxRange ?? 130;
      if (meleeRange === null || r < meleeRange) meleeRange = r;
    } else {
      const r = ai.idealRange ?? ai.maxRange ?? ai.range;
      if (typeof r === 'number' && r < fallbackRange) fallbackRange = r;
    }
  }
  const base =
    meleeRange !== null
      ? meleeRange * 0.78
      : Number.isFinite(fallbackRange)
        ? fallbackRange * 0.75
        : 105;
  if (selfHpRatio < 0.32 && selfHpRatio + 0.15 < enemyHpRatio) {
    return base * 1.45;
  }
  return base;
}

export function computeHazardVector(world, fighter, strafeDir) {
  let ax = 0;
  let ay = 0;

  for (let i = 0; i < world.zones.length; i++) {
    const z = world.zones[i];
    if (z.team === fighter.team) continue;
    const dx = fighter.x - z.x;
    const dy = fighter.y - z.y;
    const d = Math.hypot(dx, dy);
    const safeDist = z.radius + fighter.radius + 16;
    if (d < safeDist) {
      if (d > 1e-4) {
        ax += (dx / d) * 1.25;
        ay += (dy / d) * 1.25;
      } else {
        ax += Math.cos(fighter.facingAngle + Math.PI) * 1.25;
        ay += Math.sin(fighter.facingAngle + Math.PI) * 1.25;
      }
    }
  }

  for (let i = 0; i < world.projectiles.length; i++) {
    const p = world.projectiles[i];
    if (p.team === fighter.team) continue;
    const speedSq = p.vx * p.vx + p.vy * p.vy;
    if (speedSq < 1e-4) continue;
    const rx = fighter.x - p.x;
    const ry = fighter.y - p.y;
    const tClosest = (rx * p.vx + ry * p.vy) / speedSq;
    if (tClosest < 0 || tClosest > PROJECTILE_LOOKAHEAD_TICKS) continue;
    const ex = fighter.x - (p.x + p.vx * tClosest);
    const ey = fighter.y - (p.y + p.vy * tClosest);
    const missDist = Math.hypot(ex, ey);
    if (missDist < p.radius + fighter.radius + 22) {
      if (missDist > 1e-4) {
        ax += (ex / missDist) * 1.65;
        ay += (ey / missDist) * 1.65;
      } else {
        const invSpd = 1 / Math.sqrt(speedSq);
        ax += -p.vy * invSpd * strafeDir * 1.65;
        ay += p.vx * invSpd * strafeDir * 1.65;
      }
    }
  }

  if (fighter.x < ARENA_MIN_X + WALL_MARGIN) {
    ax += (ARENA_MIN_X + WALL_MARGIN - fighter.x) / WALL_MARGIN;
  }
  if (fighter.x > ARENA_MAX_X - WALL_MARGIN) {
    ax -= (fighter.x - (ARENA_MAX_X - WALL_MARGIN)) / WALL_MARGIN;
  }
  if (fighter.y < ARENA_MIN_Y + WALL_MARGIN) {
    ay += (ARENA_MIN_Y + WALL_MARGIN - fighter.y) / WALL_MARGIN;
  }
  if (fighter.y > ARENA_MAX_Y - WALL_MARGIN) {
    ay -= (fighter.y - (ARENA_MAX_Y - WALL_MARGIN)) / WALL_MARGIN;
  }

  return { ax, ay };
}

export function computeAimAngle(fighter, target, mem, dist, ai) {
  if (ai && ai.projectileSpeed > 0) {
    const leadTicks = clamp(dist / ai.projectileSpeed, 0, 30);
    const px = clamp(target.x + mem.targetVx * leadTicks, ARENA_MIN_X, ARENA_MAX_X);
    const py = clamp(target.y + mem.targetVy * leadTicks, ARENA_MIN_Y, ARENA_MAX_Y);
    return normalizeAngle(Math.atan2(py - fighter.y, px - fighter.x));
  }
  return normalizeAngle(Math.atan2(target.y - fighter.y, target.x - fighter.x));
}