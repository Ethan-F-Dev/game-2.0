import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/logic/World.js';
import { applyBuff, cleanseDebuffs } from '../src/logic/BuffSystem.js';
import { resolveDamage } from '../src/logic/DamagePipeline.js';

function setup() {
  const world = new World({
    seed: 1,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: 100, y: 0, facingAngle: Math.PI },
    ],
  });
  return {
    world,
    p1: world.getFighter('p1'),
    p2: world.getFighter('p2'),
  };
}

test('defence formula: 100/(100+def) reduces physical and special separately', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  p2.basePhysicalDef = 100;
  p2.baseSpecialDef = 0;
  p2.statsDirty = true;
  p2.physicalDef = 100;
  p2.specialDef = 0;
  // physical 100 raw → 100 * 100/(100+100) = 50 damage
  resolveDamage(world, p1, p2, 100, { damageType: 'physical' });
  assert.equal(p2.hp, 450);
  // special 100 raw → 100 * 100/(100+0) = 100 damage (specialDef 0)
  resolveDamage(world, p1, p2, 100, { damageType: 'special' });
  assert.equal(p2.hp, 350);
});

test('attackMult buff multiplies raw damage', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p1, { id: 'atk_boost', durationTicks: 60, attackMult: 1.5 }, world);
  assert.equal(p1.attackMult, 1.5);
  resolveDamage(world, p1, p2, 100); // 100 * 1.5 = 150
  assert.equal(p2.hp, 350);
});

test('ccImmune blocks stun and knockup, emits CC_IMMUNE', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'superarmor', durationTicks: 60, ccImmune: true }, world);
  assert.equal(p2.ccImmune, true);

  let ccImmuneEvents = 0;
  const origEmit = world.emitEvent.bind(world);
  world.emitEvent = (type, id, payload) => {
    if (type === 'CC_IMMUNE') ccImmuneEvents += 1;
    return origEmit(type, id, payload);
  };

  resolveDamage(world, p1, p2, 100, { stunTicks: 27, knockupZ: 0.72 });
  assert.equal(p2.status.stunTicks, 0, 'stun must be blocked by ccImmune');
  assert.equal(p2.zHeight, 0, 'knockup must be blocked by ccImmune');
  assert.ok(ccImmuneEvents >= 2, 'CC_IMMUNE events for both stun and knockup');
  world.emitEvent = origEmit;
});

test('ccImmune expires — subsequent stun applies', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'superarmor', durationTicks: 10, ccImmune: true }, world);
  resolveDamage(world, p1, p2, 100, { stunTicks: 27 });
  assert.equal(p2.status.stunTicks, 0);
  for (let t = 0; t < 15; t++) world.step({});
  assert.equal(p2.ccImmune, false);
  resolveDamage(world, p1, p2, 100, { stunTicks: 27 });
  assert.ok(p2.status.stunTicks > 0, 'stun should apply after ccImmune expires');
});

test('debuffImmune blocks debuffs, allows buffs', () => {
  const { world, p2 } = setup();
  applyBuff(p2, { id: 'purification', durationTicks: 60, debuffImmune: true }, world);
  assert.equal(p2.debuffImmune, true);

  const slowed = applyBuff(p2, { id: 'slow', durationTicks: 60, category: 'debuff', speedMult: 0.5 }, world);
  assert.equal(slowed, null, 'debuff must be blocked');
  assert.equal(p2.buffs.some((b) => b.id === 'slow'), false);

  const buffed = applyBuff(p2, { id: 'atk_boost', durationTicks: 60, attackMult: 1.3 }, world);
  assert.notEqual(buffed, null, 'buff must NOT be blocked');
  assert.ok(p2.buffs.some((b) => b.id === 'atk_boost'));
});

test('permanent buff (durationTicks Infinity) never expires', () => {
  const { world, p2 } = setup();
  applyBuff(p2, { id: 'perma', durationTicks: Infinity, attackMult: 1.2 }, world);
  assert.equal(p2.buffs.find((b) => b.id === 'perma').remainingTicks, Infinity);
  for (let t = 0; t < 1000; t++) world.step({});
  assert.ok(p2.buffs.some((b) => b.id === 'perma'), 'permanent buff must survive 1000 ticks');
});

