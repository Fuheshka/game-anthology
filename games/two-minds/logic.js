import { COLS, LEVELS, ROWS } from './levels.js';

export const DEATH_RESET_DELAY = 0.75;
export const MAX_UNDO_HISTORY = 250;

/**
 * Parses an ASCII map definition into static grid cells and dynamic entities.
 * @param {object} levelDef
 */
export function parseLevel(levelDef) {
  const rows = levelDef.map;
  if (!Array.isArray(rows) || rows.length !== ROWS) {
    throw new Error(`Level "${levelDef.id}" must have ${ROWS} rows`);
  }

  const grid = [];
  const blocks = [];
  const buttonIds = new Set();
  let redStart = null;
  let blueStart = null;
  let teleA = null;
  let teleB = null;
  let hasSharedDoor = false;
  let blockId = 1;

  for (let y = 0; y < ROWS; y++) {
    const line = rows[y];
    if (typeof line !== 'string' || line.length !== COLS) {
      throw new Error(`Level "${levelDef.id}" row ${y} must have length ${COLS}`);
    }
    const row = [];
    for (let x = 0; x < COLS; x++) {
      const ch = line[x];
      const cell = { type: '.' };

      if (ch === '#') {
        cell.type = '#';
      } else if (ch === '^') {
        cell.type = '^';
      } else if (ch === '1' || ch === '2' || ch === '3') {
        cell.type = 'btn';
        cell.id = ch;
        buttonIds.add(ch);
      } else if (ch === 'r') {
        cell.type = 'door';
        cell.need = 'red';
      } else if (ch === 'b') {
        cell.type = 'door';
        cell.need = 'blue';
      } else if (ch === 'D') {
        cell.type = 'door';
        cell.need = 'both';
        hasSharedDoor = true;
      } else if (ch === 'T') {
        cell.type = 'tele';
        cell.pair = 'A';
        teleA = { x, y };
      } else if (ch === 't') {
        cell.type = 'tele';
        cell.pair = 'B';
        teleB = { x, y };
      } else if (ch === 'R') {
        redStart = { x, y };
      } else if (ch === 'B') {
        blueStart = { x, y };
      } else if (ch === 'X' || ch === '[') {
        blocks.push({ id: blockId++, x, y });
      }
      row.push(cell);
    }
    grid.push(row);
  }

  if (!redStart || !blueStart) {
    throw new Error(`Level "${levelDef.id}" must define both R and B starts`);
  }

  if (teleA && teleB) {
    grid[teleA.y][teleA.x].target = { ...teleB };
    grid[teleB.y][teleB.x].target = { ...teleA };
  }

  return {
    grid,
    blocks,
    redStart,
    blueStart,
    buttonIds,
    hasSharedDoor
  };
}

export function cellAt(grid, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) {
    return { type: '#' };
  }
  return grid[y][x];
}

export function computeButtonsDown(grid, blocks, red, blue) {
  const down = {};
  for (const b of blocks) {
    const c = cellAt(grid, b.x, b.y);
    if (c.type === 'btn') down[c.id] = true;
  }
  for (const p of [red, blue]) {
    const c = cellAt(grid, p.x, p.y);
    if (c.type === 'btn') down[c.id] = true;
  }
  return down;
}

export function isDoorOpen(door, buttonsDown, buttonIds = new Set()) {
  if (!door || door.type !== 'door') return true;
  if (door.need === 'red') {
    if (!buttonIds.has('1') && !buttonIds.has('3')) return true;
    return Boolean(buttonsDown['1'] || buttonsDown['3']);
  }
  if (door.need === 'blue') {
    if (!buttonIds.has('2') && !buttonIds.has('3')) return true;
    return Boolean(buttonsDown['2'] || buttonsDown['3']);
  }
  if (door.need === 'both') {
    if (buttonIds.has('3')) return Boolean(buttonsDown['3']);
    if (buttonIds.has('1') || buttonIds.has('2')) {
      return Boolean(buttonsDown['1'] || buttonsDown['2']);
    }
    return true;
  }
  return true;
}

