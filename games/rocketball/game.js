import {
  ARENA_W,
  ARENA_H,
  GOAL_HEIGHT,
  GOAL_DEPTH,
  CORNER_CHAMFER,
  getGoalBounds,
  getGoalPosts,
  applyRadialDeadzone,
  createMatchState,
  resetKickoff,
  stepMatch
} from './logic.js';
import { createAudio } from './audio.js';

const I18N = {
  ru: {
    title: 'Ракетбол',
    menuBtn: 'Меню',
    lblMode: 'Режим',
    lblScore: 'Счёт',
    lblBots: 'Боты',
    lblPowerups: 'Бонусы',
    endless: 'Бесконечный',
    to5: 'До 5',
    to10: 'До 10',
    botsOff: 'Выкл',
    botsAuto: 'Авто',
    botsPro: 'Про',
    on: 'ВКЛ',
    off: 'ВЫКЛ',
    play: 'Играть',
    padsLabel: 'Геймпадов',
    red: 'Красные',
    blue: 'Синие',
    overtime: 'ОВЕРТАЙМ',
    pause: 'ПАУЗА',
    pauseHint: 'Нажми P или Esc, чтобы продолжить',
    startMsg: 'Забивает тот, кто последним коснулся мяча.',
    startTeamMsg: 'В свои ворота забить нельзя! Рывок — мощный удар.',
    padConnected: 'Геймпад подключён. Нажми кнопку или двинь стик.',
    padDisconnected: 'Геймпад отключён.',
    goal: 'забивает гол!',
    goalPlain: 'Гол!',
    ownGoalBlocked: 'В свои ворота нельзя!',
    powerShot: 'Мощный удар!',
    save: 'Сейв!',
    nova: 'Нова!',
    overtimeMsg: 'Ничья — Золотой гол!',
    winsMsg: 'победил! Нажми R или Space для новой игры.',
    teamWinsMsg: 'победили! Нажми R или Space для новой игры.',
    p1Ctrl: 'геймпад 1 / стрелки + Enter',
    p2Ctrl: 'геймпад 2 / WASD + Space',
    p3Ctrl: 'геймпад 3 / IJKL + O',
    p4Ctrl: 'геймпад 4 / TFGH + Y',
    pwTurbo: 'Турбо',
    pwGiant: 'Гигант',
    pwMagnet: 'Магнит',
    pwNova: 'Нова'
  },
  en: {
    title: 'Rocketball',
    menuBtn: 'Menu',
    lblMode: 'Mode',
    lblScore: 'Score Limit',
    lblBots: 'Bots',
    lblPowerups: 'Power-Ups',
    endless: 'Endless',
    to5: 'To 5',
    to10: 'To 10',
    botsOff: 'Off',
    botsAuto: 'Auto',
    botsPro: 'Pro',
    on: 'ON',
    off: 'OFF',
    play: 'Play',
    padsLabel: 'Gamepads',
    red: 'Red',
    blue: 'Blue',
    overtime: 'OVERTIME',
    pause: 'PAUSED',
    pauseHint: 'Press P or Esc to resume',
    startMsg: 'Last player to touch the ball scores.',
    startTeamMsg: 'No own goals! Dash triggers a Power Shot.',
    padConnected: 'Gamepad connected. Press a button or move the stick.',
    padDisconnected: 'Gamepad disconnected.',
    goal: 'scores!',
    goalPlain: 'Goal!',
    ownGoalBlocked: 'Own goal blocked!',
    powerShot: 'Power Shot!',
    save: 'Save!',
    nova: 'Nova!',
    overtimeMsg: 'Tie — Golden Goal!',
    winsMsg: 'wins! Press R or Space for a rematch.',
    teamWinsMsg: 'win! Press R or Space for a rematch.',
    p1Ctrl: 'pad 1 / Arrows + Enter',
    p2Ctrl: 'pad 2 / WASD + Space',
    p3Ctrl: 'pad 3 / IJKL + O',
    p4Ctrl: 'pad 4 / TFGH + Y',
    pwTurbo: 'Turbo',
    pwGiant: 'Giant',
    pwMagnet: 'Magnet',
    pwNova: 'Nova'
  }
};