test('typed shield: physical blocks physical, not special', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'phys_shield', shield: 100, shieldType: 'physical', durationTicks: 60 }, world);
  resolveDamage(world, p1, p2, 80, { damageType: 'physical' });
  assert.equal(p2.hp, 500, 'hp untouched — shield absorbed physical');
  assert.equal(p2.shield, 20, 'shield drained by 80');
  resolveDamage(world, p1, p2, 100, { damageType: 'special' });
  assert.equal(p2.hp, 400, 'hp took 100 — shield did not absorb special');
  assert.equal(p2.shield, 20, 'shield untouched by special');
});

test('attackTypeFilter: ranged shield blocks ranged, not melee', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'ranged_shield', shield: 100, attackTypeFilter: 'ranged', durationTicks: 60 }, world);
  resolveDamage(world, p1, p2, 80, { attackType: 'ranged' });
  assert.equal(p2.hp, 500, 'hp untouched — ranged shield absorbed ranged');
  assert.equal(p2.shield, 20);
  resolveDamage(world, p1, p2, 100, { attackType: 'melee' });
  assert.equal(p2.hp, 400, 'hp took 100 — ranged shield did not absorb melee');
  assert.equal(p2.shield, 20);
});

test('conditional shield (maxDamagePerHit) absorbs only <= threshold', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'cond', shield: 250, maxDamagePerHit: 300, durationTicks: 60 }, world);
  resolveDamage(world, p1, p2, 250);
  assert.equal(p2.hp, 500, '250 damage absorbed');
  assert.equal(p2.shield, 0, 'shield drained fully');
  applyBuff(p2, { id: 'cond2', shield: 200, maxDamagePerHit: 300, durationTicks: 60 }, world);
  resolveDamage(world, p1, p2, 400);
  assert.equal(p2.hp, 100, '400 damage bypassed conditional shield');
  assert.equal(p2.shield, 200, 'shield untouched');
});

test('shield precedence: specific type absorbs before generic', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'general', shield: 100, durationTicks: 60 }, world);
  applyBuff(p2, { id: 'specific', shield: 100, shieldType: 'physical', durationTicks: 60 }, world);
  resolveDamage(world, p1, p2, 80, { damageType: 'physical' });
  assert.equal(p2.buffs.find((b) => b.id === 'specific').shieldRemaining, 20);
  assert.equal(p2.buffs.find((b) => b.id === 'general').shieldRemaining, 100);
  assert.equal(p2.hp, 500);
});

test('cleanseDebuffs removes cleansable debuffs + control, keeps buffs', () => {
  const { world, p2 } = setup();
  applyBuff(p2, { id: 'slow', durationTicks: 60, category: 'debuff', cleansable: true, speedMult: 0.5 }, world);
  applyBuff(p2, { id: 'atk_down', durationTicks: 60, category: 'debuff', attackMult: 0.8 }, world);
  applyBuff(p2, { id: 'stun_buff', durationTicks: 60, category: 'control', cleansable: true, ccImmune: false }, world);
  applyBuff(p2, { id: 'atk_up', durationTicks: 60, category: 'buff', attackMult: 1.3 }, world);

  const removed = cleanseDebuffs(p2, world);
  assert.ok(removed.includes('slow'), 'slow removed');
  assert.ok(removed.includes('stun_buff'), 'control buff removed');
  assert.ok(!removed.includes('atk_down'), 'non-cleansable debuff kept');
  assert.ok(!removed.includes('atk_up'), 'buff kept');
  assert.ok(p2.buffs.some((b) => b.id === 'atk_down'));
  assert.ok(p2.buffs.some((b) => b.id === 'atk_up'));
});

test('backwards compat: defaults preserve T1 behavior', () => {
  const { world, p1, p2 } = setup();
  p2.hp = 500;
  applyBuff(p2, { id: 'legacy_shield', durationTicks: 60, shield: 100 }, world);
  const res = resolveDamage(world, p1, p2, 80);
  assert.equal(res.absorbed, 80);
  assert.equal(p2.hp, 500);
  assert.equal(res.finalDamage, 0);
  assert.equal(p1.attackMult, 1.0);
  assert.equal(p2.physicalDef, 0);
  assert.equal(p2.specialDef, 0);
});