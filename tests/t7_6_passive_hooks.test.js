import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/logic/World.js';
import { applyBuff } from '../src/logic/BuffSystem.js';

test('Claw passive.onDealDamage heals 90% of damage', () => {
  const world = new World({
    seed: 101,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: 90, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  p1.hp = 1000;

  world.step({ p1: { aimAngle: 0, cast: 'atk' } });
  for (let t = 2; t <= 5; t++) world.step({});

  assert.equal(p1.hp, 1000 + Math.round(130 * 0.9));
});

test('Claw passive.onDealDamage does not heal when hpDamage is 0 (fully shielded)', () => {
  const world = new World({
    seed: 102,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: 90, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p1.hp = 1000;
  applyBuff(p2, { id: 'test_shield', durationTicks: 100, shield: 500 }, world);

  const healEvents = [];
  world.step({ p1: { aimAngle: 0, cast: 'atk' } });
  for (let t = 2; t <= 5; t++) {
    for (const ev of world.step({})) {
      if (ev.type === 'HEAL' && ev.id === 'p1') healEvents.push(ev);
    }
  }

  assert.equal(healEvents.length, 0);
  assert.equal(p1.hp, 1000);
});

test('Tai passive.onTick heals 40 HP per 60 ticks when below 50% HP', () => {
  const world = new World({
    seed: 103,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: 500, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  p1.hp = 1200;

  const healEvents = [];
  for (let t = 1; t <= 60; t++) {
    for (const ev of world.step({})) {
      if (ev.type === 'HEAL' && ev.id === 'p1') healEvents.push(ev);
    }
  }

  assert.equal(healEvents.length, 1);
  assert.equal(healEvents[0].source, 'tai_passive_regen');
  assert.equal(healEvents[0].amount, 40);
  assert.equal(p1.hp, 1240);
});

test('Tai passive.onTick resets timer when HP recovers above 50%', () => {
  const world = new World({
    seed: 104,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: 500, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  p1.hp = 1200;

  for (let t = 1; t <= 40; t++) world.step({});
  assert.equal(p1.customBag.taiRegenTimer, 40);

  p1.hp = 2000; // >= 50%
  world.step({});
  assert.equal(p1.customBag.taiRegenTimer, 0, 'timer must reset above 50%');

  p1.hp = 1200; // drop below 50% again
  for (let t = 1; t <= 30; t++) world.step({});
  assert.equal(p1.hp, 1200, 'must require full 60 ticks after reset');

  for (let t = 31; t <= 60; t++) world.step({});
  assert.equal(p1.hp, 1240);
});

test('Tai passive.onDealDamage heals 80% when target is below 50% HP', () => {
  const world = new World({
    seed: 105,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: 90, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p1.hp = 2000;
  p2.hp = 900; // < 50% of 2300

  world.step({ p1: { aimAngle: 0, cast: 'atk' } });
  for (let t = 2; t <= 7; t++) world.step({});

  assert.equal(p2.hp, 900 - 120);
  assert.equal(p1.hp, 2000 + Math.round(120 * 0.8));
});