// src/demo/BackgroundLoop.js — Isolated bot-vs-bot loop for main menu background

import { World } from '../logic/World.js';
import { BotController } from '../logic/BotController.js';

const MS_PER_TICK = 1000 / 60;

export class BackgroundLoop {
  constructor({ seed = 999, heroA = 'tai', heroB = 'abyss_claw', holdTicks = 60 } = {}) {
    this._seed = seed;
    this._heroA = heroA;
    this._heroB = heroB;
    this._holdTicks = holdTicks;
    this._reset();
  }

  _reset() {
    this.world = new World({
      seed: this._seed,
      fighters: [
        { id: 'p1', heroId: this._heroA, team: 'cyan', x: -240, y: 0, facingAngle: 0 },
        { id: 'p2', heroId: this._heroB, team: 'crimson', x: 240, y: 0, facingAngle: Math.PI },
      ],
    });
    this.bot1 = new BotController({ fighterId: 'p1', difficulty: 'normal' });
    this.bot2 = new BotController({ fighterId: 'p2', difficulty: 'normal' });
    this._holdCounter = 0;
  }

  /**
   * Advances one tick.
   * Returns events array (empty during match-end hold phase).
   */
  step() {
    if (this.world.matchState.phase === 'FINISHED') {
      this._holdCounter += 1;
      if (this._holdCounter >= this._holdTicks) {
        this._reset();
      }
      this.world.simTimeMs = this.world.tick * MS_PER_TICK;
      return [];
    }

    const i1 = this.bot1.decide(this.world, 'p1');
    const i2 = this.bot2.decide(this.world, 'p2');
    const events = this.world.step({ p1: i1, p2: i2 });
    this.world.simTimeMs = this.world.tick * MS_PER_TICK;
    return events;
  }

  restart() {
    this._reset();
  }
}