import test from 'node:test';
import assert from 'node:assert/strict';
import { PageManager } from '../src/ui/PageManager.js';
import {
  USE_CLOUD,
  USE_CRAZYGAMES,
  USE_LEADERBOARD,
  USE_STORY_MODE,
} from '../src/ui/FeatureFlags.js';
import { THEME } from '../src/ui/ThemeConfig.js';
import { BackgroundLoop } from '../src/demo/BackgroundLoop.js';

// ===== PageManager =====

test('PageManager: new instance has null current and empty history', () => {
  const pm = new PageManager();
  assert.equal(pm.current, null);
  assert.deepEqual(pm.history, []);
});

test('PageManager: register + has', () => {
  const pm = new PageManager();
  pm.register('foo', {});
  assert.equal(pm.has('foo'), true);
  assert.equal(pm.has('bar'), false);
});

test('PageManager: goTo unknown page throws', () => {
  const pm = new PageManager();
  assert.throws(() => pm.goTo('nope'), /unknown page/);
});

test('PageManager: goTo first page triggers onEnter, no history', () => {
  const pm = new PageManager();
  let entered = 0;
  pm.register('a', { onEnter: () => { entered += 1; } });
  pm.goTo('a');
  assert.equal(entered, 1);
  assert.equal(pm.current, 'a');
  assert.deepEqual(pm.history, []);
});

test('PageManager: goTo different page triggers exit + enter, pushes history', () => {
  const pm = new PageManager();
  let aEnter = 0, aExit = 0, bEnter = 0;
  pm.register('a', { onEnter: () => { aEnter += 1; }, onExit: () => { aExit += 1; } });
  pm.register('b', { onEnter: () => { bEnter += 1; } });
  pm.goTo('a');
  pm.goTo('b');
  assert.equal(aEnter, 1);
  assert.equal(aExit, 1);
  assert.equal(bEnter, 1);
  assert.equal(pm.current, 'b');
  assert.equal(pm.history.length, 1);
  assert.equal(pm.history[0].pageId, 'a');
});

test('PageManager: goTo same page is no-op', () => {
  const pm = new PageManager();
  let enterCount = 0, exitCount = 0;
  pm.register('a', { onEnter: () => { enterCount += 1; }, onExit: () => { exitCount += 1; } });
  pm.goTo('a');
  pm.goTo('a');
  assert.equal(enterCount, 1);
  assert.equal(exitCount, 0);
});

test('PageManager: back returns to previous page', () => {
  const pm = new PageManager();
  pm.register('a', {});
  pm.register('b', {});
  pm.goTo('a');
  pm.goTo('b');
  pm.back();
  assert.equal(pm.current, 'a');
  assert.equal(pm.history.length, 0);
});

test('PageManager: back on empty history is no-op', () => {
  const pm = new PageManager();
  pm.register('a', {});
  pm.goTo('a');
  pm.back();
  assert.equal(pm.current, 'a');
});

test('PageManager: goTo passes params to onEnter', () => {
  const pm = new PageManager();
  let received = null;
  pm.register('a', { onEnter: (p) => { received = p; } });
  pm.goTo('a', { foo: 'bar' });
  assert.deepEqual(received, { foo: 'bar' });
});

test('PageManager: back passes stored params to previous onEnter', () => {
  const pm = new PageManager();
  let aParams = null;
  pm.register('a', { onEnter: (p) => { aParams = p; } });
  pm.register('b', {});
  pm.goTo('a', { x: 1 });
  pm.goTo('b');
  pm.back();
  assert.deepEqual(aParams, { x: 1 });
});

test('PageManager: history returns a copy (mutation-safe)', () => {
  const pm = new PageManager();
  pm.register('a', {});
  pm.register('b', {});
  pm.goTo('a');
  pm.goTo('b');
  const h = pm.history;
  h.push({ pageId: 'fake' });
  assert.equal(pm.history.length, 1);
});

// ===== FeatureFlags =====

test('FeatureFlags: all exported flags are booleans', () => {
  assert.equal(typeof USE_CLOUD, 'boolean');
  assert.equal(typeof USE_CRAZYGAMES, 'boolean');
  assert.equal(typeof USE_LEADERBOARD, 'boolean');
  assert.equal(typeof USE_STORY_MODE, 'boolean');
});

// ===== ThemeConfig =====

test('ThemeConfig: has title, background, menu sections', () => {
  assert.ok(THEME.title);
  assert.ok(THEME.title.main);
  assert.ok(THEME.title.version);
  assert.ok(THEME.title.subtitle);
  assert.ok(THEME.background);
  assert.ok(THEME.menu);
  assert.ok(Array.isArray(THEME.menu.items));
});

test('ThemeConfig: menu items each have id, label, enabled', () => {
  for (const item of THEME.menu.items) {
    assert.equal(typeof item.id, 'string');
    assert.equal(typeof item.label, 'string');
    assert.equal(typeof item.enabled, 'boolean');
  }
});

test('ThemeConfig: exactly one disabled item (online placeholder)', () => {
  const disabled = THEME.menu.items.filter((i) => !i.enabled);
  assert.equal(disabled.length, 1);
  assert.equal(disabled[0].id, 'online');
});

// ===== BackgroundLoop =====

test('BackgroundLoop: creates World with two fighters', () => {
  const loop = new BackgroundLoop({ seed: 1, heroA: 'tai', heroB: 'abyss_claw' });
  assert.equal(loop.world.fighters.length, 2);
  assert.equal(loop.world.fighters[0].heroId, 'tai');
  assert.equal(loop.world.fighters[1].heroId, 'abyss_claw');
});

test('BackgroundLoop: step advances the world', () => {
  const loop = new BackgroundLoop({ seed: 1 });
  const tickBefore = loop.world.tick;
  loop.step();
  assert.equal(loop.world.tick, tickBefore + 1);
});

test('BackgroundLoop: restarts after match ends', () => {
  const loop = new BackgroundLoop({ seed: 1 });
  // Force match to finish
  loop.world.matchState.phase = 'FINISHED';
  let restarted = false;
  for (let i = 0; i < 70; i++) {
    loop.step();
    if (loop.world.tick <= 1 && loop.world.matchState.phase === 'ACTIVE') {
      restarted = true;
      break;
    }
  }
  assert.equal(restarted, true, 'loop must restart after 60-tick hold');
});