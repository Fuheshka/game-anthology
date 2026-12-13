export const ARENA_W = 960;
export const ARENA_H = 540;
export const GOAL_HEIGHT = 200;
export const GOAL_DEPTH = 26;
export const CORNER_CHAMFER = 68;
export const GOAL_POST_R = 7;
export const MAX_BALL_SPEED = 1380;
export const SUBSTEPS = 3;
export const POWERUP_TYPES = ['turbo', 'giant', 'magnet', 'nova'];

const BASE_PLAYER_R = 22;
const BASE_PLAYER_SPEED = 295;
const BASE_DASH_POWER = 690;
const BASE_DASH_COOLDOWN = 0.82;
const BALL_RADIUS = 13;
const SQRT1_2 = Math.SQRT1_2;

export function getGoalBounds() {
  const top = ARENA_H / 2 - GOAL_HEIGHT / 2;
  const bottom = ARENA_H / 2 + GOAL_HEIGHT / 2;
  return { top, bottom };
}

export function getGoalPosts() {
  const { top, bottom } = getGoalBounds();
  return [
    { x: 0, y: top, r: GOAL_POST_R },
    { x: 0, y: bottom, r: GOAL_POST_R },
    { x: ARENA_W, y: top, r: GOAL_POST_R },
    { x: ARENA_W, y: bottom, r: GOAL_POST_R }
  ];
}

export function applyRadialDeadzone(x, y, deadzone = 0.18) {
  const rawX = Number.isFinite(x) ? x : 0;
  const rawY = Number.isFinite(y) ? y : 0;
  const mag = Math.hypot(rawX, rawY);
  if (mag <= deadzone || mag < 1e-6) {
    return { mx: 0, my: 0 };
  }
  const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
  const inv = scaled / mag;
  return {
    mx: rawX * inv,
    my: rawY * inv
  };
}

function normalizeInput(input) {
  let mx = Number.isFinite(input?.mx) ? input.mx : 0;
  let my = Number.isFinite(input?.my) ? input.my : 0;
  const len = Math.hypot(mx, my);
  if (len > 1) {
    mx /= len;
    my /= len;
  }
  return {
    mx,
    my,
    dash: Boolean(input?.dash)
  };
}

function defaultSlotsForMode(mode) {
  if (mode === 'teams') return ['human', 'auto', 'auto', 'bot'];
  if (mode === 'duel') return ['human', 'auto'];
  return ['human', 'auto', 'auto'];
}

function getPlayerTemplates(mode) {
  if (mode === 'teams') {
    return [
      { id: 0, name: 'P1', color: '#ff5d5d', team: 0, spawnX: 165, spawnY: ARENA_H * 0.34, angle: 0 },
      { id: 1, name: 'P2', color: '#5aa2ff', team: 1, spawnX: ARENA_W - 165, spawnY: ARENA_H * 0.34, angle: Math.PI },
      { id: 2, name: 'P3', color: '#ff9248', team: 0, spawnX: 165, spawnY: ARENA_H * 0.66, angle: 0 },
      { id: 3, name: 'P4', color: '#38bdf8', team: 1, spawnX: ARENA_W - 165, spawnY: ARENA_H * 0.66, angle: Math.PI }
    ];
  }
  if (mode === 'duel') {
    return [
      { id: 0, name: 'P1', color: '#ff5d5d', team: 0, spawnX: 170, spawnY: ARENA_H / 2, angle: 0 },
      { id: 1, name: 'P2', color: '#5aa2ff', team: 1, spawnX: ARENA_W - 170, spawnY: ARENA_H / 2, angle: Math.PI }
    ];
  }
  return [
    { id: 0, name: 'P1', color: '#ff5d5d', team: 0, spawnX: 165, spawnY: ARENA_H / 2, angle: 0 },
    { id: 1, name: 'P2', color: '#5aa2ff', team: 1, spawnX: ARENA_W - 165, spawnY: ARENA_H / 2, angle: Math.PI },
    { id: 2, name: 'P3', color: '#57e389', team: 2, spawnX: ARENA_W / 2, spawnY: ARENA_H - 108, angle: -Math.PI / 2 }
  ];
}