function detectLanguage() {
  try {
    const saved = localStorage.getItem('anthology_lang');
    if (saved === 'ru' || saved === 'en') return saved;
  } catch {
    // Ignore storage issues
  }
  return (navigator.language || '').toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = createAudio();

let lang = detectLanguage();
let modeSetting = 'ffa'; // 'ffa' | 'teams' | 'duel'
let scoreLimit = 0; // 0 = endless, 5, 10
let botsSetting = 'off'; // 'off' | 'auto' | 'pro'
let powerupsEnabled = true;

let menuOpen = true;
let paused = false;
let message = '';
let messageTimer = 0;

// Subtle visual FX pools
const particles = [];
const dashGhosts = [];
const ballTrail = [];
const shockwaves = [];
let shakePower = 0;
let hitstopTimer = 0;
let wallFlash = 0;
let netRipple = { left: 0, right: 0 };

const keys = new Set();
const preventedKeys = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter']);

const elTitle = document.getElementById('title');
const elMenuOverlay = document.getElementById('menu-overlay');
const elBtnMenu = document.getElementById('btn-menu');
const elBtnMute = document.getElementById('btn-mute');
const elBtnRestart = document.getElementById('btn-restart');
const elBtnLang = document.getElementById('btn-lang');
const elBtnPlay = document.getElementById('btn-play');
const elLegend = document.getElementById('legend');

function t(key) {
  return I18N[lang]?.[key] || I18N.en[key] || key;
}

function buildSlots(mode, botsMode) {
  const count = mode === 'teams' ? 4 : mode === 'duel' ? 2 : 3;
  if (botsMode === 'off') {
    return Array.from({ length: count }, () => 'human');
  }
  if (mode === 'teams') {
    return ['human', 'auto', 'auto', 'bot'];
  }
  if (mode === 'duel') {
    return ['human', 'auto'];
  }
  return ['human', 'auto', 'auto'];
}

function createConfiguredMatch() {
  const isEndless = scoreLimit === 0;
  const st = createMatchState({
    mode: modeSetting,
    targetScore: scoreLimit,
    matchDuration: isEndless ? 0 : 120,
    powerupsEnabled,
    botDifficulty: botsSetting === 'pro' ? 'pro' : 'normal',
    slots: buildSlots(modeSetting, botsSetting)
  });
  resetKickoff(st, 0);
  return st;
}

let matchState = createConfiguredMatch();

function startMatch() {
  audio.unlock();
  menuOpen = false;
  paused = false;
  elMenuOverlay.classList.add('hidden');
  particles.length = 0;
  dashGhosts.length = 0;
  ballTrail.length = 0;
  shockwaves.length = 0;
  shakePower = 0;
  hitstopTimer = 0;
  wallFlash = 0;
  netRipple.left = 0;
  netRipple.right = 0;

  matchState = createConfiguredMatch();
  message = modeSetting === 'ffa' ? t('startMsg') : t('startTeamMsg');
  messageTimer = 3.5;
}

function openMenu() {
  menuOpen = true;
  paused = false;
  elMenuOverlay.classList.remove('hidden');
}

function updateUi() {
  document.documentElement.lang = lang;
  document.title = t('title');
  elTitle.textContent = t('title');
  document.getElementById('menu-title').textContent = t('title');
  elBtnMenu.textContent = t('menuBtn');
  elBtnMute.textContent = audio.isMuted() ? '🔇' : '🔊';
  elBtnLang.textContent = lang.toUpperCase();

  document.getElementById('lbl-mode').textContent = t('lblMode');
  document.getElementById('lbl-score').textContent = t('lblScore');
  document.getElementById('lbl-bots').textContent = t('lblBots');
  document.getElementById('lbl-powerups').textContent = t('lblPowerups');

  document.getElementById('opt-endless').textContent = t('endless');
  document.getElementById('opt-5').textContent = t('to5');
  document.getElementById('opt-10').textContent = t('to10');

  document.getElementById('opt-bots-off').textContent = t('botsOff');
  document.getElementById('opt-bots-auto').textContent = t('botsAuto');
  document.getElementById('opt-bots-pro').textContent = t('botsPro');

  document.getElementById('opt-pw-on').textContent = t('on');
  document.getElementById('opt-pw-off').textContent = t('off');
  elBtnPlay.textContent = t('play');

  const items = [
    { cls: 'p1', label: 'P1', text: t('p1Ctrl') },
    { cls: 'p2', label: 'P2', text: t('p2Ctrl') }
  ];
  if (modeSetting !== 'duel') {
    items.push({
      cls: modeSetting === 'teams' ? 'p3-red' : 'p3',
      label: 'P3',
      text: t('p3Ctrl')
    });
  }
  if (modeSetting === 'teams') {
    items.push({ cls: 'p4', label: 'P4', text: t('p4Ctrl') });
  }
  elLegend.innerHTML = items
    .map(
      (i) =>
        `<span class="legend-item"><span class="legend-badge ${i.cls}">${i.label}</span>${i.text}</span>`
    )
    .join('');
}

// Menu pill wiring
document.getElementById('grp-mode').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mode]');
  if (!btn) return;
  audio.unlock();
  modeSetting = btn.dataset.mode;
  document.querySelectorAll('#grp-mode .pill-btn').forEach((b) => b.classList.toggle('is-on', b === btn));
  matchState = createConfiguredMatch();
  updateUi();
});

