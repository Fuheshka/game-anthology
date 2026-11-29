export const CANVAS_WIDTH = 1060;
export const CANVAS_HEIGHT = 560;
export const GRAVITY = 1550;
export const PLANK_LEN = 190;
export const MAX_PLAYER_DIST = 250;
export const FINISH_X = 2800;

// Platforms: { x, y, w, h, type: 'solid' | 'bounce' }
export const PLATFORMS = [
  { x: -200, y: 460, w: 720, h: 140, type: 'solid' },
  { x: 520, y: 420, w: 320, h: 180, type: 'solid' },
  { x: 920, y: 420, w: 380, h: 180, type: 'solid' },
  { x: 1300, y: 420, w: 120, h: 180, type: 'bounce' },
  { x: 1420, y: 340, w: 460, h: 260, type: 'solid' },
  { x: 1950, y: 390, w: 260, h: 210, type: 'solid' },
  { x: 2210, y: 440, w: 250, h: 160, type: 'solid' },
  { x: 2530, y: 410, w: 550, h: 190, type: 'solid' }
];

function createPlayer(x, y, color, accent) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    r: 20,
    grounded: false,
    color,
    accent,
    jumpCooldown: 0
  };
}

/**
 * Creates a fresh game state for "Carry It! Don't Drop!".
 */
export function createDontDropState() {
  return {
    p1: createPlayer(130, 420, '#60a5fa', '#2563eb'),
    p2: createPlayer(290, 420, '#f472b6', '#db2777'),
    cargo: {
      u: 0,
      vu: 0,
      hop: 0,
      vhop: 0,
      hp: 100,
      hitCooldown: 0,
      fishX: 0,
      fishVx: 24
    },
    cameraX: 0,
    gameState: 'playing', // 'playing' | 'gameover' | 'won'
    shakeTime: 0,
    waterSlosh: 0,
    reasonKey: null
  };
}

/**
 * Returns plank anchor points slightly above each player's center.
 */
export function getPlankPoints(state) {
  return {
    a: { x: state.p1.x, y: state.p1.y - 10 },
    b: { x: state.p2.x, y: state.p2.y - 10 }
  };
}

/**
 * Computes horizontal team progress toward FINISH_X.
 */
export function getDistanceProgress(state) {
  if (state.gameState === 'won') {
    return FINISH_X;
  }
  return Math.max(0, Math.min(FINISH_X, Math.round((state.p1.x + state.p2.x) * 0.5 - 130)));
}

/**
 * Attempts a jump for 'p1' or 'p2'. Returns updated state and jump event flag.
 * @param {ReturnType<typeof createDontDropState>} state
 * @param {'p1' | 'p2'} playerKey
 */
export function tryJump(state, playerKey) {
  if (state.gameState !== 'playing') {
    return { state, jumped: false };
  }
  const player = state[playerKey];
  if (!player || !player.grounded || player.jumpCooldown > 0) {
    return { state, jumped: false };
  }

  const nextPlayer = {
    ...player,
    vy: -610,
    grounded: false,
    jumpCooldown: 0.15
  };

  return {
    state: {
      ...state,
      [playerKey]: nextPlayer
    },
    jumped: true,
    x: nextPlayer.x,
    y: nextPlayer.y + nextPlayer.r,
    color: nextPlayer.color
  };
}

function updatePlayer(player, move, cameraX, dt, platforms, events) {
  const next = { ...player };
  next.jumpCooldown = Math.max(0, next.jumpCooldown - dt);

  const accel = next.grounded ? 2600 : 1400;
  const maxSpeed = 310;
  next.vx += move * accel * dt;

  if (move === 0) {
    const damping = next.grounded ? 0.0008 : 0.04;
    next.vx *= Math.pow(damping, dt);
    if (Math.abs(next.vx) < 5) next.vx = 0;
  }
  next.vx = Math.max(-maxSpeed, Math.min(maxSpeed, next.vx));

  next.vy += GRAVITY * dt;
  next.x += next.vx * dt;
  next.y += next.vy * dt;

  const minX = cameraX + 35;
  if (next.x < minX) {
    next.x = minX;
    if (next.vx < 0) next.vx = 0;
  }

  next.grounded = false;
  for (const plat of platforms) {
    const withinX = next.x + next.r * 0.75 > plat.x && next.x - next.r * 0.75 < plat.x + plat.w;
    if (withinX && next.vy >= 0) {
      const prevBottom = next.y - next.vy * dt + next.r;
      const currBottom = next.y + next.r;
      if (prevBottom <= plat.y + 14 && currBottom >= plat.y) {
        next.y = plat.y - next.r;
        if (plat.type === 'bounce') {
          next.vy = -860;
          next.grounded = false;
          events.bounces.push({ x: next.x, y: plat.y });
        } else {
          if (next.vy > 520) {
            events.landings.push({ x: next.x, y: plat.y });
          }
          next.vy = 0;
          next.grounded = true;
        }
      }
    }

    if (next.y + next.r > plat.y + 8 && next.y - next.r < plat.y + plat.h) {
      if (next.x + next.r > plat.x && next.x < plat.x + 20 && next.vx > 0) {
        next.x = plat.x - next.r;
        next.vx = 0;
      } else if (
        next.x - next.r < plat.x + plat.w &&
        next.x > plat.x + plat.w - 20 &&
        next.vx < 0
      ) {
        next.x = plat.x + plat.w + next.r;
        next.vx = 0;
      }
    }
  }

  return next;
}

