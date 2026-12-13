// The same seed and input sequence reproduce a flight at 60 Hz.
export const FIELD = { w: 912, h: 632 };
export const wave = s => Math.min(3, 1 + Math.floor(s.time / 40));
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
export const toward = (a,b) => Math.atan2(b.y-a.y,b.x-a.x);

function random(s) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}

export function hit(s, damage) {
  if (s.hitDelay) return;
  s.hull = Math.max(0, s.hull - Math.max(0, damage-s.shield));
  s.shield = Math.max(0, s.shield-damage);
  s.hitDelay = .52;
  s.events.push({type:'hit', x:s.ship.x, y:s.ship.y});
}

function spawnBoss(s) {
  const kind=s.schedule[s.arrivals].kind;
  const hp = kind==='ai'?48:kind==='kraken'?38:24;
  const x = s.ship.x < FIELD.w/2 ? 770 : 142;
  let y = s.ship.y < FIELD.h/2 ? 470 : 162;
  const anchors=[[x,y],[x,FIELD.h-y],[FIELD.w-x,y],[FIELD.w-x,FIELD.h-y]];
  const free=anchors.filter(([a,b])=>!s.enemies.some(e=>e.boss&&e.x===a&&e.y===b));
  if(free.length<2) return;
  const [bx,by]=free[0];
  s.enemies.push({x:bx,y:by,boss:true,kind,hp,maxHp:hp,fire:2.6,angle:0});
  s.arrivals++;
  s.spawn = 3;
  s.events.push({type:'boss'});
}

export function threats(s,dt) {
  const level = wave(s);
  s.fault -= dt;
  if (s.fault <= 0) {
    const i = Math.floor(random(s)*4);
    s.health[i] = Math.max(0, s.health[i] - (random(s) < .4 ? 100 : 65));
    if (s.time > 12 && !s.incidents[i]) {
      s.incidents[i] = random(s) < .55 ? 'fire' : 'breach';
      s.progress[i] = 0;
    }
    if ((s.mode==='expedition' || s.mode==='chaos') && !s.wire && s.time>15 && s.seed%3===0) {
      s.wire={room:i,index:0,code:[1+s.seed%3,1+(s.seed>>4&3)%3,1+(s.seed>>8&3)%3]};
    }
    s.fault = (12-level*2)*(.8+random(s)*.4);
    s.events.push({ type:'fault', i });
  }
  if (!Number.isFinite(s.spawn)) return;
  if(s.mode==='endless' && s.arrivals===s.schedule.length && s.time>=s.schedule.at(-1).time+46) {
    s.schedule.push({time:s.time,kind:['warden','kraken','ai'][s.arrivals%3]});
  }
  if (s.schedule[s.arrivals] && s.time>=s.schedule[s.arrivals].time) spawnBoss(s);
  if(s.mode==='rush') return;
  if (s.time >= s.nextRock) {
    s.rocks.push({x:s.ship.x,y:s.ship.y,delay:1.65});
    s.nextRock=s.time+(s.mode==='expedition'&&s.sector===0?5:11)-level+random(s)*2;
    s.events.push({type:'warning'});
  }
  if (s.time >= s.nextWell) {
    s.well={x:220+random(s)*472,y:160+random(s)*312,life:8};
    s.nextWell=s.time+(s.mode==='expedition'&&s.sector===3?11:24);
    s.events.push({type:'vortex'});
  }
  s.spawn -= dt;
  if (s.spawn > 0) return;
  const side = Math.floor(random(s)*4);
  const x = side < 2 ? (side ? FIELD.w+18 : -18) : random(s)*FIELD.w;
  const y = side >= 2 ? (side === 2 ? -18 : FIELD.h+18) : random(s)*FIELD.h;
  if (distance({x,y},s.ship) < 230) {
    s.spawn = .12;
    return;
  }
  const roll = random(s);
  let kind = roll < .18 + level*.08 ? 'sentry' : 'drone';
  if (s.time > 10 && roll > .8) kind='rammer';
  if (level >= 2 && roll > .62 && roll <= .8) kind='leech';
  if (s.mode!=='quick' && s.time>8 && roll<.24) {
    kind=['blink','carrier','boarder','mirror','jammer','swarm'][Math.floor(roll*25)];
    if(kind==='swarm') for(const side of [-1,1]) {
      s.enemies.push({kind:'swarm',x:x+side*24,y:y-side*24,hp:1,fire:1});
    }
  }
  const hp = {drone:2,sentry:4,rammer:3,leech:2,blink:2,carrier:7,boarder:2,mirror:3,jammer:3,swarm:1}[kind];
  s.enemies.push({x,y,kind,hp,fire:1.5});
  s.spawn = (2.65-.55*level)*(.7+random(s)*.6);
  if (s.enemies.some(e=>e.boss)) s.spawn *= 1.65;
  if (s.mode==='endless') s.spawn*=Math.max(.52,1-s.time/900);
  if (s.mode==='expedition' && s.sector===2) s.spawn*=.84;
}

