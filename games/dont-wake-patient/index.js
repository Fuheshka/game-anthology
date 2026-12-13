import { LEVELS, WORLD_H, WORLD_W } from './levels.js';
import {
  PATIENT_TYPES,
  clamp,
  createGameState,
  getSensorAngle,
  normalizeInput,
  stepGame,
  toggleLights
} from './logic.js';
import { createWardSfx } from './sfx.js';

const TEXT = {
  ru: {
    shiftPrefix: 'Смена',
    lightsBtnOn: 'Свет: ВКЛ [F]',
    lightsBtnOff: 'Свет: ВЫКЛ [F]',
    hudScore: 'Счёт смены',
    hudDelivered: 'Доставлено',
    alarm: 'ТРЕВОГА',
    isoWard: 'ИЗОЛЯТОР',
    legendP1: 'P1 геймпад 1 / стрелки · Enter · RShift · M',
    legendP2: 'P2 геймпад 2 / IJKL · O · U · P',
    legendP3: 'P3 WASD · E взять/помочь · LShift тихо · Q успокоить',
    legendExtra: 'F свет · R рестарт · Вдвоём нести тяжелых быстрее и тише!',
    winTitle: 'Смена завершена!',
    winDesc: 'Все пациенты доставлены в изолятор.',
    loseTitle: 'Тревога!',
    loseDesc: 'Пациенты проснулись, и ночная смена сорвана.',
    nextShift: 'Следующая смена [Space]',
    playAgain: 'Сыграть ещё раз [R]',
    campaignDone: 'Все 5 смен пройдены! Итог кампании',
    parLabel: 'Норма',
    timeLabel: 'Время',
    intro: 'Доставьте спящих пациентов в изолятор. Не шумите!',
    lightsOn: 'Свет включён. Пациенты чувствительнее к шуму.',
    lightsOff: 'Свет выключен. Темно, но пациенты спят крепче.',
    deliveredSilent: '{player} тихо доставил пациента {num}! (+550)',
    delivered: '{player} доставил пациента {num}! (+300)',
    droppedLoud: 'Слишком шумно! Пациент уронен.',
    tooAgitated: 'Пациент слишком возбуждён. Сначала успокой его!',
    patientAwake: 'Пациент проснулся! Используй успокаивающий импульс.',
    calmed: 'Пациент снова уснул.',
    coopCarry: '{player} помогает нести! Тише и быстрее.',
    assistReleased: '{player} отпустил пациента.',
    hazardCreak: 'Скрип половиц! Крадись на Shift/B.',
    hazardGlass: 'Хруст стекла! Сильный шум.',
    sedativeUsed: '{player} применил седатив!',
    sensorHit: 'Датчик движения! Срочно уйди из красного луча.',
    wokeUp: 'Пациент {num} проснулся! Успокой его!',
    floatSilent: '+550 ТИХО!',
    floatDeliver: '+300',
    floatCoop: 'КООП-ПОМОЩЬ!',
    floatSedative: 'СЕДАТИВ!',
    floatWake: 'ПРОСНУЛСЯ!',
    floatGlass: 'ХРУСТ!',
    floatCreak: 'СКРИП!',
    menuBtn: '☰ Меню',
    menuTitle: 'Не разбуди пациента',
    menuSubtitle: 'Доставьте спящих пациентов в изолятор. Не шумите!',
    menuPaused: 'Пауза',
    menuPlayers: 'Игроки',
    menuShift: 'Смена',
    menuLights: 'Стартовый свет',
    menuDark: 'Фонарики',
    menuBright: 'Свет вкл',
    menuStart: '▶ Начать смену',
    menuResume: '▶ Продолжить',
    menuRestart: '↻ Заново',
    menuHint: 'Enter / Space — старт · Esc — пауза в игре',
    legend1P: 'WASD или стрелки · E / Enter взять · Shift красться · Q / M успокоить'
  },
  en: {
    shiftPrefix: 'Shift',
    lightsBtnOn: 'Lights: ON [F]',
    lightsBtnOff: 'Lights: OFF [F]',
    hudScore: 'Shift Score',
    hudDelivered: 'Delivered',
    alarm: 'ALARM',
    isoWard: 'ISOLATION',
    legendP1: 'P1 pad 1 / Arrows · Enter · RShift · M',
    legendP2: 'P2 pad 2 / IJKL · O · U · P',
    legendP3: 'P3 WASD · E grab/assist · LShift sneak · Q soothe',
    legendExtra: 'F lights · R restart · Carry heavy patients together!',
    winTitle: 'Shift Complete!',
    winDesc: 'All patients safely delivered to isolation.',
    loseTitle: 'Alarm Triggered!',
    loseDesc: 'Patients woke up and blew your night cover.',
    nextShift: 'Next Shift [Space]',
    playAgain: 'Try Again [R]',
    campaignDone: 'All 5 shifts cleared! Campaign total',
    parLabel: 'Par',
    timeLabel: 'Time',
    intro: 'Carry sleeping patients to isolation. Keep it quiet!',
    lightsOn: 'Lights ON. Better vision, sharper patient hearing.',
    lightsOff: 'Lights OFF. Darker hallways, calmer patients.',
    deliveredSilent: '{player} silently delivered patient {num}! (+550)',
    delivered: '{player} delivered patient {num}! (+300)',
    droppedLoud: 'Too loud! Patient dropped.',
    tooAgitated: 'Patient is too agitated. Soothe first!',
    patientAwake: 'Patient is awake! Use soothe pulse first.',
    calmed: 'Patient fell back asleep.',
    coopCarry: '{player} joined carry! Quieter & faster.',
    assistReleased: '{player} let go.',
    hazardCreak: 'Creaky floorboards! Hold sneak.',
    hazardGlass: 'Broken glass! Loud crunch.',
    sedativeUsed: '{player} used sedative!',
    sensorHit: 'Motion sensor! Get out of the red beam.',
    wokeUp: 'Patient {num} woke up! Soothe them!',
    floatSilent: '+550 SILENT!',
    floatDeliver: '+300',
    floatCoop: 'CO-OP ASSIST!',
    floatSedative: 'SEDATIVE!',
    floatWake: 'AWAKE!',
    floatGlass: 'CRUNCH!',
    floatCreak: 'CREAK!',
    menuBtn: '☰ Menu',
    menuTitle: "Don't Wake the Patient",
    menuSubtitle: 'Carry sleeping patients to isolation without waking them.',
    menuPaused: 'Paused',
    menuPlayers: 'Players',
    menuShift: 'Shift',
    menuLights: 'Starting Light',
    menuDark: 'Flashlights',
    menuBright: 'Lights ON',
    menuStart: '▶ Start Shift',
    menuResume: '▶ Resume',
    menuRestart: '↻ Restart',
    menuHint: 'Enter / Space to start · Esc to pause',
    legend1P: 'WASD or Arrows · E / Enter grab · Shift sneak · Q / M soothe'
  }
};

