import { plan, stops, guardians, populate, hazards, zone, train, visit } from './campaign.js';
export { train, visit };
export const ROLES = ['warrior', 'mage', 'thief', 'engineer', 'healer'];
export const ROOMS = 5;
export const REVIVE = 6;
export const PRICE = 10;
const relics = ['pulse','thorns','ward','resonance'];
export const DT = 1 / 60;
const stats = {
  // health, speed, attack damage, attack delay, skill cooldown
  warrior: [150, 76, 26, .55, 7],
  mage: [86, 78, 21, .54, 6],
  thief: [100, 99, 13, .23, 9],
  engineer: [112, 77, 14, .34, 5],
  healer: [98, 82, 14, .48, 8]
};
const monsters = {
  brood:[126,20,13], brute:[165,22,23], wisp:[64,48,11],
  slime: [92, 39, 17], bat: [60, 64, 12], skull: [112, 35, 18], boss: [3100, 43, 28]
};
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function nearest(a, list) {
  return list.reduce((b, c) => !b || dist(a,c) < dist(a,b) ? c : b, null);
}
function direction(a,b) {
  const d = dist(a,b) || 1;
  return { x:(b.x-a.x)/d, y:(b.y-a.y)/d };
}
function random(g) {
  g.seed = (Math.imul(1664525, g.seed) + 1013904223) >>> 0;
  return g.seed / 4294967296;
}

export function createRun(seed, roles = ['warrior', 'mage', 'healer']) {
  const heroes = roles.map((role, id) => {
    const [max, speed, damage, delay, cooldown] = stats[role];
    return { id, role, hp:max, max, speed, damage, delay, cooldown, guard:0, haste:0,
      attack:0, cool:0, dash:0, dodge:0, hit:0, dx:0, dy:-1, moving:false };
  });
  const g = { seed, heroes, relics:[], rotation:seed % relics.length, splits:[], time:0, room:0, coins:REVIVE, kills:0, build:[], events:[] };
  enter(g);
  return g;
}

export function expedition(seed,roles,difficulty=0,keepsake=0) {

  const g=createRun(seed,roles);
  g.code=seed;
  g.keepsake=keepsake;
  g.trophies=0;
  g.difficulty=difficulty;
  g.room=0;
  g.enemies=[];
  g.traps=[];
  g.limit=12;
  plan(g,()=>random(g));
  return g;
}

export function travel(g,index) {
  if (g.phase!=='map' || !g.map[g.path.length]?.[index]) return;
  g.node=g.map[g.path.length][index];
  g.act=Math.floor(g.path.length/5);
  g.path.push(index);
  if (stops.includes(g.node)) {
    g.phase='event';
    return;
  }
  enter(g);
}

function enter(g) {
  g.room++;
  g.relic = relics[(g.rotation + g.room - 1) % relics.length];
  if (g.map) {
    const pool=[...relics,'fountain','embers'];
    g.relic=pool[(g.rotation+g.build.length)%pool.length];
  }
  g.phase = 'fight';
  g.shots = [];
  g.mines = [];
  g.offers = [];
  g.chest = { x:240, y:134 };
  g.corners = Array.from({length:4}, () => Math.floor(random(g)*4)*16);
  g.traps = g.map ? [] : Array.from({length:g.room+1}, (_, i) => ({
    x: 80 + 64 * (i % 3) + (i % 2) * 176, y: 83 + Math.floor(random(g)*8)*16,
    cycle: random(g)*3
  }));
  for (const h of g.heroes) {
    Object.assign(h, { x:196 + h.id*44, y:202, attack:0, hit:0, dodge:0, dash:0, guard:0, haste:0, moving:false });
    if (h.hp > 0) h.hp = Math.min(h.max, h.hp + 8);
  }
  g.enemies = [];
  if (g.map) {
    for (const spec of populate(g,()=>random(g))) {
      const [hp,speed,damage]=monsters[spec.kind];
      const max=Math.round((spec.health || hp*spec.scale)*(1+.55*g.difficulty));
      g.enemies.push({...spec,max,hp:max,speed,damage:Math.round(damage*(1+.4*g.difficulty)),
        attack:.7+random(g),hit:0,cast:0,volley:0,act:g.act});
    }
    g.wave=1;
    const boss=guardians.includes(g.node);
    g.reserve=Array.from({length:boss?0:g.act},(_,n)=>g.enemies
      .filter((e,i)=>!e.elite && (i+n)%3!==0)
      .map(e=>({...e,x:480-e.x,y:300-e.y,attack:e.attack+.3})));
    return;
  }
  const final = g.room === ROOMS;
  const count = final ? 5 : 5 + 2*g.room;
  const offset = Math.floor(random(g)*count);
  for (let i = 0; i < count; i++) {
    const boss = final && !i;
    const kind = boss ? 'boss' : ['slime','bat','skull'][Math.floor(random(g)*(g.room === 1 ? 2 : 3))];
    const [hp, speed, damage] = monsters[kind];
    const angle = ((i+offset)%count) / (count-1) * Math.PI;
    const max = boss ? hp : Math.round(hp*(1 + .24*(g.room-1)));
    g.enemies.push({kind, max, hp:max, speed, damage, x:boss ? 240 : 240 + 175*Math.cos(angle),
      y:boss ? 106 : 151 - 82*Math.sin(angle) + random(g)*12, hit:0, attack:.6+random(g), cast:0, volley:0});
  }
}

