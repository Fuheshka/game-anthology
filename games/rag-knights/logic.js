// Ground coordinates are in world units. Only the renderer foreshortens depth.
export const STEP = 1 / 120;
const arenas = [
  { rx: 513, ry: 305, grip: 7 },
  { rx: 465, ry: 280, grip: 3.8 },
  { rx: 435, ry: 315, grip: 8 }
];
export const arena = g => arenas[g.stage];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const outside = (p, field) => Math.hypot(p.x / field.rx, p.y / field.ry) > 1;
const decay = t => Math.max(0, t - STEP);

function fighter(id) {
  const face = id ? -1 : 1;
  return {
    id, face, x: -face * 220, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    hp: 100, stun: 0, swing: 0, dash: 0, dashCd: 0, cooldown: 0,
    holding: 0, heldId: null, pan: 0, magnet: 0, tilt: 0, spin: 0, stride: 0, out: false
  };
}

export function createMatch(round = 1, count = 2) {
  const players = Array.from({length:count}, (_,id) => fighter(id));
  if (count === 3) {
    // Keep the triangle clear of the narrower front and back edges.
    players[0].x = -160;
    players[1].x = 160;
    players[0].y = players[1].y = -121;
    players[2].x = 0;
    players[2].y = 156;
  }
  return {
    round, stage: Math.floor((round - 1) / 3) % arenas.length, wins: Array(count).fill(0),
    players, time: 60, tick: 0, winner: null,
    item: null, drop: 1.6, drops: 0, events: []
  };
}

export function nextRound(g) {
  Object.assign(g, createMatch(g.round + 1, g.players.length), { wins: g.wins });
}

function event(g, type, p) {
  g.events.push({ type, x: p.x, y: p.y, z: p.z || 0 });
}

const alive = p => !p.out && p.hp > 0;

function release(p) {
  p.holding = 0;
  p.heldId = null;
}

function launch(g, p, dx, dy, strength, damage, type) {
  release(p);
  const holder = g.players.find(other => other.heldId === p.id);
  if (holder) release(holder);
  const len = Math.hypot(dx, dy) || 1;
  const speed = strength * (1 + (100 - p.hp) / 180);
  p.vx = speed * dx / len;
  p.vy = speed * dy / len;
  p.vz = strength * 0.46;
  p.spin = (dx < 0 ? -1 : 1) * strength * 0.028;
  p.hp = Math.max(0, p.hp - damage);
  p.stun = type === 'banana' ? 0.76 : 0.31;
  p.dash = p.swing = 0;
  event(g, type, p);
}

function specials(g, fighters) {
  if (!g.item && (g.drop -= STEP) <= 0) {
    const n = g.drops++ + g.round - 1;
    const kind = ['pan', 'banana', 'magnet', 'bomb'][n % 4];
    const x = fighters.reduce((sum,p) => sum + p.x, 0) / fighters.length;
    const y = fighters.reduce((sum,p) => sum + p.y, 0) / fighters.length;
    const [a,b] = fighters;
    // Vary duel drops along the bisector. With three fighters use their centroid.
    const offset = fighters.length > 2 || kind === 'bomb' ? 0 :
      Math.sin(n * 1.7) * 105 / (distance(a,b) || 1);
    const spot = { x: x - (b.y - a.y) * offset, y: y + (b.x - a.x) * offset };
    g.item = { kind, age: 0, ...(outside(spot, arena(g)) ? { x, y } : spot) };
    g.drop = 2.8;
    event(g, 'drop', g.item);
  }
  const item = g.item;
  if (!item) return;
  item.age += STEP;
  if (item.kind === 'bomb') {
    if (item.age < 2.4) return;
    for (const p of fighters) {
      if (distance(p, item) < 162 && p.z < 75) {
        launch(g, p, p.x - item.x || -p.face, p.y - item.y, 610, 30, 'hit');
      }
    }
    event(g, 'blast', item);
    g.item = null;
    return;
  }
  const contenders = fighters.filter(p => p.z < 28 && distance(p,item) < 46)
    .sort((a,b) => distance(a,item) - distance(b,item));
  const [first, second] = contenders;
  const p = second && distance(second,item) - distance(first,item) < 1e-6 ? null : first;
  if (p) {
    if (item.kind === 'banana') launch(g, p, p.vx || p.face, p.vy, 385, 5, 'banana');
    else {
      p[item.kind] = item.kind === 'pan' ? 7 : 4;
      event(g, 'pickup', p);
    }
    g.item = null;
  } else if (item.age > 5) g.item = null;
}

