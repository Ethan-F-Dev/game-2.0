import test from 'node:test';
import assert from 'node:assert/strict';
import { InputState } from '../src/ui/InputState.js';
import {
  MODES,
  VALID_MODES,
  computeArenaRotation,
  computeHpBarDirections,
  computeSpawnPositions,
  computeControlLayout,
  isDualMode,
} from '../src/ui/LayoutManager.js';

test('InputState: setMovement normalizes non-zero vectors', () => {
  const s = new InputState();
  s.setMovement(3, 4);
  assert.ok(Math.abs(s.moveX - 0.6) < 1e-6);
  assert.ok(Math.abs(s.moveY - 0.8) < 1e-6);
});

test('InputState: setMovement clears sub-threshold input', () => {
  const s = new InputState();
  s.setMovement(0.03, 0.02);
  assert.equal(s.moveX, 0);
  assert.equal(s.moveY, 0);
});

test('InputState: queueCast + consume returns cast once', () => {
  const s = new InputState();
  s.setMovement(1, 0);
  s.queueCast('atk');
  const first = s.consume();
  assert.equal(first.cast, 'atk');
  assert.equal(first.moveX, 1);
  const second = s.consume();
  assert.equal(second.cast, null);
  assert.equal(second.moveX, 1); // movement persists
});

test('InputState: only valid cast slots accepted', () => {
  const s = new InputState();
  s.queueCast('invalid');
  assert.equal(s.consume().cast, null);
  s.queueCast('s3');
  assert.equal(s.consume().cast, 's3');
});

test('InputState: multiple queueCast in same tick — last one wins', () => {
  const s = new InputState();
  s.queueCast('atk');
  s.queueCast('s2');
  assert.equal(s.consume().cast, 's2');
});

test('InputState: reset clears everything', () => {
  const s = new InputState();
  s.setMovement(1, 1);
  s.queueCast('s1');
  s.reset();
  const out = s.consume();
  assert.equal(out.moveX, 0);
  assert.equal(out.moveY, 0);
  assert.equal(out.cast, null);
});

test('LayoutManager: VALID_MODES contains bot_1v1 and dual_180', () => {
  assert.equal(VALID_MODES.length, 2);
  assert.ok(VALID_MODES.includes(MODES.BOT_1V1));
  assert.ok(VALID_MODES.includes(MODES.DUAL_180));
});

test('LayoutManager: computeHpBarDirections for BOT_1V1', () => {
  assert.deepEqual(computeHpBarDirections(MODES.BOT_1V1), { p1: 'up', p2: 'up' });
});

test('LayoutManager: computeHpBarDirections for DUAL_180', () => {
  assert.deepEqual(computeHpBarDirections(MODES.DUAL_180), { p1: 'right', p2: 'left' });
});

test('LayoutManager: computeArenaRotation returns -90 for DUAL_180 and 0 for BOT_1V1', () => {
  assert.equal(computeArenaRotation(MODES.BOT_1V1), 0);
  assert.equal(computeArenaRotation(MODES.DUAL_180), -90);
});

test('LayoutManager: computeSpawnPositions returns left/right arena positions', () => {
  for (const mode of VALID_MODES) {
    const sp = computeSpawnPositions(mode);
    assert.equal(sp.p1.x, -240);
    assert.equal(sp.p2.x, 240);
    assert.equal(sp.p1.facingAngle, 0);
    assert.equal(sp.p2.facingAngle, Math.PI);
  }
});

test('LayoutManager: computeControlLayout p2 null for bot_1v1', () => {
  const l = computeControlLayout(MODES.BOT_1V1);
  assert.notEqual(l.p1, null);
  assert.equal(l.p2, null);
});

test('LayoutManager: computeControlLayout p2 present for dual_180', () => {
  const l = computeControlLayout(MODES.DUAL_180);
  assert.notEqual(l.p1, null);
  assert.notEqual(l.p2, null);
  assert.equal(l.p1.visible, true);
  assert.equal(l.p2.visible, true);
});

test('LayoutManager: isDualMode', () => {
  assert.equal(isDualMode(MODES.BOT_1V1), false);
  assert.equal(isDualMode(MODES.DUAL_180), true);
});

test('src/ui/** respects import boundary (only Constants.js from logic)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const dir = path.resolve('src/ui');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js'));
  assert.ok(files.length >= 3, 'Expected InputState, LayoutManager, TouchControls, ModeSelector in src/ui/');

  for (const file of files) {
    const content = fs.readFileSync(path.join(dir, file), 'utf8');
    const importMatches = content.matchAll(/from\s+['"]([^'"]+)['"]/g);
    for (const m of importMatches) {
      const spec = m[1];
      if (spec.includes('/logic/')) {
        assert.ok(
          spec.endsWith('/logic/Constants.js'),
          `${file} imported disallowed logic module: ${spec}`
        );
      }
    }
  }
});