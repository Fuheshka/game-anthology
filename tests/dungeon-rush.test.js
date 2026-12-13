import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, step, botInput, choose, REVIVE, ROOMS, ROLES } from '../games/dungeon-rush/logic.js';
import { getGameById } from '../src/core/registry.js';

function advance(g, frames, inputs = []) {
  for (let i = 0; i < frames; i++) step(g, inputs);
}

test('seed determines the room, the roster has three independent slots', () => {
  assert.equal(getGameById('dungeon-rush').players, 3);
  const g = createRun(42);
  assert.deepEqual(g, createRun(42));
  assert.notDeepEqual(g.traps, createRun(43).traps);
  assert.deepEqual(g.heroes.map(h => h.role), ['warrior', 'mage', 'healer']);
  assert.equal(ROLES.length, 5);
  const [a,b,c] = g.heroes;
  const x = a.x, y = b.y, cx = c.x;
  step(g, [{x:-1},{y:-1},{x:1,dash:true}]);
  assert.ok(a.x < x && b.y < y && c.x > cx + 2);
  advance(g, 180, [{x:-1},{y:-1},{x:1}]);
  assert.ok(a.x > 0 && b.y > 0 && c.x < 480);
});

test('warrior guards, mage casts a burst, healer restores living allies only', () => {
  const g = createRun(8);
  const [a,b,c] = g.heroes;
  a.hp -= 40;
  b.hp = 0;
  step(g, [{skill:true}, {}, {skill:true}]);
  assert.ok(a.guard > 0 && a.hp > a.max - 40);
  assert.equal(b.hp, 0);
  b.hp = b.max;
  Object.assign(g.enemies[0], {x:b.x + 20, y:b.y});
  const enemy = g.enemies[0];
  const hp = enemy.hp;
  step(g, [{}, {skill:true}]);
  assert.ok(b.cool > 0 && c.cool > 0 && enemy.hp < hp);
});

test('thief buffs the party and engineer places a damaging mine', () => {
  const g = createRun(9, ['thief','engineer','warrior']);
  step(g, [{skill:true},{skill:true}]);
  assert.ok(g.heroes.every(h => h.haste > 0));
  assert.equal(g.mines.length, 1);
  const e = g.enemies[0];
  Object.assign(e, {x:g.mines[0].x, y:g.mines[0].y});
  step(g, []);
  assert.ok(e.hp < e.max);
  assert.equal(g.mines.length, 0);
});

test('revival requires a nearby survivor and spends shared gold exactly once', () => {
  const g = createRun(12);
  const [a,b,c] = g.heroes;
  a.hp = 0;
  c.x = 400;
  const start = g.coins;
  step(g, [{},{},{use:true}]);
  assert.equal(a.hp, 0);
  b.x = c.x = a.x;
  g.coins = REVIVE - 1;
  step(g, [{},{use:true}]);
  assert.equal(a.hp, 0);
  g.coins = start;
  step(g, [{},{use:true},{use:true}]);
  assert.equal(g.coins, start - REVIVE);
  assert.ok(a.hp > 0 && a.hp < a.max);
});

test('a locked chest cannot skip a fight, one team upgrade advances one room', () => {
  const g = createRun(42);
  Object.assign(g.heroes[2], g.chest);
  step(g, [{},{},{use:true}]);
  assert.equal(g.phase, 'fight');
  g.enemies.forEach(e => e.hp = 0);
  step(g, []);
  assert.equal(g.phase, 'clear');
  step(g, [{},{},{use:true}]);
  assert.equal(g.phase, 'loot');
  assert.equal(new Set(g.offers).size, 3);
  const time = g.time;
  advance(g, 30);
  assert.equal(g.time, time);
  choose(g, 1);
  choose(g, 1);
  assert.equal(g.room, 2);
  assert.equal(g.build.length, 1);
  assert.equal(g.phase, 'fight');
});

test('wipe stops time and inputs', () => {
  const g = createRun(9);
  g.heroes.forEach(h => h.hp = 0);
  step(g, []);
  assert.equal(g.phase, 'lost');
  const snapshot = structuredClone(g);
  advance(g, 50, [{use:true}]);
  assert.deepEqual(g, snapshot);
});