function act(g, p, other, input, canGrab) {
  if (p.stun) return;
  const { x = 0, y = 0 } = input;
  const norm = Math.max(1, Math.hypot(x, y));
  const speed = p.holding ? 120 : 245;
  if (!p.dash) {
    const steer = (p.z ? 4 : arena(g).grip + 4) * STEP;
    p.vx += (x / norm * speed - p.vx) * steer;
    p.vy += (y / norm * speed - p.vy) * steer;
  }
  if (p.holding) {
    if (x) p.face = Math.sign(x);
    p.holding = decay(p.holding);
    if (!input.grab || !p.holding || input.hit) {
      release(p);
      p.cooldown = 0.5;
      launch(g, other, x || (y ? 0 : p.face), y, 615, 18, 'throw');
    }
    return;
  }
  if (Math.abs(other.x - p.x) > 5) p.face = Math.sign(other.x - p.x);
  if (input.jump && !p.z && !p.vz) {
    p.vz = 507;
    event(g, 'jump', p);
  }
  if (p.cooldown || p.dash) return;
  if (canGrab) {
    p.holding = 1.05;
    p.heldId = other.id;
    other.dash = other.swing = 0;
    event(g, 'grab', p);
  } else if (input.dash && !p.dashCd) {
    p.dashCd = 1.25;
    p.dash = 0.16;
    p.vx = (x || (y ? 0 : p.face)) / norm * 745;
    p.vy = y / norm * 745;
    event(g, 'dash', p);
  } else if (input.hit) {
    p.cooldown = 0.44;
    p.swing = 0.29;
    p.spin += 3 * p.face;
    event(g, 'swing', p);
  }
}

function move(g, p, other) {
  if (other) {
    p.x = other.x + other.face * 65;
    p.y = other.y;
    p.z = other.z + 53;
    p.vx = p.vy = p.vz = 0;
    p.tilt = other.face * 0.95;
    return;
  }
  p.x += p.vx * STEP;
  p.y += p.vy * STEP;
  p.z += (p.vz -= 1520 * STEP) * STEP;
  if (p.z <= 0 && !p.out) {
    if (outside(p, arena(g))) p.out = true;
    else {
      if (p.vz < -200) {
        event(g, 'land', p);
        p.spin -= p.face * 3;
      }
      p.vz = p.z = 0;
      p.stride += Math.hypot(p.vx, p.vy) * STEP / 15;
    }
  }
  if (p.stun) {
    const drag = 1 - STEP * (p.z ? 1.3 : arena(g).grip);
    p.vx *= drag;
    p.vy *= drag;
  }
  // A damped angular spring lets the torso flop on impact, then right itself.
  p.spin += ((p.vx * 0.0012 - p.tilt) * 95 - p.spin * (p.stun ? 6 : 12)) * STEP;
  p.tilt += p.spin * STEP;
}

function nearest(p, opponents) {
  return opponents.reduce((best,q) => !best || distance(p,q) < distance(p,best) ? q : best, null);
}

function actions(g, fighters, inputs) {
  const free = fighters.filter(p => !fighters.some(q => q.heldId === p.id));
  const intents = [];
  for (const p of fighters) {
    for (const key of ['cooldown', 'stun', 'dash', 'dashCd', 'swing', 'pan', 'magnet']) {
      p[key] = decay(p[key]);
    }
    if (!free.includes(p) || p.stun) continue;
    const other = p.holding ? g.players[p.heldId] : nearest(p, free.filter(q => q !== p));
    if (!other) continue;
    const input = inputs[p.id] || {};
    const grab = input.grab && !p.holding && !other.holding && !p.dash && !p.cooldown &&
      distance(p,other) < 104 && Math.abs(p.z - other.z) < 52;
    intents.push({p,other,input,grab});
  }
  // With three fighters any two simultaneous grabs share at least one participant.
  const grabs = intents.filter(intent => intent.grab);
  if (grabs.length > 1) {
    for (const {p,other} of grabs) {
      launch(g,p,p.x - other.x || -p.face * .01,p.y - other.y,210,0,'push');
      p.cooldown = .4;
    }
  }
  for (const {p,other,input,grab} of intents) {
    if (grabs.length === 1 && grabs[0].other === p) continue;
    act(g,p,other,input,grab);
  }
}