function createBoostPads() {
  return [
    { id: 0, x: 165, y: 100, r: 16, active: true, cooldown: 0, respawnTime: 6.0 },
    { id: 1, x: ARENA_W - 165, y: 100, r: 16, active: true, cooldown: 0, respawnTime: 6.0 },
    { id: 2, x: 165, y: ARENA_H - 100, r: 16, active: true, cooldown: 0, respawnTime: 6.0 },
    { id: 3, x: ARENA_W - 165, y: ARENA_H - 100, r: 16, active: true, cooldown: 0, respawnTime: 6.0 }
  ];
}

export function createMatchState(userConfig = {}) {
  const mode = ['ffa', 'teams', 'duel'].includes(userConfig.mode) ? userConfig.mode : 'ffa';
  const targetScore = Number.isFinite(userConfig.targetScore) && userConfig.targetScore >= 0 ? userConfig.targetScore : 5;
  const matchDuration = Number.isFinite(userConfig.matchDuration) && userConfig.matchDuration >= 0 ? userConfig.matchDuration : 120;
  const powerupsEnabled = userConfig.powerupsEnabled !== undefined ? Boolean(userConfig.powerupsEnabled) : true;
  const botDifficulty = userConfig.botDifficulty === 'pro' ? 'pro' : 'normal';
  const templates = getPlayerTemplates(mode);
  const defaultSlots = defaultSlotsForMode(mode);
  const rawSlots = Array.isArray(userConfig.slots) ? userConfig.slots : defaultSlots;

  const players = templates.map((tpl, idx) => {
    const slotMode = ['human', 'auto', 'bot'].includes(rawSlots[idx]) ? rawSlots[idx] : defaultSlots[idx];
    return {
      id: tpl.id,
      name: tpl.name,
      color: tpl.color,
      team: tpl.team,
      slotMode,
      humanActive: slotMode === 'human',
      spawnX: tpl.spawnX,
      spawnY: tpl.spawnY,
      spawnAngle: tpl.angle,
      x: tpl.spawnX,
      y: tpl.spawnY,
      vx: 0,
      vy: 0,
      angle: tpl.angle,
      baseR: BASE_PLAYER_R,
      r: BASE_PLAYER_R,
      speed: BASE_PLAYER_SPEED,
      dashPower: BASE_DASH_POWER,
      dashCooldown: 0,
      dashCooldownMax: BASE_DASH_COOLDOWN,
      dashPrevPressed: false,
      dashActiveTimer: 0,
      ballHitCooldown: 0,
      powerup: null,
      stats: {
        goals: 0,
        ownGoals: 0,
        powerShots: 0,
        saves: 0
      }
    };
  });

  const scores = mode === 'ffa' ? players.map(() => 0) : [0, 0];

  const state = {
    config: {
      mode,
      targetScore,
      matchDuration,
      powerupsEnabled,
      botDifficulty,
      slots: players.map((p) => p.slotMode)
    },
    phase: 'countdown',
    countdown: 1.8,
    timeLeft: matchDuration,
    isOvertime: false,
    goalTimer: 0,
    lastGoal: null,
    winner: null,
    scores,
    players,
    ball: {
      x: ARENA_W / 2,
      y: ARENA_H / 2,
      r: BALL_RADIUS,
      vx: 0,
      vy: 0,
      angle: 0,
      spin: 0,
      lastTouch: -1,
      lastTouchTeam: -1,
      powerTimer: 0,
      visible: true,
      squash: 0,
      squashAngle: 0
    },
    boostPads: createBoostPads(),
    fieldPowerup: null,
    powerupSpawnTimer: 6.5,
    powerupCycleIndex: 0,
    events: []
  };

  resetKickoff(state, 1.8);
  return state;
}

export function resetKickoff(state, countdownSeconds = 1.1) {
  state.ball.x = ARENA_W / 2;
  state.ball.y = ARENA_H / 2;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.spin = 0;
  state.ball.lastTouch = -1;
  state.ball.lastTouchTeam = -1;
  state.ball.powerTimer = 0;
  state.ball.visible = true;
  state.ball.squash = 0;

  for (const player of state.players) {
    player.x = player.spawnX;
    player.y = player.spawnY;
    player.vx = 0;
    player.vy = 0;
    player.angle = player.spawnAngle;
    player.dashCooldown = 0;
    player.dashActiveTimer = 0;
    player.ballHitCooldown = 0;
    player.dashPrevPressed = false;
    player.powerup = null;
    player.r = player.baseR;
  }

  state.phase = countdownSeconds > 0 ? 'countdown' : (state.isOvertime ? 'overtime' : 'playing');
  state.countdown = Math.max(0, countdownSeconds);
}

