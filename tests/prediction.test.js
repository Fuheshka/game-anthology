import test from 'node:test';
import assert from 'node:assert/strict';
import { createCoopSession } from '../src/core/coopSession.js';
import { createDontDropState, stepDontDrop, tryJump } from '../games/dont-drop/logic.js';
import { createExpeditionState, stepExpedition, tryJump as expeditionJump } from '../games/dont-drop-expedition/logic.js';
import { createRopeClimbState, stepRopeClimb, tryJumpOrPull } from '../games/rope-climb/logic.js';
import { createGraviTetherState, stepGraviTether, tryJump as tetherJump } from '../games/gravi-tether/logic.js';

function pair() {
  const messages = {};
  const queue = { host: [], guest: [] };
  function session(role) {
    return createCoopSession({ net: {
      getSnapshot: () => ({ mode: 'online', role, connected: true, transport: 'relay' }),
      onMessage(fn) { messages[role] = fn; },
      onStatus() {},
      sendPacket(packet) { queue[role].push(structuredClone(packet)); return true; }
    } });
  }
  return { guest: session('guest'), host: session('host'), queue,
    flush(role) {
      for (const msg of queue[role].splice(0)) messages[role === 'guest' ? 'host' : 'guest'](msg);
    }
  };
}

const dt = 1 / 60;
for (const [name, create, step, jump] of [
  ['dont-drop', createDontDropState, stepDontDrop, tryJump],
  ['expedition', createExpeditionState, stepExpedition, expeditionJump],
  ['rope', createRopeClimbState, stepRopeClimb, tryJumpOrPull],
  ['gravi', createGraviTetherState, stepGraviTether, tetherJump]
]) {
  test(name + ' predicts guest movement and jump before the host replies, leaving the world untouched', () => {
    const { guest } = pair();
    let base = create();
    for (let i = 0; i < 25; i++) base = step(base, {}, dt).state;
    const before = structuredClone(base);
    guest.syncGuestInput({ move: 1 });
    guest.sendAction('jump');
    const p = guest.predictPlatformer(base, base, dt, step, jump);
    assert.ok(p.x > base.p2.x);
    assert.ok(p.y < base.p2.y);
    assert.deepEqual(base, before);
  });
}

test('confirmed guest input is not replayed twice and a newer reversal survives reconciliation', (t) => {
  let time = 100;
  t.mock.method(performance, 'now', () => time);
  const { guest, host, flush } = pair();
  let x = 0;
  const tick = () => guest.predictGuest(() => ({ x }), dt, (s, input) => ({ x: s.x + input.move })).x;
  guest.syncGuestInput({ move: 1 });
  assert.equal(tick(), 1);
  flush('guest');
  host.sendSnapshot({ x: 1 });
  time += 17;
  guest.syncGuestInput({ move: -1 });
  assert.equal(tick(), 0);
  flush('host');
  x = 1;
  time += 17;
  assert.equal(tick(), -1);
  guest.resetPrediction();
  guest.syncGuestInput({ move: 0 });
  x = 50;
  assert.equal(tick(), 50);
});

test('a steady relay stream stays within the measured fallback budget', (t) => {
  let time = 100;
  t.mock.method(performance, 'now', () => time);
  const { host, queue } = pair();
  for (let i = 0; i < 60; i++, time += 1000 / 60) host.sendSnapshot({});
  assert.ok(queue.host.length >= 7 && queue.host.length <= 9);
});

test('the guest uses the same diagonal and focus speed as Neon Abyss physics', async () => {
  const { movePilot, createNeonAbyssState, stepNeonAbyss } = await import('../games/neon-abyss/logic.js');
  const { guest } = pair();
  const state = createNeonAbyssState({ startPlaying: true });
  const input = { moveX: -1, moveY: 1, focus: true };
  guest.syncGuestInput(input);
  const pilot = guest.predictGuest(() => ({ ...state.players[1] }), dt, movePilot);
  const actual = stepNeonAbyss(state, { p2: input }, dt).state.players[1];
  assert.equal(pilot.x, actual.x);
  assert.equal(pilot.y, actual.y);
  assert.equal(pilot.focus, true);
});

test('catapult launch starts on the guest before the host response', async () => {
  const { createCatapultState, stepCatapult, fireCatapult } = await import('../games/cat-catapult/logic.js');
  const { guest } = pair();
  const state = createCatapultState();
  guest.syncGuestInput({ move: 1, up: true });
  guest.sendAction('fire');
  const cat = guest.predictGuest(() => state, dt, (s, input, delta, action) =>
    stepCatapult(action === 'fire' ? fireCatapult(s).state : s, { aimDelta: input.move }, delta).state
  ).cat;
  assert.equal(cat.state, 'flying');
  assert.equal(state.cat.state, 'riding');
});

test('a host restart clears pending motion even when a newer frame arrives first', () => {
  const { guest, host, queue, flush } = pair();
  const tick = () => guest.predictGuest(() => ({ x: 0 }), dt, (s, input) => ({ x: s.x + input.move })).x;
  guest.syncGuestInput({ move: 1 });
  assert.equal(tick(), 1);
  host.sendSnapshot({ x: 0 }, { immediate: true, reset: true });
  host.sendSnapshot({ x: 0 }, { immediate: true });
  queue.host.shift();
  flush('host');
  guest.syncGuestInput({ move: 0 });
  assert.equal(tick(), 0);
});

test('discard motion buffered before a suspended tab wakes', (t) => {
  let now = 100;
  t.mock.method(performance, 'now', () => now);
  const { guest, host, flush } = pair();
  const tick = () => guest.predictGuest(() => ({ x: 0 }), dt, (s, input) => ({ x: s.x + input.move })).x;
  guest.syncGuestInput({ move: 1 });
  assert.equal(tick(), 1);
  now += 2500;
  host.sendSnapshot({ x: 0 });
  flush('host');
  guest.syncGuestInput({ move: 0 });
  assert.equal(tick(), 0);
});