export function createTwoMindsState(levelIndex = 0, { attempts = 1 } = {}) {
  const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
  const levelDef = LEVELS[safeIndex];
  const parsed = parseLevel(levelDef);

  const red = {
    x: parsed.redStart.x,
    y: parsed.redStart.y,
    color: 'red',
    dirX: 0,
    dirY: 1
  };
  const blue = {
    x: parsed.blueStart.x,
    y: parsed.blueStart.y,
    color: 'blue',
    dirX: 0,
    dirY: 1
  };

  const buttonsDown = computeButtonsDown(parsed.grid, parsed.blocks, red, blue);

  return {
    levelIndex: safeIndex,
    levelId: levelDef.id,
    title: levelDef.title,
    subtitle: levelDef.subtitle,
    cols: COLS,
    rows: ROWS,
    grid: parsed.grid,
    buttonIds: parsed.buttonIds,
    hasSharedDoor: parsed.hasSharedDoor,
    red,
    blue,
    blocks: parsed.blocks,
    buttonsDown,
    moves: 0,
    elapsedTime: 0,
    attempts,
    history: [],
    status: 'playing',
    deathInfo: null
  };
}

function cloneSnapshot(state) {
  return {
    red: { ...state.red },
    blue: { ...state.blue },
    blocks: state.blocks.map((b) => ({ ...b })),
    moves: state.moves
  };
}

function isWinReached(grid, red, blue, buttonsDown, buttonIds, hasSharedDoor) {
  const rc = cellAt(grid, red.x, red.y);
  const bc = cellAt(grid, blue.x, blue.y);
  if (hasSharedDoor) {
    return (
      rc.type === 'door' &&
      rc.need === 'both' &&
      bc.type === 'door' &&
      bc.need === 'both' &&
      isDoorOpen(rc, buttonsDown, buttonIds)
    );
  }
  return (
    rc.type === 'door' &&
    rc.need === 'red' &&
    bc.type === 'door' &&
    bc.need === 'blue' &&
    isDoorOpen(rc, buttonsDown, buttonIds) &&
    isDoorOpen(bc, buttonsDown, buttonIds)
  );
}

/**
 * Attempts a single cardinal step for 'red' or 'blue'.
 * Pure state transition returning rich event metadata for audio/particles.
 */
