import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/logic/World.js';
import { applyBuff, applyHeal } from '../src/logic/BuffSystem.js';
import { resolveDamage } from '../src/logic/DamagePipeline.js';
import { BotController } from '../src/logic/BotController.js';
import { getHeroDef } from '../src/logic/roster/index.js';
import {
  USE_ACCELERATION,
  USE_BODY_COLLISION,
  USE_FRAME_DAMAGE,
  USE_ANGLE_DAMAGE,
} from '../src/logic/FeatureFlags.js';

function setup() {
  return new World({
    seed: 1,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: 100, y: 0, facingAngle: Math.PI },
    ],
  });
}

// ---- Acceleration (2 tests) ----

test('acceleration: fighter ramps velocity over multiple ticks (no instant snap)', () => {
  if (!USE_ACCELERATION) return;
  const world = setup();
  const p1 = world.getFighter('p1');
  world.step({ p1: { moveX: 1, moveY: 0 } });
  const vxAfter1 = p1.vx;
  world.step({ p1: { moveX: 1, moveY: 0 } });
  const vxAfter2 = p1.vx;
  assert.ok(vxAfter2 > vxAfter1, 'velocity should increase over ticks');
  assert.ok(vxAfter1 < p1.moveSpeed, 'first tick velocity should be less than max');
});

test('acceleration: friction decelerates when no input', () => {
  if (!USE_ACCELERATION) return;
  const world = setup();
  const p1 = world.getFighter('p1');
  for (let i = 0; i < 10; i++) world.step({ p1: { moveX: 1, moveY: 0 } });
  const vxMax = p1.vx;
  assert.ok(vxMax > 0, 'fighter has velocity');
  for (let i = 0; i < 10; i++) world.step({});
  assert.ok(p1.vx < vxMax, 'velocity decays with friction');
});

// ---- Body collision (2 tests) ----

test('body collision: fighters cannot overlap', () => {
  if (!USE_BODY_COLLISION) return;
  const world = new World({
    seed: 2,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: 30, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  const distBefore = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  world.step({});
  const distAfter = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  assert.ok(distAfter >= p1.radius + p2.radius, 'fighters separated to min distance');
  assert.ok(distAfter >= distBefore, 'distance increased or same');
});

test('body collision: symmetric push (both fighters move apart)', () => {
  if (!USE_BODY_COLLISION) return;
  const world = new World({
    seed: 3,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: -10, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: 10, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  world.step({});
  assert.ok(p1.x < -10, 'p1 pushed left');
  assert.ok(p2.x > 10, 'p2 pushed right');
});

// ---- Frame + angle damage (2 tests) ----

test('frame damage: frameMultiplier scales damage', () => {
  if (!USE_FRAME_DAMAGE) return;
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  resolveDamage(world, p1, p2, 100, { frameMultiplier: 0.5 });
  assert.equal(p2.hp, 450, 'damage scaled by 0.5');
});

test('angle damage: angleMultiplier scales damage', () => {
  if (!USE_ANGLE_DAMAGE) return;
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  resolveDamage(world, p1, p2, 100, { angleMultiplier: 0.7 });
  assert.equal(p2.hp, 430, 'damage scaled by 0.7');
});

// ---- True damage + shield pass (3 tests) ----

test('trueDamage: bypasses defence stat', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  p2.physicalDef = 100;
  resolveDamage(world, p1, p2, 100, { damageType: 'physical' });
  assert.equal(p2.hp, 450, 'normal physical reduced by defence');
  p2.hp = 500;
  resolveDamage(world, p1, p2, 100, { damageType: 'physical', trueDamage: true });
  assert.equal(p2.hp, 400, 'true damage bypassed defence');
});

test('shieldPassPercentage: 100% bypasses shield', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  applyBuff(p2, { id: 'shield', durationTicks: 60, shield: 200 }, world);
  resolveDamage(world, p1, p2, 100, { shieldPassPercentage: 100 });
  assert.equal(p2.hp, 400, 'HP took full 100 damage');
  assert.equal(p2.shield, 200, 'shield untouched (bypassed)');
});

test('shieldPassPercentage: default 0 (normal shield absorption)', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  applyBuff(p2, { id: 'shield', durationTicks: 60, shield: 200 }, world);
  resolveDamage(world, p1, p2, 100);
  assert.equal(p2.hp, 500, 'HP untouched (shield absorbed)');
  assert.equal(p2.shield, 100, 'shield drained by 100');
});

// ---- applyHeal + healMult (3 tests) ----

test('applyHeal: increases hp capped at maxHp', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  p1.hp = 100;
  const healed = applyHeal(world, p1, 5000, { source: 'test' });
  assert.equal(healed, p1.maxHp - 100, 'capped at maxHp');
  assert.equal(p1.hp, p1.maxHp);
});

