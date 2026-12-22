// src/ui/TouchControls.js — Virtual joystick + MOBA arc skill buttons for one player

const ANCHOR_CSS = {
  'bottom-left': 'bottom:20px;left:20px;',
  'bottom-right': 'bottom:20px;right:20px;',
  'top-left': 'top:20px;left:20px;',
  'top-right': 'top:20px;right:20px;',
};

export function createTouchControls({
  container,
  playerId,
  onMove,
  onCast,
  anchor = 'bottom-left',
  buttonsAnchor = null,
  rotated = false,
  visible = true,
}) {
  const joyAnchorCss = ANCHOR_CSS[anchor] || ANCHOR_CSS['bottom-left'];
  const btnAnchorCss = ANCHOR_CSS[buttonsAnchor || anchor] || ANCHOR_CSS['bottom-right'];

  // Full-viewport pass-through layer so joystick and button cluster anchor independently
  const root = document.createElement('div');
  root.className = 'touch-controls';
  root.dataset.player = playerId;
  root.dataset.rotated = rotated ? 'true' : 'false';
  root.style.cssText = 'position:absolute;inset:0;z-index:50;pointer-events:none;';
  root.style.display = visible ? 'block' : 'none';

  // Virtual joystick (110x110, screen-aligned so knob tracks physical finger direction)
  const joy = document.createElement('div');
  joy.className = 'touch-joystick';
  joy.style.cssText = `
    position:absolute;${joyAnchorCss}width:110px;height:110px;
    border-radius:50%;background:rgba(30,41,59,0.45);
    border:2px solid rgba(148,163,184,0.5);
    pointer-events:auto;touch-action:none;
  `;

  const knob = document.createElement('div');
  knob.className = 'touch-joystick-knob';
  knob.style.cssText = `
    position:absolute;width:44px;height:44px;border-radius:50%;
    background:rgba(216,180,254,0.75);
    left:31px;top:31px;pointer-events:none;
  `;
  joy.appendChild(knob);
  root.appendChild(joy);

  let activePointerId = null;
  const maxR = 34;

  const handleJoyMove = (e) => {
    const rect = joy.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    onMove(dx / maxR, dy / maxR);
  };

  const onJoyDown = (e) => {
    if (activePointerId !== null) return;
    activePointerId = e.pointerId;
    joy.setPointerCapture?.(activePointerId);
    e.preventDefault();
    e.stopPropagation();
    handleJoyMove(e);
  };

  const onJoyMove = (e) => {
    if (e.pointerId !== activePointerId) return;
    e.preventDefault();
    handleJoyMove(e);
  };

  const onJoyUp = (e) => {
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
    knob.style.transform = 'translate(0px,0px)';
    onMove(0, 0);
  };

  joy.addEventListener('pointerdown', onJoyDown);
  joy.addEventListener('pointermove', onJoyMove);
  joy.addEventListener('pointerup', onJoyUp);
  joy.addEventListener('pointercancel', onJoyUp);

  // Skill buttons cluster: 1 big 80x80 ATK at corner + 3 smaller 48x48 skills in an arc
  // When rotated=true (dual_180 P2 at top-left), rotating 180deg places ATK at top-left corner
  // with all labels right-side-up from P2's seat.
  const buttons = document.createElement('div');
  buttons.className = 'touch-buttons';
  buttons.style.cssText = `
    position:absolute;${btnAnchorCss}
    width:148px;height:148px;
    pointer-events:none;touch-action:none;
  ` + (rotated ? 'transform:rotate(180deg);' : '');

  const slots = [
    {
      slot: 'atk',
      label: 'ATK',
      size: 80,
      fontSize: 15,
      right: 0,
      bottom: 0,
      color: '#a855f7',
      bg: 'rgba(59,24,95,0.88)',
      activeBg: 'rgba(147,51,234,0.96)',
    },
    {
      slot: 's1',
      label: 'S1',
      size: 48,
      fontSize: 11,
      right: 92,
      bottom: 6,
      color: '#7e22ce',
      bg: 'rgba(36,21,59,0.85)',
      activeBg: 'rgba(126,34,206,0.95)',
    },
    {
      slot: 's2',
      label: 'S2',
      size: 48,
      fontSize: 11,
      right: 72,
      bottom: 70,
      color: '#7e22ce',
      bg: 'rgba(36,21,59,0.85)',
      activeBg: 'rgba(126,34,206,0.95)',
    },
    {
      slot: 's3',
      label: 'S3',
      size: 48,
      fontSize: 11,
      right: 8,
      bottom: 92,
      color: '#c026d3',
      bg: 'rgba(46,16,74,0.88)',
      activeBg: 'rgba(192,38,211,0.95)',
    },
  ];

  const btnHandlers = [];
  for (const cfg of slots) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `touch-btn touch-btn-${cfg.slot}`;
    btn.textContent = cfg.label;
    btn.style.cssText = `
      position:absolute;right:${cfg.right}px;bottom:${cfg.bottom}px;
      width:${cfg.size}px;height:${cfg.size}px;border-radius:50%;
      border:2px solid ${cfg.color};background:${cfg.bg};color:#fff;
      font-weight:800;font-size:${cfg.fontSize}px;
      pointer-events:auto;touch-action:manipulation;cursor:pointer;
      box-shadow:0 4px 12px rgba(0,0,0,0.45);
    `;
    const onBtnDown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      btn.style.background = cfg.activeBg;
      onCast(cfg.slot);
    };
    const onBtnUp = () => {
      btn.style.background = cfg.bg;
    };
    btn.addEventListener('pointerdown', onBtnDown);
    btn.addEventListener('pointerup', onBtnUp);
    btn.addEventListener('pointercancel', onBtnUp);
    btn.addEventListener('pointerleave', onBtnUp);
    btnHandlers.push({ btn, onBtnDown, onBtnUp });
    buttons.appendChild(btn);
  }
  root.appendChild(buttons);

  container.appendChild(root);

  return {
    root,
    setVisible(v) {
      root.style.display = v ? 'block' : 'none';
    },
    destroy() {
      joy.removeEventListener('pointerdown', onJoyDown);
      joy.removeEventListener('pointermove', onJoyMove);
      joy.removeEventListener('pointerup', onJoyUp);
      joy.removeEventListener('pointercancel', onJoyUp);
      for (const { btn, onBtnDown, onBtnUp } of btnHandlers) {
        btn.removeEventListener('pointerdown', onBtnDown);
        btn.removeEventListener('pointerup', onBtnUp);
        btn.removeEventListener('pointercancel', onBtnUp);
        btn.removeEventListener('pointerleave', onBtnUp);
      }
      root.remove();
    },
  };
}