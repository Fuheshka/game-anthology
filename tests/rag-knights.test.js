import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, nextRound, step, STEP, botInput, arena } from '../games/rag-knights/logic.js';

function run(game, seconds, a = {}, b = {}) {
  for (let i = 0; i < Math.round(seconds / STEP); ++i) step(game, [a, b]);
}
function closePair() {
  const g = createMatch();
  g.players[0].x = -40;
  g.players[1].x = 40;
  return g;
}

test('clock stops at 60 seconds, resolves health and handles ties', () => {
  const g = createMatch();
  g.drop = Infinity;
  run(g, 59);
  assert.equal(g.winner, null);
  run(g, 1);
  assert.equal(g.winner, 'draw');
  nextRound(g);
  g.drop = Infinity;
  g.players[1].hp = 75;
  run(g, 61);
  assert.equal(g.winner, 'p1');
  assert.deepEqual(g.wins, [1, 0]);
  assert.equal(g.time, 0);
});

test('ring outs and knockouts score once, arenas rotate every third round', () => {
  const g = createMatch();
  for (let round = 1; round <= 10; ++round) {
    assert.equal(g.round, round);
    assert.equal(g.stage, Math.floor((round - 1) / 3) % 3);
    if (round % 2) g.players[1].x = arena(g).rx + 20;
    else g.players[1].hp = 0;
    run(g, 2);
    assert.equal(g.winner, 'p1');
    assert.deepEqual(g.wins, [round, 0]);
    nextRound(g);
  }
});

test('movement has momentum, jumping clears a swing and lands', () => {
  const g = createMatch();
  run(g, 0.25, { x: 1, y: -1 });
  const { x, y } = g.players[0];
  run(g, 0.05);
  assert.ok(g.players[0].x > x && g.players[0].y < y);
  const duel = closePair();
  run(duel, 0.24, {}, { jump: true });
  assert.ok(duel.players[1].z > 60);
  run(duel, 0.5, { hit: true });
  assert.equal(duel.players[1].hp, 100);
  assert.equal(duel.players[1].z, 0);
});

test('swing knocks back, dash shoves, cooldown prevents repeated damage', () => {
  for (const action of ['hit', 'dash']) {
    const g = closePair();
    run(g, 0.18, { [action]: true });
    const p = g.players[1];
    assert.ok(p.x > 55 && p.hp < 100);
    const hp = p.hp;
    run(g, 0.1, { [action]: true });
    assert.equal(p.hp, hp);
  }
});

test('grab carries, release throws in chosen direction, long holds expire', () => {
  for (const release of [true, false]) {
    const g = closePair();
    run(g, 0.22, { grab: true, x: -1 });
    const [a, b] = g.players;
    assert.ok(a.holding && b.x < a.x && b.z > 0);
    run(g, release ? 0.05 : 1.1, { grab: !release, x: -1 });
    assert.ok(!a.holding && b.vx < 0 && b.hp < 100);
  }
});

test('specials change combat, banana slips and timed blast affects both fighters', () => {
  for (const kind of ['pan', 'magnet', 'banana', 'bomb']) {
    const g = closePair();
    const [a, b] = g.players;
    g.item = { kind, x: a.x, y: a.y, age: 0 };
    run(g, 0.1);
    if (kind === 'pan') {
      run(g, 0.15, { hit: true });
      assert.ok(b.hp <= 70);
    }
    if (kind === 'banana') assert.ok(a.stun > 0 && a.z > 0);
    if (kind === 'magnet') assert.ok(b.x < 40);
    if (kind === 'bomb') {
      assert.equal(a.hp, 100);
      run(g, 3);
      assert.ok(a.hp < 100 && b.hp < 100);
    }
    assert.equal(g.item, null);
  }
});

