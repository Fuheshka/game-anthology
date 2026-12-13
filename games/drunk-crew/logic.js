import {mission, updateMission, choicesFor} from './voyage.js';
import { FIELD, wave, clamp, distance, toward, threats, hazards, moveEnemy, hit } from './encounter.js';
export { FIELD, wave };
export const DURATION = 120;
export const STATIONS = [
  { x: -83, y: -27 }, { x: 83, y: -27 },
  { x: -83, y: 27 }, { x: 83, y: 27 }
];
const turn = (a, b) => Math.atan2(Math.sin(b-a), Math.cos(b-a));
export const nearby = s => STATIONS.findIndex(p => distance(s.engineer, p) < 16);

export function createRun(seed, mode='quick',sector=0) {
  return {
    ...mission(seed,mode,sector),
    seed, time: 0, result: null, score: 0, kills: 0,
    ship: { x: FIELD.w/2, y: FIELD.h/2, heading: -.5, aim: 0, vx: 0, vy: 0 },
    hull: 100, shield: 60, fuel: 100, missiles: 3, heat: 0, hot: false,
    boosting: false, shotDelay: 0, missileDelay: 0, hitDelay: 0,
    engineer: { x: 0, y: 0 }, health: [100,100,100,100], destination: null,
    spare: false, seals: 0, loads: 0, servicing: false, cooldown: 0, reload: 0, fault: 7, spawn: .7,
    power: [25,25,25,25], incidents: [null,null,null,null], progress: [0,0,0,0],
    arrivals: 0, blocked: false, dodges: 0, repairs: 0, bosses: 0,
    pods: [], rocks: [], well: null, nextWell: 17, nextRock: 5,
    enemies: [], shots: [], events: []
  };
}

function engineer(s, input, dt) {
  const p = s.engineer;
  if (input.select != null) s.destination = input.select;
  let x = input.walkX || 0, y = input.walkY || 0;
  if (x || y) s.destination = null;
  const target = STATIONS[s.destination];
  // Rooms have one doorway each, opening onto the central passage.
  let goal = target;
  if (target && Math.abs(target.x-p.x)>30) {
    goal = Math.abs(p.y)>1 ? {x:p.x,y:0} : {x:target.x,y:0};
  }
  const stride = 190 * dt;
  if (goal) {
    if (distance(p, goal) <= stride) {
      Object.assign(p, goal);
      if (goal===target) s.destination = null;
    } else {
      x = goal.x - p.x;
      y = goal.y - p.y;
    }
  }
  const floating=s.mishap?.kind==='float' && !goal;
  if (floating) {
    s.drift=clamp(s.drift*.98+x*dt*3,-1,1);
    x=s.drift;
  } else s.drift=0;
  const k = stride / Math.max(1, Math.hypot(x,y));
  const nextX = clamp(p.x+x*k, -125,125), nextY = clamp(p.y+y*k,-27,27);
  if (Math.abs(p.y)<=8 || Math.abs(nextX)>=50 && nextX*p.x>0) p.x=nextX;
  if (Math.abs(nextY)<=8 || Math.abs(p.x)>=50) p.y=nextY;
  for (let j=0;j<4;j++) {
    if (s.incidents[j]==='fire') s.health[j]=Math.max(0,s.health[j]-dt*5);
    if (s.incidents[j]==='breach') s.hull=Math.max(0,s.hull-dt*1.4);
  }
  if (input.emergency && !s.cooldown && (s.hull < 100 || s.health.some(h => h < 100))) {
    s.health = s.health.map(h => Math.min(100, h+50));
    s.hull = Math.min(100, s.hull+20);
    s.cooldown = 25;
    if (s.mods.includes('warp')) {
      const safe=[{x:180,y:140},{x:730,y:140},{x:180,y:492},{x:730,y:492}];
      const room=p=>Math.min(...[s.ship,...s.enemies,...s.rocks].map(e=>distance(p,e)));
      Object.assign(s.ship,safe.sort((a,b)=>room(b)-room(a))[0],{vx:0,vy:0});
    }
    s.events.push({ type: 'patch' });
  }
  const i = nearby(s);
  if (input.spare && i>=0 && !s.incidents[i] && s.boarder!==i && s.wire?.room!==i) {
    if (!s.spare && i===0 && s.health[0]>=50) {
      s.spare=true;
      s.events.push({type:'route'});
    } else if (s.spare && s.health[i]<100) {
      s.health[i]=100;
      s.spare=false;
      s.repairs++;
      s.events.push({type:'fixed'});
    }
  }
  if (input.route && i>=0) {
    const reset=s.power[i]===40;
    s.power=s.power.map((_,j)=>reset?25:j===i?40:20);
    s.events.push({type:'route'});
  }
  s.servicing = Boolean(i >= 0 && input.repair && (s.destination === null || s.destination === i));
  if(s.wire && s.wire.room===i && input.wireKey) {
    const w=s.wire;
    w.index=input.wireKey===w.code[w.index]?w.index+1:0;
    s.events.push({type:w.index?'route':'fault'});
    if(w.index===w.code.length) s.wire=null;
  }
  if (!s.servicing) return;
  if(s.boarder===i) {
    s.ankle+=dt;
    if(s.ankle>=1) { s.boarder=null;s.ankle=0;s.events.push({type:'seal'}); }
    return;
  }
  if(s.wire?.room===i) return;
  if (s.incidents[i]) {
    s.progress[i]+=dt*(s.incidents[i]==='fire'?1.25:1);
    if (s.progress[i]>=1) {
      s.incidents[i]=null;
      s.seals++;
      s.progress[i]=0;
      s.events.push({type:'seal'});
    }
    return;
  }
  if (s.health[i] < 100) {
    s.health[i] = Math.min(100, s.health[i]+60*dt);
    if (s.health[i] === 100) { s.repairs++; s.events.push({ type: 'fixed' }); }
    return;
  }
  // Each healthy station has a secondary action while E is held.
  if (i === 0) s.heat = Math.max(0, s.heat-90*dt*s.power[0]/25);
  if (i === 1 && !s.hitDelay) s.shield = Math.min(60, s.shield+9*dt*s.power[1]/25);
  if (i === 2) s.fuel = Math.min(100, s.fuel+60*dt*s.power[2]/25);
  if (i === 3 && s.missiles < 3) {
    s.reload += dt*s.power[3]/25;
    if (s.reload >= 1) {
      s.reload = 0;
      s.missiles++;
      s.loads++;
      s.events.push({ type: 'fixed' });
    }
  }
}

