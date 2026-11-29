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
import { EXPEDITIONS, buildExpeditionWorld } from '../games/gravi-tether/levels.js';
import {
  TETHER_LEN,
  createGraviTetherState,
  getCollectedCoresCount,
  restoreCheckpoint,
  stepGraviTether,
  triggerTetherPulse,
  tryJump as tryGraviJump
} from '../games/gravi-tether/logic.js';
import {
  BIOMES as EXP_BIOMES,
  FINISH_X as EXP_FINISH_X,
  TOTAL_STAGES as EXP_TOTAL_STAGES,
  buildExpeditionWorld as buildDontDropExpeditionWorld
} from '../games/dont-drop-expedition/levels.js';
import {
  CANVAS_HEIGHT as EXP_CANVAS_HEIGHT,
  MAX_PLAYER_DIST as EXP_MAX_PLAYER_DIST,
  createExpeditionState,
  getCurrentStageNumber as getExpStageNumber,
  getDistanceProgress as getExpDistanceProgress,
  getPlankPoints as getExpPlankPoints,
  restoreCheckpoint as restoreExpCheckpoint,
  stepExpedition,
  triggerBalancePulse,
  tryJump as tryExpJump
} from '../games/dont-drop-expedition/logic.js';
import {
  COLS as TM_COLS,
  LEVELS as TM_LEVELS,
  ROWS as TM_ROWS
} from '../games/two-minds/levels.js';
import {
  DEATH_RESET_DELAY as TM_DEATH_RESET_DELAY,
  createTwoMindsState,
  isDoorOpen,
  stepTwoMinds,
  tryMove as tryTmMove,
  undoMove as undoTmMove
} from '../games/two-minds/logic.js';
import {
  beginWave as beginNeonWave,
  createNeonAbyssState,
  enterEndlessMode,
  spawnEnemy as spawnNeonEnemy,
  stepNeonAbyss,
  triggerBomb as triggerNeonBomb
} from '../games/neon-abyss/logic.js';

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

test('gravi-tether builds 3 expeditions with cores and checkpoints', () => {
  assert.equal(EXPEDITIONS.length, 3);
  for (const exp of EXPEDITIONS) {
    const world = buildExpeditionWorld(exp);
    assert.equal(world.checkpoints.length, exp.stagesCount);
    assert.equal(world.cores.length, exp.stagesCount * 3);
  }
});

test('gravi-tether supports jump, tether pulse, core pickup, rescue, pit rollback, and win', () => {
  let state = createGraviTetherState('orbit-bridge');

  for (let i = 0; i < 15; i++) {
    state = stepGraviTether(state, {}, 1 / 60).state;
  }
  assert.equal(state.p1.grounded, true);
  assert.equal(state.p2.grounded, true);

  const jumpRes = tryGraviJump(state, 'p1');
  assert.equal(jumpRes.jumped, true);
  state = jumpRes.state;

  const pulseRes = triggerTetherPulse(state, 'p1');
  assert.equal(pulseRes.triggered, true);
  state = pulseRes.state;
  assert.ok(state.p1.pulseCd > 0);

  // Tether solver constrains distance
  state.p1.x = 100;
  state.p2.x = 500;
  state = stepGraviTether(state, {}, 1 / 60).state;
  assert.ok(Math.hypot(state.p2.x - state.p1.x, state.p2.y - state.p1.y) <= TETHER_LEN + 2);

  // Collect energy core
  const core = state.world.cores[0];
  state.p1.x = core.x;
  state.p1.y = core.y;
  state.p2.x = core.x + 20;
  state.p2.y = core.y;
  const coreStep = stepGraviTether(state, {}, 1 / 60);
  assert.equal(getCollectedCoresCount(coreStep.state), 1);
  assert.equal(coreStep.events.coresCollected.length, 1);

  // Single player falling gets rescued; both in pit restores checkpoint
  let pitState = createGraviTetherState('orbit-bridge');
  pitState.p1.y = 710;
  pitState.p2.y = 710;
  const pitStep = stepGraviTether(pitState, {}, 1 / 60);
  assert.equal(pitStep.events.restored, true);
  assert.equal(pitStep.state.attemptCount, 2);

  const manualRestore = restoreCheckpoint(pitStep.state);
  assert.equal(manualRestore.restored, true);

  // Finish win
  let winState = createGraviTetherState('orbit-bridge');
  winState.p1.x = winState.world.finishX + 10;
  winState.p2.x = winState.world.finishX + 30;
  const winStep = stepGraviTether(winState, {}, 1 / 60);
  assert.equal(winStep.state.gameState, 'won');
  assert.equal(winStep.events.won, true);
});

