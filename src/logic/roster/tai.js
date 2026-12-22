// src/logic/roster/tai.js — 1.泰 (Tai) hero spec & deterministic skill handlers

import { TAI_SPEC } from '../Constants.js';
import { circlesOverlap, degToRad, normalizeAngle } from '../Geometry2D.js';
import { applyBuff } from '../BuffSystem.js';
import { resolveDamage } from '../DamagePipeline.js';
import { applySectorToEnemies, cdValue, clampArenaPos } from './helpers.js';

const S = TAI_SPEC;

export const taiHero = {
  id: 'tai',
  stats: {
    maxHp: S.maxHp,
    moveSpeedPerTick: S.moveSpeedPerTick,
    radius: S.radius,
    idleAnimTicks: S.idleAnimTicks,
    moveAnimTicks: S.moveAnimTicks,
    physicalDef: S.physicalDef,
    specialDef: S.specialDef,
  },

  skills: Object.freeze({
    atk: Object.freeze({
      cooldownTicks: S.atk.cooldownTicks,
      windupTicks: S.atk.windupTicks,
      ai: Object.freeze({ intent: 'MELEE_POKE', range: S.atk.sectorRange, priority: 20 }),
    }),
    s1: Object.freeze({
      cooldownTicks: S.s1.cooldownTicks,
      windupTicks: S.s1.windupTicks,
      ai: Object.freeze({
        intent: 'ZONE_CONTROL',
        minRange: 40,
        maxRange: 290,
        idealRange: S.s1.castOffset,
        priority: 75,
      }),
    }),
    s2: Object.freeze({
      cooldownTicks: S.s2.cooldownTicks,
      windupTicks: S.s2.windupTicks,
      ai: Object.freeze({
        intent: 'SKILLSHOT',
        minRange: 110,
        maxRange: 480,
        projectileSpeed: S.s2.projectile.speedPerTick,
        preferStationary: true,
        priority: 85,
      }),
    }),
    s3: Object.freeze({
      cooldownTicks: S.s3.cooldownTicks,
      windupTicks: S.s3.windupTicks,
      ai: Object.freeze({
        intent: 'DEFENSIVE_ULT',
        maxRange: 240,
        maxSelfHpRatio: 0.85,
        priority: 95,
      }),
    }),
  }),

  createCustomBag() {
    return {
      atkHand: 'right',
      ultActiveTicks: 0,
      ultDragonAngle: 0,
      ultDragonHitCdByTarget: {},
    };
  },

  castSkill(world, fighter, slot) {
    if (slot === 'atk') {
      if (fighter.cooldowns.atk > 0) return false;
      fighter.cooldowns.atk = cdValue(world, 'atk', S.atk.cooldownTicks);
      const hand = fighter.customBag.atkHand;
      fighter.customBag.atkHand = hand === 'right' ? 'left' : 'right';
      world.startAnim(fighter, 'atk', hand, S.atk.animTicks);
      fighter.scheduledActions.push({
        delayTicks: S.atk.windupTicks,
        kind: 'tai_atk',
        hand,
      });
      world.emitEvent('CAST_ATK', fighter.id, { hand, facingAngle: fighter.facingAngle });
      return true;
    }

    if (slot === 's1') {
      if (fighter.cooldowns.s1 > 0) return false;
      fighter.cooldowns.s1 = cdValue(world, 's1', S.s1.cooldownTicks);
      world.startAnim(fighter, 's1', 'right', S.s1.animTicks);
      const pos = clampArenaPos(
        fighter.x + Math.cos(fighter.facingAngle) * S.s1.castOffset,
        fighter.y + Math.sin(fighter.facingAngle) * S.s1.castOffset,
        120
      );
      fighter.scheduledActions.push({
        delayTicks: S.s1.windupTicks,
        kind: 'tai_s1_zone',
        x: pos.x,
        y: pos.y,
      });
      world.emitEvent('CAST_S1', fighter.id, { targetX: pos.x, targetY: pos.y });
      return true;
    }

    if (slot === 's2') {
      if (fighter.cooldowns.s2 > 0) return false;
      fighter.cooldowns.s2 = cdValue(world, 's2', S.s2.cooldownTicks);
      const stationaryZone = !fighter.isMoving && !fighter.dash;
      world.startAnim(fighter, 's2', 'right', S.s2.animTicks);
      fighter.scheduledActions.push({
        delayTicks: S.s2.windupTicks,
        kind: 'tai_s2_projectile',
        stationaryZone,
      });
      world.emitEvent('CAST_S2', fighter.id, { stationaryZone, facingAngle: fighter.facingAngle });
      return true;
    }

    if (slot === 's3') {
      if (fighter.cooldowns.s3 > 0) return false;
      fighter.cooldowns.s3 = cdValue(world, 's3', S.s3.cooldownTicks);
      world.startAnim(fighter, 's3', 'both', S.s3.animTicks);
      applyBuff(fighter, {
        id: 'flame_shield',
        durationTicks: S.s3.activeTicks,
        damageMitigation: S.s3.damageMitigation,
      }, world);
      fighter.customBag.ultActiveTicks = S.s3.activeTicks;
      fighter.customBag.ultDragonAngle = fighter.facingAngle;
      fighter.customBag.ultDragonHitCdByTarget = {};
      world.emitEvent('CAST_S3', fighter.id, {
        activeTicks: S.s3.activeTicks,
        mitigation: S.s3.damageMitigation,
      });
      return true;
    }

    return false;
  },

  onTick(world, fighter) {
    if (fighter.isDead || fighter.hp <= 0) return;

    // S3 orbiting fire dragon
    if (fighter.customBag.ultActiveTicks > 0) {
      fighter.customBag.ultActiveTicks -= 1;
      fighter.customBag.ultDragonAngle = normalizeAngle(
        fighter.customBag.ultDragonAngle + S.s3.dragonAngularSpeedPerTick
      );
      const hitCds = fighter.customBag.ultDragonHitCdByTarget;
      const keys = Object.keys(hitCds);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (hitCds[k] > 0) hitCds[k] -= 1;
      }

      const dragonX = fighter.x + Math.cos(fighter.customBag.ultDragonAngle) * S.s3.dragonOrbitRadius;
      const dragonY = fighter.y + Math.sin(fighter.customBag.ultDragonAngle) * S.s3.dragonOrbitRadius;

      for (let i = 0; i < world.fighters.length; i++) {
        const enemy = world.fighters[i];
        if (enemy.team === fighter.team || enemy.isDead || enemy.hp <= 0) continue;
        if ((hitCds[enemy.id] || 0) > 0) continue;
        if (circlesOverlap(dragonX, dragonY, S.s3.dragonHitRadius, enemy.x, enemy.y, enemy.radius)) {
          hitCds[enemy.id] = S.s3.dragonHitCdTicks;
          resolveDamage(world, fighter, enemy, S.s3.dragonTickDamage, {
            skill: 's3_dragon',
            shake: 3,
            damageType: S.s3.damageType,
            attackType: S.s3.attackType,
          });
        }
      }

      if (fighter.customBag.ultActiveTicks === 0) {
        world.emitEvent('S3_END', fighter.id, {});
      }
    }
  },

  onScheduledAction(world, fighter, action) {
    if (fighter.isDead || fighter.hp <= 0 || fighter.status.stunTicks > 0) return;

    if (action.kind === 'tai_atk') {
      const fx = fighter.x + Math.cos(fighter.facingAngle) * 32;
      const fy = fighter.y + Math.sin(fighter.facingAngle) * 32;
      world.emitEvent('VFX_FLAME_PUNCH', fighter.id, {
        x: fx, y: fy, facingAngle: fighter.facingAngle, hand: action.hand,
      });
      const hits = applySectorToEnemies(world, fighter, S.atk.sectorRange, degToRad(S.atk.sectorArcDeg), S.atk.damage, {
        skill: 'atk', shake: 3,
        damageType: S.atk.damageType,
        attackType: S.atk.attackType,
      });
      // Hit-gated passive heal (T4.6 §4.2 fix — heal only on ATK landing)
      if (hits > 0 && fighter.hp < fighter.maxHp) {
        const heal = Math.min(S.passive.healAmount, fighter.maxHp - fighter.hp);
        fighter.hp += heal;
        world.emitEvent('HEAL', fighter.id, { amount: heal, hp: fighter.hp, source: 'tai_atk_lifesteal' });
      }
    } else if (action.kind === 'tai_s1_zone') {
      const zSpec = S.s1.zone;
      world.spawnZone({
        type: 'magma_abyss',
        ownerId: fighter.id,
        team: fighter.team,
        x: action.x,
        y: action.y,
        radius: zSpec.radius,
        lifeTicks: zSpec.lifeTicks,
        tickTimerTicks: zSpec.initTickTicks,
        tickIntervalTicks: zSpec.tickIntervalTicks,
        tickDamage: zSpec.tickDamage,
        pullSpeedPerTick: zSpec.pullSpeedPerTick,
        pullStopDist: zSpec.pullStopDist,
        damageType: zSpec.damageType,
        attackType: zSpec.attackType,
      });
    } else if (action.kind === 'tai_s2_projectile') {
      const pSpec = S.s2.projectile;
      world.spawnProjectile({
        type: 'fire_dragon_head',
        ownerId: fighter.id,
        team: fighter.team,
        stationaryZone: Boolean(action.stationaryZone),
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
  },
};