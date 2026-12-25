// src/logic/DamagePipeline.js — Shield-aware 5-stage deterministic hit resolution

import {
  STATUS_HIT_FLASH_TICKS,
  STATUS_KO_TICKS,
  STATUS_RESPAWN_TICKS,
  STATUS_SQUASH_TICKS,
} from './Constants.js';
import { consumeShield, recomputeStats } from './BuffSystem.js';
import { USE_ANGLE_DAMAGE, USE_FRAME_DAMAGE } from './FeatureFlags.js';
import { getHeroDef } from './roster/index.js';

export function resolveDamage(world, attacker, target, baseDamage, opts = {}) {
  // Stage 1: Validate + compute raw (with attackMult, frame, angle multipliers)
  if (!target || target.isDead || target.hp <= 0) {
    return { applied: false, finalDamage: 0, absorbed: 0, killed: false };
  }
  if (target.status && target.status.untargetableTicks > 0) {
    return { applied: false, finalDamage: 0, absorbed: 0, killed: false };
  }
  if (attacker && attacker.statsDirty) recomputeStats(attacker);
  const attackerMult = attacker ? (attacker.attackMult ?? 1) : 1;
  let rawDamage = Math.max(0, baseDamage * attackerMult * (opts.damageMult ?? 1));

  if (USE_FRAME_DAMAGE && typeof opts.frameMultiplier === 'number') {
    rawDamage *= opts.frameMultiplier;
  }
  if (USE_ANGLE_DAMAGE && typeof opts.angleMultiplier === 'number') {
    rawDamage *= opts.angleMultiplier;
  }

  // Stage 2: Defence stat (bypassed by trueDamage) + mitigation + vulnerable
  if (target.statsDirty) recomputeStats(target);
  const damageType = opts.damageType ?? 'physical';
  const attackType = opts.attackType ?? 'melee';
  const defStat = damageType === 'special'
    ? (target.specialDef ?? 0)
    : (target.physicalDef ?? 0);
  const afterDefence = opts.trueDamage
    ? rawDamage
    : rawDamage * 100 / (100 + Math.max(0, defStat));

  const mitigation = target.damageMitigation || 0;
  const mitigatedDamage = afterDefence * (1 - mitigation);
  const vuln = target.vulnerable || 0;
  const afterVuln = mitigatedDamage * (1 + vuln);

  // Stage 3: Shield absorption (type-aware, respects shieldPassPercentage 0..100)
  const shieldPassRatio = Math.max(0, Math.min(1, (opts.shieldPassPercentage ?? 0) / 100));
  const shieldableDamage = afterVuln * (1 - shieldPassRatio);
  const absorbed = shieldableDamage > 0
    ? consumeShield(target, shieldableDamage, damageType, attackType)
    : 0;
  const hpDamage = Math.max(0, afterVuln - absorbed);
  if (absorbed > 0) {
    world.emitEvent('SHIELD_ABSORB', target.id, {
      sourceId: attacker ? attacker.id : null,
      absorbed,
      remainingShield: target.shield,
      damageType,
      attackType,
    });
  }

  // Stage 4: HP + status flags + CC (with immunity guards)
  target.hp = Math.max(0, target.hp - hpDamage);
  target.status.hitFlashTicks = STATUS_HIT_FLASH_TICKS;
  target.status.hitFlashAppliedTick = world.tick;
  target.status.squashTicks = STATUS_SQUASH_TICKS;
  target.status.squashAppliedTick = world.tick;

  if (opts.stunTicks > 0) {
    if (target.ccImmune) {
      world.emitEvent('CC_IMMUNE', target.id, {
        sourceId: attacker ? attacker.id : null,
        ccType: 'stun',
        attemptedTicks: opts.stunTicks,
      });
    } else {
      if (opts.stunTicks >= target.status.stunTicks) {
        target.status.stunTicks = opts.stunTicks;
        target.status.stunAppliedTick = world.tick;
      }
      world.emitEvent('STATUS_STUN', target.id, {
        sourceId: attacker ? attacker.id : null,
        stunTicks: target.status.stunTicks,
      });
    }
  }

  if (opts.knockupZ > 0) {
    if (target.ccImmune) {
      world.emitEvent('CC_IMMUNE', target.id, {
        sourceId: attacker ? attacker.id : null,
        ccType: 'knockup',
        attemptedZ: opts.knockupZ,
      });
    } else {
      if (opts.knockupZ >= target.zHeight) {
        target.zHeight = opts.knockupZ;
        target.status.knockupAppliedTick = world.tick;
      }
      world.emitEvent('STATUS_KNOCKUP', target.id, {
        sourceId: attacker ? attacker.id : null,
        zHeight: target.zHeight,
      });
    }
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
    damageType,
    attackType,
  });

  if (attacker && attacker.heroId) {
    getHeroDef(attacker.heroId)?.passive?.onDealDamage?.(world, attacker, target, hpDamage, opts);
  }
  if (target.heroId) {
    getHeroDef(target.heroId)?.passive?.onTakeDamage?.(world, target, attacker, hpDamage, opts);
  }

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

  if (killer && killer.heroId) {
    getHeroDef(killer.heroId)?.passive?.onKill?.(world, killer, victim);
  }
  if (victim.heroId) {
    getHeroDef(victim.heroId)?.passive?.onDeath?.(world, victim, killer);
  }
}