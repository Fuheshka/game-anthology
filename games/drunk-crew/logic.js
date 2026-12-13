export const FIELD = { w: 912, h: 632 };
export const DURATION = 120;
export const STATIONS = [
  { x: -83, y: -27 }, { x: 83, y: -27 },
  { x: -83, y: 27 }, { x: 83, y: 27 }
];
export const wave = s => Math.min(3, 1 + Math.floor(s.time / 40));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const distance = (a, b) => Math.hypot(a.x-b.x, a.y-b.y);
const toward = (a, b) => Math.atan2(b.y-a.y, b.x-a.x);
const turn = (a, b) => Math.atan2(Math.sin(b-a), Math.cos(b-a));
export const nearby = s => STATIONS.findIndex(p => distance(s.engineer, p) < 27);

export function createRun(seed) {
  return {
    seed, time: 0, result: null, score: 0, kills: 0,
    ship: { x: FIELD.w/2, y: FIELD.h/2, heading: -.5, aim: 0, vx: 0, vy: 0 },
    hull: 100, shield: 60, fuel: 100, missiles: 3, heat: 0, hot: false,
    boosting: false, shotDelay: 0, missileDelay: 0, hitDelay: 0,
    engineer: { x: 0, y: 0 }, health: [100,100,100,100], destination: null,
    servicing: false, cooldown: 0, reload: 0, fault: 7, spawn: .7,
    enemies: [], shots: [], events: []
  };
}

function random(s) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}

function engineer(s, input, dt) {
  const p = s.engineer;
  if (input.select != null) s.destination = input.select;
  let x = input.walkX || 0, y = input.walkY || 0;
  if (x || y) s.destination = null;
  const goal = STATIONS[s.destination];
  const stride = 190 * dt;
  if (goal) {
    if (distance(p, goal) <= stride) {
      Object.assign(p, goal);
      s.destination = null;
    } else {
      x = goal.x - p.x;
      y = goal.y - p.y;
    }
  }
  const k = stride / Math.max(1, Math.hypot(x,y));
  p.x = clamp(p.x+x*k, -125, 125);
  p.y = clamp(p.y+y*k, -27, 27);
  if (input.emergency && !s.cooldown && (s.hull < 100 || s.health.some(h => h < 100))) {
    s.health = s.health.map(h => Math.min(100, h+50));
    s.hull = Math.min(100, s.hull+20);
    s.cooldown = 25;
    s.events.push({ type: 'patch' });
  }
  const i = nearby(s);
  s.servicing = Boolean(i >= 0 && input.repair && (s.destination === null || s.destination === i));
  if (!s.servicing) return;
  if (s.health[i] < 100) {
    s.health[i] = Math.min(100, s.health[i]+60*dt);
    if (s.health[i] === 100) s.events.push({ type: 'fixed' });
    return;
  }
  // Each healthy station has a secondary action while E is held.
  if (i === 0) s.heat = Math.max(0, s.heat-90*dt);
  if (i === 1) s.shield = Math.min(60, s.shield+19*dt);
  if (i === 2) s.fuel = Math.min(100, s.fuel+60*dt);
  if (i === 3 && s.missiles < 3) {
    s.reload += dt;
    if (s.reload >= 1) {
      s.reload = 0;
      s.missiles++;
      s.events.push({ type: 'fixed' });
    }
  }
}

function fly(s, input, dt) {
  const p = s.ship;
  const [reactor, shield, engines] = s.health.map(h => h/100);
  if (input.heading != null) p.heading = input.heading;
  if (input.aim != null) p.aim = input.aim;
  const x = input.x || 0, y = input.y || 0;
  const speed = (90 + 145*engines) / Math.max(1, Math.hypot(x,y));
  s.boosting = Boolean(input.boost && engines && reactor && s.fuel >= 1);
  const thrust = s.boosting ? 330*engines : 0;
  s.fuel = clamp(s.fuel + dt*(s.boosting ? -46 : input.boost ? 0 : 17*reactor), 0, 100);
  const response = 1-Math.exp(-8*dt);
  p.vx += (speed*x + Math.cos(p.heading)*thrust - p.vx)*response;
  p.vy += (speed*y + Math.sin(p.heading)*thrust - p.vy)*response;
  p.x = clamp(p.x+p.vx*dt, 33, FIELD.w-33);
  p.y = clamp(p.y+p.vy*dt, 33, FIELD.h-33);
  if (!s.hitDelay) s.shield = Math.min(60, s.shield + dt*2*shield*reactor);
  s.heat = Math.max(0, s.heat-dt*(10+19*reactor));
  if (s.heat <= 30) s.hot = false;
  s.shotDelay = Math.max(0, s.shotDelay - dt*reactor);
  if (input.fire && !s.shotDelay && reactor && !s.hot) {
    s.shots.push({ x:p.x, y:p.y, angle:p.aim, speed:700, kind:'bolt' });
    s.shotDelay = .12;
    s.heat = Math.min(100, s.heat+8);
    s.hot = s.heat >= 100;
    s.events.push({ type: 'shot' });
  }
  if (input.missile && s.missiles && s.health[3] && !s.missileDelay) {
    s.missiles--;
    s.missileDelay = 1.1;
    s.shots.push({ x:p.x, y:p.y, angle:p.aim, speed:405, kind:'missile', life:2.6 });
    s.events.push({ type: 'missile' });
  }
}