test('healMult: reduces heal amount (Grievous Wounds)', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  p1.hp = 100;
  applyBuff(p1, { id: 'gw', durationTicks: 60, healMult: 0.4 }, world);
  assert.equal(p1.healMult, 0.4);
  const healed = applyHeal(world, p1, 100, { source: 'test' });
  assert.equal(healed, 40, 'heal reduced by 60%');
});

test('healMult: 0 blocks all healing', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  p1.hp = 100;
  applyBuff(p1, { id: 'noheal', durationTicks: 60, healMult: 0 }, world);
  const healed = applyHeal(world, p1, 100, { source: 'test' });
  assert.equal(healed, 0);
  assert.equal(p1.hp, 100);
});

// ---- New debuffs (4 tests) ----

test('Disarm: blocks basic attack only, skills still work', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  p1.status.disarmTicks = 20;
  p1.status.disarmAppliedTick = world.tick;
  const cdBefore = p1.cooldowns.atk;
  world.step({ p1: { cast: 'atk' } });
  assert.equal(p1.cooldowns.atk, cdBefore, 'ATK cooldown not set (disarmed)');
  world.step({ p1: { cast: 's1' } });
  assert.ok(p1.cooldowns.s1 > 0, 'S1 cast succeeded while disarmed');
});

test('Grounded: cancels dash', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  p1.status.groundedTicks = 20;
  p1.status.groundedAppliedTick = world.tick;
  p1.dash = {
    startX: 0,
    startY: 0,
    destX: 100,
    destY: 0,
    elapsedTicks: 0,
    durationTicks: 10,
    arcZ: 0,
    afterimageTicks: 0,
  };
  world.step({});
  assert.equal(p1.dash, null, 'dash cancelled by grounded');
});

test('Untargetable: prevents all damage', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  p2.status.untargetableTicks = 20;
  p2.status.untargetableAppliedTick = world.tick;
  const result = resolveDamage(world, p1, p2, 100);
  assert.equal(result.applied, false, 'damage not applied to untargetable');
  assert.equal(p2.hp, 500, 'HP unchanged');
});

test('Vulnerable: increases damage taken', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 500;
  applyBuff(p2, { id: 'vuln', durationTicks: 60, vulnerable: 0.5 }, world);
  assert.equal(p2.vulnerable, 0.5);
  resolveDamage(world, p1, p2, 100);
  assert.equal(p2.hp, 350, 'damage increased by vulnerable multiplier');
});

// ---- Passive hooks (3 tests) ----

test('passive hooks: onDealDamage called safely when hero has no passive', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  assert.equal(getHeroDef(p1.heroId)?.passive, undefined, 'T7.5 hero has no passive yet');
  p2.hp = 500;
  resolveDamage(world, p1, p2, 100);
  assert.equal(p2.hp, 400, 'no crash with passive-less attacker/target');
});

test('passive hooks: onTick called safely with passive-less heroes', () => {
  const world = setup();
  world.step({});
  world.step({});
  assert.ok(true, 'no crash with passive-less heroes');
});

test('passive hooks: onKill/onDeath safe when victim dies', () => {
  const world = setup();
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 10;
  resolveDamage(world, p1, p2, 100);
  assert.equal(p2.isDead, true);
});

// ---- Bot difficulty (2 tests) ----

test('BotController: difficulty param sets reaction time', () => {
  const casual = new BotController({ difficulty: 'casual' });
  const normal = new BotController({ difficulty: 'normal' });
  const hard = new BotController({ difficulty: 'hard' });
  assert.equal(casual.reactionMaxTicks, 20);
  assert.equal(normal.reactionMaxTicks, 12);
  assert.equal(hard.reactionMaxTicks, 6);
});

test('BotController: default reaction unchanged (backwards compat)', () => {
  const bot = new BotController();
  assert.equal(bot.reactionMaxTicks, 4, 'default must stay 4 for existing tests');
});