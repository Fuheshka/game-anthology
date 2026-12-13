import { LEVELS } from './levels.js';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  ROPE_MAX_LEN,
  createRopeClimbState,
  getActiveCheckpoint,
  getAltitudeMeters,
  getCurrentSectorIndex,
  loadCheckpoint,
  stepRopeClimb,
  tryJumpOrPull
} from './logic.js';
import { createCoopSession, isInputFocused, smoothEntity } from '../../src/core/coopSession.js';

const STRINGS = {
  ru: {
    p1: 'И1:',
    p2: 'И2:',
    p1Keys: 'A/D — ход, W — прыжок/тяга, S — якорь',
    p2Keys: '←/→ — ход, ↑ — прыжок/тяга, ↓ — якорь',
    sectorLabel: 'Сектор:',
    altLabel: 'Высота:',
    starsLabel: 'Звёзды:',
    failsLabel: 'Срывов:',
    timeLabel: 'Время:',
    checkpointBtn: 'Чекпоинт (C)',
    nextLevelBtn: 'Следующий уровень →',
    hudHeight: 'Высота',
    anchorTag: '[ЯКОРЬ]',
    windCalm: 'Ветер: штиль',
    windRight: 'Ветер вправо',
    windLeft: 'Ветер влево',
    bannerStart: 'Старт восхождения! Удачи связке!',
    bannerRollback: 'Откат на',
    bannerCheckpoint: 'Достигнут',
    bannerWon: 'Вершина покорена! Легендарная связка!',
    statusPlaying: 'Поднимайтесь в связке и ставьте якорь (S / ↓) при страховке!',
    statusWon: 'Вершина покорена! Выберите следующий маршрут или нажмите R',
    winTitle: 'Вершина покорена!',
    winStats: (time, fails, stars, totalStars) =>
      `Время: ${time} · Откатов: ${fails} · Звёзды: ${stars}/${totalStars}`,
    winHintNext: 'Нажмите N для следующего уровня или R, чтобы пройти заново',
    winHintFinal: 'Все вершины пройдены! Нажмите R для повторного забега',
    jump: 'Прыг',
    anchor: 'Якорь',
    p1Short: 'И1',
    p2Short: 'И2'
  },
  en: {
    p1: 'P1:',
    p2: 'P2:',
    p1Keys: 'A/D — move, W — jump/pull, S — anchor',
    p2Keys: '←/→ — move, ↑ — jump/pull, ↓ — anchor',
    sectorLabel: 'Sector:',
    altLabel: 'Height:',
    starsLabel: 'Stars:',
    failsLabel: 'Falls:',
    timeLabel: 'Time:',
    checkpointBtn: 'Checkpoint (C)',
    nextLevelBtn: 'Next level →',
    hudHeight: 'Altitude',
    anchorTag: '[ANCHOR]',
    windCalm: 'Wind: calm',
    windRight: 'Wind right',
    windLeft: 'Wind left',
    bannerStart: 'Climb started! Work together!',
    bannerRollback: 'Rolled back to',
    bannerCheckpoint: 'Reached',
    bannerWon: 'Summit conquered! Legendary rope team!',
    statusPlaying: 'Climb together and hold Anchor (S / ↓) to belay your partner!',
    statusWon: 'Summit reached! Pick the next expedition or press R',
    winTitle: 'Summit Conquered!',
    winStats: (time, fails, stars, totalStars) =>
      `Time: ${time} · Falls: ${fails} · Stars: ${stars}/${totalStars}`,
    winHintNext: 'Press N for the next level or R to replay this climb',
    winHintFinal: 'All peaks conquered! Press R to climb again',
    jump: 'Jump',
    anchor: 'Anchor',
    p1Short: 'P1',
    p2Short: 'P2'
  }
};

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function mount(container, api) {
  const lang = api.lang === 'ru' ? 'ru' : 'en';
  const t = STRINGS[lang];

  let currentLevelId = LEVELS[0].id;
  let state = createRopeClimbState(currentLevelId);
  const completedLevels = new Set();
  const windStreaks = Array.from({ length: 28 }, (_, i) => ({
    x: (i * 97) % CANVAS_WIDTH,
    y: (i * 53) % CANVAS_HEIGHT,
    len: 28 + (i % 4) * 16,
    speedMul: 0.75 + (i % 5) * 0.15
  }));

  container.innerHTML = `
    <div class="rc-shell">
      <div class="rc-level-bar" role="tablist" aria-label="Expedition levels">
        ${LEVELS.map(
          (lvl) => `
          <button
            type="button"
            class="btn btn-pill rc-level-btn ${lvl.id === currentLevelId ? 'is-active' : ''}"
            data-level="${lvl.id}"
          >
            <span>${lvl.title[lang]}</span>
            <small class="rc-level-badge">${lvl.badge[lang]}</small>
          </button>
        `
        ).join('')}
      </div>

      <div class="dd-hud">
        <div class="cc-controls-group">
          <div><span class="p1-accent">${t.p1}</span> ${t.p1Keys}</div>
          <div><span class="p2-accent">${t.p2}</span> ${t.p2Keys}</div>
        </div>
        <div class="dd-badges">
          <div class="dd-badge"><span>${t.sectorLabel}</span> <strong data-role="rc-sector">1 / ${state.totalSectors}</strong></div>
          <div class="dd-badge"><span>${t.altLabel}</span> <strong data-role="rc-alt">0 m</strong></div>
          <div class="dd-badge"><span>${t.starsLabel}</span> <strong data-role="rc-stars">0 / ${state.stars.length}</strong></div>
          <div class="dd-badge"><span>${t.failsLabel}</span> <strong data-role="rc-fails">0</strong></div>
          <div class="dd-badge"><span>${t.timeLabel}</span> <strong data-role="rc-time">00:00</strong></div>
          <button type="button" class="btn rc-cp-btn" data-role="rc-cp">${t.checkpointBtn}</button>
          <button type="button" class="btn btn-primary is-hidden" data-role="rc-next">${t.nextLevelBtn}</button>
        </div>
      </div>

      <div class="canvas-frame">
        <canvas class="rc-canvas" width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}"></canvas>
      </div>

      <div class="dd-touch-bar" aria-label="Touch controls for two climbers">
        <div class="dd-touch-group">
          <button type="button" class="dd-touch-btn is-p1" data-key="KeyA" aria-label="P1 Left">&#9664;</button>
          <button type="button" class="dd-touch-btn is-p1" data-action="jump-p1">${t.jump} 1</button>
          <button type="button" class="dd-touch-btn is-p1" data-key="KeyS">${t.anchor}</button>
          <button type="button" class="dd-touch-btn is-p1" data-key="KeyD" aria-label="P1 Right">&#9654;</button>
        </div>
        <div class="dd-touch-group">
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowLeft" aria-label="P2 Left">&#9664;</button>
          <button type="button" class="dd-touch-btn is-p2" data-action="jump-p2">${t.jump} 2</button>
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowDown">${t.anchor}</button>
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowRight" aria-label="P2 Right">&#9654;</button>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('.rc-canvas');
  const ctx = canvas.getContext('2d');
  const levelBar = container.querySelector('.rc-level-bar');
  const sectorHud = container.querySelector('[data-role="rc-sector"]');
  const altHud = container.querySelector('[data-role="rc-alt"]');
  const starsHud = container.querySelector('[data-role="rc-stars"]');
  const failsHud = container.querySelector('[data-role="rc-fails"]');
  const timeHud = container.querySelector('[data-role="rc-time"]');
  const cpBtn = container.querySelector('[data-role="rc-cp"]');
  const nextBtn = container.querySelector('[data-role="rc-next"]');
  const touchBar = container.querySelector('.dd-touch-bar');

  const keys = {};
  const activeTouchKeys = new Map();
  let guestTarget = null;
  let particles = [];
  let rafId = null;
  let lastTime = 0;
  const pendingTimeouts = new Set();

  function buildSnapshot() {
    const dynamicPlatforms = [];
    for (let i = 0; i < state.platforms.length; i++) {
      const pl = state.platforms[i];
      if (pl.type === 'moving' || pl.type === 'crumble') {
        dynamicPlatforms.push([
          i,
          pl.x,
          pl.y,
          pl.dx || 0,
          pl.isBroken ? 1 : 0,
          pl.brokenTimer || 0,
          pl.respawnTimer || 0
        ]);
      }
    }
    return {
      levelId: currentLevelId,
      p1: state.p1,
      p2: state.p2,
      cameraY: state.cameraY,
      elapsedTime: state.elapsedTime,
      failCount: state.failCount,
      starsCollected: state.starsCollected,
      maxAltitudeMeters: state.maxAltitudeMeters,
      worldTime: state.worldTime,
      activeCheckpointIndex: state.activeCheckpointIndex,
      gameState: state.gameState,
      bannerEvent: state.bannerEvent,
      bannerTimer: state.bannerTimer,
      completedLevels: [...completedLevels],
      starsFlags: state.stars.map((s) => (s.collected ? 1 : 0)),
      cpFlags: state.checkpoints.map((c) => (c.reached ? 1 : 0)),
      dynamicPlatforms
    };
  }

  function applyFx(name, d) {
    if (name === 'jump') {
      playTone(d.isBounce ? 280 : 250, 'triangle', 0.12, 0.075, d.isBounce ? 680 : 470);
      spawnParticles(d.x, d.y, d.color, 7, 150);
    } else if (name === 'pull') {
      playTone(390, 'sine', 0.1, 0.065, 580);
      spawnParticles(d.x, d.y, '#fde68a', 6, 120);
    } else if (name === 'bounce') {
      playTone(270, 'sine', 0.16, 0.085, 660);
      spawnParticles(d.x, d.y, '#34d399', 10, 175);
    } else if (name === 'crumble') {
      playTone(130, 'sawtooth', 0.15, 0.07, 65);
      spawnParticles(d.x, d.y, '#c084fc', 12, 170);
    } else if (name === 'land') {
      playTone(115, 'sine', 0.07, 0.045);
    } else if (name === 'star') {
      playTone(740, 'triangle', 0.12, 0.08, 1080);
      spawnParticles(d.x, d.y, '#fbbf24', 14, 190);
    } else if (name === 'checkpoint') {
      playTone(523, 'triangle', 0.12, 0.08);
      const tid = setTimeout(() => playTone(659, 'triangle', 0.12, 0.08), 100);
      pendingTimeouts.add(tid);
      spawnParticles(d.x, d.y, '#2dd4bf', 18, 210);
    } else if (name === 'rollback') {
      particles = [];
      playTone(170, 'sawtooth', 0.18, 0.08, 80);
    } else if (name === 'selectLevel') {
      particles = [];
      playTone(440, 'triangle', 0.12, 0.07, 620);
    } else if (name === 'won') {
      playTone(523, 'triangle', 0.15, 0.09);
      const t1 = setTimeout(() => playTone(659, 'triangle', 0.15, 0.09), 120);
      const t2 = setTimeout(() => playTone(784, 'triangle', 0.28, 0.1), 240);
      pendingTimeouts.add(t1);
      pendingTimeouts.add(t2);
    }
  }

  const session = createCoopSession(api, {
    onPeerReady() {
      session.sendSnapshot(buildSnapshot(), { immediate: true });
    },
    onRoleChange(snap) {
      if (snap.mode === 'local' || snap.role === 'host') {
        guestTarget = null;
      }
    },
    onAction(name, data) {
      if (name === 'jump') handleJumpOrPull('p2');
      else if (name === 'rollback') handleRollback();
      else if (name === 'restart') selectLevel(currentLevelId);
      else if (name === 'selectLevel' && data.levelId) selectLevel(data.levelId);
      else if (name === 'nextLevel') {
        const nextLvl = getNextLevel();
        if (nextLvl) selectLevel(nextLvl.id);
      }
    },
    onSnapshot(snap) {
      let levelSwitched = false;
      if (snap.levelId && snap.levelId !== currentLevelId) {
        currentLevelId = snap.levelId;
        state = createRopeClimbState(currentLevelId);
        particles = [];
        guestTarget = null;
        levelSwitched = true;
      }
      if (Array.isArray(snap.completedLevels)) {
        completedLevels.clear();
        for (const id of snap.completedLevels) completedLevels.add(id);
        renderLevelButtons();
      } else if (levelSwitched) {
        renderLevelButtons();
      }

      if (Array.isArray(snap.starsFlags)) {
        for (let i = 0; i < state.stars.length; i++) {
          state.stars[i].collected = Boolean(snap.starsFlags[i]);
        }
      }
      if (Array.isArray(snap.cpFlags)) {
        for (let i = 0; i < state.checkpoints.length; i++) {
          state.checkpoints[i].reached = Boolean(snap.cpFlags[i]);
        }
      }
      if (Array.isArray(snap.dynamicPlatforms)) {
        for (const [idx, x, y, dx, isBroken, brokenTimer, respawnTimer] of snap.dynamicPlatforms) {
          const pl = state.platforms[idx];
          if (pl) {
            pl.x = x;
            pl.y = y;
            pl.dx = dx;
            pl.isBroken = Boolean(isBroken);
            pl.brokenTimer = brokenTimer;
            pl.respawnTimer = respawnTimer;
          }
        }
      }

      const farJump =
        !guestTarget ||
        levelSwitched ||
        snap.gameState !== state.gameState ||
        Math.hypot(snap.p1.x - state.p1.x, snap.p1.y - state.p1.y) > 160;
      if (farJump) {
        session.resetPrediction();
        state.p1 = { ...snap.p1 };
        state.p2 = { ...snap.p2 };
        state.cameraY = snap.cameraY;
      }
      state.elapsedTime = snap.elapsedTime;
      state.failCount = snap.failCount;
      state.starsCollected = snap.starsCollected;
      state.maxAltitudeMeters = snap.maxAltitudeMeters;
      state.worldTime = snap.worldTime;
      state.activeCheckpointIndex = snap.activeCheckpointIndex;
      state.gameState = snap.gameState;
      state.bannerEvent = snap.bannerEvent;
      state.bannerTimer = snap.bannerTimer;
      guestTarget = snap;

      if (state.maxAltitudeMeters > 0) api.submitScore(state.maxAltitudeMeters);
      syncHud();
    },
    onFx: applyFx
  });

  function playTone(freq, type = 'sine', dur = 0.11, gain = 0.075, slideTo = null, delay = 0) {
    api.audio.playTone(freq, { type, duration: dur, gain, slideTo, delay });
  }

  function spawnParticles(x, y, color, count, speed = 160) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.35 + Math.random() * 0.65) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 50,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color,
        size: 3 + Math.random() * 3.5
      });
    }
  }

  function clearPendingTimeouts() {
    for (const id of pendingTimeouts) {
      clearTimeout(id);
    }
    pendingTimeouts.clear();
  }

  function getNextLevel() {
    const idx = LEVELS.findIndex((l) => l.id === currentLevelId);
    if (idx < 0 || idx >= LEVELS.length - 1) return null;
    return LEVELS[idx + 1];
  }

  function getBannerText() {
    const ev = state.bannerEvent;
    if (!ev) return '';
    if (ev.type === 'start') return t.bannerStart;
    if (ev.type === 'won') return t.bannerWon;
    const cp = state.checkpoints[ev.checkpointIndex];
    const cpLabel = cp ? (lang === 'ru' ? cp.labelRu : cp.labelEn) : '';
    if (ev.type === 'rollback') return `${t.bannerRollback} ${cpLabel}`;
    if (ev.type === 'checkpoint') return `${t.bannerCheckpoint} ${cpLabel}!`;
    return '';
  }

  function renderLevelButtons() {
    levelBar.querySelectorAll('[data-level]').forEach((btn) => {
      const id = btn.dataset.level;
      btn.classList.toggle('is-active', id === currentLevelId);
      btn.classList.toggle('is-done', completedLevels.has(id));
    });
  }

  function syncHud() {
    const secIdx = getCurrentSectorIndex(state);
    const meters = getAltitudeMeters(state);
    const unit = lang === 'ru' ? 'м' : 'm';

    sectorHud.textContent = `${secIdx + 1} / ${state.totalSectors}`;
    altHud.textContent = `${meters} ${unit}`;
    starsHud.textContent = `${state.starsCollected} / ${state.stars.length}`;
    failsHud.textContent = String(state.failCount);
    timeHud.textContent = formatTime(state.elapsedTime);

    const hasNext = state.gameState === 'won' && Boolean(getNextLevel());
    nextBtn.classList.toggle('is-hidden', !hasNext);

    api.setHud({
      scoreLabel: t.hudHeight,
      scoreValue: `${meters} ${unit}`,
      statusText: state.gameState === 'won' ? t.statusWon : t.statusPlaying
    });
  }

  function selectLevel(levelId) {
    if (session.isGuest()) {
      session.sendAction('selectLevel', { levelId });
      return;
    }
    clearPendingTimeouts();
    currentLevelId = levelId;
    state = createRopeClimbState(levelId);
    particles = [];
    lastTime = 0;
    renderLevelButtons();
    playTone(440, 'triangle', 0.12, 0.07, 620);
    syncHud();
    session.sendFx('selectLevel');
    session.sendSnapshot(buildSnapshot(), { immediate: true, reset: true });
  }

  function handleRollback() {
    if (session.isGuest()) {
      session.sendAction('rollback');
      return;
    }
    const res = loadCheckpoint(state);
    if (!res.rolledBack) return;
    state = res.state;
    particles = [];
    playTone(170, 'sawtooth', 0.18, 0.08, 80);
    syncHud();
    session.sendFx('rollback');
    session.sendSnapshot(buildSnapshot(), { immediate: true, reset: true });
  }

  function handleJumpOrPull(playerKey) {
    const res = tryJumpOrPull(state, playerKey);
    if (res.action === 'none') return;
    state = res.state;
    if (res.action === 'jump') {
      playTone(res.isBounce ? 280 : 250, 'triangle', 0.12, 0.075, res.isBounce ? 680 : 470);
      spawnParticles(res.x, res.y, res.color, 7, 150);
      session.sendFx('jump', { x: res.x, y: res.y, color: res.color, isBounce: res.isBounce });
    } else if (res.action === 'pull') {
      playTone(390, 'sine', 0.1, 0.065, 580);
      spawnParticles(res.x, res.y, '#fde68a', 6, 120);
      session.sendFx('pull', { x: res.x, y: res.y });
    }
  }

  function drawStarShape(cx, cy, outerR, innerR) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawClimber(player, tag) {
    ctx.save();
    ctx.translate(player.x, player.y);

    if (player.anchored) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, player.r + 2);
      ctx.lineTo(12, player.r + 2);
      ctx.stroke();
    }

    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(0, 0, player.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = player.anchored ? '#fbbf24' : player.accent;
    ctx.lineWidth = player.anchored ? 3.5 : 2.5;
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-5, -3, 2.6, 0, Math.PI * 2);
    ctx.arc(5, -3, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Pull cooldown indicator bar beneath tag
    if (player.pullCd > 0) {
      const frac = 1 - player.pullCd / 0.35;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.fillRect(-12, -player.r - 4, 24, 3);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(-12, -player.r - 4, 24 * frac, 3);
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(player.anchored ? `${tag} ${t.anchorTag}` : tag, 0, -player.r - 8);

    ctx.restore();
  }

  function drawTowerMinimap() {
    const mapX = CANVAS_WIDTH - 42;
    const mapY = 76;
    const mapH = CANVAS_HEIGHT - 120;
    const totalH = Math.abs(state.topAltitudeY);

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.roundRect(mapX - 10, mapY - 12, 22, mapH + 24, 8);
    ctx.fill();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mapX, mapY);
    ctx.lineTo(mapX, mapY + mapH);
    ctx.stroke();

    for (const cp of state.checkpoints) {
      const norm = Math.max(0, Math.min(1, -cp.y / totalH));
      const py = mapY + mapH - norm * mapH;
      ctx.fillStyle = cp.reached ? '#2dd4bf' : '#64748b';
      ctx.beginPath();
      ctx.arc(mapX, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    const p1Norm = Math.max(0, Math.min(1, -state.p1.y / totalH));
    const p2Norm = Math.max(0, Math.min(1, -state.p2.y / totalH));
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(mapX - 4, mapY + mapH - p1Norm * mapH, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(mapX + 4, mapY + mapH - p2Norm * mapH, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    ctx.save();
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const secIdx = getCurrentSectorIndex(state);
    const currentSector = state.level.sectors[secIdx] ?? state.level.sectors[0];

    ctx.fillStyle = currentSector.theme;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Animated wind streaks
    if (currentSector.windX !== 0) {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
      ctx.lineWidth = 1.5;
      for (const s of windStreaks) {
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + s.len, s.y);
        ctx.stroke();
      }
    }

    ctx.save();
    ctx.translate(0, -state.cameraY);

    // Altitude lines every 10 m
    const firstLine = Math.floor(state.cameraY / 100) * 100;
    const lastLine = state.cameraY + CANVAS_HEIGHT + 100;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    for (let ly = firstLine; ly <= lastLine; ly += 100) {
      if (ly > 40 || ly < state.topAltitudeY - 120) continue;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(24, ly);
      ctx.lineTo(CANVAS_WIDTH - 24, ly);
      ctx.stroke();

      const mMark = Math.round(-ly * 0.1);
      if (mMark >= 0) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.fillText(`${mMark} ${lang === 'ru' ? 'м' : 'm'}`, 32, ly - 4);
      }
    }

    // Shaft walls
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, state.topAltitudeY - 220, 24, Math.abs(state.topAltitudeY) + 500);
    ctx.fillRect(CANVAS_WIDTH - 24, state.topAltitudeY - 220, 24, Math.abs(state.topAltitudeY) + 500);

    // Checkpoints
    for (const cp of state.checkpoints) {
      if (cp.y < state.cameraY - 80 || cp.y > state.cameraY + CANVAS_HEIGHT + 80) continue;
      ctx.fillStyle = cp.reached ? '#2dd4bf' : '#64748b';
      ctx.fillRect(cp.x - 3, cp.y - 38, 4, 38);
      ctx.beginPath();
      ctx.moveTo(cp.x + 1, cp.y - 38);
      ctx.lineTo(cp.x + 28, cp.y - 28);
      ctx.lineTo(cp.x + 1, cp.y - 18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = cp.reached ? '#99f6e4' : '#94a3b8';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(lang === 'ru' ? cp.labelRu : cp.labelEn, cp.x + 32, cp.y - 24);
    }

    // Collectible stars
    for (const star of state.stars) {
      if (star.collected) continue;
      if (star.y < state.cameraY - 50 || star.y > state.cameraY + CANVAS_HEIGHT + 50) continue;
      const bob = Math.sin(state.worldTime * 3.2 + star.phase) * 4;
      ctx.save();
      ctx.translate(star.x, star.y + bob);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      drawStarShape(0, 0, star.r, star.r * 0.45);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Platforms
    for (const pl of state.platforms) {
      if (pl.y < state.cameraY - 60 || pl.y > state.cameraY + CANVAS_HEIGHT + 60) continue;

      if (pl.type === 'moving' && pl.moveAmp > 0) {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pl.baseX - pl.moveAmp, pl.y + pl.h * 0.5);
        ctx.lineTo(pl.baseX + pl.w + pl.moveAmp, pl.y + pl.h * 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (pl.isBroken) {
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.28)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pl.x, pl.y, pl.w, pl.h);
        ctx.setLineDash([]);
        continue;
      }

      ctx.save();
      if (pl.type === 'crumble' && pl.brokenTimer > 0) {
        ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 3);
      }

      let fill = '#475569';
      let stroke = '#94a3b8';
      if (pl.type === 'ice') {
        fill = '#38bdf8';
        stroke = '#bae6fd';
      } else if (pl.type === 'bounce') {
        fill = '#10b981';
        stroke = '#a7f3d0';
      } else if (pl.type === 'crumble') {
        fill = '#a855f7';
        stroke = '#e9d5ff';
      } else if (pl.type === 'moving') {
        fill = '#f59e0b';
        stroke = '#fde68a';
      }

      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(pl.x, pl.y, pl.w, pl.h, 6);
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (pl.type === 'ice') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(pl.x + 8, pl.y + 3, Math.max(12, pl.w - 16), 3);
      } else if (pl.type === 'bounce') {
        ctx.fillStyle = '#ecfdf5';
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('▲ ▲', pl.x + pl.w * 0.5, pl.y + 12.5);
        ctx.textAlign = 'left';
      } else if (pl.type === 'crumble') {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pl.x + pl.w * 0.35, pl.y + 2);
        ctx.lineTo(pl.x + pl.w * 0.42, pl.y + pl.h * 0.65);
        ctx.moveTo(pl.x + pl.w * 0.7, pl.y + pl.h - 2);
        ctx.lineTo(pl.x + pl.w * 0.63, pl.y + 5);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Rope between climbers
    const { p1, p2 } = state;
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const tension = Math.max(0, Math.min(1, (dist - 60) / (ROPE_MAX_LEN - 60)));
    const slack = Math.max(0, (ROPE_MAX_LEN - dist) * 0.22);
    const midX = (p1.x + p2.x) * 0.5;
    const midY = (p1.y + p2.y) * 0.5 + slack;

    ctx.strokeStyle = tension > 0.85 ? '#fbbf24' : '#e2e8f0';
    ctx.lineWidth = tension > 0.85 ? 4 : 3;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(midX, midY, p2.x, p2.y);
    ctx.stroke();

    drawClimber(p1, t.p1Short);
    drawClimber(p2, t.p2Short);

    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Sector + wind card
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath();
    ctx.roundRect(36, 16, 278, 46, 8);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(currentSector.name[lang], 48, 34);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px system-ui, sans-serif';
    const windLabel =
      currentSector.windX === 0
        ? t.windCalm
        : currentSector.windX > 0
          ? `${t.windRight} (${currentSector.windX})`
          : `${t.windLeft} (${Math.abs(currentSector.windX)})`;
    ctx.fillText(windLabel, 48, 52);

    // Minimap
    drawTowerMinimap();

    // Banner
    const banner = getBannerText();
    if (state.bannerTimer > 0 && banner) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.bannerTimer);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      ctx.roundRect(CANVAS_WIDTH * 0.5 - 220, 16, 440, 36, 9);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(banner, CANVAS_WIDTH * 0.5, 39);
      ctx.restore();
    }

    // Summit win overlay
    if (state.gameState === 'won') {
      const nextLvl = getNextLevel();
      ctx.fillStyle = 'rgba(9, 13, 22, 0.82)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.fillText(t.winTitle, CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.5 - 26);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(
        t.winStats(
          formatTime(state.elapsedTime),
          state.failCount,
          state.starsCollected,
          state.stars.length
        ),
        CANVAS_WIDTH * 0.5,
        CANVAS_HEIGHT * 0.5 + 14
      );

      ctx.fillStyle = '#94a3b8';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(
        nextLvl ? t.winHintNext : t.winHintFinal,
        CANVAS_WIDTH * 0.5,
        CANVAS_HEIGHT * 0.5 + 50
      );
      ctx.textAlign = 'left';
    }

    ctx.restore();
  }

  function tick(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (session.isGuest()) {
      const ctrl = session.resolve(keys);
      if (ctrl.localGuestInput) session.syncGuestInput(ctrl.localGuestInput);
      if (guestTarget) {
        smoothEntity(state.p1, guestTarget.p1, dt);
        state.p2 = session.predictPlatformer(state, guestTarget, dt, stepRopeClimb, tryJumpOrPull);
        state.cameraY += (guestTarget.cameraY - state.cameraY) * Math.min(1, dt * 18);
        state.bannerTimer = Math.max(0, state.bannerTimer - dt);
        syncHud();
      }
      const secIdx = getCurrentSectorIndex(state);
      const windX = state.level.sectors[secIdx]?.windX ?? 0;
      if (windX !== 0) {
        for (const s of windStreaks) {
          s.x += windX * 2.2 * s.speedMul * dt;
          if (s.x > CANVAS_WIDTH + 40) s.x = -s.len;
          if (s.x < -s.len - 40) s.x = CANVAS_WIDTH + 20;
        }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 420 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      draw();
      rafId = requestAnimationFrame(tick);
      return;
    }

    const ctrl = session.resolve(keys);
    const p1Move = ctrl.p1Move;
    const p2Move = ctrl.p2Move;

    const step = stepRopeClimb(
      state,
      {
        p1Move,
        p1Anchor: ctrl.p1Down,
        p2Move,
        p2Anchor: ctrl.p2Down
      },
      dt
    );
    state = step.state;
    const { events } = step;

    const secIdx = getCurrentSectorIndex(state);
    const windX = state.level.sectors[secIdx]?.windX ?? 0;
    if (windX !== 0) {
      for (const s of windStreaks) {
        s.x += windX * 2.2 * s.speedMul * dt;
        if (s.x > CANVAS_WIDTH + 40) s.x = -s.len;
        if (s.x < -s.len - 40) s.x = CANVAS_WIDTH + 20;
      }
    }

    for (const b of events.bounces) {
      playTone(270, 'sine', 0.16, 0.085, 660);
      spawnParticles(b.x, b.y, '#34d399', 10, 175);
      session.sendFx('bounce', { x: b.x, y: b.y });
    }
    for (const c of events.crumbled) {
      playTone(130, 'sawtooth', 0.15, 0.07, 65);
      spawnParticles(c.x, c.y, '#c084fc', 12, 170);
      session.sendFx('crumble', { x: c.x, y: c.y });
    }
    if (events.landed) {
      playTone(115, 'sine', 0.07, 0.045);
      session.sendFx('land');
    }
    for (const st of events.starsCollected) {
      playTone(740, 'triangle', 0.12, 0.08, 1080);
      spawnParticles(st.x, st.y, '#fbbf24', 14, 190);
      session.sendFx('star', { x: st.x, y: st.y });
    }
    if (events.checkpointReached) {
      playTone(523, 'triangle', 0.12, 0.08);
      const tid = setTimeout(() => playTone(659, 'triangle', 0.12, 0.08), 100);
      pendingTimeouts.add(tid);
      spawnParticles(events.checkpointReached.x, events.checkpointReached.y, '#2dd4bf', 18, 210);
      session.sendFx('checkpoint', { x: events.checkpointReached.x, y: events.checkpointReached.y });
    }
    if (events.rolledBack) {
      particles = [];
      playTone(170, 'sawtooth', 0.18, 0.08, 80);
      session.sendFx('rollback');
    }
    if (state.maxAltitudeMeters > 0) {
      api.submitScore(state.maxAltitudeMeters);
    }
    if (events.won) {
      completedLevels.add(currentLevelId);
      renderLevelButtons();
      playTone(523, 'triangle', 0.15, 0.09);
      const t1 = setTimeout(() => playTone(659, 'triangle', 0.15, 0.09), 120);
      const t2 = setTimeout(() => playTone(784, 'triangle', 0.28, 0.1), 240);
      pendingTimeouts.add(t1);
      pendingTimeouts.add(t2);
      session.sendFx('won');
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    syncHud();
    session.sendSnapshot(buildSnapshot(), {
      reset: events.rolledBack,
      immediate: events.won || events.rolledBack || Boolean(events.checkpointReached)
    });
    draw();
    rafId = requestAnimationFrame(tick);
  }

  function onLevelClick(e) {
    const btn = e.target.closest('[data-level]');
    if (!btn) return;
    selectLevel(btn.dataset.level);
  }

  function onNextClick() {
    if (session.isGuest()) {
      session.sendAction('nextLevel');
      return;
    }
    const nextLvl = getNextLevel();
    if (nextLvl) selectLevel(nextLvl.id);
  }

  function onKeyDown(e) {
    if (isInputFocused(e)) return;
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (!keys[code]) {
      const mapped = session.mapKey(code);
      if (mapped && mapped.action === 'up') {
        if (session.isGuest()) session.sendAction('jump');
        else handleJumpOrPull(mapped.player);
      }
      if (code === 'KeyC') handleRollback();
      if (code === 'KeyR') selectLevel(currentLevelId);
      if (code === 'KeyN' && state.gameState === 'won') {
        if (session.isGuest()) {
          session.sendAction('nextLevel');
        } else {
          const nextLvl = getNextLevel();
          if (nextLvl) selectLevel(nextLvl.id);
        }
      }
    }
    keys[code] = true;
  }

  function onKeyUp(e) {
    keys[e.code] = false;
  }

  function onBlur() {
    for (const k of Object.keys(keys)) {
      keys[k] = false;
    }
  }

  function onTouchPointerDown(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.action === 'jump-p1') {
      if (!session.isGuest()) handleJumpOrPull('p1');
      return;
    }
    if (btn.dataset.action === 'jump-p2') {
      if (session.isGuest()) session.sendAction('jump');
      else if (!session.isHost()) handleJumpOrPull('p2');
      return;
    }
    if (btn.dataset.key) {
      keys[btn.dataset.key] = true;
      activeTouchKeys.set(e.pointerId, btn.dataset.key);
    }
  }

  function onGlobalPointerEnd(e) {
    const key = activeTouchKeys.get(e.pointerId);
    if (!key) return;
    activeTouchKeys.delete(e.pointerId);
    if (![...activeTouchKeys.values()].includes(key)) {
      keys[key] = false;
    }
  }

  levelBar.addEventListener('click', onLevelClick);
  cpBtn.addEventListener('click', handleRollback);
  nextBtn.addEventListener('click', onNextClick);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  touchBar.addEventListener('pointerdown', onTouchPointerDown);
  window.addEventListener('pointerup', onGlobalPointerEnd);
  window.addEventListener('pointercancel', onGlobalPointerEnd);

  syncHud();
  draw();
  rafId = requestAnimationFrame(tick);

  return {
    restart() {
      selectLevel(currentLevelId);
    },
    unmount() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      clearPendingTimeouts();
      session.destroy();
      activeTouchKeys.clear();
      levelBar.removeEventListener('click', onLevelClick);
      cpBtn.removeEventListener('click', handleRollback);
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