test('dont-drop-expedition builds 12 non-overlapping stages with valid checkpoints and pickups', () => {
  const world = buildDontDropExpeditionWorld();
  assert.equal(EXP_BIOMES.length, EXP_TOTAL_STAGES);
  assert.equal(world.checkpoints.length, EXP_TOTAL_STAGES);
  assert.ok(world.coins.length >= 40);
  assert.ok(world.repairPickups.length >= 5);

  // Verify no horizontal overlap between static/moving platform ranges
  const sorted = [...world.platforms].sort((a, b) => a.baseX - b.baseX);
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    const prevMaxRight = prev.baseX + prev.w + prev.moveAmpX;
    const currMinLeft = curr.baseX - curr.moveAmpX;
    assert.ok(
      prevMaxRight <= currMinLeft,
      `Platform ${i - 1} (${prevMaxRight}) overlaps platform ${i} (${currMinLeft})`
    );
  }
});

test('dont-drop-expedition handles jump, balance pulse, player crossing, pit death during cooldown, checkpoint, and win', () => {
  let state = createExpeditionState();
  assert.equal(getExpDistanceProgress(state), 0);
  assert.equal(getExpStageNumber(state), 1);

  for (let i = 0; i < 15; i++) {
    state = stepExpedition(state, { p1Move: 0, p2Move: 0 }, 1 / 60).state;
  }
  assert.equal(state.p1.grounded, true);
  assert.equal(state.p2.grounded, true);

  // Jump and balance pulse
  const jumpRes = tryExpJump(state, 'p1');
  assert.equal(jumpRes.jumped, true);
  state = jumpRes.state;

  state.cargo.vu = 1.2;
  state.cargo.u = 0.5;
  const pulseRes = triggerBalancePulse(state, 'p2');
  assert.equal(pulseRes.pulsed, true);
  assert.ok(state.cargo.vu < 0.5);
  assert.ok(state.cargo.u < 0.5);

  // Crossing players keeps plank left-to-right and flips u consistently
  state.p1.x = 220;
  state.p2.x = 180;
  const pts = getExpPlankPoints(state.p1, state.p2);
  assert.ok(pts.a.x <= pts.b.x);
  assert.equal(pts.leftFirst, false);

  // Pit fall must kill even when hitCooldown > 0
  let pitState = createExpeditionState();
  pitState.cargo.hitCooldown = 0.3;
  pitState.p1.y = EXP_CANVAS_HEIGHT + 80;
  const pitStep = stepExpedition(pitState, {}, 1 / 60);
  assert.equal(pitStep.state.gameState, 'gameover');
  assert.equal(pitStep.state.reasonKey, 'fellPit');

  // Checkpoint restore revives with >= 65% HP
  const restored = restoreExpCheckpoint(pitStep.state);
  assert.equal(restored.gameState, 'playing');
  assert.ok(restored.cargo.hp >= 65);

  // Win at FINISH_X reports exact FINISH_X distance
  let winState = createExpeditionState();
  winState.p1.x = EXP_FINISH_X + 5;
  winState.p1.y = 390;
  winState.p2.x = EXP_FINISH_X + 90;
  winState.p2.y = 390;
  winState.cameraX = EXP_FINISH_X - 400;
  const winStep = stepExpedition(winState, {}, 1 / 60);
  assert.equal(winStep.state.gameState, 'won');
  assert.equal(winStep.events.won, true);
  assert.equal(getExpDistanceProgress(winStep.state), EXP_FINISH_X);
});