export function choose(g, index, buy = false) {
  if (g.phase !== 'loot' || !g.offers[index]) return;
  const item = g.offers[index];
  if (buy && g.coins >= PRICE) {
    g.coins -= PRICE;
    g.relics.push(g.relic);
  }
  g.build.push(item);
  for (const h of g.heroes) {
    if (item === 'power') h.damage *= 1.25;
    if (item === 'quick') h.delay *= .8;
    if (item === 'magic') h.cooldown *= .7;
    if (item === 'boots') h.speed *= 1.2;
    if (item === 'heart') {
      h.max += 35;
      if (h.hp > 0) h.hp += 35;
    }
  }
  if (g.map) g.phase='map';
  else enter(g);
}

function move(g, a, dx, dy) {
  const y = clamp(a.y + dy, 64, 237);
  const i = a.y < 108 ? 0 : a.y > 193 ? 2 : -1;
  const left = i < 0 ? 0 : g.corners[i];
  const right = i < 0 ? 0 : g.corners[i+1];
  a.x = clamp(a.x + dx, 25 + left, 455 - right);
  const j = y < 108 ? 0 : y > 193 ? 2 : -1;
  if (j < 0 || (a.x >= 25 + g.corners[j] && a.x <= 455 - g.corners[j+1])) a.y = y;
}

function event(g, kind, a, size = 0, id) {
  g.events.push({kind, x:a.x, y:a.y, size, id});
}
function hurt(g,h,damage,source) {
  if (h.hp <= 0 || h.hit > 0 || h.dodge > 0 || h.guard > 0) return;
  h.hp = Math.max(0, h.hp - Math.max(1,damage-(h.armor||0)));
  if (!h.hp && h.life) {
    h.life=false;
    h.hp=Math.ceil(h.max*.5);
    h.guard=2;
    event(g,'revive',h,35,h.id);
  }
  h.hit = .5;
  if (source && g.relics.includes('thorns')) {
    strike(g,source,20,h.id);
    event(g,'thorns',h,18,h.id);
  }
  event(g, h.hp ? 'hurt' : 'down', h, damage);
}
function strike(g, e, damage, id) {
  if (e.hp <= 0) return;
  const owner=g.heroes[id];
  if (owner?.talents) {
    const has=t=>owner.talents.includes(t);
    if (has('execute') && e.hp<e.max*.35) damage*=1.8;
    if (has('fury') && owner.hp<owner.max*.5) damage*=1.65;
    if (has('drain') && owner.hp>0) owner.hp=Math.min(owner.max,owner.hp+2);
    if (has('venom')) {e.poison=2; e.poisoner=id;}
    if (has('frost')) e.frost=1;
  }
  if (g.relics.includes('resonance')) {
    e.marks ??= [0,0,0];
    e.marks[id] = g.time + 1.5;
    if (e.marks.every(until => until >= g.time)) {
      damage += 60;
      e.marks.fill(0);
      event(g,'resonance',e,35);
    }
  }
  e.hp -= damage;
  e.hit = .12;
  if (e.hp <= 0) {
    const payout=!g.map ? 1 : e.elite ? 2 : e.kind==='boss' ? 6 : (g.kills+1)%3===0 ? 1 : 0;
    g.coins+=payout;
    if (g.relics.includes('fountain') && owner?.hp) owner.hp=Math.min(owner.max,owner.hp+8);
    if (g.map && e.kind==='brood') {
      for(const side of [-1,1]) g.enemies.push({kind:'bat',x:clamp(e.x+side*10,32,448),y:e.y,
        hp:35,max:35,speed:60,damage:10,attack:1,hit:0,cast:0});
    }
    g.kills++;
    event(g, payout ? 'coin' : 'dust', e);
  }
}
function blast(g, a, size, damage, id) {
  event(g, 'blast', a, size, id);
  for (const e of g.enemies) if (dist(a,e) <= size) strike(g,e,damage,id);
}
function shoot(g, a, angle, speed, damage, id) {
  g.shots.push({ x:a.x, y:a.y, dx:Math.cos(angle)*speed, dy:Math.sin(angle)*speed, damage, id, life:3 });
}
function skill(g,h,target) {
  h.cool = h.cooldown;
  if (g.relics.includes('ward')) {
    for (const ally of g.heroes) if (ally.hp) ally.guard = Math.max(.65,ally.guard);
  }
  if (h.talents?.includes('nova')) blast(g,h,72,55,h.id);
  if (g.relics.includes('embers') && target) blast(g,target,36,24,h.id);
  switch (h.role) {
    case 'warrior':
      h.guard = 3;
      if(h.talents?.includes('bastion')) for(const a of g.heroes) a.guard=Math.max(a.guard,1.2);
      if(h.talents?.includes('quake')) blast(g,h,90,h.damage*2,h.id);
      blast(g,h,42,h.damage,h.id);
      break;
    case 'mage':
      blast(g,target ?? h,67,3*h.damage,h.id);
      break;
    case 'engineer':
      if (h.talents?.includes('turret')) {
        g.mines.push({x:h.x,y:h.y,damage:h.damage,id:h.id,life:5,turret:true,fire:0});
        break;
      }
      if (h.talents?.includes('cluster') && target) {
        for(const off of [-20,20]) g.mines.push({x:target.x+off,y:target.y,damage:h.damage*3,id:h.id,life:8});
      }
      g.mines.push({ x:h.x, y:h.y, damage:h.damage*6, id:h.id, life:12 });
      break;
    case 'thief':
      h.guard = Math.max(2.5,h.guard);
      for (const ally of g.heroes) ally.haste = 4;
      event(g,'buff',h,50,h.id);
      break;
    case 'healer':
      if(h.talents?.includes('sun')) for(const ally of g.heroes) if(ally.hp) blast(g,ally,52,54,h.id);
      for (const ally of g.heroes) {
        if (ally.hp <= 0) continue;
        ally.hp = Math.min(ally.max, ally.hp+32);
        event(g,'heal',ally,24,h.id);
      }
  }
}