function clampCircleInsideChamferedArena(entity, restitution, emitWallBounce, state) {
  let bounced = false;
  let maxImpact = 0;
  const r = entity.r;
  const { top: goalTop, bottom: goalBottom } = getGoalBounds();
  const isBall = entity === state.ball;
  const inGoalMouth = isBall && entity.y > goalTop + 2 && entity.y < goalBottom - 2;

  if (entity.y < r) {
    maxImpact = Math.max(maxImpact, Math.abs(entity.vy));
    entity.y = r;
    entity.vy = Math.abs(entity.vy) * restitution;
    bounced = true;
  } else if (entity.y > ARENA_H - r) {
    maxImpact = Math.max(maxImpact, Math.abs(entity.vy));
    entity.y = ARENA_H - r;
    entity.vy = -Math.abs(entity.vy) * restitution;
    bounced = true;
  }

  if (!inGoalMouth) {
    if (entity.x < r) {
      maxImpact = Math.max(maxImpact, Math.abs(entity.vx));
      entity.x = r;
      entity.vx = Math.abs(entity.vx) * restitution;
      bounced = true;
    } else if (entity.x > ARENA_W - r) {
      maxImpact = Math.max(maxImpact, Math.abs(entity.vx));
      entity.x = ARENA_W - r;
      entity.vx = -Math.abs(entity.vx) * restitution;
      bounced = true;
    }
  }

  // Four 45-degree chamfered corners keep the ball flowing instead of trapped
  const corners = [
    { nx: SQRT1_2, ny: SQRT1_2, px: CORNER_CHAMFER, py: 0 },
    { nx: -SQRT1_2, ny: SQRT1_2, px: ARENA_W - CORNER_CHAMFER, py: 0 },
    { nx: SQRT1_2, ny: -SQRT1_2, px: CORNER_CHAMFER, py: ARENA_H },
    { nx: -SQRT1_2, ny: -SQRT1_2, px: ARENA_W - CORNER_CHAMFER, py: ARENA_H }
  ];

  for (const c of corners) {
    const signedDist = (entity.x - c.px) * c.nx + (entity.y - c.py) * c.ny;
    if (signedDist < r) {
      const push = r - signedDist;
      entity.x += c.nx * push;
      entity.y += c.ny * push;
      const vn = entity.vx * c.nx + entity.vy * c.ny;
      if (vn < 0) {
        maxImpact = Math.max(maxImpact, -vn);
        entity.vx -= (1 + restitution) * vn * c.nx;
        entity.vy -= (1 + restitution) * vn * c.ny;
        bounced = true;
      }
    }
  }

  if (emitWallBounce && bounced && maxImpact > 95) {
    state.events.push({
      type: 'wall_bounce',
      x: entity.x,
      y: entity.y,
      intensity: Math.min(1, maxImpact / 900)
    });
  }
}

function resolveGoalpostCollisions(state) {
  const ball = state.ball;
  if (!ball.visible) return;
  const posts = getGoalPosts();
  for (const post of posts) {
    const dx = ball.x - post.x;
    const dy = ball.y - post.y;
    const dist = Math.hypot(dx, dy);
    const minDist = ball.r + post.r;
    if (dist < minDist) {
      const nx = dist > 1e-5 ? dx / dist : (post.x === 0 ? 1 : -1);
      const ny = dist > 1e-5 ? dy / dist : 0;
      ball.x = post.x + nx * minDist;
      ball.y = post.y + ny * minDist;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= 1.92 * vn * nx;
        ball.vy -= 1.92 * vn * ny;
        ball.squash = 0.25;
        ball.squashAngle = Math.atan2(ny, nx);
        state.events.push({
          type: 'post_hit',
          x: post.x,
          y: post.y,
          intensity: Math.min(1, Math.abs(vn) / 800)
        });
      }
    }
  }
}

function capBallSpeed(ball, maxSpeed = MAX_BALL_SPEED) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > maxSpeed) {
    const scale = maxSpeed / speed;
    ball.vx *= scale;
    ball.vy *= scale;
  }
}

