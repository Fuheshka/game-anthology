import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CANVAS_HEIGHT,
  FINISH_X,
  MAX_PLAYER_DIST,
  createDontDropState,
  getDistanceProgress,
  stepDontDrop,
  tryJump
} from '../games/dont-drop/logic.js';
import {
  GOAL_COUNT,
  createCatapultState,
  fireCatapult,
  stepCatapult,
  triggerBallJump
} from '../games/cat-catapult/logic.js';

test('dont-drop players settle on start platform, jump, and enforce plank max distance', () => {
  let state = createDontDropState();

  // Settle onto the starting solid platform (y = 460)
  for (let i = 0; i < 20; i++) {
    state = stepDontDrop(state, { p1Move: 0, p2Move: 0 }, 1 / 60).state;
  }
  assert.equal(state.p1.grounded, true);
  assert.equal(state.p2.grounded, true);

  // Player 1 jumps
  const jumpRes = tryJump(state, 'p1');
  assert.equal(jumpRes.jumped, true);
  state = jumpRes.state;
  assert.equal(state.p1.grounded, false);
  assert.ok(state.p1.vy < -500);

  // Pulling in opposite directions cannot exceed MAX_PLAYER_DIST
  for (let i = 0; i < 90; i++) {
    state = stepDontDrop(state, { p1Move: -1, p2Move: 1 }, 1 / 60).state;
  }
  const separation = Math.hypot(state.p2.x - state.p1.x, state.p2.y - state.p1.y);
  assert.ok(separation <= MAX_PLAYER_DIST + 0.5);
});

test('dont-drop bounce pad launches player upward and emits bounce event', () => {
  let state = createDontDropState();
  state.p1.x = 1350;
  state.p1.y = 400;
  state.p1.vy = 100;
  state.p2.x = 1480;
  state.p2.y = 320;
  state.p2.grounded = true;
  state.cameraX = 950;

  let bounced = false;
  for (let i = 0; i < 20; i++) {
    const res = stepDontDrop(state, { p1Move: 0, p2Move: 0 }, 1 / 60);
    state = res.state;
    if (res.events.bounces.length > 0) {
      bounced = true;
      break;
    }
  }
  assert.equal(bounced, true);
  assert.ok(state.p1.vy < -700);
});

test('dont-drop ends in gameover when cargo slides off plank or player falls into pit', () => {
  // Cargo sliding off plank
  let slideState = createDontDropState();
  slideState.cargo.u = 1.04;
  slideState.cargo.vu = 2.0;
  const slideStep = stepDontDrop(slideState, { p1Move: 0, p2Move: 0 }, 1 / 60);
  assert.equal(slideStep.state.gameState, 'gameover');
  assert.equal(slideStep.state.reasonKey, 'fellOff');
  assert.equal(slideStep.state.cargo.hp, 0);

  // Falling into abyss
  let pitState = createDontDropState();
  pitState.p1.y = CANVAS_HEIGHT + 80;
  const pitStep = stepDontDrop(pitState, { p1Move: 0, p2Move: 0 }, 1 / 60);
  assert.equal(pitStep.state.gameState, 'gameover');
  assert.equal(pitStep.state.reasonKey, 'fellPit');
});

test('dont-drop wins when both players pass FINISH_X', () => {
  let state = createDontDropState();
  state.p1.x = FINISH_X + 10;
  state.p1.y = 390;
  state.p2.x = FINISH_X + 120;
  state.p2.y = 390;
  state.cameraX = FINISH_X - 400;

  const res = stepDontDrop(state, { p1Move: 0, p2Move: 0 }, 1 / 60);
  assert.equal(res.state.gameState, 'won');
  assert.equal(res.events.won, true);
  assert.equal(getDistanceProgress(res.state), FINISH_X);
});

test('cat-catapult ball jumps, launches cat with recoil, and adjusts aim/power', () => {
  let state = createCatapultState(() => 0.5);

  const jumpRes = triggerBallJump(state);
  assert.equal(jumpRes.jumped, true);
  state = jumpRes.state;
  assert.equal(state.ball.grounded, false);
  assert.ok(state.ball.vy < -500);

  // Aim and power adjustment
  state = stepCatapult(state, { aimDelta: -1, powerDelta: 1 }, 0.2, () => 0.5).state;
  assert.ok(state.cat.aimAngle < -0.75);
  assert.ok(state.cat.power > 0.68);

  const fireRes = fireCatapult(state);
  assert.equal(fireRes.fired, true);
  assert.equal(fireRes.state.cat.state, 'flying');
  assert.ok(fireRes.state.ball.vx < 0);
});

test('cat-catapult scores hits, penalizes bomb hits, wins at GOAL_COUNT, and loses on timeout', () => {
  // Normal target hit -> score increments and wins on 12th hit
  let hitState = createCatapultState(() => 0.5);
  hitState.scoreCount = GOAL_COUNT - 1;
  hitState.cat.state = 'flying';
  hitState.cat.x = 500;
  hitState.cat.y = 200;
  hitState.targets = [{ x: 500, y: 200, baseY: 200, r: 20, phase: 0, isBomb: false }];

  const winStep = stepCatapult(hitState, {}, 1 / 60, () => 0.5);
  assert.equal(winStep.state.scoreCount, GOAL_COUNT);
  assert.equal(winStep.state.gameState, 'won');
  assert.equal(winStep.events.won, true);

  // Bomb hit -> subtracts 5 seconds
  let bombState = createCatapultState(() => 0.5);
  bombState.cat.state = 'flying';
  bombState.cat.x = 500;
  bombState.cat.y = 200;
  bombState.cat.vx = 200;
  bombState.targets = [{ x: 500, y: 200, baseY: 200, r: 20, phase: 0, isBomb: true }];

  const bombStep = stepCatapult(bombState, {}, 1 / 60, () => 0.5);
  assert.ok(bombStep.state.timeLeft <= 55.0);
  assert.equal(bombStep.events.targetHits[0].isBomb, true);

  // Timeout -> gameover
  let timeoutState = createCatapultState(() => 0.5);
  timeoutState.timeLeft = 0.01;
  const timeoutStep = stepCatapult(timeoutState, {}, 0.02, () => 0.5);
  assert.equal(timeoutStep.state.gameState, 'gameover');
  assert.equal(timeoutStep.events.timedOut, true);
});
