import assert from 'node:assert/strict';
import { PLAYER_PHYSICS, SPEED } from '../src/config/gameConfig.js';
import {
  ObstaclePatternGenerator,
  PATTERN_TEMPLATES,
  validatePattern
} from '../src/systems/ObstaclePatternGenerator.js';
import {
  circleRectOverlap,
  computeJumpEnvelope,
  getPlayerHitbox,
  spikeRectOverlap
} from '../src/systems/PhysicsSystem.js';

const testSpeeds = [SPEED.base, 480, 580, 680, SPEED.max, SPEED.max * SPEED.overdriveFactor];
const generator = new ObstaclePatternGenerator();

console.log('--- NEON RUSH Pattern Fairness & Physics Test Suite ---');

// 1. Validate jump envelope sanity
const baseEnv = computeJumpEnvelope(SPEED.base, PLAYER_PHYSICS);
assert.ok(baseEnv.maxHeight > 130 && baseEnv.maxHeight < 180, 'Base jump height should be crisp (130-180px)');
assert.ok(baseEnv.shortHopHeight < baseEnv.maxHeight * 0.45, 'Variable jump cut should give noticeably lower hop');
console.log(
  `Jump envelope @ ${SPEED.base}px/s -> maxH=${baseEnv.maxHeight.toFixed(1)}px, shortH=${baseEnv.shortHopHeight.toFixed(1)}px, airT=${baseEnv.totalAirTime.toFixed(3)}s, reach=${baseEnv.horizontalRange.toFixed(1)}px`
);

// 2. Validate every pattern template across every speed tier (including Overdrive)
let checks = 0;
for (const speed of testSpeeds) {
  for (const tpl of PATTERN_TEMPLATES) {
    const pattern = generator.buildPattern(tpl, speed, PLAYER_PHYSICS);
    const result = validatePattern(pattern, speed, PLAYER_PHYSICS);
    assert.ok(
      result.valid,
      `Pattern ${tpl.id} failed @ ${speed}px/s: ${result.issues.join('; ')}`
    );
    checks++;
  }
}
console.log(`Validated ${PATTERN_TEMPLATES.length} templates across ${testSpeeds.length} speeds (${checks} checks) — ALL FAIR!`);

// 3. Ensure spike & circle collision helpers are forgiving yet accurate
const pRect = getPlayerHitbox(200, 500, 44, PLAYER_PHYSICS);
assert.equal(spikeRectOverlap(200, 500, 38, 40, pRect), true, 'Player standing on spike must collide');
assert.equal(spikeRectOverlap(200, 500, 38, 40, getPlayerHitbox(200, 450, 44, PLAYER_PHYSICS)), false, 'Player jumping well above spike must be safe');
assert.equal(circleRectOverlap(200, 480, 18, pRect), true, 'Overlapping saw circle must collide');
assert.equal(circleRectOverlap(250, 480, 18, pRect), false, 'Distant saw circle must be safe');
console.log('Collision geometry checks passed.');

// 4. Verify difficulty tier gating
assert.deepEqual(generator.getAllowedTiers('EASY'), ['EASY']);
assert.deepEqual(generator.getAllowedTiers('MEDIUM'), ['EASY', 'MEDIUM']);
assert.deepEqual(generator.getAllowedTiers('HARD'), ['EASY', 'MEDIUM', 'HARD']);
assert.deepEqual(generator.getAllowedTiers('EXPERT'), ['EASY', 'MEDIUM', 'HARD', 'EXPERT']);
console.log('Difficulty tier gating passed.');

// 5. Verify no consecutive duplicate patterns over 200 draws
let prev = null;
for (let i = 0; i < 200; i++) {
  const p = generator.nextPattern('EXPERT', 600, PLAYER_PHYSICS);
  assert.notEqual(p.id, prev, `Consecutive duplicate pattern: ${p.id}`);
  prev = p.id;
}
console.log('Non-repeating sequence test (200 draws) passed.');
console.log('SUCCESS: All tests passed!');