function combat(g, fighters) {
  const free = fighters.filter(p => !fighters.some(q => q.heldId === p.id));
  // Snapshot all impacts before applying any of them so simultaneous KOs are possible.
  const hits = [];
  for (const p of free) {
    if (p.holding) continue;
    const target = nearest(p,free.filter(q => q !== p && Math.abs(p.z - q.z) < 56));
    if (!target) continue;
    const d = distance(p,target);
    let strike;
    if (p.dash && d < 86) strike = [435,9,'push'];
    else if (p.swing > .21 && p.swing <= .21 + STEP && d < (p.pan ? 157 : 135)) {
      strike = p.pan ? [570,32,'pan'] : [345,17,'hit'];
    }
    if (strike) hits.push({p,target,strike});
  }
  for (const {p,target,strike} of hits) {
    p.dash = 0;
    launch(g,target,target.x - p.x || p.face * .01,target.y - p.y,...strike);
  }
  for (const a of free) {
    for (const b of free) {
      if (a.id >= b.id || Math.abs(a.z - b.z) >= 56) continue;
      const d = distance(a,b);
      if (d >= 69) continue;
      const push = (69 - d) / 2;
      const nx = d ? (b.x - a.x) / d : 1, ny = d ? (b.y - a.y) / d : 0;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;
    }
  }
}

function finish(g, survivors) {
  if (survivors.length > 1 && g.time) return;
  const best = Math.max(...survivors.map(p => p.hp));
  const leaders = survivors.filter(p => p.hp === best);
  g.winner = leaders.length === 1 ? 'p' + (leaders[0].id + 1) : 'draw';
  if (leaders.length === 1) g.wins[leaders[0].id]++;
}

export function step(g, inputs) {
  g.events.length = 0;
  if (g.winner) return;
  g.time = Math.max(0, 60 - ++g.tick * STEP);
  const starters = g.players.filter(alive);
  if (starters.length < 2) return finish(g, starters);
  // Items, throws and strikes can each eliminate a target before the next phase.
  specials(g, starters);
  actions(g, starters.filter(alive), inputs);
  combat(g, starters.filter(alive));
  const fighters = starters.filter(alive);
  for (const p of fighters) {
    for (const other of fighters) {
      if (p === other || !other.magnet || p.holding) continue;
      p.vx += (other.x - p.x) * 19 * STEP;
      p.vy += (other.y - p.y) * 19 * STEP;
    }
  }
  // Carry a captive only after the holder has moved.
  const holder = fighters.find(p => p.holding);
  for (const p of fighters) if (holder?.heldId !== p.id) move(g,p);
  if (holder) {
    const captive = g.players[holder.heldId];
    if (!alive(holder)) release(holder);
    else move(g,captive,holder);
  }
  for (const p of starters) {
    if (alive(p)) continue;
    p.lostAt = g.tick;
    p.magnet = p.pan = 0;
    release(p);
    event(g,'out',p);
  }
  finish(g, fighters.filter(alive));
}

export function botInput(g) {
  const [a, b] = g.players;
  const d = distance(a, b);
  const t = 60 - g.time;
  const attack = Math.floor(t * 1.25) % 5;
  const danger = Math.hypot(b.x / arena(g).rx, b.y / arena(g).ry) > 0.81;
  const target = danger && d > 105 ? { x: 0, y: 0 } : a;
  const range = Math.max(1, distance(b, target));
  const speed = d > 95 || b.holding ? 0.76 : 0;
  return {
    x: (target.x - b.x) / range * speed, y: (target.y - b.y) / range * speed,
    hit: d < 121 && attack !== 2 && t % 0.84 < 0.33,
    dash: !danger && d > 147 && d < 188 && attack === 4,
    grab: attack === 2 && (!b.holding || b.holding > 0.65),
    jump: g.item?.kind === 'bomb' && g.item.age > 2.05 && distance(b, g.item) < 160
  };
}
