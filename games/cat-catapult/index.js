import {
  BALL_R,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FLOOR_Y,
  GOAL_COUNT,
  GRAVITY,
  PLATFORMS,
  createCatapultState,
  fireCatapult,
  stepCatapult,
  triggerBallJump
} from './logic.js';
import { createCoopSession, isInputFocused, smoothEntity } from '../../src/core/coopSession.js';

const STRINGS = {
  ru: {
    p1: 'И1 (Шар):',
    p1Keys: 'A / D — катить, W — прыжок',
    p2: 'И2 (Стрелок):',
    p2Keys: '← / → — угол, ↑ / ↓ — сила, Space / Enter — ВЫСТРЕЛ!',
    targetLabel: 'Цель:',
    timeLabel: 'Время:',
    secUnit: 'с',
    hudTarget: 'Цели',
    bounceText: 'БАТУТ',
    bombText: '-5с',
    gaugePrefix: 'КАТАПУЛЬТА: угол',
    gaugePower: 'сила',
    statusPlaying: 'Сбейте 12 мишеней до конца таймера!',
    statusWon: 'Все 12 целей сбиты! Красивый полёт!',
    statusLost: 'Время вышло! Нажмите R или «Заново»',
    timeoutReason: 'Время вышло! Не успели сбить все цели.',
    winTitle: 'Все 12 целей сбиты! Красивый полёт!',
    loseTitle: 'Время вышло!',
    timeLeftPrefix: 'Осталось времени:',
    overlayHint: 'Нажмите R или кнопку «Заново», чтобы сыграть ещё раунд',
    jump: 'Прыг',
    fire: 'Огонь!',
    powerUp: 'Сила +',
    powerDown: 'Сила -'
  },
  en: {
    p1: 'P1 (Ball):',
    p1Keys: 'A / D — roll, W — jump',
    p2: 'P2 (Gunner):',
    p2Keys: '← / → — angle, ↑ / ↓ — power, Space / Enter — FIRE!',
    targetLabel: 'Targets:',
    timeLabel: 'Time:',
    secUnit: 's',
    hudTarget: 'Targets',
    bounceText: 'BOUNCE',
    bombText: '-5s',
    gaugePrefix: 'CATAPULT: angle',
    gaugePower: 'power',
    statusPlaying: 'Hit 12 targets before time runs out!',
    statusWon: 'All 12 targets cleared! Great shot!',
    statusLost: 'Time is up! Press R or Restart',
    timeoutReason: 'Time ran out before hitting all targets.',
    winTitle: 'All 12 targets cleared! Great shot!',
    loseTitle: 'Time is up!',
    timeLeftPrefix: 'Time left:',
    overlayHint: 'Press R or click Restart to play another round',
    jump: 'Jump',
    fire: 'Fire!',
    powerUp: 'Pwr +',
    powerDown: 'Pwr -'
  }
};

