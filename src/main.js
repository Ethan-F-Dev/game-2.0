// src/main.js — Wires authoritative World + BotController + T5 Touch + T6 Audio/Emoji + T7 Page Flow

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
import { AudioManager } from './game/managers/AudioManager.js';
import { InputState } from './ui/InputState.js';
import {
  MODES,
  computeArenaRotation,
  computeHpBarDirections,
  computeSpawnPositions,
  computeControlLayout,
  isDualMode,
} from './ui/LayoutManager.js';
import { createTouchControls } from './ui/TouchControls.js';
import { createEmojiBar } from './ui/EmojiBar.js';
import { PageManager } from './ui/PageManager.js';
import { THEME } from './ui/ThemeConfig.js';
import { createMainPage } from './ui/pages/MainPage.js';
import { BackgroundDemo } from './demo/BackgroundDemo.js';

// Prevent iOS Safari double-tap zoom + pinch gestures on the game surface
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('gesturechange', (e) => e.preventDefault());
document.addEventListener('gestureend', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

const FIXED_STEP_MS = 1000 / TICK_RATE_HZ;
const MAX_FRAME_DELTA_MS = 100;
const EMOJI_TTL_TICKS = 90; // 1.5s @ 60 Hz

const IS_TOUCH =
  (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
  (typeof window !== 'undefined' && 'ontouchstart' in window);

const canvas = document.getElementById('arenaCanvas');
const ctx = canvas.getContext('2d');
const stageWrap = document.getElementById('stageWrap');
const touchRoot = document.getElementById('touchRoot') || document.body;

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

// T6 AudioManager (unlocked lazily on first user gesture)
const audioManager = new AudioManager({
  platformMuted: () => {
    // CrazyGames SDK — not wired yet. Return false for now.
    return false;
  },
});
let audioUnlocked = false;
let audioBgmStarted = false;

function unlockAudioOnce() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  audioManager
    .unlock()
    .then(() => {
      if (!audioBgmStarted) {
        audioBgmStarted = true;
        audioManager.startBgm('combat');
      }
    })
    .catch(() => {
      // Audio unavailable — silently ignore, game still works
    });
}

document.addEventListener('pointerdown', unlockAudioOnce, { once: true });
document.addEventListener('keydown', unlockAudioOnce, { once: true });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    audioManager.pause();
  } else {
    audioManager.resume();
  }
});
window.addEventListener('cg:pause', () => audioManager.pause());
window.addEventListener('cg:resume', () => audioManager.resume());

// T7 — Page manager + background demo
const pageManager = new PageManager();
const bgCanvas = document.getElementById('bgDemoCanvas');
if (bgCanvas && THEME.background.canvasSize) {
  bgCanvas.width = THEME.background.canvasSize.w;
  bgCanvas.height = THEME.background.canvasSize.h;
}
if (bgCanvas && typeof THEME.background.opacity === 'number') {
  bgCanvas.style.opacity = String(THEME.background.opacity);
}
const bgDemo = bgCanvas
  ? new BackgroundDemo(bgCanvas, {
      seed: 999,
      heroA: THEME.background.heroA,
      heroB: THEME.background.heroB,
      fps: THEME.background.fps,
      holdAfterMatchTicks: THEME.background.holdAfterMatchTicks,
    })
  : null;

// HUD elements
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
let currentMode = MODES.BOT_1V1;

// Per-player active emoji display state
const emojis = {
  p1: { char: null, ttlTicks: 0 },
  p2: { char: null, ttlTicks: 0 },
};
let emojiBar = null;

// Per-player input states (single source of truth for casts + touch movement)
const inputStates = {
  p1: new InputState(),
  p2: new InputState(),
};
let p1Controls = null;
let p2Controls = null;

// Desktop keyboard + mouse state for P1
const keys = Object.create(null);
const pointerWorld = { x: 240, y: 0, active: false };

