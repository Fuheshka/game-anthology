import { BIOMES, FINISH_X, TOTAL_STAGES, STAGE_LEN } from './levels.js';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  MAX_PLAYER_DIST,
  createExpeditionState,
  getCurrentStageNumber,
  getDistanceProgress,
  getPlankPoints,
  restoreCheckpoint,
  stepExpedition,
  triggerBalancePulse,
  tryJump
} from './logic.js';
import { createCoopSession, isInputFocused, smoothEntity } from '../../src/core/coopSession.js';

const STRINGS = {
  ru: {
    p1: 'Игрок 1:',
    p2: 'Игрок 2:',
    p1Keys: 'A/D, W — прыжок, S — баланс',
    p2Keys: '←/→, ↑ — прыжок, ↓ — баланс',
    stageLabel: 'Этап:',
    hpLabel: 'Прочность:',
    coinsLabel: 'Монеты:',
    distLabel: 'Дистанция:',
    timeLabel: 'Время:',
    hudDistance: 'Дистанция',
    checkpointBtn: 'Чекпоинт (C)',
    cpShort: 'ЧП',
    bounceText: 'БАТУТ',
    finishText: 'ФИНИШ',
    bannerStart: 'Великая экспедиция началась! Берегите аквариум с рыбкой.',
    bannerCheckpoint: 'Чекпоинт сохранён —',
    bannerRestored: 'Откат на чекпоинт —',
    bannerRepaired: (heal) => `Ремкомплект аквариума (+${heal}% прочности)`,
    fellOff: 'Груз свалился с доски!',
    fellPit: 'Упали в пропасть!',
    impact: 'Жёсткая посадка груза!',
    statusPlaying: 'Несите аквариум через 12 этапов! S / ↓ — баланс груза.',
    statusWon: 'Великая экспедиция завершена! Нажмите R для нового забега.',
    statusLost: 'Аквариум повреждён! Нажмите C (чекпоинт) или R (рестарт).',
    winTitle: 'Великая экспедиция завершена!',
    loseTitle: 'Аквариум повреждён!',
    winHint: 'Нажмите R или «Заново», чтобы пройти снова',
    loseHint: 'Нажмите C («Чекпоинт») для возврата на этап или R для полного рестарта',
    summary: (stage, total, coins, time) => `Этап: ${stage} / ${total} · Монеты: ${coins} · Время: ${time}`,
    jump: 'Прыг',
    balance: 'Баланс'
  },
  en: {
    p1: 'Player 1:',
    p2: 'Player 2:',
    p1Keys: 'A/D, W — jump, S — balance',
    p2Keys: '←/→, ↑ — jump, ↓ — balance',
    stageLabel: 'Stage:',
    hpLabel: 'Tank HP:',
    coinsLabel: 'Coins:',
    distLabel: 'Distance:',
    timeLabel: 'Time:',
    hudDistance: 'Distance',
    checkpointBtn: 'Checkpoint (C)',
    cpShort: 'CP',
    bounceText: 'BOUNCE',
    finishText: 'FINISH',
    bannerStart: 'The Grand Expedition begins! Keep the fishbowl safe.',
    bannerCheckpoint: 'Checkpoint saved —',
    bannerRestored: 'Restored checkpoint —',
    bannerRepaired: (heal) => `Tank repair kit (+${heal}% HP)`,
    fellOff: 'Cargo slid off the plank!',
    fellPit: 'Fell into the abyss!',
    impact: 'Hard landing damaged the tank!',
    statusPlaying: 'Carry the fishbowl across 12 stages! S / ↓ — balance pulse.',
    statusWon: 'Grand Expedition complete! Press R to play again.',
    statusLost: 'Fishbowl damaged! Press C (checkpoint) or R (restart).',
    winTitle: 'Grand Expedition Complete!',
    loseTitle: 'Fishbowl Damaged!',
    winHint: 'Press R or Restart to play again',
    loseHint: 'Press C (Checkpoint) to retry stage or R for full restart',
    summary: (stage, total, coins, time) => `Stage: ${stage} / ${total} · Coins: ${coins} · Time: ${time}`,
    jump: 'Jump',
    balance: 'Balance'
  }
};

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function mount(container, api) {
  const lang = api.lang === 'ru' ? 'ru' : 'en';
  const t = STRINGS[lang];

  container.innerHTML = `
    <div class="dd-shell">
      <div class="dd-hud">
        <div class="cc-controls-group">
          <div><span class="p1-accent">${t.p1}</span> ${t.p1Keys}</div>
          <div><span class="p2-accent">${t.p2}</span> ${t.p2Keys}</div>
        </div>
        <div class="dd-badges">
          <div class="dd-badge"><span>${t.stageLabel}</span> <strong data-role="dde-stage">1 / ${TOTAL_STAGES}</strong></div>
          <div class="dd-badge"><span>${t.hpLabel}</span> <span data-role="dde-hp" class="dd-hp-ok">100%</span></div>
          <div class="dd-badge"><span>${t.coinsLabel}</span> <strong data-role="dde-coins">0</strong></div>
          <div class="dd-badge"><span>${t.distLabel}</span> <span data-role="dde-dist">0 / ${FINISH_X}</span></div>
          <div class="dd-badge"><span>${t.timeLabel}</span> <strong data-role="dde-time">00:00</strong></div>
          <button type="button" class="btn rc-cp-btn" data-role="dde-cp">${t.checkpointBtn}</button>
        </div>
      </div>

      <div class="canvas-frame">
        <canvas class="dd-canvas" width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}"></canvas>
      </div>

      <div class="dd-touch-bar" aria-label="Touch controls for two players">
        <div class="dd-touch-group">
          <button type="button" class="dd-touch-btn is-p1" data-key="KeyA" aria-label="P1 Left">&#9664;</button>
          <button type="button" class="dd-touch-btn is-p1" data-jump="p1" aria-label="P1 Jump">${t.jump} 1</button>
          <button type="button" class="dd-touch-btn is-p1" data-balance="p1" aria-label="P1 Balance">${t.balance} 1</button>
          <button type="button" class="dd-touch-btn is-p1" data-key="KeyD" aria-label="P1 Right">&#9654;</button>
        </div>
        <div class="dd-touch-group">
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowLeft" aria-label="P2 Left">&#9664;</button>
          <button type="button" class="dd-touch-btn is-p2" data-jump="p2" aria-label="P2 Jump">${t.jump} 2</button>
          <button type="button" class="dd-touch-btn is-p2" data-balance="p2" aria-label="P2 Balance">${t.balance} 2</button>
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowRight" aria-label="P2 Right">&#9654;</button>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('.dd-canvas');
  const ctx = canvas.getContext('2d');
  const stageText = container.querySelector('[data-role="dde-stage"]');
  const hpText = container.querySelector('[data-role="dde-hp"]');
  const coinsText = container.querySelector('[data-role="dde-coins"]');
  const distText = container.querySelector('[data-role="dde-dist"]');
  const timeText = container.querySelector('[data-role="dde-time"]');
  const cpBtn = container.querySelector('[data-role="dde-cp"]');
  const touchBar = container.querySelector('.dd-touch-bar');

  const keys = {};
  let state = createExpeditionState();
  let guestTarget = null;
  let particles = [];
  let rafId = null;
  let lastTime = 0;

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
          pl.dy || 0,
          pl.broken ? 1 : 0,
          pl.crumbleTimer || 0,
          pl.respawnTimer || 0
        ]);
      }
    }
    return {
      p1: state.p1,
      p2: state.p2,
      cargo: state.cargo,
      cameraX: state.cameraX,
      gameState: state.gameState,
      reasonKey: state.reasonKey,
      shakeTime: state.shakeTime,
      waterSlosh: state.waterSlosh,
      elapsedTime: state.elapsedTime,
      collectedCoins: state.collectedCoins,
      worldTime: state.worldTime,
      bannerKey: state.bannerKey,
      bannerStageLabel: state.bannerStageLabel,
      bannerValue: state.bannerValue,
      bannerTimer: state.bannerTimer,
      activeCpId: state.activeCheckpoint?.id ?? 0,
      coinsFlags: state.world.coins.map((c) => (c.collected ? 1 : 0)),
      repairsFlags: state.world.repairPickups.map((r) => (r.collected ? 1 : 0)),
      cpFlags: state.world.checkpoints.map((c) => (c.reached ? 1 : 0)),
      dynamicPlatforms
    };
  }

  function applyFx(name, d) {
    if (name === 'jump') {
      playTone(d.wasBounce ? 230 : 260, 'triangle', 0.11, 0.07, d.wasBounce ? 640 : 460);
      spawnParticles(d.x, d.y, d.color, 6);
    } else if (name === 'balance') {
      playTone(390, 'sine', 0.12, 0.07, 540);
      spawnParticles(d.x, d.y, '#fde68a', 7, 130);
    } else if (name === 'restore' || name === 'reset') {
      particles = [];
      if (name === 'restore') playTone(175, 'sawtooth', 0.16, 0.08, 85);
    } else if (name === 'bounce') {
      playTone(220, 'sine', 0.18, 0.09, 620);
      spawnParticles(d.x, d.y, '#34d399', 10, 180);
    } else if (name === 'crumble') {
      playTone(135, 'sawtooth', 0.14, 0.07, 65);
      spawnParticles(d.x, d.y, '#c084fc', 10, 160);
    } else if (name === 'land') {
      playTone(110, 'sine', 0.08, 0.05);
    } else if (name === 'coin') {
      playTone(740, 'triangle', 0.1, 0.07, 1040);
      spawnParticles(d.x, d.y, '#fbbf24', 8, 130);
    } else if (name === 'repair') {
      playTone(440, 'sine', 0.12, 0.08, 660);
      spawnParticles(d.x, d.y, '#34d399', 12, 160);
    } else if (name === 'checkpoint') {
      playTone(523, 'triangle', 0.12, 0.08);
      playTone(659, 'triangle', 0.12, 0.08, null, 0.1);
      spawnParticles(d.x, d.y, '#2dd4bf', 14, 180);
    } else if (name === 'impact') {
      playTone(130, 'sawtooth', 0.18, 0.09, 55);
      spawnParticles(d.x, d.y, '#38bdf8', 12, 200);
      if (d.fatal) {
        playTone(180, 'sawtooth', 0.45, 0.11, 45);
        spawnParticles(d.x, d.y, '#f87171', 26, 260);
      }
    } else if (name === 'won') {
      api.submitScore(FINISH_X);
      playTone(523, 'triangle', 0.14, 0.08);
      playTone(659, 'triangle', 0.14, 0.08, null, 0.11);
      playTone(784, 'triangle', 0.25, 0.09, null, 0.22);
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
    onAction(name) {
      if (name === 'jump') handleJump('p2');
      else if (name === 'balance') handleBalance('p2');
      else if (name === 'restore') handleRestoreCheckpoint();
      else if (name === 'restart') resetGame();
    },
    onSnapshot(snap) {
      if (Array.isArray(snap.coinsFlags)) {
        for (let i = 0; i < state.world.coins.length; i++) {
          state.world.coins[i].collected = Boolean(snap.coinsFlags[i]);
        }
      }
      if (Array.isArray(snap.repairsFlags)) {
        for (let i = 0; i < state.world.repairPickups.length; i++) {
          state.world.repairPickups[i].collected = Boolean(snap.repairsFlags[i]);
        }
      }
      if (Array.isArray(snap.cpFlags)) {
        for (let i = 0; i < state.world.checkpoints.length; i++) {
          state.world.checkpoints[i].reached = Boolean(snap.cpFlags[i]);
        }
      }
      if (Array.isArray(snap.dynamicPlatforms)) {
        for (const [idx, x, y, dx, dy, broken, crumbleTimer, respawnTimer] of snap.dynamicPlatforms) {
          const pl = state.world.platforms[idx];
          if (pl) {
            pl.x = x;
            pl.y = y;
            pl.dx = dx;
            pl.dy = dy;
            pl.broken = Boolean(broken);
            pl.crumbleTimer = crumbleTimer;
            pl.respawnTimer = respawnTimer;
          }
        }
      }

      const farJump =
        !guestTarget ||
        snap.gameState !== state.gameState ||
        Math.hypot(snap.p1.x - state.p1.x, snap.p1.y - state.p1.y) > 160;
      if (farJump) {
        session.resetPrediction();
        if (snap.gameState === 'playing' && state.gameState !== 'playing') {
          particles = [];
        }
        state.p1 = { ...snap.p1 };
        state.p2 = { ...snap.p2 };
        state.cameraX = snap.cameraX;
      }
      state.cargo = { ...snap.cargo };
      state.gameState = snap.gameState;
      state.reasonKey = snap.reasonKey;
      state.shakeTime = snap.shakeTime;
      state.waterSlosh = snap.waterSlosh;
      state.elapsedTime = snap.elapsedTime;
      state.collectedCoins = snap.collectedCoins;
      state.worldTime = snap.worldTime;
      state.bannerKey = snap.bannerKey;
      state.bannerStageLabel = snap.bannerStageLabel;
      state.bannerValue = snap.bannerValue;
      state.bannerTimer = snap.bannerTimer;
      state.activeCheckpoint =
        state.world.checkpoints.find((c) => c.id === snap.activeCpId) ?? state.world.checkpoints[0];
      guestTarget = snap;

      const dist = getDistanceProgress(snap);
      if (dist > 0) api.submitScore(dist);
      syncHud();
    },
    onFx: applyFx
  });

  function playTone(freq, type = 'sine', duration = 0.12, gain = 0.08, slideTo = null, delay = 0) {
    api.audio.playTone(freq, { type, duration, gain, slideTo, delay });
  }

  function spawnParticles(x, y, color, count, speed = 150) {
    for (let i = 0; i < count; i++) {
      if (particles.length >= 180) particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        color,
        size: 3 + Math.random() * 4
      });
    }
  }

  function syncHud() {
    const hp = Math.max(0, Math.round(state.cargo.hp));
    hpText.textContent = `${hp}%`;
    hpText.className = hp > 60 ? 'dd-hp-ok' : hp > 30 ? 'dd-hp-warn' : 'dd-hp-crit';

    stageText.textContent = `${getCurrentStageNumber(state)} / ${TOTAL_STAGES}`;
    coinsText.textContent = String(state.collectedCoins);
    timeText.textContent = formatTime(state.elapsedTime);

    const dist = getDistanceProgress(state);
    const reasonText = state.reasonKey ? t[state.reasonKey] : '';
    distText.textContent = reasonText ? `${dist} / ${FINISH_X} (${reasonText})` : `${dist} / ${FINISH_X}`;

    let statusText = t.statusPlaying;
    if (state.gameState === 'won') statusText = t.statusWon;
    else if (state.gameState === 'gameover') statusText = reasonText || t.statusLost;

    api.setHud({
      scoreLabel: t.hudDistance,
      scoreValue: `${dist} / ${FINISH_X}`,
      statusText
    });
  }

  function handleJump(playerKey) {
    const res = tryJump(state, playerKey);
    if (!res.jumped) return;
    state = res.state;
    playTone(
      res.wasBounce ? 230 : 260,
      'triangle',
      0.11,
      0.07,
      res.wasBounce ? 640 : 460
    );
    spawnParticles(res.x, res.y, res.color, 6);
    session.sendFx('jump', { x: res.x, y: res.y, color: res.color, wasBounce: res.wasBounce });
  }

  function handleBalance(playerKey) {
    const res = triggerBalancePulse(state, playerKey);
    if (!res.pulsed) return;
    state = res.state;
    playTone(390, 'sine', 0.12, 0.07, 540);
    spawnParticles(res.x, res.y, '#fde68a', 7, 130);
    session.sendFx('balance', { x: res.x, y: res.y });
  }

  function handleRestoreCheckpoint() {
    if (session.isGuest()) {
      session.sendAction('restore');
      return;
    }
    state = restoreCheckpoint(state);
    particles = [];
    playTone(175, 'sawtooth', 0.16, 0.08, 85);
    syncHud();
    session.sendFx('restore');
    session.sendSnapshot(buildSnapshot(), { immediate: true, reset: true });
  }

  function resetGame() {
    if (session.isGuest()) {
      session.sendAction('restart');
      return;
    }
    state = createExpeditionState();
    particles = [];
    syncHud();
    session.sendFx('reset');
    session.sendSnapshot(buildSnapshot(), { immediate: true, reset: true });
  }

  function clearKeys() {
    for (const code of Object.keys(keys)) {
      keys[code] = false;
    }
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
        if (session.isGuest()) session.sendAction('balance');
        else handleBalance(mapped.player);
      }
      if (code === 'KeyC') handleRestoreCheckpoint();
      if (code === 'KeyR') resetGame();
    }
    keys[code] = true;
  }

  function onKeyUp(e) {
    keys[e.code] = false;
  }

  function onVisibilityChange() {
    if (document.hidden) clearKeys();
  }

  const touchCleanups = [];
  for (const btn of touchBar.querySelectorAll('.dd-touch-btn')) {
    const holdKey = btn.dataset.key;
    const jumpPlayer = btn.dataset.jump;
    const balancePlayer = btn.dataset.balance;

    const onDown = (e) => {
      e.preventDefault();
      if (holdKey) keys[holdKey] = true;
      if (jumpPlayer) {
        if (session.isGuest()) {
          if (jumpPlayer === 'p2') session.sendAction('jump');
        } else if (!session.isHost() || jumpPlayer === 'p1') {
          handleJump(jumpPlayer);
        }
      }
      if (balancePlayer) {
        if (session.isGuest()) {
          if (balancePlayer === 'p2') session.sendAction('balance');
        } else if (!session.isHost() || balancePlayer === 'p1') {
          handleBalance(balancePlayer);
        }
      }
    };
    const onUp = () => {
      if (holdKey) keys[holdKey] = false;
    };

    btn.addEventListener('pointerdown', onDown);
    btn.addEventListener('pointerup', onUp);
    btn.addEventListener('pointerleave', onUp);
    btn.addEventListener('pointercancel', onUp);
    touchCleanups.push(() => {
      btn.removeEventListener('pointerdown', onDown);
      btn.removeEventListener('pointerup', onUp);
      btn.removeEventListener('pointerleave', onUp);
      btn.removeEventListener('pointercancel', onUp);
    });
  }

  cpBtn.addEventListener('click', handleRestoreCheckpoint);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearKeys);
  document.addEventListener('visibilitychange', onVisibilityChange);

  function update(dt) {
    if (session.isGuest()) {
      const ctrl = session.resolve(keys);
      if (ctrl.localGuestInput) session.syncGuestInput(ctrl.localGuestInput);
      if (guestTarget) {
        smoothEntity(state.p1, guestTarget.p1, dt);
        state.p2 = session.predictPlatformer(state, guestTarget, dt, stepExpedition, tryJump);
        state.cameraX += (guestTarget.cameraX - state.cameraX) * Math.min(1, dt * 18);
        state.shakeTime = Math.max(0, state.shakeTime - dt);
        state.bannerTimer = Math.max(0, state.bannerTimer - dt);
        syncHud();
      }
      for (const c of state.world.coins) {
        if (!c.collected) c.phase += 3 * dt;
      }
      for (const rp of state.world.repairPickups) {
        if (!rp.collected) rp.phase += 2.5 * dt;
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 420 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      return;
    }

    const { p1Move, p2Move } = session.resolve(keys);

    const { state: nextState, events } = stepExpedition(state, { p1Move, p2Move }, dt);
    state = nextState;

    for (const bounce of events.bounces) {
      playTone(220, 'sine', 0.18, 0.09, 620);
      spawnParticles(bounce.x, bounce.y, '#34d399', 10, 180);
      session.sendFx('bounce', { x: bounce.x, y: bounce.y });
    }
    for (const crumble of events.crumbles) {
      playTone(135, 'sawtooth', 0.14, 0.07, 65);
      spawnParticles(crumble.x, crumble.y, '#c084fc', 10, 160);
      session.sendFx('crumble', { x: crumble.x, y: crumble.y });
    }
    if (events.landed) {
      playTone(110, 'sine', 0.08, 0.05);
      session.sendFx('land');
    }
    for (const coin of events.coinsCollected) {
      playTone(740, 'triangle', 0.1, 0.07, 1040);
      spawnParticles(coin.x, coin.y, '#fbbf24', 8, 130);
      session.sendFx('coin', { x: coin.x, y: coin.y });
    }
    for (const rp of events.repairsCollected) {
      playTone(440, 'sine', 0.12, 0.08, 660);
      spawnParticles(rp.x, rp.y, '#34d399', 12, 160);
      session.sendFx('repair', { x: rp.x, y: rp.y });
    }
    if (events.checkpointReached) {
      playTone(523, 'triangle', 0.12, 0.08);
      playTone(659, 'triangle', 0.12, 0.08, null, 0.1);
      spawnParticles(events.checkpointReached.x, events.checkpointReached.y, '#2dd4bf', 14, 180);
      session.sendFx('checkpoint', { x: events.checkpointReached.x, y: events.checkpointReached.y });
    }
    for (const imp of events.impacts) {
      playTone(130, 'sawtooth', 0.18, 0.09, 55);
      spawnParticles(imp.x, imp.y, '#38bdf8', 12, 200);
      if (imp.fatal) {
        playTone(180, 'sawtooth', 0.45, 0.11, 45);
        spawnParticles(imp.x, imp.y, '#f87171', 26, 260);
      }
      session.sendFx('impact', { x: imp.x, y: imp.y, fatal: imp.fatal });
    }
    if (events.lost) {
      api.submitScore(getDistanceProgress(state));
    }
    if (events.won) {
      api.submitScore(FINISH_X);
      playTone(523, 'triangle', 0.14, 0.08);
      playTone(659, 'triangle', 0.14, 0.08, null, 0.11);
      playTone(784, 'triangle', 0.25, 0.09, null, 0.22);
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
      immediate: events.won || events.lost || Boolean(events.checkpointReached)
    });
  }

  function drawPlayer(player, label) {
    ctx.save();
    ctx.translate(player.x, player.y);

    if (player.balanceFlash > 0) {
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, player.r + (0.35 - player.balanceFlash) * 34, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(0, 0, player.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = player.accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-6, -3, 2.8, 0, Math.PI * 2);
    ctx.arc(6, -3, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 4);
    ctx.restore();
  }

  function getBannerMessage() {
    if (state.bannerTimer <= 0 || !state.bannerKey) return '';
    if (state.bannerKey === 'start') return t.bannerStart;
    if (state.bannerKey === 'checkpoint') {
      return `${t.bannerCheckpoint} ${state.bannerStageLabel?.[lang] ?? ''}`;
    }
    if (state.bannerKey === 'restored') {
      return `${t.bannerRestored} ${state.bannerStageLabel?.[lang] ?? ''}`;
    }
    if (state.bannerKey === 'repaired') {
      return t.bannerRepaired(state.bannerValue);
    }
    return '';
  }

  function draw() {
    const { p1, p2, cargo, world, cameraX, shakeTime, waterSlosh } = state;
    const stageIdx = Math.max(0, Math.min(TOTAL_STAGES - 1, getCurrentStageNumber(state) - 1));
    const biome = BIOMES[stageIdx] || BIOMES[0];

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (shakeTime > 0) {
      const mag = shakeTime * 28;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    ctx.fillStyle = biome.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = biome.strip;
    for (let i = 0; i < 14; i++) {
      const bx = (((i * 230 - cameraX * 0.25) % 3220) + 3220) % 3220 - 220;
      const bh = 90 + (i % 4) * 55;
      ctx.fillRect(bx, canvas.height - bh - 40, 125, bh + 40);
    }

    ctx.save();
    ctx.translate(-cameraX, 0);

    // Stage dividers
    for (let s = 1; s <= TOTAL_STAGES; s++) {
      const sx = s * STAGE_LEN;
      if (sx < cameraX - 30 || sx > cameraX + canvas.width + 30) continue;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, canvas.height);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Checkpoints
    for (const cp of world.checkpoints) {
      if (cp.x < cameraX - 80 || cp.x > cameraX + canvas.width + 80) continue;
      ctx.fillStyle = cp.reached ? '#2dd4bf' : '#64748b';
      ctx.fillRect(cp.x - 2, cp.y - 36, 4, 36);
      ctx.beginPath();
      ctx.moveTo(cp.x + 2, cp.y - 36);
      ctx.lineTo(cp.x + 24, cp.y - 27);
      ctx.lineTo(cp.x + 2, cp.y - 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cp.reached ? '#ccfbf1' : '#94a3b8';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(`${t.cpShort} ${cp.id + 1}`, cp.x - 12, cp.y - 44);
    }

    // Coins
    for (const c of world.coins) {
      if (c.collected) continue;
      if (c.x < cameraX - 50 || c.x > cameraX + canvas.width + 50) continue;
      const cy = c.y + Math.sin(c.phase) * 5;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(c.x, cy, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Repair pickups
    for (const rp of world.repairPickups) {
      if (rp.collected) continue;
      if (rp.x < cameraX - 60 || rp.x > cameraX + canvas.width + 60) continue;
      const ry = rp.y + Math.sin(rp.phase) * 5;
      ctx.fillStyle = '#10b981';
      drawRoundedRect(ctx, rp.x - 11, ry - 11, 22, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rp.x - 2.5, ry - 7, 5, 14);
      ctx.fillRect(rp.x - 7, ry - 2.5, 14, 5);
    }

    // Finish flag
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(FINISH_X, 270, 6, 140);
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.moveTo(FINISH_X + 6, 274);
    ctx.lineTo(FINISH_X + 68, 295);
    ctx.lineTo(FINISH_X + 6, 316);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eef2ff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(t.finishText, FINISH_X + 8, 260);

    // Platforms
    for (const plat of world.platforms) {
      if (plat.broken) continue;
      if (plat.x + plat.w < cameraX - 100 || plat.x > cameraX + canvas.width + 100) continue;

      ctx.save();
      if (plat.type === 'crumble' && plat.crumbleTimer > 0) {
        ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 3);
      }

      if (plat.type === 'bounce') {
        ctx.fillStyle = '#10b981';
        ctx.fillRect(plat.x, plat.y, plat.w, 12);
        ctx.fillStyle = '#334155';
        ctx.fillRect(plat.x, plat.y + 12, plat.w, plat.h - 12);
        ctx.fillStyle = '#a7f3d0';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.fillText(t.bounceText, plat.x + 22, plat.y - 6);
      } else if (plat.type === 'crumble') {
        ctx.fillStyle = '#9333ea';
        ctx.fillRect(plat.x, plat.y, plat.w, 12);
        ctx.fillStyle = '#2e243d';
        ctx.fillRect(plat.x, plat.y + 12, plat.w, 48);
      } else if (plat.type === 'ice') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(plat.x, plat.y, plat.w, 12);
        ctx.fillStyle = '#253952';
        ctx.fillRect(plat.x, plat.y + 12, plat.w, plat.h - 12);
      } else if (plat.type === 'moving') {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(plat.x, plat.y, plat.w, 12);
        ctx.fillStyle = '#3d3122';
        ctx.fillRect(plat.x, plat.y + 12, plat.w, 44);
      } else {
        ctx.fillStyle = '#334155';
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = '#475569';
        ctx.fillRect(plat.x, plat.y, plat.w, 8);
      }
      ctx.restore();
    }

    // Plank and fishbowl cargo (always oriented left-to-right)
    const { a, b } = getPlankPoints(p1, p2);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const angle = Math.atan2(dy, dx);
    const plankLen = Math.max(120, Math.min(MAX_PLAYER_DIST + 16, Math.hypot(dx, dy) + 12));

    ctx.save();
    ctx.translate((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
    ctx.rotate(angle);

    ctx.fillStyle = '#d97706';
    drawRoundedRect(ctx, -plankLen * 0.5, -6, plankLen, 12, 5);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const tankX = cargo.u * (plankLen * 0.44);
    const tankY = -6 - cargo.hop;
    ctx.save();
    ctx.translate(tankX, tankY);
    ctx.rotate(-angle * 0.45);

    const sloshAngle = Math.sin(performance.now() * 0.015) * waterSlosh * 0.25;
    ctx.save();
    ctx.rotate(sloshAngle);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    drawRoundedRect(ctx, -22, -22, 44, 22, 5);
    ctx.fill();

    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.ellipse(cargo.fishX * 0.5, -11, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const tailDir = cargo.fishVx >= 0 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(cargo.fishX * 0.5 + tailDir * 6, -11);
    ctx.lineTo(cargo.fishX * 0.5 + tailDir * 12, -15);
    ctx.lineTo(cargo.fishX * 0.5 + tailDir * 12, -7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = cargo.hitCooldown > 0 ? '#f87171' : '#bae6fd';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -24, -32, 48, 32, 5);
    ctx.stroke();

    if (cargo.hp < 85) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-10, -30);
      ctx.lineTo(-4, -18);
      ctx.lineTo(-9, -10);
      if (cargo.hp < 50) {
        ctx.moveTo(14, -26);
        ctx.lineTo(7, -14);
        ctx.lineTo(13, -4);
      }
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();

    drawPlayer(p1, '1');
    drawPlayer(p2, '2');

    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Biome badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    drawRoundedRect(ctx, 20, 14, 265, 32, 8);
    ctx.fill();
    ctx.fillStyle = biome.accent;
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.fillText(biome.name[lang], 32, 34);

    const bannerMsg = getBannerMessage();
    if (bannerMsg) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.bannerTimer);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      drawRoundedRect(ctx, canvas.width * 0.5 - 235, 14, 470, 34, 9);
      ctx.fill();
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(bannerMsg, canvas.width * 0.5, 35);
      ctx.restore();
    }

    if (state.gameState !== 'playing') {
      ctx.fillStyle = 'rgba(10, 14, 24, 0.76)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.textAlign = 'center';
      ctx.fillStyle = state.gameState === 'won' ? '#34d399' : '#f87171';
      ctx.font = 'bold 38px system-ui, sans-serif';
      ctx.fillText(
        state.gameState === 'won' ? t.winTitle : t.loseTitle,
        canvas.width * 0.5,
        canvas.height * 0.5 - 24
      );
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillText(
        t.summary(
          getCurrentStageNumber(state),
          TOTAL_STAGES,
          state.collectedCoins,
          formatTime(state.elapsedTime)
        ),
        canvas.width * 0.5,
        canvas.height * 0.5 + 14
      );
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(
        state.gameState === 'won' ? t.winHint : t.loseHint,
        canvas.width * 0.5,
        canvas.height * 0.5 + 46
      );
      ctx.textAlign = 'left';
    }

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    draw();
    rafId = requestAnimationFrame(loop);
  }

  syncHud();
  lastTime = performance.now();
  rafId = requestAnimationFrame(loop);

  return {
    restart: resetGame,
    unmount() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      session.destroy();
      cpBtn.removeEventListener('click', handleRestoreCheckpoint);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      for (const cleanup of touchCleanups) cleanup();
    }
  };
}
