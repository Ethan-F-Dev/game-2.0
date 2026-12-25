// src/logic/CombatResolver.js — Dashes, scheduled actions, ground zones, and projectiles

import {
  ARENA_MAX_X,
  ARENA_MAX_Y,
  ARENA_MIN_X,
  ARENA_MIN_Y,
  DASH_AFTERIMAGE_INTERVAL_TICKS,
  TAI_SPEC,
  Z_GRAVITY_DECAY_PER_TICK,
} from './Constants.js';
import { clamp, hitTestGroundProjectile } from './Geometry2D.js';
import { resolveDamage } from './DamagePipeline.js';
import { getHeroDef } from './roster/index.js';
import { USE_STAMINA } from './FeatureFlags.js';

export function tickFighterDashAndZ(world, fighter) {
  if (fighter.dash) {
    if (fighter.status.groundedTicks > 0) {
      fighter.dash = null;
      fighter.zHeight = 0;
      return;
    }
    if (USE_STAMINA && fighter.stamina > 0) {
      fighter.stamina = Math.max(0, fighter.stamina - 1);
    }

    const d = fighter.dash;
    d.elapsedTicks += 1;
    const t = Math.min(1, d.elapsedTicks / d.durationTicks);
    const ease = 1 - (1 - t) * (1 - t);
    const r = fighter.radius;
    fighter.x = clamp(d.startX + (d.destX - d.startX) * ease, ARENA_MIN_X + r, ARENA_MAX_X - r);
    fighter.y = clamp(d.startY + (d.destY - d.startY) * ease, ARENA_MIN_Y + r, ARENA_MAX_Y - r);
    fighter.zHeight = d.arcZ > 0 ? Math.sin(t * Math.PI) * d.arcZ : 0;

    d.afterimageTicks -= 1;
    if (d.afterimageTicks <= 0) {
      d.afterimageTicks = DASH_AFTERIMAGE_INTERVAL_TICKS;
      world.emitEvent('AFTERIMAGE', fighter.id, {
        x: fighter.x,
        y: fighter.y,
        zHeight: fighter.zHeight,
        facingAngle: fighter.facingAngle,
      });
    }

    if (d.elapsedTicks >= d.durationTicks) {
      fighter.zHeight = 0;
      fighter.dash = null;
      world.emitEvent('DASH_END', fighter.id, { x: fighter.x, y: fighter.y });
    }
    return;
  }

  if (USE_STAMINA && fighter.stamina < fighter.maxStamina) {
    fighter.stamina = Math.min(fighter.maxStamina, fighter.stamina + 0.25);
  }

  if (fighter.zHeight > 0 && fighter.status.knockupAppliedTick !== world.tick) {
    fighter.zHeight = Math.max(0, fighter.zHeight - Z_GRAVITY_DECAY_PER_TICK);
  }
}

export function tickScheduledActions(world, fighter) {
  const ready = [];
  for (let i = fighter.scheduledActions.length - 1; i >= 0; i--) {
    const action = fighter.scheduledActions[i];
    action.delayTicks -= 1;
    if (action.delayTicks <= 0) {
      fighter.scheduledActions.splice(i, 1);
      ready.push(action);
    }
  }
  if (ready.length === 0) return;

  const hero = getHeroDef(fighter.heroId);
  for (let i = ready.length - 1; i >= 0; i--) {
    hero.onScheduledAction(world, fighter, ready[i]);
  }
}

