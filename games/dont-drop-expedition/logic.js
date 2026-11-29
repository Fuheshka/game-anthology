import { FINISH_X, STAGE_LEN, TOTAL_STAGES, buildExpeditionWorld } from './levels.js';

export const CANVAS_WIDTH = 1120;
export const CANVAS_HEIGHT = 560;
export const GRAVITY = 1520;
export const MAX_PLAYER_DIST = 250;
export const START_AVG_X = 150;

function createPlayer(x, y, color, accent) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    r: 20,
    grounded: false,
    groundType: 'solid',
    color,
    accent,
    jumpCooldown: 0,
    balanceCooldown: 0,
    balanceFlash: 0
  };
}

function resetWorldPlatforms(platforms) {
  for (const pl of platforms) {
    pl.broken = false;
    pl.crumbleTimer = 0;
    pl.respawnTimer = 0;
    pl.x = pl.baseX;
    pl.y = pl.baseY;
    pl.dx = 0;
    pl.dy = 0;
  }
}

function spawnStateAtCheckpoint(world, cp, hpValue, prevStats = {}) {
  resetWorldPlatforms(world.platforms);
  return {
    world,
    activeCheckpoint: cp,
    p1: createPlayer(cp.x - 45, cp.y - 20, '#60a5fa', '#2563eb'),
    p2: createPlayer(cp.x + 65, cp.y - 20, '#f472b6', '#db2777'),
    cargo: {
      u: 0,
      vu: 0,
      hop: 0,
      vhop: 0,
      hp: hpValue,
      hitCooldown: 0,
      fishX: 0,
      fishVx: 24
    },
    cameraX: Math.max(0, Math.min(FINISH_X + 480 - CANVAS_WIDTH, cp.x - CANVAS_WIDTH * 0.25)),
    gameState: 'playing',
    reasonKey: '',
    shakeTime: 0,
    waterSlosh: 0,
    elapsedTime: prevStats.elapsedTime ?? 0,
    collectedCoins: prevStats.collectedCoins ?? 0,
    worldTime: prevStats.worldTime ?? 0,
    bannerKey: prevStats.bannerKey ?? 'start',
    bannerStageLabel: prevStats.bannerStageLabel ?? cp.label,
    bannerValue: prevStats.bannerValue ?? 0,
    bannerTimer: 2.6
  };
}

export function createExpeditionState() {
  const world = buildExpeditionWorld();
  return spawnStateAtCheckpoint(world, world.checkpoints[0], 100, {
    elapsedTime: 0,
    collectedCoins: 0,
    worldTime: 0,
    bannerKey: 'start'
  });
}

export function restoreCheckpoint(state) {
  if (!state?.activeCheckpoint) return state;
  const healedHp = Math.max(65, state.cargo ? state.cargo.hp : 100);
  return spawnStateAtCheckpoint(state.world, state.activeCheckpoint, healedHp, {
    elapsedTime: state.elapsedTime,
    collectedCoins: state.collectedCoins,
    worldTime: state.worldTime,
    bannerKey: 'restored',
    bannerStageLabel: state.activeCheckpoint.label
  });
}

export function getCurrentStageNumber(state) {
  const avgX = Math.max(0, (state.p1.x + state.p2.x) * 0.5 - START_AVG_X);
  return Math.max(1, Math.min(TOTAL_STAGES, Math.floor(avgX / STAGE_LEN) + 1));
}

export function getDistanceProgress(state) {
  if (state.gameState === 'won') return FINISH_X;
  const avgX = (state.p1.x + state.p2.x) * 0.5 - START_AVG_X;
  return Math.max(0, Math.min(FINISH_X, Math.round(avgX)));
}

/**
 * Returns plank endpoints ordered left-to-right so the plank and aquarium
 * never invert upside-down if players cross horizontally.
 */