document.getElementById('grp-score').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-score]');
  if (!btn) return;
  audio.unlock();
  scoreLimit = Number(btn.dataset.score);
  document.querySelectorAll('#grp-score .pill-btn').forEach((b) => b.classList.toggle('is-on', b === btn));
});

document.getElementById('grp-bots').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-bots]');
  if (!btn) return;
  audio.unlock();
  botsSetting = btn.dataset.bots;
  document.querySelectorAll('#grp-bots .pill-btn').forEach((b) => b.classList.toggle('is-on', b === btn));
});

document.getElementById('grp-powerups').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-powerups]');
  if (!btn) return;
  audio.unlock();
  powerupsEnabled = btn.dataset.powerups === 'on';
  document.querySelectorAll('#grp-powerups .pill-btn').forEach((b) => b.classList.toggle('is-on', b === btn));
});

elBtnPlay.addEventListener('click', startMatch);
elBtnMenu.addEventListener('click', () => {
  if (menuOpen) startMatch();
  else openMenu();
});

elBtnMute.addEventListener('click', () => {
  audio.toggleMute();
  elBtnMute.textContent = audio.isMuted() ? '🔇' : '🔊';
});

elBtnRestart.addEventListener('click', startMatch);

elBtnLang.addEventListener('click', () => {
  lang = lang === 'ru' ? 'en' : 'ru';
  try {
    localStorage.setItem('anthology_lang', lang);
  } catch {
    // Ignore
  }
  updateUi();
});

window.addEventListener('keydown', (event) => {
  if (preventedKeys.has(event.code)) {
    event.preventDefault();
  }
  audio.unlock();

  if (!event.repeat) {
    if (event.code === 'KeyM') {
      audio.toggleMute();
      elBtnMute.textContent = audio.isMuted() ? '🔇' : '🔊';
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      if (!menuOpen && matchState.phase !== 'finished') {
        paused = !paused;
      }
    } else if (event.code === 'KeyR' && !menuOpen) {
      startMatch();
      return;
    } else if ((event.code === 'Space' || event.code === 'Enter') && (menuOpen || matchState.phase === 'finished')) {
      startMatch();
      return;
    }
  }

  keys.add(event.code);
});