function fly(s, input, dt) {
  const p = s.ship;
  const [raw, shield, engines] = s.health.map((h,i) => h/100*s.power[i]/25);
  const reactor=s.mods.includes('reserve')?Math.max(.5,raw):raw;
  if (input.heading != null) p.heading = input.heading;
  if (input.aim != null) {
    p.aim = input.aim;
    if (input.assist) {
      let best=.13;
      for (const e of s.enemies) {
        const aim=toward(p,e);
        const delta=Math.abs(turn(input.aim,aim));
        if (delta<best) { best=delta; p.aim=aim; }
      }
    }
  }
  const x = input.x || 0, y = input.y || 0;
  const speed = (90 + 145*engines) / Math.max(1, Math.hypot(x,y));
  s.boosting = Boolean(input.boost && engines && reactor && s.fuel >= 1);
  const thrust = s.boosting ? 330*engines : 0;
  s.fuel = clamp(s.fuel + dt*(s.boosting ? (s.mods.includes('boost')?-23:-46) : input.boost ? 0 : 17*reactor), 0, 100);
  const response = 1-Math.exp(-(x || y ? 6 : 3.4)*dt);
  p.vx += (speed*x + Math.cos(p.heading)*thrust - p.vx)*response;
  p.vy += (speed*y + Math.sin(p.heading)*thrust - p.vy)*response;
  // An asymmetric burn only matters under thrust.
  if(s.boosting && s.health[2]<50) {
    const yaw=(s.sector%2?1:-1)*125*dt;
    p.vx-=Math.sin(p.heading)*yaw;
    p.vy+=Math.cos(p.heading)*yaw;
  }
  hazards(s,dt);
  const ox=p.x,oy=p.y;
  p.x = clamp(p.x+p.vx*dt, 33, FIELD.w-33);
  p.y = clamp(p.y+p.vy*dt, 33, FIELD.h-33);
  s.travel+=Math.hypot(p.x-ox,p.y-oy);
  s.towing=Boolean(input.tractor && reactor && s.fuel>=1 && s.pods.some(pod=>distance(p,pod)<=260));
  if(s.towing) s.fuel=Math.max(0,s.fuel-40*dt);
  s.pods=s.pods.filter(pod=>{
    if ((pod.life-=dt)<=0) return false;
    const d=distance(p,pod);
    if(s.towing && d<=260 && d>48) {
      pod.x+=(p.x-pod.x)*260*dt/d;
      pod.y+=(p.y-pod.y)*260*dt/d;
    }
    if (distance(p,pod)>(s.mods.includes('magnet')?180:48)) return true;
    s.pickups++;
    s.hull=Math.min(100,s.hull+15);
    s.missiles=Math.min(3,s.missiles+1);
    if (s.missiles===3) s.reload=0;
    s.events.push({type:'supply',x:pod.x,y:pod.y});
    return false;
  });
  if (!s.hitDelay) s.shield = Math.min(60, s.shield + dt*(s.mods.includes('shield')?4:2)*shield*reactor);
  s.heat = Math.max(0, s.heat-dt*(10+19*reactor));
  if (s.heat <= 30) s.hot = false;
  s.shotDelay = Math.max(0, s.shotDelay - dt*reactor*s.power[3]/25);
  const canCharge=s.power[3]===40 && reactor>0 && s.health[3]>0;
  if(input.charge && canCharge) s.charge=Math.min(1,s.charge+dt);
  else {
    if(s.charge>=1 && canCharge) {
      s.shots.push({x:p.x,y:p.y,angle:p.aim,speed:840,kind:'plasma'});
      s.fired++;
      s.events.push({type:'missile'});
    }
    s.charge=0;
  }
  if ((input.fire || input.flak) && !input.charge && !s.shotDelay && reactor && !s.hot) {
    const angles=input.flak?[-.21,0,.21]:s.mods.includes('twin')?[-.027,.027]:[0];
    for (const offset of angles) {
      s.shots.push({x:p.x,y:p.y,angle:p.aim+offset,speed:700,kind:input.flak?'flak':'bolt'});
      s.fired++;
    }
    s.shotDelay = input.flak?.31:.12;
    s.heat = Math.min(100, s.heat+(input.flak?15:7)*(s.mods.includes('ice')?.6:1));
    s.hot = s.heat >= 100;
    s.events.push({ type: 'shot' });
  }
  if (input.missile && s.missiles && s.health[3] && !s.missileDelay) {
    const locks=s.power[3]===40 ? s.enemies.slice()
      .sort((a,b)=>Math.abs(turn(p.aim,toward(p,a)))-Math.abs(turn(p.aim,toward(p,b))))
      .slice(0,s.missiles) : [];
    if(!locks.length) locks.push(null);
    for(const lock of locks) {
      s.missiles--;
      s.fired++;
      s.shots.push({ x:p.x, y:p.y, angle:lock?toward(p,lock):p.aim, speed:405, kind:'missile', life:2.6, lock });
    }
    s.missileDelay = 1.1;
    s.events.push({ type: 'missile' });
  }
}

