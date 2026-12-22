# NEON RUSH — Project Context

> Living status document updated at every major milestone.

## Current Status

- **Current Milestone**: Milestone 7 — QA, Debugging & Optimization (Complete; ready to play & launch!)
- **Overall State**: Full playable build verified with automated pattern fairness tests (102/102 passed), headless manager/storage verification, clean Vite production build (`23.87 kB` gzipped game code), and live preview server serving HTTP 200 at `http://localhost:4173`.
- **Last Updated**: 2026-12-22

---

## Project Structure

```text
g:\Game Dev\Neon Run\
├── index.html
├── package.json
├── vite.config.js
├── public/
│   └── favicon.svg
├── tests/
│   └── patternFairness.test.mjs
├── src/
│   ├── main.js
│   ├── styles.css
│   ├── config/
│   │   ├── gameConfig.js
│   │   ├── powerUpsConfig.js
│   │   └── skinsConfig.js
│   ├── systems/
│   │   ├── AssetManager.js
│   │   ├── AudioManager.js
│   │   ├── GameManager.js
│   │   ├── ObstacleManager.js
│   │   ├── ObstaclePatternGenerator.js
│   │   ├── PhysicsSystem.js
│   │   ├── PlayerController.js
│   │   ├── PowerUpManager.js
│   │   ├── ProgressionManager.js
│   │   └── ScoreManager.js
│   ├── scenes/
│   │   ├── BootScene.js
│   │   └── GameScene.js
│   └── ui/
│       └── UIManager.js
├── README.md
├── PROJECT_CONTEXT.md
├── GAME_DESIGN_DOCUMENT.md
├── DEVELOPMENT_ROADMAP.md
└── TECHNICAL_ARCHITECTURE.md
```

---

## Completed Features

- [x] **Milestone 1 — Core Foundation**: Responsive Phaser 3 canvas (`Scale.RESIZE`), config constants, `PhysicsSystem` (gravity, variable jump height, fall boost, coyote time, jump buffer), `PlayerController` with geometric neon runner, squash/stretch, tilt, and sprint bobbing.
- [x] **Milestone 2 — Obstacles & Patterns**: All 6 hazard types (Spikes, rideable Tall Blocks, Moving Drones, Rotating Saws, Abyss Gaps, pulsing Laser Barriers with telegraphing) + 17 parametric pattern templates classified across `EASY`, `MEDIUM`, `HARD`, and `EXPERT` with automated fairness validation (`npm run test:patterns`).
- [x] **Milestone 3 — Scoring & Progression**: Distance tracking, coin arcs, bonus Energy Orbs (`+3` coins), base tier multiplier (`1.0×` → `3.0×`), Overdrive `×2.0` multiplier, smooth speed ramp.
- [x] **Milestone 4 — Five Power-Ups**: Energy Shield (1-hit shatter + i-frames), Magnet (coin/orb pull), Overdrive (speed + score multiplier + speed lines + afterimages), Double Jump (airborne second jump), Slow Motion (world tempo shift + violet vignette) with animated HUD bars and expiration warnings.
- [x] **Milestone 5 — Screens, Skins, Trails & Persistence**: Main Menu over live runner canvas, HUD, Pause, Game Over (score, distance, coins, best, new-best badge), Character Selection (6 skins + 5 trails with live SVG previews), Settings (SFX, Music, Screen Shake, inline Reset Confirm), safe `localStorage` persistence with graceful fallback.
- [x] **Milestone 6 — Visual Polish & Audio**: 3-layer synthwave parallax skyline, segmented glowing sun, twinkling starfield, neon scrolling deck with gap cutouts, particle bursts, hitstop, screen shake, floating popups, procedural Web Audio API synthwave music loop + full SFX engine, mobile tap controls & responsive breakpoints.
- [x] **Milestone 7 — QA & Optimization**:
  - `npm run test:patterns`: 17 templates × 6 speeds (102 checks) passed, collision geometry checks passed, tier gating & non-repeating sequence passed.
  - Headless Node checks passed for `GameManager`, `ScoreManager`, `PowerUpManager` (including Overdrive/Slow-Mo mutual exclusion & expiration), and `ProgressionManager` (including blocked `localStorage` fallback).
  - `npm run build`: clean production bundle (`index.html` 0.81 kB, CSS 11.44 kB / 3.18 kB gz, game JS 85.50 kB / 23.87 kB gz, split Phaser chunk 339.84 kB gz).

## Outstanding Tasks

- None for v1.0.0 release!
- Optional future enhancements: custom hand-drawn PNG/SVG sprite overrides in `public/assets/sprites/` via `BootScene.js`, and Poki / CrazyGames SDK integration.

## Known Bugs

- None detected. (During review, added explicit `Phaser` import, fixed sprite base scale preservation during squash/stretch, and paced ghost trail emission cleanly in `PlayerController.js`.)

## Technical Decisions

1. **Zero external runtime dependencies (beyond Phaser 3)**: All textures generated locally in `AssetManager` (offscreen Canvas → Phaser textures) and all audio synthesized via Web Audio API in `AudioManager`. Fast load, offline-ready, Poki/CrazyGames-friendly.
2. **Modular Asset Replacement**: Custom PNG/SVG artwork placed in `public/assets/sprites/` and loaded in `BootScene` automatically overrides matching procedural keys in `AssetManager`.
3. **Pattern-First Spawning**: `ObstaclePatternGenerator` derives gap widths, spacing, and recovery zones from the live jump envelope (`computeJumpEnvelope`) and rejects any unsafe pattern with a fail-safe fallback.
4. **Decoupled DOM UI Overlay**: Crisp, accessible, responsive cyber-arcade overlays rendered in `UIManager` with throttled HUD updates (~20 Hz) for smooth 60 FPS canvas gameplay.
5. **Graceful `localStorage` Persistence**: `ProgressionManager` probes storage availability and wraps reads/writes in `try/catch` with in-memory fallback.

## Commands to Run and Test

```bash
npm install
npm run dev
npm run test:patterns
npm run build
npm run preview
```
