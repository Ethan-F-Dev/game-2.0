// src/main.js — Wires authoritative World + BotController to Canvas 2D presentation layer

import { World } from './logic/World.js';
import { BotController } from './logic/BotController.js';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  ROUND_DURATION_TICKS,
  TICK_RATE_HZ,
} from './logic/Constants.js';
import { ViewportSync } from './game/ViewportSync.js';
import { AnimationController } from './game/AnimationController.js';
import { BackgroundManager } from './game/BackgroundManager.js';
import { VfxManager } from './game/VfxManager.js';
import { Renderer } from './game/Renderer.js';

const FIXED_STEP_MS = 1000 / TICK_RATE_HZ;
const MAX_FRAME_DELTA_MS = 100;

const canvas = document.getElementById('arenaCanvas');
const ctx = canvas.getContext('2d');
const stageWrap = document.getElementById('stageWrap');

const viewport = new ViewportSync(canvas, ARENA_WIDTH, ARENA_HEIGHT);
const animationController = new AnimationController();
const backgroundManager = new BackgroundManager();
const vfxManager = new VfxManager();
const renderer = new Renderer({
  ctx,
  viewport,
  backgroundManager,
  vfxManager,
  animationController,
});

// UI elements
const p1NameLabel = document.getElementById('p1NameLabel');
const p2NameLabel = document.getElementById('p2NameLabel');
const p1HpText = document.getElementById('p1HpText');
const p2HpText = document.getElementById('p2HpText');
const p1HpBar = document.getElementById('p1HpBar');
const p2HpBar = document.getElementById('p2HpBar');
const matchClockPill = document.getElementById('matchClockPill');
const matchBanner = document.getElementById('matchBanner');
const bannerTitle = document.getElementById('bannerTitle');
const bannerSub = document.getElementById('bannerSub');

let showHitbox = false;
let world = null;
let botP2 = null;

// Human P1 input state
const keys = Object.create(null);
const pointerWorld = { x: 240, y: 0, active: false };
const queuedActions = { atk: false, s1: false, s2: false, s3: false };

function syncSimTime(w) {
  w.simTimeMs = w.tick * FIXED_STEP_MS;
}

function createMatch(seed = 1337) {
  world = new World({ seed });
  syncSimTime(world);
  botP2 = new BotController({ fighterId: 'p2', difficulty: 'normal' });
  backgroundManager.clear();
  vfxManager.reset();
  queuedActions.atk = false;
  queuedActions.s1 = false;
  queuedActions.s2 = false;
  queuedActions.s3 = false;
  matchBanner.classList.add('hidden');
  updateHud();
}

function getBotInput(bot, w, fighterId) {
  if (!bot) return null;
  if (typeof bot.decide === 'function') return bot.decide(w, fighterId);
  if (typeof bot.computeInput === 'function') return bot.computeInput(w, fighterId);
  if (typeof bot.getInput === 'function') return bot.getInput(w, fighterId);
  if (typeof bot.step === 'function') return bot.step(w, fighterId);
  return null;
}

function buildHumanInput(fighter) {
  let mx = 0;
  let my = 0;
  if (keys.w || keys.arrowup) my -= 1;
  if (keys.s || keys.arrowdown) my += 1;
  if (keys.a || keys.arrowleft) mx -= 1;
  if (keys.d || keys.arrowright) mx += 1;

  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len;
    my /= len;
  }

  let aimAngle = fighter ? (fighter.facingAngle ?? 0) : 0;
  if (fighter && pointerWorld.active) {
    aimAngle = Math.atan2(pointerWorld.y - fighter.y, pointerWorld.x - fighter.x);
  } else if (len > 0) {
    aimAngle = Math.atan2(my, mx);
  }

  const input = {
    moveX: mx,
    moveY: my,
    aimAngle,
    aimX: pointerWorld.x,
    aimY: pointerWorld.y,
    atk: queuedActions.atk,
    s1: queuedActions.s1,
    s2: queuedActions.s2,
    s3: queuedActions.s3,
  };

  // Consume one-shot action edges for this tick
  queuedActions.atk = false;
  queuedActions.s1 = false;
  queuedActions.s2 = false;
  queuedActions.s3 = false;

  return input;
}