export function computeBotInput(state, player) {
  const ball = state.ball;
  const isPro = state.config.botDifficulty === 'pro';
  const mode = state.config.mode;

  const leadTime = isPro ? 0.24 : 0.16;
  const bx = Math.max(40, Math.min(ARENA_W - 40, ball.x + ball.vx * leadTime));
  const by = Math.max(40, Math.min(ARENA_H - 40, ball.y + ball.vy * leadTime));

  let targetX = bx;
  let targetY = by;

  if (mode === 'teams' || mode === 'duel') {
    const attackGoalX = player.team === 0 ? ARENA_W : 0;
    const ownGoalX = player.team === 0 ? 0 : ARENA_W;

    // Stand behind the ball relative to opponent goal to line up shots
    const toGoalX = attackGoalX - bx;
    const toGoalY = ARENA_H / 2 - by;
    const toGoalLen = Math.hypot(toGoalX, toGoalY) || 1;
    const dirX = toGoalX / toGoalLen;
    const dirY = toGoalY / toGoalLen;

    const ballThreateningOwnGoal =
      (player.team === 0 && bx < ARENA_W * 0.34 && ball.vx < -40) ||
      (player.team === 1 && bx > ARENA_W * 0.66 && ball.vx > 40);

    if (ballThreateningOwnGoal) {
      // Intercept between ball and own goal
      targetX = (bx + ownGoalX) * 0.5;
      targetY = by;
    } else {
      const playerBehindBall =
        (player.team === 0 && player.x < bx - 10) ||
        (player.team === 1 && player.x > bx + 10);

      if (playerBehindBall) {
        targetX = bx + dirX * 14;
        targetY = by + dirY * 14;
      } else {
        targetX = bx - dirX * 42;
        targetY = by - dirY * 42;
      }
    }
  } else {
    // FFA: pick nearer goal and strike from behind the ball toward it
    const targetGoalX = bx < ARENA_W / 2 ? 0 : ARENA_W;
    const toGoalX = targetGoalX - bx;
    const toGoalY = ARENA_H / 2 - by;
    const len = Math.hypot(toGoalX, toGoalY) || 1;
    const dirX = toGoalX / len;
    const dirY = toGoalY / len;

    const distToBall = Math.hypot(bx - player.x, by - player.y);
    if (distToBall < 90) {
      targetX = bx + dirX * 12;
      targetY = by + dirY * 12;
    } else {
      targetX = bx - dirX * 36;
      targetY = by - dirY * 36;
    }
  }

  // Opportunistic powerup grab when closer than ball
  if (state.fieldPowerup && !player.powerup) {
    const distPowerup = Math.hypot(state.fieldPowerup.x - player.x, state.fieldPowerup.y - player.y);
    const distBall = Math.hypot(bx - player.x, by - player.y);
    if (distPowerup < 150 && distPowerup < distBall * 0.85) {
      targetX = state.fieldPowerup.x;
      targetY = state.fieldPowerup.y;
    }
  }

  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const dist = Math.hypot(dx, dy);

  let mx = dist > 4 ? dx / dist : 0;
  let my = dist > 4 ? dy / dist : 0;

  // Slightly damped speed on normal difficulty
  if (!isPro) {
    mx *= 0.92;
    my *= 0.92;
  }

  const distBallNow = Math.hypot(ball.x - player.x, ball.y - player.y);
  const toBallX = (ball.x - player.x) / (distBallNow || 1);
  const toBallY = (ball.y - player.y) / (distBallNow || 1);
  const dashRange = isPro ? 115 : 85;
  const alignment = mx * toBallX + my * toBallY;
  const dash =
    player.dashCooldown <= 0 &&
    !player.dashPrevPressed &&
    distBallNow < dashRange &&
    alignment > 0.72;

  return normalizeInput({ mx, my, dash });
}

function applyPowerupEffect(state, player, type) {
  player.powerup = {
    type,
    timer: type === 'nova' ? 8.0 : 7.0
  };
  player.r = type === 'giant' ? player.baseR * 1.48 : player.baseR;
  state.events.push({
    type: 'powerup_pickup',
    playerId: player.id,
    powerupType: type,
    x: player.x,
    y: player.y
  });
}

