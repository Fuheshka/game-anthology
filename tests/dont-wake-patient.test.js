import test from 'node:test';
import assert from 'node:assert/strict';

import { LEVELS, OUTER_WALLS, WORLD_H, WORLD_W } from '../games/dont-wake-patient/levels.js';
import {
  PATIENT_TYPES,
  circleRectOverlap,
  createGameState,
  getSensorAngle,
  isPointInSensorCone,
  stepGame,
  toggleLights,
  tryInteract,
  useSoothe
} from '../games/dont-wake-patient/logic.js';

test('dont-wake-patient levels have valid geometry and clear spawns/beds/pickups', () => {
  assert.equal(LEVELS.length, 5);
  for (const level of LEVELS) {
    assert.ok(level.id && level.name.ru && level.name.en);
    assert.equal(level.spawns.length, 3);
    assert.ok(level.beds.length >= 3);
    assert.ok(level.delivery.x > 0 && level.delivery.y > 0);
    assert.ok(level.delivery.x + level.delivery.w < WORLD_W);
    assert.ok(level.delivery.y + level.delivery.h < WORLD_H);

    const allWalls = [...OUTER_WALLS, ...level.walls];
    for (const sp of level.spawns) {
      for (const wall of allWalls) {
        assert.equal(
          circleRectOverlap({ x: sp.x, y: sp.y, r: 15 }, wall),
          false,
          `Level ${level.id}: spawn overlaps wall`
        );
      }
    }
    for (const bed of level.beds) {
      assert.ok(PATIENT_TYPES[bed.type], `Unknown patient type ${bed.type}`);
      const r = PATIENT_TYPES[bed.type].radius;
      for (const wall of allWalls) {
        assert.equal(
          circleRectOverlap({ x: bed.x, y: bed.y, r }, wall),
          false,
          `Level ${level.id}: bed overlaps wall`
        );
      }
    }
    for (const pickup of level.pickups || []) {
      for (const wall of allWalls) {
        assert.equal(
          circleRectOverlap({ x: pickup.x, y: pickup.y, r: 12 }, wall),
          false,
          `Level ${level.id}: pickup overlaps wall`
        );
      }
    }
  }
});

test('dont-wake-patient movement, sneak noise reduction, and wall collision', () => {
  const state = createGameState(0);
  const p = state.players[0];
  const startY = p.y;

  // Run upward for 0.3s
  for (let i = 0; i < 18; i++) {
    stepGame(state, 1 / 60, [{ mx: 0, my: -1, sneak: false }, {}, {}]);
  }
  assert.ok(p.y < startY);
  const runNoiseRadius = p.noiseRadius;
  const runNoisePower = p.noisePower;
  assert.ok(runNoiseRadius > 80);

  // Sneak upward
  for (let i = 0; i < 24; i++) {
    stepGame(state, 1 / 60, [{ mx: 0, my: -1, sneak: true }, {}, {}]);
  }
  assert.ok(p.noiseRadius < runNoiseRadius);
  assert.ok(p.noisePower < runNoisePower);

  // Push against outer left wall: stays inside bounds
  p.x = 20;
  p.y = 200;
  for (let i = 0; i < 30; i++) {
    stepGame(state, 1 / 60, [{ mx: -1, my: 0 }, {}, {}]);
  }
  assert.ok(p.x >= 14 + p.r - 0.01);
});

test('dont-wake-patient creak & glass hazards trigger loud noise only when not sneaking', () => {
  const state = createGameState(1); // Glass Corridor
  const glass = state.hazards.find((h) => h.kind === 'glass');
  assert.ok(glass);

  const p = state.players[0];
  p.x = glass.x + glass.w / 2;
  p.y = glass.y + glass.h / 2;
  p.vx = 140;

  const events = stepGame(state, 1 / 60, [{ mx: 1, my: 0, sneak: false }, {}, {}]);
  assert.ok(events.some((e) => e.type === 'glass'));

  // Reset cooldown and test sneaking over glass: no loud glass event
  p.hazardCooldown = 0;
  p.vx = 70;
  const sneakEvents = stepGame(state, 1 / 60, [{ mx: 1, my: 0, sneak: true }, {}, {}]);
  assert.equal(sneakEvents.some((e) => e.type === 'glass'), false);
});

