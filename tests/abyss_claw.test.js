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

test('abyss_claw basic ATK deals 240 dmg at tick +4 with 20-tick cooldown and alternating hands', () => {
  const world = makeAbyssDuel(90);
  world.step({ p1: { aimAngle: 0, cast: 'atk' } }); // tick 1
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  assert.equal(p1.cooldowns.atk, 20);
  assert.equal(p1.customBag.atkHand, 'left');

  for (let t = 2; t <= 4; t++) world.step({});
  assert.equal(p2.hp, 2400, 'should not hit before windup completes');

  world.step({}); // tick 5 (1 + 4)
  assert.equal(p2.hp, 2400 - 240);

  for (let t = 6; t <= 20; t++) world.step({});
  assert.equal(p1.cooldowns.atk, 1);
  world.step({ p1: { aimAngle: 0, cast: 'atk' } }); // tick 21: cd drops to 0, re-casts
  assert.equal(p1.cooldowns.atk, 20);
  assert.equal(p1.customBag.atkHand, 'right');
});

test('abyss_claw S1 dashes 215px over 10 ticks, resets ATK cd, and empowers ATK for 390 + 120t mark', () => {
  const world = makeAbyssDuel(300);
  world.step({ p1: { aimAngle: 0, cast: 'atk' } }); // tick 1 -> atk cd = 20
  world.step({ p1: { aimAngle: 0, cast: 's1' } });  // tick 2 -> resets atk cd, grants claw_glow 270t

  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  assert.equal(p1.cooldowns.s1, 216);
  assert.equal(p1.cooldowns.atk, 0);
  assert.equal(p1.customBag.hasEmpoweredAtk, true);

  for (let t = 3; t <= 12; t++) world.step({}); // 10 ticks of dash
  assert.equal(p1.dash, null);
  assert.ok(Math.abs(p1.x - 215) < 1e-6);
  assert.equal(p1.zHeight, 0);

  world.step({ p1: { aimAngle: 0, cast: 'atk' } }); // tick 13: empowered atk
  assert.equal(p1.customBag.hasEmpoweredAtk, false);
  for (let t = 14; t <= 17; t++) world.step({}); // +4 windup -> tick 17
  assert.equal(p2.hp, 2400 - 390);
  assert.equal(p2.status.fluorescentMarkTicks, 120);
});

test('abyss_claw S2 leaps with 0.75 zHeight and hits 165/165/220 at ticks 11/18/25', () => {
  const world = makeAbyssDuel(200);
  world.step({ p1: { aimAngle: 0, cast: 's2' } }); // tick 1
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  assert.equal(p1.cooldowns.s2, 312);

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
  assert.deepEqual(damages, [165, 165, 220]);
  assert.equal(p2.hp, 2400 - 550);
});

test('abyss_claw S3 matches Decision D1: 280/310/460 at ticks 14/26/39, stun 27t & knockup 0.72 on hit 3', () => {
  const world = makeAbyssDuel(220);
  world.step({ p1: { aimAngle: 0, cast: 's3' } }); // tick 1
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  assert.equal(p1.cooldowns.s3, 510);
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
  assert.deepEqual(damages, [280, 310, 460]);
  assert.equal(stunAtHit1, 0, 'hit 1 must NOT stun under D1');
  assert.equal(stunAtHit3, 27, 'hit 3 must apply 27-tick stun under D1');
  assert.equal(knockupAtHit3, 0.72, 'hit 3 must apply 0.72 knockupZ under D1');
  assert.equal(p2.hp, 2400 - 1050);
  assert.equal(p1.customBag.giantClawScale, 1.0, 'giantClawScale resets at tick 51');
});