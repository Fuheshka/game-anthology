import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ARENA_W,
  ARENA_H,
  applyRadialDeadzone,
  createMatchState,
  computeBotInput,
  stepMatch
} from '../games/rocketball/logic.js';

function skipCountdown(state) {
  state.phase = state.isOvertime ? 'overtime' : 'playing';
  state.countdown = 0;
}

test('rocketball kickoff starts with stationary ball at center and lastTouch = -1', () => {
  const state = createMatchState({ mode: 'ffa' });
  assert.equal(state.ball.x, ARENA_W / 2);
  assert.equal(state.ball.y, ARENA_H / 2);
  assert.equal(state.ball.vx, 0);
  assert.equal(state.ball.vy, 0);
  assert.equal(state.ball.lastTouch, -1);
  assert.equal(state.phase, 'countdown');
});

test('rocketball stationary dash propels player along facing angle and edge-trigger prevents hold spam', () => {
  const state = createMatchState({ mode: 'duel', slots: ['human', 'bot'] });
  skipCountdown(state);
  const p1 = state.players[0];
  p1.angle = 0;
  p1.vx = 0;
  p1.vy = 0;

  // Press dash with zero movement input
  const events1 = stepMatch(state, 0.016, { 0: { mx: 0, my: 0, dash: true } });
  assert.ok(p1.vx > 300, 'stationary dash should propel along facing angle');
  assert.ok(p1.dashCooldown > 0, 'dash cooldown should start');
  assert.ok(events1.some((e) => e.type === 'dash' && e.playerId === 0));

  // Keep holding dash past cooldown expiration -> must not re-dash until released
  p1.dashCooldown = 0;
  const eventsHeld = stepMatch(state, 0.016, { 0: { mx: 0, my: 0, dash: true } });
  assert.equal(eventsHeld.some((e) => e.type === 'dash' && e.playerId === 0), false);

  // Release and press again -> dashes again
  stepMatch(state, 0.016, { 0: { mx: 0, my: 0, dash: false } });
  p1.dashCooldown = 0;
  const eventsPressAgain = stepMatch(state, 0.016, { 0: { mx: 0, my: 0, dash: true } });
  assert.equal(eventsPressAgain.some((e) => e.type === 'dash' && e.playerId === 0), true);
});

test('rocketball chamfered corners deflect ball inward instead of trapping it', () => {
  const state = createMatchState({ mode: 'duel', slots: ['human', 'human'] });
  skipCountdown(state);

  state.ball.x = 12;
  state.ball.y = 12;
  state.ball.vx = -450;
  state.ball.vy = -450;

  const events = stepMatch(state, 0.016, {});
  assert.ok(state.ball.vx > 0 && state.ball.vy > 0, 'ball should bounce back toward arena interior');
  assert.ok(state.ball.x + state.ball.y >= 68, 'ball should remain inside chamfered corner');
  assert.ok(events.some((e) => e.type === 'wall_bounce'));
});

test('rocketball sub-stepping keeps fast ball inside arena even during player-wall sandwich', () => {
  const state = createMatchState({ mode: 'duel', slots: ['human', 'human'] });
  skipCountdown(state);

  const p1 = state.players[0];
  p1.x = 40;
  p1.y = 40;
  p1.vx = -600;
  p1.vy = -600;

  state.ball.x = 20;
  state.ball.y = 20;
  state.ball.vx = -900;
  state.ball.vy = -900;

  stepMatch(state, 0.033, {});
  assert.ok(state.ball.x >= state.ball.r - 0.01);
  assert.ok(state.ball.y >= state.ball.r - 0.01);
  assert.ok(state.ball.x <= ARENA_W - state.ball.r + 0.01);
  assert.ok(state.ball.y <= ARENA_H - state.ball.r + 0.01);
});

test('rocketball dash-hit triggers Power Shot with powerTimer and stat increment', () => {
  const state = createMatchState({ mode: 'duel', slots: ['human', 'human'] });
  skipCountdown(state);

  const p1 = state.players[0];
  p1.x = 300;
  p1.y = ARENA_H / 2;
  p1.angle = 0;

  state.ball.x = 338;
  state.ball.y = ARENA_H / 2;
  state.ball.vx = 0;
  state.ball.vy = 0;

  const events = stepMatch(state, 0.016, { 0: { mx: 1, my: 0, dash: true } });
  assert.ok(events.some((e) => e.type === 'power_shot' && e.playerId === 0));
  assert.ok(state.ball.powerTimer > 0);
  assert.ok(state.ball.vx > 400);
  assert.equal(p1.stats.powerShots, 1);
  assert.equal(state.ball.lastTouch, 0);
});

test('rocketball handles FFA scoring, blocks own goals, and applies goal explosion knockback', () => {
  // FFA: P3 (bottom, id 2) last touching ball into left goal scores cleanly
  const ffa = createMatchState({ mode: 'ffa', targetScore: 5, slots: ['human', 'human', 'human'] });
  skipCountdown(ffa);
  ffa.ball.lastTouch = 2;
  ffa.ball.lastTouchTeam = 2;
  ffa.ball.x = 12;
  ffa.ball.y = ARENA_H / 2;
  ffa.ball.vx = -400;
  ffa.players[0].x = 70;
  ffa.players[0].y = ARENA_H / 2;

  const ffaEvents = stepMatch(ffa, 0.016, {});
  assert.equal(ffa.scores[2], 1);
  assert.equal(ffa.players[2].stats.goals, 1);
  assert.ok(ffaEvents.some((e) => e.type === 'goal' && e.scorerId === 2));
  assert.ok(ffa.players[0].vx > 200, 'goal explosion should push nearby players away');

  // Teams: Red player (team 0) hitting ball into Red left goal must bounce back instead of scoring
  const teams = createMatchState({ mode: 'teams', targetScore: 5, slots: ['human', 'human', 'human', 'human'] });
  skipCountdown(teams);
  teams.ball.lastTouch = 0;
  teams.ball.lastTouchTeam = 0;
  teams.ball.x = 12;
  teams.ball.y = ARENA_H / 2;
  teams.ball.vx = -400;

  const teamEvents = stepMatch(teams, 0.016, {});
  assert.equal(teams.scores[1], 0, 'own goal must not award opponent a point');
  assert.equal(teams.scores[0], 0);
  assert.ok(teams.ball.vx > 0, 'ball should bounce back out of own goal');
  assert.ok(teamEvents.some((e) => e.type === 'own_goal_blocked' && e.side === 'left'));
});

