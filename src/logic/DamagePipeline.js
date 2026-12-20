// src/logic/DamagePipeline.js — Shield-aware 5-stage deterministic hit resolution

import {
  STATUS_HIT_FLASH_TICKS,
  STATUS_KO_TICKS,
  STATUS_RESPAWN_TICKS,
  STATUS_SQUASH_TICKS,
} from './Constants.js';
import { consumeShield, recomputeStats } from './BuffSystem.js';

export function resolveDamage(world, attacker, target, baseDamage, opts = {}) {
  // Stage 1: Validate target and compute raw attacker damage
  if (!target || target.isDead || target.hp <= 0) {
    return { applied: false, finalDamage: 0, absorbed: 0, killed: false };
  }
  const rawDamage = Math.max(0, baseDamage * (opts.damageMult ?? 1));

  // Stage 2: Apply target mitigation (e.g. Tai S3 flame shield 30% reduction)
  if (target.statsDirty) recomputeStats(target);
  const mitigation = target.damageMitigation || 0;
  const mitigatedDamage = rawDamage * (1 - mitigation);

  // Stage 3: Shield absorption before HP reduction
  const absorbed = consumeShield(target, mitigatedDamage);
  const hpDamage = Math.max(0, mitigatedDamage - absorbed);
  if (absorbed > 0) {
    world.emitEvent('SHIELD_ABSORB', target.id, {
      sourceId: attacker ? attacker.id : null,
      absorbed,
      remainingShield: target.shield,
    });
  }

  // Stage 4: Apply HP loss, hit reactions, and CC / mark status flags
  target.hp = Math.max(0, target.hp - hpDamage);
  target.status.hitFlashTicks = STATUS_HIT_FLASH_TICKS;
  target.status.hitFlashAppliedTick = world.tick;
  target.status.squashTicks = STATUS_SQUASH_TICKS;
  target.status.squashAppliedTick = world.tick;

  if (opts.stunTicks > 0) {
    if (opts.stunTicks >= target.status.stunTicks) {
      target.status.stunTicks = opts.stunTicks;
      target.status.stunAppliedTick = world.tick;
    }
    world.emitEvent('STATUS_STUN', target.id, {
      sourceId: attacker ? attacker.id : null,
      stunTicks: target.status.stunTicks,
    });
  }

  if (opts.knockupZ > 0) {
    if (opts.knockupZ >= target.zHeight) {
      target.zHeight = opts.knockupZ;
      target.status.knockupAppliedTick = world.tick;
    }
    world.emitEvent('STATUS_KNOCKUP', target.id, {
      sourceId: attacker ? attacker.id : null,
      zHeight: target.zHeight,
    });
  }

  if (opts.fluorescentMarkTicks > 0) {
    target.status.fluorescentMarkTicks = opts.fluorescentMarkTicks;
    target.status.fluorescentMarkAppliedTick = world.tick;
    target.status.fluorescentMarkAngle = attacker ? attacker.facingAngle : 0;
    world.emitEvent('STATUS_MARK', target.id, {
      sourceId: attacker ? attacker.id : null,
      markTicks: opts.fluorescentMarkTicks,
      angle: target.status.fluorescentMarkAngle,
    });
  }

  world.emitEvent('HIT', target.id, {
    sourceId: attacker ? attacker.id : null,
    skill: opts.skill ?? 'unknown',
    rawDamage,
    mitigatedDamage,
    absorbed,
    hpDamage,
    remainingHp: target.hp,
    hitstopTicks: opts.hitstopTicks ?? 0,
    shake: opts.shake ?? 0,
  });

  // Stage 5: Lethal check and KO cleanup
  let killed = false;
  if (target.hp <= 0) {
    killed = true;
    triggerKO(world, target, attacker);
  }

  return { applied: true, finalDamage: hpDamage, absorbed, killed };
}

export function triggerKO(world, victim, killer) {
  victim.hp = 0;
  victim.isDead = true;
  victim.status.koTicks = STATUS_KO_TICKS;
  victim.status.koAppliedTick = world.tick;
  victim.status.respawnTicks = STATUS_RESPAWN_TICKS;
  victim.status.stunTicks = 0;
  victim.status.stunAppliedTick = -1;
  victim.status.fluorescentMarkTicks = 0;
  victim.status.fluorescentMarkAppliedTick = -1;
  victim.dash = null;
  victim.scheduledActions.length = 0;
  victim.buffs.length = 0;
  if (victim.heroId === 'abyss_claw') {
    victim.customBag.hasEmpoweredAtk = false;
    victim.customBag.giantClawScale = 1.0;
  } else if (victim.heroId === 'tai') {
    victim.customBag.ultActiveTicks = 0;
  }
  victim.statsDirty = true;
  recomputeStats(victim);

  world.emitEvent('KO', victim.id, {
    killerId: killer ? killer.id : null,
    x: victim.x,
    y: victim.y,
    team: victim.team,
  });
}