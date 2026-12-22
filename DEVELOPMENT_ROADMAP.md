# NEON RUSH — Development Roadmap

## Milestone Checklist

### Milestone 1 — Core Foundation & Player Physics
- [x] Initialize Vite + Phaser 3 project structure and documentation.
- [x] Configure responsive canvas, colors, and physics constants.
- [x] Build `PhysicsSystem` with gravity, variable jump height, coyote time, and jump buffer.
- [x] Build `PlayerController` with glowing geometric avatar, squash/stretch, and ground deck.

### Milestone 2 — Obstacles, Collisions & Pattern Generator
- [x] Implement all 6 obstacle types: Spikes, Tall Blocks (rideable tops), Moving Drones, Rotating Hazards, Gaps, and Laser Barriers.
- [x] Implement `ObstaclePatternGenerator` with `EASY`, `MEDIUM`, `HARD`, `EXPERT` tiers.
- [x] Add automated pattern fairness validation (`tests/patternFairness.test.mjs`).

### Milestone 3 — Scoring, Coins & Difficulty Progression
- [x] Implement `ScoreManager` (distance score, coin arcs, multipliers, personal best).
- [x] Smooth speed curve & tier transitions with subtle visual escalation.

### Milestone 4 — Five Power-Ups & HUD Indicators
- [x] Energy Shield (absorbs 1 collision + shatter FX + i-frames).
- [x] Magnet (pulls nearby coins & shards).
- [x] Overdrive (speed boost + extra score multiplier + afterimages).
- [x] Double Jump (airborne second jump while active).
- [x] Slow Motion (reduces world/obstacle speed).
- [x] Animated HUD timer/charge indicators with expiration warning pulse.

### Milestone 5 — Menus, Skins, Trails, Settings & Persistence
- [x] Main Menu over live animated runner background.
- [x] Pause screen & Game Over summary screen (score, distance, coins, best, new-best badge).
- [x] Character Selection screen with 6 unlockable skins & 5 unlockable trails.
- [x] Settings screen (SFX toggle, Music toggle, Screen Shake toggle, Reset Progress).
- [x] `ProgressionManager` with safe `localStorage` persistence.

### Milestone 6 — Visual Polish, Audio & Mobile Controls
- [x] 3-layer synthwave parallax city, horizon sun, starfield, glowing rails, particles, hitstop, and screen shake.
- [x] Procedural Web Audio synthwave music loop + full SFX suite.
- [x] Touch-friendly full-screen tap controls, safe-area padding, and responsive portrait/landscape layout.

### Milestone 7 — QA, Debugging & Optimization
- [x] Run `npm run test:patterns` and verify 0 fairness violations across all speeds.
- [x] Run `npm run build` and verify lightweight clean production bundle.
- [x] Verify headless manager/storage logic and live HTTP preview server (`http://localhost:4173`).
- [x] Manual browser playtest confirmed smooth gameplay.
- [x] Update `PROJECT_CONTEXT.md` with final verified status.

---

## Future Post-Launch Opportunities (Out of Scope for v1)

- Poki / CrazyGames SDK adapter (`sdk.gameplayStart`, rewarded continue ad hook).
- Daily seed challenges & achievement badges.
- Hand-illustrated sprite packs loaded via `AssetManager` override hooks.
- Biome theme switcher (Cyber Harbor, Solar Grid, Void Citadel).
