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
  maxHp: 2400,
  moveSpeedPerTick: 315 / 60, // 5.25 px/tick
  radius: 26,
  idleAnimTicks: 38,
  moveAnimTicks: 38,
  physicalDef: 0, // placeholder — assigned later when 3rd hero gives balance data
  specialDef: 0,
  atk: Object.freeze({
    cooldownTicks: 32,
    damage: 240,
    windupTicks: 4,
    activeTicks: 1,
    recoveryTicks: 12,
    animTicks: 17,
    sectorRange: 135,
    sectorArcDeg: 122,
    damageType: 'physical',
    attackType: 'melee',
  }),
  empAtk: Object.freeze({
    damage: 390,
    windupTicks: 4,
    activeTicks: 1,
    recoveryTicks: 15,
    animTicks: 20,
    sectorRange: 155,
    sectorArcDeg: 140,
    fluorescentMarkTicks: 120,
    damageType: 'physical',
    attackType: 'melee',
  }),
  s1: Object.freeze({
    cooldownTicks: 216,
    dashDistance: 215,
    dashDurationTicks: 10,
    arcZHeight: 0,
    recoveryTicks: 4,
    animTicks: 14,
    empoweredBuffTicks: 270,
  }),
  s2: Object.freeze({
    cooldownTicks: 312,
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
    hits: Object.freeze([
      Object.freeze({ tick: 11, hand: 'right', damage: 165 }),
      Object.freeze({ tick: 18, hand: 'left', damage: 165 }),
      Object.freeze({ tick: 25, hand: 'right', damage: 220 }),
    ]),
  }),
  s3: Object.freeze({
    cooldownTicks: 510,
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
    hits: Object.freeze([
      Object.freeze({ tick: 14, style: 'right', damage: 280, stunTicks: 0, knockupZ: 0, hitstopTicks: 2 }),
      Object.freeze({ tick: 26, style: 'left', damage: 310, stunTicks: 0, knockupZ: 0, hitstopTicks: 2 }),
      Object.freeze({ tick: 39, style: 'uppercut', damage: 460, stunTicks: 27, knockupZ: 0.72, hitstopTicks: 3 }),
    ]),
  }),
});

export const TAI_SPEC = Object.freeze({
  maxHp: 2600,
  moveSpeedPerTick: 315 / 60, // 5.25 px/tick
  radius: 26,
  idleAnimTicks: 38,
  moveAnimTicks: 38,
  physicalDef: 0, // placeholder — assigned later when 3rd hero gives balance data
  specialDef: 0,
  passive: Object.freeze({
    healAmount: 32,
  }),
  atk: Object.freeze({
    cooldownTicks: 36,
    damage: 225,
    windupTicks: 5,
    activeTicks: 1,
    recoveryTicks: 12,
    animTicks: 18,
    sectorRange: 128,
    sectorArcDeg: 122,
    damageType: 'physical',
    attackType: 'melee',
  }),
  s1: Object.freeze({
    cooldownTicks: 252,
    windupTicks: 7,
    activeTicks: 1,
    recoveryTicks: 14,
    animTicks: 22,
    castOffset: 145,
    zone: Object.freeze({
      radius: 165,
      lifeTicks: 168,
      tickIntervalTicks: 25,
      initTickTicks: 12,
      tickDamage: 68,
      pullSpeedPerTick: 185 / 60,
      pullStopDist: 14,
      damageType: 'special',
      attackType: 'melee',
    }),
  }),
  s2: Object.freeze({
    cooldownTicks: 300,
    windupTicks: 5,
    activeTicks: 1,
    recoveryTicks: 14,
    animTicks: 20,
    projectile: Object.freeze({
      spawnOffset: 42,
      speedPerTick: 650 / 60,
      radius: 26,
      lifeTicks: 51,
      damage: 330,
      damageType: 'special',
      attackType: 'ranged',
    }),
    stationaryZone: Object.freeze({
      radius: 118,
      lifeTicks: 192,
      tickIntervalTicks: 24,
      initTickTicks: 9,
      tickDamage: 72,
      pullSpeedPerTick: 0,
      damageType: 'special',
      attackType: 'melee',
    }),
  }),
  s3: Object.freeze({
    cooldownTicks: 510,
    windupTicks: 0,
    activeTicks: 360,
    recoveryTicks: 25,
    animTicks: 25,
    damageMitigation: 0.30,
    dragonOrbitRadius: 76,
    dragonAngularSpeedPerTick: 4.8 / 60, // 0.08 rad/tick
    dragonHitRadius: 26,
    dragonHitCdTicks: 29,
    dragonTickDamage: 145,
    damageType: 'special',
    attackType: 'melee',
  }),
});