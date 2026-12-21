import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ARENA_MAX_X,
  ARENA_MAX_Y,
  ARENA_MIN_X,
  ARENA_MIN_Y,
  STATUS_RESPAWN_TICKS,
  TICK_RATE_HZ,
} from '../src/logic/Constants.js';
import { World } from '../src/logic/World.js';
import { BotController } from '../src/logic/BotController.js';
import { getHeroDef, listHeroIds } from '../src/logic/roster/index.js';

function createEndlessDuelMode() {
  const koTickById = new Map();
  return {
    kos: 0,
    evaluate(world) {
      for (const f of world.fighters) {
        if (f.isDead) {
          if (!koTickById.has(f.id)) {
            koTickById.set(f.id, world.tick);
            this.kos += 1;
          } else if (world.tick - koTickById.get(f.id) >= STATUS_RESPAWN_TICKS) {
            koTickById.delete(f.id);
            const hero = getHeroDef(f.heroId);
            f.isDead = false;
            f.hp = f.maxHp;
            f.shield = 0;
            f.x = f.team === 'cyan' ? -240 : 240;
            f.y = 0;
            f.facingAngle = f.team === 'cyan' ? 0 : Math.PI;
            f.zHeight = 0;
            f.dash = null;
            f.buffs = [];
            f.scheduledActions = [];
            f.cooldowns = { atk: 0, s1: 0, s2: 0, s3: 0 };
            f.status.stunTicks = 0;
            f.status.koTicks = 0;
            f.status.respawnTicks = 0;
            f.anim.state = 'idle';
            f.anim.ticks = 0;
            f.customBag = hero.createCustomBag();
            f.statsDirty = true;
          }
        } else {
          koTickById.delete(f.id);
        }
      }
    },
  };
}

function runHeadless3MinMatch(seed) {
  const mode = createEndlessDuelMode();
  const world = new World({
    seed,
    mode,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: -240, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: 240, y: 0, facingAngle: Math.PI },
    ],
  });
  const bot = new BotController();
  const totalTicks = 3 * 60 * TICK_RATE_HZ; // 10,800 ticks
  const castsByFighter = { p1: new Set(), p2: new Set() };
  const eventKeys = [];
  let hits = 0;

  for (let t = 0; t < totalTicks; t++) {
    const inputs = bot.decideAll(world, ['p1', 'p2']);
    const events = world.step(inputs);

    for (const f of world.fighters) {
      assert.ok(Number.isFinite(f.x) && Number.isFinite(f.y), `non-finite coords at tick ${world.tick}`);
      assert.ok(f.x >= ARENA_MIN_X && f.x <= ARENA_MAX_X, `x out of bounds at tick ${world.tick}: ${f.x}`);
      assert.ok(f.y >= ARENA_MIN_Y && f.y <= ARENA_MAX_Y, `y out of bounds at tick ${world.tick}: ${f.y}`);
    }

    for (const ev of events) {
      eventKeys.push(ev.eventKey);
      if (ev.type === 'HIT') hits += 1;
      if (ev.type.startsWith('CAST_') && castsByFighter[ev.id]) {
        castsByFighter[ev.id].add(ev.type);
      }
    }
  }

  return {
    finalState: world.saveState(),
    botState: bot.saveState(),
    eventKeys,
    castsByFighter,
    hits,
    kos: mode.kos,
  };
}

test('all roster heroes declare complete ai metadata for atk, s1, s2, s3', () => {
  for (const heroId of listHeroIds()) {
    const hero = getHeroDef(heroId);
    assert.ok(hero.skills, `${heroId} must define skills`);
    for (const slot of ['atk', 's1', 's2', 's3']) {
      const skill = hero.skills[slot];
      assert.ok(skill && skill.ai, `${heroId}.${slot} must define ai metadata`);
      assert.equal(typeof skill.ai.intent, 'string', `${heroId}.${slot}.ai.intent must be string`);
      assert.ok(
        typeof skill.ai.range === 'number' || typeof skill.ai.maxRange === 'number',
        `${heroId}.${slot}.ai must define numeric range or maxRange`
      );
    }
  }
});

