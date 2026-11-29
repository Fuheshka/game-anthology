import {
  STAGE_WIDTH,
  buildExpeditionWorld,
  getExpeditionById
} from './levels.js';

export const CANVAS_WIDTH = 1140;
export const CANVAS_HEIGHT = 570;
export const GRAVITY = 1400;
export const TETHER_LEN = 225;
export const PIT_KILL_Y = 690;
export const COYOTE_TIME = 0.11;

function createPlayer(x, y, color, accent, labelKey) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    r: 18,
    grounded: false,
    coyoteTimer: 0,
    groundType: 'solid',
    color,
    accent,
    labelKey,
    jumpCd: 0,
    pulseCd: 0,
    pulseAnim: 0
  };
}

/**
 * Creates a fresh state for "Gravi-Tether Expedition".
 * @param {string} [expeditionId]
 */
export function createGraviTetherState(expeditionId = 'classic-expedition') {
  const expedition = getExpeditionById(expeditionId);
  const world = buildExpeditionWorld(expedition);
  const cp0 = world.checkpoints[0];

  return {
    expedition,
    world,
    activeCheckpointIndex: 0,
    p1: createPlayer(cp0.x - 36, cp0.y - 18, '#38bdf8', '#0284c7', 'p1'),
    p2: createPlayer(cp0.x + 36, cp0.y - 18, '#f472b6', '#db2777', 'p2'),
    cameraX: Math.max(0, cp0.x - CANVAS_WIDTH * 0.28),
    elapsedTime: 0,
    attemptCount: 1,
    worldTime: 0,
    gameState: 'playing', // 'playing' | 'won'
    bannerEvent: { type: 'start' },
    bannerTimer: 2.5
  };
}

export function getActiveCheckpoint(state) {
  return state.world.checkpoints[state.activeCheckpointIndex] ?? state.world.checkpoints[0];
}

export function getStageIndex(state) {
  const leadX = Math.max(state.p1.x, state.p2.x);
  return Math.max(0, Math.min(state.world.totalStages - 1, Math.floor(leadX / STAGE_WIDTH)));
}

export function getCollectedCoresCount(state) {
  let count = 0;
  for (const c of state.world.cores) {
    if (c.collected) count += 1;
  }
  return count;
}

/**
 * Restores both players to the last reached checkpoint and resets broken ledges.
 */
export function restoreCheckpoint(state) {
  if (state.gameState !== 'playing') {
    return { state, restored: false };
  }
  const cp = getActiveCheckpoint(state);
  const platforms = state.world.platforms.map((pl) => ({
    ...pl,
    broken: false,
    crumbleTimer: 0,
    respawnTimer: 0
  }));

  return {
    state: {
      ...state,
      world: { ...state.world, platforms },
      p1: createPlayer(cp.x - 36, cp.y - 18, '#38bdf8', '#0284c7', 'p1'),
      p2: createPlayer(cp.x + 36, cp.y - 18, '#f472b6', '#db2777', 'p2'),
      cameraX: Math.max(0, cp.x - CANVAS_WIDTH * 0.28),
      attemptCount: state.attemptCount + 1,
      bannerEvent: { type: 'rollback', checkpointIndex: state.activeCheckpointIndex },
      bannerTimer: 2.5
    },
    restored: true
  };
}

/**
 * Triggers a jump (with coyote time) for 'p1' or 'p2'.
 * @param {ReturnType<typeof createGraviTetherState>} state
 * @param {'p1' | 'p2'} playerKey
 */
export function tryJump(state, playerKey) {
  if (state.gameState !== 'playing') {
    return { state, jumped: false };
  }
  const player = state[playerKey];
  if (!player || (!player.grounded && player.coyoteTimer <= 0) || player.jumpCd > 0) {
    return { state, jumped: false };
  }

  const mult = player.groundType === 'bounce' ? 1.36 : 1.0;
  const nextPlayer = {
    ...player,
    vy: -600 * mult,
    grounded: false,
    coyoteTimer: 0,
    jumpCd: 0.15
  };

  return {
    state: {
      ...state,
      [playerKey]: nextPlayer
    },
    jumped: true,
    isBounce: player.groundType === 'bounce',
    x: nextPlayer.x,
    y: nextPlayer.y + nextPlayer.r,
    color: player.groundType === 'bounce' ? '#34d399' : nextPlayer.color
  };
}

/**
 * Pulls partner toward initiator using the tether impulse.
 * @param {ReturnType<typeof createGraviTetherState>} state
 * @param {'p1' | 'p2'} initiatorKey
 */
