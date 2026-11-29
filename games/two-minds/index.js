import { COLS, LEVELS, ROWS, TILE } from './levels.js';
import {
  createTwoMindsState,
  isDoorOpen,
  stepTwoMinds,
  tryMove,
  undoMove
} from './logic.js';
import { createCoopSession, isInputFocused } from '../../src/core/coopSession.js';

const CANVAS_WIDTH = COLS * TILE;
const CANVAS_HEIGHT = ROWS * TILE;
const INITIAL_REPEAT_DELAY = 0.2;
const REPEAT_INTERVAL = 0.115;

const STRINGS = {
  ru: {
    p1: 'Красный:',
    p2: 'Синий:',
    p1Keys: 'W A S D (или Ц Ф Ы В)',
    p2Keys: '← ↑ → ↓',
    levelLabel: 'Уровень:',
    movesLabel: 'Ходы:',
    triesLabel: 'Попыток:',
    hudCleared: 'Пройдено',
    undoBtn: 'Отмена (Z)',
    restartBtn: 'Заново (R)',
    nextBtn: 'След. уровень →',
    bannerDead: (who) => `${who} наступил на шипы! Перезапуск…`,
    bannerDoorClosed: 'Дверь закрыта — нужна кнопка!',
    bannerWrongDoor: 'Это дверь другого игрока!',
    bannerLevelWon: (n) => `Уровень ${n} пройден!`,
    bannerAllWon: 'Все 5 уровней пройдены! Вы — мастера кооперации!',
    winTitle: 'Уровень пройден!',
    allWinTitle: 'Все уровни пройдены!',
    winStats: (moves, tries) => `Ходов: ${moves} · Попыток: ${tries}`,
    winHintNext: 'Нажмите N или Enter для следующего уровня, R — заново',
    winHintFinal: 'Вы прошли всю кампанию! Нажмите R для переигрывания',
    statusPlaying: 'Доведите Красного и Синего до выходов, помогая кнопками и ящиками',
    redName: 'Красный',
    blueName: 'Синий',
    doorSharedLabel: 'ОБА',
    touchUndo: 'Отмена'
  },
  en: {
    p1: 'Red:',
    p2: 'Blue:',
    p1Keys: 'W A S D',
    p2Keys: '← ↑ → ↓',
    levelLabel: 'Level:',
    movesLabel: 'Moves:',
    triesLabel: 'Tries:',
    hudCleared: 'Cleared',
    undoBtn: 'Undo (Z)',
    restartBtn: 'Restart (R)',
    nextBtn: 'Next level →',
    bannerDead: (who) => `${who} hit spikes! Resetting…`,
    bannerDoorClosed: 'Door locked — press the matching button!',
    bannerWrongDoor: 'That exit belongs to your partner!',
    bannerLevelWon: (n) => `Level ${n} cleared!`,
    bannerAllWon: 'All 5 levels cleared! True co-op mastery!',
    winTitle: 'Level Cleared!',
    allWinTitle: 'All Levels Cleared!',
    winStats: (moves, tries) => `Moves: ${moves} · Attempts: ${tries}`,
    winHintNext: 'Press N or Enter for the next level, or R to replay',
    winHintFinal: 'Campaign complete! Press R to play again',
    statusPlaying: 'Guide Red and Blue to their exits using buttons, crates, and portals',
    redName: 'Red',
    blueName: 'Blue',
    doorSharedLabel: '2P',
    touchUndo: 'Undo'
  }
};

