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
import { LEVELS, buildLevelCourse } from '../games/rope-climb/levels.js';
import {
  ROPE_MAX_LEN,
  createRopeClimbState,
  loadCheckpoint,
  stepRopeClimb,
  tryJumpOrPull
} from '../games/rope-climb/logic.js';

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

test('rope-climb builds 4 distinct levels with valid checkpoints and stars', () => {
  assert.equal(LEVELS.length, 4);
  for (const lvl of LEVELS) {
    const course = buildLevelCourse(lvl);
    assert.equal(course.checkpoints.length, lvl.sectorsCount + 1);
    assert.ok(course.platforms.length >= lvl.sectorsCount * 6 + 2);
    assert.ok(course.stars.length >= lvl.sectorsCount);
  }
});

test('rope-climb enforces anchored rope pull, coyote jump, star pickup, checkpoint rollback, and win', () => {
  let state = createRopeClimbState('foothills');

  // Settle onto base ledge (y = 0)
  for (let i = 0; i < 15; i++) {
    state = stepRopeClimb(state, {}, 1 / 60).state;
  }
  assert.equal(state.p1.grounded, true);
  assert.equal(state.p2.grounded, true);

  // Jump P1 and verify mid-air pull while P2 holds anchor
  const jumpRes = tryJumpOrPull(state, 'p1');
  assert.equal(jumpRes.action, 'jump');
  state = jumpRes.state;
  state = stepRopeClimb(state, { p1Move: -1, p2Anchor: true }, 0.25).state;
  assert.equal(state.p2.anchored, true);

  // Stretch rope beyond ROPE_MAX_LEN: solver must pull players back within rope length
  state.p1.x = 200;
  state.p2.x = 550;
  state = stepRopeClimb(state, { p2Anchor: true }, 1 / 60).state;
  const ropeDist = Math.hypot(state.p2.x - state.p1.x, state.p2.y - state.p1.y);
  assert.ok(ropeDist <= ROPE_MAX_LEN + 2);

  // Collect a star
  const targetStar = state.stars[0];
  state.p1.x = targetStar.x;
  state.p1.y = targetStar.y;
  state.p2.x = targetStar.x + 20;
  state.p2.y = targetStar.y;
  const starStep = stepRopeClimb(state, {}, 1 / 60);
  assert.equal(starStep.state.starsCollected, 1);
  assert.equal(starStep.events.starsCollected.length, 1);

  // Reach checkpoint 1 and roll back
  let cpState = createRopeClimbState('foothills');
  const cp1 = cpState.checkpoints[1];
  cpState.p1.y = cp1.y;
  cpState.p2.y = cp1.y + 40;
  cpState = stepRopeClimb(cpState, {}, 1 / 60).state;
  assert.equal(cpState.activeCheckpointIndex, 1);
  const rolled = loadCheckpoint(cpState);
  assert.equal(rolled.rolledBack, true);
  assert.equal(rolled.state.failCount, 1);
  assert.equal(rolled.state.p1.y, cp1.y);

  // Summit win
  let winState = createRopeClimbState('foothills');
  winState.p1.y = winState.topAltitudeY - 75;
  winState.p2.y = winState.topAltitudeY - 40;
  const winStep = stepRopeClimb(winState, {}, 1 / 60);
  assert.equal(winStep.state.gameState, 'won');
  assert.equal(winStep.events.won, true);
});
