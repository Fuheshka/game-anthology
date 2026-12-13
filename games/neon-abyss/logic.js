export const W = 1000;
export const H = 700;
export const TAU = Math.PI * 2;
export const PI = Math.PI;

export const DIFFS = {
  easy: { id: 'easy', bs: 0.82, rate: 1.28, hp: 0.75, luck: 1.35, hearts: 4, score: 0.8 },
  norm: { id: 'norm', bs: 1.0, rate: 1.0, hp: 1.0, luck: 1.0, hearts: 3, score: 1.0 },
  hell: { id: 'hell', bs: 1.22, rate: 0.78, hp: 1.3, luck: 0.85, hearts: 3, score: 1.6 }
};

export const WEAPONS = {
  pulse: { color: '#9be8ff' },
  spread: { color: '#ffd166' },
  homing: { color: '#ff8fb3' },
  laser: { color: '#c084fc' },
  wave: { color: '#3dff9a' },
  orbit: { color: '#2ee6ff' }
};

export const WPN_KEYS = ['spread', 'homing', 'laser', 'wave', 'orbit'];

export const ENEMY_DEFS = {
  drone: { hp: 14, r: 13, score: 100, color: '#ff2e88' },
  weaver: { hp: 22, r: 14, score: 150, color: '#b44bff' },
  spinner: { hp: 65, r: 19, score: 300, color: '#ff5aa0', big: true },
  tank: { hp: 130, r: 26, score: 450, color: '#ff5544', big: true },
  darter: { hp: 12, r: 11, score: 120, color: '#ff9f43' },
  splitter: { hp: 36, r: 16, score: 250, color: '#ff4bd8' },
  mini: { hp: 7, r: 9, score: 60, color: '#ff7ab8' },
  minelayer: { hp: 34, r: 16, score: 280, color: '#c084fc' },
  mine: { hp: 8, r: 10, score: 40, color: '#ff6666' }
};

export const EB_TYPES = {
  m: { r: 5, color: '#ff2e88' },
  v: { r: 5, color: '#b44bff' },
  r: { r: 8, color: '#ff4655' },
  n: { r: 4, color: '#ff9f43', needle: true },
  h: { r: 6, color: '#e879f9', homing: true }
};

export const BOSSES = [
  { id: 0, key: 'warden', hp: 4200, r: 46, score: 5000, colors: ['#ff2e88', '#ff5aa0', '#ff4655'] },
  { id: 1, key: 'hydra', hp: 7200, r: 50, score: 9000, colors: ['#b44bff', '#e879f9', '#ff4655'] },
  { id: 2, key: 'core', hp: 10800, r: 54, score: 15000, colors: ['#ff4655', '#ff2e88', '#ffd166'] }
];

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist2 = (ax, ay, bx, by) => {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
};
export const normAng = (a) => {
  while (a > PI) a -= TAU;
  while (a < -PI) a += TAU;
  return a;
};

function randRange(rng, a, b) {
  return a + rng() * (b - a);
}
function randInt(rng, a, b) {
  return Math.floor(randRange(rng, a, b + 1));
}

function makePlayer(id, hearts) {
  const color = id === 0 ? '#2ee6ff' : '#ffb020';
  return {
    id,
    color,
    x: id === 0 ? W * 0.38 : W * 0.62,
    y: H - 80,
    r: 4,
    tilt: 0,
    focus: false,
    hearts,
    bombs: 2,
    maxBombs: 4,
    weapon: 'pulse',
    power: 1,
    fireT: 0,
    fireInt: 0.11,
    inv: 2.0,
    shieldT: 0,
    graze: 0,
    downed: false,
    dx: 0,
    dy: 0,
    reviveP: 0,
    trailAcc: 0,
    orbCd: [0, 0, 0, 0],
    orbs: []
  };
}

/**
 * Creates a fresh Neon Abyss game state in 'menu' or 'play' mode.
 * @param {{ diffKey?: 'easy' | 'norm' | 'hell', startPlaying?: boolean, rng?: () => number }} [opts]
 */
export function createNeonAbyssState({ diffKey = 'norm', startPlaying = false, rng = Math.random } = {}) {
  const validDiff = DIFFS[diffKey] ? diffKey : 'norm';
  const diff = DIFFS[validDiff];
  const players = [makePlayer(0, diff.hearts), makePlayer(1, diff.hearts)];

  const st = {
    mode: startPlaying ? 'play' : 'menu',
    diffKey: validDiff,
    diff,
    nextId: 1,
    run: startPlaying
      ? {
          score: 0,
          mult: 1,
          multT: 99,
          kills: 0,
          grazes: 0,
          bombsUsed: 0,
          time: 0,
          chronoT: 0,
          magnetT: 0,
          bothDownT: 0,
          victoryT: 0,
          endless: false
        }
      : null,
    players,
    enemies: [],
    ebullets: [],
    pbullets: [],
    pickups: [],
    boss: null,
    waveCtl: {
      mode: 'inter',
      t: 0,
      events: [],
      idx: 0,
      interT: 2.2,
      next: 1,
      num: 0
    },
    ramp: { hp: 1, speed: 1, rate: 1 }
  };

  return st;
}

export function startNewRun(st, diffKey = st.diffKey) {
  return createNeonAbyssState({ diffKey, startPlaying: true });
}

export function enterEndlessMode(st) {
  if (!st.run) return st;
  st.run.endless = true;
  st.run.victoryT = 0;
  st.mode = 'play';
  st.waveCtl = {
    mode: 'inter',
    t: 0,
    events: [],
    idx: 0,
    interT: 3.0,
    next: Math.max(16, (st.waveCtl.num || 15) + 1),
    num: st.waveCtl.num || 15
  };
  return st;
}

function emit(events, type, data = {}) {
  events.push({ type, ...data });
}

function alivePlayers(st) {
  return st.players.filter((p) => !p.downed);
}

export function targetPlayer(st, x, y) {
  const al = alivePlayers(st);
  if (!al.length) return null;
  let bestP = al[0];
  let bestD = Infinity;
  for (const p of al) {
    const d = dist2(x, y, p.x, p.y);
    if (d < bestD) {
      bestD = d;
      bestP = p;
    }
  }
  return bestP;
}

function nearestTarget(st, x, y) {
  let bt = null;
  let bd = Infinity;
  for (const e of st.enemies) {
    if (e.dead || e.x < -10 || e.x > W + 10 || e.y < 0 || e.y > H + 10) continue;
    const d = dist2(x, y, e.x, e.y);
    if (d < bd) {
      bd = d;
      bt = e;
    }
  }
  if (st.boss && st.boss.inv <= 0 && st.boss.dying <= 0 && st.boss.y >= 0) {
    const d = dist2(x, y, st.boss.x, st.boss.y);
    if (d < bd) bt = st.boss;
  }
  return bt;
}

export function spawnEnemy(st, type, x, y, o = {}, rng = Math.random) {
  const B = ENEMY_DEFS[type];
  const e = {
    id: st.nextId++,
    type,
    x,
    y,
    t: 0,
    flash: 0,
    dead: false,
    hp: B.hp * st.ramp.hp * st.diff.hp,
    r: B.r,
    score: B.score,
    color: B.color,
    big: !!B.big,
    ty: o.ty ?? 160,
    vx: o.vx ?? 0,
    vy: o.vy ?? 0,
    baseY: y,
    fireT: randRange(rng, 0.7, 1.6),
    f2: randRange(rng, 1.0, 2.0),
    a: randRange(rng, 0, TAU),
    st: 0,
    fuse: 1.7,
    fired: false,
    leave: false
  };
  e.maxHp = e.hp;
  st.enemies.push(e);
  return e;
}

