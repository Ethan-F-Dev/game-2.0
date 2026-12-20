// src/logic/Prng.js — Deterministic seeded PRNG (Mulberry32) with snapshot support

export function createPrng(seed = 1) {
  let state = (seed >>> 0) || 1;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  next.range = (min, max) => min + next() * (max - min);

  next.int = (min, max) => {
    const lo = Math.ceil(min);
    const hi = Math.floor(max);
    return lo + Math.floor(next() * (hi - lo + 1));
  };

  next.saveState = () => state >>> 0;

  next.loadState = (saved) => {
    state = (saved >>> 0) || 1;
  };

  return next;
}