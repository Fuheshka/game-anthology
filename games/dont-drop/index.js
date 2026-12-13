import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FINISH_X,
  PLATFORMS,
  createDontDropState,
  getDistanceProgress,
  getPlankPoints,
  stepDontDrop,
  tryJump
} from './logic.js';
import { createCoopSession, isInputFocused, smoothEntity } from '../../src/core/coopSession.js';

const STRINGS = {
  ru: {
    p1: 'Игрок 1:',
    p2: 'Игрок 2:',
    p1Keys: 'A / D + W (прыжок)',
    p2Keys: '← / → + ↑ (прыжок)',
    cargoLabel: 'Прочность груза:',
    distLabel: 'Дистанция:',
    hudDistance: 'Дистанция',
    statusPlaying: 'Несите аквариум до финиша!',
    statusWon: 'Груз доставлен! Нажми R или «Заново»',
    statusLost: 'Аквариум разбит! Нажми R или «Заново»',
    fellOff: 'Груз свалился с доски!',
    fellPit: 'Упали в пропасть!',
    impact: 'Сильный удар по аквариуму!',
    finishText: 'ФИНИШ',
    bounceText: 'БАТУТ',
    winTitle: 'Победа! Рыбка в безопасности!',
    loseTitle: 'Аквариум разбит!',
    overlayHint: 'Нажмите R или кнопку «Заново» для нового забега',
    jump: 'Прыг'
  },
  en: {
    p1: 'Player 1:',
    p2: 'Player 2:',
    p1Keys: 'A / D + W (jump)',
    p2Keys: '← / → + ↑ (jump)',
    cargoLabel: 'Cargo HP:',
    distLabel: 'Distance:',
    hudDistance: 'Distance',
    statusPlaying: 'Carry the fishbowl to the finish!',
    statusWon: 'Delivered safely! Press R or Restart',
    statusLost: 'Fishbowl shattered! Press R or Restart',
    fellOff: 'Cargo slid off the plank!',
    fellPit: 'Fell into the abyss!',
    impact: 'Hard impact damaged the tank!',
    finishText: 'FINISH',
    bounceText: 'BOUNCE',
    winTitle: 'Victory! Fish delivered safely!',
    loseTitle: 'Fishbowl shattered!',
    overlayHint: 'Press R or click Restart to play again',
    jump: 'Jump'
  }
};