export function hazards(s,dt) {
  const p = s.ship;
  if (s.well) {
    const d=distance(p,s.well), a=toward(p,s.well);
    const pull=clamp(1-d/225,0,1)*950*dt;
    p.vx+=Math.cos(a)*pull;
    p.vy+=Math.sin(a)*pull;
    if (d<34) hit(s,12);
    if ((s.well.life-=dt)<=0) s.well=null;
  }
  s.rocks = s.rocks.filter(r=>{
    if ((r.delay-=dt)>0) return true;
    s.events.push({type:'impact',x:r.x,y:r.y});
    if (distance(p,r)<90) {
      // Shock travels through the hull, even if the outer shield holds.
      s.hull=Math.max(0,s.hull-12);
      hit(s,32);
    } else s.dodges++;
    return false;
  });
}

function bossAttack(s,e,dt) {
  const final=e.kind!=='warden', enraged=e.hp<=e.maxHp/2;
  const target=toward(e,s.ship);
  if (e.fire>1.35) e.angle=target;
  e.fire-=dt;
  if (e.fire>0) return;
  const dx=s.ship.x-e.x, dy=s.ship.y-e.y;
  const across=Math.abs(dx*Math.sin(e.angle)-dy*Math.cos(e.angle));
  if (across<48 && dx*Math.cos(e.angle)+dy*Math.sin(e.angle)>0) hit(s,32);
  s.events.push({type:'beam',x:e.x,y:e.y,angle:e.angle});
  if(e.kind==='ai') {
    s.jammed=2.5;
    s.power=[20,20,40,20];
    s.events.push({type:'fault'});
  }
  if (final) {
    const count=enraged?12:8;
    for (let i=0;i<count;i++) {
      s.shots.push({x:e.x,y:e.y,angle:target+i*Math.PI*2/count,speed:145,kind:'enemy'});
    }
  } else if (enraged) {
    s.rocks.push({x:s.ship.x,y:s.ship.y,delay:1.9});
    s.events.push({type:'warning'});
  }
  e.fire=enraged?3:4.2;
}

export function moveEnemy(s,e,dt) {
  const a=toward(e,s.ship), d=distance(e,s.ship);
  if (e.boss) {
    bossAttack(s,e,dt);
    if (d<65) hit(s,22);
    return;
  }
  let speed=62+15*wave(s), angle=a;
  if (e.kind==='swarm') speed=154;
  if (e.kind==='mirror' && (e.fire-=dt)<0) e.fire=1.8;
  if (e.kind==='jammer' && d<230) s.jammed=.15;
  if (e.kind==='blink' && (e.fire-=dt)<0) {
    e.x=clamp(s.ship.x+Math.cos(a)*182,18,FIELD.w-18);
    e.y=clamp(s.ship.y+Math.sin(a)*182,18,FIELD.h-18);
    e.fire=3.7;
    return;
  }
  if (e.kind==='carrier') {
    speed=clamp(d-205,-35,45);
    if ((e.fire-=dt)<=0 && s.enemies.length<22) {
      s.enemies.push({kind:'swarm',x:e.x,y:e.y,hp:1,fire:1});
      e.fire=3;
    }
  }
  if (e.kind==='sentry') {
    speed=clamp(d-225,-54,82);
    if ((e.fire-=dt)<=0) {
      s.shots.push({x:e.x,y:e.y,angle:a,speed:175+20*wave(s),kind:'enemy'});
      e.fire=2.4;
    }
  } else if (e.kind==='rammer') {
    if (e.fire>.85) e.angle=a;
    e.fire-=dt;
    angle=e.angle;
    speed=e.fire>0 ? (e.fire>.85 ? 125 : 0) : 530;
    if (e.fire<-.78 || (e.fire<0 && (e.x<0||e.y<0||e.x>FIELD.w||e.y>FIELD.h))) e.fire=1.5;
  } else if (e.kind==='leech') {
    speed=clamp((d-72)*4,-65,145);
    if (d<110) {
      s.fuel=Math.max(0,s.fuel-38*dt);
      s.shield=Math.max(0,s.shield-15*dt);
    }
  }
  e.x+=Math.cos(angle)*speed*dt;
  e.y+=Math.sin(angle)*speed*dt;
  if (d<36) {
    e.hp=0;
    e.collided=true;
    if(e.kind==='boarder') {
      s.boarder=s.seed%4;
      s.ankle=0;
      s.events.push({type:'fault'});
    }
    hit(s,e.kind==='rammer'?38:24);
  }
}
