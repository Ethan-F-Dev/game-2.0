import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/logic/World.js';
import { ABYSS_CLAW_SPEC, TAI_SPEC } from '../src/logic/Constants.js';
import { getHeroDef } from '../src/logic/roster/index.js';

test('T4.6 balance: atk cooldowns in framework range [30, 45]', () => {
  assert.equal(ABYSS_CLAW_SPEC.atk.cooldownTicks, 32);
  assert.equal(TAI_SPEC.atk.cooldownTicks, 36);
  assert.ok(ABYSS_CLAW_SPEC.atk.cooldownTicks >= 30 && ABYSS_CLAW_SPEC.atk.cooldownTicks <= 45);
  assert.ok(TAI_SPEC.atk.cooldownTicks >= 30 && TAI_SPEC.atk.cooldownTicks <= 45);
});

test('T4.6 type assignment: abyss_claw skills have damage/attack type', () => {
  assert.equal(ABYSS_CLAW_SPEC.atk.damageType, 'physical');
  assert.equal(ABYSS_CLAW_SPEC.atk.attackType, 'melee');
  assert.equal(ABYSS_CLAW_SPEC.empAtk.damageType, 'physical');
  assert.equal(ABYSS_CLAW_SPEC.empAtk.attackType, 'melee');
  assert.equal(ABYSS_CLAW_SPEC.s2.damageType, 'physical');
  assert.equal(ABYSS_CLAW_SPEC.s2.attackType, 'melee');
  assert.equal(ABYSS_CLAW_SPEC.s3.damageType, 'special');
  assert.equal(ABYSS_CLAW_SPEC.s3.attackType, 'melee');
});

test('T4.6 type assignment: tai skills have damage/attack type', () => {
  assert.equal(TAI_SPEC.atk.damageType, 'physical');
  assert.equal(TAI_SPEC.atk.attackType, 'melee');
  assert.equal(TAI_SPEC.s1.zone.damageType, 'special');
  assert.equal(TAI_SPEC.s1.zone.attackType, 'melee');
  assert.equal(TAI_SPEC.s2.projectile.damageType, 'special');
  assert.equal(TAI_SPEC.s2.projectile.attackType, 'ranged');
  assert.equal(TAI_SPEC.s2.stationaryZone.damageType, 'special');
  assert.equal(TAI_SPEC.s2.stationaryZone.attackType, 'melee');
  assert.equal(TAI_SPEC.s3.damageType, 'special');
  assert.equal(TAI_SPEC.s3.attackType, 'melee');
});

test('T4.6 def placeholders remain 0 for abyss_claw + tai', () => {
  assert.equal(getHeroDef('abyss_claw').stats.physicalDef, 0);
  assert.equal(getHeroDef('abyss_claw').stats.specialDef, 0);
  assert.equal(getHeroDef('tai').stats.physicalDef, 0);
  assert.equal(getHeroDef('tai').stats.specialDef, 0);

  const world = new World({
    seed: 1,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: 100, y: 0, facingAngle: Math.PI },
    ],
  });
  assert.equal(world.getFighter('p1').physicalDef, 0);
  assert.equal(world.getFighter('p1').specialDef, 0);
  assert.equal(world.getFighter('p2').physicalDef, 0);
  assert.equal(world.getFighter('p2').specialDef, 0);
});

test('T4.6 tai ATK landing heals 32 HP; miss does not heal', () => {
  const hitWorld = new World({
    seed: 2,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: 90, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1Hit = hitWorld.getFighter('p1');
  p1Hit.hp = 2000;
  hitWorld.step({ p1: { aimAngle: 0, cast: 'atk' } });
  for (let t = 2; t <= 6; t++) hitWorld.step({});
  assert.equal(p1Hit.hp, 2000 + 32, 'hit-gated heal applies');

  const missWorld = new World({
    seed: 2,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: 500, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1Miss = missWorld.getFighter('p1');
  p1Miss.hp = 2000;
  missWorld.step({ p1: { aimAngle: 0, cast: 'atk' } });
  for (let t = 2; t <= 6; t++) missWorld.step({});
  assert.equal(p1Miss.hp, 2000, 'missed ATK does not heal');
});

test('T4.6 tai passive is no longer over-time (no idle heal)', () => {
  assert.equal(TAI_SPEC.passive.intervalTicks, undefined);
  assert.equal(TAI_SPEC.passive.initTicks, undefined);

  const world = new World({
    seed: 3,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: 500, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  assert.equal(p1.customBag.passiveHealTicks, undefined);
  p1.hp = 2000;
  for (let t = 0; t < 200; t++) world.step({});
  assert.equal(p1.hp, 2000, 'no idle passive heal');
});