export function spawnBoss(st, id, rng = Math.random) {
  const B = BOSSES[id];
  const cycle = Math.max(0, Math.floor(st.waveCtl.num / 5) - 3);
  const hpScale = st.waveCtl.num > 15 ? 1 + 0.22 * cycle : 1;
  const maxHp = B.hp * st.diff.hp * hpScale;
  st.boss = {
    id,
    key: B.key,
    x: W / 2,
    y: -90,
    ty: 140,
    r: B.r,
    colors: B.colors,
    hp: maxHp,
    maxHp,
    score: B.score,
    phase: 0,
    t: 0,
    inv: 2.4,
    dying: 0,
    expAcc: 0,
    flash: 0,
    acc: 0,
    acc2: 0,
    acc3: 0,
    spiral: randRange(rng, 0, TAU),
    moveA: randRange(rng, 0, TAU)
  };
  return st.boss;
}

function spawnEB(st, x, y, ang, speed, type) {
  if (st.ebullets.length >= 1500) return;
  const T = EB_TYPES[type];
  const sp = speed * st.diff.bs * st.ramp.speed;
  st.ebullets.push({
    x,
    y,
    vx: Math.cos(ang) * sp,
    vy: Math.sin(ang) * sp,
    r: T.r,
    type,
    color: T.color,
    needle: !!T.needle,
    homing: !!T.homing,
    ht: 2.8,
    turn: 1.6,
    spd: sp,
    t: 0,
    grazedMask: 0
  });
}

function ebAimed(st, x, y, speed, type, spread = 0, rng = Math.random) {
  const p = targetPlayer(st, x, y);
  if (!p) return;
  const a = Math.atan2(p.y - y, p.x - x) + randRange(rng, -spread, spread);
  spawnEB(st, x, y, a, speed, type);
}

function ebFan(st, x, y, ang, n, totalSpread, speed, type) {
  for (let i = 0; i < n; i++) {
    const a = n > 1 ? ang - totalSpread / 2 + (i * totalSpread) / (n - 1) : ang;
    spawnEB(st, x, y, a, speed, type);
  }
}

function ebRing(st, x, y, n, speed, off, type) {
  for (let i = 0; i < n; i++) {
    spawnEB(st, x, y, off + (i * TAU) / n, speed, type);
  }
}

function ebWall(st, speed, gapW = 150, rng = Math.random) {
  const gx = randRange(rng, 140, W - 140);
  for (let x = 22; x < W - 10; x += 44) {
    if (Math.abs(x - gx) < gapW / 2) continue;
    spawnEB(st, x, -16, PI / 2, speed, 'm');
  }
}

function spawnPickup(st, kind, x, y, wkey = null, rng = Math.random) {
  if (st.pickups.length >= 80) return;
  st.pickups.push({
    kind,
    x: clamp(x, 30, W - 30),
    y,
    wkey,
    t: randRange(rng, 0, TAU),
    life: 11,
    vx: 0,
    vy: kind === 'star' ? 46 : 66
  });
}

function spawnStar(st, x, y, rng = Math.random) {
  spawnPickup(st, 'star', x + randRange(rng, -14, 14), y + randRange(rng, -10, 10), null, rng);
}

function dropLoot(st, e, rng = Math.random) {
  const n = e.big ? 3 : 1;
  const starCount = n + randInt(rng, 0, 1);
  for (let i = 0; i < starCount; i++) spawnStar(st, e.x, e.y, rng);
  const luck = st.diff.luck * (e.big ? 1.7 : 1);
  const low = st.players.some((p) => !p.downed && p.hearts <= 1);
  const r = rng();
  if (r < 0.1 * luck) spawnPickup(st, 'power', e.x, e.y, null, rng);
  else if (r < 0.16 * luck) spawnPickup(st, 'wpn', e.x, e.y, WPN_KEYS[randInt(rng, 0, 4)], rng);
  else if (r < 0.195 * luck) spawnPickup(st, 'bomb', e.x, e.y, null, rng);
  else if (r < (0.225 + (low ? 0.06 : 0)) * luck) spawnPickup(st, 'heart', e.x, e.y, null, rng);
  else if (r < 0.25 * luck) spawnPickup(st, 'shield', e.x, e.y, null, rng);
  else if (r < 0.265 * luck) spawnPickup(st, 'chrono', e.x, e.y, null, rng);
  else if (r < 0.28 * luck) spawnPickup(st, 'magnet', e.x, e.y, null, rng);
}

function addScore(st, events, base, x, y, color = '#ffd166') {
  const v = Math.round(base * st.run.mult * st.diff.score);
  st.run.score += v;
  if (x !== undefined) emit(events, 'scoreText', { x, y, amount: v, color });
  return v;
}

function bumpMult(st, v) {
  st.run.mult = Math.min(8, st.run.mult + v);
  st.run.multT = 0;
}

function clearBullets(st, events, scoreEach) {
  let cnt = 0;
  for (const b of st.ebullets) {
    if (cnt < 200) emit(events, 'spark', { x: b.x, y: b.y, color: b.color, n: 1 });
    if (scoreEach) st.run.score += Math.round(5 * st.run.mult * st.diff.score);
    cnt++;
  }
  st.ebullets.length = 0;
}

function clearBulletsAround(st, events, x, y, rad) {
  const r2 = rad * rad;
  for (let i = st.ebullets.length - 1; i >= 0; i--) {
    const b = st.ebullets[i];
    if (dist2(x, y, b.x, b.y) < r2) {
      emit(events, 'spark', { x: b.x, y: b.y, color: b.color, n: 1 });
      st.ebullets.splice(i, 1);
    }
  }
}

function killEnemy(st, events, e, byBomb, rng) {
  if (e.dead) return;
  e.dead = true;
  st.run.kills++;
  addScore(st, events, e.score, e.x, e.y);
  bumpMult(st, 0.12);
  emit(events, 'burst', { x: e.x, y: e.y, color: e.color, n: e.big ? 26 : 12 });
  emit(events, 'shock', { x: e.x, y: e.y, max: e.big ? 80 : 44, color: e.color, w: e.big ? 6 : 4 });
  emit(events, 'shake', { amount: e.big ? 7 : 3 });
  emit(events, e.big ? 'bigExplode' : 'explode', { x: e.x, y: e.y });
  if (e.type === 'splitter' && !byBomb) {
    spawnEnemy(st, 'mini', e.x - 18, e.y, {}, rng);
    spawnEnemy(st, 'mini', e.x + 18, e.y, {}, rng);
  }
  if (e.type === 'darter' && !byBomb) {
    ebRing(st, e.x, e.y, 4, 120, randRange(rng, 0, TAU), 'v');
  }
  dropLoot(st, e, rng);
}

function damageBoss(st, events, dmg) {
  const b = st.boss;
  if (!b || b.inv > 0 || b.dying > 0) return;
  b.hp -= dmg;
  b.flash = 0.07;
  const pct = b.hp / b.maxHp;
  const ph = pct < 0.33 ? 2 : pct < 0.66 ? 1 : 0;
  if (ph !== b.phase && b.hp > 0) {
    b.phase = ph;
    b.inv = 1.15;
    b.acc = 0;
    b.acc2 = 0;
    b.acc3 = 0;
    clearBullets(st, events, true);
    emit(events, 'shock', { x: b.x, y: b.y, max: 220, color: b.colors[ph], w: 8 });
    emit(events, 'shake', { amount: 12 });
    emit(events, 'flash', { color: b.colors[ph], alpha: 0.18 });
    emit(events, 'bossPhase', { bossId: b.id, phase: ph + 1 });
  }
  if (b.hp <= 0) {
    b.hp = 0;
    b.dying = 1.5;
    b.inv = 999;
    b.expAcc = 0;
    clearBullets(st, events, true);
    emit(events, 'bossDying', { bossId: b.id });
  }
}