test('bot reaches and defeats a stationary opponent, simultaneous KO is a draw', () => {
  const g = createMatch();
  g.drop = Infinity;
  for (let i = 0; i < 30 / STEP && !g.winner; ++i) step(g, [{}, botInput(g)]);
  assert.equal(g.winner, 'p2');
  const duel = closePair();
  duel.players.forEach(p => { p.hp = 1; });
  run(duel, 0.3, { hit: true }, { hit: true });
  assert.equal(duel.winner, 'draw');
});

test('a grab interrupts a queued swing and keeps the captive above the ground', () => {
  const g = closePair();
  run(g, .025, {}, { hit: true });
  run(g, .16, { grab: true });
  assert.equal(g.players[1].swing, 0);
  assert.equal(g.players[0].hp, 100);
  assert.ok(g.players[1].z > 0);
});

test('a fighter who has fallen cannot be saved or knocked out by a late pickup', () => {
  const g = createMatch();
  const a = g.players[0];
  a.x = arena(g).rx + 3;
  run(g, .05);
  assert.ok(a.out);
  g.item = { kind:'banana', age:0, x:a.x, y:a.y };
  run(g, .05);
  assert.equal(a.hp, 100);
  run(g, .5);
  assert.equal(g.winner, 'p2');
});

test('a last-second fall counts before the health tiebreak', () => {
  const g = createMatch();
  g.tick = 60 / STEP - 1;
  g.players[1].hp = 60;
  g.players[0].x = arena(g).rx + 8;
  step(g, [{},{}]);
  assert.equal(g.winner, 'p2');
});

test('once someone falls, movement during the fall animation cannot turn a win into a draw', () => {
  const g = createMatch();
  g.players[0].x = -arena(g).rx - 1;
  g.players[1].x = arena(g).rx - 5;
  run(g, 1, {}, { x: 1 });
  assert.equal(g.winner, 'p2');
});

test('an uncollected item expires and the full rotation appears within a round', () => {
  const g = createMatch();
  const kinds = new Set();
  for (let i = 0; i < 40 / STEP; i++) {
    step(g,[{},{}]);
    if (g.item) kinds.add(g.item.kind);
  }
  assert.deepEqual([...kinds], ['pan', 'banana', 'magnet', 'bomb']);
});

test('bombs threaten both sides equally and idle players tie on every arena', () => {
  for (const round of [1, 4, 7]) {
    const g = createMatch(round);
    const [blue, red] = g.players;
    let bombs = 0;
    for (let i = 0; i < 60 / STEP; i++) {
      step(g, [{}, {}]);
      if (g.item?.kind === 'bomb' && g.item.age === STEP) {
        bombs++;
        assert.equal(Math.abs(blue.x - g.item.x), Math.abs(red.x - g.item.x));
      }
    }
    assert.ok(bombs > 0);
    assert.equal(g.winner, 'draw');
    assert.equal(blue.hp, red.hp);
  }
});

test('simultaneous grabs bounce apart without granting either player priority', () => {
  const g = closePair();
  const [a,b] = g.players;
  step(g,[{grab:true},{grab:true}]);
  assert.equal(a.holding + b.holding, 0);
  assert.ok(a.vx < 0 && b.vx > 0);
  assert.equal(a.hp, b.hp);
  assert.ok(a.cooldown > 0 && a.cooldown === b.cooldown);
});

test('a contested pickup waits for one player to get closer', () => {
  const g = closePair();
  const [a,b] = g.players;
  g.item={kind:'pan',x:0,y:0,age:0};
  step(g,[{},{}]);
  assert.equal(a.pan + b.pan, 0);
  b.x -= 5;
  step(g,[{},{}]);
  assert.ok(b.pan && !a.pan);
});

test('mirrored approaches with grab held stay fair for an entire round', () => {
  const g = createMatch();
  run(g, 60, { x:1, grab:true }, { x:-1, grab:true });
  assert.equal(g.winner, 'draw');
  assert.equal(g.players[0].hp, g.players[1].hp);
});

function trio() {
  const g = createMatch(1, 3);
  assert.equal(g.players.length, 3);
  return g;
}

