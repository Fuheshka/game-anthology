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
  a.x = -arena(g).rx - 87;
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

test('a fresh jump breaks a grab, a held jump does not, and the holder cannot instantly regrab', () => {
  const g=closePair();
  run(g,.16,{grab:true},{jump:true});
  assert.ok(g.players[0].holding);
  step(g,[{grab:true},{}]);
  step(g,[{grab:true},{jump:true}]);
  assert.ok(g.events.some(e=>e.type==='escape'));
  assert.equal(g.players[0].heldId,null);
  run(g,.16,{grab:true});
  assert.ok(!g.players[0].holding && g.players[1].z>0);
  assert.equal(g.players[1].hp,100);
});

test('a committed throw carries farther than a tap', () => {
  const speed = delay => {
    const g=closePair();
    run(g,delay,{grab:true});
    step(g,[{},{}]);
    return g.players[1].vx;
  };
  assert.ok(speed(.5)>speed(.05)*1.25);
});

test('a thrown knight can bowl over the third fighter once, without hitting the thrower', () => {
  const g=trio();
  const [a,b,c]=g.players;
  g.players.forEach((p,i)=>Object.assign(p,{x:[-130,-50,70][i],y:0}));
  for(let i=0;i<50;i++) step(g,[{grab:true},{},{}]);
  let strikes=0;
  for(let i=0;i<60;i++) {
    step(g,[{},{},{}]);
    strikes+=g.events.filter(e=>e.type==='strike').length;
  }
  assert.equal(strikes,1);
  assert.equal(a.hp,100);
  assert.equal(b.hp,82);
  assert.ok(c.hp<100 && c.x>70);
});

function knockToEdge() {
  const g=closePair();
  g.players[0].x=arena(g).rx-109;
  g.players[1].x=arena(g).rx-29;
  run(g,.37,{hit:true});
  return g;
}

test('a forced fall gives a short rescue window and only one rescue per round', () => {
  const g=knockToEdge();
  const [a,b]=g.players;
  assert.ok(b.ledge>0 && !b.out && !g.winner);
  step(g,[{},{jump:true}]);
  assert.ok(g.events.some(e=>e.type==='save'));
  run(g,.65);
  assert.ok(!b.out && b.x<arena(g).rx && !b.ledge);
  a.x=arena(g).rx-109; b.x=arena(g).rx-29;
  run(g,.7,{hit:true});
  assert.equal(g.winner,'p1');
  nextRound(g);
  assert.equal(g.players[1].saved,false);
});

test('a hanging knight cannot hit or collect items and loses on timeout', () => {
  const g=knockToEdge();
  const b=g.players[1];
  assert.ok(b.ledge>0);
  g.item={kind:'pan',age:0,x:b.x,y:b.y};
  run(g,.08,{},{hit:true});
  assert.equal(b.pan+b.swing,0);
  g.tick=60/STEP-1;
  g.players[0].hp=1;
  step(g,[{},{}]);
  assert.equal(g.winner,'p1');
  const idle=knockToEdge();
  run(idle,1.1);
  assert.equal(idle.winner,'p1');
});

test('front position rotates between three players on each arena', () => {
  const g=trio();
  const front = new Set();
  for(let i=0;i<3;i++) {
    front.add(g.players.find(p=>p.y>0).id);
    nextRound(g);
  }
  assert.equal(front.size,3);
});

test('a dash cannot chain into a free hit or a grab during recovery', () => {
  for(const key of ['hit','grab']) {
    const g=closePair();
    step(g,[{dash:true},{}]);
    const hp=g.players[1].hp;
    run(g,.2,{[key]:true,x:1});
    assert.equal(g.players[1].hp,hp);
    assert.equal(g.players[0].holding,0);
    assert.equal(g.players[0].swing,0);
  }
});

test('a recovering fighter has a moment to move before another melee hit', () => {
  const g=trio();
  const [a,b,c]=g.players;
  g.players.forEach((p,i)=>Object.assign(p,{x:[-82,0,98][i],y:0}));
  for(let i=0;i<12;i++) step(g,[{hit:true},{},{}]);
  assert.equal(b.hp,83);
  for(let i=0;i<13;i++) step(g,[{},{},{hit:true}]);
  assert.equal(b.hp,83);
  assert.equal(a.hp+c.hp,200);
});

