import { PLAYER_PHYSICS } from '../config/gameConfig.js';

/**
 * Pure physics and collision module (zero Phaser/DOM dependencies).
 * Used both by the game loop and automated pattern fairness tests.
 */

export function computeJumpEnvelope(speed, physics = PLAYER_PHYSICS) {
  const g = physics.gravity;
  const gFall = physics.gravity * physics.fallGravityMultiplier;
  const v0 = Math.abs(physics.jumpVelocity);

  const timeToApex = v0 / g;
  const maxHeight = (v0 * v0) / (2 * g);
  const timeToDescend = Math.sqrt((2 * maxHeight) / gFall);
  const totalAirTime = timeToApex + timeToDescend;
  const horizontalRange = speed * totalAirTime;

  // Height of a short tap (jump cut applied right after launch)
  const vCut = v0 * physics.jumpCutMultiplier;
  const shortHopHeight = (vCut * vCut) / (2 * g);

  return {
    timeToApex,
    timeToDescend,
    totalAirTime,
    maxHeight,
    shortHopHeight,
    horizontalRange
  };
}

/**
 * Computes player height at elapsed time t during a full jump.
 */
export function jumpHeightAt(t, physics = PLAYER_PHYSICS) {
  if (t <= 0) return 0;
  const g = physics.gravity;
  const gFall = physics.gravity * physics.fallGravityMultiplier;
  const v0 = Math.abs(physics.jumpVelocity);
  const tApex = v0 / g;

  if (t <= tApex) {
    return Math.max(0, v0 * t - 0.5 * g * t * t);
  }
  const maxH = (v0 * v0) / (2 * g);
  const td = t - tApex;
  return Math.max(0, maxH - 0.5 * gFall * td * td);
}

/**
 * Steps vertical kinematics with variable jump height and fall gravity boost.
 */
export function stepVerticalVelocity(vy, dt, isJumpHeld, wasJumpReleased, physics = PLAYER_PHYSICS) {
  let nextVy = vy;
  if (wasJumpReleased && nextVy < 0) {
    nextVy *= physics.jumpCutMultiplier;
  }
  const grav = nextVy < 0 ? physics.gravity : physics.gravity * physics.fallGravityMultiplier;
  // Extra gravity if player releases jump early while rising for crisp control
  const controlMult = nextVy < 0 && !isJumpHeld ? 1.25 : 1.0;
  nextVy = Math.min(physics.maxFallSpeed, nextVy + grav * controlMult * dt);
  return nextVy;
}

/**
 * Returns player's forgiving inner AABB hitbox from center-bottom position.
 */
export function getPlayerHitbox(playerX, playerBottomY, size, physics = PLAYER_PHYSICS) {
  const halfW = size * 0.5 - physics.hitboxInsetX;
  const left = playerX - halfW;
  const right = playerX + halfW;
  const top = playerBottomY - size + physics.hitboxInsetTop;
  const bottom = playerBottomY - physics.hitboxInsetBottom;
  return { left, right, top, bottom, width: right - left, height: bottom - top };
}

/**
 * Axis-aligned bounding box overlap check.
 */
export function rectsOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/**
 * Circle vs AABB overlap check (used for rotating saws & drones).
 */
export function circleRectOverlap(cx, cy, radius, rect) {
  const closestX = Math.max(rect.left, Math.min(cx, rect.right));
  const closestY = Math.max(rect.top, Math.min(cy, rect.bottom));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

/**
 * Forgiving upward-pointing spike triangle vs AABB check.
 * Checks horizontal overlap against the narrowed triangle width at the player's bottom Y.
 */
export function spikeRectOverlap(spikeCenterX, spikeBaseY, spikeW, spikeH, rect) {
  const topY = spikeBaseY - spikeH;
  // Quick vertical reject
  if (rect.bottom <= topY || rect.top >= spikeBaseY) return false;
  // Quick horizontal reject (with inset forgiveness)
  const insetW = spikeW * 0.72;
  const halfBase = insetW * 0.5;
  if (rect.right <= spikeCenterX - halfBase || rect.left >= spikeCenterX + halfBase) return false;

  // Test the lowest Y of the player rect intersecting the triangle slope
  const sampleY = Math.min(spikeBaseY, rect.bottom);
  const progressFromTop = Math.max(0, Math.min(1, (sampleY - topY) / spikeH));
  const halfWidthAtY = halfBase * progressFromTop;
  return rect.right > spikeCenterX - halfWidthAtY && rect.left < spikeCenterX + halfWidthAtY;
}
