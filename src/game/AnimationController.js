// src/game/AnimationController.js — Tick-driven phaseT derivation (no wall-clock timers)

import {
  ABYSS_CLAW_SPEC,
  TAI_SPEC,
  TICK_RATE_HZ,
} from '../logic/Constants.js';

const MS_PER_TICK = 1000 / TICK_RATE_HZ;

const HERO_SPECS = {
  abyss_claw: ABYSS_CLAW_SPEC,
  tai: TAI_SPEC,
};

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function getSimTimeMs(world) {
  if (world && typeof world.simTimeMs === 'number' && Number.isFinite(world.simTimeMs)) {
    return world.simTimeMs;
  }
  return (world?.tick ?? 0) * MS_PER_TICK;
}

function getDefaultDurationTicks(heroId, state) {
  const spec = HERO_SPECS[heroId] || ABYSS_CLAW_SPEC;
  if (state === 'idle') return spec.idleAnimTicks || 38;
  if (state === 'move') return spec.moveAnimTicks || 38;
  if (spec[state] && typeof spec[state].animTicks === 'number') {
    return spec[state].animTicks;
  }
  return spec.idleAnimTicks || 38;
}

export class AnimationController {
/**
 * Computes normalized animation pose parameters from simulation time and fighter state.
 * Never reads wall-clock time.
 */
  getPose(fighter, simTimeMs) {
    const anim = fighter.anim || {};
    const state = anim.state || 'idle';
    const hand = anim.hand || 'right';
    const durationTicks = Math.max(
      1,
      anim.durationTicks || getDefaultDurationTicks(fighter.heroId, state)
    );
    const durationMs = durationTicks * MS_PER_TICK;

    let phaseT = 0;
    if (state === 'idle' || state === 'move') {
      // Looping cycles advance strictly from world.simTimeMs
      phaseT = (((simTimeMs % durationMs) + durationMs) % durationMs) / durationMs;
    } else if (typeof anim.startSimTimeMs === 'number') {
      phaseT = clamp01((simTimeMs - anim.startSimTimeMs) / durationMs);
    } else if (typeof anim.ticks === 'number') {
      // Derive elapsed ms directly from simulation tick progress
      const elapsedMs = anim.ticks * MS_PER_TICK;
      phaseT = clamp01(elapsedMs / durationMs);
    } else {
      phaseT = clamp01((((simTimeMs % durationMs) + durationMs) % durationMs) / durationMs);
    }

    return {
      state,
      hand,
      phaseT,
      durationMs,
    };
  }
}