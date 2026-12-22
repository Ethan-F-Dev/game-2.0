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

test('tai ATK heals 32 HP on hit landing (hit-gated passive)', () => {
  const world = makeTaiDuel(90);
  const p1 = world.getFighter('p1');
  p1.hp = 2000;

  const healEvents = [];
  world.step({ p1: { aimAngle: 0, cast: 'atk' } }); // tick 1
  for (let t = 2; t <= 6; t++) {
    for (const ev of world.step({})) {
      if (ev.type === 'HEAL' && ev.id === 'p1') healEvents.push(ev);
    }
  }

  assert.equal(healEvents.length, 1);
  assert.equal(healEvents[0].source, 'tai_atk_lifesteal');
  assert.equal(p1.hp, 2000 + 32);
});

test('tai ATK does not heal when it misses', () => {
  const world = makeTaiDuel(500);
  const p1 = world.getFighter('p1');
  p1.hp = 2000;

  world.step({ p1: { aimAngle: 0, cast: 'atk' } });
  for (let t = 2; t <= 6; t++) world.step({});

  assert.equal(p1.hp, 2000, 'no heal — ATK missed');
});

test('tai no longer passive heals when idle', () => {
  const world = makeTaiDuel(500);
  const p1 = world.getFighter('p1');
  p1.hp = 2000;

  for (let t = 0; t < 300; t++) world.step({});

  assert.equal(p1.hp, 2000, 'no passive heal over time — moved to hit-gated');
  assert.equal(p1.customBag.passiveHealTicks, undefined);
});

test('tai ATK uses 36-tick cooldown and deals 225 damage after 5-tick windup', () => {
  const world = makeTaiDuel(90);
  world.step({ p1: { aimAngle: 0, cast: 'atk' } }); // tick 1
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  assert.equal(p1.cooldowns.atk, 36);

  for (let t = 2; t <= 5; t++) world.step({});
  assert.equal(p2.hp, 2400);
  world.step({}); // tick 6 (1 + 5)
  assert.equal(p2.hp, 2400 - 225);
});

test('tai S1 spawns magma_abyss zone after 7t windup that pulls enemy inward and ticks 68 DoT', () => {
  const world = makeTaiDuel(250);
  world.step({ p1: { aimAngle: 0, cast: 's1' } }); // tick 1 -> zone center (145, 0)
  const p2 = world.getFighter('p2');
  const startX = p2.x;

  let zoneSpawnTick = null;
  const dotTicks = [];
  for (let t = 2; t <= 60; t++) {
    const events = world.step({});
    for (const ev of events) {
      if (ev.type === 'ZONE_SPAWN' && ev.zoneType === 'magma_abyss') zoneSpawnTick = ev.tick;
      if (ev.type === 'HIT' && ev.skill === 'magma_abyss') dotTicks.push(ev.tick);
    }
  }

  assert.equal(zoneSpawnTick, 8);
  assert.deepEqual(dotTicks, [20, 45]); // 8 + 12, then +25
  assert.ok(p2.x < startX && p2.x >= 145, 'enemy must be pulled toward zone center (145, 0)');
  assert.equal(p2.hp, 2400 - 68 * 2);
});

test('tai S2 moving fires projectile only; S2 stationary spawns stationary_flame_field on hit', () => {
  // Moving S2
  const wMove = makeTaiDuel(150);
  wMove.step({ p1: { moveX: 1, moveY: 0, aimAngle: 0, cast: 's2' } });
  let moveZones = 0;
  let moveProjSpawns = 0;
  for (let t = 2; t <= 40; t++) {
    for (const ev of wMove.step({})) {
      if (ev.type === 'PROJ_SPAWN' && ev.projType === 'fire_dragon_head') moveProjSpawns += 1;
      if (ev.type === 'ZONE_SPAWN') moveZones += 1;
    }
  }
  assert.equal(moveProjSpawns, 1);
  assert.equal(moveZones, 0);
  assert.equal(wMove.getFighter('p2').hp, 2400 - 330);

  // Stationary S2
  const wStat = makeTaiDuel(150);
  wStat.step({ p1: { moveX: 0, moveY: 0, aimAngle: 0, cast: 's2' } });
  let statZones = 0;
  let fieldDotHits = 0;
  for (let t = 2; t <= 60; t++) {
    for (const ev of wStat.step({})) {
      if (ev.type === 'ZONE_SPAWN' && ev.zoneType === 'stationary_flame_field') statZones += 1;
      if (ev.type === 'HIT' && ev.skill === 'stationary_flame_field') fieldDotHits += 1;
    }
  }
  assert.equal(statZones, 1);
  assert.ok(fieldDotHits >= 1, 'stationary flame field must deal 72 DoT ticks');
  assert.equal(wStat.getFighter('p2').hp, 2400 - 330 - fieldDotHits * 72);
});

test('tai S3 grants 30% damage mitigation (0.7x) for 360 ticks and orbiting dragon deals 145 with 29t lockout', () => {
  const world = makeTaiDuel(76);
  world.step({ p1: { aimAngle: 0, cast: 's3' } }); // tick 1
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  assert.equal(p1.damageMitigation, 0.30);

  // p2 hits p1 with basic ATK (240 * 0.7 = 168)
  world.step({ p2: { aimAngle: Math.PI, cast: 'atk' } }); // tick 2
  const dragonHits = [];
  let p1MitigatedDmg = null;

  for (let t = 3; t <= 90; t++) {
    const events = world.step({});
    for (const ev of events) {
      if (ev.type === 'HIT' && ev.id === 'p1') p1MitigatedDmg = ev.hpDamage;
      if (ev.type === 'HIT' && ev.skill === 's3_dragon') dragonHits.push(ev.tick);
    }
  }

  assert.ok(Math.abs(p1MitigatedDmg - 168) < 1e-6);
  assert.ok(dragonHits.length >= 1, 'orbiting dragon must hit enemy at radius 76');
  if (dragonHits.length >= 2) {
    assert.ok(dragonHits[1] - dragonHits[0] >= 29, 'per-target contact lockout >= 29 ticks');
  }
});