test('dont-wake-patient carrying, co-op assist on heavy patient, drop, and silent delivery', () => {
  const state = createGameState(1); // Has heavy patient
  const heavy = state.patients.find((pt) => pt.type === 'heavy');
  assert.ok(heavy);

  const p1 = state.players[0];
  const p2 = state.players[1];
  p1.x = heavy.x + 12;
  p1.y = heavy.y;
  p2.x = heavy.x - 12;
  p2.y = heavy.y;

  // P1 grabs heavy patient
  tryInteract(state, p1);
  assert.equal(p1.carrying, heavy.id);
  assert.equal(heavy.carriedBy, p1.id);

  // Measure solo wake buildup
  heavy.wake = 0;
  stepGame(state, 0.5, [{ mx: 1, my: 0 }, {}, {}]);
  const soloWake = heavy.wake;
  assert.ok(soloWake > 0);

  // P2 joins as co-op assist
  p2.x = heavy.x;
  p2.y = heavy.y + 18;
  tryInteract(state, p2);
  assert.equal(heavy.assistedBy, p2.id);
  assert.equal(p2.assisting, heavy.id);

  heavy.wake = 0;
  stepGame(state, 0.5, [{ mx: 1, my: 0 }, { mx: 1, my: 0 }, {}]);
  const coopWake = heavy.wake;
  assert.ok(coopWake < soloWake, 'Co-op assist must reduce wake buildup');

  // Deliver inside isolation bay
  p1.x = state.delivery.x + state.delivery.w / 2;
  p1.y = state.delivery.y + state.delivery.h / 2;
  heavy.wake = 10;
  tryInteract(state, p1);

  assert.equal(heavy.delivered, true);
  assert.equal(p1.carrying, null);
  assert.equal(p2.assisting, null);
  assert.equal(state.delivered, 1);
  assert.equal(state.silentDeliveries, 1);
  assert.ok(state.score >= 550);
});

test('dont-wake-patient soothe calms awake patient and sedative resets cooldown', () => {
  const state = createGameState(0);
  const p = state.players[0];
  const patient = state.patients[0];

  patient.state = 'awake';
  patient.wake = 100;
  p.x = patient.x + 40;
  p.y = patient.y;

  const ok = useSoothe(state, p);
  assert.equal(ok, true);
  assert.equal(patient.state, 'sleeping');
  assert.ok(patient.wake < 70);
  assert.equal(p.sootheCooldown, 6);

  // Moving onto sedative pickup resets sootheCooldown
  const pickup = state.pickups[0];
  assert.ok(pickup);
  p.x = pickup.x;
  p.y = pickup.y;
  const events = stepGame(state, 1 / 60, [{}, {}, {}]);
  assert.equal(pickup.collected, true);
  assert.equal(p.sootheCooldown, 0);
  assert.ok(events.some((e) => e.type === 'sedative'));
});

test('dont-wake-patient sensor raises alarm to lose and full delivery wins with stars', () => {
  const state = createGameState(2); // Shift 3 has a sensor
  const sensor = state.sensors[0];
  assert.ok(sensor);

  const aim = getSensorAngle(sensor, state.time);
  const p = state.players[0];
  p.x = sensor.x + Math.cos(aim) * 80;
  p.y = sensor.y + Math.sin(aim) * 80;
  assert.equal(isPointInSensorCone(p.x, p.y, sensor, state.time), true);

  state.alarm = 99;
  stepGame(state, 0.25, [{ mx: 0, my: 0 }, {}, {}]);
  assert.equal(state.gameState, 'lose');
  assert.equal(state.alarm, 100);

  // Test win condition and stars
  const winState = createGameState(0);
  toggleLights(winState);
  assert.equal(winState.lightsOn, true);
  toggleLights(winState);
  assert.equal(winState.lightsOn, false);

  const carrier = winState.players[2];
  for (const pt of winState.patients) {
    pt.x = winState.delivery.x + 40;
    pt.y = winState.delivery.y + 40;
    carrier.x = pt.x;
    carrier.y = pt.y;
    tryInteract(winState, carrier); // grab
    pt.wake = 10;
    tryInteract(winState, carrier); // deliver
  }

  assert.equal(winState.gameState, 'win');
  assert.equal(winState.stars, 3);
  assert.ok(winState.score > 2000);
});

test('dont-wake-patient supports 1P/2P playerCount and initial lightsOn option', () => {
  const solo = createGameState(0, { playerCount: 1, lightsOn: true });
  assert.equal(solo.players.length, 1);
  assert.equal(solo.players[0].name, 'P1');
  assert.equal(solo.lightsOn, true);

  const duo = createGameState(3, { playerCount: 2 });
  assert.equal(duo.players.length, 2);
  assert.equal(duo.players[0].name, 'P1');
  assert.equal(duo.players[1].name, 'P2');
  assert.equal(duo.lightsOn, false);
});