window.addEventListener('keyup', (event) => {
  if (preventedKeys.has(event.code)) {
    event.preventDefault();
  }
  keys.delete(event.code);
});

window.addEventListener('blur', () => {
  keys.clear();
});

window.addEventListener('gamepadconnected', () => {
  message = t('padConnected');
  messageTimer = 2.5;
});

window.addEventListener('gamepaddisconnected', () => {
  message = t('padDisconnected');
  messageTimer = 2.5;
});

function getConnectedPadsByIndex() {
  const raw = navigator.getGamepads?.() || [];
  const map = new Map();
  let count = 0;
  for (let i = 0; i < raw.length; i++) {
    const pad = raw[i];
    if (pad) {
      map.set(pad.index, pad);
      count++;
    }
  }
  return { map, count };
}

function readGamepad(pad) {
  if (!pad) return null;
  const { mx: ax, my: ay } = applyRadialDeadzone(pad.axes?.[0] ?? 0, pad.axes?.[1] ?? 0, 0.18);
  let mx = ax;
  let my = ay;

  if (pad.buttons?.[12]?.pressed) my -= 1;
  if (pad.buttons?.[13]?.pressed) my += 1;
  if (pad.buttons?.[14]?.pressed) mx -= 1;
  if (pad.buttons?.[15]?.pressed) mx += 1;

  const dashButtons = [0, 1, 2, 3, 5, 7];
  const dash = dashButtons.some((idx) => Boolean(pad.buttons?.[idx]?.pressed));
  return { mx, my, dash };
}

function readKeyboardForPlayer(id) {
  let mx = 0;
  let my = 0;
  let dash = false;

  if (id === 0) {
    // P1: Arrows + Enter
    if (keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('ArrowRight')) mx += 1;
    if (keys.has('ArrowUp')) my -= 1;
    if (keys.has('ArrowDown')) my += 1;
    dash = keys.has('Enter') || keys.has('Numpad0');
  } else if (id === 1) {
    // P2: WASD + Space
    if (keys.has('KeyA')) mx -= 1;
    if (keys.has('KeyD')) mx += 1;
    if (keys.has('KeyW')) my -= 1;
    if (keys.has('KeyS')) my += 1;
    dash = keys.has('Space');
  } else if (id === 2) {
    // P3: IJKL + O
    if (keys.has('KeyJ')) mx -= 1;
    if (keys.has('KeyL')) mx += 1;
    if (keys.has('KeyI')) my -= 1;
    if (keys.has('KeyK')) my += 1;
    dash = keys.has('KeyO');
  } else if (id === 3) {
    // P4: TFGH + Y
    if (keys.has('KeyF')) mx -= 1;
    if (keys.has('KeyH')) mx += 1;
    if (keys.has('KeyT')) my -= 1;
    if (keys.has('KeyG')) my += 1;
    dash = keys.has('KeyY');
  }

  return { mx, my, dash };
}

function collectHumanInputs(padMap) {
  const inputs = {};
  for (const player of matchState.players) {
    const kb = readKeyboardForPlayer(player.id);
    const pad = readGamepad(padMap.get(player.id));
    if (pad && (Math.abs(pad.mx) > 0.01 || Math.abs(pad.my) > 0.01 || pad.dash)) {
      inputs[player.id] = pad;
    } else {
      inputs[player.id] = kb;
    }
  }
  return inputs;
}

