// src/logic/Geometry2D.js — Pure headless 2D collision math (V16 §2.11 Snippet 6)

export function normalizeAngle(rad) {
  while (rad > Math.PI) rad -= Math.PI * 2;
  while (rad < -Math.PI) rad += Math.PI * 2;
  return rad;
}

export function circlesOverlap(ax, ay, ar, bx, by, br) {
  const dx = bx - ax;
  const dy = by - ay;
  const maxR = ar + br;
  return dx * dx + dy * dy <= maxR * maxR;
}

export function hitTestSector(attacker, target, range, arcRad, coreBypassDist = 48) {
  if (!target || target.isDead || target.hp <= 0) return false;
  const dx = target.x - attacker.x;
  const dy = target.y - attacker.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range + target.radius) return false;
  if (dist < coreBypassDist) return true; // Point-blank overlap forgiveness
  const angleToTarget = Math.atan2(dy, dx);
  const diff = Math.abs(normalizeAngle(angleToTarget - attacker.facingAngle));
  return diff <= arcRad * 0.5;
}

export function hitTestGroundProjectile(proj, target) {
  if (!target || target.isDead || target.hp <= 0) return false;
  if (target.zHeight > 0.4) return false; // Leaping fighter clears ground skill-shot
  return circlesOverlap(proj.x, proj.y, proj.radius, target.x, target.y, target.radius);
}

export function clamp(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}