function fight(s, dt) {
  for (const e of s.enemies) moveEnemy(s,e,dt);
  const reflected=[];
  const intercepted=new Set();
  for(const b of s.shots) {
    if (b.kind!=='flak') continue;
    const projectile=s.shots.find(a=>a.kind==='enemy'&&!intercepted.has(a)&&distance(a,b)<20);
    if(projectile) {
      intercepted.add(projectile);
      intercepted.add(b);
      s.intercepts++;
      s.score+=15;
      s.events.push({type:'spark',x:b.x,y:b.y});
    }
  }
  s.shots = s.shots.filter(b => {
    if(intercepted.has(b)) return false;
    const missile = b.kind === 'missile';
    if (missile) {
      if ((b.life -= dt) <= 0) return false;
      let target, best = Infinity;
      if(b.lock?.hp>0 && s.enemies.includes(b.lock)) target=turn(b.angle,toward(b,b.lock));
      else for (const e of s.enemies) {
        const angle = turn(b.angle, toward(b,e));
        const cost = distance(b,e) + Math.abs(angle)*180;
        if (e.hp > 0 && cost < best) { best = cost; target = angle; }
      }
      if (target != null) b.angle += clamp(target,-6*dt,6*dt);
    }
    b.x += Math.cos(b.angle)*b.speed*dt;
    b.y += Math.sin(b.angle)*b.speed*dt;
    if (b.kind === 'enemy') {
      if (s.mods.includes('reflect') && s.shield>0 && distance(b,s.ship)<38) {
        reflected.push({...b,kind:'return',angle:b.angle+Math.PI,speed:520});
        return false;
      }
      if (distance(b,s.ship) < 25) { hit(s,15); return false; }
    } else {
      const target = s.enemies.find(e => e.hp > 0 && distance(e,b) < (e.boss ? 55 : missile ? 26 : 21));
      if (target) {
        if(target.kind==='mirror' && b.kind==='bolt' && target.fire>.75) {
          reflected.push({...b,kind:'enemy',angle:b.angle+Math.PI,speed:185});
          return false;
        }
        if(b.kind!=='return') s.hits++;
        if (missile) {
          for (const e of s.enemies) if (distance(e,b) < 110) e.hp -= e.boss ? 8 : 5;
        } else {
          const weak=target.boss && target.fire<1.35;
          target.hp-=(b.kind==='plasma'?10:1)*(weak?2:1);
        }
        s.events.push({type:missile?'blast':'spark', x:b.x, y:b.y});
        return false;
      }
    }
    return b.x > -40 && b.x < FIELD.w+40 && b.y > -40 && b.y < FIELD.h+40;
  });
  s.shots.push(...reflected);
  s.enemies = s.enemies.filter(e => {
    if (e.hp > 0) return true;
    if (!e.collided) {
      s.kills++;
      s.chain++;
      s.chainTime=3;
      s.bestChain=Math.max(s.bestChain,s.chain);
      s.score+=Math.min(9,s.chain-1)*10;
      if (e.boss || s.kills%10===0) {
        s.pods.push({x:clamp(e.x,40,FIELD.w-40),y:clamp(e.y,40,FIELD.h-40),life:8});
      }
      if (e.boss) {
        s.bosses++;
        const next=s.schedule[s.arrivals];
        if(s.mode==='rush' && next && !s.enemies.some(other=>other.boss && other.hp>0)) {
          next.time=Math.min(next.time,s.time+3.5);
        }
        s.score+=900;
        s.events.push({type:'collapse',x:e.x,y:e.y});
      }
      s.score += e.kind === 'sentry' ? 180 : 100;
    }
    s.events.push({type:'boom', x:e.x, y:e.y});
    return false;
  });
}