function spawnParticles(x, y, count, color, speedMin, speedMax, size = 3.5, life = 0.42) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = speedMin + Math.random() * (speedMax - speedMin);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: size * (0.65 + Math.random() * 0.6),
      color,
      life: life * (0.7 + Math.random() * 0.5),
      maxLife: life
    });
  }
}

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'dash') {
      audio.dash();
      const player = matchState.players[ev.playerId];
      if (player) {
        dashGhosts.push({ x: ev.x, y: ev.y, r: player.r, color: ev.color, life: 0.18 });
      }
      spawnParticles(ev.x, ev.y, 7, ev.color, 60, 190, 3.2, 0.28);
    } else if (ev.type === 'ball_hit') {
      audio.kick(ev.intensity);
      spawnParticles(ev.x, ev.y, 5, '#ffd75e', 55, 160, 2.8, 0.22);
    } else if (ev.type === 'power_shot') {
      audio.powerShot();
      hitstopTimer = 0.035;
      shakePower = Math.max(shakePower, 6.5);
      spawnParticles(ev.x, ev.y, 14, '#ff9d3b', 110, 380, 4, 0.36);
      shockwaves.push({ x: ev.x, y: ev.y, r: 12, maxR: 72, color: '#ff9d3b', alpha: 0.8 });
      message = t('powerShot');
      messageTimer = 0.9;
    } else if (ev.type === 'wall_bounce') {
      audio.wallBounce(ev.intensity);
      wallFlash = Math.min(1, wallFlash + ev.intensity * 0.45);
      spawnParticles(ev.x, ev.y, 4, 'rgba(255,255,255,0.75)', 40, 130, 2.4, 0.2);
    } else if (ev.type === 'post_hit') {
      audio.postHit();
      shakePower = Math.max(shakePower, 4.5);
      spawnParticles(ev.x, ev.y, 9, '#e2e8f0', 85, 240, 3, 0.28);
    } else if (ev.type === 'own_goal_blocked') {
      audio.blocked();
      spawnParticles(ev.x, ev.y, 10, '#38bdf8', 70, 220, 3.2, 0.32);
      message = t('ownGoalBlocked');
      messageTimer = 1.0;
    } else if (ev.type === 'boost_pad') {
      audio.boostPad();
      spawnParticles(ev.x, ev.y, 10, '#5aa2ff', 70, 210, 3.2, 0.32);
    } else if (ev.type === 'powerup_pickup') {
      audio.powerup();
      const map = {
        turbo: t('pwTurbo'),
        giant: t('pwGiant'),
        magnet: t('pwMagnet'),
        nova: t('pwNova')
      };
      message = map[ev.powerupType] || ev.powerupType;
      messageTimer = 1.0;
      spawnParticles(ev.x, ev.y, 12, '#57e389', 70, 220, 3.5, 0.35);
    } else if (ev.type === 'nova_blast') {
      audio.nova();
      shakePower = Math.max(shakePower, 9);
      shockwaves.push({ x: ev.x, y: ev.y, r: 20, maxR: 210, color: '#c084fc', alpha: 0.9 });
      spawnParticles(ev.x, ev.y, 18, '#c084fc', 140, 420, 4, 0.42);
      message = t('nova');
      messageTimer = 0.9;
    } else if (ev.type === 'save') {
      audio.save();
      message = t('save');
      messageTimer = 1.0;
    } else if (ev.type === 'overtime') {
      audio.overtime();
      message = t('overtimeMsg');
      messageTimer = 2.0;
    } else if (ev.type === 'goal') {
      audio.goal();
      hitstopTimer = 0.055;
      shakePower = 13;
      netRipple[ev.side] = 1.0;
      spawnParticles(ev.x, ev.y, 22, ev.scorerColor, 130, 520, 4.8, 0.7);
      spawnParticles(ev.x, ev.y, 14, '#ffd75e', 100, 420, 4, 0.62);
      shockwaves.push({ x: ev.x, y: ev.y, r: 16, maxR: 210, color: ev.scorerColor, alpha: 0.95 });

      message = ev.scorerName ? `${ev.scorerName} ${t('goal')}` : t('goalPlain');
      messageTimer = 1.45;
    } else if (ev.type === 'match_end') {
      audio.victory();
      if (matchState.config.mode === 'ffa') {
        const p = matchState.players[ev.winner] || matchState.players[0];
        message = `${p.name} ${t('winsMsg')}`;
      } else {
        const teamName = ev.winner === 0 ? t('red') : t('blue');
        message = `${teamName} ${t('teamWinsMsg')}`;
      }
      messageTimer = 999;
    }
  }
}

