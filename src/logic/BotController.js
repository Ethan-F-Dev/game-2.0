// src/logic/BotController.js — Deterministic, hero-agnostic BotController (metadata-driven)

import { clamp } from './Geometry2D.js';
import { canFighterAct } from './Fighter.js';
import { getHeroDef } from './roster/index.js';
import {
  computeAimAngle,
  computeHazardVector,
  computePreferredRange,
  evaluateSkill,
} from './BotHelpers.js';

export class BotController {
  constructor(options = {}) {
    if (options.reactionMaxTicks != null) {
      this.reactionMaxTicks = options.reactionMaxTicks;
    } else if (options.difficulty === 'casual') {
      this.reactionMaxTicks = 20;
    } else if (options.difficulty === 'normal') {
      this.reactionMaxTicks = 12;
    } else if (options.difficulty === 'hard') {
      this.reactionMaxTicks = 6;
    } else {
      this.reactionMaxTicks = 4;
    }
    this.resolveHero = options.getHeroDef ?? getHeroDef;
    this.memory = new Map();
  }

  _getMemory(world, fighterId) {
    let mem = this.memory.get(fighterId);
    if (!mem) {
      mem = {
        strafeDir: world.rng() < 0.5 ? 1 : -1,
        nextStrafeFlipTick: world.tick + 45 + Math.floor(world.rng() * 60),
        nextCastAllowedTick: world.tick,
        stationaryWaitTicks: 0,
        lastTargetId: null,
        lastTargetX: 0,
        lastTargetY: 0,
        lastTargetTick: -1,
        targetVx: 0,
        targetVy: 0,
      };
      this.memory.set(fighterId, mem);
    }
    return mem;
  }

  decide(world, fighterOrId) {
    const fighter = typeof fighterOrId === 'string' ? world.getFighter(fighterOrId) : fighterOrId;
    if (!fighter || !canFighterAct(fighter) || world.matchState.phase === 'FINISHED') {
      return { moveX: 0, moveY: 0, aimAngle: fighter ? fighter.facingAngle : 0, cast: null };
    }

    const target = world.findNearestEnemy(fighter);
    if (!target) {
      return { moveX: 0, moveY: 0, aimAngle: fighter.facingAngle, cast: null };
    }

    const mem = this._getMemory(world, fighter.id);
    if (
      mem.lastTargetId === target.id &&
      world.tick > mem.lastTargetTick &&
      world.tick - mem.lastTargetTick <= 4
    ) {
      const dt = world.tick - mem.lastTargetTick;
      mem.targetVx = clamp((target.x - mem.lastTargetX) / dt, -12, 12);
      mem.targetVy = clamp((target.y - mem.lastTargetY) / dt, -12, 12);
    } else {
      mem.targetVx = 0;
      mem.targetVy = 0;
    }
    mem.lastTargetId = target.id;
    mem.lastTargetX = target.x;
    mem.lastTargetY = target.y;
    mem.lastTargetTick = world.tick;

    if (world.tick >= mem.nextStrafeFlipTick) {
      mem.strafeDir = -mem.strafeDir;
      mem.nextStrafeFlipTick = world.tick + 45 + Math.floor(world.rng() * 60);
    }

    const dx = target.x - fighter.x;
    const dy = target.y - fighter.y;
    const dist = Math.hypot(dx, dy);
    const selfHpRatio = fighter.maxHp > 0 ? fighter.hp / fighter.maxHp : 0;
    const enemyHpRatio = target.maxHp > 0 ? target.hp / target.maxHp : 0;

    const heroDef = this.resolveHero(fighter.heroId);
    const skills = (heroDef && heroDef.skills) || {};
    const { ax, ay } = computeHazardVector(world, fighter, mem.strafeDir);
    const hazardMag = Math.hypot(ax, ay);

    let bestSlot = null;
    let bestAi = null;
    let bestScore = -1;
    const canCastNow =
      !fighter.dash &&
      (fighter.anim.state === 'idle' || fighter.anim.state === 'move') &&
      world.tick >= mem.nextCastAllowedTick;

    if (canCastNow) {
      const evalState = { dist, selfHpRatio, enemyHpRatio };
      const slots = Object.keys(skills);
      for (let i = 0; i < slots.length; i++) {
        const slot = slots[i];
        if ((fighter.cooldowns[slot] ?? 0) > 0) continue;
        const score = evaluateSkill(skills[slot], evalState);
        if (score > bestScore) {
          bestScore = score;
          bestSlot = slot;
          bestAi = skills[slot].ai;
        }
      }
    }

    const aimAngle = computeAimAngle(fighter, target, mem, dist, bestAi);
    let cast = null;

    if (bestSlot) {
      if (bestAi.preferStationary && fighter.isMoving && hazardMag < 0.8 && mem.stationaryWaitTicks < 1) {
        mem.stationaryWaitTicks += 1;
        return { moveX: 0, moveY: 0, aimAngle, cast: null };
      }
      mem.stationaryWaitTicks = 0;
      cast = bestSlot;
      const jitter =
        this.reactionMaxTicks > 0 ? Math.floor(world.rng() * (this.reactionMaxTicks + 1)) : 0;
      mem.nextCastAllowedTick = world.tick + 1 + jitter;
      if (bestAi.preferStationary) {
        return { moveX: 0, moveY: 0, aimAngle, cast };
      }
    } else {
      mem.stationaryWaitTicks = 0;
    }

    const idealDist = computePreferredRange(skills, selfHpRatio, enemyHpRatio);
    const ux = dist > 1e-4 ? dx / dist : Math.cos(fighter.facingAngle);
    const uy = dist > 1e-4 ? dy / dist : Math.sin(fighter.facingAngle);

    let mx = ax;
    let my = ay;
    if (dist > idealDist + 18) {
      mx += ux;
      my += uy;
    } else if (dist < idealDist - 18) {
      mx -= ux * 0.7;
      my -= uy * 0.7;
    }
    if (dist < idealDist + 120) {
      mx += -uy * mem.strafeDir * 0.45;
      my += ux * mem.strafeDir * 0.45;
    }

    const mag = Math.hypot(mx, my);
    return {
      moveX: mag > 0.15 ? mx / mag : 0,
      moveY: mag > 0.15 ? my / mag : 0,
      aimAngle,
      cast,
    };
  }

  decideAll(world, fighterIds) {
    const inputs = {};
    for (let i = 0; i < fighterIds.length; i++) {
      const id = fighterIds[i];
      inputs[id] = this.decide(world, id);
    }
    return inputs;
  }

  saveState() {
    const entries = [];
    for (const [id, mem] of this.memory.entries()) {
      entries.push([id, { ...mem }]);
    }
    return entries;
  }

  loadState(snapshot) {
    this.memory.clear();
    for (let i = 0; i < snapshot.length; i++) {
      this.memory.set(snapshot[i][0], { ...snapshot[i][1] });
    }
  }
}