function hitPlayer(st, events, p) {
  if (p.inv > 0 || p.downed || st.mode !== 'play') return;
  if (p.shieldT > 0) {
    p.shieldT = 0;
    p.inv = 1.2;
    emit(events, 'shock', { x: p.x, y: p.y, max: 90, color: '#2ee6ff', w: 5 });
    emit(events, 'spark', { x: p.x, y: p.y, color: '#2ee6ff', n: 10 });
    emit(events, 'textKey', { x: p.x, y: p.y - 26, key: 'shieldAbsorb', color: '#2ee6ff', size: 13 });
    emit(events, 'shield', {});
    emit(events, 'shake', { amount: 5 });
    return;
  }
  p.hearts--;
  p.inv = 2.2;
  clearBulletsAround(st, events, p.x, p.y, 140);
  emit(events, 'burst', { x: p.x, y: p.y, color: p.color, n: 18 });
  emit(events, 'shock', { x: p.x, y: p.y, max: 130, color: p.color, w: 6 });
  emit(events, 'shake', { amount: 14 });
  emit(events, 'flash', { color: '#ff2e55', alpha: 0.26 });
  emit(events, 'slow', { scale: 0.3, dur: 0.4 });
  emit(events, 'playerHit', { playerId: p.id });
  if (p.hearts <= 0) {
    p.hearts = 0;
    p.downed = true;
    p.reviveP = 0;
    p.orbs.length = 0;
    p.dx = clamp(p.x, 50, W - 50);
    p.dy = clamp(p.y, 80, H - 60);
    emit(events, 'textKey', { x: p.dx, y: p.dy - 34, key: 'pilotDown', color: '#ff4655', size: 15 });
    emit(events, 'playerDown', { playerId: p.id });
  }
}

function revivePlayer(st, events, p, hearts) {
  p.downed = false;
  p.hearts = hearts;
  p.inv = 2.5;
  p.reviveP = 0;
  p.x = p.dx;
  p.y = p.dy;
  emit(events, 'burst', { x: p.x, y: p.y, color: p.color, n: 22 });
  emit(events, 'shock', { x: p.x, y: p.y, max: 120, color: p.color, w: 6 });
  emit(events, 'textKey', { x: p.x, y: p.y - 30, key: 'revived', color: p.color, size: 16 });
  emit(events, 'revive', { playerId: p.id });
}

export function triggerBomb(st, playerIndex, events = [], rng = Math.random) {
  const p = st.players[playerIndex];
  if (!p || st.mode !== 'play' || p.downed) return false;
  if (p.bombs <= 0) {
    emit(events, 'bombDeny', { playerId: p.id });
    emit(events, 'textKey', { x: p.x, y: p.y - 26, key: 'noBombs', color: '#8f86b8', size: 12 });
    return false;
  }
  p.bombs--;
  st.run.bombsUsed++;
  clearBullets(st, events, true);
  const list = st.enemies.slice();
  for (const e of list) {
    if (!e.dead) {
      e.hp -= 260;
      e.flash = 0.1;
      if (e.hp <= 0) killEnemy(st, events, e, true, rng);
    }
  }
  damageBoss(st, events, 420);
  emit(events, 'shock', { x: p.x, y: p.y, max: 700, color: p.color, w: 12 });
  emit(events, 'shock', { x: p.x, y: p.y, max: 420, color: '#ffffff', w: 7 });
  emit(events, 'flash', { color: '#ffffff', alpha: 0.22 });
  emit(events, 'shake', { amount: 22 });
  emit(events, 'hitStop', { dur: 0.09 });
  p.inv = Math.max(p.inv, 2.6);
  const other = st.players[1 - p.id];
  if (!other.downed) other.inv = Math.max(other.inv, 1.2);
  emit(events, 'textKey', { x: p.x, y: p.y - 34, key: 'bomb', color: p.color, size: 18 });
  emit(events, 'bomb', { playerId: p.id });
  return true;
}

function spawnPB(st, x, y, ang, speed, dmg, type, color, extra = null) {
  if (st.pbullets.length >= 400) return;
  st.pbullets.push(
    Object.assign(
      {
        id: st.nextId++,
        x,
        y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        dmg,
        r: 4,
        type,
        color,
        t: 0,
        pierce: 0,
        hitSet: null,
        ox: x,
        amp: 0,
        freq: 9,
        spd: speed,
        turn: 0,
        maxSpd: speed,
        retgt: 0,
        trAcc: 0
      },
      extra || {}
    )
  );
}

function fireWeapon(st, events, p) {
  const up = -PI / 2;
  const pw = p.power;
  const c = p.color;
  switch (p.weapon) {
    case 'pulse': {
      const n = pw + 1;
      for (let i = 0; i < n; i++) {
        const ox = (i - (n - 1) / 2) * 8;
        spawnPB(st, p.x + ox, p.y - 14, up, 760, 6, 'bolt', c);
      }
      if (pw >= 3) {
        spawnPB(st, p.x - 12, p.y - 8, up - 0.13, 720, 4, 'bolt', c);
        spawnPB(st, p.x + 12, p.y - 8, up + 0.13, 720, 4, 'bolt', c);
      }
      p.fireInt = 0.11;
      break;
    }
    case 'spread': {
      const n = 1 + 2 * pw;
      const sp = 0.24 + 0.14 * pw;
      for (let i = 0; i < n; i++) {
        const a = up - sp / 2 + (i * sp) / (n - 1);
        spawnPB(st, p.x, p.y - 12, a, 640, 5.5, 'bolt', c);
      }
      p.fireInt = 0.16;
      break;
    }
    case 'homing': {
      const n = 1 + pw;
      for (let i = 0; i < n; i++) {
        const a = up + (i - (n - 1) / 2) * 0.5;
        spawnPB(st, p.x, p.y - 10, a, 380, 13, 'missile', c, { turn: 5.5, maxSpd: 720, r: 5 });
      }
      p.fireInt = 0.26;
      break;
    }
    case 'laser': {
      for (let i = 0; i < pw; i++) {
        const ox = (i - (pw - 1) / 2) * 12;
        spawnPB(st, p.x + ox, p.y - 16, up, 1150, 7.0, 'laser', c, {
          pierce: 2 + pw,
          hitSet: new Set(),
          r: 5
        });
      }
      p.fireInt = 0.075;
      break;
    }
    case 'wave': {
      const n = 1 + pw;
      for (let i = 0; i < n; i++) {
        const ox = (i - (n - 1) / 2) * 10;
        const dir = n > 1 && i % 2 === 1 ? -1 : 1;
        spawnPB(st, p.x + ox, p.y - 12, up, 560, 7.5, 'wave', c, {
          amp: (26 + 8 * pw) * dir,
          ox: p.x + ox
        });
      }
      p.fireInt = 0.15;
      break;
    }
    case 'orbit': {
      const n = pw >= 3 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const ox = (i - (n - 1) / 2) * 10;
        spawnPB(st, p.x + ox, p.y - 14, up, 760, 5.5, 'bolt', c);
      }
      p.fireInt = 0.135;
      break;
    }
  }
  emit(events, 'spark', { x: p.x, y: p.y - 16, color: c, n: 1 });
  emit(events, 'shoot', { playerId: p.id });
}

