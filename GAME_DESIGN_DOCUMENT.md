# NEON RUSH — Game Design Document (GDD)

## 1. High Concept

**NEON RUSH** is a fast, precision-focused neon cyber-arcade endless runner where the player pilots **NOVA-CORE**, a sleek geometric energy drone sprinting along a glowing elevated highway inside a futuristic metropolis.

**Core Pillars:**
1. **Ultra-Responsive Feel** — Instant jump response with variable jump height, coyote time, jump buffering, and juicy landing feedback.
2. **Fair Precision** — Every hazard sequence is authored as a pattern and mathematically checked against the player's real jump arc and speed.
3. **High-Contrast Readability** — Dark indigo/purple sky vs. crisp cyan player, bright magenta/red hazards, electric yellow collectibles.
4. **Risk vs. Reward** — High-line coins sit above danger zones; Overdrive multiplies score while demanding sharper reflexes.

---

## 2. Core Gameplay Loop

1. **Start Run** → Camera glides into runner lane at base speed (`390 px/s`).
2. **Read & React** → Approach authored neon obstacle patterns with clear visual telegraphing.
3. **Collect & Chain** → Grab coin arcs and risk-placed energy power-ups.
4. **Escalate** → Speed and pattern complexity scale smoothly across 4 difficulty tiers (`EASY → MEDIUM → HARD → EXPERT`).
5. **Survive / Crash** → Shield absorbs a hit; otherwise crash triggers hitstop, shatter burst, and Game Over stats.
6. **Progress** → Spend persistent coins to unlock new geometric skins and light trails, then jump straight back in (`R` / tap).

---

## 3. Player Physics & Game Feel

Using a consistent logical world space (`1280 × 720` baseline scaled responsively):

| Parameter | Value | Purpose |
| :--- | :--- | :--- |
| Player Size | `44 × 44 px` | Bold silhouette on desktop & mobile |
| Hitbox Inset | `8 px` sides, `6 px` top/bottom | Fair, player-favoring collision box |
| Gravity | `2350 px/s²` | Snappy, non-floaty arcade arc |
| Jump Velocity | `-840 px/s` | Clears ~150 px max height comfortably |
| Variable Jump Cut | `0.48×` upward vel on early release | Tight low-hops over single spikes |
| Fall Gravity Boost | `1.18×` while descending | Crisp, punchy landing feel |
| Coyote Time | `0.10 s` | Forgiving jump shortly after running off a gap |
| Jump Buffer | `0.12 s` | Queues jump pressed slightly before touching ground |
| Speed Range | `390 → 790 px/s` | Smooth logarithmic ramp with safe ceiling |

---

## 4. Obstacle Taxonomy

| Obstacle | Visual Silhouette | Hazard Role | Counterplay |
| :--- | :--- | :--- | :--- |
| **Spike** | Glowing magenta plasma pyramid | Ground precision check | Quick tap or full jump |
| **Tall Block** | Neon indigo monolith with cyan/magenta edge & solid top | Platform / elevation obstacle | Jump onto top or leap over |
| **Moving Obstacle** | Oscillating cyber-drone / hovering block | Timing-based moving hazard | Read vertical oscillation & time arc |
| **Rotating Hazard** | Spinning diamond sawblade with pulsing core | Distinct radial threat | Generous clearance arc jump |
| **Gap** | Missing deck section with crimson abyss glow | Precision edge leap | Jump near lip (coyote time helps!) |
| **Laser Barrier** | Pulsing horizontal/vertical beam with emitter nodes | Timing / rhythm barrier | Jump through safe window or hop over |

### Pattern Difficulty Tiers

- **EASY** (0m+): Single spikes, safe gaps, low coin arcs, intro tall block step-ups.
- **MEDIUM** (250m+): Double spikes, moving drones, saw + coin bait arcs, tall block chains, safe laser gates.
- **HARD** (700m+): Spaced multi-jumps, rotating hazard + spike combos, gap-to-block precision sequences, alternating lasers.
- **EXPERT** (1400m+): High-tempo combined gauntlets with calculated landing zones and rewarding coin lines.

---

## 5. Power-Up System