function triggerNovaBlast(state, player) {
  player.powerup = null;
  player.r = player.baseR;

  const blastRadius = 210;
  const ball = state.ball;
  if (ball.visible) {
    const dx = ball.x - player.x;
    const dy = ball.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < blastRadius) {
      const nx = dist > 1e-4 ? dx / dist : Math.cos(player.angle);
      const ny = dist > 1e-4 ? dy / dist : Math.sin(player.angle);
      const force = 880 * (1 - dist / (blastRadius * 1.4));
      ball.vx += nx * force;
      ball.vy += ny * force;
      capBallSpeed(ball);
      ball.lastTouch = player.id;
      ball.lastTouchTeam = player.team;
      ball.powerTimer = Math.max(ball.powerTimer, 0.7);
    }
  }

  for (const other of state.players) {
    if (other.id === player.id) continue;
    const dx = other.x - player.x;
    const dy = other.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < blastRadius) {
      const nx = dist > 1e-4 ? dx / dist : 1;
      const ny = dist > 1e-4 ? dy / dist : 0;
      const push = 560 * (1 - dist / (blastRadius * 1.3));
      other.vx += nx * push;
      other.vy += ny * push;
    }
  }

  state.events.push({
    type: 'nova_blast',
    playerId: player.id,
    x: player.x,
    y: player.y,
    color: player.color
  });
}

function resolvePlayerInput(state, player, humanInputs) {
  const rawHuman = humanInputs[player.id];
  const hasHumanInput =
    rawHuman &&
    (Math.abs(rawHuman.mx || 0) > 0.01 || Math.abs(rawHuman.my || 0) > 0.01 || Boolean(rawHuman.dash));

  if (player.slotMode === 'auto' && hasHumanInput && !player.humanActive) {
    player.humanActive = true;
    state.events.push({ type: 'player_takeover', playerId: player.id });
  }

  if (player.slotMode === 'human' || (player.slotMode === 'auto' && player.humanActive)) {
    return normalizeInput(rawHuman);
  }
  return computeBotInput(state, player);
}

function stepPlayer(state, player, input, dt) {
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.dashActiveTimer = Math.max(0, player.dashActiveTimer - dt);
  player.ballHitCooldown = Math.max(0, player.ballHitCooldown - dt);

  if (player.powerup) {
    player.powerup.timer -= dt;
    if (player.powerup.timer <= 0) {
      player.powerup = null;
      player.r = player.baseR;
    }
  }

  const speedMult = player.powerup?.type === 'turbo' ? 1.38 : 1;
  const targetVx = input.mx * player.speed * speedMult;
  const targetVy = input.my * player.speed * speedMult;

  const smoothing = 1 - Math.exp(-11 * dt);
  player.vx += (targetVx - player.vx) * smoothing;
  player.vy += (targetVy - player.vy) * smoothing;

  if (Math.hypot(input.mx, input.my) > 0.12) {
    player.angle = Math.atan2(input.my, input.mx);
  } else if (Math.hypot(player.vx, player.vy) > 35) {
    player.angle = Math.atan2(player.vy, player.vx);
  }

  const dashEdge = input.dash && !player.dashPrevPressed;
  player.dashPrevPressed = input.dash;

  if (dashEdge && player.dashCooldown <= 0) {
    let dx = input.mx;
    let dy = input.my;
    let len = Math.hypot(dx, dy);

    if (len < 0.05) {
      dx = Math.cos(player.angle);
      dy = Math.sin(player.angle);
      len = 1;
    }

    const dashBoost = player.powerup?.type === 'turbo' ? 1.2 : 1;
    player.vx += (dx / len) * player.dashPower * dashBoost;
    player.vy += (dy / len) * player.dashPower * dashBoost;
    player.dashCooldown = player.powerup?.type === 'turbo' ? player.dashCooldownMax * 0.55 : player.dashCooldownMax;
    player.dashActiveTimer = 0.22;

    state.events.push({
      type: 'dash',
      playerId: player.id,
      x: player.x,
      y: player.y,
      angle: Math.atan2(dy, dx),
      color: player.color
    });

    if (player.powerup?.type === 'nova') {
      triggerNovaBlast(state, player);
    }
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  clampCircleInsideChamferedArena(player, 0.12, false, state);
}

function resolvePlayerCollisions(state) {
  const players = state.players;
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.r + b.r;

      if (dist < minDist) {
        const nx = dist > 1e-5 ? dx / dist : 1;
        const ny = dist > 1e-5 ? dy / dist : 0;
        const overlap = (minDist - dist) * 0.5;

        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const relVel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (relVel < 0) {
          const impulse = -relVel * 0.48;
          a.vx -= nx * impulse;
          a.vy -= ny * impulse;
          b.vx += nx * impulse;
          b.vy += ny * impulse;
        }
      }
    }
  }
}

