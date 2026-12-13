import { EXPEDITIONS, BASE_FLOOR_Y, STAGE_WIDTH, getStageTheme } from './levels.js';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  TETHER_LEN,
  createGraviTetherState,
  getCollectedCoresCount,
  getStageIndex,
  restoreCheckpoint,
  stepGraviTether,
  triggerTetherPulse,
  tryJump
} from './logic.js';
import { createCoopSession, isInputFocused, smoothEntity } from '../../src/core/coopSession.js';

const STRINGS = {
  ru: {
    p1: 'И1:',
    p2: 'И2:',
    p1Keys: 'A/D, W — прыжок, S — импульс',
    p2Keys: '←/→, ↑ — прыжок, ↓ — импульс',
    stageLabel: 'Этап:',
    coresLabel: 'Ядра:',
    triesLabel: 'Попыток:',
    timeLabel: 'Время:',
    hudCores: 'Ядра',
    checkpointBtn: 'Чекпоинт (C)',
    nextBtn: 'След. маршрут →',
    cpShort: 'ЧП',
    finishText: 'ФИНИШ ЭКСПЕДИЦИИ',
    bannerStart: 'Новая экспедиция! Собирайте ядра и берегите связку.',
    bannerRollback: 'Возврат на чекпоинт —',
    bannerCheckpoint: 'Чекпоинт сохранён —',
    bannerWon: 'Экспедиция завершена!',
    statusPlaying: 'Собирайте ядра и страхуйте друг друга грави-импульсом (S / ↓)!',
    statusWon: 'Экспедиция пройдена! Выберите следующий маршрут или нажмите R',
    winTitle: 'Экспедиция пройдена!',
    winStats: (cores, total, time, tries) =>
      `Ядер собрано: ${cores} / ${total} · Время: ${time} · Попыток: ${tries}`,
    winHintNext: 'Нажмите N для следующей экспедиции или R для нового забега',
    winHintFinal: 'Все маршруты пройдены! Нажмите R, чтобы начать заново',
    jump: 'Прыг',
    pulse: 'Связка',
    p1Tag: 'И1',
    p2Tag: 'И2'
  },
  en: {
    p1: 'P1:',
    p2: 'P2:',
    p1Keys: 'A/D, W — jump, S — pulse',
    p2Keys: '←/→, ↑ — jump, ↓ — pulse',
    stageLabel: 'Stage:',
    coresLabel: 'Cores:',
    triesLabel: 'Tries:',
    timeLabel: 'Time:',
    hudCores: 'Cores',
    checkpointBtn: 'Checkpoint (C)',
    nextBtn: 'Next route →',
    cpShort: 'CP',
    finishText: 'EXPEDITION FINISH',
    bannerStart: 'New expedition! Collect energy cores and watch the tether.',
    bannerRollback: 'Restored checkpoint —',
    bannerCheckpoint: 'Checkpoint saved —',
    bannerWon: 'Expedition complete!',
    statusPlaying: 'Collect cores and pull your partner with tether pulse (S / ↓)!',
    statusWon: 'Expedition cleared! Pick the next route or press R',
    winTitle: 'Expedition Cleared!',
    winStats: (cores, total, time, tries) =>
      `Cores: ${cores} / ${total} · Time: ${time} · Attempts: ${tries}`,
    winHintNext: 'Press N for the next expedition or R to replay this route',
    winHintFinal: 'All routes cleared! Press R to start a new run',
    jump: 'Jump',
    pulse: 'Pulse',
    p1Tag: 'P1',
    p2Tag: 'P2'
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

  let currentExpId = EXPEDITIONS[0].id;
  let state = createGraviTetherState(currentExpId);
  const completedExpeditions = new Set();

  container.innerHTML = `
    <div class="gt-shell">
      <div class="rc-level-bar" role="tablist" aria-label="Expedition routes">
        ${EXPEDITIONS.map(
          (exp) => `
          <button
            type="button"
            class="btn btn-pill rc-level-btn ${exp.id === currentExpId ? 'is-active' : ''}"
            data-exp="${exp.id}"
          >
            <span>${exp.title[lang]}</span>
            <small class="rc-level-badge">${exp.badge[lang]}</small>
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
          <div class="dd-badge"><span>${t.stageLabel}</span> <strong data-role="gt-stage">1 / ${state.world.totalStages}</strong></div>
          <div class="dd-badge"><span>${t.coresLabel}</span> <strong data-role="gt-cores">0 / ${state.world.cores.length}</strong></div>
          <div class="dd-badge"><span>${t.triesLabel}</span> <strong data-role="gt-tries">1</strong></div>
          <div class="dd-badge"><span>${t.timeLabel}</span> <strong data-role="gt-time">00:00</strong></div>
          <button type="button" class="btn rc-cp-btn" data-role="gt-cp">${t.checkpointBtn}</button>
          <button type="button" class="btn btn-primary is-hidden" data-role="gt-next">${t.nextBtn}</button>
        </div>
      </div>

      <div class="canvas-frame">
        <canvas class="gt-canvas" width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}"></canvas>
      </div>

      <div class="dd-touch-bar" aria-label="Touch controls for two players">
        <div class="dd-touch-group">
          <button type="button" class="dd-touch-btn is-p1" data-key="KeyA" aria-label="P1 Left">&#9664;</button>
          <button type="button" class="dd-touch-btn is-p1" data-action="jump-p1">${t.jump}</button>
          <button type="button" class="dd-touch-btn is-p1" data-action="pulse-p1">${t.pulse}</button>
          <button type="button" class="dd-touch-btn is-p1" data-key="KeyD" aria-label="P1 Right">&#9654;</button>
        </div>
        <div class="dd-touch-group">
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowLeft" aria-label="P2 Left">&#9664;</button>
          <button type="button" class="dd-touch-btn is-p2" data-action="jump-p2">${t.jump}</button>
          <button type="button" class="dd-touch-btn is-p2" data-action="pulse-p2">${t.pulse}</button>
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowRight" aria-label="P2 Right">&#9654;</button>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('.gt-canvas');
  const ctx = canvas.getContext('2d');
  const expBar = container.querySelector('.rc-level-bar');
  const stageHud = container.querySelector('[data-role="gt-stage"]');
  const coresHud = container.querySelector('[data-role="gt-cores"]');
  const triesHud = container.querySelector('[data-role="gt-tries"]');
  const timeHud = container.querySelector('[data-role="gt-time"]');
  const cpBtn = container.querySelector('[data-role="gt-cp"]');
  const nextBtn = container.querySelector('[data-role="gt-next"]');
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
    for (let i = 0; i < state.world.platforms.length; i++) {
      const pl = state.world.platforms[i];
      if (pl.type === 'moving' || pl.type === 'crumble') {
        dynamicPlatforms.push([
          i,
          pl.x,
          pl.y,
          pl.dx || 0,
          pl.broken ? 1 : 0,
          pl.crumbleTimer || 0,
          pl.respawnTimer || 0
        ]);
      }
    }
    return {
      expId: currentExpId,
      p1: state.p1,
      p2: state.p2,
      cameraX: state.cameraX,
      elapsedTime: state.elapsedTime,
      attemptCount: state.attemptCount,
      worldTime: state.worldTime,
      activeCheckpointIndex: state.activeCheckpointIndex,
      gameState: state.gameState,
      bannerEvent: state.bannerEvent,
      bannerTimer: state.bannerTimer,
      completedExpeditions: [...completedExpeditions],
      coresFlags: state.world.cores.map((c) => (c.collected ? 1 : 0)),
      cpFlags: state.world.checkpoints.map((c) => (c.reached ? 1 : 0)),
      dynamicPlatforms
    };
  }

  function applyFx(name, d) {
    if (name === 'jump') {
      playTone(d.isBounce ? 280 : 250, 'triangle', 0.11, 0.075, d.isBounce ? 660 : 470);
      spawnParticles(d.x, d.y, d.color, 7, 150);
    } else if (name === 'pulse') {
      playTone(360, 'sine', 0.13, 0.08, 620);
      spawnParticles(d.midX, d.midY, '#fde68a', 10, 160);
    } else if (name === 'bounce') {
      playTone(270, 'sine', 0.16, 0.085, 660);
      spawnParticles(d.x, d.y, '#34d399', 10, 175);
    } else if (name === 'crumble') {
      playTone(135, 'sawtooth', 0.14, 0.07, 65);
      spawnParticles(d.x, d.y, '#c084fc', 12, 170);
    } else if (name === 'land') {
      playTone(115, 'sine', 0.07, 0.045);
    } else if (name === 'core') {
      playTone(620, 'triangle', 0.12, 0.08, 920);
      spawnParticles(d.x, d.y, '#fbbf24', 14, 180);
    } else if (name === 'rescue') {
      playTone(260, 'sine', 0.12, 0.07, 480);
      spawnParticles(d.x, d.y, '#38bdf8', 12, 160);
    } else if (name === 'checkpoint') {
      playTone(523, 'triangle', 0.12, 0.08);
      const tid = setTimeout(() => playTone(659, 'triangle', 0.12, 0.08), 100);
      pendingTimeouts.add(tid);
      spawnParticles(d.x, d.y, '#2dd4bf', 16, 200);
    } else if (name === 'restore') {
      particles = [];
      playTone(170, 'sawtooth', 0.17, 0.08, 80);
    } else if (name === 'selectExp') {
      clearPendingTimeouts();
      particles = [];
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
      if (name === 'jump') handleJump('p2');
      else if (name === 'pulse') handlePulse('p2');
      else if (name === 'restore') handleRestore();
      else if (name === 'restart') selectExpedition(currentExpId);
      else if (name === 'selectExp' && data.expId) selectExpedition(data.expId);
      else if (name === 'nextExp') {
        const nextExp = getNextExpedition();
        if (nextExp) selectExpedition(nextExp.id);
      }
    },
    onSnapshot(snap) {
      let expSwitched = false;
      if (snap.expId && snap.expId !== currentExpId) {
        currentExpId = snap.expId;
        state = createGraviTetherState(currentExpId);
        particles = [];
        guestTarget = null;
        expSwitched = true;
      }
      if (Array.isArray(snap.completedExpeditions)) {
        completedExpeditions.clear();
        for (const id of snap.completedExpeditions) completedExpeditions.add(id);
        renderExpeditionButtons();
      } else if (expSwitched) {
        renderExpeditionButtons();
      }

      if (Array.isArray(snap.coresFlags)) {
        for (let i = 0; i < state.world.cores.length; i++) {
          state.world.cores[i].collected = Boolean(snap.coresFlags[i]);
        }
      }
      if (Array.isArray(snap.cpFlags)) {
        for (let i = 0; i < state.world.checkpoints.length; i++) {
          state.world.checkpoints[i].reached = Boolean(snap.cpFlags[i]);
        }
      }
      if (Array.isArray(snap.dynamicPlatforms)) {
        for (const [idx, x, y, dx, broken, crumbleTimer, respawnTimer] of snap.dynamicPlatforms) {
          const pl = state.world.platforms[idx];
          if (pl) {
            pl.x = x;
            pl.y = y;
            pl.dx = dx;
            pl.broken = Boolean(broken);
            pl.crumbleTimer = crumbleTimer;
            pl.respawnTimer = respawnTimer;
          }
        }
      }

      const farJump =
        !guestTarget ||
        expSwitched ||
        snap.gameState !== state.gameState ||
        Math.hypot(snap.p1.x - state.p1.x, snap.p1.y - state.p1.y) > 160;
      if (farJump) {
        session.resetPrediction();
        state.p1 = { ...snap.p1 };
        state.p2 = { ...snap.p2 };
        state.cameraX = snap.cameraX;
      }
      state.elapsedTime = snap.elapsedTime;
      state.attemptCount = snap.attemptCount;
      state.worldTime = snap.worldTime;
      state.activeCheckpointIndex = snap.activeCheckpointIndex;
      state.gameState = snap.gameState;
      state.bannerEvent = snap.bannerEvent;
      state.bannerTimer = snap.bannerTimer;
      guestTarget = snap;

      const collected = getCollectedCoresCount(state);
      if (collected > 0) api.submitScore(collected);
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

  function getNextExpedition() {
    const idx = EXPEDITIONS.findIndex((e) => e.id === currentExpId);
    if (idx < 0 || idx >= EXPEDITIONS.length - 1) return null;
    return EXPEDITIONS[idx + 1];
  }

  function renderExpeditionButtons() {
    expBar.querySelectorAll('[data-exp]').forEach((btn) => {
      const id = btn.dataset.exp;
      btn.classList.toggle('is-active', id === currentExpId);
      btn.classList.toggle('is-done', completedExpeditions.has(id));
    });
  }

  function getBannerText() {
    const ev = state.bannerEvent;
    if (!ev) return '';
    if (ev.type === 'start') return t.bannerStart;
    if (ev.type === 'won') return t.bannerWon;
    const cp = state.world.checkpoints[ev.checkpointIndex];
    const cpLabel = cp ? (lang === 'ru' ? cp.labelRu : cp.labelEn) : '';
    if (ev.type === 'rollback') return `${t.bannerRollback} ${cpLabel}`;
    if (ev.type === 'checkpoint') return `${t.bannerCheckpoint} ${cpLabel}`;
    return '';
  }

  function syncHud() {
    const st = getStageIndex(state) + 1;
    const collected = getCollectedCoresCount(state);
    const total = state.world.cores.length;

    stageHud.textContent = `${st} / ${state.world.totalStages}`;
    coresHud.textContent = `${collected} / ${total}`;
    triesHud.textContent = String(state.attemptCount);
    timeHud.textContent = formatTime(state.elapsedTime);

    const hasNext = state.gameState === 'won' && Boolean(getNextExpedition());
    nextBtn.classList.toggle('is-hidden', !hasNext);

    api.setHud({
      scoreLabel: t.hudCores,
      scoreValue: `${collected} / ${total}`,
      statusText: state.gameState === 'won' ? t.statusWon : t.statusPlaying
    });
  }

  function selectExpedition(expId) {
    if (session.isGuest()) {
      session.sendAction('selectExp', { expId });
      return;
    }
    clearPendingTimeouts();
    currentExpId = expId;
    state = createGraviTetherState(expId);
    particles = [];
    lastTime = 0;
    renderExpeditionButtons();
    syncHud();
    session.sendFx('selectExp');
    session.sendSnapshot(buildSnapshot(), { immediate: true, reset: true });
  }

  function handleRestore() {
    if (session.isGuest()) {
      session.sendAction('restore');
      return;
    }
    const res = restoreCheckpoint(state);
    if (!res.restored) return;
    state = res.state;
    particles = [];
    playTone(170, 'sawtooth', 0.17, 0.08, 80);
    syncHud();
    session.sendFx('restore');
    session.sendSnapshot(buildSnapshot(), { immediate: true, reset: true });
  }

  function handleJump(playerKey) {
    const res = tryJump(state, playerKey);
    if (!res.jumped) return;
    state = res.state;
    playTone(res.isBounce ? 280 : 250, 'triangle', 0.11, 0.075, res.isBounce ? 660 : 470);
    spawnParticles(res.x, res.y, res.color, 7, 150);
    session.sendFx('jump', { x: res.x, y: res.y, color: res.color, isBounce: res.isBounce });
  }

  function handlePulse(playerKey) {
    const res = triggerTetherPulse(state, playerKey);
    if (!res.triggered) return;
    state = res.state;
    playTone(360, 'sine', 0.13, 0.08, 620);
    spawnParticles(res.midX, res.midY, '#fde68a', 10, 160);
    session.sendFx('pulse', { midX: res.midX, midY: res.midY });
  }

  function drawPlayer(player, tag) {
    ctx.save();
    ctx.translate(player.x, player.y);

    if (player.pulseAnim > 0) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, player.r + (0.35 - player.pulseAnim) * 45, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(0, 0, player.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = player.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-5, -3, 2.5, 0, Math.PI * 2);
    ctx.arc(5, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();

    if (player.pulseCd > 0) {
      const frac = 1 - player.pulseCd / 0.55;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.fillRect(-12, -player.r - 4, 24, 3);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-12, -player.r - 4, 24 * frac, 3);
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tag, 0, -player.r - 8);
    ctx.restore();
  }

  function drawMinimap() {
    const mapW = 210;
    const mapH = 18;
    const mapX = CANVAS_WIDTH - mapW - 24;
    const mapY = 16;
    const totalW = state.world.finishX;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(mapX, mapY, mapW, mapH, 7);
    ctx.fill();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mapX + 10, mapY + mapH * 0.5);
    ctx.lineTo(mapX + mapW - 10, mapY + mapH * 0.5);
    ctx.stroke();

    for (const cp of state.world.checkpoints) {
      const norm = Math.max(0, Math.min(1, cp.x / totalW));
      const px = mapX + 10 + norm * (mapW - 20);
      ctx.fillStyle = cp.reached ? '#2dd4bf' : '#64748b';
      ctx.beginPath();
      ctx.arc(px, mapY + mapH * 0.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    const p1x = mapX + 10 + Math.max(0, Math.min(1, state.p1.x / totalW)) * (mapW - 20);
    const p2x = mapX + 10 + Math.max(0, Math.min(1, state.p2.x / totalW)) * (mapW - 20);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(p1x, mapY + mapH * 0.5 - 3, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(p2x, mapY + mapH * 0.5 + 3, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    ctx.save();
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const stIdx = getStageIndex(state);
    const theme = getStageTheme(stIdx);

    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    const gridStep = 64;
    const offsetX = -(state.cameraX % gridStep);
    for (let gx = offsetX; gx < CANVAS_WIDTH; gx += gridStep) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, CANVAS_HEIGHT);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(-state.cameraX, 0);

    for (let s = 1; s <= state.world.totalStages; s++) {
      const bx = s * STAGE_WIDTH;
      if (bx < state.cameraX - 40 || bx > state.cameraX + CANVAS_WIDTH + 40) continue;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx, CANVAS_HEIGHT);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Finish flag
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(state.world.finishX, BASE_FLOOR_Y - 120, 8, 120);
    ctx.beginPath();
    ctx.moveTo(state.world.finishX + 8, BASE_FLOOR_Y - 120);
    ctx.lineTo(state.world.finishX + 76, BASE_FLOOR_Y - 98);
    ctx.lineTo(state.world.finishX + 8, BASE_FLOOR_Y - 76);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#99f6e4';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(t.finishText, state.world.finishX - 20, BASE_FLOOR_Y - 132);

    // Checkpoints
    for (const cp of state.world.checkpoints) {
      if (cp.x < state.cameraX - 100 || cp.x > state.cameraX + CANVAS_WIDTH + 100) continue;
      ctx.fillStyle = cp.reached ? '#2dd4bf' : '#64748b';
      ctx.fillRect(cp.x - 2, cp.y - 34, 4, 34);
      ctx.beginPath();
      ctx.moveTo(cp.x + 2, cp.y - 34);
      ctx.lineTo(cp.x + 26, cp.y - 25);
      ctx.lineTo(cp.x + 2, cp.y - 16);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = cp.reached ? '#ccfbf1' : '#94a3b8';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(`${t.cpShort} ${cp.id + 1}`, cp.x - 14, cp.y - 42);
    }

    // Platforms
    for (const pl of state.world.platforms) {
      if (pl.x + pl.w < state.cameraX - 80 || pl.x > state.cameraX + CANVAS_WIDTH + 80) continue;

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

      if (pl.broken) {
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.28)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pl.x, pl.y, pl.w, pl.h);
        ctx.setLineDash([]);
        continue;
      }

      ctx.save();
      if (pl.type === 'crumble' && pl.crumbleTimer > 0) {
        ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 3);
      }

      let fill = '#64748b';
      let stroke = '#cbd5e1';
      if (pl.type === 'bounce') {
        fill = '#10b981';
        stroke = '#a7f3d0';
      } else if (pl.type === 'crumble') {
        fill = '#a855f7';
        stroke = '#e9d5ff';
      } else if (pl.type === 'ice') {
        fill = '#38bdf8';
        stroke = '#bae6fd';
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

    // Cores
    for (const c of state.world.cores) {
      if (c.collected) continue;
      if (c.x < state.cameraX - 60 || c.x > state.cameraX + CANVAS_WIDTH + 60) continue;
      const cy = c.y + Math.sin(c.phase) * 6;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
      ctx.beginPath();
      ctx.arc(c.x, cy, c.r + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(c.x, cy, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Tether
    const { p1, p2 } = state;
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const slack = Math.max(0, (TETHER_LEN - dist) * 0.22);
    const midX = (p1.x + p2.x) * 0.5;
    const midY = (p1.y + p2.y) * 0.5 + slack;

    const pulsing = p1.pulseAnim > 0 || p2.pulseAnim > 0;
    ctx.strokeStyle = pulsing ? '#fde047' : dist > TETHER_LEN * 0.88 ? '#fbbf24' : '#f1f5f9';
    ctx.lineWidth = pulsing ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(midX, midY, p2.x, p2.y);
    ctx.stroke();

    drawPlayer(p1, t.p1Tag);
    drawPlayer(p2, t.p2Tag);

    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Stage badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(24, 16, 260, 34, 8);
    ctx.fill();
    ctx.fillStyle = theme.accent;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${stIdx + 1}. ${theme.title[lang]}`, 36, 38);

    // Horizontal minimap
    drawMinimap();

    const banner = getBannerText();
    if (state.bannerTimer > 0 && banner) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.bannerTimer);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.beginPath();
      ctx.roundRect(CANVAS_WIDTH * 0.5 - 230, 16, 460, 36, 9);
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

    if (state.gameState === 'won') {
      const collected = getCollectedCoresCount(state);
      const nextExp = getNextExpedition();
      ctx.fillStyle = 'rgba(8, 13, 24, 0.85)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#2dd4bf';
      ctx.font = 'bold 42px system-ui, sans-serif';
      ctx.fillText(t.winTitle, CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.5 - 22);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(
        t.winStats(collected, state.world.cores.length, formatTime(state.elapsedTime), state.attemptCount),
        CANVAS_WIDTH * 0.5,
        CANVAS_HEIGHT * 0.5 + 18
      );
      ctx.fillStyle = '#94a3b8';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(
        nextExp ? t.winHintNext : t.winHintFinal,
        CANVAS_WIDTH * 0.5,
        CANVAS_HEIGHT * 0.5 + 52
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
        state.p2 = session.predictPlatformer(state, guestTarget, dt, stepGraviTether, tryJump);
        state.cameraX += (guestTarget.cameraX - state.cameraX) * Math.min(1, dt * 18);
        state.bannerTimer = Math.max(0, state.bannerTimer - dt);
        syncHud();
      }
      for (const c of state.world.cores) {
        if (!c.collected) c.phase += 3 * dt;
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

    const step = stepGraviTether(state, { p1Move, p2Move }, dt);
    state = step.state;
    const { events } = step;

    for (const b of events.bounces) {
      playTone(270, 'sine', 0.16, 0.085, 660);
      spawnParticles(b.x, b.y, '#34d399', 10, 175);
      session.sendFx('bounce', { x: b.x, y: b.y });
    }
    for (const c of events.crumbled) {
      playTone(135, 'sawtooth', 0.14, 0.07, 65);
      spawnParticles(c.x, c.y, '#c084fc', 12, 170);
      session.sendFx('crumble', { x: c.x, y: c.y });
    }
    if (events.landed) {
      playTone(115, 'sine', 0.07, 0.045);
      session.sendFx('land');
    }
    for (const core of events.coresCollected) {
      playTone(620, 'triangle', 0.12, 0.08, 920);
      spawnParticles(core.x, core.y, '#fbbf24', 14, 180);
      api.submitScore(getCollectedCoresCount(state));
      session.sendFx('core', { x: core.x, y: core.y });
    }
    for (const r of events.rescued) {
      playTone(260, 'sine', 0.12, 0.07, 480);
      spawnParticles(r.x, r.y, '#38bdf8', 12, 160);
      session.sendFx('rescue', { x: r.x, y: r.y });
    }
    if (events.checkpointReached) {
      playTone(523, 'triangle', 0.12, 0.08);
      const tid = setTimeout(() => playTone(659, 'triangle', 0.12, 0.08), 100);
      pendingTimeouts.add(tid);
      spawnParticles(events.checkpointReached.x, events.checkpointReached.y, '#2dd4bf', 16, 200);
      session.sendFx('checkpoint', { x: events.checkpointReached.x, y: events.checkpointReached.y });
    }
    if (events.restored) {
      particles = [];
      playTone(170, 'sawtooth', 0.17, 0.08, 80);
      session.sendFx('restore');
    }
    if (events.won) {
      completedExpeditions.add(currentExpId);
      renderExpeditionButtons();
      api.submitScore(getCollectedCoresCount(state));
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
      reset: events.restored,
      immediate: events.won || events.restored || Boolean(events.checkpointReached)
    });
    draw();
    rafId = requestAnimationFrame(tick);
  }

  function onExpClick(e) {
    const btn = e.target.closest('[data-exp]');
    if (!btn) return;
    selectExpedition(btn.dataset.exp);
  }

  function onNextClick() {
    if (session.isGuest()) {
      session.sendAction('nextExp');
      return;
    }
    const nextExp = getNextExpedition();
    if (nextExp) selectExpedition(nextExp.id);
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
        else handleJump(mapped.player);
      }
      if (mapped && mapped.action === 'down') {
        if (session.isGuest()) session.sendAction('pulse');
        else handlePulse(mapped.player);
      }
      if (code === 'KeyC') handleRestore();
      if (code === 'KeyR') selectExpedition(currentExpId);
      if (code === 'KeyN' && state.gameState === 'won') {
        if (session.isGuest()) {
          session.sendAction('nextExp');
        } else {
          const nextExp = getNextExpedition();
          if (nextExp) selectExpedition(nextExp.id);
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
      if (!session.isGuest()) handleJump('p1');
      return;
    }
    if (btn.dataset.action === 'jump-p2') {
      if (session.isGuest()) session.sendAction('jump');
      else if (!session.isHost()) handleJump('p2');
      return;
    }
    if (btn.dataset.action === 'pulse-p1') {
      if (!session.isGuest()) handlePulse('p1');
      return;
    }
    if (btn.dataset.action === 'pulse-p2') {
      if (session.isGuest()) session.sendAction('pulse');
      else if (!session.isHost()) handlePulse('p2');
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

  expBar.addEventListener('click', onExpClick);
  cpBtn.addEventListener('click', handleRestore);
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
      selectExpedition(currentExpId);
    },
    unmount() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      clearPendingTimeouts();
      session.destroy();
      activeTouchKeys.clear();
      expBar.removeEventListener('click', onExpClick);
      cpBtn.removeEventListener('click', handleRestore);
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