function formatMsg(lang, key, params = {}) {
  const dict = TEXT[lang] || TEXT.ru;
  let str = dict[key] || key;
  for (const [k, v] of Object.entries(params)) {
    str = str.replaceAll(`{${k}}`, String(v));
  }
  return str;
}

function buildWallSegments(walls) {
  const segments = [];
  for (const w of walls) {
    const x1 = w.x;
    const y1 = w.y;
    const x2 = w.x + w.w;
    const y2 = w.y + w.h;
    segments.push(
      [x1, y1, x2, y1],
      [x2, y1, x2, y2],
      [x2, y2, x1, y2],
      [x1, y2, x1, y1]
    );
  }
  return segments;
}

function castRay(ox, oy, angle, maxDist, segments) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let bestT = maxDist;

  for (let i = 0; i < segments.length; i++) {
    const [ax, ay, bx, by] = segments[i];
    const sx = bx - ax;
    const sy = by - ay;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-6) continue;

    const qpx = ax - ox;
    const qpy = ay - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    if (t < 0 || t >= bestT) continue;

    const u = (qpx * dy - qpy * dx) / denom;
    if (u >= 0 && u <= 1) {
      bestT = t;
    }
  }

  return {
    x: ox + dx * bestT,
    y: oy + dy * bestT,
    dist: bestT
  };
}

function drawRoundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawBar(ctx, x, y, w, h, ratio, color) {
  ctx.save();
  drawRoundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.fill();
  if (ratio > 0) {
    drawRoundRect(ctx, x, y, Math.max(h, w * clamp(ratio, 0, 1)), h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

export function mount(container, api) {
  const lang = api.lang === 'en' ? 'en' : 'ru';
  const t = (key, params) => formatMsg(lang, key, params);
  const sfx = createWardSfx(api.audio);

  const bestStarsByShift = new Array(LEVELS.length).fill(0);
  const bestScoreByShift = new Array(LEVELS.length).fill(0);

  let currentLevel = 0;
  let playerCount = 3;
  let startLightsOn = false;
  let menuOpen = true;
  let hasStarted = false;
  let state = createGameState(currentLevel, { playerCount, lightsOn: startLightsOn });
  let wallSegments = buildWallSegments(state.walls);
  let particles = [];
  let floaters = [];
  let heartbeatTimer = 0;
  let destroyed = false;
  let rafId = 0;

  container.innerHTML = `
    <div class="dwp-shell" style="display:flex;flex-direction:column;gap:10px;width:100%;max-width:1024px;margin:0 auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div data-role="shift-bar" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
        <div style="display:flex;gap:8px;align-items:center;">
          <button type="button" class="btn" data-role="menu-btn" style="padding:6px 12px;font-size:13px;"></button>
          <button type="button" class="btn" data-role="lights-btn" style="padding:6px 12px;font-size:13px;"></button>
          <button type="button" class="btn" data-role="next-btn" style="padding:6px 12px;font-size:13px;display:none;background:#10b981;color:#05130d;font-weight:700;"></button>
        </div>
      </div>
      <div style="position:relative;border-radius:14px;overflow:hidden;border:2px solid rgba(255,255,255,0.14);box-shadow:0 24px 70px rgba(0,0,0,0.55);background:#0b1018;">
        <canvas data-role="canvas" width="${WORLD_W}" height="${WORLD_H}" style="display:block;width:100%;height:auto;aspect-ratio:16/9;"></canvas>
        <div data-role="menu-overlay" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(5,9,16,0.78);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);z-index:5;">
          <div style="width:100%;max-width:500px;background:#0e1624;border:1px solid rgba(255,255,255,0.16);border-radius:16px;padding:20px 22px;box-shadow:0 20px 60px rgba(0,0,0,0.65);display:flex;flex-direction:column;gap:14px;color:#e6eef8;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <h3 style="margin:0;font-size:22px;letter-spacing:0.3px;">${t('menuTitle')}</h3>
                <p data-role="menu-sub" style="margin:4px 0 0;font-size:13px;color:#9db4ce;"></p>
              </div>
              <span data-role="menu-badge" style="display:none;padding:3px 10px;border-radius:999px;background:rgba(251,191,36,0.18);border:1px solid rgba(251,191,36,0.45);color:#fbbf24;font-size:12px;font-weight:700;"></span>
            </div>

            <div style="display:flex;flex-direction:column;gap:6px;">
              <div style="font-size:12px;color:#8fa6c0;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;">${t('menuPlayers')}</div>
              <div data-role="menu-players" style="display:flex;gap:8px;"></div>
            </div>

            <div style="display:flex;flex-direction:column;gap:6px;">
              <div style="font-size:12px;color:#8fa6c0;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;">${t('menuShift')}</div>
              <div data-role="menu-shifts" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
            </div>

            <div style="display:flex;flex-direction:column;gap:6px;">
              <div style="font-size:12px;color:#8fa6c0;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;">${t('menuLights')}</div>
              <div data-role="menu-lights" style="display:flex;gap:8px;"></div>
            </div>

            <div style="display:flex;gap:10px;margin-top:4px;">
              <button type="button" class="btn" data-role="menu-start" style="flex:1;padding:10px 14px;font-size:14px;font-weight:800;background:#57e389;color:#07130d;border-color:#86efac;"></button>
              <button type="button" class="btn" data-role="menu-restart" style="display:none;padding:10px 14px;font-size:14px;font-weight:700;"></button>
            </div>

            <div style="text-align:center;font-size:12px;color:#7e93ab;">${t('menuHint')}</div>
          </div>
        </div>
      </div>
      <div data-role="legend-row" style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px 18px;font-size:12.5px;color:#b8c7da;line-height:1.4;"></div>
      <div style="text-align:center;font-size:12px;color:#8295ab;">${t('legendExtra')}</div>
    </div>
  `;

  const canvas = container.querySelector('[data-role="canvas"]');
  const ctx = canvas.getContext('2d');
  const shiftBar = container.querySelector('[data-role="shift-bar"]');
  const menuBtn = container.querySelector('[data-role="menu-btn"]');
  const lightsBtn = container.querySelector('[data-role="lights-btn"]');
  const nextBtn = container.querySelector('[data-role="next-btn"]');
  const legendRow = container.querySelector('[data-role="legend-row"]');
  const menuOverlay = container.querySelector('[data-role="menu-overlay"]');
  const menuSub = container.querySelector('[data-role="menu-sub"]');
  const menuBadge = container.querySelector('[data-role="menu-badge"]');
  const menuPlayers = container.querySelector('[data-role="menu-players"]');
  const menuShifts = container.querySelector('[data-role="menu-shifts"]');
  const menuLights = container.querySelector('[data-role="menu-lights"]');
  const menuStartBtn = container.querySelector('[data-role="menu-start"]');
  const menuRestartBtn = container.querySelector('[data-role="menu-restart"]');

  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = WORLD_W;
  lightCanvas.height = WORLD_H;
  const lctx = lightCanvas.getContext('2d');

  const keys = new Set();
  const preventedCodes = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

  function spawnBurst(x, y, color, count = 10, speed = 80) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 1.8 + Math.random() * 2.6,
        life: 0.4 + Math.random() * 0.4,
        maxLife: 0.8,
        color
      });
    }
  }

  function addFloater(x, y, text, color = '#ffffff') {
    floaters.push({ x, y, text, color, life: 1.35, maxLife: 1.35 });
  }

  function renderShiftButtons() {
    shiftBar.innerHTML = LEVELS.map((lvl, idx) => {
      const active = idx === currentLevel;
      const stars = bestStarsByShift[idx];
      const starText = stars > 0 ? ` ${'★'.repeat(stars)}` : '';
      return `
        <button
          type="button"
          class="btn"
          data-shift="${idx}"
          style="padding:5px 10px;font-size:12.5px;${
            active
              ? 'background:#38bdf8;color:#08121e;font-weight:700;border-color:#7dd3fc;'
              : 'opacity:0.86;'
          }"
        >${idx + 1}. ${lvl.name[lang]}${starText}</button>
      `;
    }).join('');
  }

  function renderLegend() {
    if (playerCount === 1) {
      legendRow.innerHTML = `<span><strong style="display:inline-block;padding:1px 7px;border-radius:999px;background:#57e389;color:#081018;margin-right:4px;">P1</strong>${t('legend1P')}</span>`;
    } else if (playerCount === 2) {
      legendRow.innerHTML = `
        <span><strong style="display:inline-block;padding:1px 7px;border-radius:999px;background:#ff5d5d;color:#081018;margin-right:4px;">P1</strong>${t('legendP3').replace('P3 ', '')}</span>
        <span><strong style="display:inline-block;padding:1px 7px;border-radius:999px;background:#5aa2ff;color:#081018;margin-right:4px;">P2</strong>${t('legendP1').replace('P1 ', '')}</span>
      `;
    } else {
      legendRow.innerHTML = `
        <span><strong style="display:inline-block;padding:1px 7px;border-radius:999px;background:#ff5d5d;color:#081018;margin-right:4px;">P1</strong>${t('legendP1')}</span>
        <span><strong style="display:inline-block;padding:1px 7px;border-radius:999px;background:#5aa2ff;color:#081018;margin-right:4px;">P2</strong>${t('legendP2')}</span>
        <span><strong style="display:inline-block;padding:1px 7px;border-radius:999px;background:#57e389;color:#081018;margin-right:4px;">P3</strong>${t('legendP3')}</span>
      `;
    }
  }

  function renderMenu() {
    menuOverlay.style.display = menuOpen ? 'flex' : 'none';
    if (!menuOpen) return;

    const paused = hasStarted && state.gameState === 'playing';
    menuBadge.style.display = paused ? 'inline-block' : 'none';
    menuBadge.textContent = t('menuPaused');
    menuSub.textContent = paused ? `${state.level.name[lang]} · ${t('hudDelivered')}: ${state.delivered}/${state.patients.length}` : t('menuSubtitle');
    menuStartBtn.textContent = paused ? t('menuResume') : t('menuStart');
    menuRestartBtn.style.display = paused ? 'inline-flex' : 'none';
    menuRestartBtn.textContent = t('menuRestart');

    menuPlayers.innerHTML = [1, 2, 3]
      .map((cnt) => {
        const active = cnt === playerCount;
        return `<button type="button" class="btn" data-menu-players="${cnt}" style="flex:1;padding:7px 10px;font-size:13px;font-weight:700;${
          active ? 'background:#38bdf8;color:#08121e;border-color:#7dd3fc;' : 'opacity:0.85;'
        }">${cnt}P</button>`;
      })
      .join('');

    menuShifts.innerHTML = LEVELS.map((lvl, idx) => {
      const active = idx === currentLevel;
      const stars = bestStarsByShift[idx];
      const starText = stars > 0 ? ` ${'★'.repeat(stars)}` : '';
      return `<button type="button" class="btn" data-menu-shift="${idx}" style="padding:6px 10px;font-size:12.5px;${
        active ? 'background:#38bdf8;color:#08121e;font-weight:700;border-color:#7dd3fc;' : 'opacity:0.85;'
      }">${idx + 1}. ${lvl.name[lang]}${starText}</button>`;
    }).join('');

    menuLights.innerHTML = [
      { on: false, label: t('menuDark') },
      { on: true, label: t('menuBright') }
    ]
      .map((opt) => {
        const active = opt.on === startLightsOn;
        return `<button type="button" class="btn" data-menu-lights="${opt.on ? '1' : '0'}" style="flex:1;padding:7px 10px;font-size:13px;font-weight:700;${
          active ? 'background:#fbbf24;color:#08121e;border-color:#fde68a;' : 'opacity:0.85;'
        }">${opt.label}</button>`;
      })
      .join('');
  }

  function setMenuOpen(next) {
    menuOpen = Boolean(next);
    if (menuOpen) {
      keys.clear();
    } else {
      hasStarted = true;
    }
    renderMenu();
  }

  function syncToolbar() {
    menuBtn.textContent = t('menuBtn');
    lightsBtn.textContent = state.lightsOn ? t('lightsBtnOn') : t('lightsBtnOff');
    const canAdvance = state.gameState === 'win' && currentLevel < LEVELS.length - 1;
    nextBtn.style.display = canAdvance ? 'inline-flex' : 'none';
    nextBtn.textContent = t('nextShift');
  }

  function syncAnthologyHud() {
    const campaignScore = bestScoreByShift.reduce((acc, v) => acc + v, 0);
    const activeScore = state.gameState === 'win' ? Math.max(campaignScore, state.score) : campaignScore + state.score;
    api.setHud({
      scoreLabel: t('hudScore'),
      scoreValue: activeScore,
      statusText: `${state.level.name[lang]} · ${t('hudDelivered')}: ${state.delivered}/${state.patients.length}`
    });
  }

  function loadShift(index, { openMenu = false } = {}) {
    currentLevel = clamp(index, 0, LEVELS.length - 1);
    state = createGameState(currentLevel, { playerCount, lightsOn: startLightsOn });
    wallSegments = buildWallSegments(state.walls);
    particles = [];
    floaters = [];
    heartbeatTimer = 0;
    menuOpen = openMenu;
    hasStarted = !openMenu;
    renderShiftButtons();
    renderLegend();
    renderMenu();
    syncToolbar();
    syncAnthologyHud();
  }

  function getGamepadInput(pad) {
    if (!pad) {
      return { mx: 0, my: 0, interact: false, sneak: false, soothe: false };
    }
    let x = pad.axes?.[0] ?? 0;
    let y = pad.axes?.[1] ?? 0;
    const deadZone = 0.18;
    if (Math.abs(x) < deadZone) x = 0;
    if (Math.abs(y) < deadZone) y = 0;
    if (pad.buttons?.[12]?.pressed) y -= 1;
    if (pad.buttons?.[13]?.pressed) y += 1;
    if (pad.buttons?.[14]?.pressed) x -= 1;
    if (pad.buttons?.[15]?.pressed) x += 1;
    const norm = normalizeInput(x, y);
    return {
      mx: norm.mx,
      my: norm.my,
      interact: [0, 2].some((i) => pad.buttons?.[i]?.pressed),
      sneak: [1, 4, 6].some((i) => pad.buttons?.[i]?.pressed),
      soothe: [3].some((i) => pad.buttons?.[i]?.pressed)
    };
  }

  function getWasdInput() {
    let mx = 0;
    let my = 0;
    if (keys.has('KeyA')) mx -= 1;
    if (keys.has('KeyD')) mx += 1;
    if (keys.has('KeyW')) my -= 1;
    if (keys.has('KeyS')) my += 1;
    const norm = normalizeInput(mx, my);
    return {
      mx: norm.mx,
      my: norm.my,
      interact: keys.has('KeyE'),
      sneak: keys.has('ShiftLeft'),
      soothe: keys.has('KeyQ')
    };
  }

  function getArrowInput() {
    let mx = 0;
    let my = 0;
    if (keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('ArrowRight')) mx += 1;
    if (keys.has('ArrowUp')) my -= 1;
    if (keys.has('ArrowDown')) my += 1;
    const norm = normalizeInput(mx, my);
    return {
      mx: norm.mx,
      my: norm.my,
      interact: keys.has('Enter'),
      sneak: keys.has('ShiftRight'),
      soothe: keys.has('KeyM')
    };
  }

  function getIjklInput() {
    let mx = 0;
    let my = 0;
    if (keys.has('KeyJ')) mx -= 1;
    if (keys.has('KeyL')) mx += 1;
    if (keys.has('KeyI')) my -= 1;
    if (keys.has('KeyK')) my += 1;
    const norm = normalizeInput(mx, my);
    return {
      mx: norm.mx,
      my: norm.my,
      interact: keys.has('KeyO'),
      sneak: keys.has('KeyU'),
      soothe: keys.has('KeyP')
    };
  }

  function mergeInputs(a, b) {
    const norm = normalizeInput(a.mx + b.mx, a.my + b.my);
    return {
      mx: norm.mx,
      my: norm.my,
      interact: a.interact || b.interact,
      sneak: a.sneak || b.sneak,
      soothe: a.soothe || b.soothe
    };
  }

  function gatherInputs() {
    const pads = Array.from(navigator.getGamepads?.() || []).filter(Boolean);
    if (playerCount === 1) {
      const kb = mergeInputs(getWasdInput(), getArrowInput());
      return [pads[0] ? mergeInputs(getGamepadInput(pads[0]), kb) : kb];
    }
    if (playerCount === 2) {
      return [
        pads[0] ? getGamepadInput(pads[0]) : getWasdInput(),
        pads[1] ? getGamepadInput(pads[1]) : getArrowInput()
      ];
    }
    return [
      pads[0] ? getGamepadInput(pads[0]) : getArrowInput(),
      pads[1] ? getGamepadInput(pads[1]) : getIjklInput(),
      getWasdInput()
    ];
  }

  function handleEvents(events) {
    for (const ev of events) {
      if (ev.type === 'step') {
        sfx.playStep(ev.sneak);
      } else if (ev.type === 'creak') {
        sfx.playCreak();
        addFloater(ev.x, ev.y - 22, t('floatCreak'), '#fbbf24');
      } else if (ev.type === 'glass') {
        sfx.playGlass();
        spawnBurst(ev.x, ev.y, '#bae6fd', 12, 110);
        addFloater(ev.x, ev.y - 24, t('floatGlass'), '#7dd3fc');
      } else if (ev.type === 'splash') {
        sfx.playSplash();
        spawnBurst(ev.x, ev.y, '#60a5fa', 8, 70);
      } else if (ev.type === 'carry') {
        sfx.playCarry(false);
      } else if (ev.type === 'coopCarry') {
        sfx.playCarry(true);
        spawnBurst(ev.x, ev.y, '#60a5fa', 10, 90);
        addFloater(ev.x, ev.y - 26, t('floatCoop'), '#93c5fd');
      } else if (ev.type === 'drop') {
        sfx.playDrop();
      } else if (ev.type === 'soothe') {
        sfx.playSoothe();
        spawnBurst(ev.x, ev.y, '#57e389', 14, 120);
      } else if (ev.type === 'sedative') {
        sfx.playSedative();
        spawnBurst(ev.x, ev.y, '#2dd4bf', 16, 110);
        addFloater(ev.x, ev.y - 22, t('floatSedative'), '#5eead4');
      } else if (ev.type === 'wake') {
        sfx.playWake();
        spawnBurst(ev.x, ev.y, '#ff5d5d', 16, 130);
        addFloater(ev.x, ev.y - 28, t('floatWake'), '#ff5d5d');
      } else if (ev.type === 'sensorAlert') {
        sfx.playSensorBeep();
      } else if (ev.type === 'lights') {
        sfx.playLights();
        syncToolbar();
      } else if (ev.type === 'deliver' || ev.type === 'silentDeliver') {
        const silent = ev.type === 'silentDeliver';
        sfx.playDeliver(silent);
        spawnBurst(ev.x, ev.y, silent ? '#5eead4' : '#57e389', 22, 140);
        addFloater(ev.x, ev.y - 18, t(silent ? 'floatSilent' : 'floatDeliver'), silent ? '#5eead4' : '#57e389');
      } else if (ev.type === 'win') {
        sfx.playWin();
        bestStarsByShift[currentLevel] = Math.max(bestStarsByShift[currentLevel], ev.stars);
        bestScoreByShift[currentLevel] = Math.max(bestScoreByShift[currentLevel], ev.score);
        const totalCampaign = bestScoreByShift.reduce((acc, v) => acc + v, 0);
        api.submitScore(totalCampaign);
        renderShiftButtons();
        syncToolbar();
      } else if (ev.type === 'lose') {
        sfx.playLose();
        syncToolbar();
      }
    }
  }

  function updateVisuals(dt) {
    particles = particles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      return p.life > 0;
    });

    floaters = floaters.filter((f) => {
      f.life -= dt;
      f.y -= 26 * dt;
      return f.life > 0;
    });

    const maxWake = state.patients.reduce(
      (m, p) => (p.delivered ? m : Math.max(m, p.wake)),
      0
    );
    if (state.gameState === 'playing' && (state.alarm > 55 || maxWake > 75)) {
      heartbeatTimer -= dt;
      if (heartbeatTimer <= 0) {
        sfx.playHeartbeat();
        heartbeatTimer = state.alarm > 80 ? 0.65 : 1.05;
      }
    } else {
      heartbeatTimer = 0.2;
    }
  }

  function drawFloor() {
    ctx.fillStyle = '#0b111a';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    ctx.strokeStyle = 'rgba(255,255,255,0.032)';
    ctx.lineWidth = 1;
    for (let x = 0; x < WORLD_W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_H);
      ctx.stroke();
    }
    for (let y = 0; y < WORLD_H; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_W, y);
      ctx.stroke();
    }
  }

  function drawHazards() {
    for (const h of state.hazards) {
      ctx.save();
      drawRoundRect(ctx, h.x, h.y, h.w, h.h, 8);
      if (h.kind === 'creak') {
        ctx.fillStyle = 'rgba(138, 92, 46, 0.34)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 180, 90, 0.38)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(245, 180, 90, 0.25)';
        for (let py = h.y + 12; py < h.y + h.h - 4; py += 14) {
          ctx.beginPath();
          ctx.moveTo(h.x + 6, py);
          ctx.lineTo(h.x + h.w - 6, py);
          ctx.stroke();
        }
      } else if (h.kind === 'glass') {
        ctx.fillStyle = 'rgba(125, 211, 252, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
        for (let i = 0; i < 9; i++) {
          const sx = h.x + 14 + ((i * 37) % Math.max(20, h.w - 28));
          const sy = h.y + 14 + ((i * 29) % Math.max(20, h.h - 28));
          ctx.beginPath();
          ctx.moveTo(sx, sy - 5);
          ctx.lineTo(sx + 5, sy + 3);
          ctx.lineTo(sx - 4, sy + 4);
          ctx.closePath();
          ctx.fill();
        }
      } else if (h.kind === 'puddle') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(191, 219, 254, 0.35)';
        ctx.beginPath();
        ctx.ellipse(h.x + h.w * 0.45, h.y + h.h * 0.42, h.w * 0.24, h.h * 0.14, -0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawDelivery() {
    const d = state.delivery;
    ctx.save();
    const pulse = 0.15 + Math.sin(state.time * 3) * 0.05;
    drawRoundRect(ctx, d.x, d.y, d.w, d.h, 16);
    ctx.fillStyle = `rgba(87,227,137,${pulse})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(87,227,137,0.78)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = 'rgba(220,255,235,0.92)';
    ctx.font = 'bold 17px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t('isoWard'), d.x + d.w / 2, d.y + d.h / 2);
    ctx.restore();
  }

  function drawBeds() {
    for (let i = 0; i < state.beds.length; i++) {
      const spot = state.beds[i];
      ctx.save();
      drawRoundRect(ctx, spot.x - 42, spot.y - 28, 84, 56, 10);
      ctx.fillStyle = '#1b2f45';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 2;
      ctx.stroke();

      drawRoundRect(ctx, spot.x - 33, spot.y - 20, 22, 16, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fill();

      // Bedside ECG monitor pulse
      const patient = state.patients[i];
      const ecgColor =
        patient && patient.state === 'awake'
          ? '#ff5d5d'
          : patient && patient.wake > 50
            ? '#fbbf24'
            : '#57e389';
      ctx.fillStyle = '#09111b';
      drawRoundRect(ctx, spot.x + 24, spot.y - 24, 14, 12, 3);
      ctx.fill();
      ctx.strokeStyle = ecgColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const beat = Math.sin(state.time * 5 + i) > 0.75 ? -3 : 0;
      ctx.moveTo(spot.x + 26, spot.y - 18);
      ctx.lineTo(spot.x + 30, spot.y - 18);
      ctx.lineTo(spot.x + 32, spot.y - 18 + beat);
      ctx.lineTo(spot.x + 36, spot.y - 18);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPickups() {
    for (const p of state.pickups) {
      if (p.collected) continue;
      ctx.save();
      const bob = Math.sin(state.time * 4 + p.id) * 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y + bob, p.r + 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.18)';
      ctx.fill();

      drawRoundRect(ctx, p.x - 8, p.y - 10 + bob, 16, 20, 5);
      ctx.fillStyle = '#14b8a6';
      ctx.fill();
      ctx.strokeStyle = '#99f6e4';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(p.x - 1.5, p.y - 5 + bob, 3, 10);
      ctx.fillRect(p.x - 5, p.y - 1.5 + bob, 10, 3);
      ctx.restore();
    }
  }

  function drawSensors() {
    for (const s of state.sensors) {
      const aim = getSensorAngle(s, state.time);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.arc(s.x, s.y, s.range, aim - s.halfFov, aim + s.halfFov);
      ctx.closePath();
      ctx.fillStyle = s.triggered ? 'rgba(255, 65, 65, 0.28)' : 'rgba(255, 85, 85, 0.13)';
      ctx.fill();
      ctx.strokeStyle = s.triggered ? 'rgba(255, 110, 110, 0.7)' : 'rgba(255, 100, 100, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = s.triggered ? '#ff4d4d' : '#fca5a5';
      ctx.fill();
      ctx.restore();
    }
  }

  function drawWalls() {
    for (const wall of state.walls) {
      ctx.save();
      drawRoundRect(ctx, wall.x, wall.y, wall.w, wall.h, 6);
      if (wall.kind === 'desk') {
        ctx.fillStyle = '#364152';
      } else if (wall.kind === 'cabinet') {
        ctx.fillStyle = '#2d3b4e';
      } else {
        ctx.fillStyle = '#24303f';
      }
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlayers() {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Co-op assist tethers
    for (const patient of state.patients) {
      if (patient.delivered || patient.carriedBy === null || patient.assistedBy === null) continue;
      const helper = state.players[patient.assistedBy];
      if (!helper) continue;
      ctx.beginPath();
      ctx.moveTo(helper.x, helper.y);
      ctx.lineTo(patient.x, patient.y);
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.7)';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const player of state.players) {
      if (player.noiseRadius > 0) {
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.noiseRadius, 0, Math.PI * 2);
        ctx.strokeStyle = player.sneak
          ? 'rgba(120,220,255,0.12)'
          : 'rgba(255,180,90,0.16)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + player.r * 0.45, player.r + 2, player.r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
      ctx.fillStyle = player.color;
      ctx.fill();
      ctx.lineWidth = player.sneak ? 2 : 3;
      ctx.strokeStyle = player.sneak ? 'rgba(220,245,255,0.65)' : 'rgba(0,0,0,0.4)';
      ctx.stroke();

      // Flashlight barrel
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      ctx.lineTo(
        player.x + Math.cos(player.facing) * (player.r + 10),
        player.y + Math.sin(player.facing) * (player.r + 10)
      );
      ctx.strokeStyle = 'rgba(15,23,42,0.7)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.fillStyle = '#081018';
      ctx.font = 'bold 12px system-ui';
      ctx.fillText(player.name, player.x, player.y);

      if (player.carrying !== null || player.assisting !== null) {
        ctx.beginPath();
        ctx.arc(player.x, player.y - player.r - 13, 5, 0, Math.PI * 2);
        ctx.fillStyle = player.assisting !== null ? '#93c5fd' : '#ffd75e';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (player.sootheCooldown > 0) {
        const ratio = 1 - player.sootheCooldown / 6;
        ctx.beginPath();
        ctx.arc(
          player.x,
          player.y,
          player.r + 7,
          -Math.PI / 2,
          -Math.PI / 2 + ratio * Math.PI * 2
        );
        ctx.strokeStyle = 'rgba(120,255,170,0.75)';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.r + 7, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(120,255,170,0.22)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawPatients() {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const patient of state.patients) {
      if (patient.delivered) continue;

      const jitterX = patient.wake > 60 && patient.state === 'sleeping' ? Math.sin(state.time * 40 + patient.id) * 1.3 : 0;
      const px = patient.x + jitterX;
      const py = patient.y;
      const spec = PATIENT_TYPES[patient.type] || PATIENT_TYPES.normal;

      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(px, py + patient.r * 0.45, patient.r + 5, patient.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();

      const wakeRatio = patient.wake / 100;
      const hue = patient.state === 'awake' ? 0 : Math.max(0, 135 - wakeRatio * 135);
      const bodyColor = `hsl(${hue}, 78%, ${patient.state === 'awake' ? 58 : 52}%)`;

      ctx.beginPath();
      ctx.ellipse(px, py, patient.r + 5, patient.r + 1, 0, 0, Math.PI * 2);
      ctx.fillStyle = bodyColor;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = patient.assistedBy !== null ? '#93c5fd' : 'rgba(0,0,0,0.4)';
      ctx.stroke();

      // Blanket tint by archetype
      ctx.beginPath();
      ctx.ellipse(px, py + 2, patient.r + 1, patient.r - 3, 0, 0, Math.PI * 2);
      ctx.fillStyle =
        patient.type === 'heavy'
          ? 'rgba(251,191,36,0.22)'
          : patient.type === 'light'
            ? 'rgba(125,211,252,0.24)'
            : patient.type === 'wanderer'
              ? 'rgba(192,132,252,0.24)'
              : 'rgba(255,255,255,0.16)';
      ctx.fill();

      if (patient.state === 'awake') {
        ctx.fillStyle = '#2b0505';
        ctx.beginPath();
        ctx.arc(px - 5, py - 3, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px + 5, py - 3, 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(0,0,0,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - 8, py - 3);
        ctx.lineTo(px - 3, py - 3);
        ctx.moveTo(px + 3, py - 3);
        ctx.lineTo(px + 8, py - 3);
        ctx.stroke();
      }

      if (patient.state === 'sleeping' && patient.carriedBy === null) {
        const bob = Math.sin(patient.anim * 2.2) * 3;
        ctx.fillStyle = 'rgba(220,240,255,0.75)';
        ctx.font = '12px system-ui';
        ctx.fillText('z Z', px + 22, py - 20 + bob);
      }

      if (patient.state === 'awake') {
        ctx.fillStyle = '#ff4d4d';
        ctx.font = 'bold 22px system-ui';
        ctx.fillText('!', px, py - patient.r - 28);
      } else if (patient.type !== 'normal') {
        ctx.fillStyle = 'rgba(226,232,240,0.85)';
        ctx.font = 'bold 10px system-ui';
        ctx.fillText(spec.label[lang], px, py + patient.r + 12);
      }

      drawBar(
        ctx,
        px - 22,
        py - patient.r - 16,
        44,
        6,
        wakeRatio,
        patient.state === 'awake' ? '#ff4d4d' : `hsl(${hue}, 80%, 55%)`
      );
    }

    ctx.restore();
  }

  function drawLighting() {
    if (state.lightsOn) return;

    lctx.clearRect(0, 0, WORLD_W, WORLD_H);
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = state.flickerDark ? 'rgba(1,3,7,0.95)' : 'rgba(2,5,10,0.86)';
    lctx.fillRect(0, 0, WORLD_W, WORLD_H);

    lctx.globalCompositeOperation = 'destination-out';

    // Soft ambient beacon on delivery bay
    const d = state.delivery;
    const dcx = d.x + d.w / 2;
    const dcy = d.y + d.h / 2;
    const bayGlow = lctx.createRadialGradient(dcx, dcy, 20, dcx, dcy, Math.max(d.w, d.h) * 0.9);
    bayGlow.addColorStop(0, 'rgba(255,255,255,0.55)');
    bayGlow.addColorStop(1, 'rgba(255,255,255,0)');
    lctx.fillStyle = bayGlow;
    lctx.beginPath();
    lctx.arc(dcx, dcy, Math.max(d.w, d.h) * 0.9, 0, Math.PI * 2);
    lctx.fill();

    // Raycasted flashlights + ambient circles per player
    const coneLen = state.flickerDark ? 160 : 275;
    const coneSpread = 0.56;
    const rayCount = 44;

    for (const player of state.players) {
      const ambRadius = state.flickerDark ? 72 : 135;
      const radial = lctx.createRadialGradient(player.x, player.y, 10, player.x, player.y, ambRadius);
      radial.addColorStop(0, 'rgba(255,255,255,0.95)');
      radial.addColorStop(1, 'rgba(255,255,255,0)');
      lctx.fillStyle = radial;
      lctx.beginPath();
      lctx.arc(player.x, player.y, ambRadius, 0, Math.PI * 2);
      lctx.fill();

      const cone = lctx.createRadialGradient(player.x, player.y, 16, player.x, player.y, coneLen);
      cone.addColorStop(0, 'rgba(255,255,255,0.92)');
      cone.addColorStop(1, 'rgba(255,255,255,0)');
      lctx.fillStyle = cone;

      lctx.beginPath();
      lctx.moveTo(player.x, player.y);
      for (let i = 0; i <= rayCount; i++) {
        const a = player.facing - coneSpread + (i / rayCount) * (coneSpread * 2);
        const hit = castRay(player.x, player.y, a, coneLen, wallSegments);
        lctx.lineTo(hit.x, hit.y);
      }
      lctx.closePath();
      lctx.fill();
    }

    lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
  }

  function drawEffects() {
    ctx.save();
    for (const effect of state.effects) {
      ctx.globalAlpha = Math.max(0, effect.life / effect.maxLife);
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, effect.r, 0, Math.PI * 2);
      ctx.strokeStyle = effect.color;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 14px system-ui';
    for (const f of floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  function drawUI() {
    ctx.save();

    if (state.alarm > 55) {
      const pulse = (0.12 + Math.sin(state.time * 8) * 0.06) * ((state.alarm - 55) / 45);
      ctx.strokeStyle = `rgba(255, 65, 65, ${clamp(pulse * 2.5, 0, 0.55)})`;
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, WORLD_W, WORLD_H);
    }

    const barW = 340;
    const barH = 18;
    const barX = WORLD_W / 2 - barW / 2;
    const barY = 16;
    const alarmRatio = clamp(state.alarm / 100, 0, 1);

    drawRoundRect(ctx, barX, barY, barW, barH, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();

    if (alarmRatio > 0) {
      drawRoundRect(ctx, barX, barY, Math.max(barH, barW * alarmRatio), barH, 9);
      ctx.fillStyle = alarmRatio > 0.7 ? '#ff4d4d' : '#ff9d4d';
      ctx.fill();
    }

    drawRoundRect(ctx, barX, barY, barW, barH, 9);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 11px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${t('alarm')} ${Math.round(state.alarm)}%`, WORLD_W / 2, barY + barH + 5);

    ctx.textAlign = 'left';
    ctx.font = 'bold 16px system-ui';
    ctx.fillStyle = '#e8f2ff';
    ctx.fillText(`${t('hudDelivered')}: ${state.delivered}/${state.patients.length}`, 22, 20);
    ctx.font = '14px system-ui';
    ctx.fillStyle = '#9db4ce';
    ctx.fillText(`${t('timeLabel')}: ${state.time.toFixed(1)}s / ${t('parLabel')} ${state.level.parTime}s`, 22, 42);

    ctx.textAlign = 'right';
    ctx.font = 'bold 16px system-ui';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`${t('hudScore')}: ${state.score}`, WORLD_W - 22, 20);
    ctx.font = '13px system-ui';
    ctx.fillStyle = '#9db4ce';
    ctx.fillText(state.level.subtitle[lang], WORLD_W - 22, 42);

    if (state.messageTimer > 0 && state.messageKey) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 23px system-ui';
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fillText(t(state.messageKey, state.messageParams), WORLD_W / 2, 86);
    }

    ctx.restore();
  }

  function drawOverlay() {
    if (state.gameState === 'playing') return;

    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 13, 0.72)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (state.gameState === 'win') {
      ctx.fillStyle = '#57e389';
      ctx.font = 'bold 42px system-ui';
      ctx.fillText(t('winTitle'), WORLD_W / 2, WORLD_H / 2 - 72);

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 34px system-ui';
      const starsStr = '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars);
      ctx.fillText(starsStr, WORLD_W / 2, WORLD_H / 2 - 22);

      ctx.fillStyle = '#dfffe9';
      ctx.font = '20px system-ui';
      ctx.fillText(`${t('winDesc')}  (${t('hudScore')}: ${state.score})`, WORLD_W / 2, WORLD_H / 2 + 22);

      const prompt =
        currentLevel < LEVELS.length - 1
          ? t('nextShift')
          : `${t('campaignDone')}: ${bestScoreByShift.reduce((a, b) => a + b, 0)}`;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = 'bold 18px system-ui';
      ctx.fillText(prompt, WORLD_W / 2, WORLD_H / 2 + 72);
    } else {
      ctx.fillStyle = '#ff5d5d';
      ctx.font = 'bold 42px system-ui';
      ctx.fillText(t('loseTitle'), WORLD_W / 2, WORLD_H / 2 - 48);

      ctx.fillStyle = '#ffe1e1';
      ctx.font = '20px system-ui';
      ctx.fillText(t('loseDesc'), WORLD_W / 2, WORLD_H / 2 + 4);

      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = 'bold 18px system-ui';
      ctx.fillText(t('playAgain'), WORLD_W / 2, WORLD_H / 2 + 56);
    }
    ctx.restore();
  }

  function draw() {
    ctx.save();
    if (state.shake > 0.2) {
      const sx = (Math.random() - 0.5) * state.shake * 1.4;
      const sy = (Math.random() - 0.5) * state.shake * 1.4;
      ctx.translate(sx, sy);
    }
    drawFloor();
    drawHazards();
    drawDelivery();
    drawBeds();
    drawPickups();
    drawSensors();
    drawWalls();
    drawPlayers();
    drawPatients();
    drawLighting();
    drawEffects();
    ctx.restore();

    drawUI();
    drawOverlay();
  }

  function onKeyDown(event) {
    if (preventedCodes.has(event.code)) {
      event.preventDefault();
    }

    if (menuOpen) {
      if (!event.repeat) {
        if (event.code === 'Enter' || event.code === 'Space') {
          api.audio?.playClick?.();
          setMenuOpen(false);
        } else if (event.code === 'Escape' && hasStarted) {
          api.audio?.playClick?.();
          setMenuOpen(false);
        }
      }
      return;
    }

    keys.add(event.code);

    if (!event.repeat) {
      if (event.code === 'Escape' && state.gameState === 'playing') {
        api.audio?.playClick?.();
        setMenuOpen(true);
      } else if (event.code === 'KeyR') {
        loadShift(currentLevel, { openMenu: false });
      } else if (event.code === 'KeyF' && state.gameState === 'playing') {
        toggleLights(state);
        syncToolbar();
      } else if (
        (event.code === 'Space' || event.code === 'Enter') &&
        state.gameState === 'win' &&
        currentLevel < LEVELS.length - 1
      ) {
        loadShift(currentLevel + 1, { openMenu: false });
      }
    }
  }

  function onKeyUp(event) {
    if (preventedCodes.has(event.code)) {
      event.preventDefault();
    }
    keys.delete(event.code);
  }

  function onBlur() {
    keys.clear();
  }

  function onShiftClick(event) {
    const btn = event.target.closest('[data-shift]');
    if (!btn) return;
    api.audio?.playClick?.();
    loadShift(Number(btn.dataset.shift), { openMenu: false });
  }

  function onMenuBtnClick() {
    api.audio?.playClick?.();
    setMenuOpen(!menuOpen);
  }

  function onMenuPlayersClick(event) {
    const btn = event.target.closest('[data-menu-players]');
    if (!btn) return;
    api.audio?.playClick?.();
    playerCount = clamp(Number(btn.dataset.menuPlayers), 1, 3);
    loadShift(currentLevel, { openMenu: true });
  }

  function onMenuShiftsClick(event) {
    const btn = event.target.closest('[data-menu-shift]');
    if (!btn) return;
    api.audio?.playClick?.();
    loadShift(Number(btn.dataset.menuShift), { openMenu: true });
  }

  function onMenuLightsClick(event) {
    const btn = event.target.closest('[data-menu-lights]');
    if (!btn) return;
    api.audio?.playClick?.();
    startLightsOn = btn.dataset.menuLights === '1';
    if (hasStarted && state.gameState === 'playing') {
      state.lightsOn = startLightsOn;
      syncToolbar();
      renderMenu();
    } else {
      loadShift(currentLevel, { openMenu: true });
    }
  }

  function onMenuStartClick() {
    api.audio?.playClick?.();
    setMenuOpen(false);
  }

  function onMenuRestartClick() {
    api.audio?.playClick?.();
    loadShift(currentLevel, { openMenu: false });
  }

  function onLightsClick() {
    toggleLights(state);
    syncToolbar();
  }

  function onNextClick() {
    if (currentLevel < LEVELS.length - 1) {
      api.audio?.playClick?.();
      loadShift(currentLevel + 1, { openMenu: false });
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  shiftBar.addEventListener('click', onShiftClick);
  menuBtn.addEventListener('click', onMenuBtnClick);
  menuPlayers.addEventListener('click', onMenuPlayersClick);
  menuShifts.addEventListener('click', onMenuShiftsClick);
  menuLights.addEventListener('click', onMenuLightsClick);
  menuStartBtn.addEventListener('click', onMenuStartClick);
  menuRestartBtn.addEventListener('click', onMenuRestartClick);
  lightsBtn.addEventListener('click', onLightsClick);
  nextBtn.addEventListener('click', onNextClick);

  loadShift(0, { openMenu: true });

  let lastTime = performance.now();
  function frame(now) {
    if (destroyed) return;
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;

    if (!menuOpen) {
      const events = stepGame(state, dt, gatherInputs());
      handleEvents(events);
      updateVisuals(dt);
      syncAnthologyHud();
    }
    draw();

    rafId = requestAnimationFrame(frame);
  }
  rafId = requestAnimationFrame(frame);

  return {
    restart() {
      loadShift(currentLevel, { openMenu: false });
    },
    unmount() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      shiftBar.removeEventListener('click', onShiftClick);
      menuBtn.removeEventListener('click', onMenuBtnClick);
      menuPlayers.removeEventListener('click', onMenuPlayersClick);
      menuShifts.removeEventListener('click', onMenuShiftsClick);
      menuLights.removeEventListener('click', onMenuLightsClick);
      menuStartBtn.removeEventListener('click', onMenuStartClick);
      menuRestartBtn.removeEventListener('click', onMenuRestartClick);
      lightsBtn.removeEventListener('click', onLightsClick);
      nextBtn.removeEventListener('click', onNextClick);
      keys.clear();
    }
  };
}
