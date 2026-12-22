# NEON RUSH — Technical Architecture

## 1. Architectural Principles

- **Modular Separation of Concerns**: Every major game responsibility lives in its own ES module under `src/systems/`.
- **Single Source of Truth**: Physics, speed curves, palette colors, power-up stats, and skin definitions live under `src/config/`.
- **Headless Testability**: `PhysicsSystem` and `ObstaclePatternGenerator` have zero Phaser/DOM dependencies, so automated Node.js tests (`npm run test:patterns`) validate real gameplay math.
- **Replaceable Assets**: All visual sprites are registered by key in `AssetManager.js`, allowing future hand-drawn PNG/SVG sprites to drop in seamlessly.

---

## 2. Module Map

| File | Responsibility |
| :--- | :--- |
| `src/main.js` | Boots Phaser 3 (`Scale.RESIZE`), wires `UIManager`, exposes clean window resize & lifecycle hooks. |
| `src/config/gameConfig.js` | Logical dimensions, ground Y, player physics constants, speed curve, difficulty thresholds, neon color palette. |
| `src/config/powerUpsConfig.js` | Definitions for all 5 power-ups (colors, labels, durations, spawn spacing, icons). |
| `src/config/skinsConfig.js` | Unlockable skins and trails metadata, costs, and color palettes. |
| `src/systems/AssetManager.js` | Procedurally draws crisp high-DPI canvas textures for player skins, spikes, blocks, drones, saws, coins, power-up orbs, particles, and glow rings. |
| `src/systems/AudioManager.js` | Pure Web Audio API engine: background synthwave sequencer + SFX synthesizer + independent SFX/Music toggles + browser autoplay unlock. |
| `src/systems/ProgressionManager.js` | Safe `localStorage` persistence (graceful in-memory fallback), high score, bank coins, lifetime stats, unlocked/equipped skins & trails, settings. |
| `src/systems/ScoreManager.js` | Distance accumulation, coin counts, multiplier calculation (base tier + Overdrive), final run summary & new-best detection. |
| `src/systems/PhysicsSystem.js` | Pure math module: jump arc simulation, max height/distance calculators, coyote time, jump buffer, variable jump cut, AABB/circle/triangle collision checks. |
| `src/systems/ObstaclePatternGenerator.js` | Difficulty-classified pattern library (`EASY`, `MEDIUM`, `HARD`, `EXPERT`) + fairness validator ensuring minimum reaction window and reachable gap/height geometry. |
| `src/systems/ObstacleManager.js` | Spawns, animates, updates, recycles, and renders floor segments (for gaps), obstacles, coin lines, and power-up pickups. |
| `src/systems/PowerUpManager.js` | Manages active timers/charges for Shield, Magnet, Overdrive, Double Jump, and Slow Motion; handles expiration warnings and pickup effects. |
| `src/systems/PlayerController.js` | Player sprite container, dynamic squash/stretch, airborne tilt, spinning inner core, orbiting shield ring, double-jump burst, and selectable trail renderer. |
| `src/systems/GameManager.js` | Central state machine (`MENU`, `PLAYING`, `PAUSED`, `GAMEOVER`), hitstop, screen shake trigger, difficulty tier progression, and UI event emitter. |
| `src/scenes/BootScene.js` | Runs `AssetManager.generateAll(scene)` and transitions cleanly into `GameScene`. |
| `src/scenes/GameScene.js` | Orchestrates parallax cityscape, scrolling neon deck, lighting glow, particle effects, input handling, and main fixed-step-clamped `update()` loop. |
| `src/ui/UIManager.js` | Renders cyber-arcade DOM overlays: Main Menu, HUD (Score, Distance, Coins, Multiplier, Power-Up pills, Pause button), Pause screen, Game Over summary, Character Selection (Skins & Trails), and Settings. |

---

## 3. Data & Update Flow

```text
User Input (Keyboard / Mouse / Touch)
   │
   ▼
GameScene.update(time, delta)  [dt clamped <= 0.05s]
   │
   ├─► GameManager (state check, hitstop timer, effective speed, difficulty tier)
   ├─► PowerUpManager.update(dt)  (timers, Slow Motion factor, Overdrive factor)
   ├─► ObstacleManager.update(dt, effectiveSpeed, groundY)
   │       └─► ObstaclePatternGenerator.nextPattern(tier, speed, physics)
   ├─► PlayerController.update(dt, input, groundSurfaceAtX)
   │       └─► PhysicsSystem (gravity, variable jump, coyote time, jump buffer)
   ├─► Collision Pass (PhysicsSystem exact shapes)
   │       ├─► Solid Tall Block Top  → land safely on block
   │       ├─► Coin / Energy Pickup  → ScoreManager + magnet pull + SFX + burst
   │       ├─► Power-Up Capsule      → PowerUpManager.activate() + SFX + popup
   │       └─► Lethal Hazard / Abyss → Shield absorbs OR GameManager.triggerGameOver()
   ├─► ScoreManager.update(dt, effectiveSpeed, multiplier)
   └─► UIManager.updateHUD(snapshot)  [throttled cleanly for 60fps zero-jank UI]
```

---

## 4. Collision Geometry & Fairness Rules

- **Player**: Forgiving inner AABB inset inside the `44 × 44` visual body (`width: 28`, `height: 32`) so near-misses feel heroic instead of frustrating.
- **Spikes**: Inset upward triangle check (using exact triangle-vs-rect testing) so grazing the empty corner around a spike tip never unfairly kills the player.
- **Tall Blocks**: Dual-zone AABB — the top face acts as a **rideable platform** when descending onto it; only the front/side vertical wall is lethal.
- **Moving Obstacles**: Circle/rounded-rect inset hitbox centered on the drone core.
- **Rotating Hazards**: Circular hitbox at `0.74×` visual radius (blade tips sparkle visually with fair forgiveness).
- **Laser Barriers**: Active beam rectangle only collides when in `ACTIVE` phase; `TELEGRAPH` phase flickers gently at low opacity as a clear warning.
- **Gaps**: Floor segment array determines exact solid floor beneath `player.x` with generous edge margin so players don't drop prematurely.

---

## 5. How to Replace Procedural Art with Custom Sprites

As a developer focused on game art, you can swap any visual in `src/systems/AssetManager.js`:
1. Place your PNG/SVG files in `public/assets/sprites/`.
2. In `BootScene.js`, call `this.load.image('spike', 'assets/sprites/spike.png')` (using the exact texture key listed in `AssetManager.js`).
3. Skip generating that key in `AssetManager` when `scene.textures.exists(key)` is already `true`.
4. All animations, hitboxes, glow effects, and pooling continue working unchanged!
