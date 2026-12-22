// src/ui/LayoutManager.js — Mode definitions & layout math (pure logic, no DOM)

export const MODES = Object.freeze({
  BOT_1V1: 'bot_1v1',
  DUAL_180: 'dual_180',
});

export const VALID_MODES = Object.freeze([MODES.BOT_1V1, MODES.DUAL_180]);

export function isDualMode(mode) {
  return mode === MODES.DUAL_180;
}

export function computeArenaRotation(mode) {
  // Degrees: -90° rotates world (-240, 0) P1 -> screen bottom and (+240, 0) P2 -> screen top
  return mode === MODES.DUAL_180 ? -90 : 0;
}

export function computeHpBarDirections(mode) {
  // In dual_180 (-90° rotated arena):
  // world 'right' (+x) maps to screen UP (between P1 and P2)
  // world 'left'  (-x) maps to screen DOWN (between P2 and P1)
  if (mode === MODES.DUAL_180) return { p1: 'right', p2: 'left' };
  return { p1: 'up', p2: 'up' };
}

export function computeSpawnPositions(mode) {
  // Same spawn for all modes — P1 left of arena, P2 right (bottom/top after -90° rotation)
  return {
    p1: { x: -240, y: 0, facingAngle: 0 },
    p2: { x: 240, y: 0, facingAngle: Math.PI },
  };
}

export function computeControlLayout(mode) {
  // Returns CSS-fragment anchor hints (not pixel-exact — CSS handles final placement)
  // Each seat: { joystick: anchor, buttons: anchor, rotated: bool, visible: bool }
  if (mode === MODES.BOT_1V1) {
    return {
      p1: { joystick: 'bottom-left', buttons: 'bottom-right', rotated: false, visible: true },
      p2: null,
    };
  }
  if (mode === MODES.DUAL_180) {
    return {
      p1: { joystick: 'bottom-left', buttons: 'bottom-right', rotated: false, visible: true },
      p2: { joystick: 'top-right', buttons: 'top-left', rotated: true, visible: true },
    };
  }
  return { p1: null, p2: null };
}