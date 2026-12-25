// src/logic/Fighter.js — Canonical fighter state factory & helpers

import { ARENA_MAX_X, ARENA_MAX_Y, ARENA_MIN_X, ARENA_MIN_Y } from './Constants.js';
import { clamp } from './Geometry2D.js';
import { getHeroDef } from './roster/index.js';

export function createFighter({ id, heroId, team, x, y, facingAngle = 0 }) {
  const hero = getHeroDef(heroId);
  const r = hero.stats.radius;

  return {
    id,
    heroId: hero.id,
    team,
    x: clamp(x, ARENA_MIN_X + r, ARENA_MAX_X - r),
    y: clamp(y, ARENA_MIN_Y + r, ARENA_MAX_Y - r),
    facingAngle,
    zHeight: 0,
    vx: 0,
    vy: 0,
    stamina: 100,
    maxStamina: 100,
    healMult: 1,
    baseVulnerable: 0,
    vulnerable: 0,
    radius: r,
    hp: hero.stats.maxHp,
    maxHp: hero.stats.maxHp,
    baseMoveSpeed: hero.stats.moveSpeedPerTick,
    moveSpeed: hero.stats.moveSpeedPerTick,
    shield: 0,
    damageMitigation: 0,
    isDead: false,
    isMoving: false,
    statsDirty: false,
    cooldowns: { atk: 0, s1: 0, s2: 0, s3: 0 },
    status: {
      stunTicks: 0,
      stunAppliedTick: -1,
      disarmTicks: 0,
      disarmAppliedTick: -1,
      groundedTicks: 0,
      groundedAppliedTick: -1,
      untargetableTicks: 0,
      untargetableAppliedTick: -1,
      knockdownTicks: 0,
      knockdownAppliedTick: -1,
      hitFlashTicks: 0,
      hitFlashAppliedTick: -1,
      squashTicks: 0,
      squashAppliedTick: -1,
      koTicks: 0,
      koAppliedTick: -1,
      respawnTicks: 0,
      fluorescentMarkTicks: 0,
      fluorescentMarkAppliedTick: -1,
      fluorescentMarkAngle: 0,
      knockupAppliedTick: -1,
    },
    anim: {
      state: 'idle',
      hand: 'right',
      ultStage: 'right',
      ticks: 0,
      durationTicks: hero.stats.idleAnimTicks,
    },
    dash: null,
    buffs: [],
    scheduledActions: [],
    customBag: hero.createCustomBag(),
    basePhysicalDef: hero.stats.physicalDef ?? 0,
    physicalDef: hero.stats.physicalDef ?? 0,
    baseSpecialDef: hero.stats.specialDef ?? 0,
    specialDef: hero.stats.specialDef ?? 0,
    attackMult: 1.0,
    ccImmune: false,
    debuffImmune: false,
  };
}

export function canFighterAct(fighter) {
  return !fighter.isDead && fighter.hp > 0 && fighter.status.stunTicks <= 0;
}

export function startFighterAnim(fighter, state, hand, durationTicks, world = null) {
  fighter.anim.state = state;
  fighter.anim.hand = hand;
  fighter.anim.ticks = 0;
  fighter.anim.durationTicks = durationTicks;
  if (world) {
    world.emitEvent('ANIM_START', fighter.id, { state, hand, durationTicks });
  }
}

export function cloneFighter(f) {
  const buffs = new Array(f.buffs.length);
  for (let i = 0; i < f.buffs.length; i++) {
    const b = f.buffs[i];
    buffs[i] = {
      id: b.id,
      sourceId: b.sourceId,
      remainingTicks: b.remainingTicks,
      appliedTick: b.appliedTick,
      shieldRemaining: b.shieldRemaining,
      category: b.category,
      cleansable: b.cleansable,
      ccImmune: b.ccImmune,
      debuffImmune: b.debuffImmune,
      shieldType: b.shieldType,
      attackTypeFilter: b.attackTypeFilter,
      maxDamagePerHit: b.maxDamagePerHit,
      mods: {
        damageMitigation: b.mods.damageMitigation,
        speedMult: b.mods.speedMult,
        empoweredAtk: b.mods.empoweredAtk,
        attackMult: b.mods.attackMult,
        physicalDef: b.mods.physicalDef,
        specialDef: b.mods.specialDef,
        healMult: b.mods.healMult,
        vulnerable: b.mods.vulnerable,
      },
    };
  }

  const scheduledActions = new Array(f.scheduledActions.length);
  for (let i = 0; i < f.scheduledActions.length; i++) {
    scheduledActions[i] = { ...f.scheduledActions[i] };
  }

  const customBag = { ...f.customBag };
  if (f.customBag.ultDragonHitCdByTarget) {
    customBag.ultDragonHitCdByTarget = { ...f.customBag.ultDragonHitCdByTarget };
  }
  if (Array.isArray(f.customBag.pendingS2ZoneDamages)) {
    customBag.pendingS2ZoneDamages = [...f.customBag.pendingS2ZoneDamages];
  }

  return {
    id: f.id,
    heroId: f.heroId,
    team: f.team,
    x: f.x,
    y: f.y,
    facingAngle: f.facingAngle,
    zHeight: f.zHeight,
    vx: f.vx,
    vy: f.vy,
    stamina: f.stamina,
    maxStamina: f.maxStamina,
    healMult: f.healMult,
    baseVulnerable: f.baseVulnerable,
    vulnerable: f.vulnerable,
    radius: f.radius,
    hp: f.hp,
    maxHp: f.maxHp,
    baseMoveSpeed: f.baseMoveSpeed,
    moveSpeed: f.moveSpeed,
    shield: f.shield,
    damageMitigation: f.damageMitigation,
    isDead: f.isDead,
    isMoving: f.isMoving,
    statsDirty: f.statsDirty,
    cooldowns: { ...f.cooldowns },
    status: { ...f.status },
    anim: { ...f.anim },
    dash: f.dash ? { ...f.dash } : null,
    buffs,
    scheduledActions,
    customBag,
    basePhysicalDef: f.basePhysicalDef,
    physicalDef: f.physicalDef,
    baseSpecialDef: f.baseSpecialDef,
    specialDef: f.specialDef,
    attackMult: f.attackMult,
    ccImmune: f.ccImmune,
    debuffImmune: f.debuffImmune,
  };
}