import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, step, STATIONS, DURATION, FIELD, wave, nearby } from '../games/drunk-crew/logic.js';
import { readPads, assignPads } from '../games/drunk-crew/input.js';
import { getGameById } from '../src/core/registry.js';

function advance(s, seconds, input = {}) {
  for (let n = 0; n < Math.round(seconds * 60); n++) step(s, input, 1/60);
}
function quiet() {
  const s = createRun(22);
  s.spawn = s.fault = Infinity;
  return s;
}

test('local crew for three has a native bilingual catalog entry', () => {
  const game = getGameById('drunk-crew');
  assert.equal(game.players, 3);
  assert.equal(game.localOnly, true);
  assert.equal(game.title.ru, 'Пьяный экипаж');
  assert.equal(game.entry, './games/drunk-crew/index.js');
  assert.match(game.controls.en, /WASD/);
});

test('two pads keep their roles through gaps, reconnects and stick drift', () => {
  const pad = (index, axes) => ({ index, axes, buttons: [] });
  const p = pad(1, [0.5, 0, 0, -1]), g = pad(3, [0,0,-1,0]);
  p.buttons[6] = { value: 0.7 };
  g.buttons[0] = g.buttons[1] = { pressed: true };
  const ids = assignPads([], [null, p, null, g]);
  assert.deepEqual(ids, [1,3]);
  assert.deepEqual(assignPads(ids, [g]), [null,3]);
  assert.deepEqual(assignPads([null,3], [g,p]), ids);
  const input = readPads(p,g);
  assert.ok(input.x > 0 && input.x < 1 && input.boost && input.fire && input.missile);
  assert.equal(input.heading, -Math.PI / 2);
  assert.equal(input.aim, Math.PI);
  assert.equal(readPads(null, pad(0, [0,0,.07,-.1])).aim, undefined);
});

test('pilot turns independently of turret and boost pushes along the nose', () => {
  const s = quiet(), start = {...s.ship};
  advance(s, .4, { x: 1, heading: -Math.PI/2, boost: true, aim: Math.PI, fire: true });
  assert.ok(s.ship.x > start.x && s.ship.y < start.y);
  assert.ok(s.shots.some(b => b.x < start.x));
  assert.ok(s.fuel < 100);
  advance(s, 5, { x: 1, y: 1 });
  assert.ok(s.ship.x < FIELD.w && s.ship.y < FIELD.h);
});

test('engineer must reach a station to service it and can override navigation', () => {
  const s = quiet();
  s.health.fill(0);
  advance(s, .1, { repair: true });
  assert.deepEqual(s.health, [0,0,0,0]);
  step(s, { select: 2 }, 1/60);
  advance(s, .2, { walkX: 1 });
  assert.equal(s.destination, null);
  assert.ok(s.engineer.x > 0);
  for (let i = 0; i < 4; i++) {
    step(s, { select: i }, 1/60);
    advance(s, 1.6);
    assert.equal(nearby(s), i);
    advance(s, 2.5, { repair: true });
    assert.equal(s.health[i], 100);
  }
});

test('emergency patch restores damaged systems once per cooldown', () => {
  const s = quiet();
  s.health.fill(0);
  step(s, { emergency: true }, 1/60);
  assert.ok(s.health.every(h => h > 0) && s.cooldown > 0);
  const repaired = [...s.health];
  advance(s, .5, { emergency: true });
  assert.deepEqual(s.health, repaired);
});

test('power, shields, engines and launcher failures affect the crew', () => {
  const s = quiet();
  s.health.fill(0);
  s.shield = 0;
  advance(s, 1, { boost: true, missile: true, fire: true });
  assert.equal(s.shield, 0);
  assert.equal(s.fuel, 100);
  assert.equal(s.missiles, 3);
  assert.equal(s.shots.length, 0);
  s.health.fill(100);
  advance(s, .1, { missile: true });
  assert.equal(s.missiles, 2);
  Object.assign(s.engineer, STATIONS[3]);
  advance(s, 1.5, { repair: true });
  assert.equal(s.missiles, 3);
  assert.ok(s.shield > 0);
});

test('aimed bolts destroy a drone and earn points', () => {
  const s = quiet();
  s.enemies.push({x:s.ship.x+180, y:s.ship.y, hp:2, kind:'drone', fire:10});
  advance(s, .55, { aim:0, fire:true });
  assert.equal(s.enemies.length, 0);
  assert.equal(s.kills, 1);
  assert.ok(s.score >= 100);
});

test('missile tracks a moving threat and damages nearby drones', () => {
  const s = quiet();
  for (const y of [-10,20]) s.enemies.push({x:s.ship.x+180, y:s.ship.y+y, hp:3, kind:'drone', fire:10});
  advance(s, .8, { aim:.2, missile:true });
  assert.equal(s.kills, 2);
  assert.equal(s.missiles, 2);
});