test('replay retains the final 2.5 seconds without keeping mutable game state', async () => {
  const {createReplay}=await import('../games/rag-knights/replay.js');
  const tape=createReplay();
  const g=trio();
  assert.equal(tape.length,0);
  for(let frame=0;frame<240;frame++) {
    g.tick=frame*2;
    g.players[0].x=frame;
    g.item={kind:'banana',age:frame};
    tape.record(g,frame/60,[{type:'hit',tick:g.tick}]);
  }
  g.players[0].x=999;
  g.item.age=999;
  g.wins[0]++;
  assert.equal(tape.length,150);
  assert.equal(tape.at(0).game.players[0].x,90);
  assert.equal(tape.at(149).game.item.age,239);
  assert.equal(tape.at(149).game.wins[0],0);
  assert.equal(tape.at(149).effects[0].tick,478);
  tape.reset();
  assert.equal(tape.length,0);
  assert.equal(tape.at(0),undefined);
});

test('replay framing follows the edge while keeping opposite players visible', async () => {
  const {replayCamera}=await import('../games/rag-knights/replay.js');
  const layout={x:640,y:435,s:1};
  const g=closePair();
  const [a,b]=g.players;
  a.x=-510; b.x=-425;
  const near=replayCamera(g,layout,1280,720);
  assert.ok(near.zoom>1.15 && near.x<=0);
  assert.ok((layout.x+a.x-85)*near.zoom + near.x>=0);
  b.x=510;
  const wide=replayCamera(g,layout,1280,720);
  assert.ok(wide.zoom<near.zoom && wide.zoom>=1);
  assert.ok((layout.x+b.x+85)*wide.zoom + wide.x<=1280);
});

test('the last knight hanging must climb back to win, otherwise both are out', () => {
  for (const save of [true,false]) {
    const g=knockToEdge();
    g.players[0].x=arena(g).rx+87;
    step(g,[{},{}]);
    assert.equal(g.winner,null);
    run(g,1.2,{},{jump:save});
    assert.equal(g.winner,save?'p2':'draw');
  }
});

test('both sides can catch the edge after the forced recoil of a grab escape', () => {
  for(const id of [0,1]) {
    const g=createMatch();
    const [a,b]=g.players;
    a.x=id===0?-arena(g).rx+8:arena(g).rx-93;
    b.x=a.x+69;
    step(g,[{grab:true},{}]);
    step(g,[{},{jump:true}]);
    assert.ok(g.events.some(e=>e.type==='escape'));
    for(let i=0;i<90&&!g.players[id].ledge;i++) step(g,[{},{}]);
    assert.ok(g.players[id].ledge>0 && !g.winner);
    const inputs=[{},{}];
    inputs[id].jump=true;
    step(g,inputs);
    assert.ok(g.events.some(e=>e.type==='save' && e.id===id));
    run(g,.6);
    assert.ok(g.players[id].saved && !g.players[id].out);
  }
});

test('all three arenas double the room to fight and fit the same ellipse on screen', async () => {
  const {layout}=await import('../games/rag-knights/scenery.js');
  for (const [round,rx,ry] of [[1,513,305],[4,465,280],[7,435,315]]) {
    const g=createMatch(round);
    const field=arena(g);
    assert.ok(field.rx*field.ry >= 1.85*rx*ry);
    for(const [w,h] of [[1280,720],[390,844],[844,390],[1024,768]]) {
      const L=layout(w,h,false,g);
      assert.equal(L.rx,field.rx*L.s);
      assert.equal(L.ry,field.ry*L.s*.55);
      assert.ok(L.rx<=w*.48 && L.rx>w*.34 && L.y+L.ry<h*.93);
    }
    g.players[0].x=-(rx+50);
    step(g,[]);
    assert.equal(g.winner,null);
  }
});

function beforeHazard(round,age=0) {
  const g=createMatch(round);
  g.drop=Infinity;
  g.tick=360+age-1;
  return g;
}

test('each hazard has a safe warning, six distinct opening events and one warning sound per slot', async () => {
  const {hazardAt}=await import('../games/rag-knights/logic.js');
  const kinds=new Set();
  for(let round=1;round<=6;round++) {
    const g=createMatch(round);
    g.drop=Infinity;
    const p=g.players[0];
    p.x=0;
    let cues=0;
    while(g.tick<359) {
      step(g,[]);
      if(g.events.some(e=>e.type==='warning')) cues++;
    }
    assert.deepEqual([p.x,p.y,p.z,p.hp,cues],[0,0,0,100,1]);
    assert.equal(hazardAt(g).age,-1);
    step(g,[]);
    assert.equal(hazardAt(g).age,0);
    kinds.add(hazardAt(g).kind);
    g.tick+=360;
    assert.equal(hazardAt(g),null);
    g.tick+=300;
    assert.notEqual(hazardAt(g).kind,[...kinds].at(-1));
    nextRound(g);
    assert.equal(hazardAt(g),null);
  }
  assert.equal(kinds.size,6);
});

test('meteors launch grounded players once per impact and a well timed jump clears them', () => {
  for(const air of [false,true]) {
    const g=beforeHazard(1);
    const p=g.players[0];
    p.x=0;
    if(air) p.z=80;
    run(g,.2);
    assert.equal(p.hp,air?100:85);
    if(!air) assert.ok(p.z>0 && Math.abs(p.vx)>0);
  }
});