export function triggerTetherPulse(state, initiatorKey) {
  if (state.gameState !== 'playing') {
    return { state, triggered: false };
  }
  const partnerKey = initiatorKey === 'p1' ? 'p2' : 'p1';
  const initiator = { ...state[initiatorKey] };
  const partner = { ...state[partnerKey] };

  if (initiator.pulseCd > 0) {
    return { state, triggered: false };
  }

  const dx = initiator.x - partner.x;
  const dy = initiator.y - partner.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist;
  const ny = dy / dist;

  partner.vx += nx * 340;
  partner.vy += ny * 260 - 150;
  partner.grounded = false;
  partner.coyoteTimer = 0;

  initiator.vy -= 110;
  initiator.vx += (initiator.vx >= 0 ? 1 : -1) * 55;
  initiator.pulseCd = 0.55;
  initiator.pulseAnim = 0.35;

  return {
    state: {
      ...state,
      [initiatorKey]: initiator,
      [partnerKey]: partner
    },
    triggered: true,
    midX: (initiator.x + partner.x) * 0.5,
    midY: (initiator.y + partner.y) * 0.5
  };
}

function updatePlatforms(platforms, worldTime, dt, events) {
  return platforms.map((src) => {
    const pl = { ...src };
    if (pl.type === 'moving' && pl.moveAmp > 0) {
      const prevX = pl.x;
      pl.x = pl.baseX + Math.sin(worldTime * pl.moveSpeed + pl.phase) * pl.moveAmp;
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
          pl.respawnTimer = 4.0;
          events.crumbled.push({ x: pl.x + pl.w * 0.5, y: pl.y + pl.h * 0.5 });
        }
      }
    }

    return pl;
  });
}

function updatePlayer(src, move, cameraX, dt, platforms, events) {
  const player = { ...src };
  player.jumpCd = Math.max(0, player.jumpCd - dt);
  player.pulseCd = Math.max(0, player.pulseCd - dt);
  player.pulseAnim = Math.max(0, player.pulseAnim - dt);

  const isIce = player.grounded && player.groundType === 'ice';
  const accel = player.grounded ? (isIce ? 850 : 2500) : 1400;
  const maxSpeed = isIce ? 390 : 325;

  player.vx += move * accel * dt;
  if (move === 0) {
    const damp = player.grounded ? (isIce ? 0.55 : 0.001) : 0.06;
    player.vx *= Math.pow(damp, dt);
    if (!isIce && Math.abs(player.vx) < 4) player.vx = 0;
  }
  player.vx = Math.max(-maxSpeed, Math.min(maxSpeed, player.vx));

  player.vy += GRAVITY * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  const minX = cameraX + player.r + 18;
  if (player.x < minX) {
    player.x = minX;
    if (player.vx < 0) player.vx = 0;
  }

  const wasGrounded = player.grounded;
  player.grounded = false;

  for (const pl of platforms) {
    if (pl.broken) continue;
    const withinX = player.x + player.r * 0.72 > pl.x && player.x - player.r * 0.72 < pl.x + pl.w;
    if (withinX && player.vy >= 0) {
      const prevBottom = player.y - player.vy * dt + player.r;
      const currBottom = player.y + player.r;
      if (prevBottom <= pl.y + 14 && currBottom >= pl.y) {
        player.y = pl.y - player.r;
        if (pl.type === 'bounce') {
          player.vy = -820;
          player.grounded = false;
          player.coyoteTimer = 0;
          player.groundType = 'bounce';
          events.bounces.push({ x: player.x, y: pl.y });
        } else {
          if (player.vy > 520) events.landed = true;
          player.vy = 0;
          player.grounded = true;
          player.coyoteTimer = COYOTE_TIME;
          player.groundType = pl.type;
          if (pl.dx) player.x += pl.dx;

          if (pl.type === 'crumble' && pl.crumbleTimer <= 0) {
            pl.crumbleTimer = 1.1;
          }
        }
      }
    }
  }

  if (!player.grounded) {
    player.coyoteTimer = wasGrounded ? COYOTE_TIME : Math.max(0, player.coyoteTimer - dt);
  }

  return player;
}

function solveTether(p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  if (dist <= TETHER_LEN) return;

  const excess = dist - TETHER_LEN;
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
    p1.vx += nx * vn * 0.45;
    p1.vy += ny * vn * 0.45;
    p2.vx -= nx * vn * 0.45;
    p2.vy -= ny * vn * 0.45;
  }
}