export function buildWaveEvents(n, rng = Math.random) {
  const E = [];
  const at = (t, fn) => E.push({ t, fn });
  const row = (t, type, cnt, ty, gap) => {
    for (let i = 0; i < cnt; i++) {
      const x = W / 2 + (i - (cnt - 1) / 2) * gap;
      at(t + i * 0.22, (st, _ev, r) => spawnEnemy(st, type, x, -30, { ty }, r));
    }
  };
  const side = (t, type, dir, y) =>
    at(t, (st, _ev, r) => spawnEnemy(st, type, dir > 0 ? -40 : W + 40, y, { vx: dir * 120 }, r));
  const dart = (t, cnt) => {
    for (let i = 0; i < cnt; i++) {
      at(t + i * 0.35, (st, _ev, r) => spawnEnemy(st, 'darter', randRange(r, 80, W - 80), -24, {}, r));
    }
  };
  const spin = (t, x, ty) =>
    at(t, (st, _ev, r) => spawnEnemy(st, 'spinner', x, -40, { ty }, r));
  const tank = (t, x) => at(t, (st, _ev, r) => spawnEnemy(st, 'tank', x, -50, {}, r));
  const split = (t, cnt) => {
    for (let i = 0; i < cnt; i++) {
      const x = W / 2 + (i - (cnt - 1) / 2) * 160;
      at(t + i * 0.3, (st, _ev, r) => spawnEnemy(st, 'splitter', x, -30, {}, r));
    }
  };
  const bossEv = (id) => {
    at(0, (_st, ev) => {
      emit(ev, 'bossIncoming', { bossId: id, wave: n });
    });
    at(1.6, (st, _ev, r) => spawnBoss(st, id, r));
  };

  if (n > 15) {
    if (n % 5 === 0) {
      bossEv((n / 5 - 1) % 3);
    } else {
      const pool = ['drone', 'drone', 'weaver', 'weaver', 'darter', 'spinner', 'splitter', 'tank', 'minelayer'];
      const cnt = Math.min(26, 6 + Math.floor((n - 15) * 1.2));
      for (let i = 0; i < cnt; i++) {
        const type = pool[randInt(rng, 0, pool.length - 1)];
        const t = Math.floor(i / 5) * 3.2 + randRange(rng, 0, 0.8);
        if (type === 'weaver' || type === 'minelayer') {
          const dir = rng() < 0.5 ? 1 : -1;
          side(t, type, dir, randRange(rng, 80, 200));
        } else if (type === 'darter') dart(t, 1);
        else if (type === 'tank') tank(t, randRange(rng, 150, W - 150));
        else if (type === 'spinner') spin(t, randRange(rng, 150, W - 150), randRange(rng, 130, 210));
        else {
          const rx = randRange(rng, 100, W - 100);
          const ry = randRange(rng, 110, 240);
          at(t, (st, _ev, r) => spawnEnemy(st, type, rx, -30, { ty: ry }, r));
        }
      }
    }
    E.sort((a, b) => a.t - b.t);
    return E;
  }

  switch (n) {
    case 1:
      row(0, 'drone', 3, 150, 130);
      row(4, 'drone', 3, 210, 170);
      break;
    case 2:
      row(0, 'drone', 4, 140, 120);
      side(3, 'weaver', 1, 120);
      side(5, 'weaver', -1, 170);
      row(7, 'drone', 4, 200, 140);
      side(10, 'weaver', 1, 150);
      break;
    case 3:
      side(0, 'weaver', 1, 110);
      side(1.5, 'weaver', -1, 160);
      dart(4, 3);
      side(7, 'weaver', 1, 140);
      dart(9, 3);
      side(12, 'weaver', -1, 120);
      row(12.5, 'drone', 2, 190, 180);
      break;
    case 4:
      spin(0, W * 0.3, 160);
      spin(2, W * 0.7, 160);
      row(5, 'drone', 4, 200, 130);
      split(9, 2);
      row(13, 'drone', 3, 150, 150);
      break;
    case 5:
      bossEv(0);
      break;
    case 6:
      tank(0, W * 0.3);
      tank(1, W * 0.7);
      side(6, 'weaver', 1, 120);
      side(7.5, 'weaver', -1, 170);
      row(10, 'drone', 4, 200, 130);
      side(14, 'weaver', 1, 150);
      break;
    case 7:
      side(0, 'minelayer', 1, 110);
      side(3, 'minelayer', -1, 150);
      dart(6, 4);
      row(10, 'drone', 4, 180, 140);
      dart(13, 3);
      break;
    case 8:
      spin(0, W * 0.25, 150);
      spin(1, W * 0.5, 190);
      spin(2, W * 0.75, 150);
      split(6, 3);
      split(11, 2);
      row(14, 'drone', 4, 210, 130);
      break;
    case 9:
      tank(0, W * 0.3);
      tank(1.2, W * 0.7);
      side(4, 'minelayer', 1, 120);
      dart(8, 5);
      tank(12, W * 0.5);
      side(15, 'minelayer', -1, 160);
      row(18, 'drone', 4, 190, 140);
      break;
    case 10:
      bossEv(1);
      break;
    case 11:
      side(0, 'weaver', 1, 110);
      side(1, 'weaver', -1, 160);
      spin(3, W * 0.35, 160);
      spin(4, W * 0.65, 160);
      side(7, 'weaver', 1, 140);
      side(8, 'weaver', -1, 110);
      row(11, 'drone', 6, 190, 110);
      side(15, 'weaver', 1, 170);
      break;
    case 12:
      tank(0, W * 0.25);
      tank(1, W * 0.5);
      tank(2, W * 0.75);
      split(5, 3);
      side(9, 'minelayer', 1, 120);
      side(10.5, 'minelayer', -1, 160);
      split(13, 2);
      row(17, 'drone', 4, 200, 130);
      break;
    case 13:
      dart(0, 5);
      spin(4, W * 0.25, 150);
      spin(5, W * 0.5, 190);
      spin(6, W * 0.75, 150);
      dart(9, 5);
      dart(14, 4);
      split(17, 2);
      break;
    case 14:
      tank(0, W * 0.3);
      tank(1.5, W * 0.7);
      spin(3, W * 0.2, 150);
      spin(4, W * 0.8, 150);
      side(7, 'weaver', 1, 110);
      side(8, 'weaver', -1, 150);
      side(9, 'weaver', 1, 190);
      side(11, 'minelayer', 1, 120);
      side(12.5, 'minelayer', -1, 160);
      split(15, 3);
      dart(19, 4);
      row(23, 'drone', 4, 200, 130);
      break;
    case 15:
      bossEv(2);
      break;
  }
  E.sort((a, b) => a.t - b.t);
  return E;
}

export function beginWave(st, n, events = [], rng = Math.random) {
  st.waveCtl.num = n;
  st.waveCtl.mode = 'active';
  st.waveCtl.t = 0;
  st.waveCtl.idx = 0;
  st.waveCtl.events = buildWaveEvents(n, rng);
  st.ramp = {
    hp: 1 + (n - 1) * 0.05,
    speed: Math.min(1.45, 1 + (n - 1) * 0.013),
    rate: Math.max(0.62, 1 - (n - 1) * 0.022)
  };
  if (n % 5 !== 0) {
    emit(events, 'waveStart', { wave: n });
  }
}

function waveClear(st, events, rng) {
  const n = st.waveCtl.num;
  const bonus = 250 + 50 * n;
  const earned = Math.round(bonus * st.diff.score);
  st.run.score += earned;
  emit(events, 'waveClear', { wave: n, bonus: earned });

  for (const p of st.players) {
    if (p.downed) revivePlayer(st, events, p, 2);
  }
  if (st.players.some((p) => p.hearts <= 1)) spawnPickup(st, 'heart', W / 2, H * 0.3, null, rng);
  if (n === 2) spawnPickup(st, 'wpn', W / 2, H * 0.25, WPN_KEYS[randInt(rng, 0, 4)], rng);
  if (n === 4) {
    spawnPickup(st, 'power', W * 0.4, H * 0.25, null, rng);
    spawnPickup(st, 'power', W * 0.6, H * 0.25, null, rng);
  }

  if (n === 15 && !st.run.endless) {
    st.run.victoryT = 2.4;
    st.waveCtl.mode = 'done';
    st.enemies.length = 0;
    st.ebullets.length = 0;
    emit(events, 'abyssCleared', { score: st.run.score });
    return;
  }

  st.waveCtl.mode = 'inter';
  st.waveCtl.interT = 3.0;
  st.waveCtl.next = n + 1;
}