function updateHud() {
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  if (p1) {
    p1NameLabel.textContent = `P1: ${p1.heroId} (Cyan)`;
    p1HpText.textContent = `${Math.ceil(p1.hp)} / ${p1.maxHp}`;
    p1HpBar.style.width = `${Math.max(0, (p1.hp / p1.maxHp) * 100)}%`;
  }
  if (p2) {
    p2NameLabel.textContent = `BOT: ${p2.heroId} (Crimson)`;
    p2HpText.textContent = `${Math.ceil(p2.hp)} / ${p2.maxHp}`;
    p2HpBar.style.width = `${Math.max(0, (p2.hp / p2.maxHp) * 100)}%`;
  }

  const remainingTicks = Math.max(0, ROUND_DURATION_TICKS - world.tick);
  const remainingSec = Math.ceil(remainingTicks / TICK_RATE_HZ);
  const mins = Math.floor(remainingSec / 60);
  const secs = String(remainingSec % 60).padStart(2, '0');
  const phaseTag = world.matchState.phase === 'ACTIVE' ? '' : ` • ${world.matchState.phase}`;
  matchClockPill.textContent = `${mins}:${secs}${phaseTag} • T${world.tick}`;

  if (world.matchState.phase === 'FINISHED') {
    bannerTitle.textContent =
      world.matchState.winnerId === 'p1'
        ? 'P1 VICTORY!'
        : world.matchState.winnerId === 'p2'
          ? 'BOT VICTORY!'
          : 'DRAW!';
    bannerSub.textContent = `Reason: ${world.matchState.reason || 'KO'} (Tick ${world.tick})`;
    matchBanner.classList.remove('hidden');
  }
}

// Viewport resize handling
window.addEventListener('resize', () => viewport.resize());
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(() => viewport.resize()).observe(stageWrap);
}

// Keyboard + Mouse bindings for P1
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (k === 'j' || k === 'f') queuedActions.atk = true;
  if (k === 'q' || k === 'g') queuedActions.s1 = true;
  if (k === 'e' || k === 'h') queuedActions.s2 = true;
  if (k === ' ' || k === 'r') {
    e.preventDefault();
    queuedActions.s3 = true;
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

canvas.addEventListener('pointermove', (e) => {
  const pos = viewport.screenToWorld(e.clientX, e.clientY);
  pointerWorld.x = pos.x;
  pointerWorld.y = pos.y;
  pointerWorld.active = true;
});

canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 0) {
    const pos = viewport.screenToWorld(e.clientX, e.clientY);
    pointerWorld.x = pos.x;
    pointerWorld.y = pos.y;
    pointerWorld.active = true;
    queuedActions.atk = true;
  }
});

// Toolbar buttons
document.getElementById('btnToggleHitbox').onclick = (e) => {
  showHitbox = !showHitbox;
  e.target.textContent = `Hitbox: ${showHitbox ? 'ON' : 'OFF'}`;
};
document.getElementById('btnClearScars').onclick = () => backgroundManager.clear();
document.getElementById('btnResetMatch').onclick = () => createMatch((world.tick + 1337) >>> 0);
document.getElementById('btnRematch').onclick = () => createMatch((world.tick + 1337) >>> 0);

// Fixed 60 Hz simulation accumulator + presentation loop
createMatch(1337);
let lastFrameTs = null;
let accumulatorMs = 0;

function frame(nowTs) {
  if (lastFrameTs === null) lastFrameTs = nowTs;
  const frameDeltaMs = Math.min(MAX_FRAME_DELTA_MS, Math.max(0, nowTs - lastFrameTs));
  lastFrameTs = nowTs;
  accumulatorMs += frameDeltaMs;

  while (accumulatorMs >= FIXED_STEP_MS) {
    const p1 = world.getFighter('p1');
    const p1Input = buildHumanInput(p1);
    const p2Input = getBotInput(botP2, world, 'p2');
    const tickEvents = world.step({ p1: p1Input, p2: p2Input });
    syncSimTime(world);

    // Consume every tick's events immediately so catch-up ticks never drop VFX
    vfxManager.consumeEvents(tickEvents, world.simTimeMs, backgroundManager);
    accumulatorMs -= FIXED_STEP_MS;
  }

  renderer.render(world, { showHitbox });
  updateHud();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);