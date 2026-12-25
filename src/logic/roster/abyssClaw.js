// src/logic/roster/abyssClaw.js — 0.駭爪 (Abyss Claw) hero spec & deterministic skill handlers

import { ABYSS_CLAW_SPEC } from '../Constants.js';
import { applyBuff, removeBuff, applyHeal } from '../BuffSystem.js';
import { cdValue, clampArenaPos, computeLockDashDest } from './helpers.js';
import { handleAbyssScheduledAction } from './abyssClawHelpers.js';

const S = ABYSS_CLAW_SPEC;

export const abyssClawHero = {
  id: 'abyss_claw',
  stats: {
    maxHp: S.maxHp,
    moveSpeedPerTick: S.moveSpeedPerTick,
    radius: S.radius,
    idleAnimTicks: S.idleAnimTicks,
    moveAnimTicks: S.moveAnimTicks,
    physicalDef: S.physicalDef,
    specialDef: S.specialDef,
  },

  passive: {
    onDealDamage(world, self, target, damage, opts) {
      if (damage <= 0) return;
      const ratio = opts.lifestealRatio ?? S.passive.lifestealRatioDefault;
      const heal = Math.round(damage * ratio);
      if (heal > 0) {
        applyHeal(world, self, heal, { source: 'claw_passive' });
      }
    },
  },

  skills: Object.freeze({
    atk: Object.freeze({
      cooldownTicks: S.atk.cooldownTicks,
      windupTicks: S.atk.windupTicks,
      ai: Object.freeze({ intent: 'MELEE_POKE', range: S.atk.sectorRange, priority: 20 }),
    }),
    s1: Object.freeze({
      cooldownTicks: S.s1.cooldownTicks,
      ai: Object.freeze({ intent: 'GAP_CLOSE', minRange: 165, maxRange: 360, priority: 70 }),
    }),
    s2: Object.freeze({
      cooldownTicks: S.s2.cooldownTicks,
      ai: Object.freeze({ intent: 'BURST_COMBO', maxRange: 320, priority: 80 }),
    }),
    s3: Object.freeze({
      cooldownTicks: S.s3.cooldownTicks,
      ai: Object.freeze({
        intent: 'EXECUTE_ULT',
        maxRange: 340,
        minHpRatioToCast: 0.65,
        priority: 100,
      }),
    }),
  }),

  createCustomBag() {
    return {
      atkHand: 'right',
      hasEmpoweredAtk: false,
      giantClawScale: 1.0,
    };
  },

  castSkill(world, fighter, slot) {
    if (slot === 'atk') {
      if (fighter.cooldowns.atk > 0) return false;
      fighter.cooldowns.atk = cdValue(world, 'atk', S.atk.cooldownTicks);

      if (fighter.customBag.hasEmpoweredAtk) {
        removeBuff(fighter, 'claw_glow', world);
        world.startAnim(fighter, 'empAtk', 'both', S.empAtk.animTicks);
        fighter.scheduledActions.push({
          delayTicks: S.empAtk.windupTicks,
          kind: 'abyss_emp_atk',
        });
        world.emitEvent('CAST_EMP_ATK', fighter.id, { facingAngle: fighter.facingAngle });
        return true;
      }

      const hand = fighter.customBag.atkHand;
      fighter.customBag.atkHand = hand === 'right' ? 'left' : 'right';
      world.startAnim(fighter, 'atk', hand, S.atk.animTicks);
      fighter.scheduledActions.push({
        delayTicks: S.atk.windupTicks,
        kind: 'abyss_atk',
        hand,
      });
      world.emitEvent('CAST_ATK', fighter.id, { hand, facingAngle: fighter.facingAngle });
      return true;
    }

    if (slot === 's1') {
      if (fighter.cooldowns.s1 > 0) return false;
      fighter.cooldowns.s1 = cdValue(world, 's1', S.s1.cooldownTicks);
      fighter.cooldowns.atk = 0;
      applyBuff(fighter, {
        id: 'claw_glow',
        durationTicks: S.s1.empoweredBuffTicks,
        empoweredAtk: true,
      }, world);
      world.startAnim(fighter, 's1', 'both', S.s1.animTicks);
      const dest = clampArenaPos(
        fighter.x + Math.cos(fighter.facingAngle) * S.s1.dashDistance,
        fighter.y + Math.sin(fighter.facingAngle) * S.s1.dashDistance,
        fighter.radius
      );
      fighter.dash = {
        startX: fighter.x,
        startY: fighter.y,
        destX: dest.x,
        destY: dest.y,
        elapsedTicks: 0,
        durationTicks: S.s1.dashDurationTicks,
        arcZ: S.s1.arcZHeight,
        afterimageTicks: 0,
      };
      world.emitEvent('CAST_S1', fighter.id, { destX: dest.x, destY: dest.y });
      return true;
    }

    if (slot === 's2') {
      if (fighter.cooldowns.s2 > 0) return false;
      fighter.cooldowns.s2 = cdValue(world, 's2', S.s2.cooldownTicks);
      const dest = computeLockDashDest(
        world, fighter, S.s2.dashMaxDist, S.s2.lockRange, S.s2.lockStopDist
      );
      fighter.facingAngle = Math.atan2(dest.y - fighter.y, dest.x - fighter.x);
      world.startAnim(fighter, 's2', 'right', S.s2.animTicks);
      fighter.dash = {
        startX: fighter.x,
        startY: fighter.y,
        destX: dest.x,
        destY: dest.y,
        elapsedTicks: 0,
        durationTicks: S.s2.dashDurationTicks,
        arcZ: S.s2.arcZHeight,
        afterimageTicks: 0,
      };
      for (let i = 0; i < S.s2.hits.length; i++) {
        const h = S.s2.hits[i];
        fighter.scheduledActions.push({
          delayTicks: h.tick,
          kind: 'abyss_s2_hit',
          hand: h.hand,
          damage: h.damage,
          hitIndex: i + 1,
        });
      }
      world.emitEvent('CAST_S2', fighter.id, { destX: dest.x, destY: dest.y });
      return true;
    }

    if (slot === 's3') {
      if (fighter.cooldowns.s3 > 0) return false;
      fighter.cooldowns.s3 = cdValue(world, 's3', S.s3.cooldownTicks);
      const dest = computeLockDashDest(
        world, fighter, S.s3.dashMaxDist, S.s3.lockRange, S.s3.lockStopDist
      );
      fighter.facingAngle = Math.atan2(dest.y - fighter.y, dest.x - fighter.x);
      fighter.customBag.giantClawScale = S.s3.giantClawScale;
      fighter.anim.ultStage = 'right';
      world.startAnim(fighter, 's3', 'right', S.s3.animTicks);
      fighter.dash = {
        startX: fighter.x,
        startY: fighter.y,
        destX: dest.x,
        destY: dest.y,
        elapsedTicks: 0,
        durationTicks: S.s3.dashDurationTicks,
        arcZ: S.s3.arcZHeight,
        afterimageTicks: 0,
      };
      for (let i = 0; i < S.s3.hits.length; i++) {
        const h = S.s3.hits[i];
        fighter.scheduledActions.push({
          delayTicks: h.tick,
          kind: 'abyss_s3_hit',
          style: h.style,
          damage: h.damage,
          stunTicks: h.stunTicks,
          knockupZ: h.knockupZ,
          hitstopTicks: h.hitstopTicks,
          hitIndex: i + 1,
        });
      }
      fighter.scheduledActions.push({ delayTicks: S.s3.animTicks, kind: 'abyss_s3_end' });
      world.emitEvent('CAST_S3', fighter.id, { destX: dest.x, destY: dest.y });
      return true;
    }

    return false;
  },

  onTick() {},

  onScheduledAction(world, fighter, action) {
    handleAbyssScheduledAction(world, fighter, action);
  },
};