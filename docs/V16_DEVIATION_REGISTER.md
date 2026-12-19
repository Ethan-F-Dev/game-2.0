# Campus MOBA — V16 Deviation Register (`legacy/index.html`)

Baseline audit of `legacy_Index.html` (V13 monolith, `2,737` LOC, SHA-256 `6cc7c99028685687fb7accaa1b6b26ba2bc3010c4c37703a0eb4b7486eb91dfb`) against `v16_spec.docx`.

| ID | Severity | Description | Evidence (`legacy/index.html`) | V16 Section |
| :--- | :--- | :--- | :--- | :--- |
| B1 | Critical | Simulation reads DOM (`botDiffSelect`) directly inside `stepBotAI` | line 1652 | §2.1, §4 |
| B2 | Critical | Non-deterministic `Math.random()` called inside combat, KO, Bot AI, passive heal, zone, and projectile simulation instead of seeded `Prng.js` | lines 1540–1561, 1580–1585, 1664, 1778, 1797–1804, 1971–1980, 2016–2021 | §2.1, §4 |
| B3 | Critical | Variable `requestAnimationFrame` timestep using `performance.now()` (`dt = Math.min(0.05, ...)`) instead of fixed 60 Hz (`16.667 ms`) deterministic ticks | lines 2722–2735 | §2.1, §2.10 |
| B4 | Critical | Single-file monolith couples headless logic, Canvas 2D rendering, DOM HUD, Studio, and Input in one `<script>` block with no `src/logic/` / `src/game/` / `src/ui/` separation | lines 588–2736 | §2.1, §4 |
| B5 | Critical | Simulation mutates DOM elements directly (`p1HpText`, `p2HpText`, `p1HpBar`, `matchClockPill`, `p1StateBadge`, `matchBanner`, `resetMatch` selects) inside sim functions | lines 1023–1040, 1602–1609, 2086–2106 | §2.1, §4 |
| B6 | Critical | Arena uses `2400×1440` top-left origin `[0, WORLD_W]` with scrolling camera (`camX`, `camY`) instead of fixed-scale `1280×720` centered at `(0, 0)` (`[-640,+640] × [-360,+360]`) | lines 947–949, 1011–1012, 1995–2003 | §1, §2.2, §2.10 |
| B7 | Critical | No `World.saveState()` / `World.loadState()` serialization; `scheduledHits[]` stores live JS closure callbacks that cannot be snapshotted for Rollback Netcode | lines 994, 1270, 1416, 1471, 1829–1836 | §2.1, §6 (Phase 6B) |
| B8 | Critical | Simulation mutates Canvas 2D offscreen `scarCtx` directly during hit/KO/tick processing instead of emitting deterministic `World.events[]` to `BackgroundManager` | lines 951–953, 1021, 1590–1598, 1613–1641, 1866–1870 | §2.1, §2.5, §2.6, §2.7 |
| B9 | Critical | Missing `ViewportSync` aspect-preserving letterbox scaling and DPR clamping (`<= 2.0`); mouse aim divides raw client coords by stretched `rect.width/height` + `camX/camY` | lines 357, 947, 1173–1178 | §2.10 |
| B10 | High | `abyss_claw` S3 damage (`400×3`), hit timing (`0.26/0.72/1.18s`), stun (`1.55s` on hit 1 vs `27 ticks` on hit 3), `knockupZ` (`0.55` vs `0.72`), and range/arcs (`190`, `171°/130°`) conflict with V16 | lines 1466–1508 | §2.11 (Snippet 7) |
| B11 | High | Skill cooldowns are float seconds (`atk: 0.42s`, `s1: 4.2s`, `s2: 5.0s`) conflicting with V16 integer tick counts (`20`, `216`, `312` ticks) | lines 1263, 1330, 1376, 1434 | §2.11 (Snippet 7) |
| B12 | High | `abyss_claw` S2 hit timings (`0.20/0.34/0.48s`) and `arcZHeight` (`0.78`), plus S3 `arcZHeight` (`0.9`) and `maxDist` (`240`), diverge from V16 (`11/18/25` ticks, `0.75`, `1.0`, `260`) | lines 1405–1414, 1456–1463 | §2.11 (Snippet 7) |
| B13 | High | Fighter state schema uses `angle`, `cd.*`, and flat hero-specific fields (`atkHand`, `hasEmpoweredAtk`, `passiveHealTimer`, `ultActiveTimer`) instead of `facingAngle`, `cooldowns.*`, `customBag`, and `status` | lines 973–1008 | §2.1, §2.6, §2.11 |
| B14 | High | Missing `DamagePipeline.js` 5-stage shield-aware resolution and rollback-safe `World.events[]` (`FIGHTER_HIT` / `FIGHTER_KO` with `eventKey`); `tai` 30% damage reduction is hardcoded inline | lines 1523–1570 | §2.1, §2.5, §2.6 |
| B15 | High | Missing `BuffSystem.js` dirty-flag stat recomputation and `root` / `silence` CC states; only `stunTimer` is implemented | lines 997, 1250, 1529 | §2.1, §2.6 |
| B16 | High | `stepBotAI` branches on hardcoded hero ID (`bot.heroId === 'tai'`) and hardcoded cast distances instead of reading declarative `skill.ai` metadata only | lines 1647–1755 | §2.11, §4, §6 (Phase 3) |
| B17 | High | Character skill logic is hardcoded inside monolithic `castBasicAttack`/`castSkill1`/`castSkill2`/`castSkill3` functions instead of modular `roster/` blueprints composed from the 7 `primitives.js` helpers | lines 1259–1509 | §2.2, §2.11, §4 |
| B18 | High | Missing `VfxManager` object pools and `processedKeys` rollback deduplication; `vfxList`, `particles`, `afterimages`, and `popups` push/splice dynamically every frame | lines 1013, 1542, 2065–2083 | §2.5, §2.6 |
| B19 | High | `hitstopFrames` halts the entire simulation tick inside `updateSimulation` instead of being handled visually in `AnimationController.js` | lines 965, 1536, 1863 | §2.3, §2.10 |
| B20 | Medium | Touch skill buttons (`tP1Atk`–`tP2S3`) are bound twice — both `pointerdown` (`bindTouchSkillButton`) and `onclick` — causing double-trigger risk on hybrid pointer devices | lines 1139–1156, 1189–1196 | §1, §4 (`TouchControls.js`) |
| B21 | Medium | `tabletop90` (`±90°` Left/Right) appears in `tabletopLayoutSelect` UI but has no rotation, HUD layout, or joystick axis-remapping logic (only `tabletop180` flips P2 HP bar) | lines 480, 1110–1115, 2233 | §1 (Tabletop Dual-Orientation) |
| B22 | Medium | `AudioManager.js` is completely absent (no `bgm`/`sfx_combat`/`sfx_ui` buses, mute sync, cooldown throttling, pitch jitter, WebAudio synth fallback, or iOS unlock) | absent | §2.8 |
| B23 | Medium | `IconManager.js` is completely absent (no per-hero `{portrait, passive, atk, s1, s2, s3}` registry, radial cooldown sweeps, or CC lock overlays) | absent | §2.4 |
| B24 | Medium | Rate-Limited Emoji System (`1.5s` / `90-tick` cooldown banter & telegraph layer) is completely absent | absent | §1 |
| B25 | Medium | Studio exporter still labels JSON export as `Copy Pixi.js JSON` (`CampusMOBA-V13`) and `Copy ES Module JS` outputs legacy path `src/game/sprites/heroes/` instead of `src/game/heroes/` | lines 557, 2644–2667 | §3.3, §4 |
| B26 | Medium | Fighter health is drawn as a flat floating rectangle above the sprite instead of orientation-invariant curved radial HP/Shield arcs on the ground ring | lines 2232–2240 | §1 (Silhouette Rule 6), §3.1 |
| B27 | Medium | Missing Developer Mode (`?dev=1`, F9/backtick, 5-tap iPad gesture, `VITE_DEV_TOOLS` tree-shaking gate, tick single-step, `SnapshotExporter.js`); debug toggles live permanently in prod UI | lines 469–490, 956–958 | §5 |
| B28 | Low | `roundTime` counts down to `0` without triggering round end or 1:30 Overtime Sudden-Death / Campus Bell Orb; `roundNum` is declared but never incremented | lines 961–962, 1873–1875 | §2.2, §2.1 (`Mode1v1.js`) |