test('two-minds parses 5 valid levels, enforces doors, teleports, spikes, and undo', () => {
  assert.equal(TM_LEVELS.length, 5);
  for (let i = 0; i < TM_LEVELS.length; i++) {
    const st = createTwoMindsState(i);
    assert.equal(st.cols, TM_COLS);
    assert.equal(st.rows, TM_ROWS);
    assert.ok(st.blocks.length >= 1);
  }

  // Closed door blocks entry; wrong player cannot enter partner door
  let s0 = createTwoMindsState(0);
  s0.red = { ...s0.red, x: 1, y: 7 };
  const closedRes = tryTmMove(s0, 'red', 0, 1);
  assert.equal(closedRes.moved, false);
  assert.equal(closedRes.blockedReason, 'doorClosed');

  s0.blue = { ...s0.blue, x: 12, y: 7 };
  const closedBlueRes = tryTmMove(s0, 'blue', 0, 1);
  assert.equal(closedBlueRes.moved, false);
  assert.equal(closedBlueRes.blockedReason, 'doorClosed');

  // Button 3 opens r, b, and shared door D
  const sharedDoor = { type: 'door', need: 'both' };
  assert.equal(isDoorOpen(sharedDoor, {}, new Set(['3'])), false);
  assert.equal(isDoorOpen(sharedDoor, { 3: true }, new Set(['3'])), true);

  // Spikes trigger death and auto-reset after DEATH_RESET_DELAY; undo recovers prior state
  let s2 = createTwoMindsState(2);
  // Move Red right 3 onto spike (4,1)
  s2 = tryTmMove(s2, 'red', 1, 0).state;
  s2 = tryTmMove(s2, 'red', 1, 0).state;
  const spikeStep = tryTmMove(s2, 'red', 1, 0);
  assert.equal(spikeStep.died, true);
  assert.equal(spikeStep.state.status, 'dead');

  // Undo rescues before reset
  const undone = undoTmMove(spikeStep.state);
  assert.equal(undone.undone, true);
  assert.equal(undone.state.status, 'playing');
  assert.equal(undone.state.red.x, 3);

  // Auto-reset increments attempts
  let deadState = spikeStep.state;
  for (let i = 0; i < 10; i++) {
    deadState = stepTwoMinds(deadState, 0.1).state;
  }
  assert.equal(deadState.status, 'playing');
  assert.equal(deadState.attempts, 2);
  assert.equal(deadState.red.x, 1);
});