function updateWave(st, dt, events, rng) {
  if (st.waveCtl.mode === 'inter') {
    st.waveCtl.interT -= dt;
    if (st.waveCtl.interT <= 0) beginWave(st, st.waveCtl.next, events, rng);
  } else if (st.waveCtl.mode === 'active') {
    st.waveCtl.t += dt;
    while (st.waveCtl.idx < st.waveCtl.events.length && st.waveCtl.events[st.waveCtl.idx].t <= st.waveCtl.t) {
      st.waveCtl.events[st.waveCtl.idx].fn(st, events, rng);
      st.waveCtl.idx++;
    }
    if (st.waveCtl.idx >= st.waveCtl.events.length && st.enemies.length === 0 && !st.boss) {
      waveClear(st, events, rng);
    }
  }
}

export function movePilot(p, inp, dt) {
  let mx = clamp(Number(inp.moveX) || 0, -1, 1);
  let my = clamp(Number(inp.moveY) || 0, -1, 1);
  if (mx && my) {
    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }
  }
  const focus = Boolean(inp.focus);
  const spd = focus ? 150 : 320;
  p.x = clamp(p.x + mx * spd * dt, 18, W - 18);
  p.y = clamp(p.y + my * spd * dt, 26, H - 18);
  p.tilt = lerp(p.tilt, mx * 0.3, Math.min(1, dt * 10));
  p.focus = focus;
  return p;
}

function updatePlayers(st, inputs, dt, events, rng) {
  const playerInputs = [inputs?.p1 || {}, inputs?.p2 || {}];

  for (let idx = 0; idx < st.players.length; idx++) {
    const p = st.players[idx];
    const inp = playerInputs[idx];
    const other = st.players[1 - p.id];

    if (p.downed) {
      if (!other.downed) {
        const d2 = dist2(other.x, other.y, p.dx, p.dy);
        if (d2 < 70 * 70) {
          p.reviveP += dt / 1.6;
          emit(events, 'spark', {
            x: p.dx + randRange(rng, -14, 14),
            y: p.dy + randRange(rng, -14, 14),
            color: p.color,
            n: 1
          });
        } else {
          p.reviveP = Math.max(0, p.reviveP - dt * 0.7);
        }
        if (p.reviveP >= 1) revivePlayer(st, events, p, 2);
      }
      continue;
    }

    movePilot(p, inp, dt);
    p.inv = Math.max(0, p.inv - dt);
    p.shieldT = Math.max(0, p.shieldT - dt);

    p.trailAcc -= dt;
    if (p.trailAcc <= 0) {
      p.trailAcc = 0.025;
      emit(events, 'trail', {
        x: p.x + randRange(rng, -3, 3),
        y: p.y + 12,
        color: p.color
      });
    }

    p.fireT -= dt;
    let guard = 0;
    while (p.fireT <= 0 && guard < 4) {
      fireWeapon(st, events, p);
      p.fireT += p.fireInt;
      guard++;
    }
    if (p.fireT < 0) p.fireT = 0;

    if (p.graze >= 100) {
      p.graze = 0;
      if (p.bombs < p.maxBombs) {
        p.bombs++;
        emit(events, 'textKey', { x: p.x, y: p.y - 30, key: 'plusBomb', color: '#ffb020', size: 14 });
      } else {
        addScore(st, events, 800, p.x, p.y - 30, '#ffb020');
      }
      emit(events, 'power', { playerId: p.id });
    }

    p.orbs.length = 0;
    if (p.weapon === 'orbit') {
      const n = 1 + p.power;
      for (let i = 0; i < n; i++) {
        p.orbCd[i] = Math.max(0, (p.orbCd[i] || 0) - dt);
        const a = st.run.time * 3.2 + (i * TAU) / n;
        const ox = p.x + Math.cos(a) * 50;
        const oy = p.y + Math.sin(a) * 50;
        p.orbs.push({ x: ox, y: oy });
        if (p.orbCd[i] <= 0) {
          for (const e of st.enemies) {
            if (e.dead || e.y + e.r < 0) continue;
            if (dist2(ox, oy, e.x, e.y) < (11 + e.r) * (11 + e.r)) {
              e.hp -= 15;
              e.flash = 0.08;
              p.orbCd[i] = 0.18;
              emit(events, 'spark', { x: ox, y: oy, color: p.color, n: 3 });
              emit(events, 'hit', {});
              if (e.hp <= 0) killEnemy(st, events, e, false, rng);
              break;
            }
          }
          if (
            p.orbCd[i] <= 0 &&
            st.boss &&
            st.boss.inv <= 0 &&
            st.boss.dying <= 0 &&
            dist2(ox, oy, st.boss.x, st.boss.y) < (11 + st.boss.r) * (11 + st.boss.r)
          ) {
            damageBoss(st, events, 15);
            p.orbCd[i] = 0.18;
            emit(events, 'spark', { x: ox, y: oy, color: p.color, n: 3 });
          }
        }
      }
    }

    if (p.inv <= 0 && st.waveCtl.mode !== 'done') {
      for (const e of st.enemies) {
        if (e.dead) continue;
        const rr2 = e.r + p.r + 2;
        if (dist2(p.x, p.y, e.x, e.y) < rr2 * rr2) {
          hitPlayer(st, events, p);
          if (e.type === 'darter') killEnemy(st, events, e, true, rng);
          break;
        }
      }
      if (p.inv <= 0 && st.boss && st.boss.dying <= 0 && st.boss.inv <= 0) {
        const rr2 = st.boss.r + p.r + 2;
        if (dist2(p.x, p.y, st.boss.x, st.boss.y) < rr2 * rr2) {
          hitPlayer(st, events, p);
        }
      }
    }
  }

  if (st.waveCtl.mode !== 'done' && st.players[0].downed && st.players[1].downed) {
    st.run.bothDownT += dt;
    emit(events, 'slow', { scale: 0.3, dur: 0.15 });
    if (st.run.bothDownT > 1.0) {
      st.mode = 'over';
      emit(events, 'gameover', { score: st.run.score, wave: st.waveCtl.num || 1 });
    }
  } else {
    st.run.bothDownT = 0;
  }
}

