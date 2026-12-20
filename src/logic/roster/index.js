// src/logic/roster/index.js — Canonical hero registry

import { abyssClawHero } from './abyssClaw.js';
import { taiHero } from './tai.js';

const ROSTER = Object.freeze({
  abyss_claw: abyssClawHero,
  tai: taiHero,
});

export function getHeroDef(heroId) {
  const hero = ROSTER[heroId];
  if (!hero) {
    throw new Error(`Unknown heroId: "${heroId}"`);
  }
  return hero;
}

export function listHeroIds() {
  return Object.keys(ROSTER);
}