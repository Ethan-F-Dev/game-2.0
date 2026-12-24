# Campus MOBA — Project Plan

**Last updated:** T7 — 2026-12-23

## Strategic Decision: Firebase (not CrazyGames) as primary platform

**Decision date:** 2026-12-23
**Status:** Active

### Context

The team is three people:
- **Martin Chan** — founder, art + original lore author, mostly retired from active work
- **Terry** — original coder (past game's `tai`), mostly retired
- **You** — active developer, rewrite lead

Previous game: pure Google Sites → Google Script → GitHub monolith. Retired due to online lag (peer.js + inefficient rendering) and 2v2 infeasibility (game logic bottlenecks).

### Decision

**Go Firebase for online/sync infrastructure.** CrazyGames becomes an optional future variant, deferred.

### Rationale

| Goal | CrazyGames | Firebase |
|---|---|---|
| Real matchmaking | Impossible without backend | RTDB queue |
| Cross-device save | No cloud API for user games | Firestore |
| Sign-in persistence | Forbids custom sign-in | Google/Apple/anon auth |
| Leaderboard | Only if self-hosted | Built in |
| Initial popularity | Distribution boost | No discovery |

The real bottleneck for success is **fun × online play × shareability**, not CrazyGames distribution. A working online 1v1 brawler has more viral potential through Discord/Reddit than a single-player CrazyGames title (compare Pokésurvivor, which went viral organically).

### Feature Flags

`src/ui/FeatureFlags.js`:
- `USE_CLOUD` — Firebase integration (default `false` in T7–T11, `true` in T12)
- `USE_CRAZYGAMES` — CrazyGames SDK (default `false`, optional variant later)
- `USE_LEADERBOARD` — Cloud leaderboard (default `false`, T13)
- `USE_STORY_MODE` — Story mode (default `false`, T16 — very late)

### Storage Strategy

**localStorage first** for achievements/stats (T9), then **Firebase cloud sync** (T12). Use a `Storage` abstraction layer:
```js
export const Storage = {
  save: (key, val) => localStorage.setItem('cm_' + key, JSON.stringify(val)),
  load: (key, fallback) => { try { return JSON.parse(localStorage.getItem('cm_' + key)) ?? fallback; } catch { return fallback; } },
};
```
Migration path: swap `Storage.save/load` to Firebase without touching achievement code.

### Achievement Tracker Timing

**Event-hook based** — consume `world.events[]` (same pattern as VfxManager / AudioManager / processedKeys dedup). Not tick-polling, not post-match-only.

Achievement shape:
```js
{
  id: 'first_blood',
  title: 'First Blood',
  description: 'Land your first KO',
  condition: (event, world, stats) => event.type === 'KO' && event.killerId === 'p1',
}
```

### Why No Gacha / Coins

- Changes game genre (skill-based arena → collection loop)
- Onboarding friction (F2P players leave if heroes locked)
- CrazyGames real-money gacha needs SDK + approval
- Free progression via achievements is cleaner: "Win 5 matches → unlock next hero"

**Alternative if pursued later:** cosmetic-only (skins, emojis) — free-to-earn, never real money, never gameplay.

### Matchmaking Flow (T13 preview)

```
1. Player clicks "Online"
2. Client calls signInAnonymously (once, cached)
3. Client writes to queue: queue/1v1/{uid} = { joinedAt, heroId }
4. Client listens → finds eligible opponent → atomically create match/{id}
5. Both clients see match/{id}, connect via WebRTC (signaling via match/{id}/signals)
6. Match starts when WebRTC connected
```

Room codes (T11 v1) → real matchmaking (T13 v2) layered on top.

## Full Roadmap

| Ticket | Scope | Depends on |
|---|---|---|
| T0 | Freeze & Extract | — |
| T1 | Deterministic Core | T0 |
| T2 | BotController + AI Metadata | T1 |
| T3 | Presentation Layer | T2 |
| T4 | Hero Art | T3 |
| T4.5 | Combat Systems 2.0 | T4 |
| T4.6 | Balance Pass + Type Assignments | T4.5 |
| T5 | Mobile Controls + Same-Device 1v1 | T4.6 |
| T6 | Audio + Icons + Emoji | T5 |
| **T7** | **Page Foundation + Main Page + Animated BG** | T6 |
| T8 | Match Flow (Hero select, mode select, result) | T7 |
| T9 | Achievements + Stats + Settings (localStorage) | T8 |
| T10 | Polish (accessibility, responsiveness, final menu) | T9 |
| T11 | Online P2P (WebRTC + Firebase signaling + room codes) | T10 |
| T12 | Firebase Auth + cloud save + achievements sync | T11 |
| T13 | Real matchmaking + leaderboard | T12 |
| T14 | Roster expansion (2–4 more heroes, gallery) | T13 |
| T15 | 2v2 mode | T14 |
| T16 | Story mode (optional, very late) | T15 |
| *(deferred)* | CrazyGames variant (optional) | any post-T13 |

## Character Art Storage

`public/heroes/{heroId}/`:
- `portrait.png` (512×512) — gallery icon
- `ref.png` — original drawing
- `description.md` — Martin's lore text

Refinement workflow: Martin sends revised PNGs → drop into folder → commit → gallery updates.

## Reference: Pokésurvivor

Solo-dev success. Not perfect at first. Went viral via Discord + Reddit, not CrazyGames. Don't need to be on CrazyGames to succeed.