function syncSimTime(w) {
  w.simTimeMs = w.tick * FIXED_STEP_MS;
}

function syncStageOrientation() {
  const rot = computeArenaRotation(currentMode);
  stageWrap.classList.toggle('portrait-arena', rot === 90 || rot === -90);
  viewport.resize();
}

function screenPointToWorld(clientX, clientY) {
  const pos = viewport.screenToWorld(clientX, clientY);
  const rot = computeArenaRotation(currentMode);
  if (rot !== 90 && rot !== -90) return pos;

  const dpr = viewport.dpr || 1;
  const cssW = canvas.width / dpr;
  const cssH = canvas.height / dpr;
  const rotatedScale = Math.min(cssW / ARENA_HEIGHT, cssH / ARENA_WIDTH);
  const scaleFactor = viewport.scale > 0 && rotatedScale > 0 ? rotatedScale / viewport.scale : 1;
  const sx = pos.x / scaleFactor;
  const sy = pos.y / scaleFactor;

  // Inverse of ctx.rotate(-90deg) is +90deg: (sx, sy) -> (-sy, sx)
  return rot === -90 ? { x: -sy, y: sx } : { x: sy, y: -sx };
}

function screenMoveToWorld(mx, my) {
  const rot = computeArenaRotation(currentMode);
  if (rot === -90) return { mx: -my, my: mx };
  if (rot === 90) return { mx: my, my: -mx };
  return { mx, my };
}

function rebuildTouchControls() {
  if (p1Controls) {
    p1Controls.destroy();
    p1Controls = null;
  }
  if (p2Controls) {
    p2Controls.destroy();
    p2Controls = null;
  }

  const layout = computeControlLayout(currentMode);
  if (!IS_TOUCH || !layout.p1) return;

  if (layout.p1.visible) {
    p1Controls = createTouchControls({
      container: touchRoot,
      playerId: 'p1',
      onMove: (x, y) => {
        pointerWorld.active = false;
        inputStates.p1.setMovement(x, y);
      },
      onCast: (slot) => {
        pointerWorld.active = false;
        inputStates.p1.queueCast(slot);
      },
      anchor: layout.p1.joystick,
      buttonsAnchor: layout.p1.buttons,
      rotated: layout.p1.rotated,
      visible: layout.p1.visible,
    });
  }

  if (layout.p2 && layout.p2.visible) {
    p2Controls = createTouchControls({
      container: touchRoot,
      playerId: 'p2',
      onMove: (x, y) => inputStates.p2.setMovement(x, y),
      onCast: (slot) => inputStates.p2.queueCast(slot),
      anchor: layout.p2.joystick,
      buttonsAnchor: layout.p2.buttons,
      rotated: layout.p2.rotated,
      visible: layout.p2.visible,
    });
  }
}

function rebuildEmojiBar() {
  if (emojiBar) {
    emojiBar.destroy();
    emojiBar = null;
  }
  const players = isDualMode(currentMode) ? ['p1', 'p2'] : ['p1'];
  emojiBar = createEmojiBar({
    container: document.body,
    getWorldTick: () => (world ? world.tick : 0),
    onEmoji: (playerId, char) => {
      if (!emojis[playerId]) return;
      emojis[playerId].char = char;
      emojis[playerId].ttlTicks = EMOJI_TTL_TICKS;
      audioManager.playUi('click');
    },
    cooldownTicks: 90,
    players,
  });
}