export function mount(container, api) {
  const t = STRINGS[api.lang] ?? STRINGS.en;

  container.innerHTML = `
    <div class="cc-shell">
      <div class="dd-hud">
        <div class="cc-controls-group">
          <div><span class="p1-accent">${t.p1}</span> ${t.p1Keys}</div>
          <div><span class="p2-accent">${t.p2}</span> ${t.p2Keys}</div>
        </div>
        <div class="dd-badges">
          <div class="dd-badge">
            <span>${t.targetLabel}</span>
            <strong data-role="cc-target">0 / ${GOAL_COUNT}</strong>
          </div>
          <div class="dd-badge">
            <span>${t.timeLabel}</span>
            <strong data-role="cc-time">60.0 ${t.secUnit}</strong>
          </div>
        </div>
      </div>

      <div class="canvas-frame">
        <canvas class="cc-canvas" width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}"></canvas>
      </div>

      <div class="dd-touch-bar" aria-label="Touch controls for two players">
        <div class="dd-touch-group">
          <button type="button" class="dd-touch-btn is-p1" data-key="KeyA" aria-label="P1 Left">&#9664;</button>
          <button type="button" class="dd-touch-btn is-p1" data-action="jump" aria-label="P1 Jump">${t.jump}</button>
          <button type="button" class="dd-touch-btn is-p1" data-key="KeyD" aria-label="P1 Right">&#9654;</button>
        </div>
        <div class="dd-touch-group">
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowLeft" aria-label="P2 Aim Left">&#8634;</button>
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowDown" aria-label="Power Down">${t.powerDown}</button>
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowUp" aria-label="Power Up">${t.powerUp}</button>
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowRight" aria-label="P2 Aim Right">&#8635;</button>
          <button type="button" class="dd-touch-btn is-p2 is-fire" data-action="fire" aria-label="P2 Fire">${t.fire}</button>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('.cc-canvas');
  const ctx = canvas.getContext('2d');
  const targetHud = container.querySelector('[data-role="cc-target"]');
  const timeHud = container.querySelector('[data-role="cc-time"]');
  const touchBar = container.querySelector('.dd-touch-bar');

  const keys = {};
  const activeTouchKeys = new Map();
  let state = createCatapultState();
  let guestTarget = null;
  let particles = [];
  let rafId = null;
  let lastTime = 0;
  const pendingTimeouts = new Set();

  function buildSnapshot() {
    return {
      ball: state.ball,
      cat: state.cat,
      targets: state.targets,
      timeLeft: state.timeLeft,
      scoreCount: state.scoreCount,
      gameState: state.gameState,
      failReasonKey: state.failReasonKey,
      shakeTimer: state.shakeTimer,
      launchCooldown: state.launchCooldown
    };
  }

  function applyFx(name, d) {
    if (name === 'jump') {
      playTone(220, 'triangle', 0.12, 0.08, 420);
      spawnParticles(d.x, d.y, '#38bdf8', 8, 140);
    } else if (name === 'fire') {
      playTone(190, 'sawtooth', 0.14, 0.09, 640);
      spawnParticles(d.x, d.y, '#f472b6', 14, 220);
    } else if (name === 'timedOut') {
      playTone(160, 'sawtooth', 0.45, 0.11, 45);
      spawnParticles(state.cat.x, state.cat.y, '#f87171', 26, 260);
    } else if (name === 'ballLanded') {
      playTone(115, 'sine', 0.08, 0.05);
    } else if (name === 'bounce') {
      playTone(260, 'sine', 0.16, 0.09, 640);
      spawnParticles(d.x, d.y, '#34d399', 10, 170);
    } else if (name === 'wallHit') {
      playTone(300, 'triangle', 0.07, 0.06);
    } else if (name === 'targetHit') {
      if (d.isBomb) {
        playTone(135, 'sawtooth', 0.22, 0.1, 60);
        spawnParticles(d.x, d.y, '#f43f5e', 18, 240);
      } else {
        playTone(540 + d.scoreCount * 25, 'triangle', 0.14, 0.09, 860);
        spawnParticles(d.x, d.y, '#fbbf24', 18, 230);
        api.submitScore(d.scoreCount);
      }
    } else if (name === 'won') {
      api.submitScore(GOAL_COUNT);
      playTone(523, 'triangle', 0.14, 0.08);
      const t1 = setTimeout(() => playTone(659, 'triangle', 0.14, 0.08), 110);
      const t2 = setTimeout(() => playTone(784, 'triangle', 0.25, 0.09), 220);
      pendingTimeouts.add(t1);
      pendingTimeouts.add(t2);
    } else if (name === 'catCatch') {
      playTone(360, 'sine', 0.09, 0.07, 520);
      spawnParticles(d.x, d.y, '#a5f3fc', 8, 120);
    } else if (name === 'catFloorDrop') {
      playTone(140, 'sawtooth', 0.15, 0.08, 70);
      spawnParticles(d.x, d.y, '#fb7185', 10, 150);
    } else if (name === 'catRecoverJump') {
      playTone(340, 'triangle', 0.1, 0.07, 500);
    } else if (name === 'restart') {
      clearPendingTimeouts();
      particles = [];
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
      if (name === 'fire') handleFire();
      else if (name === 'restart') restart();
    },
    onSnapshot(snap) {
      const resetOrMode =
        !guestTarget ||
        snap.gameState !== state.gameState ||
        snap.cat.state !== guestTarget.cat.state ||
        Math.hypot(snap.ball.x - state.ball.x, snap.ball.y - state.ball.y) > 150;
      if (!guestTarget || snap.gameState !== state.gameState || snap.timeLeft > state.timeLeft + 1) {
        session.resetPrediction();
      }
      if (resetOrMode) {
        if (snap.gameState === 'playing' && state.gameState !== 'playing') {
          particles = [];
        }
        state = structuredClone(snap);
      } else {
        state.targets = snap.targets.map((tg) => ({ ...tg }));
        state.timeLeft = snap.timeLeft;
        state.scoreCount = snap.scoreCount;
        state.gameState = snap.gameState;
        state.failReasonKey = snap.failReasonKey;
        state.shakeTimer = snap.shakeTimer;
        state.launchCooldown = snap.launchCooldown;
      }
      guestTarget = snap;
      if (state.scoreCount > 0) api.submitScore(state.scoreCount);
      syncHud();
    },
    onFx: applyFx
  });

  function playTone(freq, type = 'sine', dur = 0.12, gain = 0.08, slideTo = null, delay = 0) {
    api.audio.playTone(freq, { type, duration: dur, gain, slideTo, delay });
  }

  function spawnParticles(x, y, color, count, speed = 180) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 60,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        color,
        size: 3 + Math.random() * 4
      });
    }
  }

  function syncHud() {
    targetHud.textContent = `${state.scoreCount} / ${GOAL_COUNT}`;
    timeHud.textContent = `${state.timeLeft.toFixed(1)} ${t.secUnit}`;
    timeHud.style.color = state.timeLeft < 10 ? '#f87171' : '#f8fafc';

    let statusText = t.statusPlaying;
    if (state.gameState === 'won') statusText = t.statusWon;
    else if (state.gameState === 'gameover') statusText = t.statusLost;

    api.setHud({
      scoreLabel: t.hudTarget,
      scoreValue: `${state.scoreCount} / ${GOAL_COUNT}`,
      statusText
    });
  }

  function handleBallJump() {
    const res = triggerBallJump(state);
    if (!res.jumped) return;
    state = res.state;
    playTone(220, 'triangle', 0.12, 0.08, 420);
    spawnParticles(res.x, res.y, '#38bdf8', 8, 140);
    session.sendFx('jump', { x: res.x, y: res.y });
  }

  function handleFire() {
    const res = fireCatapult(state);
    if (!res.fired) return;
    state = res.state;
    playTone(190, 'sawtooth', 0.14, 0.09, 640);
    spawnParticles(res.x, res.y, '#f472b6', 14, 220);
    session.sendFx('fire', { x: res.x, y: res.y });
    session.sendSnapshot(buildSnapshot(), { immediate: true });
  }

  function clearPendingTimeouts() {
    for (const id of pendingTimeouts) {
      clearTimeout(id);
    }
    pendingTimeouts.clear();
  }

  function restart() {
    if (session.isGuest()) {
      session.sendAction('restart');
      return;
    }
    clearPendingTimeouts();
    state = createCatapultState();
    particles = [];
    lastTime = 0;
    syncHud();
    session.sendFx('restart');
    session.sendSnapshot(buildSnapshot(), { immediate: true, reset: true });
  }

  function drawAimPreview() {
    const { ball, cat } = state;
    const startX = ball.x + Math.cos(cat.aimAngle) * 18;
    const startY = ball.y - BALL_R + Math.sin(cat.aimAngle) * 18;
    const speed = 460 + cat.power * 620;
    let px = startX;
    let py = startY;
    let pvx = ball.vx * 0.55 + Math.cos(cat.aimAngle) * speed;
    let pvy = ball.vy * 0.4 + Math.sin(cat.aimAngle) * speed;
    const step = 0.045;

    for (let i = 1; i <= 11; i++) {
      pvy += GRAVITY * 0.85 * step;
      px += pvx * step;
      py += pvy * step;
      if (py > FLOOR_Y) break;
      ctx.fillStyle = `rgba(244, 114, 182, ${1 - i * 0.08})`;
      ctx.beginPath();
      ctx.arc(px, py, 4.5 - i * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBall() {
    const { ball } = state;
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.rot);

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 0, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-BALL_R, 0);
    ctx.lineTo(BALL_R, 0);
    ctx.moveTo(0, -BALL_R);
    ctx.lineTo(0, BALL_R);
    ctx.stroke();

    ctx.restore();
  }

  function drawCat() {
    const { cat } = state;
    ctx.save();
    ctx.translate(cat.x, cat.y);
    if (cat.state === 'flying') {
      ctx.rotate(cat.spin);
    } else if (cat.state === 'riding') {
      ctx.rotate(cat.aimAngle + Math.PI * 0.5);
    }

    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(-13, -17);
    ctx.lineTo(-3, -10);
    ctx.moveTo(2, -10);
    ctx.lineTo(10, -17);
    ctx.lineTo(10, -6);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(4, -2, 2.5, 0, Math.PI * 2);
    ctx.arc(10, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawCatapultGauge() {
    const { cat } = state;
    const w = 250;
    const x = CANVAS_WIDTH * 0.5 - w * 0.5;
    const y = 18;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, 16, 8);
    ctx.fill();

    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, (w - 4) * cat.power, 12, 6);
    ctx.fill();

    const deg = Math.round(Math.abs((cat.aimAngle * 180) / Math.PI));
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${t.gaugePrefix} ${deg}° | ${t.gaugePower} ${Math.round(cat.power * 100)}%`,
      CANVAS_WIDTH * 0.5,
      y + 30
    );
    ctx.textAlign = 'left';
  }

  function draw() {
    ctx.save();
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (state.shakeTimer > 0) {
      const mag = state.shakeTimer * 24;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    for (let gx = 60; gx < CANVAS_WIDTH; gx += 60) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, FLOOR_Y);
      ctx.stroke();
    }

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, FLOOR_Y, CANVAS_WIDTH, CANVAS_HEIGHT - FLOOR_Y);
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, FLOOR_Y, CANVAS_WIDTH, 6);

    for (const p of PLATFORMS) {
      ctx.fillStyle = p.kind === 'bumper' ? '#10b981' : '#334155';
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      if (p.kind === 'bumper') {
        ctx.fillStyle = '#a7f3d0';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(t.bounceText, p.x + p.w * 0.5, p.y - 6);
        ctx.textAlign = 'left';
      }
    }

    for (const target of state.targets) {
      ctx.save();
      ctx.translate(target.x, target.y);
      if (target.isBomb) {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(0, 0, target.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fecdd3';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(t.bombText, 0, 4);
      } else {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, 0, target.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 0, target.r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (state.cat.state === 'riding' && state.gameState === 'playing') {
      drawAimPreview();
    }

    drawBall();
    drawCat();

    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    drawCatapultGauge();
    ctx.restore();

    if (state.gameState !== 'playing') {
      ctx.fillStyle = 'rgba(11, 16, 32, 0.78)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.textAlign = 'center';
      ctx.fillStyle = state.gameState === 'won' ? '#34d399' : '#f87171';
      ctx.font = 'bold 36px system-ui, sans-serif';
      ctx.fillText(
        state.gameState === 'won' ? t.winTitle : t.loseTitle,
        CANVAS_WIDTH * 0.5,
        CANVAS_HEIGHT * 0.5 - 20
      );

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(
        state.gameState === 'won'
          ? `${t.timeLeftPrefix} ${state.timeLeft.toFixed(1)} ${t.secUnit}`
          : t.timeoutReason,
        CANVAS_WIDTH * 0.5,
        CANVAS_HEIGHT * 0.5 + 18
      );

      ctx.fillStyle = '#94a3b8';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(t.overlayHint, CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.5 + 52);
      ctx.textAlign = 'left';
    }
  }

  function tick(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (session.isGuest()) {
      const ctrl = session.resolve(keys);
      if (ctrl.localGuestInput) session.syncGuestInput(ctrl.localGuestInput);
      if (guestTarget) {
        smoothEntity(state.ball, guestTarget.ball, dt);
        const projected = session.predictGuest(
          () => guestTarget, dt,
          (world, input, delta, action) => {
            if (action === 'fire') world = fireCatapult(world).state;
            return stepCatapult(world, {
              aimDelta: input.move, powerDelta: Number(input.up) - Number(input.down)
            }, delta).state;
          }
        );
        state.cat = { ...projected.cat };
        if (state.cat.state === 'riding') {
          state.cat.x = state.ball.x;
          state.cat.y = state.ball.y - BALL_R - 14;
        }
        state.shakeTimer = Math.max(0, state.shakeTimer - dt);
        syncHud();
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 440 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      draw();
      rafId = requestAnimationFrame(tick);
      return;
    }

    const ctrl = session.resolve(keys);
    const ballMove = ctrl.p1Move;
    const aimDelta = ctrl.p2Move;
    const powerDelta = (ctrl.p2Up ? 1 : 0) - (ctrl.p2Down ? 1 : 0);

    const step = stepCatapult(state, { ballMove, aimDelta, powerDelta }, dt);
    state = step.state;
    const { events } = step;

    if (events.timedOut) {
      playTone(160, 'sawtooth', 0.45, 0.11, 45);
      spawnParticles(state.cat.x, state.cat.y, '#f87171', 26, 260);
      session.sendFx('timedOut');
    }
    if (events.ballLanded) {
      playTone(115, 'sine', 0.08, 0.05);
      session.sendFx('ballLanded');
    }
    for (const b of events.bounces) {
      playTone(260, 'sine', 0.16, 0.09, 640);
      spawnParticles(b.x, b.y, '#34d399', 10, 170);
      session.sendFx('bounce', { x: b.x, y: b.y });
    }
    for (let i = 0; i < events.wallHits; i++) {
      playTone(300, 'triangle', 0.07, 0.06);
      session.sendFx('wallHit');
    }
    for (const hit of events.targetHits) {
      if (hit.isBomb) {
        playTone(135, 'sawtooth', 0.22, 0.1, 60);
        spawnParticles(hit.x, hit.y, '#f43f5e', 18, 240);
      } else {
        playTone(540 + hit.scoreCount * 25, 'triangle', 0.14, 0.09, 860);
        spawnParticles(hit.x, hit.y, '#fbbf24', 18, 230);
        api.submitScore(hit.scoreCount);
      }
      session.sendFx('targetHit', { x: hit.x, y: hit.y, isBomb: hit.isBomb, scoreCount: hit.scoreCount });
    }
    if (events.won) {
      api.submitScore(GOAL_COUNT);
      playTone(523, 'triangle', 0.14, 0.08);
      const t1 = setTimeout(() => playTone(659, 'triangle', 0.14, 0.08), 110);
      const t2 = setTimeout(() => playTone(784, 'triangle', 0.25, 0.09), 220);
      pendingTimeouts.add(t1);
      pendingTimeouts.add(t2);
      session.sendFx('won');
    }
    if (events.catCatch) {
      playTone(360, 'sine', 0.09, 0.07, 520);
      spawnParticles(events.catCatch.x, events.catCatch.y, '#a5f3fc', 8, 120);
      session.sendFx('catCatch', events.catCatch);
    }
    if (events.catFloorDrop) {
      playTone(140, 'sawtooth', 0.15, 0.08, 70);
      spawnParticles(events.catFloorDrop.x, events.catFloorDrop.y, '#fb7185', 10, 150);
      session.sendFx('catFloorDrop', events.catFloorDrop);
    }
    if (events.catRecoverJump) {
      playTone(340, 'triangle', 0.1, 0.07, 500);
      session.sendFx('catRecoverJump');
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 440 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    syncHud();
    session.sendSnapshot(buildSnapshot(), {
      immediate: events.won || events.timedOut || events.targetHits.length > 0
    });
    draw();
    rafId = requestAnimationFrame(tick);
  }

  function onKeyDown(e) {
    if (isInputFocused(e)) return;
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (!keys[code]) {
      const mapped = session.mapKey(code);
      if (mapped && mapped.player === 'p1' && mapped.action === 'up') {
        handleBallJump();
      }
      if (mapped && mapped.player === 'p2' && mapped.action === 'fire') {
        if (session.isGuest()) session.sendAction('fire');
        else handleFire();
      }
      if (code === 'KeyR') restart();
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
    if (btn.dataset.action === 'jump') {
      if (!session.isGuest()) handleBallJump();
      return;
    }
    if (btn.dataset.action === 'fire') {
      if (session.isGuest()) session.sendAction('fire');
      else if (!session.isHost()) handleFire();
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
    restart,
    unmount() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      clearPendingTimeouts();
      session.destroy();
      activeTouchKeys.clear();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      touchBar.removeEventListener('pointerdown', onTouchPointerDown);
      window.removeEventListener('pointerup', onGlobalPointerEnd);
      window.removeEventListener('pointercancel', onGlobalPointerEnd);
    }
  };
}