export function tryMove(state, playerColor, dx, dy) {
  const noop = {
    state,
    moved: false,
    pushed: false,
    teleported: false,
    blockTeleported: false,
    died: false,
    won: false,
    blockedReason: null
  };

  if (state.status !== 'playing') return noop;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return noop;

  const isRed = playerColor === 'red';
  const active = isRed ? state.red : state.blue;
  const other = isRed ? state.blue : state.red;

  const nx = active.x + dx;
  const ny = active.y + dy;
  const targetCell = cellAt(state.grid, nx, ny);

  if (targetCell.type === '#') {
    return { ...noop, blockedReason: 'wall' };
  }

  if (targetCell.type === 'door') {
    if (targetCell.need === 'red' && !isRed) {
      return { ...noop, blockedReason: 'wrongDoor' };
    }
    if (targetCell.need === 'blue' && isRed) {
      return { ...noop, blockedReason: 'wrongDoor' };
    }
    if (!isDoorOpen(targetCell, state.buttonsDown, state.buttonIds)) {
      return { ...noop, blockedReason: 'doorClosed' };
    }
  }

  const sharesSharedDoor =
    targetCell.type === 'door' && targetCell.need === 'both';

  if (!sharesSharedDoor && other.x === nx && other.y === ny) {
    return { ...noop, blockedReason: 'player' };
  }

  const nextBlocks = state.blocks.map((b) => ({ ...b }));
  const blockIdx = nextBlocks.findIndex((b) => b.x === nx && b.y === ny);
  let pushed = false;
  let blockTeleported = false;

  if (blockIdx !== -1) {
    const bx = nx + dx;
    const by = ny + dy;
    const behindCell = cellAt(state.grid, bx, by);

    if (
      behindCell.type === '#' ||
      behindCell.type === '^' ||
      behindCell.type === 'door' ||
      (other.x === bx && other.y === by) ||
      nextBlocks.some((b, idx) => idx !== blockIdx && b.x === bx && b.y === by)
    ) {
      return { ...noop, blockedReason: 'block' };
    }

    pushed = true;
    let finalBx = bx;
    let finalBy = by;

    if (behindCell.type === 'tele' && behindCell.target) {
      const tx = behindCell.target.x;
      const ty = behindCell.target.y;
      const destFree =
        !(other.x === tx && other.y === ty) &&
        !nextBlocks.some((b, idx) => idx !== blockIdx && b.x === tx && b.y === ty);
      if (destFree) {
        finalBx = tx;
        finalBy = ty;
        blockTeleported = true;
      }
    }

    nextBlocks[blockIdx].x = finalBx;
    nextBlocks[blockIdx].y = finalBy;
  }

  const nextRed = isRed
    ? { ...state.red, x: nx, y: ny, dirX: dx, dirY: dy }
    : { ...state.red };
  const nextBlue = !isRed
    ? { ...state.blue, x: nx, y: ny, dirX: dx, dirY: dy }
    : { ...state.blue };

  const activeAfter = isRed ? nextRed : nextBlue;
  let died = false;
  let teleported = false;
  let status = 'playing';
  let deathInfo = null;

  if (targetCell.type === '^') {
    died = true;
    status = 'dead';
    deathInfo = {
      color: playerColor,
      x: nx,
      y: ny,
      timer: DEATH_RESET_DELAY
    };
  } else if (targetCell.type === 'tele' && targetCell.target) {
    const tx = targetCell.target.x;
    const ty = targetCell.target.y;
    const destOccupied =
      (other.x === tx && other.y === ty) ||
      nextBlocks.some((b) => b.x === tx && b.y === ty);
    if (!destOccupied) {
      activeAfter.x = tx;
      activeAfter.y = ty;
      teleported = true;
    }
  }

  const buttonsDown = computeButtonsDown(state.grid, nextBlocks, nextRed, nextBlue);
  const won =
    status === 'playing' &&
    isWinReached(
      state.grid,
      nextRed,
      nextBlue,
      buttonsDown,
      state.buttonIds,
      state.hasSharedDoor
    );
  if (won) {
    status = 'won';
  }

  const history = [...state.history, cloneSnapshot(state)];
  if (history.length > MAX_UNDO_HISTORY) {
    history.shift();
  }

  return {
    state: {
      ...state,
      red: nextRed,
      blue: nextBlue,
      blocks: nextBlocks,
      buttonsDown,
      moves: state.moves + 1,
      history,
      status,
      deathInfo
    },
    moved: true,
    pushed,
    teleported,
    blockTeleported,
    died,
    won,
    blockedReason: null
  };
}

/**
 * Reverts the last move from the undo history stack.
 */
export function undoMove(state) {
  if (state.status === 'won' || state.history.length === 0) {
    return { state, undone: false };
  }
  const history = state.history.slice(0, -1);
  const snap = state.history[state.history.length - 1];
  const buttonsDown = computeButtonsDown(state.grid, snap.blocks, snap.red, snap.blue);

  return {
    state: {
      ...state,
      red: { ...snap.red },
      blue: { ...snap.blue },
      blocks: snap.blocks.map((b) => ({ ...b })),
      buttonsDown,
      moves: snap.moves,
      history,
      status: 'playing',
      deathInfo: null
    },
    undone: true
  };
}

/**
 * Advances elapsed time and handles automatic spike-death reset.
 */
export function stepTwoMinds(state, dt) {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  if (state.status === 'playing') {
    return {
      state: { ...state, elapsedTime: state.elapsedTime + safeDt },
      restarted: false
    };
  }
  if (state.status === 'dead' && state.deathInfo) {
    const nextTimer = state.deathInfo.timer - safeDt;
    if (nextTimer <= 0) {
      return {
        state: createTwoMindsState(state.levelIndex, { attempts: state.attempts + 1 }),
        restarted: true
      };
    }
    return {
      state: {
        ...state,
        deathInfo: { ...state.deathInfo, timer: nextTimer }
      },
      restarted: false
    };
  }
  return { state, restarted: false };
}
