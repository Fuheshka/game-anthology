export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 560;
export const GRAVITY = 1320;
export const FLOOR_Y = 475;
export const BALL_R = 30;
export const GOAL_COUNT = 12;
export const ROUND_TIME = 60.0;

// Arena platforms: { x, y, w, h, kind: 'normal' | 'bumper' }
export const PLATFORMS = [
  { x: 180, y: 345, w: 210, h: 16, kind: 'normal' },
  { x: 470, y: 245, w: 170, h: 16, kind: 'bumper' },
  { x: 700, y: 335, w: 220, h: 16, kind: 'normal' },
  { x: 430, y: 385, w: 150, h: 14, kind: 'normal' }
];

export const TARGET_ZONES = [
  { x: 260, y: 295 },
  { x: 555, y: 195 },
  { x: 810, y: 285 },
  { x: 505, y: 335 },
  { x: 340, y: 150 },
  { x: 760, y: 145 },
  { x: 960, y: 390 },
  { x: 620, y: 425 }
];

/**
 * Spawns a floating target or hazard bomb at one of the arena zones.
 * @param {number} id
 * @param {() => number} [rng]
 */
export function createTarget(id, rng = Math.random) {
  const z = TARGET_ZONES[(id + Math.floor(rng() * TARGET_ZONES.length)) % TARGET_ZONES.length];
  return {
    x: z.x + (rng() - 0.5) * 60,
    y: z.y + (rng() - 0.5) * 30,
    baseY: z.y,
    r: 20,
    phase: rng() * Math.PI * 2,
    isBomb: rng() < 0.22
  };
}

/**
 * Creates a fresh state for "Ball & Catapult" co-op game.
 * @param {() => number} [rng]
 */
export function createCatapultState(rng = Math.random) {
  const ball = {
    x: 340,
    y: FLOOR_Y - BALL_R,
    vx: 0,
    vy: 0,
    rot: 0,
    grounded: true,
    jumpCd: 0
  };
  const cat = {
    state: 'riding', // 'riding' | 'flying' | 'recovering'
    x: ball.x,
    y: ball.y - BALL_R - 14,
    vx: 0,
    vy: 0,
    aimAngle: -0.75,
    power: 0.68,
    spin: 0,
    recoverTimer: 0
  };

  return {
    ball,
    cat,
    targets: [createTarget(1, rng), createTarget(2, rng), createTarget(3, rng)],
    timeLeft: ROUND_TIME,
    scoreCount: 0,
    gameState: 'playing', // 'playing' | 'gameover' | 'won'
    failReasonKey: null,
    shakeTimer: 0,
    launchCooldown: 0
  };
}

/**
 * Triggers a ball jump for Player 1 when grounded.
 */
export function triggerBallJump(state) {
  if (state.gameState !== 'playing') {
    return { state, jumped: false };
  }
  if (!state.ball.grounded || state.ball.jumpCd > 0) {
    return { state, jumped: false };
  }

  const nextBall = {
    ...state.ball,
    vy: -560,
    grounded: false,
    jumpCd: 0.22
  };

  return {
    state: {
      ...state,
      ball: nextBall
    },
    jumped: true,
    x: nextBall.x,
    y: nextBall.y + BALL_R
  };
}

/**
 * Fires the cat from the ball catapult for Player 2 when riding.
 */
export function fireCatapult(state) {
  if (state.gameState !== 'playing') {
    return { state, fired: false };
  }
  if (state.cat.state !== 'riding' || state.launchCooldown > 0) {
    return { state, fired: false };
  }

  const { ball, cat } = state;
  const speed = 460 + cat.power * 620;
  const launchX = ball.x + Math.cos(cat.aimAngle) * 18;
  const launchY = ball.y - BALL_R + Math.sin(cat.aimAngle) * 18;
  const vx = ball.vx * 0.55 + Math.cos(cat.aimAngle) * speed;
  const vy = ball.vy * 0.4 + Math.sin(cat.aimAngle) * speed;

  const nextCat = {
    ...cat,
    state: 'flying',
    x: launchX,
    y: launchY,
    vx,
    vy,
    spin: vx >= 0 ? 11 : -11
  };
  const nextBall = {
    ...ball,
    vx: ball.vx - Math.cos(cat.aimAngle) * 140,
    vy: Math.min(ball.vy, -120),
    grounded: false
  };

  return {
    state: {
      ...state,
      ball: nextBall,
      cat: nextCat,
      launchCooldown: 0.25,
      shakeTimer: 0.12
    },
    fired: true,
    x: launchX,
    y: launchY
  };
}