test('two-minds all 5 levels are solvable end-to-end', () => {
  function play(levelIdx, seq) {
    let s = createTwoMindsState(levelIdx);
    for (const [color, dx, dy, n = 1] of seq) {
      for (let k = 0; k < n; k++) {
        const res = tryTmMove(s, color, dx, dy);
        assert.equal(res.moved, true, `Level ${levelIdx} blocked: ${res.blockedReason}`);
        assert.equal(res.died, false, `Level ${levelIdx} died unexpectedly`);
        s = res.state;
      }
    }
    assert.equal(s.status, 'won', `Level ${levelIdx} did not reach won state`);
    return s;
  }

  // Level 1: Buttons & Doors
  play(0, [
    ['red', 1, 0, 2], ['red', 0, 1, 2],
    ['blue', 0, -1, 7], ['blue', -1, 0, 3], ['blue', 0, 1, 2],
    ['red', -1, 0, 2], ['red', 0, 1, 5],
    ['blue', 1, 0, 2], ['blue', 0, 1, 5]
  ]);

  // Level 2: Crates & Teleports
  play(1, [
    ['red', 0, 1, 3], ['red', 1, 0, 2], ['red', 0, -1, 1],
    ['red', -1, 0, 1], ['red', 0, -1, 1], ['red', 1, 0, 1],
    ['red', -1, 0, 2], ['red', 0, 1, 3], ['red', 1, 0, 1],
    ['red', 0, -1, 1], ['red', 1, 0, 1], ['red', 0, 1, 1],
    ['red', -1, 0, 2], ['red', 0, 1, 3],
    ['blue', 0, -1, 7], ['blue', -1, 0, 4], ['blue', 0, 1, 1],
    ['blue', 1, 0, 1], ['blue', -1, 0, 1],
    ['blue', 0, 1, 3], ['blue', -1, 0, 1], ['blue', 0, 1, 1], ['blue', 1, 0, 1],
    ['blue', 0, -1, 1], ['blue', 1, 0, 3], ['blue', 0, 1, 3]
  ]);

  // Level 3: Spikes & Sync
  play(2, [
    ['red', 0, 1, 6], ['red', 1, 0, 5], ['red', 0, -1, 4], ['red', -1, 0, 3],
    ['red', 0, -1, 1], ['red', -1, 0, 1], ['red', 0, 1, 2],
    ['red', 1, 0, 1], ['red', 0, -1, 1], ['red', 1, 0, 3], ['red', 0, -1, 2],
    ['red', 1, 0, 1], ['red', 0, 1, 5],
    ['red', -1, 0, 1], ['red', 0, 1, 1], ['red', -1, 0, 5], ['red', 0, 1, 1],
    ['blue', 0, -1, 7], ['blue', -1, 0, 1], ['blue', 0, 1, 1],
    ['blue', 1, 0, 1], ['blue', -1, 0, 1],
    ['blue', 0, 1, 2],
    ['blue', 1, 0, 1], ['blue', 0, 1, 4], ['blue', -1, 0, 1]
  ]);

  // Level 4: Shared Door D
  play(3, [
    ['red', 1, 0, 1], ['red', 0, 1, 1], ['red', 1, 0, 1],
    ['red', 0, -1, 1], ['red', 1, 0, 1], ['red', 0, 1, 4],
    ['red', 1, 0, 1], ['red', 0, 1, 1], ['red', -1, 0, 1], ['red', 1, 0, 1],
    ['blue', 0, -1, 7], ['blue', -1, 0, 1], ['blue', 0, 1, 1],
    ['blue', -1, 0, 1], ['blue', 1, 0, 1],
    ['blue', 0, 1, 3], ['blue', 1, 0, 1], ['blue', 0, 1, 1], ['blue', -1, 0, 2],
    ['red', -1, 0, 2],
    ['red', 0, 1, 5], ['red', -1, 0, 1], ['red', 0, 1, 1], ['red', -1, 0, 2], ['red', 0, -1, 4],
    ['blue', 0, 1, 2], ['blue', -1, 0, 2], ['blue', 0, -1, 4]
  ]);

  // Level 5: Final Trial
  play(4, [
    ['blue', 0, -1, 6], ['blue', -1, 0, 1],
    ['red', 0, 1, 4], ['red', 1, 0, 4], ['red', 0, -1, 1], ['red', 1, 0, 3],
    ['red', 0, -1, 1], ['red', 1, 0, 1], ['red', 0, 1, 3],
    ['red', -1, 0, 1], ['red', 0, 1, 1], ['red', 1, 0, 3],
    ['red', 0, 1, 1], ['red', 1, 0, 1], ['red', 0, -1, 2],
    ['red', 1, 0, 1], ['red', 0, -1, 1], ['red', -1, 0, 1],
    ['blue', -1, 0, 1], ['blue', 0, -1, 1], ['blue', -1, 0, 1], ['blue', 0, 1, 2],
    ['red', 0, -1, 1], ['red', -1, 0, 6], ['red', 0, 1, 1], ['red', -1, 0, 1], ['red', 0, -1, 1],
    ['red', 1, 0, 1], ['red', 0, -1, 1], ['red', -1, 0, 2],
    ['red', 1, 0, 1], ['red', 0, 1, 1], ['red', 1, 0, 3],
    ['blue', 0, 1, 5], ['blue', 1, 0, 4],
    ['red', 1, 0, 1], ['red', 0, -1, 3], ['red', 1, 0, 3], ['red', -1, 0, 1], ['red', 0, 1, 1]
  ]);
});

test('neon-abyss builds 15 waves + endless, moves players with focus, and revives downed partner', () => {
  let st = createNeonAbyssState({ diffKey: 'norm', startPlaying: true, rng: () => 0.5 });
  assert.equal(st.mode, 'play');
  assert.equal(st.players.length, 2);

  // Focus halves speed (150 vs 320)
  const x1Start = st.players[0].x;
  const x2Start = st.players[1].x;
  st = stepNeonAbyss(st, { p1: { moveX: 1, focus: true }, p2: { moveX: 1, focus: false } }, 0.05, () => 0.5).state;
  const dx1 = st.players[0].x - x1Start;
  const dx2 = st.players[1].x - x2Start;
  assert.ok(Math.abs(dx1 - 7.5) < 0.1);
  assert.ok(Math.abs(dx2 - 16) < 0.1);

  // Down P1 and revive by having P2 stand within 70px for 1.6s
  st.players[0].downed = true;
  st.players[0].hearts = 0;
  st.players[0].dx = 500;
  st.players[0].dy = 500;
  st.players[1].x = 500;
  st.players[1].y = 510;
  for (let i = 0; i < 40; i++) {
    st = stepNeonAbyss(st, { p1: {}, p2: {} }, 0.05, () => 0.5).state;
  }
  assert.equal(st.players[0].downed, false);
  assert.equal(st.players[0].hearts, 2);
});