test('portals exchange sides once and do not detach a captive', () => {
  const g=beforeHazard(2);
  const [a,b]=g.players;
  a.x=-arena(g).rx*.5;
  run(g,.8);
  assert.ok(a.x>0);
  const pair=beforeHazard(2,-1);
  pair.players[0].x=-arena(pair).rx*.5;
  pair.players[1].x=pair.players[0].x+78;
  run(pair,.1,{grab:true});
  assert.equal(pair.players[0].heldId,1);
  assert.ok(pair.players.every(p=>p.x<0));
});

test('vortex draws fighters inward, jumps avoid its pull and springs bounce only once', () => {
  const g=beforeHazard(3);
  const [a,b]=g.players;
  b.z=80;
  run(g,.15);
  assert.ok(a.x>-210 && b.x===220);
  const spring=beforeHazard(4);
  spring.players[0].x=0;
  run(spring,.2);
  assert.ok(spring.players[0].z>90);
  run(spring,1);
  assert.equal(spring.players[0].z,0);
});

test('lightning fronts can be jumped and moon gravity lengthens a jump', () => {
  const g=beforeHazard(5);
  const [a,b]=g.players;
  run(g,.8);
  run(g,.6,{},{jump:true});
  assert.ok(a.hp<100 && a.x>-220);
  assert.equal(b.hp,100);
  const moon=beforeHazard(6);
  run(moon,.75,{jump:true});
  assert.ok(moon.players[0].z>80);
});

test('event phase is identical on replay and ignores later rounds', async () => {
  const {hazardAt}=await import('../games/rag-knights/logic.js');
  const {createReplay}=await import('../games/rag-knights/replay.js');
  const g=beforeHazard(5,128);
  const tape=createReplay();
  step(g,[]);
  tape.record(g,1,[]);
  const phase=hazardAt(g);
  nextRound(g);
  assert.equal(hazardAt(g),null);
  assert.deepEqual(hazardAt(tape.at(0).game),phase);
});

test('phone camera enlarges close fights, keeps the edge visible and follows the last survivor', async () => {
  const {phoneZoom,layout}=await import('../games/rag-knights/scenery.js');
  const g=createMatch(1,3);
  const L=layout(390,844,false,g);
  assert.ok(phoneZoom(g,L,390,844)>1.35);
  g.players[2].x=arena(g).rx-25;
  assert.equal(phoneZoom(g,L,390,844),1);
  g.players[2].lostAt=0;
  g.tick=41;
  assert.ok(phoneZoom(g,L,390,844)>1.35);
  assert.equal(phoneZoom(g,layout(1280,720,false,g),1280,720),1);
});

test('the last lightning front and meteor crater retire with their timers', async () => {
  const {hazardAt}=await import('../games/rag-knights/logic.js');
  for(const [round,last] of [[1,254],[5,210]]) {
    const g=beforeHazard(round,last+1);
    assert.equal(hazardAt(g).age,last);
    step(g,[]);
    assert.equal(hazardAt(g),null);
  }
});

test('a full throw in low gravity still grants a ledge save on the first landing', () => {
  const g=beforeHazard(6);
  const [a,b]=g.players;
  a.x=arena(g).rx-135;
  b.x=a.x+80;
  for(let i=0;i<51;i++) step(g,[{grab:true},{}]);
  assert.equal(a.heldId,1);
  for(let i=0;i<100;i++) step(g,[]);
  assert.ok(b.ledge>0 && !g.winner && !b.saved);
  step(g,[{},{jump:true}]);
  assert.ok(b.saved && !b.out);
});

test('real ring boundaries keep both knights in frame during fights and replays', async () => {
  const {layout,phoneZoom}=await import('../games/rag-knights/scenery.js');
  const {replayCamera}=await import('../games/rag-knights/replay.js');
  for(const [w,h] of [[1280,720],[390,844],[844,390]]) {
    for(const round of [1,4,7]) {
      const g=createMatch(round);
      const [a,b]=g.players;
      const L=layout(w,h,false,g);
      a.x=-arena(g).rx;
      for(const x of [a.x+85,-a.x]) {
        b.x=x;
        const camera=replayCamera(g,L,w,h);
        const zoom=phoneZoom(g,L,w,h);
        for(const p of [a,b]) {
          const edge=p.x+Math.sign(p.x)*85;
          const live=L.x+edge*L.s*zoom;
          const replay=(L.x+edge*L.s)*camera.zoom+camera.x;
          assert.ok(live>=0 && live<=w && replay>=0 && replay<=w);
        }
      }
    }
  }
});
