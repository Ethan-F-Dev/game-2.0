// src/ui/ThemeConfig.js — Editable theme: title, background demo, menu items

export const THEME = {
  title: {
    main: '巔峰對決',
    version: '2.0',
    versionStyle: 'neon',   // 'neon' (flicker animation) | 'static'
    subtitle: 'demo',
    subtitleOnOwnLine: true,
  },
  background: {
    type: 'arena-demo',     // 'arena-demo' | 'color' | 'static'
    heroA: 'tai',           // P1 in demo (cyan, left)
    heroB: 'abyss_claw',    // P2 in demo (crimson, right)
    aiDifficulty: 'normal',
    opacity: 0.35,
    canvasSize: { w: 1280, h: 720 },
    fps: 30,
    holdAfterMatchTicks: 60,  // victory hold before fade-out & restart
  },
  menu: {
    items: [
      { id: 'online', label: '🌐 線上對戰', enabled: false },  // T11
      { id: 'bot',    label: '🤖 AI 對戰',  enabled: true },
      { id: 'dual',   label: '👥 雙人同機', enabled: true },
    ],
  },
};