function updateBall(ball, move, dt, platforms, events) {
  const next = { ...ball };
  next.jumpCd = Math.max(0, next.jumpCd - dt);

  const accel = next.grounded ? 1450 : 750;
  next.vx += move * accel * dt;
  if (move === 0) {
    next.vx *= Math.pow(next.grounded ? 0.12 : 0.45, dt);
    if (Math.abs(next.vx) < 4) next.vx = 0;
  }
  next.vx = Math.max(-440, Math.min(440, next.vx));

  next.vy += GRAVITY * dt;
  next.x += next.vx * dt;
  next.y += next.vy * dt;
  next.rot += (next.vx * dt) / BALL_R;

  if (next.x < BALL_R + 24) {
    next.x = BALL_R + 24;
    next.vx = Math.abs(next.vx) * 0.45;
  } else if (next.x > CANVAS_WIDTH - BALL_R - 24) {
    next.x = CANVAS_WIDTH - BALL_R - 24;
    next.vx = -Math.abs(next.vx) * 0.45;
  }

  next.grounded = false;

  if (next.y + BALL_R >= FLOOR_Y) {
    next.y = FLOOR_Y - BALL_R;
    if (next.vy > 360) {
      events.ballLanded = true;
    }
    next.vy = 0;
    next.grounded = true;
  }

  for (const p of platforms) {
    const withinX = next.x + BALL_R * 0.7 > p.x && next.x - BALL_R * 0.7 < p.x + p.w;
    if (withinX && next.vy >= 0) {
      const prevBottom = next.y - next.vy * dt + BALL_R;
      const currBottom = next.y + BALL_R;
      if (prevBottom <= p.y + 12 && currBottom >= p.y) {
        next.y = p.y - BALL_R;
        if (p.kind === 'bumper') {
          next.vy = -740;
          next.grounded = false;
          events.bounces.push({ x: next.x, y: p.y });
        } else {
          next.vy = 0;
          next.grounded = true;
        }
      }
    }
  }

  return next;
}

/**
 * Advances simulation by dt seconds using Player 1 & Player 2 controls.
 * @param {ReturnType<typeof createCatapultState>} state
 * @param {{ ballMove?: number, aimDelta?: number, powerDelta?: number }} [input]
 * @param {number} [dt]
 * @param {() => number} [rng]
 * @param {typeof PLATFORMS} [platforms]
 */
