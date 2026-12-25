// src/logic/roster/tai-s3.js — Tai S3 untargetable dodge, range ticks & post-dodge buff

import { TAI_SPEC } from '../Constants.js';
import { applyBuff, removeBuff } from '../BuffSystem.js';
import { resolveDamage } from '../DamagePipeline.js';
import { cdValue } from './helpers.js';

const S = TAI_SPEC;

export function resetTaiS3(fighter) {
  fighter.customBag.s3DodgeTicks = 0;
  fighter.customBag.s3TickTimer = 0;
  fighter.status.untargetableTicks = 0;
  fighter.status.untargetableAppliedTick = -1;
}

export function castTaiS3(world, fighter) {
  if (fighter.cooldowns.s3 > 0) return false;
  fighter.cooldowns.s3 = cdValue(world, 's3', S.s3.cooldownTicks);
  world.startAnim(fighter, 's3', 'both', S.s3.animTicks);

  fighter.status.untargetableTicks = S.s3.activeTicks;
  fighter.status.untargetableAppliedTick = world.tick;

  applyBuff(fighter, {
    id: 'tai_s3_speed',
    durationTicks: S.s3.speedBoostTicks,
    speedMult: S.s3.speedBoost,
  }, world);

  fighter.customBag.s3DodgeTicks = S.s3.activeTicks;
  fighter.customBag.s3TickTimer = 0;
  fighter.customBag.ultDodgeAngle = fighter.facingAngle;

  world.emitEvent('CAST_S3', fighter.id, {
    activeTicks: S.s3.activeTicks,
    speedBoost: S.s3.speedBoost,
  });
  return true;
}

export function tickTaiS3(world, fighter) {
  const bag = fighter.customBag;
  if (bag.s3DodgeTicks <= 0) return;

  bag.s3DodgeTicks -= 1;
  bag.s3TickTimer += 1;

  if (bag.s3TickTimer >= S.s3.tickIntervalTicks) {
    bag.s3TickTimer = 0;
    for (let i = 0; i < world.fighters.length; i++) {
      const enemy = world.fighters[i];
      if (enemy.team === fighter.team || enemy.isDead || enemy.hp <= 0) continue;
      const dist = Math.hypot(enemy.x - fighter.x, enemy.y - fighter.y);
      if (dist <= S.s3.warningRadius) {
        resolveDamage(world, fighter, enemy, S.s3.tickDamageBase, {
          skill: 's3_dodge',
          shake: 3,
          damageType: S.s3.damageType,
          attackType: S.s3.attackType,
          flameGain: S.s3.tickFlameGain,
        });
      }
    }
  }

  if (bag.s3DodgeTicks === 0) {
    removeBuff(fighter, 'tai_s3_speed', world);
    fighter.status.untargetableTicks = 0;
    applyBuff(fighter, {
      id: 'tai_s3_atk_boost',
      durationTicks: S.s3.postDodgeAttackMultTicks,
      attackMult: S.s3.postDodgeAttackMult,
    }, world);
    fighter.cooldowns.s1 = 0;
    fighter.cooldowns.s2 = 0;
    world.emitEvent('S3_END', fighter.id, {});
  }
}