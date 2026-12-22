// src/logic/roster/helpers.js — Shared hero-agnostic deterministic roster helpers

import {
  ARENA_MAX_X,
  ARENA_MAX_Y,
  ARENA_MIN_X,
  ARENA_MIN_Y,
  CORE_BYPASS_DIST,
  ZERO_CD_TICKS,
} from '../Constants.js';
import { clamp, hitTestSector } from '../Geometry2D.js';
import { resolveDamage } from '../DamagePipeline.js';

export function cdValue(world, slot, baseTicks) {
  return world.zeroCooldowns ? ZERO_CD_TICKS[slot] : baseTicks;
}

export function clampArenaPos(x, y, margin) {
  return {
    x: clamp(x, ARENA_MIN_X + margin, ARENA_MAX_X - margin),
    y: clamp(y, ARENA_MIN_Y + margin, ARENA_MAX_Y - margin),
  };
}

export function applySectorToEnemies(world, attacker, range, arcRad, damage, opts) {
  let hitCount = 0;
  for (let i = 0; i < world.fighters.length; i++) {
    const enemy = world.fighters[i];
    if (enemy.team === attacker.team) continue;
    if (hitTestSector(attacker, enemy, range, arcRad, CORE_BYPASS_DIST)) {
      resolveDamage(world, attacker, enemy, damage, opts);
      hitCount += 1;
    }
  }
  return hitCount;
}

export function aimAtNearestEnemy(world, attacker) {
  const target = world.findNearestEnemy(attacker);
  if (target) {
    attacker.facingAngle = Math.atan2(target.y - attacker.y, target.x - attacker.x);
  }
  return target;
}

export function computeLockDashDest(world, attacker, maxDist, lockRange, stopDist) {
  const target = world.findNearestEnemy(attacker);
  if (target) {
    const dist = Math.hypot(target.x - attacker.x, target.y - attacker.y);
    if (dist < lockRange) {
      const angle = Math.atan2(target.y - attacker.y, target.x - attacker.x);
      attacker.facingAngle = angle;
      const rawX = target.x - Math.cos(angle) * stopDist;
      const rawY = target.y - Math.sin(angle) * stopDist;
      return clampArenaPos(rawX, rawY, attacker.radius);
    }
  }
  const rawX = attacker.x + Math.cos(attacker.facingAngle) * maxDist;
  const rawY = attacker.y + Math.sin(attacker.facingAngle) * maxDist;
  return clampArenaPos(rawX, rawY, attacker.radius);
}