function updateEnemies(st, dt, events, rng) {
  const RT = st.diff.rate * st.ramp.rate;
  for (let i = st.enemies.length - 1; i >= 0; i--) {
    const e = st.enemies[i];
    if (e.dead) {
      st.enemies.splice(i, 1);
      continue;
    }
    e.t += dt;
    e.flash = Math.max(0, e.flash - dt);

    switch (e.type) {
      case 'drone': {
        if (!e.leave) {
          e.y += (e.ty - e.y) * Math.min(1, dt * 2.2);
          e.x += Math.sin(e.t * 1.3 + e.a) * 18 * dt;
          if (e.t > 11) e.leave = true;
        } else {
          e.y += 90 * dt;
        }
        e.fireT -= dt;
        if (e.fireT <= 0 && e.y > 0) {
          e.fireT = 1.7 * RT;
          ebAimed(st, e.x, e.y, 215, 'm', 0.06, rng);
        }
        if (e.y > H + 50) {
          st.enemies.splice(i, 1);
          continue;
        }
        break;
      }
      case 'weaver': {
        e.x += e.vx * dt;
        e.y = e.baseY + Math.sin(e.t * 2.1 + e.a) * 44;
        e.fireT -= dt;
        if (e.fireT <= 0 && e.x > 20 && e.x < W - 20) {
          e.fireT = 2.0 * RT;
          ebFan(st, e.x, e.y, PI / 2, 3, 0.55, 185, 'v');
        }
        if (e.x < -60 || e.x > W + 60) {
          st.enemies.splice(i, 1);
          continue;
        }
        break;
      }
      case 'spinner': {
        if (e.t < 15) {
          e.y += (e.ty - e.y) * Math.min(1, dt * 2);
          e.x += Math.sin(e.t * 0.8 + e.a) * 26 * dt;
        } else {
          e.y += 70 * dt;
        }
        if (e.t % 3.6 < 2.3 && e.y > 0) {
          e.fireT -= dt;
          while (e.fireT <= 0) {
            e.fireT += 0.085 * RT;
            e.a += 0.22;
            spawnEB(st, e.x, e.y, e.a, 165, 'm');
            spawnEB(st, e.x, e.y, e.a + PI, 165, 'm');
          }
        }
        if (e.y > H + 50) {
          st.enemies.splice(i, 1);
          continue;
        }
        break;
      }
      case 'tank': {
        e.y += (170 - e.y) * Math.min(1, dt * 1.2);
        e.x += Math.sin(e.t * 0.5 + e.a) * 12 * dt;
        e.fireT -= dt;
        if (e.fireT <= 0 && e.y > 0) {
          e.fireT = 2.7 * RT;
          e.a += 0.35;
          ebRing(st, e.x, e.y, 12, 140, e.a, 'r');
        }
        e.f2 -= dt;
        if (e.f2 <= 0 && e.y > 0) {
          e.f2 = 1.8 * RT;
          const p = targetPlayer(st, e.x, e.y);
          if (p) ebFan(st, e.x, e.y, Math.atan2(p.y - e.y, p.x - e.x), 3, 0.35, 235, 'm');
        }
        break;
      }
      case 'darter': {
        if (e.st === 0) {
          e.y += (40 - e.y) * Math.min(1, dt * 4);
          if (e.t >= 0.55) {
            const p = targetPlayer(st, e.x, e.y);
            const a = p ? Math.atan2(p.y - e.y, p.x - e.x) : PI / 2;
            e.vx = Math.cos(a) * 470;
            e.vy = Math.sin(a) * 470;
            e.st = 1;
          }
        } else {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
        }
        if (e.y > H + 60 || e.x < -60 || e.x > W + 60) {
          st.enemies.splice(i, 1);
          continue;
        }
        break;
      }
      case 'splitter': {
        e.y += 52 * dt;
        e.x += Math.sin(e.t * 1.1 + e.a) * 30 * dt;
        e.fireT -= dt;
        if (e.fireT <= 0 && e.y > 0) {
          e.fireT = 2.3 * RT;
          const p = targetPlayer(st, e.x, e.y);
          if (p) ebFan(st, e.x, e.y, Math.atan2(p.y - e.y, p.x - e.x), 2, 0.22, 200, 'm');
        }
        if (e.y > H + 40) {
          st.enemies.splice(i, 1);
          continue;
        }
        break;
      }
      case 'mini': {
        e.y += 95 * dt;
        e.x += Math.sin(e.t * 3 + e.a) * 40 * dt;
        if (!e.fired && e.t > 0.55) {
          e.fired = true;
          ebAimed(st, e.x, e.y, 190, 'm', 0.05, rng);
        }
        if (e.y > H + 30) {
          st.enemies.splice(i, 1);
          continue;
        }
        break;
      }
      case 'minelayer': {
        e.x += e.vx * dt;
        e.y = e.baseY + Math.sin(e.t * 1.4) * 18;
        e.fireT -= dt;
        if (e.fireT <= 0 && e.x > 30 && e.x < W - 30) {
          e.fireT = 0.9 * RT;
          spawnEnemy(st, 'mine', e.x, e.y + 16, {}, rng);
        }
        if (e.x < -60 || e.x > W + 60) {
          st.enemies.splice(i, 1);
          continue;
        }
        break;
      }
      case 'mine': {
        e.y += 14 * dt;
        e.fuse -= dt;
        if (e.fuse <= 0) {
          ebRing(st, e.x, e.y, 8, 125, randRange(rng, 0, TAU), 'v');
          emit(events, 'shock', { x: e.x, y: e.y, max: 50, color: '#ff6666', w: 4 });
          emit(events, 'spark', { x: e.x, y: e.y, color: '#ff6666', n: 8 });
          emit(events, 'miniPop', {});
          st.enemies.splice(i, 1);
          continue;
        }
        if (e.y > H + 30) {
          st.enemies.splice(i, 1);
          continue;
        }
        break;
      }
    }
  }
}

