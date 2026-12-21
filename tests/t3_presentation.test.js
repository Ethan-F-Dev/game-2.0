// tests/t3_presentation.test.js — T3 Presentation Layer & Hard-Rule Tests

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { ViewportSync } from '../src/game/ViewportSync.js';
import { AnimationController, getSimTimeMs } from '../src/game/AnimationController.js';
import { VfxManager } from '../src/game/VfxManager.js';
import { BackgroundManager } from '../src/game/BackgroundManager.js';

const GAME_DIR = path.resolve('src/game');

test('Hard Rules 2 & 3: src/game/** imports only Constants.js from logic and never uses Date.now/performance.now', () => {
  const files = fs.readdirSync(GAME_DIR).filter((f) => f.endsWith('.js'));
  assert.ok(files.length >= 5, 'Expected T3 modules in src/game/');

  for (const file of files) {
    const content = fs.readFileSync(path.join(GAME_DIR, file), 'utf8');

    // No wall-clock timing in presentation
    assert.equal(/\bDate\.now\s*\(/.test(content), false, `${file} must not call Date.now()`);
    assert.equal(/\bperformance\.now\s*\(/.test(content), false, `${file} must not call performance.now()`);

    // Check every import from src/logic
    const importMatches = content.matchAll(/from\s+['"]([^'"]+)['"]/g);
    for (const m of importMatches) {
      const specifier = m[1];
      if (specifier.includes('/logic/')) {
        assert.ok(
          specifier.endsWith('/logic/Constants.js'),
          `${file} imported disallowed logic module: ${specifier}`
        );
      }
    }
  }
});

test('ViewportSync maps screen center and corners to [-640,640] x [-360,360] across aspect ratios', () => {
  globalThis.window = { devicePixelRatio: 2 };
  const mockCanvas = {
    width: 0,
    height: 0,
    getBoundingClientRect: () => ({ left: 100, top: 50, width: 1600, height: 720 }),
  };

  const vp = new ViewportSync(mockCanvas, 1280, 720);
  assert.equal(vp.scale, 1);
  assert.equal(vp.offsetX, 160);
  assert.equal(vp.offsetY, 0);

  // Exact center of letterboxed arena -> (0, 0)
  const center = vp.screenToWorld(100 + 800, 50 + 360);
  assert.ok(Math.abs(center.x) < 1e-6);
  assert.ok(Math.abs(center.y) < 1e-6);

  // Top-left of logical arena -> (-640, -360)
  const topLeft = vp.screenToWorld(100 + 160, 50);
  assert.ok(Math.abs(topLeft.x - -640) < 1e-6);
  assert.ok(Math.abs(topLeft.y - -360) < 1e-6);

  // Bottom-right of logical arena -> (640, 360)
  const bottomRight = vp.screenToWorld(100 + 160 + 1280, 50 + 720);
  assert.ok(Math.abs(bottomRight.x - 640) < 1e-6);
  assert.ok(Math.abs(bottomRight.y - 360) < 1e-6);
});

test('AnimationController derives deterministic phaseT strictly from simTimeMs', () => {
  const ctrl = new AnimationController();
  const simTimeMs = getSimTimeMs({ tick: 19 }); // half of 38-tick idle cycle
  const idlePose = ctrl.getPose(
    { heroId: 'tai', anim: { state: 'idle', ticks: 19, durationTicks: 38 } },
    simTimeMs
  );
  assert.ok(Math.abs(idlePose.phaseT - 0.5) < 1e-6);

  const atkPose = ctrl.getPose(
    { heroId: 'abyss_claw', anim: { state: 'atk', ticks: 10, durationTicks: 20 } },
    simTimeMs
  );
  assert.ok(Math.abs(atkPose.phaseT - 0.5) < 1e-6);
});

test('VfxManager deduplicates world.events[] via processedKeys and advances via simTimeMs', () => {
  const vfx = new VfxManager();
  const bg = new BackgroundManager();
  const events = [
    { eventKey: '10:DAMAGE:p2', tick: 10, type: 'DAMAGE', id: 'p2', x: 100, y: 0, damage: 240 },
    { eventKey: '10:SINGLE_CLAW:p1', tick: 10, type: 'SINGLE_CLAW', id: 'p1', x: 50, y: 0, angle: 0 },
  ];

  vfx.consumeEvents(events, 166.6667, bg);
  const initialPopups = vfx.popups.length;
  const initialEffects = vfx.effects.length;
  const initialParticles = vfx.particles.length;

  assert.equal(initialPopups, 1);
  assert.equal(initialEffects, 1);
  assert.ok(initialParticles > 0);

  // Re-feeding the exact same events must produce zero duplicates
  vfx.consumeEvents(events, 166.6667, bg);
  assert.equal(vfx.popups.length, initialPopups);
  assert.equal(vfx.effects.length, initialEffects);
  assert.equal(vfx.particles.length, initialParticles);

  // Advancing simTimeMs by 2000ms expires all ephemeral VFX cleanly
  vfx.update(166.6667);
  vfx.update(2166.6667);
  assert.equal(vfx.effects.length, 0);
  assert.equal(vfx.particles.length, 0);
  assert.equal(vfx.popups.length, 0);
});