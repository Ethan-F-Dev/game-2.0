// src/logic/Mode1v1.js — Modular 1v1 match win rules & Overtime gate

import { OVERTIME_MAX_TICKS, ROUND_DURATION_TICKS } from './Constants.js';

export function createMode1v1(options = {}) {
  const roundDurationTicks = options.roundDurationTicks ?? ROUND_DURATION_TICKS;
  const overtimeMaxTicks = options.overtimeMaxTicks ?? OVERTIME_MAX_TICKS;

  return {
    name: '1v1',
    roundDurationTicks,
    overtimeMaxTicks,

    evaluate(world) {
      if (world.matchState.phase === 'FINISHED') return;

      const alive = world.fighters.filter((f) => !f.isDead && f.hp > 0);
      if (alive.length === 1) {
        finishMatch(world, alive[0].team, alive[0].id, 'KO');
        return;
      }
      if (alive.length === 0) {
        finishMatch(world, 'draw', null, 'DOUBLE_KO');
        return;
      }

      if (world.matchState.phase === 'ACTIVE' && world.tick >= roundDurationTicks) {
        world.matchState.phase = 'OVERTIME';
        world.matchState.overtimeStartTick = world.tick;
        world.emitEvent('OVERTIME_START', 'match', { overtimeStartTick: world.tick });
        return;
      }

      if (
        world.matchState.phase === 'OVERTIME' &&
        world.tick >= roundDurationTicks + overtimeMaxTicks
      ) {
        const [a, b] = world.fighters;
        const ratioA = a.hp / a.maxHp;
        const ratioB = b.hp / b.maxHp;
        if (ratioA > ratioB) {
          finishMatch(world, a.team, a.id, 'OVERTIME_HP');
        } else if (ratioB > ratioA) {
          finishMatch(world, b.team, b.id, 'OVERTIME_HP');
        } else {
          finishMatch(world, 'draw', null, 'OVERTIME_DRAW');
        }
      }
    },
  };
}

function finishMatch(world, winnerTeam, winnerId, reason) {
  world.matchState.phase = 'FINISHED';
  world.matchState.winnerTeam = winnerTeam;
  world.matchState.winnerId = winnerId;
  world.matchState.reason = reason;
  world.emitEvent('MATCH_END', 'match', { winnerTeam, winnerId, reason });
}