test('shield absorbs damage first, loss and victory freeze the run', () => {
  const s = quiet();
  const collide = () => {
    s.enemies.push({ ...s.ship, hp:1, kind:'drone', fire:10 });
    step(s, {}, 1/60);
  };
  collide();
  assert.ok(s.shield < 60 && s.hull === 100);
  advance(s, 1);
  s.hull = 1; s.shield = 0;
  collide();
  assert.equal(s.result, 'lost');
  const t = s.time;
  advance(s, 2);
  assert.equal(s.time, t);
  const win = quiet();
  advance(win, DURATION);
  assert.equal(win.result, 'won');
  assert.equal(wave(win), 3);
  const score = win.score;
  advance(win, 2);
  assert.equal(win.score, score);
});

test('seeded raids vary, faults start early and an idle crew eventually loses', () => {
  const a = createRun(4), b = createRun(4), c = createRun(42);
  for (const s of [a,b,c]) advance(s, 11);
  assert.deepEqual(a,b);
  assert.notDeepEqual(a.enemies,c.enemies);
  assert.ok(a.health.some(h => h < 100));
  advance(a, DURATION);
  assert.equal(a.result, 'lost');
});

test('walkway keeps the engineer clear of console labels and all four stations are accessible by hand', () => {
  for (const [i,p] of STATIONS.entries()) {
    const s = quiet();
    advance(s, .44, {walkX:Math.sign(p.x)});
    advance(s, .5, {walkY:Math.sign(p.y)});
    assert.ok(Math.abs(s.engineer.y)<=30);
    assert.equal(nearby(s),i);
  }
});

test('a drone entering the contact radius on the same tick as a lethal shot counts as a kill', () => {
  const s = quiet();
  s.enemies.push({x:s.ship.x+36.5, y:s.ship.y, kind:'drone', hp:1, fire:10});
  s.shots.push({x:s.ship.x+15, y:s.ship.y, kind:'bolt', speed:700, angle:0});
  step(s,{},1/60);
  assert.equal(s.kills,1);
  assert.equal(s.shield,60);
});

test('a coordinated crew can survive all three waves with normal faults enabled', () => {
  const s = createRun(4581);
  const waves = new Set();
  for (let n=0; n<60*DURATION && !s.result; n++) {
    const p=s.ship;
    const distance=e=>Math.hypot(e.x-p.x,e.y-p.y);
    const enemy=s.enemies.slice().sort((a,b)=>distance(a)-distance(b))[0];
    const damaged=s.health.indexOf(Math.min(...s.health));
    waves.add(wave(s));
    step(s, {
      x: Math.cos(s.time), y: Math.sin(s.time),
      aim: enemy && Math.atan2(enemy.y-p.y,enemy.x-p.x), fire: Boolean(enemy),
      select: s.health[damaged]<100 ? damaged : 1, repair:true
    },1/60);
  }
  assert.deepEqual([...waves], [1,2,3]);
  assert.equal(s.result,'won');
  assert.ok(s.kills>0 && s.score>1000);
});

test('restoring reactor power speeds up a shot already charging at low power', () => {
  const s = quiet();
  s.health[0] = 0;
  Object.assign(s.engineer, STATIONS[0]);
  let afterRepair = 0;
  for (let i=0; i<180; i++) {
    step(s, {repair:true, fire:true}, 1/60);
    if (i>=120 && s.events.some(e=>e.type==='shot')) afterRepair++;
  }
  assert.equal(s.health[0],100);
  assert.ok(afterRepair >= 7, 'a fully restored reactor should sustain normal fire');
});

test('sample bank covers game cues, respects mute and stops active sources', async () => {
  const { readFile } = await import('node:fs/promises');
  const { createCrewSounds, cues } = await import('../games/drunk-crew/sounds.js');
  const data = await readFile(new URL('../games/drunk-crew/crew.wav', import.meta.url));
  assert.equal(data.toString('ascii',8,12),'WAVE');
  let end = 0;
  for (const name of ['click','shot','missile','hit','boom','fault','fixed','patch','boost','won','lost']) {
    const [start, length] = cues[name];
    assert.ok(start>=end && length>0);
    end = start+length;
    const clip = data.subarray(44+Math.round(start*48000),44+Math.round(end*48000));
    assert.ok(clip.some(byte=>byte));
  }
  assert.ok(end <= (data.length-44)/48000 + 1e-6);
  let muted = false, stopped = 0;
  const starts = [];
  const ctx = {
    currentTime: 1,
    decodeAudioData: async () => ({}),
    createBufferSource: () => ({
      connect() {}, start(...args) { starts.push(args); }, stop() { stopped++; }
    })
  };
  const sounds = createCrewSounds({ensureContext:()=>muted ? null : ctx}, Promise.resolve(data));
  await sounds.play('shot');
  await sounds.play('boom');
  await sounds.play('boom');
  muted = true;
  await sounds.play('hit');
  assert.deepEqual(starts, [[0,...cues.shot],[0,...cues.boom]]);
  sounds.stop();
  assert.equal(stopped,2);
});