function updateFx(dt) {
  if (messageTimer > 0 && matchState.phase !== 'finished') {
    messageTimer = Math.max(0, messageTimer - dt);
  }
  if (shakePower > 0) {
    shakePower = Math.max(0, shakePower - dt * 36);
  }
  if (wallFlash > 0) {
    wallFlash = Math.max(0, wallFlash - dt * 3.5);
  }
  netRipple.left = Math.max(0, netRipple.left - dt * 1.6);
  netRipple.right = Math.max(0, netRipple.right - dt * 1.6);

  for (const player of matchState.players) {
    if (player.dashActiveTimer > 0.05 && Math.random() < 0.65) {
      dashGhosts.push({ x: player.x, y: player.y, r: player.r, color: player.color, life: 0.16 });
    }
  }

  if (matchState.ball.visible) {
    const speed = Math.hypot(matchState.ball.vx, matchState.ball.vy);
    if (speed > 110) {
      ballTrail.push({
        x: matchState.ball.x,
        y: matchState.ball.y,
        hot: matchState.ball.powerTimer > 0,
        life: 0.2
      });
    }
  }

  for (let i = dashGhosts.length - 1; i >= 0; i--) {
    dashGhosts[i].life -= dt;
    if (dashGhosts[i].life <= 0) dashGhosts.splice(i, 1);
  }

  for (let i = ballTrail.length - 1; i >= 0; i--) {
    ballTrail[i].life -= dt;
    if (ballTrail[i].life <= 0) ballTrail.splice(i, 1);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-3.8 * dt);
    p.vy *= Math.exp(-3.8 * dt);
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 11);
    sw.alpha -= dt * 2.4;
    if (sw.alpha <= 0) shockwaves.splice(i, 1);
  }
}

function traceChamferedArenaPath() {
  const c = CORNER_CHAMFER;
  ctx.beginPath();
  ctx.moveTo(c, 0);
  ctx.lineTo(ARENA_W - c, 0);
  ctx.lineTo(ARENA_W, c);
  ctx.lineTo(ARENA_W, ARENA_H - c);
  ctx.lineTo(ARENA_W - c, ARENA_H);
  ctx.lineTo(c, ARENA_H);
  ctx.lineTo(0, ARENA_H - c);
  ctx.lineTo(0, c);
  ctx.closePath();
}

