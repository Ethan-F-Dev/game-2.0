import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { World } from '../src/logic/World.js';

function buildScriptedInputs(tick) {
  const p1 = { moveX: 0, moveY: 0 };
  const p2 = { moveX: 0, moveY: 0 };

  if (tick < 40) {
    p1.moveX = 1;
    p2.moveX = -1;
  } else if (tick === 40) {
    p1.aimAngle = 0;
    p1.cast = 's1';
    p2.aimAngle = Math.PI;
    p2.cast = 's1';
  } else if (tick === 42) {
    p2.aimAngle = Math.PI;
    p2.cast = 'atk';
  } else if (tick === 75) {
    p1.aimAngle = 0;
    p1.cast = 's2';
  } else if (tick === 78) {
    p2.aimAngle = Math.PI;
    p2.cast = 's2';
  } else if (tick === 150) {
    p1.aimAngle = 0;
    p1.cast = 's3';
    p2.aimAngle = Math.PI;
    p2.cast = 's3';
  } else if (tick % 30 === 0) {
    p1.cast = 'atk';
    p2.cast = 'atk';
  }
  return { p1, p2 };
}

test('two Worlds with identical seed and inputs produce bit-identical state and eventKeys', () => {
  const w1 = new World({ seed: 424242 });
  const w2 = new World({ seed: 424242 });
  const log1 = [];
  const log2 = [];

  for (let t = 1; t <= 400; t++) {
    const inp = buildScriptedInputs(t);
    log1.push(...w1.step(inp).map((e) => e.eventKey));
    log2.push(...w2.step(inp).map((e) => e.eventKey));
  }

  assert.deepEqual(w1.saveState(), w2.saveState());
  assert.deepEqual(log1, log2);
  assert.ok(log1.length > 20, 'expected combat events to be emitted');
});

test('saveState/loadState rollback resimulation matches uninterrupted timeline exactly', () => {
  const world = new World({ seed: 98765 });
  let snapshotTick120 = null;
  const eventsFirstRun = [];

  for (let t = 1; t <= 260; t++) {
    const ev = world.step(buildScriptedInputs(t));
    if (t === 120) snapshotTick120 = world.saveState();
    if (t > 120) eventsFirstRun.push(...ev);
  }
  const stateAt260First = world.saveState();

  world.loadState(snapshotTick120);
  const eventsSecondRun = [];
  for (let t = 121; t <= 260; t++) {
    eventsSecondRun.push(...world.step(buildScriptedInputs(t)));
  }
  const stateAt260Second = world.saveState();

  assert.deepEqual(stateAt260Second, stateAt260First);
  assert.deepEqual(eventsSecondRun, eventsFirstRun);
});

test('saveState and loadState execute well under the 0.2 ms rollback budget', () => {
  const world = new World({ seed: 7 });
  for (let t = 1; t <= 100; t++) world.step(buildScriptedInputs(t));

  // Warmup JIT
  for (let i = 0; i < 50; i++) {
    const s = world.saveState();
    world.loadState(s);
  }

  const iterations = 500;
  const t0 = performance.now();
  for (let i = 0; i < iterations; i++) {
    const snap = world.saveState();
    world.loadState(snap);
  }
  const avgMs = (performance.now() - t0) / iterations;
  assert.ok(avgMs < 0.2, `Expected saveState+loadState < 0.2 ms, got ${avgMs.toFixed(4)} ms`);
});