export function mount(container, api) {
  const lang = api.lang === 'ru' ? 'ru' : 'en';
  const t = STRINGS[lang];

  let currentLevel = 0;
  let state = createTwoMindsState(currentLevel);
  const completedLevels = new Set();

  // Visual interpolation state for smooth grid gliding
  let visRed = { x: state.red.x, y: state.red.y };
  let visBlue = { x: state.blue.x, y: state.blue.y };
  let visBlocks = new Map(state.blocks.map((b) => [b.id, { x: b.x, y: b.y }]));

  let particles = [];
  let bannerText = state.subtitle[lang];
  let bannerColor = '#e2e8f0';
  let bannerTimer = 3.2;
  let shakeTimer = 0;
  let pulsePhase = 0;

  container.innerHTML = `
    <div class="tm-shell">
      <div class="rc-level-bar" role="tablist" aria-label="Puzzle levels">
        ${LEVELS.map(
          (lvl, idx) => `
          <button
            type="button"
            class="btn btn-pill rc-level-btn ${idx === currentLevel ? 'is-active' : ''}"
            data-lvl="${idx}"
          >
            <span>${lvl.title[lang]}</span>
          </button>
        `
        ).join('')}
      </div>

      <div class="dd-hud">
        <div class="cc-controls-group">
          <div><span class="tm-red-accent">${t.p1}</span> ${t.p1Keys}</div>
          <div><span class="tm-blue-accent">${t.p2}</span> ${t.p2Keys}</div>
        </div>
        <div class="dd-badges">
          <div class="dd-badge"><span>${t.levelLabel}</span> <strong data-role="tm-level">1 / ${LEVELS.length}</strong></div>
          <div class="dd-badge"><span>${t.movesLabel}</span> <strong data-role="tm-moves">0</strong></div>
          <div class="dd-badge"><span>${t.triesLabel}</span> <strong data-role="tm-tries">1</strong></div>
          <button type="button" class="btn rc-cp-btn" data-role="tm-undo">${t.undoBtn}</button>
          <button type="button" class="btn btn-primary is-hidden" data-role="tm-next">${t.nextBtn}</button>
        </div>
      </div>

      <div class="canvas-frame">
        <canvas class="tm-canvas" width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}"></canvas>
      </div>

      <div class="dd-touch-bar" aria-label="Touch controls for two players">
        <div class="tm-touch-dpad">
          <button type="button" class="dd-touch-btn is-tm-red tm-dpad-up" data-move="red:0:-1" aria-label="Red Up">&#9650;</button>
          <button type="button" class="dd-touch-btn is-tm-red tm-dpad-left" data-move="red:-1:0" aria-label="Red Left">&#9664;</button>
          <button type="button" class="dd-touch-btn is-tm-red tm-dpad-down" data-move="red:0:1" aria-label="Red Down">&#9660;</button>
          <button type="button" class="dd-touch-btn is-tm-red tm-dpad-right" data-move="red:1:0" aria-label="Red Right">&#9654;</button>
        </div>
        <div class="tm-touch-mid">
          <button type="button" class="dd-touch-btn" data-action="undo">${t.touchUndo}</button>
          <button type="button" class="dd-touch-btn" data-action="restart">↺</button>
        </div>
        <div class="tm-touch-dpad">
          <button type="button" class="dd-touch-btn is-tm-blue tm-dpad-up" data-move="blue:0:-1" aria-label="Blue Up">&#9650;</button>
          <button type="button" class="dd-touch-btn is-tm-blue tm-dpad-left" data-move="blue:-1:0" aria-label="Blue Left">&#9664;</button>
          <button type="button" class="dd-touch-btn is-tm-blue tm-dpad-down" data-move="blue:0:1" aria-label="Blue Down">&#9660;</button>
          <button type="button" class="dd-touch-btn is-tm-blue tm-dpad-right" data-move="blue:1:0" aria-label="Blue Right">&#9654;</button>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('.tm-canvas');
  const ctx = canvas.getContext('2d');
  const levelBar = container.querySelector('.rc-level-bar');
  const levelHud = container.querySelector('[data-role="tm-level"]');
  const movesHud = container.querySelector('[data-role="tm-moves"]');
  const triesHud = container.querySelector('[data-role="tm-tries"]');
  const undoBtn = container.querySelector('[data-role="tm-undo"]');
  const nextBtn = container.querySelector('[data-role="tm-next"]');
  const touchBar = container.querySelector('.dd-touch-bar');

  const keys = {};
  const activeTouchMoves = new Map();
  const repeatState = {
    red: { dir: null, timer: 0 },
    blue: { dir: null, timer: 0 }
  };
  let guestCanUndo = false;
  let rafId = null;
  let lastTime = 0;

  function buildSnapshot({ snapVis = false, teleportedColor = null, teleportedBlocks = [] } = {}) {
    return {
      levelIndex: currentLevel,
      red: state.red,
      blue: state.blue,
      blocks: state.blocks,
      buttonsDown: state.buttonsDown,
      moves: state.moves,
      elapsedTime: state.elapsedTime,
      attempts: state.attempts,
      status: state.status,
      deathInfo: state.deathInfo,
      canUndo: state.history.length > 0,
      completedLevels: [...completedLevels],
      snapVis,
      teleportedColor,
      teleportedBlocks
    };
  }

  function applyFx(name, d) {
    if (name === 'blocked') {
      if (d.reason === 'doorClosed') {
        api.audio.playTone(170, { type: 'square', duration: 0.08, gain: 0.045 });
        showBanner(t.bannerDoorClosed, '#fbbf24', 1.5);
      } else if (d.reason === 'wrongDoor') {
        api.audio.playTone(150, { type: 'square', duration: 0.08, gain: 0.045 });
        showBanner(t.bannerWrongDoor, '#f472b6', 1.5);
      }
    } else if (name === 'moveFx') {
      if (d.teleported) {
        spawnParticles(d.x, d.y, '#c084fc', 14, 150);
        api.audio.playTone(540, { type: 'sine', duration: 0.14, gain: 0.07, slideTo: 880 });
      } else if (d.pushed) {
        api.audio.playTone(190, { type: 'triangle', duration: 0.07, gain: 0.06, slideTo: 140 });
      } else if (!d.died) {
        api.audio.playTone(d.color === 'red' ? 360 : 420, { type: 'sine', duration: 0.035, gain: 0.03 });
      }
      for (const bt of d.blockTeleports ?? []) {
        spawnParticles(bt.x, bt.y, '#fbbf24', 14, 150);
        api.audio.playTone(460, { type: 'triangle', duration: 0.14, gain: 0.07, slideTo: 760 });
      }
      for (const btnPt of d.buttonSparks ?? []) {
        api.audio.playScore();
        spawnParticles(btnPt.x, btnPt.y, '#fbbf24', 10, 120);
      }
      if (d.died) {
        const who = d.color === 'red' ? t.redName : t.blueName;
        showBanner(t.bannerDead(who), '#fb7185', 1.2);
        shakeTimer = 0.22;
        spawnParticles(d.deathX, d.deathY, '#fb3758', 22, 190);
        api.audio.playLose();
      }
      if (d.won) {
        api.submitScore(completedLevels.size);
        spawnParticles(state.red.x, state.red.y, '#ff5a5a', 18, 170);
        spawnParticles(state.blue.x, state.blue.y, '#5aa7ff', 18, 170);
        api.audio.playWin();
        const allCleared = completedLevels.size >= LEVELS.length && currentLevel === LEVELS.length - 1;
        showBanner(
          allCleared ? t.bannerAllWon : t.bannerLevelWon(currentLevel + 1),
          '#34d399',
          4.0
        );
      }
    } else if (name === 'undo') {
      api.audio.playClick();
    } else if (name === 'selectLevel') {
      particles = [];
      shakeTimer = 0;
      showBanner(state.subtitle[lang], '#cbd5e1', 2.6);
    }
  }

  const session = createCoopSession(api, {
    onPeerReady() {
      session.sendSnapshot(buildSnapshot({ snapVis: true }), { immediate: true });
    },
    onRoleChange(snap) {
      if (snap.mode === 'local' || snap.role === 'host') {
        guestCanUndo = false;
      }
    },
    onAction(name, data) {
      if (name === 'tmMove') {
        handleMove('blue', Number(data.dx) || 0, Number(data.dy) || 0);
      } else if (name === 'undo') {
        handleUndo();
      } else if (name === 'restart') {
        selectLevel(currentLevel, { keepAttempts: true });
      } else if (name === 'selectLevel' && typeof data.idx === 'number') {
        selectLevel(data.idx);
      } else if (name === 'nextLevel') {
        if (currentLevel < LEVELS.length - 1) selectLevel(currentLevel + 1);
      }
    },
    onSnapshot(snap) {
      let switched = false;
      if (typeof snap.levelIndex === 'number' && snap.levelIndex !== currentLevel) {
        currentLevel = snap.levelIndex;
        state = createTwoMindsState(currentLevel);
        particles = [];
        shakeTimer = 0;
        switched = true;
      }
      if (Array.isArray(snap.completedLevels)) {
        completedLevels.clear();
        for (const id of snap.completedLevels) completedLevels.add(id);
        renderLevelButtons();
      } else if (switched) {
        renderLevelButtons();
      }

      state.red = { ...snap.red };
      state.blue = { ...snap.blue };
      state.blocks = snap.blocks.map((b) => ({ ...b }));
      state.buttonsDown = { ...snap.buttonsDown };
      state.moves = snap.moves;
      state.elapsedTime = snap.elapsedTime;
      state.attempts = snap.attempts;
      state.status = snap.status;
      state.deathInfo = snap.deathInfo ? { ...snap.deathInfo } : null;
      guestCanUndo = Boolean(snap.canUndo);

      if (switched || snap.snapVis) {
        snapVisuals();
        if (switched) showBanner(state.subtitle[lang], '#cbd5e1', 2.6);
      } else {
        if (snap.teleportedColor === 'red') {
          visRed.x = state.red.x;
          visRed.y = state.red.y;
        } else if (snap.teleportedColor === 'blue') {
          visBlue.x = state.blue.x;
          visBlue.y = state.blue.y;
        }
        for (const bid of snap.teleportedBlocks ?? []) {
          const blk = state.blocks.find((b) => b.id === bid);
          if (blk) visBlocks.set(blk.id, { x: blk.x, y: blk.y });
        }
      }
      syncHud();
    },
    onFx: applyFx
  });

  function snapVisuals() {
    visRed = { x: state.red.x, y: state.red.y };
    visBlue = { x: state.blue.x, y: state.blue.y };
    visBlocks = new Map(state.blocks.map((b) => [b.id, { x: b.x, y: b.y }]));
  }

  function spawnParticles(gx, gy, color, count, speed = 130) {
    const cx = (gx + 0.5) * TILE;
    const cy = (gy + 0.5) * TILE;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.32 + Math.random() * 0.28,
        maxLife: 0.6,
        color,
        size: 3 + Math.random() * 3.5
      });
    }
  }

  function showBanner(text, color = '#e2e8f0', duration = 2.0) {
    bannerText = text;
    bannerColor = color;
    bannerTimer = duration;
  }

  function renderLevelButtons() {
    levelBar.querySelectorAll('[data-lvl]').forEach((btn) => {
      const idx = Number(btn.dataset.lvl);
      btn.classList.toggle('is-active', idx === currentLevel);
      btn.classList.toggle('is-done', completedLevels.has(LEVELS[idx].id));
    });
  }

  function syncHud() {
    levelHud.textContent = `${currentLevel + 1} / ${LEVELS.length}`;
    movesHud.textContent = String(state.moves);
    triesHud.textContent = String(state.attempts);
    const canUndo = session.isGuest() ? guestCanUndo : state.history.length > 0;
    undoBtn.disabled = !canUndo || state.status === 'won';
    nextBtn.classList.toggle(
      'is-hidden',
      !(state.status === 'won' && currentLevel < LEVELS.length - 1)
    );
    api.setHud({
      scoreLabel: t.hudCleared,
      scoreValue: `${completedLevels.size}/${LEVELS.length}`,
      statusText: state.status === 'won' ? t.bannerLevelWon(currentLevel + 1) : state.subtitle[lang]
    });
  }

  function selectLevel(idx, { keepAttempts = false } = {}) {
    if (session.isGuest()) {
      session.sendAction('selectLevel', { idx });
      return;
    }
    currentLevel = Math.max(0, Math.min(LEVELS.length - 1, idx));
    const attempts = keepAttempts ? state.attempts + 1 : 1;
    state = createTwoMindsState(currentLevel, { attempts });
    particles = [];
    shakeTimer = 0;
    snapVisuals();
    renderLevelButtons();
    showBanner(state.subtitle[lang], '#cbd5e1', 2.6);
    syncHud();
    session.sendFx('selectLevel');
    session.sendSnapshot(buildSnapshot({ snapVis: true }), { immediate: true });
  }

  function handleMove(color, dx, dy) {
    if (session.isGuest()) {
      if (color === 'blue') {
        session.sendAction('tmMove', { dx, dy });
      }
      return;
    }

    const prevButtons = { ...state.buttonsDown };
    const prevBlocks = new Map(state.blocks.map((b) => [b.id, { x: b.x, y: b.y }]));
    const res = tryMove(state, color, dx, dy);

    if (!res.moved) {
      if (res.blockedReason === 'doorClosed') {
        api.audio.playTone(170, { type: 'square', duration: 0.08, gain: 0.045 });
        showBanner(t.bannerDoorClosed, '#fbbf24', 1.5);
        session.sendFx('blocked', { reason: 'doorClosed' });
      } else if (res.blockedReason === 'wrongDoor') {
        api.audio.playTone(150, { type: 'square', duration: 0.08, gain: 0.045 });
        showBanner(t.bannerWrongDoor, '#f472b6', 1.5);
        session.sendFx('blocked', { reason: 'wrongDoor' });
      }
      return;
    }

    state = res.state;
    const teleportedBlocks = [];
    const blockTeleports = [];
    const buttonSparks = [];

    // Snap interpolated position immediately if teleported so player doesn't streak across the map
    if (res.teleported) {
      const target = color === 'red' ? state.red : state.blue;
      const vis = color === 'red' ? visRed : visBlue;
      vis.x = target.x;
      vis.y = target.y;
      spawnParticles(target.x, target.y, '#c084fc', 14, 150);
      api.audio.playTone(540, { type: 'sine', duration: 0.14, gain: 0.07, slideTo: 880 });
    } else if (res.pushed) {
      api.audio.playTone(190, { type: 'triangle', duration: 0.07, gain: 0.06, slideTo: 140 });
    } else if (!res.died) {
      api.audio.playTone(color === 'red' ? 360 : 420, { type: 'sine', duration: 0.035, gain: 0.03 });
    }

    if (res.blockTeleported) {
      for (const b of state.blocks) {
        const old = prevBlocks.get(b.id);
        if (old && Math.abs(old.x - b.x) + Math.abs(old.y - b.y) > 1) {
          visBlocks.set(b.id, { x: b.x, y: b.y });
          teleportedBlocks.push(b.id);
          blockTeleports.push({ x: b.x, y: b.y });
          spawnParticles(b.x, b.y, '#fbbf24', 14, 150);
          api.audio.playTone(460, { type: 'triangle', duration: 0.14, gain: 0.07, slideTo: 760 });
        }
      }
    }

    // Check newly pressed buttons
    for (const id of ['1', '2', '3']) {
      if (state.buttonsDown[id] && !prevButtons[id]) {
        api.audio.playScore();
        for (const p of [state.red, state.blue, ...state.blocks]) {
          const cell = state.grid[p.y]?.[p.x];
          if (cell?.type === 'btn' && cell.id === id) {
            spawnParticles(p.x, p.y, '#fbbf24', 10, 120);
            buttonSparks.push({ x: p.x, y: p.y });
          }
        }
      }
    }

    if (res.died) {
      const who = color === 'red' ? t.redName : t.blueName;
      showBanner(t.bannerDead(who), '#fb7185', 1.2);
      shakeTimer = 0.22;
      spawnParticles(state.deathInfo.x, state.deathInfo.y, '#fb3758', 22, 190);
      api.audio.playLose();
    }

    if (res.won) {
      completedLevels.add(state.levelId);
      api.submitScore(completedLevels.size);
      renderLevelButtons();
      spawnParticles(state.red.x, state.red.y, '#ff5a5a', 18, 170);
      spawnParticles(state.blue.x, state.blue.y, '#5aa7ff', 18, 170);
      api.audio.playWin();
      const allCleared = completedLevels.size >= LEVELS.length && currentLevel === LEVELS.length - 1;
      showBanner(
        allCleared ? t.bannerAllWon : t.bannerLevelWon(currentLevel + 1),
        '#34d399',
        4.0
      );
    }

    syncHud();

    const targetPos = color === 'red' ? state.red : state.blue;
    session.sendSnapshot(
      buildSnapshot({
        teleportedColor: res.teleported ? color : null,
        teleportedBlocks
      }),
      { immediate: true }
    );
    session.sendFx('moveFx', {
      color,
      x: targetPos.x,
      y: targetPos.y,
      teleported: res.teleported,
      pushed: res.pushed,
      died: res.died,
      deathX: state.deathInfo?.x ?? targetPos.x,
      deathY: state.deathInfo?.y ?? targetPos.y,
      won: res.won,
      blockTeleports,
      buttonSparks
    });
  }

  function handleUndo() {
    if (session.isGuest()) {
      session.sendAction('undo');
      return;
    }
    const res = undoMove(state);
    if (!res.undone) return;
    state = res.state;
    snapVisuals();
    api.audio.playClick();
    syncHud();
    session.sendFx('undo');
    session.sendSnapshot(buildSnapshot({ snapVis: true }), { immediate: true });
  }

  function getActiveDir(color) {
    const role = session.getRole();
    const readWasd = () => {
      if (keys.KeyW) return [0, -1];
      if (keys.KeyS) return [0, 1];
      if (keys.KeyA) return [-1, 0];
      if (keys.KeyD) return [1, 0];
      return null;
    };
    const readArrows = () => {
      if (keys.ArrowUp) return [0, -1];
      if (keys.ArrowDown) return [0, 1];
      if (keys.ArrowLeft) return [-1, 0];
      if (keys.ArrowRight) return [1, 0];
      return null;
    };

    if (role === 'host') {
      if (color === 'red') return readArrows() ?? readWasd();
      return null;
    }
    if (role === 'guest') {
      if (color === 'blue') return readArrows() ?? readWasd();
      return null;
    }
    return color === 'red' ? readWasd() : readArrows();
  }

  function updatePlayerRepeat(color, dt) {
    const dir = getActiveDir(color);
    const rs = repeatState[color];
    if (!dir) {
      rs.dir = null;
      rs.timer = 0;
      return;
    }
    const key = `${dir[0]},${dir[1]}`;
    if (rs.dir !== key) {
      rs.dir = key;
      rs.timer = INITIAL_REPEAT_DELAY;
      return;
    }
    rs.timer -= dt;
    if (rs.timer <= 0) {
      rs.timer = REPEAT_INTERVAL;
      handleMove(color, dir[0], dir[1]);
    }
  }

  function drawCharacter(vis, color, dirX, dirY, isDead, scale = 1, offsetX = 0) {
    const cx = (vis.x + 0.5) * TILE + offsetX;
    const cy = (vis.y + 0.5) * TILE;
    const radius = 16 * scale;
    const fill = color === 'red' ? '#ff5a5a' : '#5aa7ff';
    const rim = color === 'red' ? '#fda4af' : '#bae6fd';

    ctx.save();
    if (isDead) {
      ctx.globalAlpha = 0.55;
    }

    // Soft glow
    ctx.fillStyle = color === 'red' ? 'rgba(255,90,90,0.22)' : 'rgba(90,167,255,0.22)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = fill;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Expressive eyes looking toward movement direction
    const lookX = dirX * 2.2 * scale;
    const lookY = dirY * 2.2 * scale;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 5 * scale + lookX, cy - 2.5 * scale + lookY, 3.2 * scale, 0, Math.PI * 2);
    ctx.arc(cx + 5 * scale + lookX, cy - 2.5 * scale + lookY, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx - 5 * scale + lookX * 1.4, cy - 2.5 * scale + lookY * 1.4, 1.5 * scale, 0, Math.PI * 2);
    ctx.arc(cx + 5 * scale + lookX * 1.4, cy - 2.5 * scale + lookY * 1.4, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    ctx.save();
    if (shakeTimer > 0) {
      const mag = 5 * (shakeTimer / 0.22);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // Floor background
    ctx.fillStyle = '#121620';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle tile checkerboard
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#161b28' : '#131723';
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      }
    }

    // Static grid elements
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const c = state.grid[y][x];
        const px = x * TILE;
        const py = y * TILE;

        if (c.type === '#') {
          ctx.fillStyle = '#283044';
          ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
          ctx.fillStyle = '#333d56';
          ctx.fillRect(px + 2, py + 2, TILE - 4, 6);
          ctx.strokeStyle = '#1a202e';
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
        } else if (c.type === '^') {
          // Hazard spikes
          ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
          ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
          ctx.fillStyle = '#fb3758';
          const spikes = [px + 13, px + 25, px + 37];
          for (const sx of spikes) {
            ctx.beginPath();
            ctx.moveTo(sx - 7, py + TILE - 8);
            ctx.lineTo(sx, py + 11);
            ctx.lineTo(sx + 7, py + TILE - 8);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = '#fda4af';
          for (const sx of spikes) {
            ctx.beginPath();
            ctx.moveTo(sx - 2, py + TILE - 12);
            ctx.lineTo(sx, py + 15);
            ctx.lineTo(sx + 1, py + TILE - 12);
            ctx.closePath();
            ctx.fill();
          }
        } else if (c.type === 'btn') {
          const pressed = Boolean(state.buttonsDown[c.id]);
          const ringColor =
            c.id === '1' ? '#ff5a5a' : c.id === '2' ? '#5aa7ff' : '#fbbf24';
          ctx.fillStyle = '#1f2536';
          ctx.fillRect(px + 7, py + 7, TILE - 14, TILE - 14);
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = pressed ? 2.5 : 1.5;
          ctx.strokeRect(px + 7.5, py + 7.5, TILE - 15, TILE - 15);

          ctx.fillStyle = pressed ? '#fbbf24' : '#78622a';
          const plateY = pressed ? py + 31 : py + 26;
          ctx.fillRect(px + 12, plateY, TILE - 24, 9);

          ctx.fillStyle = pressed ? '#fef08a' : '#cbd5e1';
          ctx.font = 'bold 13px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(c.id, px + TILE / 2, py + 22);
          ctx.textAlign = 'left';
        } else if (c.type === 'door') {
          const open = isDoorOpen(c, state.buttonsDown, state.buttonIds);
          const color =
            c.need === 'red' ? '#ff5a5a' : c.need === 'blue' ? '#5aa7ff' : '#34d399';
          const dark =
            c.need === 'red' ? '#3b151c' : c.need === 'blue' ? '#152744' : '#11382d';

          ctx.fillStyle = open ? 'rgba(16, 185, 129, 0.16)' : dark;
          ctx.fillRect(px + 5, py + 5, TILE - 10, TILE - 10);
          ctx.strokeStyle = open ? color : '#64748b';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(px + 5.5, py + 5.5, TILE - 11, TILE - 11);

          if (open) {
            // Swirling open portal frame
            const pulse = 0.5 + 0.5 * Math.sin(pulsePhase * 4);
            ctx.strokeStyle = color;
            ctx.globalAlpha = 0.35 + pulse * 0.45;
            ctx.beginPath();
            ctx.arc(px + TILE / 2, py + TILE / 2, 11 + pulse * 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
          } else {
            // Locked bars
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(px + 16, py + 8);
            ctx.lineTo(px + 16, py + TILE - 8);
            ctx.moveTo(px + 34, py + 8);
            ctx.lineTo(px + 34, py + TILE - 8);
            ctx.stroke();
          }

          ctx.fillStyle = open ? '#ffffff' : color;
          ctx.font = 'bold 11px ui-monospace, monospace';
          ctx.textAlign = 'center';
          const badge =
            c.need === 'red' ? '1' : c.need === 'blue' ? '2' : t.doorSharedLabel;
          ctx.fillText(badge, px + TILE / 2, py + TILE / 2 + 4);
          ctx.textAlign = 'left';
        } else if (c.type === 'tele') {
          const cx = px + TILE / 2;
          const cy = py + TILE / 2;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(pulsePhase * 1.6);
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, 17, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
          ctx.beginPath();
          ctx.arc(cx, cy, 13, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#f5d0fe';
          ctx.font = 'bold 13px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(c.pair, cx, cy + 4.5);
          ctx.textAlign = 'left';
        }
      }
    }

    // Crates
    for (const b of state.blocks) {
      const vb = visBlocks.get(b.id) ?? { x: b.x, y: b.y };
      const px = vb.x * TILE;
      const py = vb.y * TILE;
      const onBtn = state.grid[b.y]?.[b.x]?.type === 'btn';

      ctx.fillStyle = onBtn ? '#d99b38' : '#b88246';
      ctx.fillRect(px + 5, py + 5, TILE - 10, TILE - 10);
      ctx.strokeStyle = onBtn ? '#fde047' : '#6b4720';
      ctx.lineWidth = onBtn ? 2.5 : 2;
      ctx.strokeRect(px + 5.5, py + 5.5, TILE - 11, TILE - 11);

      // Diagonal crate brace
      ctx.strokeStyle = onBtn ? 'rgba(254, 240, 138, 0.65)' : 'rgba(90, 56, 20, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 9, py + 9);
      ctx.lineTo(px + TILE - 9, py + TILE - 9);
      ctx.moveTo(px + TILE - 9, py + 9);
      ctx.lineTo(px + 9, py + TILE - 9);
      ctx.stroke();
    }

    // Players (side-by-side offset if sharing door D)
    const sharingTile =
      Math.abs(visRed.x - visBlue.x) < 0.35 && Math.abs(visRed.y - visBlue.y) < 0.35;
    if (sharingTile) {
      drawCharacter(
        visRed,
        'red',
        state.red.dirX,
        state.red.dirY,
        state.status === 'dead' && state.deathInfo?.color === 'red',
        0.78,
        -10
      );
      drawCharacter(
        visBlue,
        'blue',
        state.blue.dirX,
        state.blue.dirY,
        state.status === 'dead' && state.deathInfo?.color === 'blue',
        0.78,
        10
      );
    } else {
      drawCharacter(
        visRed,
        'red',
        state.red.dirX,
        state.red.dirY,
        state.status === 'dead' && state.deathInfo?.color === 'red'
      );
      drawCharacter(
        visBlue,
        'blue',
        state.blue.dirX,
        state.blue.dirY,
        state.status === 'dead' && state.deathInfo?.color === 'blue'
      );
    }

    // Particles
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // Win overlay
    if (state.status === 'won') {
      ctx.fillStyle = 'rgba(11, 15, 25, 0.72)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      const isFinal = currentLevel === LEVELS.length - 1;

      ctx.textAlign = 'center';
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillText(isFinal ? t.allWinTitle : t.winTitle, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 22);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillText(t.winStats(state.moves, state.attempts), CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 12);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(
        isFinal ? t.winHintFinal : t.winHintNext,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2 + 44
      );
      ctx.textAlign = 'left';
    } else if (bannerTimer > 0 && bannerText) {
      const alpha = Math.min(1, bannerTimer * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(11, 15, 25, 0.78)';
      ctx.fillRect(0, CANVAS_HEIGHT - 36, CANVAS_WIDTH, 36);
      ctx.fillStyle = bannerColor;
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(bannerText, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 13);
      ctx.restore();
    }

    ctx.restore();
  }

  function tick(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    pulsePhase += dt;

    if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    updatePlayerRepeat('red', dt);
    updatePlayerRepeat('blue', dt);

    if (!session.isGuest()) {
      const stepRes = stepTwoMinds(state, dt);
      state = stepRes.state;
      if (stepRes.restarted) {
        snapVisuals();
        syncHud();
        session.sendSnapshot(buildSnapshot({ snapVis: true }), { immediate: true });
      }
    }

    // Smooth visual interpolation
    const alpha = 1 - Math.exp(-26 * dt);
    visRed.x += (state.red.x - visRed.x) * alpha;
    visRed.y += (state.red.y - visRed.y) * alpha;
    visBlue.x += (state.blue.x - visBlue.x) * alpha;
    visBlue.y += (state.blue.y - visBlue.y) * alpha;
    for (const b of state.blocks) {
      const vb = visBlocks.get(b.id);
      if (vb) {
        vb.x += (b.x - vb.x) * alpha;
        vb.y += (b.y - vb.y) * alpha;
      } else {
        visBlocks.set(b.id, { x: b.x, y: b.y });
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    draw();
    rafId = requestAnimationFrame(tick);
  }

  function onKeyDown(e) {
    if (isInputFocused(e)) return;
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    const firstPress = !keys[code];
    keys[code] = true;
    if (!firstPress) return;

    if ((code === 'KeyN' || code === 'Enter') && state.status === 'won') {
      if (session.isGuest()) {
        session.sendAction('nextLevel');
      } else if (currentLevel < LEVELS.length - 1) {
        selectLevel(currentLevel + 1);
      }
      return;
    }

    const mapped = session.mapKey(code);
    if (mapped && mapped.action !== 'fire') {
      const color = mapped.player === 'p1' ? 'red' : 'blue';
      if (mapped.action === 'up') handleMove(color, 0, -1);
      else if (mapped.action === 'down') handleMove(color, 0, 1);
      else if (mapped.action === 'left') handleMove(color, -1, 0);
      else if (mapped.action === 'right') handleMove(color, 1, 0);
    } else if (code === 'KeyZ' || code === 'Backspace') {
      e.preventDefault();
      handleUndo();
    } else if (code === 'KeyR') {
      selectLevel(currentLevel, { keepAttempts: true });
    }
  }

  function onKeyUp(e) {
    keys[e.code] = false;
  }

  function onBlur() {
    for (const k of Object.keys(keys)) {
      keys[k] = false;
    }
  }

  function onLevelBarClick(e) {
    const btn = e.target.closest('[data-lvl]');
    if (!btn) return;
    api.audio.playClick();
    selectLevel(Number(btn.dataset.lvl));
  }

  function onNextClick() {
    if (session.isGuest()) {
      session.sendAction('nextLevel');
      return;
    }
    if (currentLevel < LEVELS.length - 1) {
      api.audio.playClick();
      selectLevel(currentLevel + 1);
    }
  }

  function onTouchPointerDown(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.action === 'undo') {
      handleUndo();
      return;
    }
    if (btn.dataset.action === 'restart') {
      api.audio.playClick();
      selectLevel(currentLevel, { keepAttempts: true });
      return;
    }
    if (btn.dataset.move) {
      const [color, dxStr, dyStr] = btn.dataset.move.split(':');
      if (session.isHost() && color === 'blue') return;
      const dx = Number(dxStr);
      const dy = Number(dyStr);
      handleMove(color, dx, dy);
      activeTouchMoves.set(e.pointerId, { color, dx, dy });
    }
  }

  function onGlobalPointerEnd(e) {
    activeTouchMoves.delete(e.pointerId);
  }

  levelBar.addEventListener('click', onLevelBarClick);
  undoBtn.addEventListener('click', handleUndo);
  nextBtn.addEventListener('click', onNextClick);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  touchBar.addEventListener('pointerdown', onTouchPointerDown);
  window.addEventListener('pointerup', onGlobalPointerEnd);
  window.addEventListener('pointercancel', onGlobalPointerEnd);

  renderLevelButtons();
  syncHud();
  draw();
  rafId = requestAnimationFrame(tick);

  return {
    restart() {
      selectLevel(currentLevel, { keepAttempts: true });
    },
    unmount() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      session.destroy();
      activeTouchMoves.clear();
      levelBar.removeEventListener('click', onLevelBarClick);
      undoBtn.removeEventListener('click', handleUndo);
      nextBtn.removeEventListener('click', onNextClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      touchBar.removeEventListener('pointerdown', onTouchPointerDown);
      window.removeEventListener('pointerup', onGlobalPointerEnd);
      window.removeEventListener('pointercancel', onGlobalPointerEnd);
    }
  };
}