export function getPlankPoints(p1, p2) {
  const leftFirst = p1.x <= p2.x;
  const leftPlayer = leftFirst ? p1 : p2;
  const rightPlayer = leftFirst ? p2 : p1;
  return {
    a: { x: leftPlayer.x, y: leftPlayer.y - 10 },
    b: { x: rightPlayer.x, y: rightPlayer.y - 10 },
    leftFirst
  };
}

export function tryJump(state, playerKey) {
  if (state.gameState !== 'playing') return { jumped: false, state };
  const player = state[playerKey];
  if (!player || !player.grounded || player.jumpCooldown > 0) {
    return { jumped: false, state };
  }

  const mult = player.groundType === 'bounce' ? 1.38 : 1.0;
  player.vy = -610 * mult;
  const wasBounce = player.groundType === 'bounce';
  player.grounded = false;
  player.jumpCooldown = 0.15;

  return {
    jumped: true,
    wasBounce,
    x: player.x,
    y: player.y + player.r,
    color: wasBounce ? '#34d399' : player.color,
    state
  };
}

export function triggerBalancePulse(state, playerKey) {
  if (state.gameState !== 'playing' || !state.cargo) return { pulsed: false, state };
  const player = state[playerKey];
  if (!player || player.balanceCooldown > 0) return { pulsed: false, state };

  player.balanceCooldown = 0.6;
  player.balanceFlash = 0.35;
  state.cargo.vu *= 0.35;
  state.cargo.u *= 0.78;
  if (state.cargo.hop > 0) {
    state.cargo.vhop = Math.min(state.cargo.vhop, 40);
  }
  state.waterSlosh = Math.min(1, state.waterSlosh + 0.35);

  return {
    pulsed: true,
    x: player.x,
    y: player.y,
    state
  };
}

function damageCargo(state, amount, impactX, impactY, reasonKey, events, force = false) {
  if (state.gameState !== 'playing' || !state.cargo) return;
  if (!force && state.cargo.hitCooldown > 0) return;

  state.cargo.hp = Math.max(0, state.cargo.hp - amount);
  state.cargo.hitCooldown = 0.35;
  state.shakeTime = 0.22;
  state.waterSlosh = 1.0;
  events.impacts.push({ x: impactX, y: impactY, fatal: state.cargo.hp <= 0 });

  if (state.cargo.hp <= 0) {
    state.gameState = 'gameover';
    state.reasonKey = reasonKey || 'impact';
    events.lost = true;
  }
}

function updatePlatforms(state, dt, events) {
  for (const pl of state.world.platforms) {
    if (pl.type === 'moving' && pl.moveAmpX > 0) {
      const prevX = pl.x;
      pl.x = pl.baseX + Math.sin(state.worldTime * pl.moveSpeed + pl.phase) * pl.moveAmpX;
      pl.dx = pl.x - prevX;
    } else {
      pl.dx = 0;
    }

    if (pl.type === 'crumble') {
      if (pl.broken) {
        pl.respawnTimer -= dt;
        if (pl.respawnTimer <= 0) {
          pl.broken = false;
          pl.crumbleTimer = 0;
        }
      } else if (pl.crumbleTimer > 0) {
        pl.crumbleTimer -= dt;
        if (pl.crumbleTimer <= 0) {
          pl.broken = true;
          pl.respawnTimer = 2.8;
          events.crumbles.push({ x: pl.x + pl.w * 0.5, y: pl.y + 8 });
        }
      }
    }
  }
}

