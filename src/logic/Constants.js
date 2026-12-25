// src/logic/Constants.js — Canonical 60 Hz simulation & arena constants

export const TICK_RATE_HZ = 60;

export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 720;
export const ARENA_MIN_X = -640;
export const ARENA_MAX_X = 640;
export const ARENA_MIN_Y = -360;
export const ARENA_MAX_Y = 360;

export const ROUND_DURATION_TICKS = 5400; // 90s
export const OVERTIME_MAX_TICKS = 1800;   // +30s cap (120s total)

export const CORE_BYPASS_DIST = 48;
export const Z_PROJECTILE_EVASION = 0.4;
export const Z_GRAVITY_DECAY_PER_TICK = 0.0317; // 1.9 /s

export const STATUS_HIT_FLASH_TICKS = 8;  // ~0.14s
export const STATUS_SQUASH_TICKS = 12;    // 0.20s
export const STATUS_KO_TICKS = 39;        // 0.65s
export const STATUS_RESPAWN_TICKS = 108;  // 1.80s
export const DASH_AFTERIMAGE_INTERVAL_TICKS = 2;

export const ZERO_CD_TICKS = Object.freeze({
  atk: 10, // 0.16s
  s1: 45,  // 0.75s
  s2: 57,  // 0.95s
  s3: 96,  // 1.60s
});

export const ABYSS_CLAW_SPEC = Object.freeze({
  maxHp: 2300,
  moveSpeedPerTick: 330 / 60, // 5.5 px/tick
  radius: 26,
  idleAnimTicks: 38,
  moveAnimTicks: 38,
  physicalDef: 0,
  specialDef: 0,
  passive: Object.freeze({
    lifestealRatioDefault: 0.9,
  }),
  atk: Object.freeze({
    cooldownTicks: 60,
    damage: 130,
    windupTicks: 4,
    activeTicks: 1,
    recoveryTicks: 12,
    animTicks: 17,
    sectorRange: 135,
    sectorArcDeg: 122,
    damageType: 'physical',
    attackType: 'melee',
    lifestealRatio: 0.9,
  }),
  empAtk: Object.freeze({
    damage: 220,
    windupTicks: 4,
    activeTicks: 1,
    recoveryTicks: 15,
    animTicks: 20,
    sectorRange: 155,
    sectorArcDeg: 140,
    fluorescentMarkTicks: 120,
    damageType: 'physical',
    attackType: 'melee',
    lifestealRatio: 0.9,
  }),
  s1: Object.freeze({
    cooldownTicks: 360,
    dashDistance: 215,
    dashDurationTicks: 10,
    arcZHeight: 0,
    recoveryTicks: 4,
    animTicks: 14,
    empoweredBuffTicks: 270,
  }),
  s2: Object.freeze({
    cooldownTicks: 660,
    dashMaxDist: 230,
    lockRange: 380,
    lockStopDist: 44,
    dashDurationTicks: 11,
    arcZHeight: 0.75,
    recoveryTicks: 8,
    animTicks: 33,
    sectorRange: 140,
    sectorArcDeg: 130,
    damageType: 'physical',
    attackType: 'melee',
    lifestealRatio: 0.7,
    hits: Object.freeze([
      Object.freeze({ tick: 11, hand: 'right', damage: 110 }),
      Object.freeze({ tick: 18, hand: 'left', damage: 110 }),
      Object.freeze({ tick: 25, hand: 'right', damage: 110 }),
    ]),
  }),
  s3: Object.freeze({
    cooldownTicks: 3300,
    dashMaxDist: 260,
    lockRange: 420,
    lockStopDist: 52,
    dashDurationTicks: 13,
    arcZHeight: 1.0,
    recoveryTicks: 12,
    animTicks: 51,
    sectorRange: 185,
    sectorArcDegSlash: 165,
    sectorArcDegUppercut: 115,
    stunTicksHit3: 27,
    knockupZHit3: 0.72,
    giantClawScale: 1.85,
    damageType: 'special',
    attackType: 'melee',
    lifestealRatio: 1.0,
    hits: Object.freeze([
      Object.freeze({ tick: 14, style: 'right', damage: 400, stunTicks: 0, knockupZ: 0, hitstopTicks: 2 }),
      Object.freeze({ tick: 26, style: 'left', damage: 400, stunTicks: 0, knockupZ: 0, hitstopTicks: 2 }),
      Object.freeze({ tick: 39, style: 'uppercut', damage: 400, stunTicks: 27, knockupZ: 0.72, hitstopTicks: 3 }),
    ]),
  }),
});

export const TAI_SPEC = Object.freeze({
  maxHp: 3400,
  moveSpeedPerTick: 300 / 60, // 5.0 px/tick
  radius: 26,
  idleAnimTicks: 38,
  moveAnimTicks: 38,
  physicalDef: 0,
  specialDef: 0,
  passive: Object.freeze({
    regenHpPerSec: 40,
    regenIntervalTicks: 60,
    hpThresholdRatio: 0.5,
    lowHpEnemyHealRatio: 0.8,
  }),
  atk: Object.freeze({
    cooldownTicks: 36,
    damage: 100,
    lowHpEnemyDamageBonus: 20,
    windupTicks: 6,
    activeTicks: 1,
    recoveryTicks: 12,
    animTicks: 18,
    sectorRange: 180,
    sectorArcDeg: 60,
    flameGain: 2,
    damageType: 'physical',
    attackType: 'melee',
  }),
  s1: Object.freeze({
    cooldownTicks: 540,
    windupTicks: 0,
    activeTicks: 180,
    tickIntervalTicks: 12,
    recoveryTicks: 14,
    animTicks: 22,
    shieldAmount: 150,
    tickDamageBase: 20,
    tickHealAmount: 20,
    tickFlameGain: 2,
    channelRange: 300,
    naturalEndStunTicks: 48,
    earlyEndStunTicks: 72,
    endDamageBase: 100,
    endKnockbackDist: 150,
    endFlameGain: 10,
  }),
  s2: Object.freeze({
    cooldownTicks: 600,
    windupTicks: 5,
    activeTicks: 1,
    recoveryTicks: 14,
    animTicks: 20,
    movingProjectile: Object.freeze({
      spawnOffset: 42,
      speedPerTick: 450 / 60,
      radius: 26,
      lifeTicks: 51,
      damage: 100,
      flameGainOnHit: 15,
      damageType: 'special',
      attackType: 'ranged',
    }),
    stationaryProjectile: Object.freeze({
      spawnOffset: 42,
      speedPerTick: 300 / 60,
      radius: 26,
      lifeTicks: 51,
      damage: 60,
      damageType: 'special',
      attackType: 'ranged',
    }),
    stationaryZone: Object.freeze({
      radius: 120,
      lifeTicks: 180,
      initTickTicks: 30,
      tickIntervalTicks: 30,
      tickDamage: 0,
      tickDamageRatio: 0.8,
      tickDamageFormula: 'flame * 0.8',
      pullSpeedPerTick: 0,
      damageType: 'special',
      attackType: 'melee',
    }),
  }),
  s3: Object.freeze({
    cooldownTicks: 2100,
    windupTicks: 0,
    activeTicks: 192,
    recoveryTicks: 25,
    animTicks: 25,
    speedBoost: 4.0,
    speedBoostTicks: 192,
    warningRadius: 120,
    tickIntervalTicks: 30,
    tickDamageBase: 80,
    tickFlameGain: 10,
    postDodgeAttackMult: 1.2,
    postDodgeAttackMultTicks: 480,
    damageType: 'special',
    attackType: 'melee',
  }),
});