function threats(s, dt) {
  const level = wave(s);
  s.fault -= dt;
  if (s.fault <= 0) {
    const i = Math.floor(random(s)*4);
    s.health[i] = Math.max(0, s.health[i] - (random(s) < .4 ? 100 : 65));
    s.fault = (12-level*2)*(.8+random(s)*.4);
    s.events.push({ type:'fault', i });
  }
  s.spawn -= dt;
  if (s.spawn <= 0) {
    const side = Math.floor(random(s)*4);
    const x = side < 2 ? (side ? FIELD.w+18 : -18) : random(s)*FIELD.w;
    const y = side >= 2 ? (side === 2 ? -18 : FIELD.h+18) : random(s)*FIELD.h;
    if (distance({x,y},s.ship) < 230) {
      s.spawn = .12;
      return;
    }
    const sentry = random(s) < .18 + level*.08;
    s.enemies.push({x,y, kind:sentry?'sentry':'drone', hp:sentry?4:2, fire:1.5});
    s.spawn = (2.65-.55*level)*(.7+random(s)*.6);
  }
}

function hit(s, damage) {
  if (s.hitDelay) return;
  s.hull = Math.max(0, s.hull - Math.max(0, damage-s.shield));
  s.shield = Math.max(0, s.shield-damage);
  s.hitDelay = .52;
  s.events.push({type:'hit', x:s.ship.x, y:s.ship.y});
}

function fight(s, dt) {
  for (const e of s.enemies) {
    const a = toward(e,s.ship), d = distance(e,s.ship);
    const sentry = e.kind === 'sentry';
    const speed = sentry ? clamp(d-225, -54, 82) : 62+15*wave(s);
    e.x += Math.cos(a)*speed*dt;
    e.y += Math.sin(a)*speed*dt;
    if (sentry && (e.fire -= dt) <= 0) {
      s.shots.push({ x:e.x, y:e.y, angle:a, speed:175+20*wave(s), kind:'enemy' });
      e.fire = 2.4;
    }
    if (d < 36) {
      e.hp = 0;
      e.collided = true;
      hit(s,24);
    }
  }
  s.shots = s.shots.filter(b => {
    const missile = b.kind === 'missile';
    if (missile) {
      if ((b.life -= dt) <= 0) return false;
      let target, best = Infinity;
      for (const e of s.enemies) {
        const angle = turn(b.angle, toward(b,e));
        const cost = distance(b,e) + Math.abs(angle)*180;
        if (e.hp > 0 && cost < best) { best = cost; target = angle; }
      }
      if (target != null) b.angle += clamp(target,-6*dt,6*dt);
    }
    b.x += Math.cos(b.angle)*b.speed*dt;
    b.y += Math.sin(b.angle)*b.speed*dt;
    if (b.kind === 'enemy') {
      if (distance(b,s.ship) < 25) { hit(s,15); return false; }
    } else {
      const target = s.enemies.find(e => e.hp > 0 && distance(e,b) < (missile ? 26 : 21));
      if (target) {
        if (missile) {
          for (const e of s.enemies) if (distance(e,b) < 110) e.hp -= 5;
        } else target.hp--;
        s.events.push({type:missile?'blast':'spark', x:b.x, y:b.y});
        return false;
      }
    }
    return b.x > -40 && b.x < FIELD.w+40 && b.y > -40 && b.y < FIELD.h+40;
  });
  s.enemies = s.enemies.filter(e => {
    if (e.hp > 0) return true;
    if (!e.collided) {
      s.kills++;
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
  s.time = Math.min(DURATION, s.time+dt);
  for (const key of ['cooldown','missileDelay','hitDelay']) {
    s[key] = Math.max(0, s[key]-dt);
  }
  threats(s,dt);
  engineer(s,input,dt);
  fly(s,input,dt);
  fight(s,dt);
  if (s.hull <= 0) s.result = 'lost';
  else if (s.time >= DURATION-1e-8) {
    s.time = DURATION;
    s.result = 'won';
    s.score += 1000 + Math.floor(s.hull)*10;
  }
}
