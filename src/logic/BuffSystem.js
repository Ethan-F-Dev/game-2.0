// src/logic/BuffSystem.js — Dirty-flag stat recomputation, buffs, shields, and CC timers

export function applyBuff(fighter, buffSpec, world = null) {
  const existingIdx = fighter.buffs.findIndex((b) => b.id === buffSpec.id);
  const record = {
    id: buffSpec.id,
    sourceId: buffSpec.sourceId ?? fighter.id,
    remainingTicks: Math.max(1, buffSpec.durationTicks | 0),
    appliedTick: world ? world.tick : -1,
    shieldRemaining: buffSpec.shield > 0 ? buffSpec.shield : 0,
    mods: {
      damageMitigation: buffSpec.damageMitigation ?? 0,
      speedMult: buffSpec.speedMult ?? 1,
      empoweredAtk: Boolean(buffSpec.empoweredAtk),
    },
  };

  if (existingIdx >= 0) {
    fighter.buffs[existingIdx] = record;
  } else {
    fighter.buffs.push(record);
  }
  fighter.statsDirty = true;
  recomputeStats(fighter);

  if (world) {
    world.emitEvent('BUFF_APPLY', fighter.id, {
      buffId: record.id,
      durationTicks: record.remainingTicks,
    });
  }
  return record;
}

export function removeBuff(fighter, buffId, world = null) {
  const idx = fighter.buffs.findIndex((b) => b.id === buffId);
  if (idx < 0) return false;
  fighter.buffs.splice(idx, 1);
  fighter.statsDirty = true;
  recomputeStats(fighter);

  if (world) {
    world.emitEvent('BUFF_EXPIRE', fighter.id, { buffId });
  }
  return true;
}

export function hasBuff(fighter, buffId) {
  return fighter.buffs.some((b) => b.id === buffId);
}

export function consumeShield(fighter, incomingDamage) {
  if (incomingDamage <= 0 || fighter.shield <= 0) return 0;
  let remaining = incomingDamage;
  let absorbed = 0;

  for (let i = 0; i < fighter.buffs.length && remaining > 0; i++) {
    const b = fighter.buffs[i];
    if (b.shieldRemaining > 0) {
      const take = Math.min(b.shieldRemaining, remaining);
      b.shieldRemaining -= take;
      remaining -= take;
      absorbed += take;
    }
  }

  if (absorbed > 0) {
    fighter.statsDirty = true;
    recomputeStats(fighter);
  }
  return absorbed;
}

export function recomputeStats(fighter) {
  if (!fighter.statsDirty) return;

  let speedMult = 1;
  let mitigation = 0;
  let shieldTotal = 0;
  let empoweredAtk = false;

  for (let i = 0; i < fighter.buffs.length; i++) {
    const b = fighter.buffs[i];
    speedMult *= b.mods.speedMult;
    mitigation += b.mods.damageMitigation;
    shieldTotal += b.shieldRemaining;
    if (b.mods.empoweredAtk) empoweredAtk = true;
  }

  fighter.moveSpeed = fighter.baseMoveSpeed * speedMult;
  fighter.damageMitigation = mitigation > 0.9 ? 0.9 : mitigation < 0 ? 0 : mitigation;
  fighter.shield = shieldTotal;

  if (fighter.heroId === 'abyss_claw') {
    fighter.customBag.hasEmpoweredAtk = empoweredAtk;
  }
  fighter.statsDirty = false;
}

export function tickBuffsAndStatus(fighter, world) {
  let expiredAny = false;

  for (let i = fighter.buffs.length - 1; i >= 0; i--) {
    const b = fighter.buffs[i];
    if (b.appliedTick === world.tick) continue;
    b.remainingTicks -= 1;
    if (b.remainingTicks <= 0) {
      fighter.buffs.splice(i, 1);
      expiredAny = true;
      world.emitEvent('BUFF_EXPIRE', fighter.id, { buffId: b.id });
    }
  }

  if (expiredAny) {
    fighter.statsDirty = true;
  }

  const st = fighter.status;
  if (st.stunTicks > 0 && st.stunAppliedTick !== world.tick) st.stunTicks -= 1;
  if (st.hitFlashTicks > 0 && st.hitFlashAppliedTick !== world.tick) st.hitFlashTicks -= 1;
  if (st.squashTicks > 0 && st.squashAppliedTick !== world.tick) st.squashTicks -= 1;
  if (st.koTicks > 0 && st.koAppliedTick !== world.tick) st.koTicks -= 1;
  if (st.fluorescentMarkTicks > 0 && st.fluorescentMarkAppliedTick !== world.tick) {
    st.fluorescentMarkTicks -= 1;
  }

  if (fighter.statsDirty) {
    recomputeStats(fighter);
  }
}