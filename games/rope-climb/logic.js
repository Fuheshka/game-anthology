import {
  SECTOR_HEIGHT,
  TOTAL_CANVAS_WIDTH,
  buildLevelCourse,
  getLevelById
} from './levels.js';

export const CANVAS_WIDTH = TOTAL_CANVAS_WIDTH;
export const CANVAS_HEIGHT = 570;
export const GRAVITY = 1440;
export const ROPE_MAX_LEN = 195;
export const COYOTE_TIME = 0.11;

function createClimber(x, y, color, accent, name) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    r: 18,
    grounded: false,
    coyoteTimer: 0,
    groundType: 'solid',
    anchored: false,
    color,
    accent,
    name,
    jumpCd: 0,
    pullCd: 0
  };
}

/**
 * Creates a fresh multi-level state for "Twin Rope Climb".
 * @param {string} [levelId]
 */
export function createRopeClimbState(levelId = 'classic-tower') {
  const level = getLevelById(levelId);
  const course = buildLevelCourse(level);
  const startCp = course.checkpoints[0];

  return {
    level,
    platforms: course.platforms,
    checkpoints: course.checkpoints,
    stars: course.stars,
    totalSectors: course.totalSectors,
    topAltitudeY: course.topAltitudeY,
    activeCheckpointIndex: 0,
    p1: createClimber(startCp.x - 45, startCp.y, '#38bdf8', '#0284c7', 'P1'),
    p2: createClimber(startCp.x + 45, startCp.y, '#fb7185', '#e11d48', 'P2'),
    cameraY: startCp.y - CANVAS_HEIGHT * 0.62,
    elapsedTime: 0,
    failCount: 0,
    starsCollected: 0,
    maxAltitudeMeters: 0,
    worldTime: 0,
    gameState: 'playing', // 'playing' | 'won'
    bannerEvent: { type: 'start' },
    bannerTimer: 2.6
  };
}

export function getActiveCheckpoint(state) {
  return state.checkpoints[state.activeCheckpointIndex] ?? state.checkpoints[0];
}

export function getCurrentSectorIndex(state) {
  const highestY = Math.min(state.p1.y, state.p2.y);
  const climbed = Math.max(0, -highestY);
  return Math.min(state.totalSectors - 1, Math.floor(climbed / SECTOR_HEIGHT));
}

export function getAltitudeMeters(state) {
  return Math.max(0, Math.round(-Math.min(state.p1.y, state.p2.y) * 0.1));
}

/**
 * Rolls players back to the last reached checkpoint and restores crumbled ledges.
 */
export function loadCheckpoint(state) {
  if (state.gameState !== 'playing') {
    return { state, rolledBack: false };
  }

  const cp = getActiveCheckpoint(state);
  const platforms = state.platforms.map((pl) => ({
    ...pl,
    isBroken: false,
    brokenTimer: 0,
    respawnTimer: 0
  }));

  return {
    state: {
      ...state,
      platforms,
      p1: createClimber(cp.x - 45, cp.y, '#38bdf8', '#0284c7', 'P1'),
      p2: createClimber(cp.x + 45, cp.y, '#fb7185', '#e11d48', 'P2'),
      cameraY: cp.y - CANVAS_HEIGHT * 0.62,
      failCount: state.failCount + 1,
      bannerEvent: { type: 'rollback', checkpointIndex: state.activeCheckpointIndex },
      bannerTimer: 2.4
    },
    rolledBack: true
  };
}

/**
 * Attempts a jump (with coyote time) or mid-air rope pull toward the partner.
 * @param {ReturnType<typeof createRopeClimbState>} state
 * @param {'p1' | 'p2'} playerKey
 */
