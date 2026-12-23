import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioManager, BUS } from '../src/game/managers/AudioManager.js';
import { IconManager } from '../src/game/managers/IconManager.js';
import { EMOJI_SET, createEmojiBar } from '../src/ui/EmojiBar.js';

// ===== Mock AudioContext (minimal, tracks calls) =====

function makeMockCtx() {
  const calls = {
    createGain: 0,
    createOscillator: 0,
    createBiquadFilter: 0,
    createBufferSource: 0,
    createBuffer: 0,
    resumeCalls: 0,
    suspendCalls: 0,
  };
  const gain = () => ({
    gain: { value: 0, setValueAtTime: () => {}, linearRampToValueAtTime: () => {} },
    connect: () => {},
  });
  const osc = () => ({
    type: 'sine',
    frequency: { value: 0, setValueAtTime: () => {}, linearRampToValueAtTime: () => {} },
    connect: () => {},
    start: () => {},
    stop: () => {},
  });
  const filter = () => ({
    type: 'lowpass',
    frequency: { value: 0, setValueAtTime: () => {} },
    Q: { value: 0 },
    connect: () => {},
  });
  return {
    _calls: calls,
    currentTime: 0,
    destination: {},
    state: 'running',
    createGain: () => { calls.createGain++; return gain(); },
    createOscillator: () => { calls.createOscillator++; return osc(); },
    createBiquadFilter: () => { calls.createBiquadFilter++; return filter(); },
    createBufferSource: () => {
      calls.createBufferSource++;
      return { buffer: null, connect: () => {}, start: () => {}, stop: () => {} };
    },
    createBuffer: (ch, len, rate) => {
      calls.createBuffer++;
      return { getChannelData: () => new Float32Array(len) };
    },
    resume: () => { calls.resumeCalls++; return Promise.resolve(); },
    suspend: () => { calls.suspendCalls++; return Promise.resolve(); },
    close: () => Promise.resolve(),
  };
}

// ===== AudioManager tests =====

test('AudioManager: isEffectivelyMuted combines user and platform mute', () => {
  let platformMutedState = false;
  const am = new AudioManager({ platformMuted: () => platformMutedState });
  assert.equal(am.isEffectivelyMuted(), false);
  am.setUserMuted(true);
  assert.equal(am.isEffectivelyMuted(), true);
  am.setUserMuted(false);
  assert.equal(am.isEffectivelyMuted(), false);
  platformMutedState = true;
  assert.equal(am.isEffectivelyMuted(), true);
});

test('AudioManager: unlock creates buses via factory exactly once', async () => {
  let factoryCalls = 0;
  const am = new AudioManager({
    audioContextFactory: () => { factoryCalls++; return makeMockCtx(); },
  });
  assert.equal(factoryCalls, 0);
  await am.unlock();
  assert.equal(factoryCalls, 1);
  assert.ok(am.audioCtx);
  await am.unlock(); // idempotent
  assert.equal(factoryCalls, 1);
});

test('AudioManager: playEvent before unlock is a silent no-op', () => {
  const am = new AudioManager({ audioContextFactory: () => makeMockCtx() });
  am.playEvent({ tick: 0 }, { eventKey: '0:HIT:p1', type: 'HIT' });
  assert.equal(am.audioCtx, null);
});

test('AudioManager: playEvent dedups by eventKey', async () => {
  const mockCtx = makeMockCtx();
  const am = new AudioManager({ audioContextFactory: () => mockCtx });
  await am.unlock();
  const oscBefore = mockCtx._calls.createOscillator;
  const ev = { eventKey: '0:HIT:p1', type: 'HIT' };
  am.playEvent({ tick: 0 }, ev);
  const oscAfterFirst = mockCtx._calls.createOscillator;
  assert.ok(oscAfterFirst > oscBefore, 'first playEvent should create oscillator');
  am.playEvent({ tick: 1 }, ev); // same eventKey
  assert.equal(
    mockCtx._calls.createOscillator,
    oscAfterFirst,
    'duplicate eventKey must not create new oscillator'
  );
});

test('AudioManager: playEvent throttles same event type within 3 ticks', async () => {
  const mockCtx = makeMockCtx();
  const am = new AudioManager({ audioContextFactory: () => mockCtx });
  await am.unlock();
  am.playEvent({ tick: 10 }, { eventKey: '10:HIT:a', type: 'HIT' });
  const oscAfter1 = mockCtx._calls.createOscillator;
  am.playEvent({ tick: 11 }, { eventKey: '11:HIT:b', type: 'HIT' }); // within 3 ticks
  assert.equal(mockCtx._calls.createOscillator, oscAfter1, 'HIT within 3 ticks should be throttled');
  am.playEvent({ tick: 15 }, { eventKey: '15:HIT:c', type: 'HIT' }); // outside throttle window
  assert.ok(mockCtx._calls.createOscillator > oscAfter1, 'HIT after 3 ticks should play');
});

test('AudioManager: playEvent no-op when muted', async () => {
  const mockCtx = makeMockCtx();
  const am = new AudioManager({ audioContextFactory: () => mockCtx });
  await am.unlock();
  am.setUserMuted(true);
  const oscBefore = mockCtx._calls.createOscillator;
  am.playEvent({ tick: 10 }, { eventKey: '10:HIT:a', type: 'HIT' });
  assert.equal(mockCtx._calls.createOscillator, oscBefore, 'no oscillator when muted');
});

