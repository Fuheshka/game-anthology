import test from 'node:test';
import assert from 'node:assert/strict';
import { expedition, travel, step, botInput, choose, train, visit } from '../games/dungeon-rush/logic.js';

function clear(g) {
  g.enemies=[];
  step(g,[]);
  if(g.phase==='clear'){
    Object.assign(g.heroes[0],g.chest);
    step(g,[{use:true}]);
  }
}

test('the campaign generates a reproducible 15-stop map, branch choice changes combat',()=>{
  const a=expedition(22), b=expedition(22);
  assert.deepEqual(a.map,b.map);
  assert.notDeepEqual(a.map,expedition(23).map);
  assert.equal(a.map.length,15);
  assert.equal(a.phase,'map');
  assert.deepEqual(a.map.filter(x=>x.length===1).flat(),['queen','golem','king']);
  travel(a,0);travel(b,1);
  assert.notEqual(a.node,b.node);
  assert.deepEqual(a.path,[0]);
  assert.equal(a.room,1);
  travel(a,1);
  assert.equal(a.room,1);
  clear(a);
  assert.equal(a.phase,'train');
  const time=a.time;
  step(a,[{attack:true}]);
  assert.equal(a.time,time);
  train(a,[0,1,0]);
  assert.deepEqual(a.heroes.map(h=>h.talents.length),[1,1,1]);
  assert.equal(a.phase,'map');
  travel(a,0);clear(a);
  assert.equal(a.phase,'loot');
  choose(a,0);
  assert.equal(a.phase,'map');
  travel(a,1);
  assert.equal(a.phase,'event');
  visit(a,2);
  assert.equal(a.phase,'map');
  assert.equal(a.path.length,3);
});

test('camp revives, market cannot overspend, blood pact costs health, effects stay in this run',()=>{
  for(const node of ['camp','shop','altar']){
    const g=expedition(3);
    g.map[0]=[node];
    travel(g,0);
    const h=g.heroes[0];
    const d=h.damage;
    if(node==='camp')h.hp=0;
    if(node==='shop'){
      g.coins=0;
      visit(g,0);
      assert.equal(g.phase,'event');
      g.coins=20;
    }
    visit(g,0);
    assert.equal(g.phase,'map');
    if(node==='camp')assert.ok(h.hp>0);
    if(node==='shop')assert.ok(g.coins<20);
    if(node==='altar')assert.ok(h.hp<h.max && h.damage>d);
    assert.equal(expedition(3).heroes[0].damage,d);
  }
});

test('a real expedition can defeat three guardians with persistent builds and no state edits',()=>{
  const g=expedition(7);
  const bosses=new Set();
  for(let i=0;i<60*600 && !['lost','won'].includes(g.phase);i++){
    if(g.phase==='map')travel(g,0);
    else if(g.phase==='event')visit(g,g.node==='camp'?0:2);
    else if(g.phase==='train')train(g,[0,1,0]);
    else if(g.phase==='loot')choose(g, Math.max(0,g.offers.indexOf('power')),g.coins>=19);
    else {
      if(g.enemies.some(e=>e.kind==='boss'))bosses.add(g.node);
      step(g,g.heroes.map(h=>botInput(g,h)));
    }
  }
  assert.equal(g.phase,'won','stopped at '+g.path.length+' '+g.node);
  assert.equal(bosses.size,3);
  assert.equal(g.splits.length,12);
  assert.equal(g.heroes[0].talents.length,3);
  assert.equal(g.build.length,6);
});

test('later acts require clearing reinforcements, kills pay every third enemy',()=>{
  const g=expedition(101);
  g.path=[0,1,0,1,0];
  g.room=4;
  travel(g,1);
  assert.ok(g.reserve.length>0);
  const waves=g.reserve.length;
  g.enemies=[];
  step(g,[]);
  assert.equal(g.phase,'fight');
  assert.equal(g.reserve.length,waves-1);
  assert.ok(g.enemies.length);
  const gold=g.coins;
  g.enemies=Array.from({length:3},()=>({kind:'bat',hp:1,x:196,y:195}));
  step(g,[{attack:true}]);
  assert.equal(g.coins,gold+1+(g.phase==='clear'?5:0));
});

test('each guardian has a distinct opening attack',()=>{
  for(const [i,node] of ['queen','golem','king'].entries()) {
    const g=expedition(1);
    g.path=Array(4+i*5).fill(0);
    g.room=3+4*i;
    travel(g,0);
    g.enemies=g.enemies.filter(e=>e.kind==='boss');
    g.enemies[0].attack=0;
    step(g,[]);
    assert.equal(g.node,node);
    assert.equal(g.zones.length,[3,9,0][i]);
    assert.equal(g.shots.length,[0,0,11][i]);
  }
});

test('starting keepsakes trade power for a cost without changing the route',()=>{
  const base=expedition(273);
  const brood=expedition(273,undefined,0,1);
  const iron=expedition(273,undefined,0,2);
  const crown=expedition(273,undefined,0,3);
  for(const g of [brood,iron,crown])assert.deepEqual(g.map,base.map);
  assert.ok(brood.heroes[0].cooldown<base.heroes[0].cooldown && brood.heroes[0].max<base.heroes[0].max);
  assert.ok(iron.heroes[0].armor>0 && iron.heroes[0].speed<base.heroes[0].speed);
  assert.equal(crown.coins,18);
  assert.equal(crown.haunted,true);
  assert.equal(base.coins,6);
});

test('each biome has a single-use object, requiring proximity and interaction',()=>{
  for(const act of [0,1,2]){
    const g=expedition(22);
    g.path=Array(act*5).fill(0);
    g.room=act*4;
    travel(g,0);
    const h=g.heroes[0];
    step(g,[{use:true}]);
    assert.ok(g.shrine);
    h.hp-=50;
    const before=h.hp;
    Object.assign(h,{x:g.shrine.x,y:g.shrine.y});
    step(g,[{use:true}]);
    assert.equal(g.shrine,null);
    if(!act)assert.ok(h.hp>before);
    if(act===1)assert.ok(g.enemies.some(e=>e.hp<e.max));
    if(act===2)assert.ok(g.heroes.every(a=>a.guard>0));
  }
});

test('chosen class talents fork attacks, automate turrets and reinforce the party',()=>{
  const g=expedition(41,['warrior','mage','engineer']);
  travel(g,0);
  clear(g);
  train(g,[1,0,0]);
  travel(g,0);
  step(g,[{skill:true},{attack:true},{skill:true}]);
  assert.ok(g.heroes.every(h=>h.guard>0));
  assert.equal(g.shots.filter(s=>s.id===1).length,3);
  assert.equal(g.mines.filter(m=>m.turret).length,1);
  assert.equal(g.shots.filter(s=>s.id===2).length,1);
});

test('Abyss scales the same map and the final guardian unlocks the last keepsake',()=>{
  const a=expedition(19), b=expedition(19,undefined,1);
  assert.deepEqual(a.map,b.map);
  travel(a,1);travel(b,1);
  assert.ok(b.enemies[0].max>a.enemies[0].max && b.enemies[0].damage>a.enemies[0].damage);
  const c=expedition(19);
  c.path=Array(14).fill(0);
  c.room=11;
  travel(c,0);
  clear(c);
  assert.equal(c.phase,'won');
  assert.equal(c.trophies,3);
});
