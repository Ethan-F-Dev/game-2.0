// src/logic/Mode2v2.js — Modular 2v2 team elimination rules & Overtime gate

import { OVERTIME_MAX_TICKS, ROUND_DURATION_TICKS } from './Constants.js';

export function createMode2v2(options = {}) {
  const roundDurationTicks = options.roundDurationTicks ?? ROUND_DURATION_TICKS;
  const overtimeMaxTicks = options.overtimeMaxTicks ?? OVERTIME_MAX_TICKS;

  return {
    name: '2v2',
    roundDurationTicks,
    overtimeMaxTicks,

    evaluate(world) {
      if (world.matchState.phase === 'FINISHED') return;

      const teams = collectTeamStats(world.fighters);
      const aliveTeams = teams.filter((t) => t.aliveCount > 0);

      if (aliveTeams.length === 1) {
        finishMatch(world, aliveTeams[0].team, null, 'TEAM_ELIMINATION');
        return;
      }
      if (aliveTeams.length === 0) {
        finishMatch(world, 'draw', null, 'DOUBLE_ELIMINATION');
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
        aliveTeams.sort((a, b) => b.hpRatio - a.hpRatio);
        if (aliveTeams.length >= 2 && aliveTeams[0].hpRatio === aliveTeams[1].hpRatio) {
          finishMatch(world, 'draw', null, 'OVERTIME_DRAW');
        } else {
          finishMatch(world, aliveTeams[0].team, null, 'OVERTIME_HP');
        }
      }
    },
  };
}

function collectTeamStats(fighters) {
  const map = new Map();
  for (let i = 0; i < fighters.length; i++) {
    const f = fighters[i];
    let entry = map.get(f.team);
    if (!entry) {
      entry = { team: f.team, aliveCount: 0, hpSum: 0, maxHpSum: 0, hpRatio: 0 };
      map.set(f.team, entry);
    }
    if (!f.isDead && f.hp > 0) entry.aliveCount += 1;
    entry.hpSum += f.hp;
    entry.maxHpSum += f.maxHp;
  }
  const list = Array.from(map.values());
  for (let i = 0; i < list.length; i++) {
    list[i].hpRatio = list[i].maxHpSum > 0 ? list[i].hpSum / list[i].maxHpSum : 0;
  }
  return list;
}

function finishMatch(world, winnerTeam, winnerId, reason) {
  world.matchState.phase = 'FINISHED';
  world.matchState.winnerTeam = winnerTeam;
  world.matchState.winnerId = winnerId;
  world.matchState.reason = reason;
  world.emitEvent('MATCH_END', 'match', { winnerTeam, winnerId, reason });
}