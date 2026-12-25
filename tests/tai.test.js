import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/logic/World.js';

function makeTaiDuel(distance = 90) {
  return new World({
    seed: 20,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: distance, y: 0, facingAngle: Math.PI },
    ],
  });
}

test('tai ATK deals 100 dmg, 36t cooldown, flame +2 on hit after 6t windup', () => {
  const world = makeTaiDuel(90);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  assert.equal(p1.maxHp, 3400);

  world.step({ p1: { aimAngle: 0, cast: 'atk' } }); // tick 1
  assert.equal(p1.cooldowns.atk, 36);

  for (let t = 2; t <= 6; t++) world.step({});
  assert.equal(p2.hp, 2300, 'should not hit before 6t windup completes');
  assert.equal(p1.customBag.flame, 0);

  world.step({}); // tick 7 (1 + 6)
  assert.equal(p2.hp, 2300 - 100);
  assert.equal(p1.customBag.flame, 2);
});

test('tai ATK deals 120 dmg when enemy < 50% HP', () => {
  const world = makeTaiDuel(90);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 1000; // < 50% of 2300

  world.step({ p1: { aimAngle: 0, cast: 'atk' } });
  for (let t = 2; t <= 7; t++) world.step({});

  assert.equal(p2.hp, 1000 - 120);
  assert.equal(p1.customBag.flame, 2);
});

test('tai ATK heals 80% of damage when enemy < 50% HP', () => {
  const world = makeTaiDuel(90);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p1.hp = 2500;
  p2.hp = 1000;

  const healEvents = [];
  world.step({ p1: { aimAngle: 0, cast: 'atk' } });
  for (let t = 2; t <= 7; t++) {
    for (const ev of world.step({})) {
      if (ev.type === 'HEAL' && ev.id === 'p1') healEvents.push(ev);
    }
  }

  assert.equal(p2.hp, 1000 - 120);
  assert.equal(healEvents.length, 1);
  assert.equal(healEvents[0].source, 'tai_passive_low_hp');
  assert.equal(healEvents[0].amount, 96);
  assert.equal(p1.hp, 2500 + 96);
});

test('tai passive regen +40 HP per second when self < 50% HP', () => {
  const world = makeTaiDuel(500);
  const p1 = world.getFighter('p1');
  p1.hp = 1000; // < 50% of 3400 (1700)

  for (let t = 1; t <= 59; t++) world.step({});
  assert.equal(p1.hp, 1000);
  assert.equal(p1.customBag.taiRegenTimer, 59);

  world.step({}); // tick 60 -> +40 HP
  assert.equal(p1.hp, 1040);
  assert.equal(p1.customBag.taiRegenTimer, 0);

  for (let t = 61; t <= 120; t++) world.step({});
  assert.equal(p1.hp, 1080);
});

test('tai passive regen stops when self recovers above 50%', () => {
  const world = makeTaiDuel(500);
  const p1 = world.getFighter('p1');
  p1.hp = 1680; // just below 1700

  for (let t = 1; t <= 60; t++) world.step({});
  assert.equal(p1.hp, 1720, 'heals once to cross 50% threshold');

  for (let t = 61; t <= 180; t++) world.step({});
  assert.equal(p1.hp, 1720, 'no further regen above 50% HP');
  assert.equal(p1.customBag.taiRegenTimer, 0);
});

test('tai S1 starts self-centered channel with 150 shield and 20 dmg / 20 heal per 12t', () => {
  const world = makeTaiDuel(150);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p1.hp = 2500;

  world.step({ p1: { aimAngle: 0, cast: 's1' } }); // tick 1
  assert.equal(p1.shield, 150);
  assert.equal(p1.customBag.taiS1Phase, 2);
  assert.equal(p1.customBag.taiS1Active, true);
  assert.ok(p1.moveSpeed < 0.01, 'self-slow active during channel');

  for (let t = 2; t <= 13; t++) world.step({}); // 12 ticks -> channel tick 1
  assert.equal(p2.hp, 2300 - 20);
  assert.equal(p1.hp, 2500 + 20);
  assert.equal(p1.customBag.flame, 2);

  for (let t = 14; t <= 25; t++) world.step({}); // 12 more ticks -> channel tick 2
  assert.equal(p2.hp, 2300 - 40);
  assert.equal(p1.hp, 2500 + 40);
  assert.equal(p1.customBag.flame, 4);
});

test('tai S1 early end (double-cast) stuns 72t, knocks back 150px, deals 100 dmg, sets cd 540t', () => {
  const world = makeTaiDuel(150);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');

  world.step({ p1: { aimAngle: 0, cast: 's1' } }); // tick 1: start channel
  world.step({ p1: { aimAngle: 0, cast: 's1' } }); // tick 2: early end

  assert.equal(p1.customBag.taiS1Phase, 1);
  assert.equal(p1.customBag.taiS1Active, false);
  assert.equal(p1.cooldowns.s1, 540);
  assert.equal(p1.shield, 0);
  assert.ok(Math.abs(p1.moveSpeed - 300 / 60) < 1e-6);
  assert.equal(p2.status.stunTicks, 72);
  assert.equal(p2.hp, 2300 - 100);
  assert.equal(p2.x, 300);
  assert.equal(p1.customBag.flame, 10);
});