export function stepCatapult(
  state,
  input = {},
  dt = 1 / 60,
  rng = Math.random,
  platforms = PLATFORMS
) {
  const events = {
    ballLanded: false,
    bounces: [],
    wallHits: 0,
    targetHits: [],
    catCatch: null,
    catFloorDrop: null,
    catRecoverJump: false,
    won: false,
    timedOut: false
  };

  let shakeTimer = Math.max(0, state.shakeTimer - dt);

  if (state.gameState !== 'playing') {
    return {
      state: shakeTimer === state.shakeTimer ? state : { ...state, shakeTimer },
      events
    };
  }

  const timeLeftRaw = Math.max(0, state.timeLeft - dt);
  if (timeLeftRaw <= 0) {
    events.timedOut = true;
    return {
      state: {
        ...state,
        timeLeft: 0,
        gameState: 'gameover',
        failReasonKey: 'timeout',
        shakeTimer: 0.35
      },
      events
    };
  }

  const ballMove = Math.max(-1, Math.min(1, input.ballMove ?? 0));
  const aimDelta = Math.max(-1, Math.min(1, input.aimDelta ?? 0));
  const powerDelta = Math.max(-1, Math.min(1, input.powerDelta ?? 0));

  const ball = updateBall(state.ball, ballMove, dt, platforms, events);
  const cat = { ...state.cat };
  const targets = state.targets.map((t) => ({ ...t }));

  let launchCooldown = Math.max(0, state.launchCooldown - dt);
  let scoreCount = state.scoreCount;
  let timeLeft = timeLeftRaw;
  let gameState = state.gameState;

  // Player 2 aiming
  cat.aimAngle = Math.max(-2.75, Math.min(-0.38, cat.aimAngle + aimDelta * 2.1 * dt));
  cat.power = Math.max(0.25, Math.min(1.0, cat.power + powerDelta * 0.85 * dt));

  if (cat.state === 'riding') {
    cat.x = ball.x;
    cat.y = ball.y - BALL_R - 14;
    cat.spin = 0;
  } else if (cat.state === 'flying') {
    cat.vy += GRAVITY * 0.85 * dt;
    cat.x += cat.vx * dt;
    cat.y += cat.vy * dt;
    cat.spin += 12 * dt;

    if (cat.x < 36) {
      cat.x = 36;
      cat.vx = Math.abs(cat.vx) * 0.75;
      events.wallHits += 1;
    } else if (cat.x > CANVAS_WIDTH - 36) {
      cat.x = CANVAS_WIDTH - 36;
      cat.vx = -Math.abs(cat.vx) * 0.75;
      events.wallHits += 1;
    }

    if (cat.y < 36) {
      cat.y = 36;
      cat.vy = Math.abs(cat.vy) * 0.65;
    }

    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      const dist = Math.hypot(cat.x - t.x, cat.y - t.y);
      if (dist < t.r + 18) {
        if (t.isBomb) {
          timeLeft = Math.max(0, timeLeft - 5);
          shakeTimer = 0.25;
          cat.vx = -cat.vx * 0.7;
          cat.vy = -340;
          events.targetHits.push({ x: t.x, y: t.y, isBomb: true, scoreCount });
          targets[i] = createTarget(scoreCount + i + 5, rng);
        } else {
          scoreCount += 1;
          cat.vy = -260;
          cat.vx *= 0.75;
          events.targetHits.push({ x: t.x, y: t.y, isBomb: false, scoreCount });
          targets[i] = createTarget(scoreCount + i + 7, rng);

          if (scoreCount >= GOAL_COUNT) {
            gameState = 'won';
            events.won = true;
            break;
          }
        }
      }
    }

    if (gameState === 'playing') {
      const distToBall = Math.hypot(cat.x - ball.x, cat.y - (ball.y - BALL_R * 0.4));
      if (distToBall < BALL_R + 20 && cat.vy > -80) {
        cat.state = 'riding';
        ball.vy = Math.min(ball.vy, 120);
        events.catCatch = { x: ball.x, y: ball.y - BALL_R };
      } else if (cat.y >= FLOOR_Y - 12) {
        cat.y = FLOOR_Y - 12;
        cat.state = 'recovering';
        cat.recoverTimer = 0.65;
        shakeTimer = 0.14;
        events.catFloorDrop = { x: cat.x, y: FLOOR_Y };
      }
    }
  } else if (cat.state === 'recovering') {
    cat.recoverTimer -= dt;
    const distToBall = Math.hypot(cat.x - ball.x, cat.y - ball.y);
    if (distToBall < BALL_R + 28) {
      cat.state = 'riding';
      events.catCatch = { x: ball.x, y: ball.y - BALL_R };
    } else if (cat.recoverTimer <= 0) {
      cat.state = 'riding';
      events.catRecoverJump = true;
    }
  }

  for (const t of targets) {
    t.phase += 2.4 * dt;
    t.y = t.baseY + Math.sin(t.phase) * 14;
  }

  return {
    state: {
      ball,
      cat,
      targets,
      timeLeft,
      scoreCount,
      gameState,
      failReasonKey: state.failReasonKey,
      shakeTimer,
      launchCooldown
    },
    events
  };
}