function updateBoss(st, dt, events, rng) {
  const b = st.boss;
  if (!b) return;
  b.t += dt;
  b.flash = Math.max(0, b.flash - dt);

  if (b.dying > 0) {
    b.dying -= dt;
    b.expAcc -= dt;
    if (b.expAcc <= 0) {
      b.expAcc = 0.12;
      const ex = b.x + randRange(rng, -b.r, b.r);
      const ey = b.y + randRange(rng, -b.r, b.r);
      emit(events, 'burst', { x: ex, y: ey, color: b.colors[randInt(rng, 0, 2)], n: 14 });
      emit(events, 'shock', { x: ex, y: ey, max: 70, color: '#ffffff', w: 4 });
      emit(events, 'shake', { amount: 6 });
      emit(events, 'explode', { x: ex, y: ey });
    }
    if (b.dying <= 0) {
      addScore(st, events, b.score, b.x, b.y, '#ffd166');
      st.run.kills++;
      emit(events, 'burst', { x: b.x, y: b.y, color: b.colors[0], n: 40 });
      emit(events, 'burst', { x: b.x, y: b.y, color: '#ffffff', n: 24 });
      emit(events, 'shock', { x: b.x, y: b.y, max: 500, color: '#ffffff', w: 12 });
      emit(events, 'shock', { x: b.x, y: b.y, max: 340, color: b.colors[0], w: 9 });
      emit(events, 'flash', { color: '#ffffff', alpha: 0.4 });
      emit(events, 'shake', { amount: 28 });
      emit(events, 'hitStop', { dur: 0.16 });
      emit(events, 'slow', { scale: 0.35, dur: 0.5 });
      spawnPickup(st, 'heart', b.x - 60, b.y, null, rng);
      spawnPickup(st, 'heart', b.x + 60, b.y, null, rng);
      spawnPickup(st, 'bomb', b.x, b.y - 30, null, rng);
      spawnPickup(st, 'power', b.x - 30, b.y + 20, null, rng);
      spawnPickup(st, 'power', b.x + 30, b.y + 20, null, rng);
      spawnPickup(st, 'wpn', b.x, b.y + 40, WPN_KEYS[randInt(rng, 0, 4)], rng);
      for (let i = 0; i < 12; i++) {
        spawnStar(st, b.x + randRange(rng, -70, 70), b.y + randRange(rng, -40, 40), rng);
      }
      emit(events, 'bossDead', { bossId: b.id });
      st.boss = null;
    }
    return;
  }

  b.inv = Math.max(0, b.inv - dt);
  const amp = b.phase === 2 ? 260 : b.phase === 1 ? 220 : 180;
  const tx = W / 2 + Math.sin(b.t * 0.4 + b.moveA) * amp;
  const ty = 140 + Math.sin(b.t * 0.7) * 28;
  b.x = lerp(b.x, tx, Math.min(1, dt * 1.6));
  b.y = lerp(b.y, ty, Math.min(1, dt * 2));
  if (b.inv > 0) return;

  const RT = st.diff.rate * st.ramp.rate;
  b.acc += dt;
  b.acc2 += dt;
  b.acc3 += dt;
  const aim = () => {
    const p = targetPlayer(st, b.x, b.y);
    return p ? Math.atan2(p.y - b.y, p.x - b.x) : PI / 2;
  };

  if (b.id === 0) {
    if (b.phase === 0) {
      while (b.acc > 0.06 * RT) {
        b.acc -= 0.06 * RT;
        b.spiral += 0.19;
        spawnEB(st, b.x, b.y, b.spiral, 170, 'm');
        spawnEB(st, b.x, b.y, b.spiral + PI, 170, 'm');
      }
      if (b.acc2 > 1.7 * RT) {
        b.acc2 = 0;
        ebFan(st, b.x, b.y, aim(), 3, 0.4, 240, 'n');
      }
    } else if (b.phase === 1) {
      while (b.acc > 0.055 * RT) {
        b.acc -= 0.055 * RT;
        b.spiral += 0.23;
        for (let k = 0; k < 3; k++) spawnEB(st, b.x, b.y, b.spiral + (k * TAU) / 3, 185, 'v');
      }
      if (b.acc2 > 1.3 * RT) {
        b.acc2 = 0;
        ebRing(st, b.x, b.y, 14, 130, randRange(rng, 0, TAU), 'm');
      }
    } else {
      while (b.acc > 0.05 * RT) {
        b.acc -= 0.05 * RT;
        b.spiral += 0.21;
        spawnEB(st, b.x, b.y, b.spiral, 200, 'm');
        spawnEB(st, b.x, b.y, -b.spiral, 200, 'v');
      }
      if (b.acc2 > 2.0 * RT) {
        b.acc2 = 0;
        ebWall(st, 150, 150, rng);
      }
      if (b.acc3 > 1.5 * RT) {
        b.acc3 = 0;
        ebFan(st, b.x, b.y, aim(), 5, 0.55, 250, 'n');
      }
    }
  } else if (b.id === 1) {
    if (b.phase === 0) {
      if (b.acc > 0.9 * RT) {
        b.acc = 0;
        ebFan(st, b.x, b.y, aim(), 5, 0.6, 230, 'v');
      }
      if (b.acc2 > 5.5) {
        b.acc2 = 0;
        if (st.enemies.length < 4) {
          const dir = rng() < 0.5 ? 1 : -1;
          spawnEnemy(st, 'weaver', dir > 0 ? -40 : W + 40, randRange(rng, 90, 180), { vx: dir * 120 }, rng);
        }
      }
    } else if (b.phase === 1) {
      while (b.acc > 0.06 * RT) {
        b.acc -= 0.06 * RT;
        b.spiral += 0.17;
        for (let k = 0; k < 4; k++) spawnEB(st, b.x, b.y, b.spiral + (k * TAU) / 4, 165, 'v');
      }
      if (b.acc2 > 1.6 * RT) {
        b.acc2 = 0;
        ebRing(st, b.x, b.y, 18, 120, randRange(rng, 0, TAU), 'm');
        ebRing(st, b.x, b.y, 18, 170, randRange(rng, 0, TAU), 'v');
      }
    } else {
      while (b.acc > 0.07 * RT) {
        b.acc -= 0.07 * RT;
        b.spiral += 0.2;
        spawnEB(st, b.x, b.y, b.spiral, 185, 'm');
        spawnEB(st, b.x, b.y, -b.spiral, 185, 'm');
      }
      if (b.acc2 > 2.2 * RT) {
        b.acc2 = 0;
        ebWall(st, 155, 150, rng);
      }
      if (b.acc3 > 4.5) {
        b.acc3 = 0;
        spawnEnemy(st, 'darter', randRange(rng, 100, W - 100), -24, {}, rng);
        spawnEnemy(st, 'darter', randRange(rng, 100, W - 100), -24, {}, rng);
      }
    }
  } else {
    if (b.phase === 0) {
      while (b.acc > 0.055 * RT) {
        b.acc -= 0.055 * RT;
        b.spiral += 0.2;
        spawnEB(st, b.x, b.y, b.spiral, 185, 'm');
        spawnEB(st, b.x, b.y, -b.spiral + PI, 185, 'v');
      }
      if (b.acc2 > 1.2 * RT) {
        b.acc2 = 0;
        ebFan(st, b.x, b.y, aim(), 5, 0.5, 255, 'n');
      }
    } else if (b.phase === 1) {
      if (b.acc > 1.0 * RT) {
        b.acc = 0;
        for (let i = 0; i < 22; i++) {
          const a = (i * TAU) / 22;
          spawnEB(st, b.x, b.y, a, 120 + 60 * Math.sin(i * 3 + b.t), 'r');
        }
      }
      if (b.acc2 > 2.6 * RT) {
        b.acc2 = 0;
        for (let k = 0; k < 3; k++) spawnEB(st, b.x, b.y, aim() + randRange(rng, -0.6, 0.6), 150, 'h');
      }
    } else {
      while (b.acc > 0.05 * RT) {
        b.acc -= 0.05 * RT;
        b.spiral += 0.19;
        for (let k = 0; k < 3; k++) spawnEB(st, b.x, b.y, b.spiral + (k * TAU) / 3, 195, 'm');
      }
      if (b.acc2 > 2.0 * RT) {
        b.acc2 = 0;
        ebWall(st, 160, 140, rng);
      }
      if (b.acc3 > 1.4 * RT) {
        b.acc3 = 0;
        ebRing(st, b.x, b.y, 16, 135, randRange(rng, 0, TAU), 'v');
        ebFan(st, b.x, b.y, aim(), 3, 0.35, 260, 'n');
      }
    }
  }
}

function updatePBullets(st, dt, events, rng) {
  for (let i = st.pbullets.length - 1; i >= 0; i--) {
    const b = st.pbullets[i];
    b.t += dt;
    let remove = false;

    if (b.type === 'missile') {
      b.retgt -= dt;
      if (b.retgt <= 0) {
        b.retgt = 0.2;
        b.tgt = nearestTarget(st, b.x, b.y);
      }
      if (b.tgt && (b.tgt.dead === undefined || !b.tgt.dead)) {
        const cur = Math.atan2(b.vy, b.vx);
        const want = Math.atan2(b.tgt.y - b.y, b.tgt.x - b.x);
        const d = normAng(want - cur);
        const na = cur + clamp(d, -b.turn * dt, b.turn * dt);
        b.spd = Math.min(b.maxSpd, b.spd + 600 * dt);
        b.vx = Math.cos(na) * b.spd;
        b.vy = Math.sin(na) * b.spd;
      }
      b.trAcc -= dt;
      if (b.trAcc <= 0) {
        b.trAcc = 0.03;
        emit(events, 'spark', { x: b.x, y: b.y, color: b.color, n: 1 });
      }
    }

    const steps = b.type === 'laser' ? 2 : 1;
    for (let s = 0; s < steps && !remove; s++) {
      if (b.type === 'wave') {
        b.y += (b.vy * dt) / steps;
        b.x = b.ox + Math.sin(b.t * b.freq) * b.amp;
      } else {
        b.x += (b.vx * dt) / steps;
        b.y += (b.vy * dt) / steps;
      }

      for (const e of st.enemies) {
        if (e.dead || e.y + e.r < 0) continue;
        if (b.hitSet && b.hitSet.has(e.id)) continue;
        const rr2 = b.r + e.r;
        if (dist2(b.x, b.y, e.x, e.y) < rr2 * rr2) {
          e.hp -= b.dmg;
          e.flash = 0.08;
          emit(events, 'spark', { x: b.x, y: b.y, color: b.color, n: 2 });
          emit(events, 'hit', {});
          if (e.hp <= 0) killEnemy(st, events, e, false, rng);
          if (b.hitSet) b.hitSet.add(e.id);
          if (b.pierce > 0) {
            b.pierce--;
          } else {
            remove = true;
          }
          break;
        }
      }

      if (!remove && st.boss && st.boss.inv <= 0 && st.boss.dying <= 0) {
        if (!b.hitSet || !b.hitSet.has('boss')) {
          const rr2 = b.r + st.boss.r;
          if (dist2(b.x, b.y, st.boss.x, st.boss.y) < rr2 * rr2) {
            damageBoss(st, events, b.dmg);
            emit(events, 'spark', { x: b.x, y: b.y, color: b.color, n: 2 });
            emit(events, 'hit', {});
            if (b.hitSet) b.hitSet.add('boss');
            if (b.pierce > 0) b.pierce--;
            else remove = true;
          }
        }
      }
    }

    if (remove || b.y < -50 || b.y > H + 50 || b.x < -50 || b.x > W + 50 || b.t > 4) {
      st.pbullets.splice(i, 1);
    }
  }
}

