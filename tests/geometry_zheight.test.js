import test from 'node:test';
import assert from 'node:assert/strict';
import {
  circlesOverlap,
  degToRad,
  hitTestGroundProjectile,
  hitTestSector,
  normalizeAngle,
} from '../src/logic/Geometry2D.js';
import { Z_GRAVITY_DECAY_PER_TICK } from '../src/logic/Constants.js';
import { World } from '../src/logic/World.js';

test('Geometry2D sector coreBypassDist=48 forgives point-blank hits even facing away', () => {
  const attacker = { x: 0, y: 0, facingAngle: Math.PI, radius: 26 };
  const closeTarget = { x: 30, y: 0, radius: 26, hp: 100, isDead: false };
  const farTarget = { x: 80, y: 0, radius: 26, hp: 100, isDead: false };

  assert.equal(hitTestSector(attacker, closeTarget, 135, degToRad(122)), true);
  assert.equal(hitTestSector(attacker, farTarget, 135, degToRad(122)), false);
  assert.equal(normalizeAngle(Math.PI * 3), Math.PI);
  assert.equal(circlesOverlap(0, 0, 10, 19, 0, 10), true);
  assert.equal(circlesOverlap(0, 0, 10, 21, 0, 10), false);
});

test('hitTestGroundProjectile evades when target.zHeight > 0.4', () => {
  const proj = { x: 0, y: 0, radius: 26 };
  const grounded = { x: 10, y: 0, radius: 26, zHeight: 0.4, hp: 100, isDead: false };
  const leaping = { x: 10, y: 0, radius: 26, zHeight: 0.41, hp: 100, isDead: false };

  assert.equal(hitTestGroundProjectile(proj, grounded), true);
  assert.equal(hitTestGroundProjectile(proj, leaping), false);
});

test('abyss_claw S2 leap clears Tai S2 ground projectile while grounded fighter gets hit', () => {
  // Grounded control run: Tai moves while casting S2 so stationaryZone=false (no DoT field)
  const groundedWorld = new World({
    seed: 1,
    fighters: [
      { id: 'tai', heroId: 'tai', team: 'cyan', x: -120, y: 0, facingAngle: 0 },
      { id: 'claw', heroId: 'abyss_claw', team: 'crimson', x: 60, y: 0, facingAngle: Math.PI },
    ],
  });
  groundedWorld.step({ tai: { moveX: 1, aimAngle: 0, cast: 's2' } });
  for (let i = 0; i < 30; i++) groundedWorld.step({});
  assert.equal(groundedWorld.getFighter('claw').hp, 2400 - 330);

  // Leaping evasion run: claw casts S2 right as projectile approaches
  const leapWorld = new World({
    seed: 1,
    fighters: [
      { id: 'tai', heroId: 'tai', team: 'cyan', x: -120, y: 0, facingAngle: 0 },
      { id: 'claw', heroId: 'abyss_claw', team: 'crimson', x: 60, y: 0, facingAngle: Math.PI },
    ],
  });
  leapWorld.step({ tai: { aimAngle: 0, cast: 's2' } });
  for (let t = 2; t <= 8; t++) leapWorld.step({});
  leapWorld.step({ claw: { aimAngle: Math.PI, cast: 's2' } });
  let observedAirborne = false;
  for (let t = 10; t <= 20; t++) {
    leapWorld.step({});
    if (leapWorld.getFighter('claw').zHeight > 0.4) observedAirborne = true;
  }
  assert.equal(observedAirborne, true);
  assert.equal(leapWorld.getFighter('claw').hp, 2400, 'leaping claw must evade ground projectile');
});

test('zHeight decays at 0.0317 per tick after knockup when not dashing', () => {
  const world = new World({ seed: 2 });
  const p1 = world.getFighter('p1');
  p1.zHeight = 0.72;
  world.step({});
  assert.ok(Math.abs(p1.zHeight - (0.72 - Z_GRAVITY_DECAY_PER_TICK)) < 1e-9);
});