test('tai S1 natural end after 180t stuns 48t and sets cd 540t', () => {
  const world = makeTaiDuel(150);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');

  world.step({ p1: { aimAngle: 0, cast: 's1' } }); // tick 1
  for (let t = 2; t <= 181; t++) world.step({});    // 180t full channel

  // 15 channel ticks * 20 dmg + 100 end dmg = 400
  assert.equal(p2.hp, 2300 - 400);
  assert.equal(p2.status.stunTicks, 48);
  assert.equal(p1.cooldowns.s1, 540);
  assert.equal(p1.customBag.taiS1Phase, 1);
  assert.equal(p1.customBag.flame, 15 * 2 + 10);
});

test('tai S2 moving fires 450-speed fireball, 100 dmg, flame +15 on hit, no zone', () => {
  const world = makeTaiDuel(200);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');

  world.step({ p1: { moveX: 1, moveY: 0, aimAngle: 0, cast: 's2' } }); // tick 1
  assert.equal(p1.cooldowns.s2, 600);

  let projSpawns = 0;
  let zoneSpawns = 0;
  let spawnedSpeed = 0;

  for (let t = 2; t <= 40; t++) {
    for (const ev of world.step({})) {
      if (ev.type === 'PROJ_SPAWN' && ev.projType === 'fire_dragon_head') {
        projSpawns += 1;
        const pr = world.projectiles[world.projectiles.length - 1];
        spawnedSpeed = Math.hypot(pr.vx, pr.vy);
      }
      if (ev.type === 'ZONE_SPAWN') zoneSpawns += 1;
    }
  }

  assert.equal(projSpawns, 1);
  assert.equal(zoneSpawns, 0);
  assert.ok(Math.abs(spawnedSpeed - 450 / 60) < 1e-6);
  assert.equal(p2.hp, 2300 - 100);
  assert.equal(p1.customBag.flame, 15);
});

test('tai S2 stationary consumes flame, fires 300-speed fireball (60 dmg) + zone deals flame*0.8 x 6 ticks', () => {
  const world = makeTaiDuel(150);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p1.customBag.flame = 30; // snapshot -> 30 * 0.8 = 24 per tick * 6 = 144

  world.step({ p1: { moveX: 0, moveY: 0, aimAngle: 0, cast: 's2' } }); // tick 1
  assert.equal(p1.customBag.flame, 0, 'flame must be consumed at cast time');
  assert.equal(p1.cooldowns.s2, 600);

  let spawnedSpeed = 0;
  let zoneSpawns = 0;
  const zoneDamages = [];

  for (let t = 2; t <= 220; t++) {
    for (const ev of world.step({})) {
      if (ev.type === 'PROJ_SPAWN' && ev.projType === 'fire_dragon_head') {
        const pr = world.projectiles[world.projectiles.length - 1];
        spawnedSpeed = Math.hypot(pr.vx, pr.vy);
      }
      if (ev.type === 'ZONE_SPAWN' && ev.zoneType === 'stationary_flame_field') {
        zoneSpawns += 1;
      }
      if (ev.type === 'HIT' && ev.skill === 'stationary_flame_field') {
        zoneDamages.push(ev.hpDamage);
      }
    }
  }

  assert.ok(Math.abs(spawnedSpeed - 300 / 60) < 1e-6);
  assert.equal(zoneSpawns, 1);
  assert.equal(zoneDamages.length, 6);
  assert.deepEqual(zoneDamages, [24, 24, 24, 24, 24, 24]);
  assert.equal(p2.hp, 2300 - 60 - 144);
});

test('tai S3 grants untargetable 192t, 4x speed, ticks 80 dmg/30t, refreshes S1/S2 cd and grants 1.2x atk after', () => {
  const world = makeTaiDuel(100);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p1.cooldowns.s1 = 300;
  p1.cooldowns.s2 = 400;

  world.step({ p1: { aimAngle: 0, cast: 's3' } }); // tick 1
  assert.equal(p1.cooldowns.s3, 2100);
  assert.equal(p1.status.untargetableTicks, 192);
  assert.ok(Math.abs(p1.moveSpeed - (300 / 60) * 4.0) < 1e-6);
  assert.equal(p1.customBag.ultActiveTicks, 0, 'must not trigger old dragon/shield visual');

  // Enemy attempts to hit Tai while untargetable
  world.step({ p2: { aimAngle: Math.PI, cast: 'atk' } }); // tick 2
  for (let t = 3; t <= 193; t++) world.step({});

  assert.equal(p1.hp, 3400, 'cannot be damaged during untargetable dodge');
  assert.equal(p2.hp, 2300 - 80 * 6, '6 ticks of 80 dmg within 120 range');
  assert.equal(p1.customBag.flame, 60);
  assert.equal(p1.status.untargetableTicks, 0);
  assert.equal(p1.cooldowns.s1, 0, 'S1 cooldown refreshed after S3');
  assert.equal(p1.cooldowns.s2, 0, 'S2 cooldown refreshed after S3');
  assert.ok(Math.abs(p1.attackMult - 1.2) < 1e-6, 'post-dodge 1.2x attackMult applied');
  assert.ok(Math.abs(p1.moveSpeed - 300 / 60) < 1e-6, '4x speed boost removed after S3');
});