All five power-ups spawn as glowing floating hex-capsules placed on reachable lines (never inside unavoidable hazards):

| Power-Up | Color | Mechanic | Duration / Charge | Risk/Reward Balance |
| :--- | :--- | :--- | :--- | :--- |
| **Energy Shield** | Cyan `#00f5ff` | Absorbs 1 collision with shatter burst + `1.0 s` i-frames | 1 Charge (doesn't stack) | Safe buffer, disappears on hit |
| **Magnet** | Yellow `#ffe600` | Smoothly attracts coins within `280 px` radius | `9.0 s` | Boosts coin economy safely |
| **Overdrive** | Orange-Magenta `#ff6b00` | `1.32×` speed + `+100%` score multiplier + neon afterimages | `6.5 s` | Faster reaction required — high score burst! |
| **Double Jump** | Lime `#4dff88` | Allows 1 extra jump while airborne (resets on land) | `12.0 s` | Enables clutch recoveries & high coin arcs |
| **Slow Motion** | Violet `#c06cff` | Slows obstacles/world scroll to `0.58×` speed | `7.0 s` | Great for tough patterns, lowers tempo temporarily |

Expiration warning: Power-up HUD pill and player aura pulse during the final `2.0 s`.

---

## 6. Scoring, Multiplier & Progression Economy

- **Distance Score**: `distance (m) × baseMultiplier × overdriveMultiplier`
- **Base Multiplier**: Scales with run tier (`1×` → `1.5×` → `2×` → `3×`).
- **Coin Value**: `+25` score points (multiplied by active multiplier) and `+1` persistent bank coin.
- **Near-Miss / Safe Landing Spark**: Clean landings and high-speed runs boost visual excitement.

### Unlockable Skins (6)
1. **NOVA-CORE** (Free) — Classic cyan/magenta geometric core.
2. **SOLAR FLARE** (75 coins) — Gold/crimson prism runner.
3. **PHANTOM** (150 coins) — Electric violet stealth octagon.
4. **VERDANT** (250 coins) — Toxic-mint emerald shard.
5. **CHROME ZERO** (400 coins) — Silver-ice holographic diamond.
6. **APEX PRIME** (650 coins) — Royal magenta-gold radiant star core.

### Unlockable Trails (5)
1. **PULSE LINE** (Free) — Clean tapered neon ribbon.
2. **STAR DUST** (60 coins) — Sparkling cyber-pixel motes.
3. **AFTERIMAGE** (140 coins) — Translucent ghost silhouettes.
4. **PLASMA ARC** (240 coins) — High-energy zigzag lightning sparks.
5. **PRISM WAKE** (450 coins) — Shifting rainbow-synthwave comet stream.

---

## 7. Visual & Audio Direction

- **Palette**:
  - Deep sky: `#08061a` → `#170b38` → `#2a1052`
  - Primary Accent (Player / Safe / UI): `#00f5ff` (Cyan)
  - Hazard Accent: `#ff2a6d` / `#ff2df7` (Magenta-Crimson)
  - Collectible Accent: `#ffe600` (Cyber Yellow)
  - Supportive Accents: `#4dff88` (Lime), `#c06cff` (Violet), `#ff6b00` (Overdrive Orange)
- **3-Layer Parallax Cityscape**: Distant glowing synthwave sun & starfield, mid-ground monolith towers with lit windows, foreground elevated skyline girders + scrolling neon highway deck.
- **Audio**: Synthesized 128 BPM cyber-arcade bass & arpeggio music loop (softly tempo-shifts during Slow Motion / Overdrive) + crisp procedural SFX for jump, double jump, land, coin, power-up, shield shatter, collision, game over, and UI clicks.

---

## 8. Portal Readiness (Poki / CrazyGames)

- Instant load, zero external CDNs, lightweight Vite production bundle.
- Single clear `Play` call-to-action on launch.
- Clean state lifecycle (`MENU`, `PLAYING`, `PAUSED`, `GAMEOVER`) ready for future SDK ad/pause hooks (`pauseGame()`, `resumeGame()`).
- Safe-area and portrait/landscape responsive layout.