function drawPlayer(player) {
  ctx.save();

  if (player.powerup) {
    const ringColor =
      player.powerup.type === 'turbo'
        ? '#38bdf8'
        : player.powerup.type === 'giant'
          ? '#ff9248'
          : player.powerup.type === 'magnet'
            ? '#f43f5e'
            : '#c084fc';
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r + 12, 0, Math.PI * 2);
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.beginPath();
  ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
  ctx.fillStyle = player.color;
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = player.dashActiveTimer > 0 ? 'rgba(255, 255, 255, 0.75)' : 'rgba(0, 0, 0, 0.35)';
  ctx.stroke();

  const tipX = player.x + Math.cos(player.angle) * (player.r - 4);
  const tipY = player.y + Math.sin(player.angle) * (player.r - 4);
  ctx.beginPath();
  ctx.arc(tipX, tipY, 3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fill();

  ctx.fillStyle = '#081018';
  ctx.font = 'bold 16px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(player.name, player.x, player.y);

  const isBot = player.slotMode === 'bot' || (player.slotMode === 'auto' && !player.humanActive);
  if (isBot) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.font = 'bold 10px system-ui';
    ctx.fillText('BOT', player.x, player.y - player.r - 13);
  }

  if (player.dashCooldown > 0) {
    const ratio = 1 - player.dashCooldown / player.dashCooldownMax;
    ctx.beginPath();
    ctx.arc(
      player.x,
      player.y,
      player.r + 7,
      -Math.PI / 2,
      -Math.PI / 2 + ratio * Math.PI * 2
    );
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r + 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
}

function drawGoalPocket(x, y, w, h, color, ripple, isLeft) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);

  if (ripple > 0.02) {
    const wave = Math.sin(performance.now() * 0.03) * ripple * 5;
    ctx.strokeStyle = `rgba(255, 255, 255, ${ripple * 0.45})`;
    ctx.lineWidth = 1.5;
    for (let ny = y + 14; ny < y + h; ny += 18) {
      ctx.beginPath();
      ctx.moveTo(x, ny);
      ctx.quadraticCurveTo(x + w * 0.5 + (isLeft ? -wave : wave), ny + wave * 0.35, x + w, ny);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function formatTimer(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function draw(padCount) {
  ctx.clearRect(0, 0, ARENA_W, ARENA_H);
  ctx.fillStyle = '#0d131d';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);

  ctx.save();
  if (shakePower > 0.2) {
    ctx.translate((Math.random() * 2 - 1) * shakePower, (Math.random() * 2 - 1) * shakePower);
  }

  ctx.save();
  traceChamferedArenaPath();
  ctx.clip();

  ctx.fillStyle = '#111823';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ARENA_W / 2, 0);
  ctx.lineTo(ARENA_W / 2, ARENA_H);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ARENA_W / 2, ARENA_H / 2, 70, 0, Math.PI * 2);
  ctx.stroke();

  const { top: goalTop } = getGoalBounds();
  const leftGoalFill = matchState.config.mode === 'ffa' ? 'rgba(255, 93, 93, 0.14)' : 'rgba(255, 93, 93, 0.16)';
  const rightGoalFill = matchState.config.mode === 'ffa' ? 'rgba(90, 162, 255, 0.14)' : 'rgba(90, 162, 255, 0.16)';

  drawGoalPocket(0, goalTop, GOAL_DEPTH, GOAL_HEIGHT, leftGoalFill, netRipple.left, true);
  drawGoalPocket(ARENA_W - GOAL_DEPTH, goalTop, GOAL_DEPTH, GOAL_HEIGHT, rightGoalFill, netRipple.right, false);

  ctx.restore();

  ctx.save();
  traceChamferedArenaPath();
  ctx.lineWidth = 2;
  ctx.strokeStyle = wallFlash > 0.05
    ? `rgba(255, 255, 255, ${0.14 + wallFlash * 0.35})`
    : 'rgba(255, 255, 255, 0.12)';
  ctx.stroke();
  ctx.restore();

  for (const post of getGoalPosts()) {
    ctx.beginPath();
    ctx.arc(post.x, post.y, post.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#081018';
    ctx.stroke();
  }

  for (const pad of matchState.boostPads) {
    ctx.save();
    if (pad.active) {
      ctx.beginPath();
      ctx.arc(pad.x, pad.y, pad.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(90, 162, 255, 0.12)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(90, 162, 255, 0.5)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pad.x, pad.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.fill();
    } else {
      const ratio = 1 - pad.cooldown / pad.respawnTime;
      ctx.beginPath();
      ctx.arc(pad.x, pad.y, pad.r, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  if (matchState.fieldPowerup) {
    const pw = matchState.fieldPowerup;
    const colors = { turbo: '#38bdf8', giant: '#ff9248', magnet: '#f43f5e', nova: '#c084fc' };
    const glyphs = { turbo: '⚡', giant: '+', magnet: 'U', nova: '✦' };
    const col = colors[pw.type] || '#ffd75e';
    const bob = Math.sin(pw.pulse) * 2.5;

    ctx.save();
    ctx.beginPath();
    ctx.arc(pw.x, pw.y + bob, pw.r, 0, Math.PI * 2);
    ctx.fillStyle = '#0e1622';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = col;
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.font = 'bold 14px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyphs[pw.type] || '*', pw.x, pw.y + bob);
    ctx.restore();
  }

  for (const g of dashGhosts) {
    ctx.save();
    ctx.globalAlpha = (g.life / 0.18) * 0.25;
    ctx.beginPath();
    ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
    ctx.fillStyle = g.color;
    ctx.fill();
    ctx.restore();
  }

  for (const tr of ballTrail) {
    const ratio = tr.life / 0.2;
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, matchState.ball.r * (0.35 + ratio * 0.55), 0, Math.PI * 2);
    ctx.fillStyle = tr.hot
      ? `rgba(255, 140, 50, ${ratio * 0.42})`
      : `rgba(255, 215, 94, ${ratio * 0.28})`;
    ctx.fill();
  }

  for (const player of matchState.players) {
    drawPlayer(player);
  }

  if (matchState.ball.visible) {
    const ball = matchState.ball;
    ctx.save();
    ctx.translate(ball.x, ball.y);
    if (ball.squash > 0.01) {
      ctx.rotate(ball.squashAngle);
      ctx.scale(1 - ball.squash * 0.4, 1 + ball.squash * 0.4);
      ctx.rotate(-ball.squashAngle);
    }

    ctx.beginPath();
    ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
    ctx.fillStyle = ball.powerTimer > 0 ? '#ff9d3b' : '#ffd75e';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.stroke();

    ctx.rotate(ball.angle);
    ctx.strokeStyle = 'rgba(8, 16, 24, 0.28)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-ball.r + 3, 0);
    ctx.lineTo(ball.r - 3, 0);
    ctx.stroke();
    ctx.restore();
  }

  for (const sw of shockwaves) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = Math.max(0, sw.alpha);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // In-canvas HUD
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '18px system-ui';

  if (matchState.config.mode === 'ffa') {
    matchState.players.forEach((p, idx) => {
      ctx.fillStyle = p.color;
      ctx.fillText(`${p.name}: ${matchState.scores[p.id]}`, 16, 12 + idx * 24);
    });
  } else {
    ctx.fillStyle = '#ff5d5d';
    ctx.fillText(`${t('red')}: ${matchState.scores[0]}`, 16, 12);
    ctx.fillStyle = '#5aa2ff';
    ctx.fillText(`${t('blue')}: ${matchState.scores[1]}`, 16, 36);
  }

  if (matchState.config.matchDuration > 0 || matchState.isOvertime) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px system-ui';
    ctx.fillStyle = matchState.isOvertime ? '#ff5d5d' : 'rgba(255, 255, 255, 0.72)';
    ctx.fillText(
      matchState.isOvertime ? t('overtime') : formatTimer(matchState.timeLeft),
      ARENA_W / 2,
      14
    );
  }

  ctx.textAlign = 'right';
  ctx.font = '18px system-ui';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillText(`${t('padsLabel')}: ${padCount}`, ARENA_W - 16, 12);

  if (!menuOpen && messageTimer > 0) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 30px system-ui';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fillText(message, ARENA_W / 2, ARENA_H / 2 - 130);
  }

  if (!menuOpen && matchState.phase === 'goal') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  } else if (!menuOpen && paused) {
    ctx.fillStyle = 'rgba(7, 10, 15, 0.55)';
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 40px system-ui';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(t('pause'), ARENA_W / 2, ARENA_H / 2 - 14);
    ctx.font = '16px system-ui';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillText(t('pauseHint'), ARENA_W / 2, ARENA_H / 2 + 26);
  }
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  const { map: padMap, count: padCount } = getConnectedPadsByIndex();

  if (!menuOpen && !paused) {
    if (hitstopTimer > 0) {
      hitstopTimer = Math.max(0, hitstopTimer - dt);
    } else {
      const humanInputs = collectHumanInputs(padMap);
      const events = stepMatch(matchState, dt, humanInputs);
      if (events.length > 0) {
        handleEvents(events);
      }
    }
    updateFx(dt);
  }

  draw(padCount);
  requestAnimationFrame(frame);
}

updateUi();
requestAnimationFrame(frame);