export function tryJumpOrPull(state, playerKey) {
  if (state.gameState !== 'playing') {
    return { state, action: 'none' };
  }

  const otherKey = playerKey === 'p1' ? 'p2' : 'p1';
  const player = { ...state[playerKey] };
  const other = { ...state[otherKey] };

  if ((player.grounded || player.coyoteTimer > 0) && player.jumpCd <= 0) {
    const bounceBoost = player.groundType === 'bounce' ? 1.38 : 1.0;
    player.vy = -610 * bounceBoost;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpCd = 0.16;

    return {
      state: {
        ...state,
        [playerKey]: player
      },
      action: 'jump',
      isBounce: player.groundType === 'bounce',
      x: player.x,
      y: player.y + player.r,
      color: player.groundType === 'bounce' ? '#34d399' : player.color
    };
  }

  if (!player.grounded && player.pullCd <= 0) {
    const dx = other.x - player.x;
    const dy = other.y - player.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > 45) {
      const nx = dx / dist;
      const ny = dy / dist;
      const pullImpulse = other.anchored ? 360 : 240;
      player.vx += nx * pullImpulse;
      player.vy += ny * pullImpulse - 90;
      if (!other.anchored) {
        other.vx -= nx * 110;
        other.vy -= ny * 80;
      }
      player.pullCd = 0.35;

      return {
        state: {
          ...state,
          [playerKey]: player,
          [otherKey]: other
        },
        action: 'pull',
        x: player.x,
        y: player.y
      };
    }
  }

  return { state, action: 'none' };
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
      if (pl.isBroken) {
        pl.respawnTimer -= dt;
        if (pl.respawnTimer <= 0) {
          pl.isBroken = false;
          pl.brokenTimer = 0;
        }
      } else if (pl.brokenTimer > 0) {
        pl.brokenTimer -= dt;
        if (pl.brokenTimer <= 0) {
          pl.isBroken = true;
          pl.respawnTimer = 4.2;
          events.crumbled.push({ x: pl.x + pl.w * 0.5, y: pl.y + pl.h * 0.5 });
        }
      }
    }

    return pl;
  });
}

