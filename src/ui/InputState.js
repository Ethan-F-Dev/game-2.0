// src/ui/InputState.js — Per-player input state (pure logic, no DOM)

export class InputState {
  constructor() {
    this.moveX = 0;
    this.moveY = 0;
    this.pendingCast = null;
  }

  setMovement(x, y) {
    const mag = Math.hypot(x, y);
    if (mag > 0.05) {
      this.moveX = x / mag;
      this.moveY = y / mag;
    } else {
      this.moveX = 0;
      this.moveY = 0;
    }
  }

  queueCast(slot) {
    if (slot === 'atk' || slot === 's1' || slot === 's2' || slot === 's3') {
      this.pendingCast = slot;
    }
  }

  consume() {
    const out = {
      moveX: this.moveX,
      moveY: this.moveY,
      cast: this.pendingCast,
    };
    this.pendingCast = null;
    return out;
  }

  reset() {
    this.moveX = 0;
    this.moveY = 0;
    this.pendingCast = null;
  }
}