export function fallen(g,h) {
  return nearest(h, g.heroes.filter(a => !a.hp && dist(a,h) < 34));
}
function interact(g,h) {
  const ally = fallen(g,h);
  if (ally && g.coins >= REVIVE) {
    g.coins -= REVIVE;
    ally.hp = Math.ceil(ally.max*.5);
    ally.guard = 2;
    event(g,'revive',ally,36,ally.id);
  } else if (g.shrine && g.phase==='fight' && dist(h,g.shrine)<32) {
    if(g.act===1) blast(g,g.shrine,500,65,h.id);
    for(const a of g.heroes) if(a.hp) {
      if(g.act===0) a.hp=Math.min(a.max,a.hp+36);
      if(g.act===2) a.guard=Math.max(a.guard,3);
      event(g,g.act===0?'heal':'buff',a,27,a.id);
    }
    g.shrine=null;
  } else if (g.phase === 'clear' && dist(h,g.chest) < 34) {
    g.splits.push(g.time);
    if (g.map && (g.room===1 || guardians.includes(g.node))) {
      g.phase='train';
      event(g,'loot',g.chest);
      return;
    }
    if (g.map && g.room%4===1) {
      g.phase='map';
      g.coins+=5;
      event(g,'loot',g.chest);
      return;
    }
    g.phase = 'loot';
    const items = ['power','quick','magic','boots','heart'];
    while (g.offers.length < 3) g.offers.push(items.splice(Math.floor(random(g)*items.length),1)[0]);
    event(g,'loot',g.chest);
  }
}

