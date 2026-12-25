// src/logic/World.js — Authoritative 60 Hz deterministic simulation engine

import { createPrng } from './Prng.js';
import { tickBuffsAndStatus } from './BuffSystem.js';
import { cloneFighter, createFighter, startFighterAnim } from './Fighter.js';
import {
  resolveBodyCollisions,
  tickFighterDashAndZ,
  tickProjectiles,
  tickScheduledActions,
  tickZones,
} from './CombatResolver.js';
import { applyFighterInput } from './WorldInput.js';
import { createMode1v1 } from './Mode1v1.js';
import { createMode2v2 } from './Mode2v2.js';
import { getHeroDef } from './roster/index.js';
import { USE_BODY_COLLISION } from './FeatureFlags.js';

export class World {
  constructor(config = {}) {
    this.tick = 0;
    this.rng = createPrng(config.seed ?? 1337);
    this.zeroCooldowns = Boolean(config.zeroCooldowns);
    this.mode =
      typeof config.mode === 'object' && config.mode !== null
        ? config.mode
        : config.mode === '2v2'
          ? createMode2v2(config.modeOptions)
          : createMode1v1(config.modeOptions);

    this.nextEntityId = 1;
    this.eventSeq = 0;
    this.events = [];
    this.projectiles = [];
    this.zones = [];
    this.matchState = {
      phase: 'ACTIVE',
      winnerTeam: null,
      winnerId: null,
      reason: null,
      overtimeStartTick: null,
    };

    const specs = config.fighters ?? [
      { id: 'p1', heroId: 'tai', team: 'cyan', x: -240, y: 0, facingAngle: 0 },
      { id: 'p2', heroId: 'abyss_claw', team: 'crimson', x: 240, y: 0, facingAngle: Math.PI },
    ];
    this.fighters = specs.map((spec) => createFighter(spec));
  }

  getFighter(id) {
    for (let i = 0; i < this.fighters.length; i++) {
      if (this.fighters[i].id === id) return this.fighters[i];
    }
    return null;
  }

  findNearestEnemy(attacker) {
    let best = null;
    let bestDistSq = Infinity;
    for (let i = 0; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      if (f.team === attacker.team || f.isDead || f.hp <= 0) continue;
      const dx = f.x - attacker.x;
      const dy = f.y - attacker.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = f;
      }
    }
    return best;
  }

  startAnim(fighter, state, hand, durationTicks) {
    startFighterAnim(fighter, state, hand, durationTicks, this);
  }

  emitEvent(type, entityId, payload = {}) {
    if (
      payload &&
      (payload.type !== undefined ||
        payload.eventKey !== undefined ||
        payload.tick !== undefined ||
        payload.id !== undefined)
    ) {
      throw new Error(
        `emitEvent(${type}): payload must not define reserved fields (type, eventKey, tick, id)`
      );
    }

    let keyId = String(entityId);
    const baseKey = `${this.tick}:${type}:${keyId}`;
    if (this.events.some((e) => e.eventKey === baseKey)) {
      this.eventSeq += 1;
      keyId = `${keyId}_${this.eventSeq}`;
    }

    const event = {
      eventKey: `${this.tick}:${type}:${keyId}`,
      tick: this.tick,
      type,
      id: keyId,
      ...payload,
    };
    this.events.push(event);
    return event;
  }

  spawnZone(zoneSpec) {
    const id = `zone_${this.nextEntityId++}`;
    const zone = { id, createdTick: this.tick, ...zoneSpec };
    this.zones.push(zone);
    this.emitEvent('ZONE_SPAWN', id, {
      zoneType: zone.type,
      ownerId: zone.ownerId,
      x: zone.x,
      y: zone.y,
      radius: zone.radius,
    });
    return zone;
  }

  spawnProjectile(projSpec) {
    const id = `proj_${this.nextEntityId++}`;
    const proj = { id, createdTick: this.tick, ...projSpec };
    this.projectiles.push(proj);
    this.emitEvent('PROJ_SPAWN', id, {
      projType: proj.type,
      ownerId: proj.ownerId,
      x: proj.x,
      y: proj.y,
      angle: proj.angle,
    });
    return proj;
  }

  step(inputsById = {}) {
    this.tick += 1;
    this.events = [];
    this.eventSeq = 0;

    if (this.matchState.phase === 'FINISHED') {
      return this.events;
    }

    for (let i = 0; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      if (f.cooldowns.atk > 0) f.cooldowns.atk -= 1;
      if (f.cooldowns.s1 > 0) f.cooldowns.s1 -= 1;
      if (f.cooldowns.s2 > 0) f.cooldowns.s2 -= 1;
      if (f.cooldowns.s3 > 0) f.cooldowns.s3 -= 1;

      tickBuffsAndStatus(f, this);
      const heroDef = getHeroDef(f.heroId);
      heroDef.onTick(this, f);
      heroDef?.passive?.onTick?.(this, f);
      tickFighterDashAndZ(this, f);

      f.anim.ticks += 1;
      if (f.anim.state !== 'idle' && f.anim.state !== 'move') {
        if (f.anim.ticks >= f.anim.durationTicks) {
          f.anim.state = 'idle';
          f.anim.ticks = 0;
          f.anim.durationTicks = heroDef.stats.idleAnimTicks;
        }
      }

      tickScheduledActions(this, f);
    }

    for (let i = 0; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      applyFighterInput(this, f, inputsById[f.id] || null);
    }

    if (USE_BODY_COLLISION) {
      resolveBodyCollisions(this);
    }

    tickZones(this);
    tickProjectiles(this);
    this.mode.evaluate(this);
    return this.events;
  }

  saveState() {
    const fighters = new Array(this.fighters.length);
    for (let i = 0; i < this.fighters.length; i++) {
      fighters[i] = cloneFighter(this.fighters[i]);
    }
    const projectiles = new Array(this.projectiles.length);
    for (let i = 0; i < this.projectiles.length; i++) {
      projectiles[i] = { ...this.projectiles[i] };
    }
    const zones = new Array(this.zones.length);
    for (let i = 0; i < this.zones.length; i++) {
      zones[i] = { ...this.zones[i] };
    }
    return {
      tick: this.tick,
      nextEntityId: this.nextEntityId,
      eventSeq: this.eventSeq,
      zeroCooldowns: this.zeroCooldowns,
      rngState: this.rng.saveState(),
      matchState: { ...this.matchState },
      fighters,
      projectiles,
      zones,
    };
  }

  loadState(snapshot) {
    this.tick = snapshot.tick;
    this.nextEntityId = snapshot.nextEntityId;
    this.eventSeq = snapshot.eventSeq;
    this.zeroCooldowns = snapshot.zeroCooldowns;
    this.rng.loadState(snapshot.rngState);
    this.matchState = { ...snapshot.matchState };
    this.fighters = snapshot.fighters.map((f) => cloneFighter(f));
    this.projectiles = snapshot.projectiles.map((p) => ({ ...p }));
    this.zones = snapshot.zones.map((z) => ({ ...z }));
    this.events = [];
  }
}