test('a coordinated team can reach and kill the boss without state overrides', () => {
  const g = createRun(17);
  let boss = false;
  for (let i = 0; i < 60 * 240 && !['won','lost'].includes(g.phase); i++) {
    if (g.phase === 'loot') choose(g, Math.max(0, g.offers.indexOf('power')));
    boss ||= g.enemies.some(e => e.kind === 'boss');
    step(g, g.heroes.map(h => botInput(g,h)));
  }
  assert.ok(boss);
  assert.equal(g.room, ROOMS);
  assert.equal(g.phase, 'won');
  assert.equal(g.splits.length, ROOMS);
  assert.equal(g.splits.at(-1),g.time);
  assert.ok(g.splits.every((time,i)=>time>(g.splits[i-1] || 0)));
});

test('a blocked corner stops vertical movement without teleporting the hero sideways', () => {
  const g = createRun(12);
  g.corners[0] = 48;
  const h = g.heroes[0];
  Object.assign(h, {x:26,y:108});
  step(g, [{y:-1}]);
  assert.equal(h.x, 26);
  assert.equal(h.y, 108);
});

test('all loot choices apply the listed stat to all surviving heroes', () => {
  for (const [item,field,factor,plus] of [
    ['power','damage',1.25,0], ['quick','delay',.8,0], ['magic','cooldown',.7,0],
    ['boots','speed',1.2,0], ['heart','max',1,35]
  ]) {
    const g = createRun(34);
    const base = g.heroes.map(h=>h[field]);
    g.phase='loot';
    g.offers=[item];
    choose(g,0);
    assert.deepEqual(g.heroes.map(h=>h[field]),base.map(n=>n*factor+plus));
  }
});

test('revival has one distinct sound cue while group healing shares one cue', () => {
  const g = createRun(11);
  const [a,b] = g.heroes;
  a.hp = 0;
  b.x = a.x;
  step(g,[{},{use:true}]);
  assert.equal(g.events.filter(e => e.kind === 'revive').length,1);
  step(g,[{},{},{skill:true}]);
  assert.equal(g.events.filter(e => e.kind === 'heal').length,3);
});

test('the optional relic costs ten coins once, and every hall shows a different one', () => {
  const g=createRun(2);
  const seen=new Set();
  for(let room=1;room<ROOMS;room++) {
    g.enemies=[];
    step(g,[]);
    Object.assign(g.heroes[0],g.chest);
    step(g,[{use:true}]);
    assert.ok(g.relic);
    seen.add(g.relic);
    g.coins=room===1?9:10;
    choose(g,0,true);
    assert.equal(g.coins,room===1?9:0);
    assert.equal(g.relics.length,room-1);
    choose(g,0,true);
    assert.equal(g.relics.length,room-1);
  }
  assert.equal(seen.size,4);
});

test('three distinct attackers trigger a single resonance burst', () => {
  const g=createRun(3,Array(3).fill('warrior'));
  const e=g.enemies[0];
  g.enemies=[e];
  Object.assign(e,{x:240,y:180,hp:500,max:500});
  g.heroes.forEach(h=>Object.assign(h,{x:240,y:200}));
  g.relics=['resonance'];
  step(g,g.heroes.map(()=>({attack:true})));
  assert.equal(e.hp,500-3*26-60);
  assert.equal(g.events.filter(e=>e.kind==='resonance').length,1);
});

test('dash pulse, thorns, and a party ward change combat independently', () => {
  const g=createRun(8);
  const h=g.heroes[0], e=g.enemies[0];
  g.enemies=[e];
  Object.assign(e,{x:h.x,y:h.y-6,hp:500,max:500});
  g.relics=['pulse','thorns','ward'];
  step(g,[{dash:true}]);
  assert.equal(e.hp,460);
  h.dodge=0;
  step(g,[]);
  assert.equal(e.hp,440);
  step(g,[{skill:true}]);
  assert.ok(g.heroes.every(a=>a.guard>0));
  assert.equal(h.guard,3);
});

test('thieves dodge while casting haste and bots avoid overlapping buffs', () => {
  const g=createRun(8,['thief','thief','thief']);
  step(g,g.heroes.map(h=>botInput(g,h)));
  assert.equal(g.heroes.filter(h=>h.cool>0).length,1);
  assert.ok(g.heroes[0].guard>0);
});

test('resonance uses the latest hit from each hero in a rolling window', () => {
  const g=createRun(3,Array(3).fill('warrior'));
  const e=g.enemies[0];
  g.enemies=[e];
  Object.assign(e,{x:240,y:180,hp:500,max:500,speed:0});
  g.heroes.forEach(h=>Object.assign(h,{x:240,y:200}));
  g.relics=['resonance'];
  step(g,[{attack:true}]);
  advance(g,60);
  step(g,[{attack:true},{attack:true}]);
  advance(g,35);
  step(g,[{},{},{attack:true}]);
  assert.equal(e.hp,500-4*26-60);
});