export function tickZones(world) {
  for (let i = world.zones.length - 1; i >= 0; i--) {
    const z = world.zones[i];
    if (z.createdTick === world.tick) continue;

    z.lifeTicks -= 1;
    z.tickTimerTicks -= 1;
    const shouldDealDamage = z.tickTimerTicks <= 0;
    const owner = world.getFighter(z.ownerId);

    for (let j = 0; j < world.fighters.length; j++) {
      const target = world.fighters[j];
      if (target.team === z.team || target.isDead || target.hp <= 0) continue;

      const dx = z.x - target.x;
      const dy = z.y - target.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= z.radius + target.radius) continue;

      if (z.pullSpeedPerTick > 0 && dist > z.pullStopDist) {
        const r = target.radius;
        target.x = clamp(target.x + (dx / dist) * z.pullSpeedPerTick, ARENA_MIN_X + r, ARENA_MAX_X - r);
        target.y = clamp(target.y + (dy / dist) * z.pullSpeedPerTick, ARENA_MIN_Y + r, ARENA_MAX_Y - r);
      }

      if (shouldDealDamage) {
        resolveDamage(world, owner, target, z.tickDamage, {
          skill: z.type,
          shake: 0,
          damageType: z.damageType ?? 'physical',
          attackType: z.attackType ?? 'melee',
        });
      }
    }

    if (shouldDealDamage) {
      z.tickTimerTicks = z.tickIntervalTicks;
    }

    if (z.lifeTicks <= 0) {
      world.zones.splice(i, 1);
      world.emitEvent('ZONE_EXPIRE', z.id, { zoneType: z.type, x: z.x, y: z.y });
    }
  }
}

export function tickProjectiles(world) {
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const pr = world.projectiles[i];
    if (pr.createdTick === world.tick) continue;

    pr.lifeTicks -= 1;
    pr.x += pr.vx;
    pr.y += pr.vy;

    const owner = world.getFighter(pr.ownerId);
    let expiredOrHit = false;
    let hitTargetId = null;

    for (let j = 0; j < world.fighters.length; j++) {
      const target = world.fighters[j];
      if (target.team === pr.team) continue;
      if (hitTestGroundProjectile(pr, target)) {
        resolveDamage(world, owner, target, pr.damage, {
          skill: pr.type,
          shake: 7,
          damageType: pr.damageType ?? 'physical',
          attackType: pr.attackType ?? 'melee',
        });
        expiredOrHit = true;
        hitTargetId = target.id;
        break;
      }
    }

    const outOfBounds =
      pr.x < ARENA_MIN_X || pr.x > ARENA_MAX_X || pr.y < ARENA_MIN_Y || pr.y > ARENA_MAX_Y;
    if (pr.lifeTicks <= 0 || outOfBounds) {
      expiredOrHit = true;
    }

    if (expiredOrHit) {
      world.projectiles.splice(i, 1);
      world.emitEvent('PROJ_EXPIRE', pr.id, {
        projType: pr.type,
        x: pr.x,
        y: pr.y,
        hitTargetId,
      });

      if (pr.type === 'fire_dragon_head' && pr.stationaryZone) {
        const sZone = TAI_SPEC.s2.stationaryZone;
        const margin = 120;
        world.spawnZone({
          type: 'stationary_flame_field',
          ownerId: pr.ownerId,
          team: pr.team,
          x: clamp(pr.x, ARENA_MIN_X + margin, ARENA_MAX_X - margin),
          y: clamp(pr.y, ARENA_MIN_Y + margin, ARENA_MAX_Y - margin),
          radius: sZone.radius,
          lifeTicks: sZone.lifeTicks,
          tickTimerTicks: sZone.initTickTicks,
          tickIntervalTicks: sZone.tickIntervalTicks,
          tickDamage: sZone.tickDamage,
          pullSpeedPerTick: sZone.pullSpeedPerTick,
          pullStopDist: 0,
          damageType: sZone.damageType,
          attackType: sZone.attackType,
        });
      }
    }
  }
}

export function resolveBodyCollisions(world) {
  const fighters = world.fighters;
  for (let i = 0; i < fighters.length; i++) {
    for (let j = i + 1; j < fighters.length; j++) {
      const a = fighters[i];
      const b = fighters[j];
      if (a.isDead || b.isDead) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius;
      if (dist >= minDist || dist < 1e-4) continue;
      const overlap = (minDist - dist) * 0.5;
      const nx = dx / dist;
      const ny = dy / dist;
      a.x = clamp(a.x - nx * overlap, ARENA_MIN_X + a.radius, ARENA_MAX_X - a.radius);
      a.y = clamp(a.y - ny * overlap, ARENA_MIN_Y + a.radius, ARENA_MAX_Y - a.radius);
      b.x = clamp(b.x + nx * overlap, ARENA_MIN_X + b.radius, ARENA_MAX_X - b.radius);
      b.y = clamp(b.y + ny * overlap, ARENA_MIN_Y + b.radius, ARENA_MAX_Y - b.radius);
    }
  }
}