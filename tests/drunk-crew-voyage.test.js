import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, step, continueFlight, STATIONS } from '../games/drunk-crew/logic.js';
import { MODES, upgrades, rolesAt, pilotInput, gunnerInput, engineerInput, medals } from '../games/drunk-crew/voyage.js';

const tick = 1/60;
function skip(s) {
  s.time=119.99;
  s.enemies=[];
  s.spawn=s.fault=Infinity;
  s.arrivals=s.schedule.length;
  step(s,{},tick);
}

test('expedition runs five sectors with three distinct choices and persistent equipment',()=>{
  assert.equal(MODES.length,7);
  let s=createRun(123,'expedition');
  for(let n=0;n<5;n++){
    assert.equal(s.sector,n);
    assert.equal(s.mods.length,n);
    skip(s);
    if(n===4)break;
    assert.equal(s.result,'upgrade');
    assert.equal(new Set(s.choices).size,3);
    assert.ok(s.choices.every(m=>upgrades[m]&&!s.mods.includes(m)));
    const score=s.score, choice=s.choices[1];
    s=continueFlight(s,1);
    assert.equal(s.score,score);
    assert.equal(s.mods.at(-1),choice);
    assert.equal(s.time,0);
  }
  assert.equal(s.result,'won');
  assert.ok(medals(s).length);
});

test('endless flight continues beyond two minutes and rush schedules all three flagships',()=>{
  const s=createRun(9,'endless');
  skip(s);
  assert.equal(s.result,null);
  assert.ok(s.time>=120);
  const rush=createRun(12,'rush');
  assert.deepEqual(rush.schedule.map(a=>a.kind),['warden','kraken','ai']);
  rush.time=4;
  step(rush,{},tick);
  assert.ok(rush.enemies.some(e=>e.boss));
  assert.ok(rush.enemies.every(e=>e.boss));
});

test('rotations transfer all three stations, chaos events expire and sabotage has cooldown',()=>{
  const s=createRun(21,'rotation');
  assert.deepEqual(rolesAt(s),[0,1,2]);
  s.time=61;
  assert.deepEqual(rolesAt(s),[2,0,1]);
  const c=createRun(8,'chaos');
  c.time=10.1;
  step(c,{},tick);
  assert.ok(c.mishap);
  const traitor=createRun(17,'traitor');
  const wrong=(traitor.spy+1)%3;
  step(traitor,{sabotage:wrong},tick);
  assert.equal(traitor.sabotageDelay,0);
  step(traitor,{sabotage:traitor.spy},tick);
  assert.ok(traitor.sabotageDelay>0);
  assert.ok(traitor.health.some(v=>v<100));
});

test('bot inputs are independent, address damage and kill enemies through the same simulation',()=>{
  const s=createRun(500);
  s.health[0]=0;
  for(let n=0;n<2400 && !s.result;n++){
    step(s,{...pilotInput(s),...gunnerInput(s),...engineerInput(s)},tick);
  }
  assert.ok(s.repairs>0 && s.kills>0 && s.travel>0 && s.fired>0);
});

test('docking requires low speed, restores supplies and pays once',()=>{
  const s=createRun(5,'expedition');
  s.port={x:s.ship.x,y:s.ship.y,life:20};
  s.hull=40;
  s.missiles=0;
  for(let n=0;n<120;n++)step(s,{},tick);
  assert.equal(s.docks,1);
  assert.ok(s.hull>40 && s.missiles===3);
  assert.equal(s.port,null);
});

test('boosted armory enables a charged shot and flak can intercept a projectile',()=>{
  const s=createRun(4);
  Object.assign(s.engineer,STATIONS[3]);
  step(s,{route:true},tick);
  for(let n=0;n<75;n++) step(s,{charge:true},tick);
  step(s,{aim:0},tick);
  assert.ok(s.shots.some(b=>b.kind==='plasma'));
  s.shots=[{x:s.ship.x+47,y:s.ship.y,kind:'enemy',speed:140,angle:Math.PI}];
  s.shotDelay=0;s.heat=0;s.hot=false;
  for(let n=0;n<5;n++)step(s,{aim:0,fire:true,flak:true},tick);
  assert.ok(!s.shots.some(b=>b.kind==='enemy'));
  assert.ok(s.intercepts>0);
});