test('neon-abyss fixes laser multi-hit bug and blocks graze during invulnerability', () => {
  let st = createNeonAbyssState({ diffKey: 'norm', startPlaying: true, rng: () => 0.5 });
  st.waveCtl.mode = 'active';
  st.waveCtl.idx = 99;
  st.players[0].weapon = 'laser';
  st.players[0].power = 1;
  st.players[0].x = 500;
  st.players[0].y = 500;
  st.players[0].inv = 0;
  st.players[0].fireT = 0;

  const tank = spawnNeonEnemy(st, 'tank', 500, 420, {}, () => 0.5);
  const startHp = tank.hp;
  // Step once so laser fires and crosses tank (2 substeps)
  st = stepNeonAbyss(st, { p1: {}, p2: {} }, 0.016, () => 0.5).state;
  // Continue stepping across tank; laser bolt should hit tank only ONCE (7 dmg)
  for (let i = 0; i < 4; i++) {
    st.players[0].fireT = 999; // prevent firing additional bolts
    st = stepNeonAbyss(st, { p1: {}, p2: {} }, 0.016, () => 0.5).state;
  }
  assert.equal(tank.hp, startHp - 7);

  // Graze must not charge while invulnerable, and must charge independently per player when vulnerable
  st.ebullets.push({
    x: st.players[0].x + 18,
    y: st.players[0].y,
    vx: 0,
    vy: 0,
    r: 5,
    type: 'm',
    color: '#ff2e88',
    needle: false,
    homing: false,
    ht: 0,
    turn: 0,
    spd: 0,
    t: 0,
    grazedMask: 0
  });
  st.players[0].inv = 1.0;
  st.players[0].graze = 0;
  st = stepNeonAbyss(st, { p1: {}, p2: {} }, 0.016, () => 0.5).state;
  assert.equal(st.players[0].graze, 0);

  st.players[0].inv = 0;
  st = stepNeonAbyss(st, { p1: {}, p2: {} }, 0.016, () => 0.5).state;
  assert.ok(st.players[0].graze > 0);
  assert.equal(st.run.grazes, 1);
});

test('neon-abyss bomb clears bullets, wave 15 victory prevents gameover race, and endless continues', () => {
  let st = createNeonAbyssState({ diffKey: 'norm', startPlaying: true, rng: () => 0.5 });
  beginNeonWave(st, 15, [], () => 0.5);
  for (let i = 0; i < 36; i++) {
    st = stepNeonAbyss(st, { p1: {}, p2: {} }, 0.05, () => 0.5).state;
  }
  assert.ok(st.boss);
  st.boss.inv = 0;
  st.boss.hp = 100;
  st.ebullets.push({ x: 500, y: 300, vx: 0, vy: 100, r: 5, type: 'm', color: '#ff2e88', t: 0, grazedMask: 0 });

  const bombed = triggerNeonBomb(st, 0, [], () => 0.5);
  assert.equal(bombed, true);
  assert.equal(st.ebullets.length, 0);
  assert.ok(st.boss.dying > 0);

  // Finish boss dying animation (1.5s) and wave 15 victory celebration (2.4s)
  for (let i = 0; i < 95; i++) {
    st = stepNeonAbyss(st, { p1: {}, p2: {} }, 0.05, () => 0.5).state;
    if (st.mode === 'win') break;
  }
  assert.equal(st.mode, 'win');

  enterEndlessMode(st);
  assert.equal(st.mode, 'play');
  assert.equal(st.run.endless, true);
  assert.equal(st.waveCtl.next, 16);
});
