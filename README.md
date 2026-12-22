# NEON RUSH

> Futuristic neon cyber-arcade endless runner built with **Phaser 3**, **JavaScript (ES Modules)**, **HTML5/CSS**, and **Vite**.

Control **NOVA-CORE**, an agile geometric cyber-runner racing across an endless neon skyline. Time your jumps precisely over spikes, monolith blocks, oscillating drones, rotating diamond saws, laser barriers, and abyss gaps — chain coins, unleash five tactical power-ups, and unlock custom skins and trails.

---

## Quick Start

```bash
# Install dependencies
npm install

# Run the development server
npm run dev

# Run automated obstacle fairness & jump physics tests
npm run test:patterns

# Create a lightweight production build
npm run build

# Preview the production build locally
npm run preview
```

---

## Controls

| Action | Desktop | Mobile / Touch |
| :--- | :--- | :--- |
| **Jump** | `Space` / `↑` / `W` / Left Click | Tap screen |
| **Variable Jump Height** | Hold for higher arc, release early to drop faster | Hold or quick tap |
| **Double Jump** *(power-up)* | Press Jump again while airborne | Tap again while airborne |
| **Pause / Resume** | `P` or `Esc` or HUD Pause button | HUD Pause button |
| **Quick Restart** | `R` (on Game Over) or Restart button | Restart button |

---

## Features

- **Precision Endless Platforming**: Coyote time, jump buffering, variable jump height, squash-and-stretch animations, and crisp forgiving hitboxes.
- **Fair Obstacle Pattern System**: 20+ hand-authored, difficulty-classified patterns (`EASY`, `MEDIUM`, `HARD`, `EXPERT`) combining spikes, tall blocks, moving drones, rotating hazards, abyss gaps, and pulsing laser barriers — mathematically validated for reachable jump arcs and minimum reaction windows.
- **5 Balanced Power-Ups**:
  - **Energy Shield** — absorbs one lethal collision.
  - **Magnet** — pulls nearby coins and energy shards toward you.
  - **Overdrive** — boosts speed and score multiplier for high-risk, high-reward runs.
  - **Double Jump** — enables a mid-air second jump while active.
  - **Slow Motion** — slows obstacle and world speed for precision dodging.
- **Progression & Customization**: Persistent `localStorage` saving (with graceful fallback) for high score, total coins, lifetime distance, 6 unlockable character skins, and 5 unlockable trails.
- **Original Procedural Art & Audio**: 100% local procedural neon canvas textures (easily replaceable with PNG sprites) and a custom Web Audio API synthwave soundtrack + SFX engine with independent toggles.
- **Responsive Design**: Scales smoothly across desktop widescreen, tablets, and mobile portrait/landscape viewports.

---

## Documentation Index

- [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) — Current milestone status, architecture snapshot, decisions, and run commands.
- [GAME_DESIGN_DOCUMENT.md](./GAME_DESIGN_DOCUMENT.md) — Vision, core loop, physics feel, obstacles, power-ups, economy, and visual/audio direction.
- [TECHNICAL_ARCHITECTURE.md](./TECHNICAL_ARCHITECTURE.md) — Modular system map, data flow, hitbox rules, and asset replacement guide.
- [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md) — Milestone plan from prototype to commercial portal readiness (Poki / CrazyGames).

---

## License

Original project code and procedural assets created for **NEON RUSH**. No external runtime assets or account services required.