test('power to the launcher locks one missile per target and spends the salvo',()=>{
  const s=createRun(4);
  s.power=[20,20,20,40];
  s.enemies=[120,250,500].map(y=>({x:770,y,kind:'warden',boss:true,hp:24,fire:2.5,angle:0}));
  step(s,{missile:true},tick);
  assert.equal(s.missiles,0);
  const salvo=s.shots.filter(b=>b.kind==='missile');
  assert.equal(new Set(salvo.map(b=>b.lock)).size,3);
  assert.ok(salvo.every(b=>s.enemies.includes(b.lock)));
});

test('engineer carries a spare from the reactor and cannot bypass a fire',()=>{
  const s=createRun(4,'expedition');
  Object.assign(s.engineer,STATIONS[0]);
  step(s,{spare:true},tick);
  assert.equal(s.spare,true);
  Object.assign(s.engineer,STATIONS[2]);
  s.health[2]=0;
  s.incidents[2]='fire';
  step(s,{spare:true},tick);
  assert.equal(s.spare,true);
  s.incidents[2]=null;
  step(s,{spare:true},tick);
  assert.equal(s.health[2],100);
  assert.equal(s.spare,false);
  assert.equal(s.repairs,1);
});

test('rush sends the next flagship within four seconds of a quick kill',()=>{
  const s=createRun(4,'rush');
  s.time=3;
  step(s,{},tick);
  s.enemies[0].hp=0;
  for(let i=0;i<241;i++) step(s,{},tick);
  assert.equal(s.arrivals,2);
});

test('a full expedition is winnable through crew inputs alone',()=>{
  let s=createRun(1,'expedition');
  for(let i=0;i<36010&&!s.result;i++) {
    step(s,{...pilotInput(s),...gunnerInput(s),...engineerInput(s)},tick);
    if(s.result==='upgrade')s=continueFlight(s,0);
  }
  assert.equal(s.result,'won');
  assert.equal(s.sector,4);
  assert.equal(s.mods.length,4);
  assert.equal(s.bosses,3);
});

test('single controller goes to the human gunner if the pilot seat is automated',async()=>{
  const {seatPads}=await import('../games/drunk-crew/input.js');
  assert.deepEqual(seatPads([3,null],[true,false,false]),[null,3]);
  assert.deepEqual(seatPads([3,5],[true,false,false]),[3,5]);
  assert.deepEqual(seatPads([null,5],[false,false,false]),[null,5]);
});

test('tractor pulls distant pods, spends fuel and cuts out with reactor loss',()=>{
  const s=createRun(5);
  const pod={x:s.ship.x+180,y:s.ship.y,life:8};
  s.pods.push(pod);
  step(s,{tractor:true},tick);
  assert.ok(pod.x<s.ship.x+180 && s.fuel<100);
  const before=pod.x;
  s.health[0]=0;
  step(s,{tractor:true},tick);
  assert.equal(pod.x,before);
  s.health[0]=100;
  for(let i=0;i<60;i++)step(s,{tractor:true},tick);
  assert.equal(s.pickups,1);
});

test('a broken thruster pulls the ship sideways until repaired',()=>{
  const s=createRun(5,'expedition');
  s.health[2]=35;
  step(s,{x:1,heading:0,boost:true},tick);
  assert.ok(Math.abs(s.ship.vy)>0);
  s.health[2]=100;
  const before=Math.abs(s.ship.vy);
  step(s,{x:1,heading:0,boost:true},tick);
  assert.ok(Math.abs(s.ship.vy)<before);
});

test('flak fires without the primary button and rotation keeps engineer shortcuts',async()=>{
  const {crewCommands}=await import('../games/drunk-crew/controls.js');
  const s=createRun(2,'rotation');
  step(s,{flak:true},tick);
  assert.equal(s.fired,3);
  s.time=61;
  const cmd=crewCommands(s,{mouseFire:true,route:true,emergency:true,spare:true},[],[false,false,false],{});
  assert.ok(cmd.repair && cmd.route && cmd.emergency && cmd.spare);
  assert.equal(cmd.fire,undefined);
});

test('menu and upgrade controls follow the available pad even in the gunner seat',async()=>{
  const {menuInput}=await import('../games/drunk-crew/input.js');
  const x=(seat,button)=>seat===1 && button===2;
  assert.equal(menuInput('upgrade',[null,3],x),'pick2');
  assert.equal(menuInput('upgrade',[1,3],x),undefined);
  assert.equal(menuInput('menu',[null,3],(seat,b)=>seat===1&&b===0),'launch');
  assert.equal(menuInput('menu',[null,3],(seat,b)=>seat===1&&b===15),'next');
  assert.equal(menuInput('menu',[null,null],()=>true),undefined);
});