function createMatch(seed = 1337) {
  const spawns = computeSpawnPositions(currentMode);
  world = new World({
    seed,
    fighters: [
      { id: 'p1', heroId: 'tai', team: 'cyan', ...spawns.p1 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', ...spawns.p2 },
    ],
  });
  syncSimTime(world);

  inputStates.p1.reset();
  inputStates.p2.reset();

  emojis.p1.char = null;
  emojis.p1.ttlTicks = 0;
  emojis.p2.char = null;
  emojis.p2.ttlTicks = 0;

  if (currentMode === MODES.BOT_1V1) {
    botP2 = new BotController({ fighterId: 'p2', difficulty: 'normal' });
  } else {
    botP2 = null;
  }

  backgroundManager.clear();
  vfxManager.reset();
  audioManager.resetEvents();
  matchBanner.classList.add('hidden');
  updateHud();
  if (emojiBar) emojiBar.refresh?.();
}

function getBotInput(bot, w, fighterId) {
  if (!bot) return null;
  if (typeof bot.decide === 'function') return bot.decide(w, fighterId);
  if (typeof bot.computeInput === 'function') return bot.computeInput(w, fighterId);
  if (typeof bot.getInput === 'function') return bot.getInput(w, fighterId);
  if (typeof bot.step === 'function') return bot.step(w, fighterId);
  return null;
}

function buildPlayerInput(playerId, fighter) {
  const baseInput = inputStates[playerId].consume();
  let screenMx = baseInput.moveX;
  let screenMy = baseInput.moveY;

  // Keyboard movement for P1 (works on desktop and touchscreen laptops alike)
  if (playerId === 'p1') {
    let kbX = 0;
    let kbY = 0;
    if (keys.w || keys.arrowup) kbY -= 1;
    if (keys.s || keys.arrowdown) kbY += 1;
    if (keys.a || keys.arrowleft) kbX -= 1;
    if (keys.d || keys.arrowright) kbX += 1;
    const kbLen = Math.hypot(kbX, kbY);
    if (kbLen > 0) {
      screenMx = kbX / kbLen;
      screenMy = kbY / kbLen;
    }
  }

  // Transform screen-space movement into world-space (handles -90° portrait arena)
  const { mx, my } = screenMoveToWorld(screenMx, screenMy);

  // Aim: mouse aim for P1 when mouse is active; auto-aim at nearest enemy on touch / P2
  let aimAngle = fighter ? (fighter.facingAngle ?? 0) : 0;
  if (playerId === 'p1' && pointerWorld.active && fighter) {
    aimAngle = Math.atan2(pointerWorld.y - fighter.y, pointerWorld.x - fighter.x);
  } else if (IS_TOUCH || playerId === 'p2') {
    if (fighter) {
      const enemy = world.findNearestEnemy(fighter);
      if (enemy) {
        aimAngle = Math.atan2(enemy.y - fighter.y, enemy.x - fighter.x);
      } else if (Math.hypot(mx, my) > 0.05) {
        aimAngle = Math.atan2(my, mx);
      }
    }
  } else if (Math.hypot(mx, my) > 0.05) {
    aimAngle = Math.atan2(my, mx);
  }

  return {
    moveX: mx,
    moveY: my,
    aimAngle,
    cast: baseInput.cast,
  };
}

function updateHud() {
  const p1 = world.getFighter('p1');
  const p2 = world.getFighter('p2');
  const dual = isDualMode(currentMode);

  if (p1) {
    p1NameLabel.textContent = `P1: ${p1.heroId} (Cyan)`;
    p1HpText.textContent = `${Math.ceil(p1.hp)} / ${p1.maxHp}`;
    p1HpBar.style.width = `${Math.max(0, (p1.hp / p1.maxHp) * 100)}%`;
  }
  if (p2) {
    const p2Tag = dual ? 'P2' : 'BOT';
    p2NameLabel.textContent = `${p2Tag}: ${p2.heroId} (Crimson)`;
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
    const p2WinTitle = dual ? 'P2 VICTORY!' : 'BOT VICTORY!';
    bannerTitle.textContent =
      world.matchState.winnerId === 'p1'
        ? 'P1 VICTORY!'
        : world.matchState.winnerId === 'p2'
          ? p2WinTitle
          : 'DRAW!';
    bannerSub.textContent = `Reason: ${world.matchState.reason || 'KO'} (Tick ${world.tick})`;
    matchBanner.classList.remove('hidden');
  }
}

// Viewport resize + iPad orientation handling
window.addEventListener('resize', () => viewport.resize());
window.addEventListener('orientationchange', () => {
  viewport.resize();
  setTimeout(() => viewport.resize(), 100);
});
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(() => viewport.resize()).observe(stageWrap);
}