test('Hard Rules 1, 7, 10: BotController has no heroId branching, no banned APIs, and all T2 logic files <= 250 lines', () => {
  const botSrc = fs.readFileSync(new URL('../src/logic/BotController.js', import.meta.url), 'utf8');
  assert.ok(!/heroId\s*[!=]==/.test(botSrc), 'BotController must not branch on heroId');
  assert.ok(!/switch\s*\([^)]*heroId/.test(botSrc), 'BotController must not switch on heroId');
  assert.ok(!/['"](abyss_claw|tai)['"]/.test(botSrc), 'BotController must not reference hero names');

  const banned = [
    'Math.random',
    'Date.now',
    'performance.now',
    'requestAnimationFrame',
    'setTimeout',
    'setInterval',
    'window',
    'document',
  ];
  for (const token of banned) {
    assert.ok(!botSrc.includes(token), `BotController must not use ${token}`);
  }

  for (const rel of ['../src/logic/BotController.js', '../src/logic/roster/abyssClaw.js', '../src/logic/roster/tai.js']) {
    const lines = fs.readFileSync(new URL(rel, import.meta.url), 'utf8').trimEnd().split('\n').length;
    assert.ok(lines <= 250, `${rel} exceeds 250-line hard limit (${lines} lines)`);
  }
});

test('BotController pilots an arbitrary synthetic hero purely from declarative ai metadata', () => {
  const syntheticHero = {
    id: 'synthetic_test_hero',
    skills: {
      atk: { cooldownTicks: 20, ai: { intent: 'MELEE_POKE', range: 100, priority: 20 } },
      s1: { cooldownTicks: 120, ai: { intent: 'GAP_CLOSE', minRange: 180, maxRange: 380, priority: 70 } },
      s2: { cooldownTicks: 180, ai: { intent: 'SKILLSHOT', minRange: 120, maxRange: 500, projectileSpeed: 10, preferStationary: true, priority: 85 } },
      s3: { cooldownTicks: 300, ai: { intent: 'EXECUTE_ULT', maxRange: 300, minHpRatioToCast: 0.5, priority: 100 } },
    },
  };

  const bot = new BotController({
    reactionMaxTicks: 0,
    getHeroDef: () => syntheticHero,
  });

  const world = new World({
    seed: 42,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: 250, y: 0, facingAngle: Math.PI },
    ],
  });

  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');

  // 1. Enemy full HP at dist 250 -> s3 gated (>0.50), s2 (SKILLSHOT, prio 85) wins and stops movement
  const out1 = bot.decide(world, p1);
  assert.equal(out1.cast, 's2');
  assert.equal(out1.moveX, 0);
  assert.equal(out1.moveY, 0);

  // 2. s2 on cooldown, enemy still full HP at dist 250 -> GAP_CLOSE (s1) selected
  p1.cooldowns.s2 = 100;
  world.tick = 10;
  const out2 = bot.decide(world, p1);
  assert.equal(out2.cast, 's1');

  // 3. Enemy drops to 40% HP at dist 250 -> EXECUTE_ULT (s3) triggers
  p2.hp = Math.floor(p2.maxHp * 0.4);
  world.tick = 20;
  const out3 = bot.decide(world, p1);
  assert.equal(out3.cast, 's3');

  // 4. Close range (80px), enemy full HP, s2/s3 unavailable -> MELEE_POKE (atk)
  p2.x = 80;
  p2.hp = p2.maxHp;
  p1.cooldowns.s1 = 0; // minRange 180 excludes s1 at 80px
  p1.cooldowns.s2 = 100;
  world.tick = 30;
  const out4 = bot.decide(world, p1);
  assert.equal(out4.cast, 'atk');
});

test('BotController evades enemy zones and incoming projectiles', () => {
  const world = new World({
    seed: 7,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: 0, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: 500, y: 0, facingAngle: Math.PI },
    ],
  });
  const p1 = world.getFighter('p1');
  p1.cooldowns = { atk: 20, s1: 200, s2: 200, s3: 400 };
  const bot = new BotController({ reactionMaxTicks: 0 });

  // Enemy zone centered slightly to the right -> bot pushes away to the left
  world.spawnZone({
    type: 'magma_abyss',
    ownerId: 'p2',
    team: 'crimson',
    x: 40,
    y: 0,
    radius: 165,
    lifeTicks: 100,
    tickTimerTicks: 10,
    tickIntervalTicks: 25,
    tickDamage: 68,
    pullSpeedPerTick: 0,
    pullStopDist: 0,
  });
  const outZone = bot.decide(world, p1);
  assert.ok(outZone.moveX < 0, `expected bot to move away from enemy zone, got moveX=${outZone.moveX}`);

  // Incoming projectile heading straight along -X -> bot sidesteps laterally (|moveY| > 0)
  world.zones = [];
  world.spawnProjectile({
    type: 'fire_dragon_head',
    ownerId: 'p2',
    team: 'crimson',
    x: 120,
    y: 0,
    vx: -10,
    vy: 0,
    angle: Math.PI,
    radius: 26,
    damage: 330,
    lifeTicks: 40,
  });
  world.tick = 5;
  const outProj = bot.decide(world, p1);
  assert.ok(Math.abs(outProj.moveY) > 0.3, `expected lateral dodge against projectile, got moveY=${outProj.moveY}`);
});

test('default Mode1v1 bot-vs-bot duel finishes decisively and deterministically', () => {
  const runDuel = (seed) => {
    const world = new World({ seed });
    const bot = new BotController();
    for (let t = 0; t < 7200 && world.matchState.phase !== 'FINISHED'; t++) {
      world.step(bot.decideAll(world, ['p1', 'p2']));
    }
    return world.saveState();
  };

  const a = runDuel(1337);
  const b = runDuel(1337);
  assert.equal(a.matchState.phase, 'FINISHED');
  assert.ok(a.matchState.winnerTeam === 'cyan' || a.matchState.winnerTeam === 'crimson');
  assert.deepEqual(a, b);
});

test('3-minute (10,800-tick) headless bot-vs-bot match is bit-for-bit deterministic and exercises all skills', () => {
  const runA = runHeadless3MinMatch(20260417);
  const runB = runHeadless3MinMatch(20260417);

  // Bit-for-bit determinism across all 10,800 ticks
  assert.deepEqual(runA.finalState, runB.finalState);
  assert.deepEqual(runA.botState, runB.botState);
  assert.deepEqual(runA.eventKeys, runB.eventKeys);

  // Active combat proof across both heroes
  assert.ok(runA.hits >= 30, `expected active combat hits, got ${runA.hits}`);
  assert.ok(runA.kos >= 2, `expected multiple KOs over 3 minutes, got ${runA.kos}`);

  for (const id of ['p1', 'p2']) {
    const casts = runA.castsByFighter[id];
    assert.ok(casts.has('CAST_ATK') || casts.has('CAST_EMP_ATK'), `${id} must cast atk`);
    assert.ok(casts.has('CAST_S1'), `${id} must cast s1`);
    assert.ok(casts.has('CAST_S2'), `${id} must cast s2`);
    assert.ok(casts.has('CAST_S3'), `${id} must cast s3`);
  }

  // Different seed diverges (proves world.rng() drives tactical variation)
  const runOtherSeed = runHeadless3MinMatch(99991);
  assert.notDeepEqual(runA.finalState, runOtherSeed.finalState);
});