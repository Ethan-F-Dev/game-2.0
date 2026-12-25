// src/logic/roster/tai-s2.js — Tai S2 moving/stationary fireball & flame zone snapshot

import { TAI_SPEC } from '../Constants.js';
import { cdValue } from './helpers.js';

const S = TAI_SPEC;

export function castTaiS2(world, fighter) {
  if (fighter.cooldowns.s2 > 0) return false;
  fighter.cooldowns.s2 = cdValue(world, 's2', S.s2.cooldownTicks);

  const stationaryZone = !fighter.isMoving && !fighter.dash;
  let zoneTickDamage = 0;
  if (stationaryZone) {
    const flameSnapshot = fighter.customBag.flame ?? 0;
    fighter.customBag.flame = 0;
    zoneTickDamage = flameSnapshot * S.s2.stationaryZone.tickDamageRatio;
  }

  world.startAnim(fighter, 's2', 'right', S.s2.animTicks);
  fighter.scheduledActions.push({
    delayTicks: S.s2.windupTicks,
    kind: 'tai_s2_projectile',
    stationaryZone,
    zoneTickDamage,
  });
  world.emitEvent('CAST_S2', fighter.id, {
    stationaryZone,
    facingAngle: fighter.facingAngle,
    zoneTickDamage,
  });
  return true;
}

export function spawnTaiS2Projectile(world, fighter, action) {
  const stationaryZone = Boolean(action.stationaryZone);
  const pSpec = stationaryZone ? S.s2.stationaryProjectile : S.s2.movingProjectile;

  if (stationaryZone) {
    if (!Array.isArray(fighter.customBag.pendingS2ZoneDamages)) {
      fighter.customBag.pendingS2ZoneDamages = [];
    }
    fighter.customBag.pendingS2ZoneDamages.push(action.zoneTickDamage ?? 0);
  }

  world.spawnProjectile({
    type: 'fire_dragon_head',
    ownerId: fighter.id,
    team: fighter.team,
    stationaryZone,
    flameGainOnHit: stationaryZone ? 0 : pSpec.flameGainOnHit,
    x: fighter.x + Math.cos(fighter.facingAngle) * pSpec.spawnOffset,
    y: fighter.y + Math.sin(fighter.facingAngle) * pSpec.spawnOffset,
    vx: Math.cos(fighter.facingAngle) * pSpec.speedPerTick,
    vy: Math.sin(fighter.facingAngle) * pSpec.speedPerTick,
    angle: fighter.facingAngle,
    radius: pSpec.radius,
    damage: pSpec.damage,
    lifeTicks: pSpec.lifeTicks,
    damageType: pSpec.damageType,
    attackType: pSpec.attackType,
  });
}

export function patchTaiS2Zones(world, fighter) {
  const queue = fighter.customBag.pendingS2ZoneDamages;
  if (!Array.isArray(queue) || queue.length === 0) return;

  for (let i = 0; i < world.zones.length; i++) {
    const z = world.zones[i];
    if (
      z.ownerId === fighter.id &&
      z.type === 'stationary_flame_field' &&
      !z.flamePatched
    ) {
      z.tickDamage = queue.length > 0 ? queue.shift() : 0;
      z.flamePatched = true;
    }
  }
}