function updateEBullets(st, dt, events) {
  const bs = st.run.chronoT > 0 ? 0.45 : 1;
  for (let i = st.ebullets.length - 1; i >= 0; i--) {
    const b = st.ebullets[i];
    b.t += dt;
    if (b.homing && b.t < b.ht) {
      const p = targetPlayer(st, b.x, b.y);
      if (p) {
        const cur = Math.atan2(b.vy, b.vx);
        const want = Math.atan2(p.y - b.y, p.x - b.x);
        const na = cur + clamp(normAng(want - cur), -b.turn * dt, b.turn * dt);
        b.vx = Math.cos(na) * b.spd;
        b.vy = Math.sin(na) * b.spd;
      }
    }
    b.x += b.vx * dt * bs;
    b.y += b.vy * dt * bs;
    if (b.y < -60 || b.y > H + 50 || b.x < -50 || b.x > W + 50 || b.t > 9) {
      st.ebullets.splice(i, 1);
      continue;
    }

    let hit = false;
    for (const p of st.players) {
      if (p.downed) continue;
      const d2 = dist2(b.x, b.y, p.x, p.y);
      const hr = b.r + p.r;
      if (d2 < hr * hr && p.inv <= 0) {
        hitPlayer(st, events, p);
        hit = true;
        break;
      }
      const gr = b.r + 26;
      const mask = 1 << p.id;
      if (p.inv <= 0 && !(b.grazedMask & mask) && d2 >= hr * hr && d2 < gr * gr) {
        b.grazedMask |= mask;
        st.run.grazes++;
        addScore(st, events, 10);
        bumpMult(st, 0.015);
        p.graze = Math.min(100, p.graze + 2.2);
        emit(events, 'spark', { x: b.x, y: b.y, color: '#ffffff', n: 2 });
        emit(events, 'graze', { playerId: p.id });
      }
    }
    if (hit) st.ebullets.splice(i, 1);
  }
}

function collectPickup(st, events, k, p) {
  switch (k.kind) {
    case 'star':
      addScore(st, events, 50, k.x, k.y, '#ffd166');
      p.graze = Math.min(100, p.graze + 1);
      emit(events, 'pickup', {});
      break;
    case 'power':
      if (p.power < 3) {
        p.power++;
        emit(events, 'textKey', { x: p.x, y: p.y - 28, key: 'powerUp', color: '#3dff9a', size: 14 });
      } else {
        addScore(st, events, 600, p.x, p.y - 28, '#3dff9a');
      }
      emit(events, 'power', {});
      break;
    case 'wpn':
      p.weapon = k.wkey;
      emit(events, 'weaponPickup', { x: p.x, y: p.y - 28, wkey: k.wkey, color: WEAPONS[k.wkey].color });
      emit(events, 'power', {});
      break;
    case 'heart':
      if (p.hearts < 5) {
        p.hearts++;
        emit(events, 'textKey', { x: p.x, y: p.y - 28, key: 'plusHeart', color: '#ff4655', size: 15 });
      } else {
        addScore(st, events, 600, p.x, p.y - 28, '#ff4655');
      }
      emit(events, 'power', {});
      break;
    case 'bomb':
      if (p.bombs < p.maxBombs) {
        p.bombs++;
        emit(events, 'textKey', { x: p.x, y: p.y - 28, key: 'plusBomb', color: '#ffb020', size: 14 });
      } else {
        addScore(st, events, 800, p.x, p.y - 28, '#ffb020');
      }
      emit(events, 'power', {});
      break;
    case 'shield':
      p.shieldT = 10;
      emit(events, 'textKey', { x: p.x, y: p.y - 28, key: 'shieldOn', color: '#2ee6ff', size: 14 });
      emit(events, 'shield', {});
      break;
    case 'chrono':
      st.run.chronoT = 4.5;
      emit(events, 'textKey', { x: p.x, y: p.y - 28, key: 'chronoOn', color: '#2ee6ff', size: 16 });
      emit(events, 'chrono', {});
      emit(events, 'flash', { color: '#2ee6ff', alpha: 0.1 });
      break;
    case 'magnet':
      st.run.magnetT = 3.0;
      emit(events, 'textKey', { x: p.x, y: p.y - 28, key: 'magnetOn', color: '#3dff9a', size: 14 });
      emit(events, 'pickup', {});
      break;
  }
  emit(events, 'spark', { x: k.x, y: k.y, color: '#ffffff', n: 4 });
}

function updatePickups(st, dt, events) {
  for (let i = st.pickups.length - 1; i >= 0; i--) {
    const k = st.pickups[i];
    k.t += dt;
    k.life -= dt;
    if (k.life <= 0 || k.y > H + 30) {
      st.pickups.splice(i, 1);
      continue;
    }
    const p = targetPlayer(st, k.x, k.y);
    let attract = false;
    if (p) {
      if (st.run.magnetT > 0) attract = true;
      else if (k.kind === 'star' && dist2(k.x, k.y, p.x, p.y) < 110 * 110) attract = true;
    }
    if (attract && p) {
      const a = Math.atan2(p.y - k.y, p.x - k.x);
      k.vx = lerp(k.vx, Math.cos(a) * 560, Math.min(1, dt * 6));
      k.vy = lerp(k.vy, Math.sin(a) * 560, Math.min(1, dt * 6));
    } else {
      k.vx = lerp(k.vx, 0, Math.min(1, dt * 3));
      k.vy = lerp(k.vy, k.kind === 'star' ? 46 : 66, Math.min(1, dt * 3));
    }
    k.x += k.vx * dt;
    k.y += k.vy * dt;

    for (const pl of st.players) {
      if (pl.downed) continue;
      if (dist2(k.x, k.y, pl.x, pl.y) < 26 * 26) {
        collectPickup(st, events, k, pl);
        st.pickups.splice(i, 1);
        break;
      }
    }
  }
}

/**
 * Advances the Neon Abyss simulation by dt seconds.
 * @param {object} st
 * @param {{ p1?: object, p2?: object }} inputs
 * @param {number} dt
 * @param {() => number} [rng]
 * @returns {{ state: object, events: Array<object> }}
 */
export function stepNeonAbyss(st, inputs, dt, rng = Math.random) {
  const events = [];
  if (st.mode !== 'play' || !st.run) {
    return { state: st, events };
  }

  const safeDt = Math.min(0.05, Math.max(0, dt));
  st.run.time += safeDt;
  st.run.chronoT = Math.max(0, st.run.chronoT - safeDt);
  st.run.magnetT = Math.max(0, st.run.magnetT - safeDt);
  st.run.multT += safeDt;
  if (st.run.multT > 2.5) st.run.mult = Math.max(1, st.run.mult - 0.3 * safeDt);

  if (inputs?.p1?.bomb) triggerBomb(st, 0, events, rng);
  if (inputs?.p2?.bomb) triggerBomb(st, 1, events, rng);

  updateWave(st, safeDt, events, rng);
  updatePlayers(st, inputs, safeDt, events, rng);
  if (st.mode !== 'play') return { state: st, events };

  updateEnemies(st, safeDt, events, rng);
  updateBoss(st, safeDt, events, rng);
  updatePBullets(st, safeDt, events, rng);
  updateEBullets(st, safeDt, events);
  updatePickups(st, safeDt, events);

  if (st.run.victoryT > 0) {
    st.run.victoryT -= safeDt;
    if (st.run.victoryT <= 0) {
      st.mode = 'win';
      emit(events, 'win', { score: st.run.score, wave: st.waveCtl.num || 15 });
    }
  }

  return { state: st, events };
}