function heroStep(g,h,input) {
  if (!h.hp) return;
  for (const k of ['attack','cool','dodge','dash','guard','haste','hit']) h[k] = Math.max(0,h[k]-DT);
  const {x=0,y=0} = input;
  const len = Math.max(1, Math.hypot(x,y));
  h.moving = !!(x || y);
  if (h.dodge <= 0) {
    if (h.moving) {
      h.dx = x/len;
      h.dy = y/len;
    }
    if (input.dash && !h.dash) {
      h.dodge = .16;
      h.dash = h.talents?.includes('blink') ? .75 : 1.6;
      if (h.talents?.includes('comet')) blast(g,h,75,90,h.id);
      event(g,'dash',h,12,h.id);
      if (g.phase === 'fight' && g.relics.includes('pulse')) blast(g,h,52,40,h.id);
    }
  }
  const speed = h.dodge ? 365 : h.speed * (h.haste ? 1.32 : 1);
  if (h.moving || h.dodge) move(g,h,h.dx*speed*DT,h.dy*speed*DT);
  if (input.use) interact(g,h);
  if (g.phase !== 'fight') return;
  const target = nearest(h, g.enemies.filter(e => e.hp > 0));
  if (input.skill && !h.cool) skill(g,h,target);
  if (input.attack && !h.attack && target) {
    event(g,'attack',h,0,h.id);
    if (h.talents) {
      h.hits++;
      if (h.talents.includes('storm') && h.hits%4===0) blast(g,target,48,45,h.id);
      if (h.talents.includes('mirror') && h.hits%3===0 && (dist(h,target)<=34 || !['thief','warrior'].includes(h.role))) strike(g,target,h.damage,h.id);
      if (h.talents.includes('fork')) {
        const others=g.enemies.filter(e=>e!==target && e.hp>0).sort((a,b)=>dist(a,h)-dist(b,h));
        for(const a of others.slice(0,2)) shoot(g,h,Math.atan2(a.y-h.y,a.x-h.x),245,h.damage*.7,h.id);
      }
    }
    h.attack = h.delay * (h.haste ? .65 : 1);
    if (h.role === 'warrior' || h.role === 'thief') {
      blast(g,h,h.role === 'warrior' ? 43 : 34,h.damage,h.id);
    } else {
      shoot(g,h,Math.atan2(target.y-h.y,target.x-h.x),265,h.damage,h.id);
    }
  }
}

function enemyStep(g,e) {
  const target = nearest(e, g.heroes.filter(h => h.hp));
  if (!target || e.hp <= 0) return;
  if (e.poison>0) {
    e.poison-=DT;
    if ((e.poisonTick=(e.poisonTick||0)-DT)<=0) {
      e.poisonTick=.5;
      const left=e.poison;
      strike(g,e,6,e.poisoner);
      e.poison=left;
      if (e.hp<=0) return;
    }
  }
  if(e.frost>0) e.frost-=DT;
  e.hit = Math.max(0,e.hit-DT);
  e.attack -= DT;
  const d = dist(e,target);
  const boss = e.kind === 'boss';
  const ranged = e.kind === 'skull' || e.kind==='wisp';
  const dir = direction(e,target);
  if (e.cast > 0) {
    e.cast = Math.max(0,e.cast-DT);
    if (!e.cast) {
      for (const h of g.heroes) if (dist(e,h) < 60) hurt(g,h,32);
      event(g,'slam',e,60);
    }
  } else if (d > (ranged ? 104 : boss ? 22 : 12)) {
    const speed=e.speed*(e.frost>0?.45:1);
    move(g,e,dir.x*speed*DT,dir.y*speed*DT);
  }
  if (boss && e.attack <= 0 && !e.cast) {
    e.attack = e.hp < e.max/2 ? 1.2 : 1.85;
    e.volley++;
    if (g.node==='queen') {
      e.attack=1.75;
      for(const h of g.heroes) if(h.hp) zone(g,h,30,1.25,19);
      if (e.volley%2===0 && g.enemies.length<12) {
        for(const x of [80,400]) g.enemies.push({kind:'brood',x,y:96,hp:65,max:65,speed:25,damage:11,hit:0,cast:0,attack:1});
      }
      return;
    }
    if (g.node==='golem') {
      e.attack=e.hp<e.max/2 ? 1.4 : 2;
      for(let i=-4;i<=4;i++) zone(g,{x:target.x+(e.volley%2?i*52:0),y:target.y+(e.volley%2?0:i*52)},31,1,26);
      e.cast=.86;
      return;
    }
    if (e.volley%2 === 0) e.cast = .86;
    const n = e.hp < e.max/2 ? 16 : 11;
    for (let i=0; i<n; i++) shoot(g,e,i*2*Math.PI/n+e.volley*.4,96,19);
  } else if (e.kind==='brute' && e.attack<=0 && d<62) {
    e.attack=2.6;
    zone(g,target,34,.85,22);
  } else if (e.kind==='wisp' && e.attack<=0) {
    e.attack=2.5;
    for(const angle of [-.24,0,.24]) shoot(g,e,Math.atan2(dir.y,dir.x)+angle,87,e.damage);
  } else if (ranged && e.attack <= 0) {
    e.attack = 1.8;
    shoot(g,e,Math.atan2(dir.y,dir.x),99,e.damage);
  }
  if (d < (boss ? 26 : 15) && !e.cast) hurt(g,target,e.damage,e);
  for (const other of g.enemies) {
    if (boss || other === e || dist(e,other) > (other.kind === 'boss' ? 26 : 17)) continue;
    const push = direction(other,e);
    move(g,e,push.x*.48,push.y*.48);
  }
}