/**
 * Advances simulation by dt seconds for both players, tether, cores, and checkpoints.
 * @param {ReturnType<typeof createGraviTetherState>} state
 * @param {{ p1Move?: number, p2Move?: number }} [input]
 * @param {number} [dt]
 */
export function stepGraviTether(state, input = {}, dt = 1 / 60) {
  const events = {
    bounces: [],
    crumbled: [],
    landed: false,
    coresCollected: [],
    rescued: [],
    checkpointReached: null,
    restored: false,
    won: false
  };

  const worldTime = state.worldTime + dt;
  const bannerTimer = Math.max(0, state.bannerTimer - dt);

  if (state.gameState !== 'playing') {
    return {
      state: { ...state, worldTime, bannerTimer },
      events
    };
  }

  const elapsedTime = state.elapsedTime + dt;
  const platforms = updatePlatforms(state.world.platforms, worldTime, dt, events);
  const p1 = updatePlayer(state.p1, Math.max(-1, Math.min(1, input.p1Move ?? 0)), state.cameraX, dt, platforms, events);
  const p2 = updatePlayer(state.p2, Math.max(-1, Math.min(1, input.p2Move ?? 0)), state.cameraX, dt, platforms, events);

  for (let iter = 0; iter < 3; iter++) {
    solveTether(p1, p2);
  }

  // Collect energy cores
  const cores = state.world.cores.map((src) => {
    if (src.collected) return src;
    const c = { ...src, phase: src.phase + 3 * dt };
    const cy = c.y + Math.sin(c.phase) * 6;
    const hit1 = Math.hypot(p1.x - c.x, p1.y - cy) < c.r + p1.r + 4;
    const hit2 = Math.hypot(p2.x - c.x, p2.y - cy) < c.r + p2.r + 4;
    if (hit1 || hit2) {
      c.collected = true;
      events.coresCollected.push({ x: c.x, y: cy });
    }
    return c;
  });

  // Checkpoints
  const leadX = Math.max(p1.x, p2.x);
  let activeCheckpointIndex = state.activeCheckpointIndex;
  let bannerEvent = state.bannerEvent;
  let nextBannerTimer = bannerTimer;

  const checkpoints = state.world.checkpoints.map((cp, idx) => {
    if (!cp.reached && leadX >= cp.x - 20) {
      activeCheckpointIndex = idx;
      bannerEvent = { type: 'checkpoint', checkpointIndex: idx };
      nextBannerTimer = 2.4;
      events.checkpointReached = { index: idx, x: cp.x, y: cp.y };
      return { ...cp, reached: true };
    }
    return cp;
  });

  // Both in pit -> rollback
  if (p1.y > PIT_KILL_Y && p2.y > PIT_KILL_Y) {
    const intermediate = {
      ...state,
      world: { ...state.world, platforms, cores, checkpoints },
      activeCheckpointIndex,
      p1,
      p2,
      elapsedTime,
      worldTime
    };
    const rolled = restoreCheckpoint(intermediate);
    events.restored = true;
    return { state: rolled.state, events };
  }

  // Single player falling -> tether slingshot rescue by partner
  if (p1.y > CANVAS_HEIGHT + 40 && p2.y <= CANVAS_HEIGHT) {
    p1.y = p2.y + TETHER_LEN * 0.85;
    p1.vy = -520;
    p1.x = p2.x;
    events.rescued.push({ x: p1.x, y: p1.y });
  } else if (p2.y > CANVAS_HEIGHT + 40 && p1.y <= CANVAS_HEIGHT) {
    p2.y = p1.y + TETHER_LEN * 0.85;
    p2.vy = -520;
    p2.x = p1.x;
    events.rescued.push({ x: p2.x, y: p2.y });
  }

  let gameState = state.gameState;
  if (Math.min(p1.x, p2.x) >= state.world.finishX) {
    gameState = 'won';
    bannerEvent = { type: 'won' };
    nextBannerTimer = 5.0;
    events.won = true;
  }

  const activeCp = checkpoints[activeCheckpointIndex] ?? checkpoints[0];
  const midX = (p1.x + p2.x) * 0.5;
  const targetCamX = Math.max(activeCp.x - 240, midX - CANVAS_WIDTH * 0.36);
  const cameraX = state.cameraX + (targetCamX - state.cameraX) * Math.min(1, dt * 8);

  return {
    state: {
      ...state,
      world: { ...state.world, platforms, cores, checkpoints },
      activeCheckpointIndex,
      p1,
      p2,
      cameraX,
      elapsedTime,
      worldTime,
      gameState,
      bannerEvent,
      bannerTimer: nextBannerTimer
    },
    events
  };
}
