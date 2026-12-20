import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { World } from '../src/logic/World.js';
import { applyBuff } from '../src/logic/BuffSystem.js';
import { resolveDamage } from '../src/logic/DamagePipeline.js';
import { ARENA_MAX_X, ARENA_MAX_Y, ARENA_MIN_X, ARENA_MIN_Y } from '../src/logic/Constants.js';

function walkJsFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkJsFiles(full));
    else if (entry.name.endsWith('.js')) results.push(full);
  }
  return results;
}

test('5-stage DamagePipeline applies mitigation then shield absorption before HP and triggers KO cleanly', () => {
  const world = new World({ seed: 3 });
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  p2.hp = 100;
  applyBuff(p2, { id: 'test_mit', durationTicks: 60, damageMitigation: 0.25 }, world);
  applyBuff(p2, { id: 'test_shield', durationTicks: 60, shield: 100 }, world);

  const res1 = resolveDamage(world, p1, p2, 200, { skill: 'test' });
  assert.equal(res1.absorbed, 100);
  assert.equal(res1.finalDamage, 50);
  assert.equal(p2.shield, 0);
  assert.equal(p2.hp, 50);
  assert.equal(res1.killed, false);

  const res2 = resolveDamage(world, p1, p2, 100, { skill: 'test_ko' });
  assert.equal(res2.killed, true);
  assert.equal(p2.isDead, true);
  assert.equal(p2.hp, 0);
});

test('Mode1v1 ends on KO and transitions to OVERTIME at tick 5400', () => {
  const koWorld = new World({ seed: 4 });
  resolveDamage(koWorld, koWorld.getFighter('p1'), koWorld.getFighter('p2'), 9999);
  koWorld.step({});
  assert.equal(koWorld.matchState.phase, 'FINISHED');
  assert.equal(koWorld.matchState.winnerId, 'p1');

  const otWorld = new World({ seed: 5, modeOptions: { roundDurationTicks: 10, overtimeMaxTicks: 5 } });
  for (let i = 0; i < 10; i++) otWorld.step({});
  assert.equal(otWorld.matchState.phase, 'OVERTIME');
  otWorld.getFighter('p2').hp -= 100;
  for (let i = 0; i < 5; i++) otWorld.step({});
  assert.equal(otWorld.matchState.phase, 'FINISHED');
  assert.equal(otWorld.matchState.winnerTeam, 'cyan');
});

test('Mode2v2 wins only when entire enemy team is eliminated', () => {
  const world = new World({
    seed: 6,
    mode: '2v2',
    fighters: [
      { id: 'c1', heroId: 'tai', team: 'cyan', x: -200, y: -100, facingAngle: 0 },
      { id: 'c2', heroId: 'abyss_claw', team: 'cyan', x: -200, y: 100, facingAngle: 0 },
      { id: 'r1', heroId: 'tai', team: 'crimson', x: 200, y: -100, facingAngle: Math.PI },
      { id: 'r2', heroId: 'abyss_claw', team: 'crimson', x: 200, y: 100, facingAngle: Math.PI },
    ],
  });
  resolveDamage(world, world.getFighter('c1'), world.getFighter('r1'), 9999);
  world.step({});
  assert.equal(world.matchState.phase, 'ACTIVE');

  resolveDamage(world, world.getFighter('c2'), world.getFighter('r2'), 9999);
  world.step({});
  assert.equal(world.matchState.phase, 'FINISHED');
  assert.equal(world.matchState.winnerTeam, 'cyan');
  assert.equal(world.matchState.reason, 'TEAM_ELIMINATION');
});

test('Arena clamps fighters strictly inside 1280x720 centered at (0, 0)', () => {
  const world = new World({
    seed: 8,
    fighters: [
      { id: 'p1', heroId: 'abyss_claw', team: 'cyan', x: 600, y: 330, facingAngle: 0 },
      { id: 'p2', heroId: 'tai', team: 'crimson', x: -600, y: -330, facingAngle: Math.PI },
    ],
  });
  for (let t = 0; t < 40; t++) {
    world.step({
      p1: { moveX: 1, moveY: 1 },
      p2: { moveX: -1, moveY: -1 },
    });
  }
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  assert.ok(p1.x <= ARENA_MAX_X && p1.y <= ARENA_MAX_Y);
  assert.ok(p2.x >= ARENA_MIN_X && p2.y >= ARENA_MIN_Y);
});

test('Hard Rules static audit: <=250 lines/file, zero forbidden APIs, deterministic eventKeys', () => {
  const logicDir = path.resolve('src/logic');
  const files = walkJsFiles(logicDir);
  assert.ok(files.length >= 10);

  const forbidden = [
    /src\/game/,
    /src\/ui/,
    /\bdocument\b/,
    /\bwindow\b/,
    /\bcanvas\b/i,
    /\bctx\b/,
    /Math\.random/,
    /Date\.now/,
    /performance\.now/,
    /requestAnimationFrame/,
    /setTimeout/,
    /setInterval/,
    /\bWORLD_W\b/,
    /\bWORLD_H\b/,
  ];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n').length;
    assert.ok(lines <= 250, `${file} exceeds 250 lines (${lines})`);
    for (const pattern of forbidden) {
      assert.equal(pattern.test(content), false, `Forbidden pattern ${pattern} found in ${file}`);
    }
  }

  const world = new World({ seed: 99 });
  const keyPattern = /^\d+:[A-Z0-9_]+:[A-Za-z0-9_-]+$/;
  const events = world.step({ p1: { cast: 's3' }, p2: { cast: 's1' } });
  assert.ok(events.length > 0);
  for (const ev of events) {
    assert.match(ev.eventKey, keyPattern);
  }

  for (const reserved of ['type', 'eventKey', 'tick', 'id']) {
    assert.throws(() => world.emitEvent('TEST_EVENT', 'p1', { [reserved]: 'bad' }));
  }
});