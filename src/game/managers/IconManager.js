// src/game/managers/IconManager.js — Procedural vector icon badges (module + tests only in T6)

const FALLBACK_COLOR = '#94a3b8';
const DEFAULT_FG_COLOR = '#ffffff';

const HERO_REGISTRY = Object.freeze({
  tai: Object.freeze({
    bgColor: '#f59e0b',
    fgColor: '#ffffff',
    portraitGlyph: '泰',
  }),
  abyss_claw: Object.freeze({
    bgColor: '#c084fc',
    fgColor: '#ffffff',
    portraitGlyph: '爪',
  }),
});

const SLOT_GLYPHS = Object.freeze({
  passive: 'P',
  atk: 'A',
  s1: '1',
  s2: '2',
  s3: '3',
});

export class IconManager {
  constructor(customRegistry = null) {
    this.registry = customRegistry ? { ...HERO_REGISTRY, ...customRegistry } : HERO_REGISTRY;
  }

  getIcon(charId, slot) {
    const hero = this.registry[charId];
    if (!hero) {
      return {
        glyph: '?',
        bgColor: FALLBACK_COLOR,
        fgColor: DEFAULT_FG_COLOR,
        slot,
        charId,
      };
    }

    if (slot === 'portrait') {
      return {
        glyph: hero.portraitGlyph || '?',
        bgColor: hero.bgColor || FALLBACK_COLOR,
        fgColor: hero.fgColor || DEFAULT_FG_COLOR,
        slot,
        charId,
      };
    }

    const glyph = SLOT_GLYPHS[slot];
    if (!glyph) {
      return {
        glyph: '?',
        bgColor: FALLBACK_COLOR,
        fgColor: DEFAULT_FG_COLOR,
        slot,
        charId,
      };
    }

    return {
      glyph,
      bgColor: hero.bgColor || FALLBACK_COLOR,
      fgColor: hero.fgColor || DEFAULT_FG_COLOR,
      slot,
      charId,
    };
  }

  drawSkillButton(ctx, cx, cy, radius, options = {}) {
    const {
      charId,
      slot,
      cooldownRatio = 0,
      empowered = false,
      disabled = false,
    } = options;
    const icon = this.getIcon(charId, slot);

    ctx.save();

    // 1. Background circle
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = icon.bgColor;
    ctx.fill();

    // 2. Empowered glow ring
    if (empowered) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
      ctx.strokeStyle = '#f0abfc';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // 3. Glyph text
    ctx.fillStyle = icon.fgColor;
    ctx.font = `800 ${Math.round(radius * 0.9)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon.glyph, cx, cy);

    // 4. Radial cooldown sweep (dark overlay pie starting at 12 o'clock)
    const clampedRatio = Math.max(0, Math.min(1, Number(cooldownRatio) || 0));
    if (clampedRatio > 0) {
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + clampedRatio * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
      ctx.fill();
    }

    // 5. Disabled lock cross
    if (disabled) {
      const d = radius * 0.55;
      ctx.beginPath();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.moveTo(cx - d, cy - d);
      ctx.lineTo(cx + d, cy + d);
      ctx.moveTo(cx + d, cy - d);
      ctx.lineTo(cx - d, cy + d);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawPortrait(ctx, cx, cy, radius, { charId } = {}) {
    const icon = this.getIcon(charId, 'portrait');

    ctx.save();

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = icon.bgColor;
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = icon.fgColor;
    ctx.font = `800 ${Math.round(radius * 0.95)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon.glyph, cx, cy);

    ctx.restore();
  }
}