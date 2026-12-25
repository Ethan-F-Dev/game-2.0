// src/logic/FeatureFlags.js — Engine-side feature flags (deterministic sim)

export const USE_ACCELERATION = true;      // movement physics: ramp velocity + friction
export const USE_BODY_COLLISION = true;    // fighters cannot overlap; pushed apart
export const USE_STAMINA = false;          // stamina resource for mobility (T7.6 trial)
export const USE_KNOCKDOWN = false;        // pre-KO knockdown state (T7.6 trial)
export const USE_FRAME_DAMAGE = true;      // frame-based damage multipliers (per-skill opts)
export const USE_ANGLE_DAMAGE = true;      // angle-based damage multipliers (per-skill opts)