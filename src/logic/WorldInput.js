// src/logic/WorldInput.js — Fighter locomotion, facing, and skill cast input handler

import { ARENA_MAX_X, ARENA_MAX_Y, ARENA_MIN_X, ARENA_MIN_Y } from './Constants.js';
import { clamp } from './Geometry2D.js';
import { canFighterAct } from './Fighter.js';
import { getHeroDef } from './roster/index.js';
import { USE_ACCELERATION } from './FeatureFlags.js';

export function applyFighterInput(world, fighter, input) {
  fighter.isMoving = false;
  if (!canFighterAct(fighter)) return;

  const mx = input && Number.isFinite(input.moveX) ? input.moveX : 0;
  const my = input && Number.isFinite(input.moveY) ? input.moveY : 0;
  const moveMag = Math.hypot(mx, my);

  if (!fighter.dash && !fighter.status.groundedTicks) {
    if (USE_ACCELERATION) {
      const r = fighter.radius;
      if (moveMag > 0.05) {
        const nx = mx / moveMag;
        const ny = my / moveMag;
        const targetVx = nx * fighter.moveSpeed;
        const targetVy = ny * fighter.moveSpeed;
        const accel = fighter.baseMoveSpeed * 0.35;
        const dVx = targetVx - fighter.vx;
        const dVy = targetVy - fighter.vy;
        fighter.vx += Math.max(-accel, Math.min(accel, dVx));
        fighter.vy += Math.max(-accel, Math.min(accel, dVy));
        fighter.isMoving = true;
        if (fighter.anim.state === 'idle' || fighter.anim.state === 'move') {
          fighter.facingAngle = Math.atan2(ny, nx);
        }
        if (fighter.anim.state === 'idle') {
          fighter.anim.state = 'move';
          fighter.anim.ticks = 0;
          fighter.anim.durationTicks = getHeroDef(fighter.heroId).stats.moveAnimTicks;
        }
      } else {
        const friction = fighter.moveSpeed * 0.4;
        fighter.vx -= Math.max(-friction, Math.min(friction, fighter.vx));
        fighter.vy -= Math.max(-friction, Math.min(friction, fighter.vy));
        if (Math.abs(fighter.vx) < 1) fighter.vx = 0;
        if (Math.abs(fighter.vy) < 1) fighter.vy = 0;
        if (fighter.anim.state === 'move') {
          fighter.anim.state = 'idle';
          fighter.anim.ticks = 0;
          fighter.anim.durationTicks = getHeroDef(fighter.heroId).stats.idleAnimTicks;
        }
      }
      fighter.x = clamp(fighter.x + fighter.vx, ARENA_MIN_X + r, ARENA_MAX_X - r);
      fighter.y = clamp(fighter.y + fighter.vy, ARENA_MIN_Y + r, ARENA_MAX_Y - r);
    } else if (moveMag > 0.05) {
      const nx = mx / moveMag;
      const ny = my / moveMag;
      const r = fighter.radius;
      fighter.x = clamp(fighter.x + nx * fighter.moveSpeed, ARENA_MIN_X + r, ARENA_MAX_X - r);
      fighter.y = clamp(fighter.y + ny * fighter.moveSpeed, ARENA_MIN_Y + r, ARENA_MAX_Y - r);
      fighter.isMoving = true;
      if (fighter.anim.state === 'idle' || fighter.anim.state === 'move') {
        fighter.facingAngle = Math.atan2(ny, nx);
      }
      if (fighter.anim.state === 'idle') {
        fighter.anim.state = 'move';
        fighter.anim.ticks = 0;
        fighter.anim.durationTicks = getHeroDef(fighter.heroId).stats.moveAnimTicks;
      }
    } else if (fighter.anim.state === 'move') {
      fighter.anim.state = 'idle';
      fighter.anim.ticks = 0;
      fighter.anim.durationTicks = getHeroDef(fighter.heroId).stats.idleAnimTicks;
    }
  }

  if (input && Number.isFinite(input.aimAngle)) {
    fighter.facingAngle = input.aimAngle;
  }

  const castSlot =
    input && typeof input.cast === 'string'
      ? input.cast
      : input?.s3
        ? 's3'
        : input?.s2
          ? 's2'
          : input?.s1
            ? 's1'
            : input?.atk
              ? 'atk'
              : null;

  if (castSlot) {
    if (castSlot === 'atk' && fighter.status.disarmTicks > 0) {
      // Disarmed — basic attack blocked
    } else {
      getHeroDef(fighter.heroId).castSkill(world, fighter, castSlot);
    }
  }
}