test('rocketball endless mode keeps playing after goals and avoids substep multi-hit spam', () => {
  // Endless mode: targetScore 0, matchDuration 0
  const endless = createMatchState({ mode: 'duel', targetScore: 0, matchDuration: 0, slots: ['human', 'human'] });
  skipCountdown(endless);
  endless.ball.lastTouch = 0;
  endless.ball.lastTouchTeam = 0;
  endless.ball.x = ARENA_W - 10;
  endless.ball.y = ARENA_H / 2;
  endless.ball.vx = 400;

  const goalEvs = stepMatch(endless, 0.016, {});
  assert.equal(endless.scores[0], 1);
  assert.notEqual(endless.phase, 'finished');
  assert.equal(goalEvs.some((e) => e.type === 'match_end'), false);

  // Single player-ball contact across 3 substeps must emit only ONE hit event
  const duel = createMatchState({ mode: 'duel', slots: ['human', 'human'] });
  skipCountdown(duel);
  const p1 = duel.players[0];
  p1.x = 300;
  p1.y = ARENA_H / 2;
  p1.vx = 450;
  duel.ball.x = 330;
  duel.ball.y = ARENA_H / 2;
  duel.ball.vx = -200;

  const hitEvs = stepMatch(duel, 0.016, { 0: { mx: 1, my: 0, dash: false } });
  const hitCount = hitEvs.filter((e) => e.type === 'ball_hit' || e.type === 'power_shot').length;
  assert.equal(hitCount, 1);
});

test('rocketball boost pads and power-ups apply effects cleanly', () => {
  const state = createMatchState({ mode: 'duel', slots: ['human', 'human'], powerupsEnabled: true });
  skipCountdown(state);

  const p1 = state.players[0];
  const pad = state.boostPads[0];
  p1.dashCooldown = 0.7;
  p1.x = pad.x;
  p1.y = pad.y;
  p1.vx = 120;
  p1.vy = 0;

  const padEvents = stepMatch(state, 0.016, { 0: { mx: 1, my: 0, dash: false } });
  assert.equal(pad.active, false);
  assert.equal(p1.dashCooldown, 0);
  assert.ok(padEvents.some((e) => e.type === 'boost_pad' && e.playerId === 0));

  // Giant & Nova power-up checks
  state.fieldPowerup = { type: 'giant', x: p1.x, y: p1.y, r: 17, pulse: 0 };
  const giantEvents = stepMatch(state, 0.016, {});
  assert.ok(giantEvents.some((e) => e.type === 'powerup_pickup' && e.powerupType === 'giant'));
  assert.ok(p1.r > p1.baseR);

  state.fieldPowerup = { type: 'nova', x: p1.x, y: p1.y, r: 17, pulse: 0 };
  stepMatch(state, 0.016, {});
  state.ball.x = p1.x + 80;
  state.ball.y = p1.y;
  state.ball.vx = 0;
  state.ball.vy = 0;
  p1.dashCooldown = 0;
  const novaEvents = stepMatch(state, 0.016, { 0: { mx: 1, my: 0, dash: true } });
  assert.ok(novaEvents.some((e) => e.type === 'nova_blast' && e.playerId === 0));
  assert.ok(state.ball.vx > 200);
});

test('rocketball timer expiration triggers Overtime on tie and Golden Goal finishes match', () => {
  const state = createMatchState({ mode: 'duel', matchDuration: 1, targetScore: 5, slots: ['human', 'human'] });
  skipCountdown(state);
  state.scores = [2, 2];
  state.timeLeft = 0.01;

  const otEvents = stepMatch(state, 0.03, {});
  assert.equal(state.isOvertime, true);
  assert.ok(otEvents.some((e) => e.type === 'overtime'));

  // Finish overtime countdown and score golden goal
  skipCountdown(state);
  state.ball.lastTouch = 0;
  state.ball.lastTouchTeam = 0;
  state.ball.x = ARENA_W - 10;
  state.ball.y = ARENA_H / 2;
  state.ball.vx = 400;

  const winEvents = stepMatch(state, 0.016, {});
  assert.equal(state.phase, 'finished');
  assert.equal(state.winner, 0);
  assert.ok(winEvents.some((e) => e.type === 'match_end' && e.winner === 0));
});

test('rocketball AI bot produces normalized steering and radial deadzone scales smoothly', () => {
  const dzZero = applyRadialDeadzone(0.05, -0.05, 0.18);
  assert.deepEqual(dzZero, { mx: 0, my: 0 });

  const dzHalf = applyRadialDeadzone(0.59, 0, 0.18);
  assert.ok(dzHalf.mx > 0.45 && dzHalf.mx < 0.55);

  const state = createMatchState({ mode: 'teams', botDifficulty: 'pro' });
  skipCountdown(state);
  const bot = state.players[3];
  const botInput = computeBotInput(state, bot);
  assert.ok(Math.hypot(botInput.mx, botInput.my) <= 1.0001);
  assert.equal(typeof botInput.dash, 'boolean');
});