function handleBallPlayerCollision(state, player) {
  const ball = state.ball;
  if (!ball.visible) return;

  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  const dist = Math.hypot(dx, dy);
  const minDist = ball.r + player.r;

  if (dist >= minDist) return;

  const nx = dist > 1e-5 ? dx / dist : Math.cos(player.angle);
  const ny = dist > 1e-5 ? dy / dist : Math.sin(player.angle);

  // Separate ball from player cleanly
  ball.x = player.x + nx * minDist;
  ball.y = player.y + ny * minDist;

  // Keep ball inside arena; if wall pushed ball back, nudge player away to avoid sandwich jitter
  clampCircleInsideChamferedArena(ball, 0.5, false, state);
  const postDx = ball.x - player.x;
  const postDy = ball.y - player.y;
  const postDist = Math.hypot(postDx, postDy);
  if (postDist < minDist) {
    const pnx = postDist > 1e-5 ? postDx / postDist : nx;
    const pny = postDist > 1e-5 ? postDy / postDist : ny;
    player.x = ball.x - pnx * minDist;
    player.y = ball.y - pny * minDist;
    clampCircleInsideChamferedArena(player, 0.1, false, state);
  }

  const relVx = ball.vx - player.vx;
  const relVy = ball.vy - player.vy;
  const velAlongNormal = relVx * nx + relVy * ny;

  if (velAlongNormal >= 0 || player.ballHitCooldown > 0) {
    return;
  }

  player.ballHitCooldown = 0.09;
  const isPowerShot = player.dashActiveTimer > 0;
  if (isPowerShot) {
    player.dashActiveTimer = 0;
  }

  const restitution = isPowerShot ? 1.55 : 1.38;
  ball.vx -= restitution * velAlongNormal * nx;
  ball.vy -= restitution * velAlongNormal * ny;

  const impulseFactor = isPowerShot ? 0.30 : 0.18;
  ball.vx += player.vx * impulseFactor;
  ball.vy += player.vy * impulseFactor;

  if (isPowerShot) {
    ball.vx += nx * 190;
    ball.vy += ny * 190;
    ball.powerTimer = 0.85;
    player.stats.powerShots++;
    state.events.push({
      type: 'power_shot',
      playerId: player.id,
      x: ball.x,
      y: ball.y,
      color: player.color
    });
  } else {
    state.events.push({
      type: 'ball_hit',
      playerId: player.id,
      x: ball.x,
      y: ball.y,
      intensity: Math.min(1, Math.hypot(ball.vx, ball.vy) / 850)
    });
  }

  // Detect save in team/duel modes when defender clears an incoming fast shot near own goal
  if (state.config.mode !== 'ffa') {
    const nearOwnGoal =
      (player.team === 0 && ball.x < 175 && relVx < -260) ||
      (player.team === 1 && ball.x > ARENA_W - 175 && relVx > 260);
    const clearedAway =
      (player.team === 0 && ball.vx > 180) ||
      (player.team === 1 && ball.vx < -180);
    if (nearOwnGoal && clearedAway) {
      player.stats.saves++;
      state.events.push({
        type: 'save',
        playerId: player.id,
        x: ball.x,
        y: ball.y,
        color: player.color
      });
    }
  }

  capBallSpeed(ball);

  ball.spin = (ball.vx * -ny + ball.vy * nx) * 0.014;
  ball.squash = isPowerShot ? 0.35 : 0.2;
  ball.squashAngle = Math.atan2(ny, nx);
  ball.lastTouch = player.id;
  ball.lastTouchTeam = player.team;
}