function updatePlayer(state, player, moveInput, dt, events) {
  player.jumpCooldown = Math.max(0, player.jumpCooldown - dt);
  player.balanceCooldown = Math.max(0, player.balanceCooldown - dt);
  player.balanceFlash = Math.max(0, player.balanceFlash - dt);

  const isIce = player.grounded && player.groundType === 'ice';
  const accel = player.grounded ? (isIce ? 950 : 2600) : 1400;
  const maxSpeed = isIce ? 375 : 310;

  player.vx += moveInput * accel * dt;

  if (moveInput === 0) {
    const damping = player.grounded ? (isIce ? 0.55 : 0.0008) : 0.04;
    player.vx *= Math.pow(damping, dt);
    if (!isIce && Math.abs(player.vx) < 5) player.vx = 0;
  }
  player.vx = Math.max(-maxSpeed, Math.min(maxSpeed, player.vx));

  player.vy += GRAVITY * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  const minX = state.cameraX + 35;
  if (player.x < minX) {
    player.x = minX;
    if (player.vx < 0) player.vx = 0;
  }

  player.grounded = false;
  player.groundType = 'solid';

  for (const pl of state.world.platforms) {
    if (pl.broken) continue;

    const withinX = player.x + player.r * 0.75 > pl.x && player.x - player.r * 0.75 < pl.x + pl.w;
    if (withinX && player.vy >= 0) {
      const prevBottom = player.y - player.vy * dt + player.r;
      const currBottom = player.y + player.r;
      if (prevBottom <= pl.y + 14 && currBottom >= pl.y) {
        player.y = pl.y - player.r;
        if (pl.type === 'bounce') {
          player.vy = -860;
          player.grounded = false;
          player.groundType = 'bounce';
          events.bounces.push({ x: player.x, y: pl.y });
        } else {
          if (player.vy > 520) {
            events.landed = true;
          }
          player.vy = 0;
          player.grounded = true;
          player.groundType = pl.type;
          if (pl.dx) player.x += pl.dx;
          if (pl.type === 'crumble' && pl.crumbleTimer <= 0) {
            pl.crumbleTimer = 1.15;
          }
        }
      }
    }

    if (player.y + player.r > pl.y + 8 && player.y - player.r < pl.y + pl.h) {
      if (player.x + player.r > pl.x && player.x < pl.x + 20 && player.vx > 0) {
        player.x = pl.x - player.r;
        player.vx = 0;
      } else if (player.x - player.r < pl.x + pl.w && player.x > pl.x + pl.w - 20 && player.vx < 0) {
        player.x = pl.x + pl.w + player.r;
        player.vx = 0;
      }
    }
  }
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

function updateCargo(state, dt, events) {
  const { cargo, p1, p2 } = state;
  cargo.hitCooldown = Math.max(0, cargo.hitCooldown - dt);
  state.shakeTime = Math.max(0, state.shakeTime - dt);
  state.waterSlosh *= Math.pow(0.08, dt);

  const { a, b } = getPlankPoints(p1, p2);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const angle = Math.atan2(dy, dx);

  const slopeAccel = Math.sin(angle) * 2.35;
  const horizAccel = ((p1.vx + p2.vx) * 0.5) * 0.0021;
  cargo.vu += (slopeAccel + horizAccel) * dt;
  cargo.vu *= Math.pow(0.25, dt);

  const contactFactor = cargo.hop <= 1 ? 1 : 0.25;
  cargo.u += cargo.vu * contactFactor * dt;

  const relJumpDiff = p2.vy - p1.vy;
  if (cargo.hop <= 0.5 && Math.abs(relJumpDiff) > 260) {
    cargo.vhop = Math.min(260, Math.abs(relJumpDiff) * 0.35);
    state.waterSlosh = Math.min(1, state.waterSlosh + 0.5);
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
        damageCargo(state, Math.round((impact - 150) * 0.14), cx, cy, 'impact', events, false);
      }
    }
  }

  if (Math.abs(cargo.u) > 1.05) {
    const cx = cargo.u > 0 ? b.x : a.x;
    const cy = cargo.u > 0 ? b.y : a.y;
    damageCargo(state, 100, cx, cy, 'fellOff', events, true);
    cargo.u = Math.max(-1.15, Math.min(1.15, cargo.u));
  }

  cargo.fishX += cargo.fishVx * dt;
  if (cargo.fishX > 12) {
    cargo.fishX = 12;
    cargo.fishVx = -Math.abs(cargo.fishVx);
  }
  if (cargo.fishX < -12) {
    cargo.fishX = -12;
    cargo.fishVx = Math.abs(cargo.fishVx);
  }
}