function updateClimber(src, move, anchorHeld, windX, dt, platforms, events) {
  const player = { ...src };
  player.jumpCd = Math.max(0, player.jumpCd - dt);
  player.pullCd = Math.max(0, player.pullCd - dt);
  player.anchored = Boolean(anchorHeld) && player.grounded;

  if (player.anchored) {
    player.vx *= Math.pow(0.0001, dt);
    if (Math.abs(player.vx) < 2) player.vx = 0;
  } else {
    const isIce = player.grounded && player.groundType === 'ice';
    const accel = player.grounded ? (isIce ? 780 : 2500) : 1350;
    const maxSpeed = isIce ? 370 : 305;

    player.vx += (move * accel + (player.grounded ? windX * 0.35 : windX * 0.65)) * dt;

    if (move === 0) {
      const damp = player.grounded ? (isIce ? 0.58 : 0.001) : 0.06;
      player.vx *= Math.pow(damp, dt);
      if (!isIce && Math.abs(player.vx) < 4) player.vx = 0;
    }
    player.vx = Math.max(-maxSpeed, Math.min(maxSpeed, player.vx));
  }

  player.vy += GRAVITY * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  if (player.x < player.r + 24) {
    player.x = player.r + 24;
    if (player.vx < 0) player.vx = 0;
  } else if (player.x > CANVAS_WIDTH - player.r - 24) {
    player.x = CANVAS_WIDTH - player.r - 24;
    if (player.vx > 0) player.vx = 0;
  }

  const wasGrounded = player.grounded;
  player.grounded = false;

  for (const pl of platforms) {
    if (pl.isBroken) continue;

    const withinX = player.x + player.r * 0.72 > pl.x && player.x - player.r * 0.72 < pl.x + pl.w;
    if (withinX && player.vy >= 0) {
      const prevBottom = player.y - player.vy * dt + player.r;
      const currBottom = player.y + player.r;
      if (prevBottom <= pl.y + 14 && currBottom >= pl.y) {
        player.y = pl.y - player.r;
        if (pl.type === 'bounce') {
          player.vy = -840;
          player.grounded = false;
          player.coyoteTimer = 0;
          player.groundType = 'bounce';
          events.bounces.push({ x: player.x, y: pl.y });
        } else {
          if (player.vy > 520) {
            events.landed = true;
          }
          player.vy = 0;
          player.grounded = true;
          player.coyoteTimer = COYOTE_TIME;
          player.groundType = pl.type;
          if (pl.dx) player.x += pl.dx;

          if (pl.type === 'crumble' && pl.brokenTimer <= 0) {
            pl.brokenTimer = 1.05;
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

function solveRopeConstraint(p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy) || 0.0001;

  if (dist <= ROPE_MAX_LEN) return;

  const excess = dist - ROPE_MAX_LEN;
  const nx = dx / dist;
  const ny = dy / dist;

  let w1 = p1.anchored ? 0.08 : 0.5;
  let w2 = p2.anchored ? 0.08 : 0.5;
  if (p1.anchored && p2.anchored) {
    w1 = 0.05;
    w2 = 0.05;
  }
  const wSum = w1 + w2;
  const share1 = w1 / wSum;
  const share2 = w2 / wSum;

  p1.x += nx * excess * share1;
  p1.y += ny * excess * share1;
  p2.x -= nx * excess * share2;
  p2.y -= ny * excess * share2;

  const relVx = p2.vx - p1.vx;
  const relVy = p2.vy - p1.vy;
  const vn = relVx * nx + relVy * ny;
  if (vn > 0) {
    const impulse = vn * 0.72;
    if (!p1.anchored) {
      p1.vx += nx * impulse * share1;
      p1.vy += ny * impulse * share1;
    }
    if (!p2.anchored) {
      p2.vx -= nx * impulse * share2;
      p2.vy -= ny * impulse * share2;
    }
  }
}

/**
 * Advances simulation by dt seconds for both climbers, rope, platforms, stars, and checkpoints.
 * @param {ReturnType<typeof createRopeClimbState>} state
 * @param {{ p1Move?: number, p1Anchor?: boolean, p2Move?: number, p2Anchor?: boolean }} [input]
 * @param {number} [dt]
 */
export function stepRopeClimb(state, input = {}, dt = 1 / 60) {
  const events = {
    bounces: [],
    crumbled: [],
    landed: false,
    starsCollected: [],
    checkpointReached: null,
    rolledBack: false,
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
  const secIdx = getCurrentSectorIndex(state);
  const windX = state.level.sectors[secIdx]?.windX ?? 0;

  const platforms = updatePlatforms(state.platforms, worldTime, dt, events);
  const p1 = updateClimber(
    state.p1,
    Math.max(-1, Math.min(1, input.p1Move ?? 0)),
    input.p1Anchor,
    windX,
    dt,
    platforms,
    events
  );
  const p2 = updateClimber(
    state.p2,
    Math.max(-1, Math.min(1, input.p2Move ?? 0)),
    input.p2Anchor,
    windX,
    dt,
    platforms,
    events
  );

  for (let iter = 0; iter < 3; iter++) {
    solveRopeConstraint(p1, p2);
  }

  // Collectible stars
  let starsCollected = state.starsCollected;
  const stars = state.stars.map((star) => {
    if (star.collected) return star;
    const hitP1 = Math.hypot(p1.x - star.x, p1.y - star.y) < p1.r + star.r;
    const hitP2 = Math.hypot(p2.x - star.x, p2.y - star.y) < p2.r + star.r;
    if (hitP1 || hitP2) {
      starsCollected += 1;
      events.starsCollected.push({ x: star.x, y: star.y });
      return { ...star, collected: true };
    }
    return star;
  });

  // Checkpoints
  let activeCheckpointIndex = state.activeCheckpointIndex;
  let bannerEvent = state.bannerEvent;
  let nextBannerTimer = bannerTimer;
  const highestY = Math.min(p1.y, p2.y);

  const checkpoints = state.checkpoints.map((cp, idx) => {
    if (!cp.reached && highestY <= cp.y + 16) {
      activeCheckpointIndex = idx;
      bannerEvent = { type: 'checkpoint', checkpointIndex: idx };
      nextBannerTimer = 2.4;
      events.checkpointReached = { index: idx, x: cp.x, y: cp.y };
      return { ...cp, reached: true };
    }
    return cp;
  });

  let gameState = state.gameState;
  if (highestY <= state.topAltitudeY - 70) {
    gameState = 'won';
    bannerEvent = { type: 'won' };
    nextBannerTimer = 5.0;
    events.won = true;
  }

  const activeCp = checkpoints[activeCheckpointIndex] ?? checkpoints[0];
  const focusY = highestY - CANVAS_HEIGHT * 0.42;
  const maxCamY = activeCp.y + 120;
  const clampedTarget = Math.min(maxCamY, focusY);
  const cameraY = state.cameraY + (clampedTarget - state.cameraY) * Math.min(1, dt * 7.5);

  const currentMeters = Math.max(0, Math.round(-highestY * 0.1));
  const maxAltitudeMeters = Math.max(state.maxAltitudeMeters, currentMeters);

  let nextState = {
    ...state,
    platforms,
    checkpoints,
    stars,
    activeCheckpointIndex,
    p1,
    p2,
    cameraY,
    elapsedTime,
    starsCollected,
    maxAltitudeMeters,
    worldTime,
    gameState,
    bannerEvent,
    bannerTimer: nextBannerTimer
  };

  // Auto-rollback if both players fall well below the camera view
  const lowestY = Math.max(p1.y, p2.y);
  if (gameState === 'playing' && lowestY > cameraY + CANVAS_HEIGHT + 140) {
    const rolled = loadCheckpoint(nextState);
    nextState = rolled.state;
    events.rolledBack = true;
  }

  return { state: nextState, events };
}