function handleGoalScored(state, side) {
  const ball = state.ball;
  const scorerId = ball.lastTouch;
  const scorer = scorerId >= 0 ? state.players[scorerId] : null;
  const mode = state.config.mode;

  let scoringTeam = -1;
  let ownGoal = false;

  if (mode === 'ffa') {
    if (scorer) {
      state.scores[scorer.id]++;
      scorer.stats.goals++;
    }
  } else {
    // side === 'left' means left goal (team 0's net) was breached -> team 1 scores
    scoringTeam = side === 'left' ? 1 : 0;
    state.scores[scoringTeam]++;
    if (scorer) {
      if (scorer.team === scoringTeam) {
        scorer.stats.goals++;
      } else {
        ownGoal = true;
        scorer.stats.ownGoals++;
      }
    }
  }

  const goalX = side === 'left' ? 0 : ARENA_W;
  const goalY = ball.y;

  // Radial goal explosion pushes players back dramatically
  for (const player of state.players) {
    const dx = player.x - goalX;
    const dy = player.y - goalY;
    const dist = Math.max(40, Math.hypot(dx, dy));
    const push = Math.min(720, 120000 / (dist + 80));
    player.vx += (dx / dist) * push;
    player.vy += (dy / dist) * push;
  }

  ball.visible = false;
  ball.vx = 0;
  ball.vy = 0;
  ball.powerTimer = 0;

  const goalInfo = {
    side,
    scorerId,
    scorerName: scorer ? scorer.name : null,
    scorerColor: scorer ? scorer.color : '#ffd75e',
    scoringTeam,
    ownGoal,
    x: goalX,
    y: goalY
  };

  state.lastGoal = goalInfo;
  state.events.push({ type: 'goal', ...goalInfo });

  // Win check: overtime golden goal or target score reached (0 = endless)
  let winner = null;
  if (state.isOvertime) {
    winner = mode === 'ffa' ? scorerId : scoringTeam;
  } else if (state.config.targetScore > 0) {
    const idx = state.scores.findIndex((s) => s >= state.config.targetScore);
    if (idx >= 0) winner = idx;
  }

  if (winner !== null) {
    state.winner = winner;
    state.phase = 'finished';
    state.events.push({ type: 'match_end', winner });
  } else {
    state.phase = 'goal';
    state.goalTimer = 1.65;
  }
}

function stepPickups(state, dt) {
  for (const pad of state.boostPads) {
    if (!pad.active) {
      pad.cooldown -= dt;
      if (pad.cooldown <= 0) {
        pad.active = true;
        pad.cooldown = 0;
      }
    }
    if (pad.active) {
      for (const player of state.players) {
        const dist = Math.hypot(player.x - pad.x, player.y - pad.y);
        if (dist < player.r + pad.r) {
          pad.active = false;
          pad.cooldown = pad.respawnTime;
          player.dashCooldown = 0;
          const speed = Math.hypot(player.vx, player.vy);
          if (speed > 10) {
            player.vx += (player.vx / speed) * 210;
            player.vy += (player.vy / speed) * 210;
          }
          state.events.push({
            type: 'boost_pad',
            playerId: player.id,
            x: pad.x,
            y: pad.y
          });
          break;
        }
      }
    }
  }

  if (!state.config.powerupsEnabled) return;

  if (!state.fieldPowerup) {
    state.powerupSpawnTimer -= dt;
    if (state.powerupSpawnTimer <= 0) {
      const type = POWERUP_TYPES[state.powerupCycleIndex % POWERUP_TYPES.length];
      state.powerupCycleIndex++;
      const alt = state.powerupCycleIndex % 2 === 0 ? -1 : 1;
      state.fieldPowerup = {
        type,
        x: ARENA_W / 2,
        y: ARENA_H / 2 + alt * 125,
        r: 17,
        pulse: 0
      };
      state.powerupSpawnTimer = 10.5;
    }
  } else {
    state.fieldPowerup.pulse += dt * 4;
    for (const player of state.players) {
      const dist = Math.hypot(player.x - state.fieldPowerup.x, player.y - state.fieldPowerup.y);
      if (dist < player.r + state.fieldPowerup.r) {
        const chosenType = state.fieldPowerup.type;
        state.fieldPowerup = null;
        applyPowerupEffect(state, player, chosenType);
        break;
      }
    }
  }
}