test('trio continues after a ring-out and awards the last survivor a win', () => {
  const g = trio();
  const [a, b, c] = g.players;
  assert.deepEqual(g.wins, [0,0,0]);
  a.x = -600;
  step(g, [{},{},{}]);
  assert.equal(g.winner, null);
  const x = c.x;
  step(g, [{jump:true,hit:true},{},{x:1}]);
  assert.equal(a.swing, 0);
  assert.ok(c.x > x);
  b.hp = 0;
  step(g, [{},{},{}]);
  assert.equal(g.winner, 'p3');
  assert.deepEqual(g.wins, [0,0,1]);
  nextRound(g);
  assert.equal(g.players.length,3);
  assert.equal(g.round,2);
  assert.ok(g.players.every(p => p.hp === 100 && !p.out));
  assert.deepEqual(g.wins, [0,0,1]);
});

test('trio timeout ignores an eliminated full-health player, including ties', () => {
  for (const hp of [30,50,70]) {
    const g=trio();
    const [a,b,c]=g.players;
    a.out=true;
    b.hp=50;
    c.hp=hp;
    g.tick=60/STEP-1;
    step(g,[{},{},{}]);
    assert.equal(g.winner,hp===50?'draw':hp>50?'p3':'p2');
  }
});

test('third player can hit, carry and throw one opponent while another moves', () => {
  const g=trio();
  const [a,b,c]=g.players;
  Object.assign(a,{x:-80,y:0});
  Object.assign(c,{x:0,y:0});
  const x=b.x;
  for(let i=0;i<18;i++) step(g,[{},{x:1},{grab:true}]);
  assert.ok(c.holding && a.z>0 && b.x>x);
  step(g,[{},{},{x:-1}]);
  assert.ok(a.vx<0 && a.hp<100 && b.hp===100);
  nextRound(g);
  Object.assign(g.players[1],{x:84,y:0});
  Object.assign(g.players[2],{x:0,y:0});
  for(let i=0;i<18;i++) step(g,[{},{},{hit:true}]);
  assert.equal(g.players[1].hp,83);
});

test('a third fighter can break a grab by hitting the holder', () => {
  const g=trio();
  g.players.forEach((p,i)=>Object.assign(p,{x:[0,-80,97][i],y:0}));
  for(let i=0;i<20;i++) step(g,[{grab:true},{},{hit:true}]);
  assert.ok(g.players[0].hp<100 && !g.players[0].holding);
  assert.equal(g.players[1].hp,100);
});

test('trio pickups, bombs and simultaneous knockouts include player three', () => {
  const g=trio();
  const [a,b,c]=g.players;
  g.item={kind:'magnet',age:0,x:c.x,y:c.y};
  step(g,[{},{},{}]);
  assert.ok(c.magnet && a.vx>0 && b.vx<0);
  g.players.forEach((p,i)=>Object.assign(p,{x:(i-1)*80,y:0,hp:20}));
  g.item={kind:'bomb',x:0,y:0,age:2.4};
  step(g,[{},{},{}]);
  assert.equal(g.winner,'draw');
  assert.deepEqual(g.wins,[0,0,0]);
});

test('all three spawns have enough room for a short step toward the edge', () => {
  for (const round of [1,4,7]) {
    const g = createMatch(round,3);
    for(let i=0;i<0.52/STEP;i++) step(g,[{y:-1},{y:-1},{y:1}]);
    assert.ok(g.players.every(p=>!p.out));
  }
});

test('a lethal item removes its victim before grabs can target them in the same tick', () => {
  const g=trio();
  const [a,b]=g.players;
  g.players.forEach((p,i)=>Object.assign(p,{x:[-80,0,250][i],y:0}));
  b.hp=5;
  g.item={kind:'banana',x:0,y:0,age:0};
  step(g,[{grab:true},{},{}]);
  assert.equal(b.hp,0);
  assert.equal(b.lostAt,1);
  assert.equal(a.heldId,null);
  assert.equal(a.holding,0);
  assert.deepEqual(g.events.map(e=>e.type),['banana','out']);
  assert.equal(g.winner,null);
});
