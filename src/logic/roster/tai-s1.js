// src/logic/roster/tai-s1.js — Tai S1 self-centered channel + double-cast shockwave

import { TAI_SPEC } from '../Constants.js';
import { applyBuff, applyHeal, removeBuff } from '../BuffSystem.js';
import { resolveDamage } from '../DamagePipeline.js';
import { cdValue, clampArenaPos } from './helpers.js';

const S = TAI_SPEC;

export function resetTaiS1(fighter) {
  fighter.customBag.taiS1Phase = 1;
  fighter.customBag.taiS1Active = false;
  fighter.customBag.taiS1TicksLeft = 0;
  fighter.customBag.taiS1ChannelTimer = 0;
}

export function castTaiS1(world, fighter) {
  const bag = fighter.customBag;

  // Phase 2: early end via double-cast
  if (bag.taiS1Phase === 2 && bag.taiS1Active) {
    endTaiS1(world, fighter, true);
    return true;
  }

  if (fighter.cooldowns.s1 > 0) return false;

  bag.taiS1Phase = 2;
  bag.taiS1Active = true;
  bag.taiS1TicksLeft = S.s1.activeTicks;
  bag.taiS1ChannelTimer = 0;

  applyBuff(fighter, {
    id: 'tai_s1_shield',
    durationTicks: S.s1.activeTicks,
    shield: S.s1.shieldAmount,
  }, world);
  applyBuff(fighter, {
    id: 'tai_s1_slow',
    durationTicks: S.s1.activeTicks,
    speedMult: 0.0001,
  }, world);

  world.startAnim(fighter, 's1', 'right', S.s1.animTicks);
  world.emitEvent('CAST_S1', fighter.id, { phase: 1, range: S.s1.channelRange });
  return true;
}

export function tickTaiS1(world, fighter) {
  const bag = fighter.customBag;
  if (!bag.taiS1Active) return;

  bag.taiS1TicksLeft -= 1;
  bag.taiS1ChannelTimer += 1;

  if (bag.taiS1ChannelTimer >= S.s1.tickIntervalTicks) {
    bag.taiS1ChannelTimer = 0;
    applyHeal(world, fighter, S.s1.tickHealAmount, { source: 'tai_s1_channel' });

    for (let i = 0; i < world.fighters.length; i++) {
      const enemy = world.fighters[i];
      if (enemy.team === fighter.team || enemy.isDead || enemy.hp <= 0) continue;
      const dist = Math.hypot(enemy.x - fighter.x, enemy.y - fighter.y);
      if (dist <= S.s1.channelRange) {
        resolveDamage(world, fighter, enemy, S.s1.tickDamageBase, {
          skill: 's1_channel',
          shake: 1,
          damageType: 'special',
          attackType: 'melee',
          flameGain: S.s1.tickFlameGain,
        });
      }
    }
  }

  if (bag.taiS1TicksLeft <= 0) {
    endTaiS1(world, fighter, false);
  }
}

export function endTaiS1(world, fighter, isEarly) {
  const stunTicks = isEarly ? S.s1.earlyEndStunTicks : S.s1.naturalEndStunTicks;

  for (let i = 0; i < world.fighters.length; i++) {
    const enemy = world.fighters[i];
    if (enemy.team === fighter.team || enemy.isDead || enemy.hp <= 0) continue;
    const dx = enemy.x - fighter.x;
    const dy = enemy.y - fighter.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= S.s1.channelRange) {
      const res = resolveDamage(world, fighter, enemy, S.s1.endDamageBase, {
        skill: 's1_end',
        stunTicks,
        shake: 6,
        damageType: 'special',
        attackType: 'melee',
        flameGain: S.s1.endFlameGain,
      });
      if (res.applied && !enemy.ccImmune && !enemy.isDead) {
        const angle = dist > 1e-4 ? Math.atan2(dy, dx) : fighter.facingAngle;
        const dest = clampArenaPos(
          enemy.x + Math.cos(angle) * S.s1.endKnockbackDist,
          enemy.y + Math.sin(angle) * S.s1.endKnockbackDist,
          enemy.radius
        );
        enemy.x = dest.x;
        enemy.y = dest.y;
      }
    }
  }

  removeBuff(fighter, 'tai_s1_slow', world);
  removeBuff(fighter, 'tai_s1_shield', world);
  resetTaiS1(fighter);
  fighter.cooldowns.s1 = cdValue(world, 's1', S.s1.cooldownTicks);
  world.emitEvent('S1_END', fighter.id, { isEarly, stunTicks });
}