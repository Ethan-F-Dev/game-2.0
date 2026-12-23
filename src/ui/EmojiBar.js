// src/ui/EmojiBar.js — Rate-limited DOM emoji selector overlay (90-tick per-player cooldown)

export const EMOJI_SET = Object.freeze([
  '😂', '😎', '🔥', '⚔️', '💀', '👏',
  '🤔', '😱', '👍', '👎', '🎉', '🙏',
]);

export function createEmojiBar({
  container,
  getWorldTick,
  onEmoji,
  cooldownTicks = 90,
  players = ['p1', 'p2'],
}) {
  const lastEmojiTick = new Map();
  const seatNodes = new Map();
  const listeners = [];

  function getCooldownRemaining(playerId) {
    const last = lastEmojiTick.get(playerId);
    if (last === undefined) return 0;
    const now = typeof getWorldTick === 'function' ? getWorldTick() : 0;
    if (now < last) return 0;
    const elapsed = now - last;
    return elapsed >= cooldownTicks ? 0 : cooldownTicks - elapsed;
  }

  function isReady(playerId) {
    return getCooldownRemaining(playerId) === 0;
  }

  function refresh() {
    for (const [playerId, seat] of seatNodes.entries()) {
      const remaining = getCooldownRemaining(playerId);
      const disabled = remaining > 0;
      const ratio = cooldownTicks > 0 ? remaining / cooldownTicks : 0;

      for (let i = 0; i < seat.buttons.length; i++) {
        seat.buttons[i].disabled = disabled;
      }

      if (seat.cdLabel) {
        seat.cdLabel.textContent = disabled ? `${(remaining / 60).toFixed(1)}s` : '';
        seat.cdLabel.style.display = disabled ? 'inline-block' : 'none';
      }
      if (seat.cdFill) {
        seat.cdFill.style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`;
      }
    }
  }

  function trySend(playerId, emojiChar) {
    if (!isReady(playerId)) return false;
    const now = typeof getWorldTick === 'function' ? getWorldTick() : 0;
    lastEmojiTick.set(playerId, now);
    if (typeof onEmoji === 'function') {
      onEmoji(playerId, emojiChar);
    }
    refresh();
    return true;
  }

  // Build DOM only when running in a browser/DOM environment (safe for headless Node tests)
  let root = null;
  const hasDom = typeof document !== 'undefined' && typeof document.createElement === 'function';
  if (hasDom) {
    root = document.createElement('div');
    root.className = 'emoji-bar-layer';
    root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:55;';

    const dual = players.includes('p2');

    for (const playerId of players) {
      const isP2 = playerId === 'p2';
      const bar = document.createElement('div');
      bar.className = 'emoji-bar';
      bar.dataset.player = playerId;

      const posCss = isP2
        ? 'top:52px;left:50%;transform:translateX(-50%) rotate(180deg);'
        : 'bottom:10px;left:50%;transform:translateX(-50%);';

      bar.style.cssText = `
        position:fixed;${posCss}
        display:flex;align-items:center;gap:4px;
        background:rgba(15,23,42,0.85);padding:5px 8px 7px;
        border-radius:12px;border:1px solid #334166;
        z-index:55;pointer-events:auto;
        max-width:${dual ? 'calc(100vw - 320px)' : 'calc(100vw - 300px)'};
        overflow-x:auto;scrollbar-width:none;
      `;

      const buttons = [];
      for (let i = 0; i < EMOJI_SET.length; i++) {
        const emojiChar = EMOJI_SET[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'emoji-btn';
        btn.textContent = emojiChar;
        btn.dataset.emoji = emojiChar;
        btn.style.cssText = `
          font-size:22px;line-height:1;background:transparent;border:none;
          cursor:pointer;padding:4px;border-radius:8px;touch-action:manipulation;
          flex:0 0 auto;
        `;

        const onBtnDown = (e) => {
            e.preventDefault();
            e.stopPropagation();
            trySend(playerId, emojiChar);
        };
        btn.addEventListener('pointerdown', onBtnDown);
        listeners.push({ el: btn, type: 'pointerdown', fn: onBtnDown });
        buttons.push(btn);
        bar.appendChild(btn);
      }

      const cdLabel = document.createElement('span');
      cdLabel.className = 'emoji-cd-label';
      cdLabel.style.cssText = `
        display:none;font-size:11px;font-weight:700;color:#cbd5e1;
        margin-left:4px;min-width:28px;text-align:center;flex:0 0 auto;
      `;
      bar.appendChild(cdLabel);

      const cdTrack = document.createElement('div');
      cdTrack.style.cssText = `
        position:absolute;left:8px;right:8px;bottom:2px;height:2px;
        background:rgba(148,163,184,0.2);border-radius:2px;overflow:hidden;
        pointer-events:none;
      `;
      const cdFill = document.createElement('div');
      cdFill.style.cssText = `
        width:0%;height:100%;background:#c084fc;transition:width 40ms linear;
      `;
      cdTrack.appendChild(cdFill);
      bar.appendChild(cdTrack);

      seatNodes.set(playerId, { bar, buttons, cdLabel, cdFill });
      root.appendChild(bar);
    }

    if (container && typeof container.appendChild === 'function') {
      container.appendChild(root);
    }
    refresh();
  }

  function destroy() {
    for (let i = 0; i < listeners.length; i++) {
      const { el, type, fn } = listeners[i];
      el.removeEventListener(type, fn);
    }
    listeners.length = 0;
    seatNodes.clear();
    if (root && typeof root.remove === 'function') {
      root.remove();
    }
  }

  return {
    root,
    trySend,
    isReady,
    getCooldownRemaining,
    refresh,
    tick: refresh,
    destroy,
  };
}