// One fixed simulation tick. The renderer consumes events before the next tick.
export function step(s, input, dt) {
  if (s.result) return;
  s.events.length = 0;
  s.time = s.mode==='endless'?s.time+dt:Math.min(DURATION,s.time+dt);
  updateMission(s,input,dt);
  for (const key of ['cooldown','missileDelay','hitDelay']) {
    s[key] = Math.max(0, s[key]-dt);
  }
  threats(s,dt);
  engineer(s,input,dt);
  fly(s,input,dt);
  fight(s,dt);
  if (s.hull<=0 && s.mods.includes('extra') && !s.extraUsed) {
    s.extraUsed=true;
    s.hull=50;
    s.events.push({type:'patch'});
  }
  if (s.hull <= 0) s.result = 'lost';
  else if (s.mode==='endless') return;
  else if (s.mode==='rush' && s.bosses===3) {
    s.result='won';
    s.score+=Math.round((DURATION-s.time)*30);
  }
  else if (s.time >= DURATION-1e-8) {
    s.time = DURATION;
    s.blocked=s.enemies.some(e=>e.boss);
    if (s.blocked) { s.result='lost'; return; }
    s.result = 'won';
    s.score += 1000 + Math.floor(s.hull)*10;
    if(s.mode==='expedition' && s.sector<4) {
      s.result='upgrade';
      s.choices=choicesFor(s);
    }
  }
}

export function continueFlight(s,choice) {
  if(s.result!=='upgrade' || !s.choices[choice]) return s;
  const next=createRun(s.seed,'expedition',s.sector+1);
  next.mods=[...s.mods,s.choices[choice]];
  next.hull=Math.min(100,s.hull+40);
  for(const key of ['seals','loads','score','kills','docks','repairs','travel','dodges','pickups','hits','fired','intercepts','bestChain','extraUsed']) {
    next[key]=s[key];
  }
  return next;
}
