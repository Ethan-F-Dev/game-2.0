// src/logic/roster/abyssClawHelpers.js — Scheduled hit execution for Abyss Claw

import { ABYSS_CLAW_SPEC } from '../Constants.js';
import { degToRad } from '../Geometry2D.js';
import { aimAtNearestEnemy, applySectorToEnemies } from './helpers.js';

const S = ABYSS_CLAW_SPEC;

export function handleAbyssScheduledAction(world, fighter, action) {
  if (action.kind === 'abyss_s3_end') {
    fighter.customBag.giantClawScale = 1.0;
    world.emitEvent('S3_END', fighter.id, {});
    return;
  }
  if (fighter.isDead || fighter.hp <= 0 || fighter.status.stunTicks > 0) return;

  if (action.kind === 'abyss_atk') {
    world.emitEvent('VFX_SINGLE_CLAW', fighter.id, {
      x: fighter.x, y: fighter.y, facingAngle: fighter.facingAngle, hand: action.hand,
    });
    applySectorToEnemies(world, fighter, S.atk.sectorRange, degToRad(S.atk.sectorArcDeg), S.atk.damage, {
      skill: 'atk',
      shake: 2,
      damageType: S.atk.damageType,
      attackType: S.atk.attackType,
      lifestealRatio: S.atk.lifestealRatio,
    });
  } else if (action.kind === 'abyss_emp_atk') {
    world.emitEvent('VFX_DUAL_CLAW', fighter.id, {
      x: fighter.x, y: fighter.y, facingAngle: fighter.facingAngle,
    });
    applySectorToEnemies(world, fighter, S.empAtk.sectorRange, degToRad(S.empAtk.sectorArcDeg), S.empAtk.damage, {
      skill: 'empAtk',
      fluorescentMarkTicks: S.empAtk.fluorescentMarkTicks,
      shake: 5,
      damageType: S.empAtk.damageType,
      attackType: S.empAtk.attackType,
      lifestealRatio: S.empAtk.lifestealRatio,
    });
  } else if (action.kind === 'abyss_s2_hit') {
    aimAtNearestEnemy(world, fighter);
    fighter.anim.hand = action.hand;
    world.emitEvent('VFX_SINGLE_CLAW', fighter.id, {
      x: fighter.x, y: fighter.y, facingAngle: fighter.facingAngle, hand: action.hand, hitIndex: action.hitIndex,
    });
    applySectorToEnemies(world, fighter, S.s2.sectorRange, degToRad(S.s2.sectorArcDeg), action.damage, {
      skill: `s2_${action.hitIndex}`,
      shake: 3,
      damageType: S.s2.damageType,
      attackType: S.s2.attackType,
      lifestealRatio: S.s2.lifestealRatio,
    });
  } else if (action.kind === 'abyss_s3_hit') {
    aimAtNearestEnemy(world, fighter);
    fighter.anim.ultStage = action.style;
    const arcDeg = action.style === 'uppercut' ? S.s3.sectorArcDegUppercut : S.s3.sectorArcDegSlash;
    world.emitEvent('VFX_GIANT_CLAW', fighter.id, {
      x: fighter.x, y: fighter.y, facingAngle: fighter.facingAngle, style: action.style, hitIndex: action.hitIndex,
    });
    applySectorToEnemies(world, fighter, S.s3.sectorRange, degToRad(arcDeg), action.damage, {
      skill: `s3_${action.hitIndex}`,
      stunTicks: action.stunTicks,
      knockupZ: action.knockupZ,
      hitstopTicks: action.hitstopTicks,
      shake: action.style === 'uppercut' ? 11 : 6,
      damageType: S.s3.damageType,
      attackType: S.s3.attackType,
      lifestealRatio: S.s3.lifestealRatio,
    });
  }
}