test('AudioManager: pause and resume toggle ctx state', async () => {
  const mockCtx = makeMockCtx();
  const am = new AudioManager({ audioContextFactory: () => mockCtx });
  await am.unlock();
  mockCtx.state = 'running';
  am.pause();
  assert.ok(mockCtx._calls.suspendCalls >= 1, 'pause should call suspend');
  am.resume();
  assert.ok(mockCtx._calls.resumeCalls >= 1, 'resume should call resume');
});

test('AudioManager: startBgm no-ops without unlock', () => {
  const am = new AudioManager({ audioContextFactory: () => makeMockCtx() });
  am.startBgm('combat');
  assert.equal(am.bgmTimer, null);
});

test('AudioManager: setBusGain clamps to [0, 1]', async () => {
  const mockCtx = makeMockCtx();
  const am = new AudioManager({ audioContextFactory: () => mockCtx });
  await am.unlock();
  am.setBusGain(BUS.SFX_COMBAT, 0.5);
  assert.equal(am.buses.sfx_combat.gain.value, 0.5);
  am.setBusGain(BUS.SFX_COMBAT, 2.0);
  assert.equal(am.buses.sfx_combat.gain.value, 1);
  am.setBusGain(BUS.SFX_COMBAT, -0.5);
  assert.equal(am.buses.sfx_combat.gain.value, 0);
});

// ===== IconManager tests =====

test('IconManager: getIcon returns metadata for known hero and slot', () => {
  const im = new IconManager();
  const icon = im.getIcon('tai', 'atk');
  assert.ok(icon, 'should return icon object');
  assert.equal(icon.charId, 'tai');
  assert.equal(icon.slot, 'atk');
  assert.equal(typeof icon.glyph, 'string');
  assert.ok(icon.glyph.length > 0);
  assert.ok(icon.bgColor);
  assert.ok(icon.fgColor);
});

test('IconManager: getIcon fallback for unknown hero', () => {
  const im = new IconManager();
  const icon = im.getIcon('unknown_hero_xyz', 'atk');
  assert.ok(icon, 'should return fallback icon');
  assert.equal(icon.glyph, '?');
  assert.equal(icon.bgColor, '#94a3b8');
});

test('IconManager: drawSkillButton and drawPortrait do not throw with mock ctx', () => {
  const im = new IconManager();
  const mockCtx = {
    save: () => {}, restore: () => {}, beginPath: () => {}, arc: () => {},
    fill: () => {}, stroke: () => {}, fillText: () => {}, moveTo: () => {},
    lineTo: () => {}, closePath: () => {},
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '',
    textAlign: 'center', textBaseline: 'middle',
  };
  im.drawSkillButton(mockCtx, 100, 100, 30, {
    charId: 'tai', slot: 'atk', cooldownRatio: 0.3, empowered: true, disabled: false,
  });
  im.drawSkillButton(mockCtx, 100, 100, 30, {
    charId: 'abyss_claw', slot: 's3', cooldownRatio: 0, empowered: false, disabled: true,
  });
  im.drawPortrait(mockCtx, 50, 50, 30, { charId: 'tai' });
  im.drawPortrait(mockCtx, 50, 50, 30, { charId: 'abyss_claw' });
});

// ===== EmojiBar tests =====

test('EMOJI_SET contains 12 emoji strings', () => {
  assert.equal(EMOJI_SET.length, 12);
  for (const e of EMOJI_SET) {
    assert.equal(typeof e, 'string');
    assert.ok(e.length > 0);
  }
});

test('EmojiBar: trySend enforces 90-tick cooldown per player', () => {
  let currentTick = 0;
  const sent = [];
  const bar = createEmojiBar({
    container: { appendChild: () => {} },
    getWorldTick: () => currentTick,
    onEmoji: (pid, char) => sent.push({ pid, char, tick: currentTick }),
    cooldownTicks: 90,
    players: ['p1'],
  });
  assert.equal(bar.trySend('p1', '😂'), true);
  currentTick = 30;
  assert.equal(bar.trySend('p1', '😂'), false, 'should be on cooldown at tick 30');
  assert.equal(sent.length, 1, 'only first emoji sent');
  currentTick = 90;
  assert.equal(bar.trySend('p1', '🔥'), true, 'cooldown expired at tick 90');
  assert.equal(sent.length, 2);
});

test('EmojiBar: cooldown is per-player independent', () => {
  let currentTick = 0;
  const sent = [];
  const bar = createEmojiBar({
    container: { appendChild: () => {} },
    getWorldTick: () => currentTick,
    onEmoji: (pid, char) => sent.push({ pid, char, tick: currentTick }),
    cooldownTicks: 90,
    players: ['p1', 'p2'],
  });
  assert.equal(bar.trySend('p1', '😂'), true);
  assert.equal(bar.trySend('p2', '😂'), true, 'P2 independent cooldown');
  currentTick = 30;
  assert.equal(bar.trySend('p1', '😂'), false, 'P1 still on cooldown');
  assert.equal(bar.trySend('p2', '😂'), false, 'P2 still on cooldown');
  currentTick = 95;
  assert.equal(bar.trySend('p1', '🔥'), true, 'P1 cooldown expired');
  assert.equal(bar.trySend('p2', '🔥'), true, 'P2 cooldown expired');
});