function projectiles(g) {
  for (const s of g.shots) {
    s.x += s.dx*DT;
    s.y += s.dy*DT;
    s.life -= DT;
    const hostile = s.id === undefined;
    for (const a of hostile ? g.heroes : g.enemies) {
      if (a.hp <= 0 || dist(s,a) > (a.kind === 'boss' ? 20 : 10)) continue;
      if (hostile) hurt(g,a,s.damage);
      else strike(g,a,s.damage,s.id);
      s.life = 0;
      break;
    }
  }
  g.shots = g.shots.filter(s => s.life > 0 && s.x > 10 && s.x < 470 && s.y > 44 && s.y < 255);
  for (const m of g.mines) {
    m.life -= DT;
    if (m.turret) {
      m.fire-=DT;
      const target=nearest(m,g.enemies.filter(e=>e.hp>0));
      if (m.fire<=0 && target) {
        m.fire=.36;
        shoot(g,m,Math.atan2(target.y-m.y,target.x-m.x),240,m.damage,m.id);
      }
      continue;
    }
    if (g.enemies.some(e => e.hp > 0 && dist(m,e) < 33)) {
      blast(g,m,59,m.damage,m.id);
      m.life = 0;
    }
  }
  g.mines = g.mines.filter(m => m.life > 0);
}

export function step(g, inputs) {
  if (g.phase !== 'fight' && g.phase !== 'clear') return;
  g.events = [];
  g.time += DT;
  for (const h of g.heroes) {
    heroStep(g,h,inputs[h.id] ?? {});
    if (g.phase !== 'fight' && g.phase !== 'clear') return;
  }
  if (g.phase === 'clear') return;
  if (g.map) hazards(g,DT,hurt,event);
  projectiles(g);
  for (const e of g.enemies) enemyStep(g,e);
  for (const t of g.traps) {
    t.cycle = (t.cycle + DT) % 3.6;
    if (t.cycle > 3.2) for (const h of g.heroes) if (dist(h,t) < 15) hurt(g,h,15);
  }
  g.enemies = g.enemies.filter(e => e.hp > 0);
  if (!g.heroes.some(h => h.hp)) g.phase = 'lost';
  else if (!g.enemies.length && g.reserve?.length) {
    g.enemies=g.reserve.shift();
    g.wave++;
    for(const e of g.enemies) {
      if(g.heroes.some(h=>h.hp && dist(h,e)<68)) e.x=e.x<240?410:70;
      event(g,'buff',e,22);
    }
    for(const h of g.heroes) if(h.hp) h.guard=Math.max(h.guard,.8);
  } else if (!g.enemies.length) {
    const final=g.room===(g.limit||ROOMS);
    if (g.map && guardians.includes(g.node)) g.trophies=g.act+1;
    if (g.map) g.shrine=null;
    if (g.map && ['swarm','eruption','elite'].includes(g.node)) g.coins+=5;
    if (final) g.splits.push(g.time);
    g.phase = final ? 'won' : 'clear';
    g.shots = [];
    g.mines = [];
    if(g.map) g.zones=[];
  }
}

export function botInput(g,h, rescue = true, isBot = () => true) {
  if (!h.hp) return {};
  const ally = rescue && g.coins >= REVIVE && nearest(h,g.heroes.filter(a => !a.hp));
  const enemy = nearest(h,g.enemies);
  const dest = ally || enemy || g.chest;
  const dir = direction(h,dest);
  const d = dist(h,dest);
  const melee = ['warrior','thief'].includes(h.role);
  const closing = ally || !enemy;
  const range = melee ? 26 : 110;
  const speed = closing ? 1 : d > range ? 1 : !melee && d < 65 ? -.75 : 0;
  const readyThief = !h.haste && g.heroes.find(a => a.hp && a.role==='thief' && !a.cool && isBot(a))?.id === h.id;
  const skill = h.role === 'thief' ? readyThief : h.role === 'healer' ? g.heroes.some(a => a.hp && a.hp <= a.max-26)
    : h.role === 'warrior' ? d < 40 : h.role === 'engineer' ? d < 70 : true;
  return { x:dir.x*speed, y:dir.y*speed, attack:!melee || dist(h,enemy || dest) < 33,
    skill, use:closing && d < 28 };
}
