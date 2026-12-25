// src/logic/roster/tai.js — 1.泰 (Tai) hero spec & deterministic skill routing

import { CORE_BYPASS_DIST, TAI_SPEC } from '../Constants.js';
import { degToRad, hitTestGroundProjectile, hitTestSector } from '../Geometry2D.js';
import { applyHeal } from '../BuffSystem.js';
import { resolveDamage } from '../DamagePipeline.js';
import { cdValue } from './helpers.js';
import { castTaiS1, resetTaiS1, tickTaiS1 } from './tai-s1.js';
import { castTaiS2, patchTaiS2Zones, spawnTaiS2Projectile } from './tai-s2.js';
import { castTaiS3, resetTaiS3, tickTaiS3 } from './tai-s3.js';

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

  passive: {
    onTick(world, self) {
      if (self.isDead || self.hp <= 0) {
        self.customBag.taiRegenTimer = 0;
        return;
      }
      const ratio = self.hp / self.maxHp;
      if (ratio < S.passive.hpThresholdRatio) {
        self.customBag.taiRegenTimer = (self.customBag.taiRegenTimer ?? 0) + 1;
        if (self.customBag.taiRegenTimer >= S.passive.regenIntervalTicks) {
          self.customBag.taiRegenTimer = 0;
          applyHeal(world, self, S.passive.regenHpPerSec, { source: 'tai_passive_regen' });
        }
      } else {
        self.customBag.taiRegenTimer = 0;
      }
    },

    onDealDamage(world, self, target, damage, opts) {
      let flameGain = opts.flameGain ?? 0;
      if (flameGain === 0 && opts.skill === 'fire_dragon_head') {
        const proj = world.projectiles.find(
          (p) =>
            p.ownerId === self.id &&
            p.type === 'fire_dragon_head' &&
            hitTestGroundProjectile(p, target)
        );
        if (proj && !proj.stationaryZone) {
          flameGain = proj.flameGainOnHit ?? S.s2.movingProjectile.flameGainOnHit;
        }
      }
      if (flameGain > 0) {
        self.customBag.flame = (self.customBag.flame ?? 0) + flameGain;
      }

      if (damage > 0 && target.hp / target.maxHp < S.passive.hpThresholdRatio) {
        const heal = Math.round(damage * S.passive.lowHpEnemyHealRatio);
        if (heal > 0) {
          applyHeal(world, self, heal, { source: 'tai_passive_low_hp' });
        }
      }
    },

    onDeath(world, self) {
      self.customBag.taiRegenTimer = 0;
      resetTaiS1(self);
      resetTaiS3(self);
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
      windupTicks: S.s1.windupTicks,
      ai: Object.freeze({
        intent: 'ZONE_CONTROL',
        minRange: 0,
        maxRange: S.s1.channelRange,
        idealRange: 140,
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
        projectileSpeed: S.s2.stationaryProjectile.speedPerTick,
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
      taiRegenTimer: 0,
      flame: 0,
      taiS1Phase: 1,
      taiS1Active: false,
      taiS1TicksLeft: 0,
      taiS1ChannelTimer: 0,
      pendingS2ZoneDamages: [],
      s3DodgeTicks: 0,
      s3TickTimer: 0,
      ultActiveTicks: 0,
      ultDodgeAngle: 0,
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

    if (slot === 's1') return castTaiS1(world, fighter);
    if (slot === 's2') return castTaiS2(world, fighter);
    if (slot === 's3') return castTaiS3(world, fighter);
    return false;
  },

  onTick(world, fighter) {
    patchTaiS2Zones(world, fighter);
    if (fighter.isDead || fighter.hp <= 0) return;
    tickTaiS1(world, fighter);
    tickTaiS3(world, fighter);
  },

  onScheduledAction(world, fighter, action) {
    if (fighter.isDead || fighter.hp <= 0 || fighter.status.stunTicks > 0) return;

    if (action.kind === 'tai_atk') {
      const fx = fighter.x + Math.cos(fighter.facingAngle) * 32;
      const fy = fighter.y + Math.sin(fighter.facingAngle) * 32;
      world.emitEvent('VFX_FLAME_PUNCH', fighter.id, {
        x: fx, y: fy, facingAngle: fighter.facingAngle, hand: action.hand,
      });
      const arcRad = degToRad(S.atk.sectorArcDeg);
      for (let i = 0; i < world.fighters.length; i++) {
        const enemy = world.fighters[i];
        if (enemy.team === fighter.team || enemy.isDead || enemy.hp <= 0) continue;
        if (hitTestSector(fighter, enemy, S.atk.sectorRange, arcRad, CORE_BYPASS_DIST)) {
          const bonus = enemy.hp / enemy.maxHp < S.passive.hpThresholdRatio
            ? S.atk.lowHpEnemyDamageBonus
            : 0;
          resolveDamage(world, fighter, enemy, S.atk.damage + bonus, {
            skill: 'atk',
            shake: 3,
            damageType: S.atk.damageType,
            attackType: S.atk.attackType,
            flameGain: S.atk.flameGain,
          });
        }
      }
    } else if (action.kind === 'tai_s2_projectile') {
      spawnTaiS2Projectile(world, fighter, action);
    }
  },
};