export function mount(container, api) {
  const t = STRINGS[api.lang] ?? STRINGS.en;

  container.innerHTML = `
    <div class="dd-shell">
      <div class="dd-hud">
        <div>
          <span class="p1-accent">${t.p1}</span> ${t.p1Keys} &nbsp;|&nbsp;
          <span class="p2-accent">${t.p2}</span> ${t.p2Keys}
        </div>
        <div class="dd-badges">
          <div class="dd-badge">
            <span>${t.cargoLabel}</span>
            <span data-role="dd-hp" class="dd-hp-ok">100%</span>
          </div>
          <div class="dd-badge">
            <span>${t.distLabel}</span>
            <span data-role="dd-dist">0 / ${FINISH_X}</span>
          </div>
        </div>
      </div>

      <div class="canvas-frame">
        <canvas class="dd-canvas" width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}"></canvas>
      </div>

      <div class="dd-touch-bar" aria-label="Touch controls for two players">
        <div class="dd-touch-group">
          <button type="button" class="dd-touch-btn is-p1" data-key="KeyA" aria-label="P1 Left">&#9664;</button>
          <button type="button" class="dd-touch-btn is-p1" data-jump="p1" aria-label="P1 Jump">${t.jump} 1</button>
          <button type="button" class="dd-touch-btn is-p1" data-key="KeyD" aria-label="P1 Right">&#9654;</button>
        </div>
        <div class="dd-touch-group">
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowLeft" aria-label="P2 Left">&#9664;</button>
          <button type="button" class="dd-touch-btn is-p2" data-jump="p2" aria-label="P2 Jump">${t.jump} 2</button>
          <button type="button" class="dd-touch-btn is-p2" data-key="ArrowRight" aria-label="P2 Right">&#9654;</button>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('.dd-canvas');
  const ctx = canvas.getContext('2d');
  const hpText = container.querySelector('[data-role="dd-hp"]');
  const distText = container.querySelector('[data-role="dd-dist"]');
  const touchBar = container.querySelector('.dd-touch-bar');

  const keys = {};
  let state = createDontDropState();
  let guestTarget = null;
  let particles = [];
  let rafId = null;
  let lastTime = 0;
  const pendingTimeouts = new Set();

  function buildSnapshot() {
    return {
      p1: state.p1,
      p2: state.p2,
      cargo: state.cargo,
      cameraX: state.cameraX,
      gameState: state.gameState,
      shakeTime: state.shakeTime,
      waterSlosh: state.waterSlosh,
      reasonKey: state.reasonKey
    };
  }

  function applyFx(name, d) {
    if (name === 'jump') {
      playTone(260, 'triangle', 0.11, 0.07, 460);
      spawnParticles(d.x, d.y, d.color, 6);
    } else if (name === 'bounce') {
      playTone(220, 'sine', 0.18, 0.09, 620);
      spawnParticles(d.x, d.y, '#34d399', 10, 180);
    } else if (name === 'land') {
      playTone(110, 'sine', 0.08, 0.05);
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
      const t1 = setTimeout(() => playTone(659, 'triangle', 0.14, 0.08), 110);
      const t2 = setTimeout(() => playTone(784, 'triangle', 0.25, 0.09), 220);
      pendingTimeouts.add(t1);
      pendingTimeouts.add(t2);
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
      if (name === 'jump') handleJump('p2');
      else if (name === 'restart') restart();
    },
    onSnapshot(snap) {
      const resetOrFar =
        !guestTarget ||
        snap.gameState !== state.gameState ||
        Math.hypot(snap.p1.x - state.p1.x, snap.p1.y - state.p1.y) > 140;
      if (resetOrFar) {
        session.resetPrediction();
        if (snap.gameState === 'playing' && state.gameState !== 'playing') {
          particles = [];
        }
        state = structuredClone(snap);
      } else {
        state.cargo = { ...snap.cargo };
        state.gameState = snap.gameState;
        state.shakeTime = snap.shakeTime;
        state.waterSlosh = snap.waterSlosh;
        state.reasonKey = snap.reasonKey;
      }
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
    playTone(260, 'triangle', 0.11, 0.07, 460);
    spawnParticles(res.x, res.y, res.color, 6);
    session.sendFx('jump', { x: res.x, y: res.y, color: res.color });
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
    state = createDontDropState();
    particles = [];
    lastTime = 0;
    syncHud();
    session.sendFx('restart');
    session.sendSnapshot(buildSnapshot(), { immediate: true, reset: true });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
  }

  function drawPlayer(player, label) {
    ctx.save();
    ctx.translate(player.x, player.y);

    // Body
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(0, 0, player.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = player.accent;
    ctx.stroke();

    // Subtle top highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(-5, -7, player.r * 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Player number badge
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);

    ctx.restore();
  }

  function draw() {
    ctx.save();
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Screen shake on impact
    if (state.shakeTime > 0) {
      const mag = state.shakeTime * 28;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Parallax silhouette background
    ctx.fillStyle = '#161c2e';
    for (let i = 0; i < 14; i++) {
      const bx = (((i * 220 - state.cameraX * 0.25) % 3080) + 3080) % 3080 - 200;
      const bh = 90 + (i % 4) * 55;
      ctx.fillRect(bx, CANVAS_HEIGHT - bh - 40, 120, bh + 40);
    }

    ctx.translate(-state.cameraX, 0);

    // Finish flag
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(FINISH_X, 270, 6, 140);
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.moveTo(FINISH_X + 6, 274);
    ctx.lineTo(FINISH_X + 66, 294);
    ctx.lineTo(FINISH_X + 6, 314);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eef2ff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(t.finishText, FINISH_X + 8, 260);

    // Platforms
    for (const plat of PLATFORMS) {
      if (plat.x + plat.w < state.cameraX - 100 || plat.x > state.cameraX + CANVAS_WIDTH + 100) {
        continue;
      }
      if (plat.type === 'bounce') {
        ctx.fillStyle = '#10b981';
        ctx.fillRect(plat.x, plat.y, plat.w, 12);
        ctx.fillStyle = '#334155';
        ctx.fillRect(plat.x, plat.y + 12, plat.w, plat.h - 12);
        ctx.fillStyle = '#a7f3d0';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.fillText(t.bounceText, plat.x + 34, plat.y - 6);
      } else {
        ctx.fillStyle = '#334155';
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = '#475569';
        ctx.fillRect(plat.x, plat.y, plat.w, 8);
      }
    }

    // Plank and fishbowl cargo
    const { a, b } = getPlankPoints(state);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const angle = Math.atan2(dy, dx);
    const { cargo } = state;

    ctx.save();
    ctx.translate((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
    ctx.rotate(angle);

    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.roundRect(-95, -6, 190, 12, 5);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const tankX = cargo.u * 85;
    const tankY = -6 - cargo.hop;
    ctx.save();
    ctx.translate(tankX, tankY);
    ctx.rotate(-angle * 0.45);

    const sloshAngle = Math.sin(performance.now() * 0.015) * state.waterSlosh * 0.25;
    ctx.save();
    ctx.rotate(sloshAngle);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.beginPath();
    ctx.roundRect(-22, -22, 44, 22, [2, 2, 6, 6]);
    ctx.fill();

    // Fish inside tank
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

    // Glass frame
    ctx.strokeStyle = cargo.hitCooldown > 0 ? '#f87171' : '#bae6fd';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-24, -32, 48, 32, 5);
    ctx.stroke();

    // Cracks on damage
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

    drawPlayer(state.p1, '1');
    drawPlayer(state.p2, '2');

    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Win / Game Over overlay
    if (state.gameState !== 'playing') {
      ctx.fillStyle = 'rgba(10, 14, 24, 0.72)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.textAlign = 'center';
      ctx.fillStyle = state.gameState === 'won' ? '#34d399' : '#f87171';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillText(
        state.gameState === 'won' ? t.winTitle : t.loseTitle,
        CANVAS_WIDTH * 0.5,
        CANVAS_HEIGHT * 0.5 - 22
      );

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '16px system-ui, sans-serif';
      const detail =
        state.gameState === 'won'
          ? `${t.distLabel} ${getDistanceProgress(state)} / ${FINISH_X}`
          : state.reasonKey
            ? t[state.reasonKey]
            : t.statusLost;
      ctx.fillText(detail, CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.5 + 14);
      ctx.fillText(t.overlayHint, CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.5 + 44);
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
        smoothEntity(state.p1, guestTarget.p1, dt);
        state.p2 = session.predictPlatformer(state, guestTarget, dt, stepDontDrop, tryJump);
        state.cameraX += (guestTarget.cameraX - state.cameraX) * Math.min(1, dt * 18);
        state.shakeTime = Math.max(0, state.shakeTime - dt);
        syncHud();
      }
      updateParticles(dt);
      draw();
      rafId = requestAnimationFrame(tick);
      return;
    }

    if (state.gameState === 'playing') {
      const { p1Move, p2Move } = session.resolve(keys);
      const step = stepDontDrop(state, { p1Move, p2Move }, dt);
      state = step.state;

      for (const b of step.events.bounces) {
        playTone(220, 'sine', 0.18, 0.09, 620);
        spawnParticles(b.x, b.y, '#34d399', 10, 180);
        session.sendFx('bounce', { x: b.x, y: b.y });
      }
      for (const _l of step.events.landings) {
        playTone(110, 'sine', 0.08, 0.05);
        session.sendFx('land');
      }
      for (const imp of step.events.impacts) {
        playTone(130, 'sawtooth', 0.18, 0.09, 55);
        spawnParticles(imp.x, imp.y, '#38bdf8', 12, 200);
        if (imp.fatal) {
          playTone(180, 'sawtooth', 0.45, 0.11, 45);
          spawnParticles(imp.x, imp.y, '#f87171', 26, 260);
        }
        session.sendFx('impact', { x: imp.x, y: imp.y, fatal: imp.fatal });
      }

      const dist = getDistanceProgress(state);
      if (dist > 0) {
        api.submitScore(dist);
      }

      if (step.events.won) {
        api.submitScore(FINISH_X);
        playTone(523, 'triangle', 0.14, 0.08);
        const t1 = setTimeout(() => playTone(659, 'triangle', 0.14, 0.08), 110);
        const t2 = setTimeout(() => playTone(784, 'triangle', 0.25, 0.09), 220);
        pendingTimeouts.add(t1);
        pendingTimeouts.add(t2);
        session.sendFx('won');
      }

      syncHud();
      session.sendSnapshot(buildSnapshot(), {
        immediate: step.events.won || step.events.impacts.some((i) => i.fatal)
      });
    }

    updateParticles(dt);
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
      if (mapped && mapped.action === 'up') {
        if (session.isGuest()) session.sendAction('jump');
        else handleJump(mapped.player);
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

  const activeTouchKeys = new Map();

  function onTouchPointerDown(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.jump) {
      if (session.isGuest()) {
        if (btn.dataset.jump === 'p2') session.sendAction('jump');
      } else if (!session.isHost() || btn.dataset.jump === 'p1') {
        handleJump(btn.dataset.jump);
      }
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
