import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/logic/World.js';

function makeAbyssDuel(distance = 90) {
  return new World({
    seed: 10,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: distance, y: 0, facingAngle: Math.PI },
    ],
  });
}

test('abyss_claw basic ATK deals 130 dmg at tick +4 with 60-tick cooldown and 90% lifesteal', () => {
  const world = makeAbyssDuel(90);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  assert.equal(p1.maxHp, 2300);
  p1.hp = 1500;

  world.step({ p1: { aimAngle: 0, cast: 'atk' } }); // tick 1
  assert.equal(p1.cooldowns.atk, 60);
  assert.equal(p1.customBag.atkHand, 'left');

  for (let t = 2; t <= 4; t++) world.step({});
  assert.equal(p2.hp, 2300, 'should not hit before windup completes');

  world.step({}); // tick 5 (1 + 4)
  assert.equal(p2.hp, 2300 - 130);
  assert.equal(p1.hp, 1500 + Math.round(130 * 0.9)); // +117

  for (let t = 6; t <= 60; t++) world.step({});
  assert.equal(p1.cooldowns.atk, 1);
  world.step({ p1: { aimAngle: 0, cast: 'atk' } }); // tick 61: cd drops to 0, re-casts
  assert.equal(p1.cooldowns.atk, 60);
  assert.equal(p1.customBag.atkHand, 'right');
});

test('abyss_claw S1 dashes + empowers ATK to 220 dmg with 90% lifesteal at 360-tick cd', () => {
  const world = makeAbyssDuel(300);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p1.hp = 1500;

  world.step({ p1: { aimAngle: 0, cast: 'atk' } }); // tick 1 -> atk cd = 60
  world.step({ p1: { aimAngle: 0, cast: 's1' } });  // tick 2 -> resets atk cd, grants claw_glow 270t

  assert.equal(p1.cooldowns.s1, 360);
  assert.equal(p1.cooldowns.atk, 0);
  assert.equal(p1.customBag.hasEmpoweredAtk, true);

  for (let t = 3; t <= 12; t++) world.step({}); // 10 ticks of dash
  assert.equal(p1.dash, null);
  assert.ok(Math.abs(p1.x - 215) < 1e-6);
  assert.equal(p1.zHeight, 0);

  world.step({ p1: { aimAngle: 0, cast: 'atk' } }); // tick 13: empowered atk
  assert.equal(p1.customBag.hasEmpoweredAtk, false);
  for (let t = 14; t <= 17; t++) world.step({}); // +4 windup -> tick 17
  assert.equal(p2.hp, 2300 - 220);
  assert.equal(p2.status.fluorescentMarkTicks, 120);
  assert.equal(p1.hp, 1500 + Math.round(220 * 0.9)); // +198
});

test('abyss_claw S2 leaps with 0.75 zHeight and hits 110x3 at ticks 11/18/25 with 70% lifesteal', () => {
  const world = makeAbyssDuel(200);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p1.hp = 1500;

  world.step({ p1: { aimAngle: 0, cast: 's2' } }); // tick 1
  assert.equal(p1.cooldowns.s2, 660);

  const hitTicks = [];
  const damages = [];
  let maxZ = 0;

  for (let t = 2; t <= 35; t++) {
    const events = world.step({});
    if (p1.zHeight > maxZ) maxZ = p1.zHeight;
    for (const ev of events) {
      if (ev.type === 'HIT' && ev.id === 'p2') {
        hitTicks.push(ev.tick - 1);
        damages.push(ev.hpDamage);
      }
    }
  }

  assert.ok(maxZ > 0.7 && maxZ <= 0.75);
  assert.deepEqual(hitTicks, [11, 18, 25]);
  assert.deepEqual(damages, [110, 110, 110]);
  assert.equal(p2.hp, 2300 - 330);
  assert.equal(p1.hp, 1500 + Math.round(110 * 0.7) * 3); // +231
});

test('abyss_claw S3 hits 400x3 at ticks 14/26/39 with 100% lifesteal, 3300-tick cd, stun 27 hit 3', () => {
  const world = makeAbyssDuel(220);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p1.hp = 500;

  world.step({ p1: { aimAngle: 0, cast: 's3' } }); // tick 1
  assert.equal(p1.cooldowns.s3, 3300);
  assert.equal(p1.customBag.giantClawScale, 1.85);

  const hitTicks = [];
  const damages = [];
  let stunAtHit1 = -1;
  let stunAtHit3 = -1;
  let knockupAtHit3 = -1;

  for (let t = 2; t <= 53; t++) {
    const events = world.step({});
    for (const ev of events) {
      if (ev.type === 'HIT' && ev.id === 'p2') {
        hitTicks.push(ev.tick - 1);
        damages.push(ev.hpDamage);
        if (hitTicks.length === 1) stunAtHit1 = p2.status.stunTicks;
        if (hitTicks.length === 3) {
          stunAtHit3 = p2.status.stunTicks;
          knockupAtHit3 = p2.zHeight;
        }
      }
    }
  }

  assert.deepEqual(hitTicks, [14, 26, 39]);
  assert.deepEqual(damages, [400, 400, 400]);
  assert.equal(stunAtHit1, 0);
  assert.equal(stunAtHit3, 27);
  assert.equal(knockupAtHit3, 0.72);
  assert.equal(p2.hp, 2300 - 1200);
  assert.equal(p1.hp, 500 + 1200);
  assert.equal(p1.customBag.giantClawScale, 1.0, 'giantClawScale resets at tick 51');
});

test('abyss_claw lifesteal does not heal past maxHp', () => {
  const world = makeAbyssDuel(90);
  const p1 = world.getFighter('p1');
  p1.hp = 2250;

  world.step({ p1: { aimAngle: 0, cast: 'atk' } });
  for (let t = 2; t <= 5; t++) world.step({});
  assert.equal(p1.hp, 2300, 'lifesteal must clamp to maxHp');
});

test('abyss_claw passive onDealDamage fires via hook and emits claw_passive HEAL', () => {
  const world = makeAbyssDuel(300);
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p1.hp = 1500;

  world.step({ p1: { aimAngle: 0, cast: 's1' } }); // tick 1
  for (let t = 2; t <= 11; t++) world.step({});     // 10t dash to x=215
  assert.equal(p1.customBag.hasEmpoweredAtk, true);

  const healEvents = [];
  world.step({ p1: { aimAngle: 0, cast: 'atk' } }); // tick 12
  for (let t = 13; t <= 16; t++) {
    for (const ev of world.step({})) {
      if (ev.type === 'HEAL' && ev.id === 'p1') healEvents.push(ev);
    }
  }

  assert.equal(p2.hp, 2300 - 220);
  assert.equal(healEvents.length, 1);
  assert.equal(healEvents[0].source, 'claw_passive');
  assert.equal(healEvents[0].amount, 198);
  assert.equal(p1.hp, 1500 + 198);
});