function checkCollectiblesAndCheckpoints(state, dt, events) {
  const { p1, p2, world, cargo } = state;
  const leadX = Math.max(p1.x, p2.x);

  for (const cp of world.checkpoints) {
    if (!cp.reached && leadX >= cp.x - 20) {
      cp.reached = true;
      state.activeCheckpoint = cp;
      state.bannerKey = 'checkpoint';
      state.bannerStageLabel = cp.label;
      state.bannerTimer = 2.4;
      events.checkpointReached = cp;
    }
  }

  for (const c of world.coins) {
    if (c.collected) continue;
    c.phase += 3 * dt;
    const cy = c.y + Math.sin(c.phase) * 5;
    if (
      Math.hypot(p1.x - c.x, p1.y - cy) < c.r + p1.r + 4 ||
      Math.hypot(p2.x - c.x, p2.y - cy) < c.r + p2.r + 4
    ) {
      c.collected = true;
      state.collectedCoins += 1;
      events.coinsCollected.push({ x: c.x, y: cy });
    }
  }

  for (const rp of world.repairPickups) {
    if (rp.collected) continue;
    rp.phase += 2.5 * dt;
    const ry = rp.y + Math.sin(rp.phase) * 5;
    if (
      Math.hypot(p1.x - rp.x, p1.y - ry) < rp.r + p1.r + 6 ||
      Math.hypot(p2.x - rp.x, p2.y - ry) < rp.r + p2.r + 6
    ) {
      rp.collected = true;
      cargo.hp = Math.min(100, cargo.hp + rp.heal);
      state.bannerKey = 'repaired';
      state.bannerValue = rp.heal;
      state.bannerTimer = 2.2;
      events.repairsCollected.push({ x: rp.x, y: ry, heal: rp.heal });
    }
  }
}

export function stepExpedition(state, inputs, dt) {
  const events = {
    bounces: [],
    crumbles: [],
    impacts: [],
    coinsCollected: [],
    repairsCollected: [],
    checkpointReached: null,
    landed: false,
    won: false,
    lost: false
  };

  state.worldTime += dt;
  state.bannerTimer = Math.max(0, state.bannerTimer - dt);

  if (state.gameState !== 'playing') {
    return { state, events };
  }

  state.elapsedTime += dt;
  const wasLeftFirst = state.p1.x <= state.p2.x;

  updatePlatforms(state, dt, events);
  updatePlayer(state, state.p1, inputs.p1Move ?? 0, dt, events);
  updatePlayer(state, state.p2, inputs.p2Move ?? 0, dt, events);
  applyPlankConstraint(state.p1, state.p2);

  // Preserve world-space position of the aquarium if players cross over each other
  const isLeftFirst = state.p1.x <= state.p2.x;
  if (wasLeftFirst !== isLeftFirst && state.p1.x !== state.p2.x) {
    state.cargo.u = -state.cargo.u;
    state.cargo.vu = -state.cargo.vu;
  }

  updateCargo(state, dt, events);
  checkCollectiblesAndCheckpoints(state, dt, events);

  if (state.gameState === 'playing' && (state.p1.y > CANVAS_HEIGHT + 70 || state.p2.y > CANVAS_HEIGHT + 70)) {
    const midX = (state.p1.x + state.p2.x) * 0.5;
    damageCargo(state, 100, midX, CANVAS_HEIGHT - 30, 'fellPit', events, true);
  }

  if (state.gameState === 'playing' && Math.min(state.p1.x, state.p2.x) >= FINISH_X) {
    state.gameState = 'won';
    events.won = true;
  }

  const maxCam = FINISH_X + 480 - CANVAS_WIDTH;
  const targetCam = Math.max(0, Math.min(maxCam, (state.p1.x + state.p2.x) * 0.5 - CANVAS_WIDTH * 0.36));
  state.cameraX += (targetCam - state.cameraX) * Math.min(1, dt * 6);

  return { state, events };
}