function applyPlankConstraint(p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy) || 1;

  if (dist > MAX_PLAYER_DIST) {
    const excess = dist - MAX_PLAYER_DIST;
    const nx = dx / dist;
    const ny = dy / dist;

    p1.x += nx * excess * 0.5;
    p1.y += ny * excess * 0.5;
    p2.x -= nx * excess * 0.5;
    p2.y -= ny * excess * 0.5;

    const relVx = p2.vx - p1.vx;
    const relVy = p2.vy - p1.vy;
    const vn = relVx * nx + relVy * ny;
    if (vn > 0) {
      p1.vx += nx * vn * 0.5;
      p1.vy += ny * vn * 0.5;
      p2.vx -= nx * vn * 0.5;
      p2.vy -= ny * vn * 0.5;
    }
  }
}

function applyCargoDamage(state, amount, impactX, impactY, reasonKey, events) {
  if (state.gameState !== 'playing' || state.cargo.hitCooldown > 0) return;

  state.cargo.hp = Math.max(0, state.cargo.hp - amount);
  state.cargo.hitCooldown = 0.35;
  state.shakeTime = 0.22;
  state.waterSlosh = 1.0;

  if (reasonKey) {
    state.reasonKey = reasonKey;
  }

  const fatal = state.cargo.hp <= 0;
  if (fatal) {
    state.gameState = 'gameover';
  }

  events.impacts.push({ x: impactX, y: impactY, amount, fatal, reasonKey });
}

/**
 * Advances simulation by dt seconds using current player horizontal axes (-1 | 0 | 1).
 * @param {ReturnType<typeof createDontDropState>} state
 * @param {{ p1Move?: number, p2Move?: number }} [input]
 * @param {number} [dt]
 * @param {typeof PLATFORMS} [platforms]
 */
export function stepDontDrop(state, input = {}, dt = 1 / 60, platforms = PLATFORMS) {
  const events = {
    bounces: [],
    landings: [],
    impacts: [],
    won: false
  };

  if (state.gameState !== 'playing') {
    return { state, events };
  }

  const p1Move = Math.max(-1, Math.min(1, input.p1Move ?? 0));
  const p2Move = Math.max(-1, Math.min(1, input.p2Move ?? 0));

  const p1 = updatePlayer(state.p1, p1Move, state.cameraX, dt, platforms, events);
  const p2 = updatePlayer(state.p2, p2Move, state.cameraX, dt, platforms, events);
  applyPlankConstraint(p1, p2);

  const cargo = { ...state.cargo };
  cargo.hitCooldown = Math.max(0, cargo.hitCooldown - dt);

  const next = {
    ...state,
    p1,
    p2,
    cargo,
    shakeTime: Math.max(0, state.shakeTime - dt),
    waterSlosh: state.waterSlosh * Math.pow(0.08, dt)
  };

  // Cargo physics on the plank
  const { a, b } = getPlankPoints(next);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const angle = Math.atan2(dy, dx);

  const slopeAccel = Math.sin(angle) * 2.4;
  const horizAccel = ((p1.vx + p2.vx) * 0.5) * 0.0022;
  cargo.vu += (slopeAccel + horizAccel) * dt;
  cargo.vu *= Math.pow(0.25, dt);

  const contactFactor = cargo.hop <= 1 ? 1 : 0.25;
  cargo.u += cargo.vu * contactFactor * dt;

  const relJumpDiff = p2.vy - p1.vy;
  if (cargo.hop <= 0.5 && Math.abs(relJumpDiff) > 260) {
    cargo.vhop = Math.min(260, Math.abs(relJumpDiff) * 0.35);
    next.waterSlosh = Math.min(1, next.waterSlosh + 0.5);
  }

  if (cargo.hop > 0 || cargo.vhop > 0) {
    cargo.hop += cargo.vhop * dt;
    cargo.vhop -= 760 * dt;
    if (cargo.hop <= 0) {
      cargo.hop = 0;
      const impact = Math.abs(cargo.vhop);
      cargo.vhop = 0;
      if (impact > 180) {
        const cx = (a.x + b.x) * 0.5 + cargo.u * (dx * 0.5);
        const cy = (a.y + b.y) * 0.5 + cargo.u * (dy * 0.5);
        applyCargoDamage(next, Math.round((impact - 150) * 0.14), cx, cy, 'impact', events);
      }
    }
  }

  if (Math.abs(cargo.u) > 1.05) {
    const cx = cargo.u > 0 ? b.x : a.x;
    const cy = cargo.u > 0 ? b.y : a.y;
    applyCargoDamage(next, 100, cx, cy, 'fellOff', events);
    cargo.u = Math.max(-1.15, Math.min(1.15, cargo.u));
  }

  // Fish swim animation
  cargo.fishX += cargo.fishVx * dt;
  if (cargo.fishX > 12) {
    cargo.fishX = 12;
    cargo.fishVx = -Math.abs(cargo.fishVx);
  }
  if (cargo.fishX < -12) {
    cargo.fishX = -12;
    cargo.fishVx = Math.abs(cargo.fishVx);
  }

  // Pitfall check
  if (p1.y > CANVAS_HEIGHT + 70 || p2.y > CANVAS_HEIGHT + 70) {
    const midX = (p1.x + p2.x) * 0.5;
    applyCargoDamage(next, 100, midX, CANVAS_HEIGHT - 30, 'fellPit', events);
  }

  // Finish check
  if (next.gameState === 'playing' && Math.min(p1.x, p2.x) >= FINISH_X) {
    next.gameState = 'won';
    events.won = true;
  }

  // Smooth camera lead
  const targetCam = Math.max(0, (p1.x + p2.x) * 0.5 - CANVAS_WIDTH * 0.36);
  next.cameraX += (targetCam - next.cameraX) * Math.min(1, dt * 6);

  return { state: next, events };
}
