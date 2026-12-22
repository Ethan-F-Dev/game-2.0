// src/ui/ModeSelector.js — Mode selector UI (bot_1v1 | dual_180)

import { MODES } from './LayoutManager.js';

export function createModeSelector({ container, initialMode = MODES.BOT_1V1, onChange }) {
  const root = document.createElement('div');
  root.className = 'mode-selector';
  root.style.cssText = `
    position:fixed;top:8px;left:50%;transform:translateX(-50%);
    display:flex;gap:6px;z-index:60;background:rgba(15,23,42,0.85);
    padding:6px;border-radius:8px;border:1px solid #334166;
    pointer-events:auto;
  `;

  const labels = {
    [MODES.BOT_1V1]: '🤖 Bot 1v1',
    [MODES.DUAL_180]: '👥 2P 180°',
  };

  let current = initialMode;
  const buttons = {};

  for (const mode of Object.values(MODES)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = labels[mode];
    btn.dataset.mode = mode;
    btn.style.cssText = `
      padding:6px 10px;font-size:11px;font-weight:700;border-radius:6px;
      border:1px solid #334166;background:#1a2238;color:#cbd5e1;cursor:pointer;
      touch-action:manipulation;
    `;
    btn.addEventListener('click', () => {
      if (mode === current) return;
      current = mode;
      updateActive();
      onChange(mode);
    });
    buttons[mode] = btn;
    root.appendChild(btn);
  }

  function updateActive() {
    for (const [mode, btn] of Object.entries(buttons)) {
      if (mode === current) {
        btn.style.background = '#4c1d95';
        btn.style.borderColor = '#d8b4fe';
        btn.style.color = '#ffffff';
      } else {
        btn.style.background = '#1a2238';
        btn.style.borderColor = '#334166';
        btn.style.color = '#cbd5e1';
      }
    }
  }
  updateActive();

  container.appendChild(root);

  return {
    root,
    setMode(mode) {
      current = mode;
      updateActive();
    },
    destroy() {
      root.remove();
    },
  };
}