// Keyboard + Mouse bindings for P1
window.addEventListener('keydown', (e) => {
  if (pageManager.current !== 'game') return;
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (k === 'j' || k === 'f') inputStates.p1.queueCast('atk');
  if (k === 'q' || k === 'g') inputStates.p1.queueCast('s1');
  if (k === 'e' || k === 'h') inputStates.p1.queueCast('s2');
  if (k === ' ' || k === 'r') {
    e.preventDefault();
    inputStates.p1.queueCast('s3');
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

window.addEventListener('blur', () => {
  for (const k of Object.keys(keys)) keys[k] = false;
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const pos = screenPointToWorld(e.clientX, e.clientY);
  pointerWorld.x = pos.x;
  pointerWorld.y = pos.y;
  pointerWorld.active = true;
});

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') return;
  if (e.button === 0) {
    const pos = screenPointToWorld(e.clientX, e.clientY);
    pointerWorld.x = pos.x;
    pointerWorld.y = pos.y;
    pointerWorld.active = true;
    inputStates.p1.queueCast('atk');
  }
});

// Toolbar buttons
document.getElementById('btnToggleHitbox').onclick = (e) => {
  showHitbox = !showHitbox;
  e.target.textContent = `Hitbox: ${showHitbox ? 'ON' : 'OFF'}`;
  audioManager.playUi('click');
};
document.getElementById('btnClearScars').onclick = () => {
  backgroundManager.clear();
  audioManager.playUi('click');
};
document.getElementById('btnResetMatch').onclick = () => {
  audioManager.playUi('click');
  createMatch((world.tick + 1337) >>> 0);
};
document.getElementById('btnRematch').onclick = () => {
  audioManager.playUi('click');
  createMatch((world.tick + 1337) >>> 0);
};

const btnMute = document.getElementById('btnMute');
if (btnMute) {
  btnMute.onclick = () => {
    const nowMuted = !audioManager.userMuted;
    audioManager.setUserMuted(nowMuted);
    btnMute.textContent = nowMuted ? '🔇 Muted' : '🔊 Sound';
    if (!nowMuted) {
      audioManager.playUi('click');
      if (audioUnlocked && !audioManager.bgmTimer) {
        audioManager.startBgm('combat');
      }
    }
  };
}

// T7 — Page-based flow (replaces ModeSelector)
const mainPageRoot = document.getElementById('pageMain');
const gamePageRoot = document.getElementById('pageGame');

function setPageVisibility() {
  const onMain = pageManager.current === 'main';
  if (mainPageRoot) mainPageRoot.classList.toggle('hidden', !onMain);
  if (gamePageRoot) gamePageRoot.classList.toggle('hidden', onMain);
}

pageManager.register('main', {
  onEnter: () => {
    setPageVisibility();
    if (bgDemo) bgDemo.start();
  },
  onExit: () => {
    if (bgDemo) bgDemo.pause();
  },
});

pageManager.register('game', {
  onEnter: (params) => {
    setPageVisibility();
    if (bgDemo) bgDemo.pause();
    const newMode = params?.mode ?? MODES.BOT_1V1;
    currentMode = newMode;
    audioManager.playUi('mode_switch');
    syncStageOrientation();
    rebuildTouchControls();
    createMatch(1337);
    rebuildEmojiBar();
  },
  onExit: () => {
    // Clean up per-page touch controls, emoji bar, and held inputs
    if (p1Controls) { p1Controls.destroy(); p1Controls = null; }
    if (p2Controls) { p2Controls.destroy(); p2Controls = null; }
    if (emojiBar) { emojiBar.destroy(); emojiBar = null; }
    for (const k of Object.keys(keys)) keys[k] = false;
    pointerWorld.active = false;
  },
});

// Build main page DOM
const mainPageContent = document.getElementById('mainPageContent');
if (mainPageContent) {
  createMainPage({
    container: mainPageContent,
    theme: THEME,
    onMenuClick: (menuId) => {
      audioManager.playUi('click');
      if (menuId === 'bot') {
        pageManager.goTo('game', { mode: MODES.BOT_1V1 });
      } else if (menuId === 'dual') {
        pageManager.goTo('game', { mode: MODES.DUAL_180 });
      }
      // 'online' is disabled — click handler doesn't fire
    },
  });
}

// Back button on game page
const btnBackToMenu = document.getElementById('btnBackToMenu');
if (btnBackToMenu) {
  btnBackToMenu.addEventListener('click', () => {
    audioManager.playUi('click');
    pageManager.back();
  });
}

// Fixed 60 Hz simulation accumulator + presentation loop
let lastFrameTs = null;
let accumulatorMs = 0;

function frame(nowTs) {
  requestAnimationFrame(frame);

  // T7 — Only run game simulation when on game page
  if (pageManager.current !== 'game' || !world) {
    lastFrameTs = nowTs;
    accumulatorMs = 0;
    return;
  }

  if (lastFrameTs === null) lastFrameTs = nowTs;
  const frameDeltaMs = Math.min(MAX_FRAME_DELTA_MS, Math.max(0, nowTs - lastFrameTs));
  lastFrameTs = nowTs;
  accumulatorMs += frameDeltaMs;

  while (accumulatorMs >= FIXED_STEP_MS) {
    const p1 = world.getFighter('p1');
    const p2 = world.getFighter('p2');
    const p1Input = buildPlayerInput('p1', p1);

    let p2Input = null;
    if (isDualMode(currentMode)) {
      p2Input = buildPlayerInput('p2', p2);
    } else if (botP2) {
      p2Input = getBotInput(botP2, world, 'p2');
    }

    const tickEvents = world.step({ p1: p1Input, p2: p2Input });
    syncSimTime(world);

    // Issue 1 (Option B): Inject fighter position onto HIT/HEAL/STATUS_* events lacking x, y
    for (let i = 0; i < tickEvents.length; i++) {
      const ev = tickEvents[i];
      if (ev.x === undefined && ev.y === undefined) {
        const lookupId = ev.targetId || ev.fighterId || ev.id;
        let f = lookupId ? world.getFighter(lookupId) : null;
        if (!f && typeof ev.id === 'string' && ev.id.includes('_')) {
          f = world.getFighter(ev.id.split('_')[0]);
        }
        if (f) {
          ev.x = f.x;
          ev.y = f.y;
        }
      }
    }

    // Consume every tick's events immediately so catch-up ticks never drop VFX or SFX
    vfxManager.consumeEvents(tickEvents, world.simTimeMs, backgroundManager);
    for (let i = 0; i < tickEvents.length; i++) {
      audioManager.playEvent(world, tickEvents[i]);
    }

    // Decrement active emoji TTLs
    if (emojis.p1.ttlTicks > 0) {
      emojis.p1.ttlTicks -= 1;
      if (emojis.p1.ttlTicks <= 0) emojis.p1.char = null;
    }
    if (emojis.p2.ttlTicks > 0) {
      emojis.p2.ttlTicks -= 1;
      if (emojis.p2.ttlTicks <= 0) emojis.p2.char = null;
    }

    accumulatorMs -= FIXED_STEP_MS;
  }

  renderer.render(world, {
    showHitbox,
    hpBarDirections: computeHpBarDirections(currentMode),
    arenaRotation: computeArenaRotation(currentMode),
    emojis,
  });
  updateHud();
  if (emojiBar) emojiBar.refresh?.();
}

// T7 — Boot sequence (page-based)
pageManager.goTo('main');
requestAnimationFrame(frame);