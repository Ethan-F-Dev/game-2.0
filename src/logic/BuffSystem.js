// src/logic/BuffSystem.js — Dirty-flag stat recomputation, buffs, shields, heals, and CC timers

export function applyBuff(fighter, buffSpec, world = null) {
  if (fighter.statsDirty) recomputeStats(fighter);
  const category = buffSpec.category ?? 'buff';

  if (category === 'debuff' && fighter.debuffImmune) {
    if (world) world.emitEvent('DEBUFF_IMMUNE', fighter.id, { buffId: buffSpec.id });
    return null;
  }
  if (category === 'control' && fighter.ccImmune) {
    if (world) world.emitEvent('CC_IMMUNE', fighter.id, { buffId: buffSpec.id, ccType: 'buff' });
    return null;
  }

  const existingIdx = fighter.buffs.findIndex((b) => b.id === buffSpec.id);
  const record = {
    id: buffSpec.id,
    sourceId: buffSpec.sourceId ?? fighter.id,
    remainingTicks: buffSpec.durationTicks === Infinity
      ? Infinity
      : Math.max(1, buffSpec.durationTicks | 0),
    appliedTick: world ? world.tick : -1,
    shieldRemaining: buffSpec.shield > 0 ? buffSpec.shield : 0,
    category,
    cleansable: Boolean(buffSpec.cleansable),
    ccImmune: Boolean(buffSpec.ccImmune),
    debuffImmune: Boolean(buffSpec.debuffImmune),
    shieldType: buffSpec.shieldType ?? 'all',
    attackTypeFilter: buffSpec.attackTypeFilter ?? 'all',
    maxDamagePerHit: buffSpec.maxDamagePerHit ?? Infinity,
    mods: {
      damageMitigation: buffSpec.damageMitigation ?? 0,
      speedMult: buffSpec.speedMult ?? 1,
      empoweredAtk: Boolean(buffSpec.empoweredAtk),
      attackMult: buffSpec.attackMult ?? 1,
      physicalDef: buffSpec.physicalDef ?? 0,
      specialDef: buffSpec.specialDef ?? 0,
      healMult: buffSpec.healMult ?? 1,
      vulnerable: buffSpec.vulnerable ?? 0,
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
      category: record.category,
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

export function consumeShield(
  fighter,
  incomingDamage,
  damageType = 'physical',
  attackType = 'melee',
) {
  if (incomingDamage <= 0 || fighter.shield <= 0) return 0;

  const eligible = [];
  for (let i = 0; i < fighter.buffs.length; i++) {
    const b = fighter.buffs[i];
    if (b.shieldRemaining <= 0) continue;
    if (b.shieldType !== 'all' && b.shieldType !== damageType) continue;
    if (b.attackTypeFilter !== 'all' && b.attackTypeFilter !== attackType) continue;
    if (b.maxDamagePerHit !== Infinity && incomingDamage > b.maxDamagePerHit) continue;
    eligible.push({ b, idx: i });
  }

  eligible.sort((a, b) => {
    const aSpecific = a.b.shieldType === 'all' ? 1 : 0;
    const bSpecific = b.b.shieldType === 'all' ? 1 : 0;
    if (aSpecific !== bSpecific) return aSpecific - bSpecific;

    const aMax = a.b.maxDamagePerHit;
    const bMax = b.b.maxDamagePerHit;
    if (aMax !== bMax) return aMax < bMax ? -1 : 1;

    return b.idx - a.idx;
  });

  let remaining = incomingDamage;
  let absorbed = 0;
  for (let i = 0; i < eligible.length && remaining > 0; i++) {
    const b = eligible[i].b;
    const take = Math.min(b.shieldRemaining, remaining);
    b.shieldRemaining -= take;
    remaining -= take;
    absorbed += take;
  }

  if (absorbed > 0) {
    fighter.statsDirty = true;
    recomputeStats(fighter);
  }
  return absorbed;
}

export function cleanseDebuffs(fighter, world = null) {
  const removed = [];
  for (let i = fighter.buffs.length - 1; i >= 0; i--) {
    const b = fighter.buffs[i];
    if ((b.category === 'debuff' || b.category === 'control') && b.cleansable) {
      removed.push(b.id);
      fighter.buffs.splice(i, 1);
    }
  }
  if (removed.length > 0) {
    fighter.statsDirty = true;
    recomputeStats(fighter);
    if (world) world.emitEvent('CLEANSE', fighter.id, { removed });
  }
  return removed;
}

export function applyHeal(world, target, amount, opts = {}) {
  if (!target || target.isDead || target.hp <= 0) return 0;
  if (target.statsDirty) recomputeStats(target);
  const mult = target.healMult ?? 1;
  const afterMult = Math.max(0, amount * mult);
  const actual = Math.min(afterMult, Math.max(0, target.maxHp - target.hp));
  if (actual > 0) {
    target.hp += actual;
    world.emitEvent('HEAL', target.id, {
      amount: Math.round(actual),
      source: opts.source || 'unknown',
      x: target.x,
      y: target.y,
    });
  }
  return actual;
}

export function recomputeStats(fighter) {
  if (!fighter.statsDirty) return;

  let speedMult = 1;
  let mitigation = 0;
  let shieldTotal = 0;
  let empoweredAtk = false;
  let attackMult = 1;
  let physicalDefAdd = 0;
  let specialDefAdd = 0;
  let healMult = 1;
  let vulnerable = 0;
  let ccImmune = false;
  let debuffImmune = false;

  for (let i = 0; i < fighter.buffs.length; i++) {
    const b = fighter.buffs[i];
    speedMult *= b.mods.speedMult;
    mitigation += b.mods.damageMitigation;
    shieldTotal += b.shieldRemaining;
    if (b.mods.empoweredAtk) empoweredAtk = true;
    attackMult *= b.mods.attackMult;
    physicalDefAdd += b.mods.physicalDef;
    specialDefAdd += b.mods.specialDef;
    healMult *= b.mods.healMult ?? 1;
    vulnerable += b.mods.vulnerable ?? 0;
    if (b.ccImmune) ccImmune = true;
    if (b.debuffImmune) debuffImmune = true;
  }

  fighter.moveSpeed = fighter.baseMoveSpeed * speedMult;
  fighter.damageMitigation = mitigation > 0.9 ? 0.9 : mitigation < 0 ? 0 : mitigation;
  fighter.shield = shieldTotal;
  fighter.attackMult = attackMult;
  fighter.physicalDef = Math.max(0, (fighter.basePhysicalDef || 0) + physicalDefAdd);
  fighter.specialDef = Math.max(0, (fighter.baseSpecialDef || 0) + specialDefAdd);
  fighter.healMult = healMult;
  fighter.vulnerable = Math.max(0, (fighter.baseVulnerable || 0) + vulnerable);
  fighter.ccImmune = ccImmune;
  fighter.debuffImmune = debuffImmune;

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
    if (b.remainingTicks === Infinity) continue;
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
  if (st.disarmTicks > 0 && st.disarmAppliedTick !== world.tick) st.disarmTicks -= 1;
  if (st.groundedTicks > 0 && st.groundedAppliedTick !== world.tick) st.groundedTicks -= 1;
  if (st.untargetableTicks > 0 && st.untargetableAppliedTick !== world.tick) st.untargetableTicks -= 1;
  if (st.knockdownTicks > 0 && st.knockdownAppliedTick !== world.tick) st.knockdownTicks -= 1;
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