import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { renderAbyssClaw } from '../src/game/heroes/abyss_claw.js';
import { renderTai, drawFireDragonHead } from '../src/game/heroes/tai.js';
import { renderHero } from '../src/game/heroes/index.js';

function mockCtx() {
  const calls = [];
  const track = (name) => (...args) => { calls.push([name, args]); };
  return {
    _calls: calls,
    save: track('save'), restore: track('restore'),
    translate: track('translate'), rotate: track('rotate'), scale: track('scale'),
    beginPath: track('beginPath'), closePath: track('closePath'),
    moveTo: track('moveTo'), lineTo: track('lineTo'),
    quadraticCurveTo: track('quadraticCurveTo'),
    arc: track('arc'), ellipse: track('ellipse'),
    fill: track('fill'), stroke: track('stroke'),
    fillRect: track('fillRect'), strokeRect: track('strokeRect'),
    roundRect: track('roundRect'),
    fillText: track('fillText'), strokeText: track('strokeText'),
    createRadialGradient: () => ({ addColorStop() {} }),
    drawImage: track('drawImage'),
    setTransform: track('setTransform'),
    clip: track('clip'), rect: track('rect'),
    globalCompositeOperation: 'source-over',
    globalAlpha: 1,
    fillStyle: '', strokeStyle: '',
    lineWidth: 1, shadowColor: '', shadowBlur: 0,
    lineCap: 'butt', font: '', textAlign: 'center',
  };
}

test('hero renderers and dispatcher are functions', () => {
  assert.equal(typeof renderAbyssClaw, 'function');
  assert.equal(typeof renderTai, 'function');
  assert.equal(typeof drawFireDragonHead, 'function');
  assert.equal(typeof renderHero, 'function');
});

test('hero renderers draw across all animStates', () => {
  const states = ['idle', 'move', 'atk', 'empAtk', 's1', 's2', 's3'];
  for (const state of states) {
    const ctx1 = mockCtx();
    renderAbyssClaw(ctx1, 96, state, 0.5, {
      facingAngle: 0, zHeight: 0, team: 'cyan',
      hand: 'right', clawsGlowing: state === 's1', giantClawScale: 1.0,
      ultStage: 'right', simTimeSec: 1.0,
    });
    assert.ok(ctx1._calls.length > 0, `abyss_claw ${state} drew nothing`);

    const ctx2 = mockCtx();
    renderTai(ctx2, 96, state, 0.5, {
      facingAngle: 0, zHeight: 0, team: 'crimson',
      hand: 'right', ultActive: state === 's3', ultDragonAngle: 0,
      simTimeSec: 1.0,
    });
    assert.ok(ctx2._calls.length > 0, `tai ${state} drew nothing`);
  }
});

test('renderHero dispatches heroId and falls back for unknown', () => {
  const ctx1 = mockCtx();
  renderHero(ctx1, 96, 'idle', 0.5, { heroId: 'tai', team: 'cyan', facingAngle: 0, simTimeSec: 1 });
  assert.ok(ctx1._calls.length > 0);

  const ctx2 = mockCtx();
  renderHero(ctx2, 96, 'idle', 0.5, { heroId: 'abyss_claw', team: 'crimson', facingAngle: 0, simTimeSec: 1 });
  assert.ok(ctx2._calls.length > 0);

  const ctx3 = mockCtx();
  renderHero(ctx3, 96, 'idle', 0.5, { heroId: 'unknown_hero_xyz', team: 'cyan', facingAngle: 0 });
  assert.ok(ctx3._calls.length > 0, 'unknown hero must still draw fallback');
});

test('src/game/heroes/** respects import boundary and timing rules', () => {
  const dir = path.resolve('src/game/heroes');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
  assert.ok(files.length >= 3, 'Expected abyss_claw.js, tai.js, index.js');

  for (const file of files) {
    const content = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.equal(/\bDate\.now\s*\(/.test(content), false, `${file} must not call Date.now()`);
    assert.equal(/\bperformance\.now\s*\(/.test(content), false, `${file} must not call performance.now()`);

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