function stepBall(state, dt) {
  const ball = state.ball;
  if (!ball.visible) return null;

  // Magnet attraction from active magnet power-up holders
  for (const player of state.players) {
    if (player.powerup?.type === 'magnet') {
      const dx = player.x - ball.x;
      const dy = player.y - ball.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist < 240) {
        const pull = 780 * (1 - dist / 240) * dt;
        ball.vx += (dx / dist) * pull;
        ball.vy += (dy / dist) * pull;
      }
    }
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  const drag = Math.exp(-0.32 * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  ball.angle += ball.spin * dt;
  ball.spin *= Math.exp(-1.5 * dt);

  if (ball.powerTimer > 0) {
    ball.powerTimer = Math.max(0, ball.powerTimer - dt);
  }
  if (ball.squash > 0) {
    ball.squash = Math.max(0, ball.squash - dt * 2.4);
  }

  const { top: goalTop, bottom: goalBottom } = getGoalBounds();

  const isOwnGoalAttempt = (side) => {
    if (ball.lastTouch < 0) return false;
    if (state.config.mode === 'ffa') {
      return (side === 'left' && ball.lastTouch === 0) || (side === 'right' && ball.lastTouch === 1);
    }
    const defendingTeam = side === 'left' ? 0 : 1;
    return ball.lastTouchTeam === defendingTeam;
  };

  if (ball.x <= ball.r + 2 && ball.y > goalTop && ball.y < goalBottom) {
    if (isOwnGoalAttempt('left')) {
      ball.x = ball.r + 3;
      ball.vx = Math.max(220, Math.abs(ball.vx) * 0.85);
      ball.squash = 0.22;
      ball.squashAngle = 0;
      state.events.push({ type: 'own_goal_blocked', side: 'left', x: ball.x, y: ball.y });
      return null;
    }
    return 'left';
  }
  if (ball.x >= ARENA_W - ball.r - 2 && ball.y > goalTop && ball.y < goalBottom) {
    if (isOwnGoalAttempt('right')) {
      ball.x = ARENA_W - ball.r - 3;
      ball.vx = -Math.max(220, Math.abs(ball.vx) * 0.85);
      ball.squash = 0.22;
      ball.squashAngle = Math.PI;
      state.events.push({ type: 'own_goal_blocked', side: 'right', x: ball.x, y: ball.y });
      return null;
    }
    return 'right';
  }

  clampCircleInsideChamferedArena(ball, 0.96, true, state);
  resolveGoalpostCollisions(state);
  capBallSpeed(ball);

  return null;
}

function resolveWinnerByScore(state) {
  const maxScore = Math.max(...state.scores);
  const leaders = [];
  for (let i = 0; i < state.scores.length; i++) {
    if (state.scores[i] === maxScore) leaders.push(i);
  }
  return leaders.length === 1 ? leaders[0] : null;
}

export function stepMatch(state, rawDt, humanInputs = {}) {
  state.events = [];
  const dt = Math.min(0.05, Math.max(0, Number.isFinite(rawDt) ? rawDt : 0));
  if (dt === 0 || state.phase === 'finished') return state.events;

  if (state.phase === 'countdown') {
    const prevCeil = Math.ceil(state.countdown);
    state.countdown -= dt;
    const nextCeil = Math.ceil(state.countdown);
    if (prevCeil !== nextCeil && nextCeil > 0) {
      state.events.push({ type: 'countdown_tick', value: nextCeil });
    }
    if (state.countdown <= 0) {
      state.countdown = 0;
      state.phase = state.isOvertime ? 'overtime' : 'playing';
      state.events.push({ type: 'kickoff_go' });
    }
    return state.events;
  }

  if (state.phase === 'goal') {
    state.goalTimer -= dt;
    // Slow-motion player drift during goal celebration
    const slowDt = dt * 0.45;
    for (const player of state.players) {
      player.vx *= Math.exp(-3.2 * slowDt);
      player.vy *= Math.exp(-3.2 * slowDt);
      player.x += player.vx * slowDt;
      player.y += player.vy * slowDt;
      clampCircleInsideChamferedArena(player, 0.2, false, state);
    }
    if (state.goalTimer <= 0) {
      resetKickoff(state, 1.1);
    }
    return state.events;
  }

  // Playing or Overtime
  if (state.config.matchDuration > 0 && !state.isOvertime) {
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) {
      const clearWinner = resolveWinnerByScore(state);
      if (clearWinner !== null) {
        state.winner = clearWinner;
        state.phase = 'finished';
        state.events.push({ type: 'match_end', winner: clearWinner });
        return state.events;
      }
      state.isOvertime = true;
      state.phase = 'overtime';
      state.events.push({ type: 'overtime' });
      resetKickoff(state, 1.5);
      return state.events;
    }
  }

  stepPickups(state, dt);

  const subDt = dt / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s++) {
    for (const player of state.players) {
      const input = resolvePlayerInput(state, player, humanInputs);
      stepPlayer(state, player, input, subDt);
    }

    resolvePlayerCollisions(state);

    const goalSide = stepBall(state, subDt);
    if (goalSide) {
      handleGoalScored(state, goalSide);
      break;
    }

    for (const player of state.players) {
      handleBallPlayerCollision(state, player);
    }
  }

  return state.events;
}
