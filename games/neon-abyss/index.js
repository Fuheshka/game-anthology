import {
  BOSSES,
  DIFFS,
  H,
  PI,
  TAU,
  W,
  WEAPONS,
  clamp,
  createNeonAbyssState,
  enterEndlessMode,
  lerp,
  movePilot,
  startNewRun,
  stepNeonAbyss,
  targetPlayer,
  triggerBomb
} from './logic.js';
import { createCoopSession, isInputFocused } from '../../src/core/coopSession.js';

const STRINGS = {
  ru: {
    titleLine1: 'НЕОНОВАЯ',
    titleLine2: 'БЕЗДНА',
    tag: '2 игрока · 1 клавиатура / онлайн · 15 волн · 3 босса · ∞',
    p1Title: '◆ ИГРОК 1 — Циан',
    p2Title: '◆ ИГРОК 2 — Янтарь',
    move: 'Движение',
    bomb: 'Бомба',
    focus: 'Фокус (точно)',
    ruleAuto: 'Огонь — <b>автоматический</b>',
    ruleGraze: 'Задевай пули краем — <b>граза</b> копится в бомбы',
    ruleRevive: 'Пал? Союзник <b>воскресит</b> касанием сферы',
    ruleLoot: 'Собирай <b>оружие и модули</b>',
    diff: {
      easy: { name: 'ЛЁГКО', desc: '4 сердца · пули медленнее' },
      norm: { name: 'НОРМА', desc: 'классический ад' },
      hell: { name: 'АД', desc: '×1.6 счёт · без пощады' }
    },
    startBtn: 'В БЕЗДНУ ▸',
    bestRun: 'Лучший забег:',
    kbNote: 'На одной клавиатуре или онлайн через переключатель сверху.',
    pauseTitle: 'ПАУЗА',
    pauseHintKeys: 'P1: <b>WASD + SPACE + L-SHIFT</b> · P2: <b>Стрелки + ENTER + R-SHIFT</b> · <b>ESC / P</b> — пауза',
    resumeBtn: 'ПРОДОЛЖИТЬ ▸',
    restartBtn: '↺ ЗАНОВО',
    menuBtn: 'В МЕНЮ',
    overTitle: 'СВЯЗЬ ПОТЕРЯНА',
    overTag: 'оба пилота поглощены бездной',
    newRecord: '★ НОВЫЙ РЕКОРД ★',
    retryBtn: 'ЕЩЁ РАЗ ▸',
    quickRestart: 'R — быстрый рестарт',
    winTitle: 'БЕЗДНА ОЧИЩЕНА',
    winTag: 'ядро уничтожено · все 15 волн пройдены',
    endlessBtn: '∞ БЕСКОНЕЧНЫЙ РЕЖИМ',
    hudWave: 'ВОЛНА',
    hudScore: 'СЧЁТ',
    hudMult: 'МНОЖИТЕЛЬ',
    hudBest: 'РЕКОРД',
    pauseBtn: '⏸ ПАУЗА',
    resumeTopBtn: '▶ ИГРА',
    player1: 'ИГРОК 1',
    player2: 'ИГРОК 2',
    pilotDown: 'ПИЛОТ ПАЛ',
    phase: (p) => `ФАЗА ${p}/3`,
    chronoChip: (s) => `⏱ ХРОНО ${s}с`,
    magnetChip: (s) => `◎ МАГНИТ ${s}с`,
    hintRevive: '⚠ Пилот пал — коснись сферы союзника, чтобы воскресить его',
    hintBoss: 'Бомба (SPACE / ENTER) стирает пули и ранит босса',
    hintW1: 'Огонь автоматический. Уклоняйтесь всем корпусом — хитбокс крошечный',
    hintW3: 'Задевайте пули краем (граза) — шкала внизу копит бомбы',
    hintInter: 'Соберите трофеи перед следующей волной',
    hintShift: 'SHIFT — фокус: медленное точное движение и видимый хитбокс',
    statScore: 'СЧЁТ',
    statWave: 'ВОЛНА',
    statKills: 'УБИЙСТВА',
    statGraze: 'ГРАЗА',
    statBombs: 'БОМБЫ',
    statTime: 'ВРЕМЯ',
    statusMenu: 'Выберите сложность и нажмите «В БЕЗДНУ»',
    statusPlay: (w) => `Волна ${w} — держите строй!`,
    statusPause: 'Пауза',
    statusOver: 'Связь потеряна — нажмите R или «Ещё раз»',
    statusWin: 'Бездна очищена!',
    prepare: 'ПРИГОТОВЬТЕСЬ',
    waveWord: 'ВОЛНА',
    infinityWord: 'БЕСКОНЕЧНОСТЬ',
    infinitySub: 'сколько продержитесь?',
    bossIncoming: 'босс приближается',
    phaseChanged: 'паттерн изменился',
    waveCleared: (amt) => `ВОЛНА ОЧИЩЕНА  +${amt}`,
    abyssClearedBanner: 'БЕЗДНА ОЧИЩЕНА',
    coreDestroyed: 'ядро уничтожено',
    bossNames: ['СТРАЖ', 'ГИДРА', 'ЯДРО БЕЗДНЫ'],
    waveTitles: [
      'ПЕРВЫЙ КОНТАКТ', 'РОЙ РАЗВЕДЧИКОВ', 'ТКАЧИ ПУСТОТЫ', 'ОСАДНЫЕ БАШНИ', 'СТРАЖ',
      'БРОНЕКУЛАКИ', 'МИННЫЕ ПОЛЯ', 'ГНЕЗДО СПИННЕРОВ', 'ШТОРМ ПЕРЕД БУРЕЙ', 'ГИДРА',
      'ФИОЛЕТОВЫЙ ЛИВЕНЬ', 'ТЯЖЁЛЫЙ ЭШЕЛОН', 'ИГЛЫ БЕЗДНЫ', 'ВСЁ И СРАЗУ', 'ЯДРО БЕЗДНЫ'
    ],
    weapons: {
      pulse: 'Импульс',
      spread: 'Веер',
      homing: 'Рой',
      laser: 'Лазер',
      wave: 'Волна',
      orbit: 'Орбиты'
    },
    texts: {
      shieldAbsorb: 'ЩИТ ПОГЛОТИЛ',
      pilotDown: 'ПИЛОТ ПАЛ',
      revived: 'ВОСКРЕШЁН!',
      noBombs: 'НЕТ БОМБ',
      bomb: 'БОМБА!',
      plusBomb: '+БОМБА ✦',
      powerUp: 'МОЩЬ +',
      plusHeart: '+♥',
      shieldOn: 'ЩИТ 10с',
      chronoOn: 'ХРОНО!',
      magnetOn: 'МАГНИТ!'
    },
    touchBomb: 'БОМБА',
    touchFocus: 'ФОКУС'
  },
  en: {
    titleLine1: 'NEON',
    titleLine2: 'ABYSS',
    tag: '2 players · shared keyboard / online · 15 waves · 3 bosses · ∞',
    p1Title: '◆ PLAYER 1 — Cyan',
    p2Title: '◆ PLAYER 2 — Amber',
    move: 'Move',
    bomb: 'Bomb',
    focus: 'Focus (precision)',
    ruleAuto: 'Fire is <b>automatic</b>',
    ruleGraze: 'Skim bullets closely — <b>graze</b> charges bombs',
    ruleRevive: 'Downed? Partner can <b>revive</b> inside your orb',
    ruleLoot: 'Collect <b>weapons & modules</b>',
    diff: {
      easy: { name: 'EASY', desc: '4 hearts · slower bullets' },
      norm: { name: 'NORMAL', desc: 'classic bullet hell' },
      hell: { name: 'HELL', desc: '×1.6 score · no mercy' }
    },
    startBtn: 'ENTER ABYSS ▸',
    bestRun: 'Best run:',
    kbNote: 'Play on one keyboard or online via the mode switch above.',
    pauseTitle: 'PAUSED',
    pauseHintKeys: 'P1: <b>WASD + SPACE + L-SHIFT</b> · P2: <b>Arrows + ENTER + R-SHIFT</b> · <b>ESC / P</b> — pause',
    resumeBtn: 'RESUME ▸',
    restartBtn: '↺ RESTART',
    menuBtn: 'MAIN MENU',
    overTitle: 'LINK LOST',
    overTag: 'both pilots consumed by the abyss',
    newRecord: '★ NEW RECORD ★',
    retryBtn: 'TRY AGAIN ▸',
    quickRestart: 'R — quick restart',
    winTitle: 'ABYSS CLEARED',
    winTag: 'core destroyed · all 15 waves cleared',
    endlessBtn: '∞ ENDLESS MODE',
    hudWave: 'WAVE',
    hudScore: 'SCORE',
    hudMult: 'MULT',
    hudBest: 'BEST',
    pauseBtn: '⏸ PAUSE',
    resumeTopBtn: '▶ RESUME',
    player1: 'PLAYER 1',
    player2: 'PLAYER 2',
    pilotDown: 'PILOT DOWN',
    phase: (p) => `PHASE ${p}/3`,
    chronoChip: (s) => `⏱ CHRONO ${s}s`,
    magnetChip: (s) => `◎ MAGNET ${s}s`,
    hintRevive: '⚠ Pilot down — touch your partner’s sphere to revive',
    hintBoss: 'Bomb (SPACE / ENTER) clears bullets and damages the boss',
    hintW1: 'Auto-fire enabled. Dodge carefully — your core hitbox is tiny',
    hintW3: 'Graze close to bullets to fill your bottom bomb gauge',
    hintInter: 'Gather pickups before the next wave arrives',
    hintShift: 'Hold SHIFT for precision movement and visible hitbox',
    statScore: 'SCORE',
    statWave: 'WAVE',
    statKills: 'KILLS',
    statGraze: 'GRAZE',
    statBombs: 'BOMBS',
    statTime: 'TIME',
    statusMenu: 'Pick difficulty and press ENTER ABYSS',
    statusPlay: (w) => `Wave ${w} — stay sharp!`,
    statusPause: 'Paused',
    statusOver: 'Link lost — press R or Try Again',
    statusWin: 'Abyss cleared!',
    prepare: 'GET READY',
    waveWord: 'WAVE',
    infinityWord: 'ENDLESS',
    infinitySub: 'how long can you survive?',
    bossIncoming: 'boss approaching',
    phaseChanged: 'pattern shifted',
    waveCleared: (amt) => `WAVE CLEARED  +${amt}`,
    abyssClearedBanner: 'ABYSS CLEARED',
    coreDestroyed: 'core destroyed',
    bossNames: ['WARDEN', 'HYDRA', 'ABYSS CORE'],
    waveTitles: [
      'FIRST CONTACT', 'SCOUT SWARM', 'VOID WEAVERS', 'SIEGE TURRETS', 'WARDEN',
      'IRON FISTS', 'MINEFIELDS', 'SPINNER NEST', 'CALM BEFORE STORM', 'HYDRA',
      'VIOLET DELUGE', 'HEAVY ECHELON', 'NEEDLES OF VOID', 'ALL OUT ASSAULT', 'ABYSS CORE'
    ],
    weapons: {
      pulse: 'Pulse',
      spread: 'Spread',
      homing: 'Swarm',
      laser: 'Laser',
      wave: 'Wave',
      orbit: 'Orbit'
    },
    texts: {
      shieldAbsorb: 'SHIELD ABSORBED',
      pilotDown: 'PILOT DOWN',
      revived: 'REVIVED!',
      noBombs: 'NO BOMBS',
      bomb: 'BOMB!',
      plusBomb: '+BOMB ✦',
      powerUp: 'POWER +',
      plusHeart: '+♥',
      shieldOn: 'SHIELD 10s',
      chronoOn: 'CHRONO!',
      magnetOn: 'MAGNET!'
    },
    touchBomb: 'BOMB',
    touchFocus: 'FOCUS'
  }
};

function hexA(hex, a) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

const pad2 = (n) => String(n).padStart(2, '0');
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));

export function mount(container, api) {
  const lang = api.lang === 'ru' ? 'ru' : 'en';
  const t = STRINGS[lang];
  const locale = lang === 'ru' ? 'ru-RU' : 'en-US';
  const fmt = (n) => Math.round(n).toLocaleString(locale);

  let diffKey = 'norm';
  let bestMeta = { s: 0, w: 0, d: 'norm' };
  try {
    const savedDiff = localStorage.getItem('na_diff');
    if (savedDiff && DIFFS[savedDiff]) diffKey = savedDiff;
    const savedBest = JSON.parse(localStorage.getItem('na_best') || 'null');
    if (savedBest && typeof savedBest.s === 'number') bestMeta = savedBest;
  } catch {}

  container.innerHTML = `
    <div class="na-shell">
      <div class="na-topbar">
        <div class="na-logo">NEON ABYSS<small>CO-OP BULLET HELL</small></div>
        <div class="na-hudCenter">
          <div><span class="na-lbl">${t.hudWave}</span><span class="na-val" data-na="hudWave">—</span></div>
          <div><span class="na-lbl">${t.hudScore}</span><span class="na-val na-gold" data-na="hudScore">0</span></div>
          <div><span class="na-lbl">${t.hudMult}</span><span class="na-val na-mult" data-na="hudMult">×1.0</span></div>
        </div>
        <div class="na-hright">
          <span class="na-best">${t.hudBest} <b data-na="bestVal">0</b></span>
          <button class="na-iconBtn" data-na="btnPause" type="button" disabled>${t.pauseBtn}</button>
        </div>
      </div>

      <div class="na-stageWrap">
        <div class="na-stage" data-na="stage">
          <canvas class="na-cv" data-na="cv"></canvas>
          <div class="na-banner" data-na="banner">
            <div class="na-bannerTitle" data-na="bannerTitle"></div>
            <div class="na-bannerSub" data-na="bannerSub"></div>
          </div>

          <div class="na-overlay" data-na="ovMenu">
            <div class="na-panel">
              <div class="na-title">${t.titleLine1}<br>${t.titleLine2}</div>
              <div class="na-tag">${t.tag}</div>
              <div class="na-cards">
                <div class="na-pcard na-c1">
                  <h3>${t.p1Title}</h3>
                  <div class="na-row"><span>${t.move}</span><b>W A S D</b></div>
                  <div class="na-row"><span>${t.bomb}</span><b>SPACE</b></div>
                  <div class="na-row"><span>${t.focus}</span><b>L-SHIFT</b></div>
                </div>
                <div class="na-pcard na-c2">
                  <h3>${t.p2Title}</h3>
                  <div class="na-row"><span>${t.move}</span><b>← ↑ → ↓</b></div>
                  <div class="na-row"><span>${t.bomb}</span><b>ENTER</b></div>
                  <div class="na-row"><span>${t.focus}</span><b>R-SHIFT</b></div>
                </div>
              </div>
              <div class="na-rules">
                <span class="na-rule">${t.ruleAuto}</span>
                <span class="na-rule">${t.ruleGraze}</span>
                <span class="na-rule">${t.ruleRevive}</span>
                <span class="na-rule">${t.ruleLoot}</span>
              </div>
              <div class="na-diffRow">
                <button class="na-diffBtn" data-d="easy" type="button">${t.diff.easy.name}<small>${t.diff.easy.desc}</small></button>
                <button class="na-diffBtn sel" data-d="norm" type="button">${t.diff.norm.name}<small>${t.diff.norm.desc}</small></button>
                <button class="na-diffBtn" data-d="hell" type="button">${t.diff.hell.name}<small>${t.diff.hell.desc}</small></button>
              </div>
              <button class="na-bigBtn" data-na="btnStart" type="button">${t.startBtn}</button>
              <div class="na-menuBest">${t.bestRun} <b data-na="menuBest">—</b></div>
              <div class="na-note">${t.kbNote}</div>
            </div>
          </div>

          <div class="na-overlay hidden" data-na="ovPause">
            <div class="na-panel">
              <div class="na-title na-titleSm">${t.pauseTitle}</div>
              <div class="na-pauseInfo" data-na="pauseInfo"></div>
              <div class="na-rules"><span class="na-rule">${t.pauseHintKeys}</span></div>
              <div class="na-btnRow">
                <button class="na-bigBtn" data-na="btnResume" type="button">${t.resumeBtn}</button>
                <button class="na-bigBtn na-ghost" data-na="btnRestartP" type="button">${t.restartBtn}</button>
                <button class="na-bigBtn na-ghost" data-na="btnMenuP" type="button">${t.menuBtn}</button>
              </div>
            </div>
          </div>

          <div class="na-overlay hidden" data-na="ovOver">
            <div class="na-panel">
              <div class="na-title na-red">${t.overTitle}</div>
              <div class="na-tag">${t.overTag}</div>
              <div class="na-record hidden" data-na="overRecord">${t.newRecord}</div>
              <div class="na-stats" data-na="overStats"></div>
              <div class="na-btnRow">
                <button class="na-bigBtn" data-na="btnRetryO" type="button">${t.retryBtn}</button>
                <button class="na-bigBtn na-ghost" data-na="btnMenuO" type="button">${t.menuBtn}</button>
              </div>
              <div class="na-note">${t.quickRestart}</div>
            </div>
          </div>

          <div class="na-overlay hidden" data-na="ovWin">
            <div class="na-panel">
              <div class="na-title na-gold">${t.winTitle}</div>
              <div class="na-tag">${t.winTag}</div>
              <div class="na-record hidden" data-na="winRecord">${t.newRecord}</div>
              <div class="na-stats" data-na="winStats"></div>
              <div class="na-btnRow">
                <button class="na-bigBtn" data-na="btnEndless" type="button">${t.endlessBtn}</button>
                <button class="na-bigBtn na-ghost" data-na="btnRetryW" type="button">${t.restartBtn}</button>
                <button class="na-bigBtn na-ghost" data-na="btnMenuW" type="button">${t.menuBtn}</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="na-bottomBar">
        <div class="na-pp na-p1" data-na="p1Panel">
          <div class="na-ppTop"><span class="na-ppName" data-na="p1Name">${t.player1}</span><span class="na-hearts" data-na="p1Hearts"></span></div>
          <div class="na-ppMid"><span class="na-wpn" data-na="p1Weapon"></span><span class="na-stat" data-na="p1Status"></span><span class="na-bombs" data-na="p1Bombs"></span></div>
          <div class="na-gbar"><div data-na="p1Graze"></div></div>
        </div>
        <div class="na-centerInfo">
          <div class="na-bossWrap" data-na="bossWrap">
            <div class="na-bossTop"><span data-na="bossName"></span><span data-na="bossPhase"></span></div>
            <div class="na-bossBar"><div class="na-bossFill" data-na="bossFill"></div></div>
          </div>
          <div class="na-chips">
            <span class="na-chip na-chipChrono hidden" data-na="chipChrono"></span>
            <span class="na-chip na-chipMagnet hidden" data-na="chipMagnet"></span>
          </div>
          <div class="na-hint" data-na="hint"></div>
        </div>
        <div class="na-pp na-p2" data-na="p2Panel">
          <div class="na-ppTop"><span class="na-ppName" data-na="p2Name">${t.player2}</span><span class="na-hearts" data-na="p2Hearts"></span></div>
          <div class="na-ppMid"><span class="na-wpn" data-na="p2Weapon"></span><span class="na-stat" data-na="p2Status"></span><span class="na-bombs" data-na="p2Bombs"></span></div>
          <div class="na-gbar"><div data-na="p2Graze"></div></div>
        </div>
      </div>

      <div class="dd-touch-bar na-touchBar" aria-label="Touch controls">
        <div class="dd-touch-group na-touchGroup">
          <div class="tm-touch-dpad">
            <button type="button" class="dd-touch-btn is-p1 tm-dpad-up" data-tkey="KeyW">▲</button>
            <button type="button" class="dd-touch-btn is-p1 tm-dpad-left" data-tkey="KeyA">◀</button>
            <button type="button" class="dd-touch-btn is-p1 tm-dpad-down" data-tkey="KeyS">▼</button>
            <button type="button" class="dd-touch-btn is-p1 tm-dpad-right" data-tkey="KeyD">▶</button>
          </div>
          <button type="button" class="dd-touch-btn is-p1 is-fire" data-tbomb="0">${t.touchBomb}</button>
        </div>
        <div class="dd-touch-group na-touchGroup">
          <button type="button" class="dd-touch-btn is-p2 is-fire" data-tbomb="1">${t.touchBomb}</button>
          <div class="tm-touch-dpad">
            <button type="button" class="dd-touch-btn is-p2 tm-dpad-up" data-tkey="ArrowUp">▲</button>
            <button type="button" class="dd-touch-btn is-p2 tm-dpad-left" data-tkey="ArrowLeft">◀</button>
            <button type="button" class="dd-touch-btn is-p2 tm-dpad-down" data-tkey="ArrowDown">▼</button>
            <button type="button" class="dd-touch-btn is-p2 tm-dpad-right" data-tkey="ArrowRight">▶</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const q = (name) => container.querySelector(`[data-na="${name}"]`);
  const stageEl = q('stage');
  const cv = q('cv');
  const ctx = cv.getContext('2d', { alpha: false });

  let SX = 1;
  let SY = 1;
  let gameState = createNeonAbyssState({ diffKey, startPlaying: false });
  let dispScore = 0;
  let musicBoss = false;

  const keys = {};
  const touchKeys = {};
  let pendingBombP1 = false;
  let pendingBombP2 = false;
  let lastGuestFocus = false;
  let guestTarget = null;
  let lastSubmittedScore = 0;

  // Visual-only particle/text/shockwave/camera FX state
  const fx = { shake: 0, flashA: 0, flashC: '#ffffff', hitStopT: 0, slowT: 0, slowScale: 1, ts: 1 };
  let parts = [];
  let texts = [];
  let shocks = [];

  /* ============================== АУДИО ============================== */
  let AC = null;
  let masterG = null;
  let sfxG = null;
  let musG = null;
  let noiseBuf = null;
  let musicNext = 0;
  let musicStepN = 0;
  let musicTimer = null;
  let unmounted = false;
  const sfxLast = {};

  function isMuted() {
    return api.audio.isMuted();
  }

  function initAudio() {
    if (unmounted) return;
    if (AC) {
      if (AC.state === 'suspended') AC.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      AC = new AudioCtx();
      masterG = AC.createGain();
      masterG.gain.value = isMuted() ? 0 : 0.85;
      masterG.connect(AC.destination);
      sfxG = AC.createGain();
      sfxG.gain.value = 0.5;
      sfxG.connect(masterG);
      musG = AC.createGain();
      musG.gain.value = 0.16;
      musG.connect(masterG);
      noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      musicNext = AC.currentTime + 0.1;
      musicTimer = setInterval(musicTick, 90);
    } catch {
      AC = null;
    }
  }

  function syncAudioGain() {
    if (!AC || !masterG || !musG) return;
    const m = isMuted();
    masterG.gain.setTargetAtTime(m ? 0 : 0.85, AC.currentTime, 0.04);
    musG.gain.setTargetAtTime(gameState.mode === 'play' ? 0.16 : 0.05, AC.currentTime, 0.25);
  }

  function note(f, dur, type, vol, time, dest) {
    if (!AC || isMuted()) return;
    const o = AC.createOscillator();
    const g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f), time);
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(g);
    g.connect(dest || sfxG);
    o.start(time);
    o.stop(time + dur + 0.05);
  }

  function blip(f0, f1, dur, type, vol, delay = 0) {
    if (!AC || isMuted()) return;
    const time = AC.currentTime + delay;
    const o = AC.createOscillator();
    const g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), time);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), time + dur);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(g);
    g.connect(sfxG);
    o.start(time);
    o.stop(time + dur + 0.03);
  }

  function noise(dur, vol, fc, delay = 0) {
    if (!AC || isMuted() || !noiseBuf) return;
    const time = AC.currentTime + delay;
    const s = AC.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    const f = AC.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = fc;
    const g = AC.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    s.connect(f);
    f.connect(g);
    g.connect(sfxG);
    s.start(time);
    s.stop(time + dur + 0.03);
  }

  function thr(k, ms) {
    const n = performance.now();
    if (n - (sfxLast[k] || 0) < ms) return false;
    sfxLast[k] = n;
    return true;
  }

  const sfx = {
    shoot() { if (thr('sh', 95)) blip(900, 640, 0.05, 'square', 0.04); },
    hit() { if (thr('ht', 60)) blip(240, 150, 0.05, 'sawtooth', 0.06); },
    graze() { if (thr('gz', 85)) blip(1500, 1950, 0.05, 'sine', 0.05); },
    explode() { if (thr('ex', 75)) { noise(0.25, 0.28, 900); blip(180, 50, 0.2, 'triangle', 0.22); } },
    big() { noise(0.55, 0.45, 600); blip(140, 32, 0.5, 'sine', 0.4); },
    playerHit() { noise(0.35, 0.5, 1400); blip(500, 70, 0.35, 'sawtooth', 0.32); },
    down() { blip(320, 60, 0.7, 'sawtooth', 0.28); noise(0.4, 0.28, 500); },
    pickup() { blip(660, 660, 0.06, 'square', 0.09); blip(990, 990, 0.08, 'square', 0.09, 0.06); },
    power() { [523, 659, 784].forEach((f, i) => blip(f, f, 0.09, 'square', 0.11, i * 0.07)); },
    bomb() { noise(0.7, 0.55, 350); blip(90, 26, 0.7, 'sine', 0.5); blip(1400, 180, 0.5, 'sawtooth', 0.11); },
    deny() { blip(150, 120, 0.09, 'square', 0.11); },
    wave() { [392, 494, 587].forEach((f, i) => blip(f, f, 0.35, 'triangle', 0.11, i * 0.05)); },
    alarm() { [0, 0.22, 0.44].forEach((d) => blip(440, 440, 0.16, 'square', 0.2, d)); noise(0.5, 0.13, 300, 0.1); },
    phase() { blip(300, 620, 0.25, 'sawtooth', 0.18); noise(0.3, 0.22, 800); },
    revive() { [523, 659, 784, 1046].forEach((f, i) => blip(f, f, 0.1, 'triangle', 0.13, i * 0.06)); },
    shield() { blip(700, 300, 0.2, 'triangle', 0.18); },
    chrono() { blip(1200, 200, 0.5, 'sine', 0.18); },
    miniPop() { if (thr('mp', 80)) noise(0.12, 0.13, 1200); },
    win() { [523, 659, 784, 1046, 1318].forEach((f, i) => blip(f, f, 0.32, 'triangle', 0.15, i * 0.12)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => blip(f, f * 0.9, 0.4, 'sawtooth', 0.13, i * 0.18)); }
  };

  function musicTick() {
    if (unmounted || !AC || AC.state !== 'running') return;
    if (musicNext < AC.currentTime - 0.25) musicNext = AC.currentTime + 0.05;
    const tempo = musicBoss ? 132 : 108;
    const stepDur = 60 / tempo / 2;
    while (musicNext < AC.currentTime + 0.18) {
      scheduleStep(musicStepN, musicNext);
      musicStepN++;
      musicNext += stepDur;
    }
  }

  function scheduleStep(step, time) {
    if (isMuted()) return;
    const roots = musicBoss ? [220, 207.65, 233.08, 185] : [220, 174.61, 261.63, 196];
    const bar = Math.floor(step / 8) % 4;
    const s = step % 8;
    const root = roots[bar];
    if (s === 0 || s === 3 || s === 6) note(root / 2, 0.24, 'triangle', 0.5, time, musG);
    if (s === 0) [1, 1.498, 2].forEach((m) => note(root * m, 1.6, 'sine', 0.1, time, musG));
    if ((s === 2 || s === 5 || s === 7) && Math.random() < 0.6) {
      const pent = [2, 2.378, 2.997, 4];
      note(root * pent[randi(0, 3)], 0.13, 'square', 0.05, time, musG);
    }
    if (musicBoss && s % 2 === 1 && noiseBuf) {
      const src = AC.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const f = AC.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 6000;
      const g = AC.createGain();
      g.gain.setValueAtTime(0.04, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
      src.connect(f);
      f.connect(g);
      g.connect(musG);
      src.start(time);
      src.stop(time + 0.06);
    }
  }

  /* ============================== СПРАЙТЫ / ФОН ============================== */
  const sprCache = {};
  function dotSprSize(r) {
    const target = Math.max(16, Math.ceil((Number.isFinite(r) ? r : 4) * 4));
    let s = 16;
    while (s < target && s < 256) s *= 2;
    return s;
  }
  function dotSpr(color, r) {
    const s = dotSprSize(r);
    const key = 'd' + color + '_' + s;
    if (sprCache[key]) return sprCache[key];
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.28, hexA(color, 1));
    gr.addColorStop(0.55, hexA(color, 0.45));
    gr.addColorStop(1, hexA(color, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, s, s);
    sprCache[key] = c;
    return c;
  }
  function needleSpr(color) {
    const key = 'n' + color;
    if (sprCache[key]) return sprCache[key];
    const c = document.createElement('canvas');
    c.width = 30;
    c.height = 14;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 30, 0);
    gr.addColorStop(0, hexA(color, 0));
    gr.addColorStop(0.5, hexA(color, 0.9));
    gr.addColorStop(1, '#ffffff');
    g.fillStyle = gr;
    rr(g, 2, 4, 26, 6, 3);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(25, 7, 3, 0, TAU);
    g.fill();
    sprCache[key] = c;
    return c;
  }
  function boltSpr(color) {
    const key = 'b' + color;
    if (sprCache[key]) return sprCache[key];
    const c = document.createElement('canvas');
    c.width = 20;
    c.height = 34;
    const g = c.getContext('2d');
    g.drawImage(dotSpr(color, 7), -4, -3, 28, 28);
    const gr = g.createLinearGradient(0, 4, 0, 30);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(1, hexA(color, 0.9));
    g.fillStyle = gr;
    rr(g, 7, 4, 6, 24, 3);
    g.fill();
    sprCache[key] = c;
    return c;
  }
  function missileSpr(color) {
    const key = 'm' + color;
    if (sprCache[key]) return sprCache[key];
    const c = document.createElement('canvas');
    c.width = 22;
    c.height = 26;
    const g = c.getContext('2d');
    g.drawImage(dotSpr(color, 6), -1, 0, 24, 24);
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(11, 2);
    g.lineTo(17, 18);
    g.lineTo(11, 14);
    g.lineTo(5, 18);
    g.closePath();
    g.fill();
    g.fillStyle = hexA(color, 0.9);
    g.beginPath();
    g.moveTo(11, 6);
    g.lineTo(15, 16);
    g.lineTo(11, 13);
    g.lineTo(7, 16);
    g.closePath();
    g.fill();
    sprCache[key] = c;
    return c;
  }
  function laserSpr(color) {
    const key = 'l' + color;
    if (sprCache[key]) return sprCache[key];
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 44;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 16, 0);
    gr.addColorStop(0, hexA(color, 0));
    gr.addColorStop(0.5, '#ffffff');
    gr.addColorStop(1, hexA(color, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, 16, 44);
    sprCache[key] = c;
    return c;
  }
  function starSpr() {
    if (sprCache.star) return sprCache.star;
    const c = document.createElement('canvas');
    c.width = c.height = 24;
    const g = c.getContext('2d');
    g.drawImage(dotSpr('#ffd166', 6), 0, 0, 24, 24);
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(12, 4);
    g.lineTo(14, 10);
    g.lineTo(20, 12);
    g.lineTo(14, 14);
    g.lineTo(12, 20);
    g.lineTo(10, 14);
    g.lineTo(4, 12);
    g.lineTo(10, 10);
    g.closePath();
    g.fill();
    sprCache.star = c;
    return c;
  }

  const neb = document.createElement('canvas');
  neb.width = W;
  neb.height = H;
  {
    const g = neb.getContext('2d');
    g.fillStyle = '#060312';
    g.fillRect(0, 0, W, H);
    const blob = (x, y, r, c, a) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, hexA(c, a));
      gr.addColorStop(1, hexA(c, 0));
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    };
    blob(W * 0.2, H * 0.15, 420, '#b44bff', 0.13);
    blob(W * 0.85, H * 0.3, 380, '#ff2e88', 0.09);
    blob(W * 0.5, H * 0.95, 460, '#2ee6ff', 0.07);
    blob(W * 0.65, H * 0.55, 300, '#3b2d6e', 0.18);
    blob(W * 0.1, H * 0.8, 260, '#ff2e88', 0.05);
  }
  const vig = document.createElement('canvas');
  vig.width = W;
  vig.height = H;
  {
    const v = vig.getContext('2d');
    const gr = v.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(2,0,12,.55)');
    v.fillStyle = gr;
    v.fillRect(0, 0, W, H);
  }

  const stars = [];
  for (let i = 0; i < 130; i++) {
    const layer = i % 3;
    stars.push({
      x: rand(0, W),
      y: rand(0, H),
      s: layer === 2 ? 2.2 : layer === 1 ? 1.5 : 1,
      spd: [14, 30, 55][layer],
      a: [0.35, 0.55, 0.9][layer],
      tw: rand(0, TAU)
    });
  }

  function updateStars(dt) {
    for (const s of stars) {
      s.y += s.spd * dt;
      s.tw += dt * 3;
      if (s.y > H + 4) {
        s.y = -4;
        s.x = rand(0, W);
      }
    }
  }

  /* ============================== FX HELPERS ============================== */
  function addText(x, y, str, color, size = 15) {
    if (texts.length > 40) texts.shift();
    texts.push({ x, y, str, color, size, t: 0, life: 1.1 });
  }
  function addShock(x, y, max, color, w = 5) {
    if (shocks.length > 60) shocks.shift();
    shocks.push({ x, y, max, color, w, t: 0, life: 0.5 });
  }
  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      if (parts.length > 700) return;
      const a = rand(0, TAU);
      const sp = rand(60, 330);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: rand(0.35, 0.85), size: rand(2, 4.5), color, drag: 0.9 });
    }
    for (let i = 0; i < 3; i++) {
      if (parts.length > 700) return;
      const a = rand(0, TAU);
      const sp = rand(30, 140);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: rand(0.2, 0.4), size: rand(2, 3.5), color: '#ffffff', drag: 0.9 });
    }
  }
  function spark(x, y, color, n = 3) {
    for (let i = 0; i < n; i++) {
      if (parts.length > 700) return;
      const a = rand(0, TAU);
      const sp = rand(30, 150);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: rand(0.15, 0.35), size: rand(1.5, 2.8), color, drag: 0.88 });
    }
  }
  function updateFxLists(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.t >= p.life) {
        parts.splice(i, 1);
        continue;
      }
      const dr = Math.pow(p.drag, dt * 60);
      p.vx *= dr;
      p.vy *= dr;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const tx = texts[i];
      tx.t += dt;
      tx.y -= 34 * dt;
      if (tx.t >= tx.life) texts.splice(i, 1);
    }
    for (let i = shocks.length - 1; i >= 0; i--) {
      const s = shocks[i];
      s.t += dt;
      if (s.t >= s.life) shocks.splice(i, 1);
    }
  }

  function setBanner(title, sub, cls) {
    const b = q('banner');
    q('bannerTitle').textContent = title;
    q('bannerSub').textContent = sub || '';
    b.className = cls === 'boss' ? 'na-banner boss' : 'na-banner';
    void b.offsetWidth;
    b.classList.add('show');
  }

  /* ============================== СОБЫТИЯ & СИНХРОНИЗАЦИЯ ============================== */
  const NET_SKIP_TYPES = new Set(['shoot', 'hit', 'trail', 'spark']);

  function processEvent(ev) {
    switch (ev.type) {
      case 'trail':
        if (parts.length < 700) {
          parts.push({ x: ev.x, y: ev.y, vx: rand(-15, 15), vy: rand(50, 100), t: 0, life: 0.32, size: 2.6, color: ev.color, drag: 0.94 });
        }
        break;
      case 'spark':
        spark(ev.x, ev.y, ev.color, ev.n || 2);
        break;
      case 'burst':
        burst(ev.x, ev.y, ev.color, ev.n || 12);
        break;
      case 'shock':
        addShock(ev.x, ev.y, ev.max, ev.color, ev.w || 4);
        break;
      case 'shake':
        fx.shake = Math.min(30, Math.max(fx.shake, ev.amount || 0));
        break;
      case 'flash':
        fx.flashC = ev.color || '#ffffff';
        fx.flashA = Math.max(fx.flashA, ev.alpha || 0.2);
        break;
      case 'hitStop':
        fx.hitStopT = Math.max(fx.hitStopT, ev.dur || 0.08);
        break;
      case 'slow':
        fx.slowScale = ev.scale || 0.3;
        fx.slowT = Math.max(fx.slowT, ev.dur || 0.3);
        break;
      case 'scoreText':
        addText(ev.x, ev.y, '+' + fmt(ev.amount), ev.color || '#ffd166', 13);
        break;
      case 'textKey':
        addText(ev.x, ev.y, t.texts[ev.key] || ev.key, ev.color || '#fff', ev.size || 14);
        break;
      case 'weaponPickup':
        addText(ev.x, ev.y, (t.weapons[ev.wkey] || ev.wkey).toUpperCase(), ev.color || '#fff', 14);
        break;
      case 'shoot':
        sfx.shoot();
        break;
      case 'hit':
        sfx.hit();
        break;
      case 'graze':
        sfx.graze();
        break;
      case 'explode':
        sfx.explode();
        break;
      case 'bigExplode':
        sfx.big();
        break;
      case 'playerHit':
        sfx.playerHit();
        break;
      case 'playerDown':
        sfx.down();
        break;
      case 'revive':
        sfx.revive();
        break;
      case 'shield':
        sfx.shield();
        break;
      case 'chrono':
        sfx.chrono();
        break;
      case 'miniPop':
        sfx.miniPop();
        break;
      case 'pickup':
        sfx.pickup();
        break;
      case 'power':
        sfx.power();
        break;
      case 'bomb':
        sfx.bomb();
        break;
      case 'bombDeny':
        sfx.deny();
        break;
      case 'waveStart': {
        const n = ev.wave;
        const title = n <= 15 ? t.waveTitles[n - 1] : `${t.infinityWord} · ${n}`;
        setBanner(`${t.waveWord} ${pad2(n)}`, title, '');
        sfx.wave();
        break;
      }
      case 'bossIncoming': {
        const bName = t.bossNames[ev.bossId] || 'BOSS';
        setBanner(`⚠ ${bName}`, t.bossIncoming, 'boss');
        sfx.alarm();
        musicBoss = true;
        break;
      }
      case 'bossPhase': {
        const bName = t.bossNames[ev.bossId] || 'BOSS';
        setBanner(`${bName} · ${t.phase(ev.phase)}`, t.phaseChanged, 'boss');
        sfx.phase();
        break;
      }
      case 'bossDying':
        musicBoss = false;
        sfx.big();
        break;
      case 'bossDead':
        sfx.big();
        break;
      case 'waveClear':
        addText(W / 2, H * 0.4, t.waveCleared(fmt(ev.bonus)), '#3dff9a', 18);
        if (gameState.run) submitIfBetter(gameState.run.score);
        break;
      case 'abyssCleared':
        setBanner(t.abyssClearedBanner, t.coreDestroyed, '');
        break;
      case 'gameover':
        onGameOver(ev.score, ev.wave);
        break;
      case 'win':
        onWin(ev.score, ev.wave);
        break;
    }
  }

  function submitIfBetter(score) {
    const val = Math.round(score || 0);
    if (val > lastSubmittedScore) {
      lastSubmittedScore = val;
      api.submitScore(val);
    }
  }

  function checkRecord(score, waveNum) {
    const rounded = Math.round(score || 0);
    submitIfBetter(rounded);
    if (rounded > bestMeta.s) {
      bestMeta = { s: rounded, w: waveNum || 1, d: gameState.diffKey };
      try {
        localStorage.setItem('na_best', JSON.stringify(bestMeta));
      } catch {}
      syncBest();
      return true;
    }
    return false;
  }

  function syncBest() {
    q('bestVal').textContent = fmt(bestMeta.s);
    q('menuBest').textContent =
      bestMeta.s > 0 ? `${fmt(bestMeta.s)} · ${t.waveWord.toLowerCase()} ${bestMeta.w} · ${t.diff[bestMeta.d]?.name || ''}` : '—';
  }

  function statsHtml() {
    if (!gameState.run) return '';
    const r = gameState.run;
    const sec = Math.floor(r.time);
    return (
      `<div class="na-statCell"><div class="na-sl">${t.statScore}</div><div class="na-sv na-gold">${fmt(r.score)}</div></div>` +
      `<div class="na-statCell"><div class="na-sl">${t.statWave}</div><div class="na-sv">${gameState.waveCtl.num || 1}</div></div>` +
      `<div class="na-statCell"><div class="na-sl">${t.statKills}</div><div class="na-sv">${r.kills}</div></div>` +
      `<div class="na-statCell"><div class="na-sl">${t.statGraze}</div><div class="na-sv">${r.grazes}</div></div>` +
      `<div class="na-statCell"><div class="na-sl">${t.statBombs}</div><div class="na-sv">${r.bombsUsed}</div></div>` +
      `<div class="na-statCell"><div class="na-sl">${t.statTime}</div><div class="na-sv">${pad2(Math.floor(sec / 60))}:${pad2(sec % 60)}</div></div>`
    );
  }

  const OVERLAYS = { menu: 'ovMenu', pause: 'ovPause', over: 'ovOver', win: 'ovWin' };
  function syncOverlays() {
    const m = gameState.mode;
    for (const k in OVERLAYS) {
      q(OVERLAYS[k]).classList.toggle('hidden', k !== m);
    }
    const pauseBtn = q('btnPause');
    pauseBtn.disabled = !(m === 'play' || m === 'pause');
    pauseBtn.textContent = m === 'pause' ? t.resumeTopBtn : t.pauseBtn;
    if (m === 'pause' && gameState.run) {
      q('pauseInfo').textContent = `${t.waveWord} ${gameState.waveCtl.num || 1} · ${t.diff[gameState.diffKey].name} · ${fmt(gameState.run.score)}`;
    }
    syncAudioGain();
  }

  function onGameOver(score, wave) {
    gameState.mode = 'over';
    const rec = checkRecord(score, wave);
    q('overStats').innerHTML = statsHtml();
    q('overRecord').classList.toggle('hidden', !rec);
    syncOverlays();
    sfx.lose();
  }

  function onWin(score, wave) {
    gameState.mode = 'win';
    const rec = checkRecord(score, wave);
    q('winStats').innerHTML = statsHtml();
    q('winRecord').classList.toggle('hidden', !rec);
    syncOverlays();
    sfx.win();
  }

  /* ============================== СЕССИЯ ОНЛАЙН-КООПА ============================== */
  function buildSnapshot() {
    return {
      mode: gameState.mode,
      diffKey: gameState.diffKey,
      waveCtl: {
        mode: gameState.waveCtl.mode,
        num: gameState.waveCtl.num,
        next: gameState.waveCtl.next
      },
      run: gameState.run
        ? {
            score: gameState.run.score,
            mult: gameState.run.mult,
            kills: gameState.run.kills,
            grazes: gameState.run.grazes,
            bombsUsed: gameState.run.bombsUsed,
            time: gameState.run.time,
            chronoT: gameState.run.chronoT,
            magnetT: gameState.run.magnetT,
            endless: gameState.run.endless
          }
        : null,
      players: gameState.players.map((p) => ({
        id: p.id,
        color: p.color,
        x: Math.round(p.x * 10) / 10,
        y: Math.round(p.y * 10) / 10,
        tilt: Math.round(p.tilt * 100) / 100,
        focus: p.focus,
        hearts: p.hearts,
        bombs: p.bombs,
        maxBombs: p.maxBombs,
        weapon: p.weapon,
        power: p.power,
        inv: p.inv,
        shieldT: p.shieldT,
        graze: Math.round(p.graze * 10) / 10,
        downed: p.downed,
        dx: p.dx,
        dy: p.dy,
        reviveP: p.reviveP,
        orbs: p.orbs.map((o) => ({ x: Math.round(o.x), y: Math.round(o.y) }))
      })),
      enemies: gameState.enemies.map((e) => ({
        id: e.id,
        type: e.type,
        x: Math.round(e.x),
        y: Math.round(e.y),
        hp: e.hp,
        maxHp: e.maxHp,
        r: e.r,
        color: e.color,
        big: e.big,
        flash: e.flash,
        t: Math.round(e.t * 100) / 100,
        st: e.st,
        vx: e.vx,
        vy: e.vy,
        fuse: e.fuse
      })),
      boss: gameState.boss
        ? {
            id: gameState.boss.id,
            x: Math.round(gameState.boss.x),
            y: Math.round(gameState.boss.y),
            r: gameState.boss.r,
            colors: gameState.boss.colors,
            hp: gameState.boss.hp,
            maxHp: gameState.boss.maxHp,
            phase: gameState.boss.phase,
            t: Math.round(gameState.boss.t * 100) / 100,
            inv: gameState.boss.inv,
            dying: gameState.boss.dying,
            flash: gameState.boss.flash
          }
        : null,
      pbullets: gameState.pbullets.map((b) => ({
        x: Math.round(b.x),
        y: Math.round(b.y),
        vx: Math.round(b.vx),
        vy: Math.round(b.vy),
        type: b.type,
        color: b.color,
        r: b.r
      })),
      ebullets: gameState.ebullets.map((b) => ({
        x: Math.round(b.x),
        y: Math.round(b.y),
        vx: Math.round(b.vx),
        vy: Math.round(b.vy),
        r: b.r,
        color: b.color,
        needle: b.needle
      })),
      pickups: gameState.pickups.map((k) => ({
        kind: k.kind,
        x: Math.round(k.x),
        y: Math.round(k.y),
        wkey: k.wkey,
        t: Math.round(k.t * 100) / 100,
        life: k.life
      }))
    };
  }

  let remoteFocus = false;

  const session = createCoopSession(api, {
    onPeerReady() {
      session.sendSnapshot(buildSnapshot(), { immediate: true });
    },
    onRoleChange(snap) {
      if (snap.mode === 'local' || snap.role === 'host') {
        guestTarget = null;
        remoteFocus = false;
      }
    },
    onAction(name, data) {
      if (name === 'focus') {
        remoteFocus = Boolean(data?.v);
      } else if (name === 'bomb') {
        pendingBombP2 = true;
      } else if (name === 'start' || name === 'restart') {
        startRun();
      } else if (name === 'pause') {
        if (gameState.mode === 'play') {
          gameState.mode = 'pause';
          syncOverlays();
          session.sendSnapshot(buildSnapshot(), { immediate: true });
        }
      } else if (name === 'resume') {
        if (gameState.mode === 'pause') {
          gameState.mode = 'play';
          syncOverlays();
          session.sendSnapshot(buildSnapshot(), { immediate: true });
        }
      } else if (name === 'menu') {
        toMenu();
      } else if (name === 'endless') {
        enterEndless();
      } else if (name === 'diff' && data?.diff && DIFFS[data.diff]) {
        setDiff(data.diff);
      }
    },
    onSnapshot(snap) {
      const prevMode = gameState.mode;
      if (prevMode !== snap.mode || guestTarget?.players[1]?.downed !== snap.players[1]?.downed) {
        session.resetPrediction();
      }
      guestTarget = snap;
      gameState.mode = snap.mode;
      gameState.diffKey = snap.diffKey;
      gameState.diff = DIFFS[snap.diffKey] || DIFFS.norm;
      gameState.waveCtl = snap.waveCtl;
      gameState.run = snap.run;
      gameState.players = snap.players.slice();
      gameState.enemies = snap.enemies;
      gameState.boss = snap.boss;
      gameState.pbullets = snap.pbullets;
      gameState.ebullets = snap.ebullets;
      gameState.pickups = snap.pickups;
      musicBoss = Boolean(snap.boss && snap.boss.dying <= 0);
      setDiffUi(snap.diffKey);

      if (prevMode !== snap.mode) {
        if (snap.mode === 'over') {
          onGameOver(snap.run?.score || 0, snap.waveCtl?.num || 1);
          return;
        }
        if (snap.mode === 'win') {
          onWin(snap.run?.score || 0, snap.waveCtl?.num || 15);
          return;
        }
        if (snap.mode === 'play' && prevMode === 'menu') {
          parts = [];
          texts = [];
          shocks = [];
          dispScore = 0;
        }
        syncOverlays();
      }
      if (snap.run?.score) submitIfBetter(snap.run.score);
    },
    onFx(name, data) {
      if (name === 'batch' && Array.isArray(data?.events)) {
        for (const ev of data.events) processEvent(ev);
      } else if (name === 'banner') {
        setBanner(data.title, data.sub, data.cls);
        sfx.wave();
      }
    }
  });

  function startRun() {
    if (session.isGuest()) {
      session.sendAction('start');
      return;
    }
    initAudio();
    gameState = startNewRun(gameState, diffKey);
    dispScore = 0;
    lastSubmittedScore = 0;
    parts = [];
    texts = [];
    shocks = [];
    musicBoss = false;
    fx.shake = 0;
    fx.flashA = 0;
    fx.hitStopT = 0;
    fx.slowT = 0;
    fx.ts = 1;
    pendingBombP1 = false;
    pendingBombP2 = false;
    syncOverlays();
    const sub = `${t.waveWord.toLowerCase()} 01 · ${t.waveTitles[0]}`;
    setBanner(t.prepare, sub, '');
    sfx.wave();
    session.sendFx('banner', { title: t.prepare, sub, cls: '' });
    session.sendSnapshot(buildSnapshot(), { immediate: true, reset: true });
  }

  function enterEndless() {
    if (session.isGuest()) {
      session.sendAction('endless');
      return;
    }
    enterEndlessMode(gameState);
    syncOverlays();
    setBanner(t.infinityWord, t.infinitySub, '');
    sfx.wave();
    session.sendFx('banner', { title: t.infinityWord, sub: t.infinitySub, cls: '' });
    session.sendSnapshot(buildSnapshot(), { immediate: true, reset: true });
  }

  function togglePause() {
    if (session.isGuest()) {
      session.sendAction(gameState.mode === 'play' ? 'pause' : 'resume');
      return;
    }
    if (gameState.mode === 'play') gameState.mode = 'pause';
    else if (gameState.mode === 'pause') gameState.mode = 'play';
    syncOverlays();
    session.sendSnapshot(buildSnapshot(), { immediate: true });
  }

  function toMenu() {
    if (session.isGuest()) {
      session.sendAction('menu');
      return;
    }
    musicBoss = false;
    gameState = createNeonAbyssState({ diffKey, startPlaying: false });
    parts = [];
    texts = [];
    shocks = [];
    dispScore = 0;
    syncOverlays();
    session.sendSnapshot(buildSnapshot(), { immediate: true });
  }

  function setDiffUi(k) {
    container.querySelectorAll('.na-diffBtn').forEach((b) => b.classList.toggle('sel', b.dataset.d === k));
  }

  function setDiff(k) {
    if (!DIFFS[k]) return;
    diffKey = k;
    gameState.diffKey = k;
    gameState.diff = DIFFS[k];
    try {
      localStorage.setItem('na_diff', k);
    } catch {}
    setDiffUi(k);
    if (session.isGuest()) session.sendAction('diff', { diff: k });
  }

  /* ============================== РЕНДЕР ============================== */
  function drawShip(x, y, color, tilt, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.globalAlpha = alpha;
    ctx.drawImage(dotSpr(color, 16), -32, -32, 64, 64);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(11, 10);
    ctx.lineTo(0, 5);
    ctx.lineTo(-11, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, -4, 2.6, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer(p) {
    if (p.downed) {
      const nowS = performance.now() / 1000;
      const pulse = 1 + Math.sin(nowS * 4) * 0.12;
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.drawImage(dotSpr(p.color, 18), p.dx - 36, p.dy - 36, 72, 72);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.dx, p.dy, 14 * pulse, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillRect(p.dx - 6, p.dy - 1.5, 12, 3);
      ctx.fillRect(p.dx - 1.5, p.dy - 6, 3, 12);
      const other = gameState.players[1 - p.id];
      if (other && !other.downed) {
        ctx.setLineDash([5, 6]);
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.arc(p.dx, p.dy, 70, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        if (p.reviveP > 0) {
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = '#3dff9a';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(p.dx, p.dy, 22, -PI / 2, -PI / 2 + p.reviveP * TAU);
          ctx.stroke();
          const d = Math.hypot(other.x - p.dx, other.y - p.dy);
          if (d < 110) {
            ctx.globalAlpha = 0.4 * (1 - d / 110) + 0.15;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(other.x, other.y);
            ctx.lineTo(p.dx, p.dy);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
      return;
    }

    const blink = p.inv > 0 ? (Math.sin(performance.now() / 40) > 0 ? 1 : 0.35) : 1;
    drawShip(p.x, p.y, p.color, p.tilt, blink);
    ctx.save();
    if (p.focus) {
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6.5, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 0.12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, 0, TAU);
      ctx.stroke();
    }
    if (p.shieldT > 0) {
      const nowS = performance.now() / 1000;
      ctx.globalAlpha = 0.5 + Math.sin(nowS * 6) * 0.15;
      ctx.strokeStyle = '#2ee6ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = nowS * 1.5 + (k * TAU) / 6;
        const px = p.x + Math.cos(a) * 22;
        const py = p.y + Math.sin(a) * 22;
        k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, -PI / 2, -PI / 2 + (p.shieldT / 10) * TAU);
      ctx.stroke();
    }
    for (const o of p.orbs || []) {
      ctx.globalAlpha = 0.95;
      ctx.drawImage(dotSpr(p.color, 8), o.x - 16, o.y - 16, 32, 32);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(o.x, o.y, 3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawEnemy(e) {
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.drawImage(dotSpr(e.color, e.r), e.x - e.r * 2, e.y - e.r * 2, e.r * 4, e.r * 4);
    ctx.globalAlpha = 1;
    ctx.translate(e.x, e.y);
    const fl = e.flash > 0;
    ctx.fillStyle = fl ? '#ffffff' : e.color;
    ctx.strokeStyle = fl ? '#ffffff' : 'rgba(255,255,255,.55)';
    ctx.lineWidth = 1.4;

    switch (e.type) {
      case 'drone':
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.lineTo(11, -9);
        ctx.lineTo(0, -4);
        ctx.lineTo(-11, -9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0, 2, 2.4, 0, TAU);
        ctx.fill();
        break;
      case 'weaver':
        ctx.rotate(Math.sin(e.t * 2) * 0.3);
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(12, 0);
        ctx.lineTo(0, 14);
        ctx.lineTo(-12, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0, 0, 2.6, 0, TAU);
        ctx.fill();
        break;
      case 'spinner': {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = e.t * 0.7 + (k * TAU) / 6;
          const px = Math.cos(a) * 19;
          const py = Math.sin(a) * 19;
          k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        for (let k = 0; k < 3; k++) {
          const a = e.t * 2.4 + (k * TAU) / 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13);
          ctx.stroke();
        }
        break;
      }
      case 'tank': {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = PI / 6 + (k * TAU) / 6;
          const px = Math.cos(a) * 26;
          const py = Math.sin(a) * 26;
          k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.7)';
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0, 0, 5 + Math.sin(e.t * 4) * 1.5, 0, TAU);
        ctx.fill();
        break;
      }
      case 'darter': {
        let a = PI / 2;
        if (e.st === 1) {
          a = Math.atan2(e.vy, e.vx);
        } else {
          const tp = targetPlayer(gameState, e.x, e.y);
          if (tp) {
            a = Math.atan2(tp.y - e.y, tp.x - e.x);
            ctx.save();
            ctx.globalAlpha = 0.22;
            ctx.strokeStyle = '#ff9f43';
            ctx.setLineDash([4, 6]);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(tp.x - e.x, tp.y - e.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        }
        ctx.rotate(a - PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.lineTo(6, -10);
        ctx.lineTo(0, -6);
        ctx.lineTo(-6, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'splitter':
        ctx.rotate(e.t * 0.8);
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(13, 0);
        ctx.lineTo(0, 16);
        ctx.lineTo(-13, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 0.6;
        ctx.rotate(PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(9, 0);
        ctx.lineTo(0, 11);
        ctx.lineTo(-9, 0);
        ctx.closePath();
        ctx.fill();
        break;
      case 'mini':
        ctx.beginPath();
        ctx.moveTo(0, 9);
        ctx.lineTo(8, -7);
        ctx.lineTo(-8, -7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      case 'minelayer':
        rr(ctx, -18, -10, 36, 20, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(0,0,0,.4)';
        ctx.fillRect(-12, -3, 7, 7);
        ctx.fillRect(5, -3, 7, 7);
        break;
      case 'mine': {
        const pu = 1 + Math.sin(e.t * (e.fuse < 0.6 ? 22 : 7)) * 0.15;
        ctx.beginPath();
        ctx.arc(0, 0, 9 * pu, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = fl ? '#fff' : '#ff9999';
        for (let k = 0; k < 6; k++) {
          const a = (k * TAU) / 6 + e.t;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 9 * pu, Math.sin(a) * 9 * pu);
          ctx.lineTo(Math.cos(a) * 14 * pu, Math.sin(a) * 14 * pu);
          ctx.stroke();
        }
        break;
      }
    }
    ctx.restore();

    if (e.big && e.hp < e.maxHp) {
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      ctx.fillRect(e.x - 20, e.y - e.r - 10, 40, 4);
      ctx.fillStyle = e.color;
      ctx.fillRect(e.x - 20, e.y - e.r - 10, 40 * (e.hp / e.maxHp), 4);
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = gameState.boss;
    if (!b) return;
    const col = b.colors[b.phase];
    const ox = b.dying > 0 ? rand(-5, 5) : 0;
    const oy = b.dying > 0 ? rand(-5, 5) : 0;
    ctx.save();
    ctx.translate(b.x + ox, b.y + oy);
    if (b.inv > 0 && b.dying <= 0) ctx.globalAlpha = 0.55 + Math.sin(performance.now() / 60) * 0.2;
    ctx.drawImage(dotSpr(col, b.r), -b.r * 2, -b.r * 2, b.r * 4, b.r * 4);
    ctx.strokeStyle = b.flash > 0 ? '#fff' : col;
    ctx.lineWidth = 6;
    for (let k = 0; k < 6; k++) {
      const a = b.t * 0.6 + (k * TAU) / 6;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, a, a + 0.7);
      ctx.stroke();
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,.6)';
    for (let k = 0; k < 3; k++) {
      const a = -b.t * 0.9 + (k * TAU) / 3;
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 0.62, a, a + 1.2);
      ctx.stroke();
    }
    ctx.fillStyle = b.flash > 0 ? '#fff' : col;
    ctx.beginPath();
    ctx.arc(0, 0, b.r * 0.42 + Math.sin(b.t * 3) * 3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, b.r * 0.16, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawPickup(k) {
    const bob = Math.sin(k.t * 3) * 3;
    const blink = k.life < 2.5 ? (Math.sin(k.life * 14) > 0 ? 1 : 0.3) : 1;
    ctx.save();
    ctx.translate(k.x, k.y + bob);
    ctx.globalAlpha = blink;
    if (k.kind === 'star') {
      ctx.drawImage(starSpr(), -12, -12, 24, 24);
      ctx.restore();
      return;
    }
    const colors = {
      power: '#3dff9a',
      wpn: WEAPONS[k.wkey] ? WEAPONS[k.wkey].color : '#fff',
      heart: '#ff4655',
      bomb: '#ffb020',
      shield: '#2ee6ff',
      chrono: '#2ee6ff',
      magnet: '#3dff9a'
    };
    const c = colors[k.kind] || '#fff';
    ctx.drawImage(dotSpr(c, 10), -20, -20, 40, 40);
    ctx.fillStyle = 'rgba(10,6,22,.9)';
    rr(ctx, -11, -11, 22, 22, 6);
    ctx.fill();
    ctx.strokeStyle = c;
    ctx.lineWidth = 1.6;
    rr(ctx, -11, -11, 22, 22, 6);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.8;

    switch (k.kind) {
      case 'power':
        ctx.font = '700 13px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = c;
        ctx.fillText('P', 0, 1);
        break;
      case 'heart':
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.bezierCurveTo(-9, -2, -5, -9, 0, -4);
        ctx.bezierCurveTo(5, -9, 9, -2, 0, 6);
        ctx.fill();
        break;
      case 'bomb':
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(5, 0);
        ctx.lineTo(0, 7);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();
        break;
      case 'shield':
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = -PI / 2 + (i * TAU) / 6;
          const px = Math.cos(a) * 7;
          const py = Math.sin(a) * 7;
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        break;
      case 'chrono':
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -5);
        ctx.moveTo(0, 0);
        ctx.lineTo(4, 2);
        ctx.stroke();
        break;
      case 'magnet':
        ctx.beginPath();
        ctx.arc(0, -1, 6, PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-6, -1);
        ctx.lineTo(-6, 6);
        ctx.moveTo(6, -1);
        ctx.lineTo(6, 6);
        ctx.stroke();
        break;
      case 'wpn':
        ctx.strokeStyle = c;
        ctx.fillStyle = c;
        if (k.wkey === 'spread') {
          for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.arc(i * 5, -2 + Math.abs(i) * 3, 2.2, 0, TAU);
            ctx.fill();
          }
        } else if (k.wkey === 'homing') {
          ctx.beginPath();
          ctx.moveTo(0, -7);
          ctx.lineTo(5, 5);
          ctx.lineTo(0, 2);
          ctx.lineTo(-5, 5);
          ctx.closePath();
          ctx.fill();
        } else if (k.wkey === 'laser') {
          ctx.fillRect(-2, -8, 4, 16);
        } else if (k.wkey === 'wave') {
          ctx.beginPath();
          ctx.moveTo(-7, 0);
          ctx.quadraticCurveTo(-3, -8, 0, 0);
          ctx.quadraticCurveTo(3, 8, 7, 0);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, 6, 0, TAU);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(6, 0, 2.4, 0, TAU);
          ctx.fill();
        }
        break;
    }
    ctx.restore();
  }

  function render() {
    const shx = fx.shake > 0 ? rand(-fx.shake, fx.shake) : 0;
    const shy = fx.shake > 0 ? rand(-fx.shake, fx.shake) : 0;
    ctx.setTransform(SX, 0, 0, SY, shx * SX, shy * SY);
    ctx.drawImage(neb, -30, -30, W + 60, H + 60);

    ctx.save();
    for (const s of stars) {
      ctx.globalAlpha = s.a * (0.6 + 0.4 * Math.sin(s.tw));
      ctx.fillStyle = s.s > 2 ? '#cfe8ff' : '#8f86b8';
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
    ctx.restore();

    if (gameState.mode === 'menu') {
      const nowS = performance.now() / 1000;
      drawShip(W * 0.4, H * 0.62 + Math.sin(nowS * 2) * 6, '#2ee6ff', Math.sin(nowS) * 0.08);
      drawShip(W * 0.6, H * 0.62 + Math.sin(nowS * 2 + 1) * 6, '#ffb020', Math.sin(nowS + 1) * 0.08);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of parts) {
        ctx.globalAlpha = Math.max(0, 1 - p.t / p.life) * 0.9;
        const s = p.size * 4;
        ctx.drawImage(dotSpr(p.color, p.size), p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.restore();
      ctx.drawImage(vig, -30, -30, W + 60, H + 60);
      return;
    }

    for (const k of gameState.pickups) drawPickup(k);
    for (const e of gameState.enemies) drawEnemy(e);
    drawBoss();
    for (const p of gameState.players) drawPlayer(p);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of gameState.pbullets) {
      if (b.type === 'bolt') {
        ctx.drawImage(boltSpr(b.color), b.x - 10, b.y - 17, 20, 34);
      } else if (b.type === 'missile') {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx) + PI / 2);
        ctx.drawImage(missileSpr(b.color), -11, -13, 22, 26);
        ctx.restore();
      } else if (b.type === 'laser') {
        ctx.drawImage(laserSpr(b.color), b.x - 8, b.y - 22, 16, 44);
      } else {
        const s = b.r * 4;
        ctx.drawImage(dotSpr(b.color, b.r), b.x - s / 2, b.y - s / 2, s, s);
      }
    }
    for (const b of gameState.ebullets) {
      if (b.needle) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx));
        ctx.drawImage(needleSpr(b.color), -25, -7, 30, 14);
        ctx.restore();
      } else {
        const s = b.r * 4;
        ctx.drawImage(dotSpr(b.color, b.r), b.x - s / 2, b.y - s / 2, s, s);
      }
    }
    for (const p of parts) {
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life) * 0.9;
      const s = p.size * 4;
      ctx.drawImage(dotSpr(p.color, p.size), p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    for (const s of shocks) {
      const k = s.t / s.life;
      ctx.globalAlpha = (1 - k) * 0.8;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.w * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.max * k, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    for (const tx of texts) {
      const k = tx.t / tx.life;
      ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      ctx.font = `700 ${tx.size}px ui-monospace, monospace`;
      ctx.strokeStyle = 'rgba(5,3,14,.8)';
      ctx.lineWidth = 3;
      ctx.strokeText(tx.str, tx.x, tx.y);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.str, tx.x, tx.y);
    }
    ctx.restore();

    if (gameState.run && gameState.run.chronoT > 0) {
      ctx.save();
      ctx.globalAlpha = 0.07;
      ctx.fillStyle = '#2ee6ff';
      ctx.fillRect(-30, -30, W + 60, H + 60);
      ctx.restore();
    }
    if (fx.flashA > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.6, fx.flashA);
      ctx.fillStyle = fx.flashC;
      ctx.fillRect(-30, -30, W + 60, H + 60);
      ctx.restore();
    }
    ctx.drawImage(vig, -30, -30, W + 60, H + 60);
  }

  /* ============================== HUD ============================== */
  const hudCache = {};
  function setHtml(name, html) {
    if (hudCache[name] !== html) {
      hudCache[name] = html;
      q(name).innerHTML = html;
    }
  }
  function setText(name, txt) {
    if (hudCache[name] !== txt) {
      hudCache[name] = txt;
      q(name).textContent = txt;
    }
  }
  function heartsHtml(p) {
    let s = '';
    for (let i = 0; i < 5; i++) s += i < p.hearts ? '<i>♥</i>' : '<i class="e">♥</i>';
    return s;
  }

  function hudSync() {
    const r = gameState.run;
    if (!r) {
      setText('hudWave', '—');
      setText('hudScore', '0');
      setText('hudMult', '×1.0');
      q('hudMult').className = 'na-val na-mult';
      q('bossWrap').classList.remove('on');
      q('chipChrono').classList.add('hidden');
      q('chipMagnet').classList.add('hidden');
      setText('hint', '');
      for (const p of gameState.players) {
        const n = p.id + 1;
        setHtml(`p${n}Hearts`, heartsHtml(p));
        setHtml(`p${n}Weapon`, `<b>${t.weapons[p.weapon]}</b> <span class="na-pips">▮▯▯</span>`);
        setHtml(`p${n}Bombs`, '✦✦<span style="opacity:.3">✧✧</span>');
        setText(`p${n}Status`, '');
        q(`p${n}Graze`).style.width = '0%';
        q(`p${n}Panel`).classList.remove('downed');
        setText(`p${n}Name`, n === 1 ? t.player1 : t.player2);
      }
      api.setHud({ scoreValue: 0, statusText: t.statusMenu });
      return;
    }

    dispScore = lerp(dispScore, r.score, 0.15);
    if (Math.abs(dispScore - r.score) < 1) dispScore = r.score;
    setText('hudScore', fmt(dispScore));
    const waveLabel = r.endless
      ? `∞ ${pad2(gameState.waveCtl.num || 1)}`
      : `${pad2(gameState.waveCtl.num || 1)}/15`;
    setText('hudWave', waveLabel);
    setText('hudMult', '×' + r.mult.toFixed(1));
    const m = q('hudMult');
    m.className = 'na-val na-mult' + (r.mult >= 6 ? ' max' : r.mult >= 3 ? ' hot' : '');

    for (const p of gameState.players) {
      const n = p.id + 1;
      setHtml(`p${n}Hearts`, heartsHtml(p));
      q(`p${n}Hearts`).className = 'na-hearts' + (p.hearts === 1 ? ' low' : '');
      const wName = t.weapons[p.weapon] || p.weapon;
      setHtml(
        `p${n}Weapon`,
        `<b>${wName}</b> <span class="na-pips">${'▮'.repeat(p.power)}${'▯'.repeat(3 - p.power)}</span>`
      );
      setHtml(
        `p${n}Bombs`,
        '✦'.repeat(p.bombs) + `<span style="opacity:.3">${'✧'.repeat(p.maxBombs - p.bombs)}</span>`
      );
      setText(`p${n}Status`, p.shieldT > 0 ? `⬡ ${Math.ceil(p.shieldT)}s` : '');
      q(`p${n}Graze`).style.width = p.graze + '%';
      q(`p${n}Panel`).classList.toggle('downed', p.downed);
      setText(`p${n}Name`, p.downed ? t.pilotDown : n === 1 ? t.player1 : t.player2);
    }

    const bw = q('bossWrap');
    if (gameState.boss) {
      bw.classList.add('on');
      setText('bossName', t.bossNames[gameState.boss.id] || 'BOSS');
      setText('bossPhase', t.phase(gameState.boss.phase + 1));
      q('bossFill').style.width = Math.max(0, (gameState.boss.hp / gameState.boss.maxHp) * 100) + '%';
    } else {
      bw.classList.remove('on');
    }

    const cc = q('chipChrono');
    const mc = q('chipMagnet');
    cc.classList.toggle('hidden', r.chronoT <= 0);
    if (r.chronoT > 0) setText('chipChrono', t.chronoChip(r.chronoT.toFixed(1)));
    mc.classList.toggle('hidden', r.magnetT <= 0);
    if (r.magnetT > 0) setText('chipMagnet', t.magnetChip(r.magnetT.toFixed(1)));

    let hint = '';
    let urgent = false;
    const downed = gameState.players.find((p) => p.downed);
    if (downed && gameState.players.some((p) => !p.downed)) {
      hint = t.hintRevive;
      urgent = true;
    } else if (gameState.boss && gameState.boss.dying <= 0) {
      hint = t.hintBoss;
    } else if (gameState.waveCtl.num <= 1) {
      hint = t.hintW1;
    } else if (gameState.waveCtl.num <= 3) {
      hint = t.hintW3;
    } else if (gameState.waveCtl.mode === 'inter') {
      hint = t.hintInter;
    } else {
      hint = t.hintShift;
    }
    setText('hint', hint);
    q('hint').classList.toggle('urgent', urgent);

    let statusText = t.statusPlay(gameState.waveCtl.num || 1);
    if (gameState.mode === 'pause') statusText = t.statusPause;
    else if (gameState.mode === 'over') statusText = t.statusOver;
    else if (gameState.mode === 'win') statusText = t.statusWin;
    api.setHud({ scoreValue: fmt(r.score), statusText });
  }

  /* ============================== ВВОД ============================== */
  function isKeyDown(code) {
    return Boolean(keys[code] || touchKeys[code]);
  }

  function buildInputs() {
    const role = session.getRole();
    if (role === 'host') {
      const p1X =
        (isKeyDown('KeyD') || isKeyDown('ArrowRight') ? 1 : 0) -
        (isKeyDown('KeyA') || isKeyDown('ArrowLeft') ? 1 : 0);
      const p1Y =
        (isKeyDown('KeyS') || isKeyDown('ArrowDown') ? 1 : 0) -
        (isKeyDown('KeyW') || isKeyDown('ArrowUp') ? 1 : 0);
      const p1Focus = isKeyDown('ShiftLeft') || isKeyDown('ShiftRight');
      const rem = session.getRemoteInput();
      const p2X = rem.move || 0;
      const p2Y = (rem.down ? 1 : 0) - (rem.up ? 1 : 0);
      const res = {
        p1: { moveX: p1X, moveY: p1Y, focus: p1Focus, bomb: pendingBombP1 },
        p2: { moveX: p2X, moveY: p2Y, focus: remoteFocus, bomb: pendingBombP2 }
      };
      pendingBombP1 = false;
      pendingBombP2 = false;
      return res;
    }

    if (role === 'guest') {
      const p2X =
        (isKeyDown('KeyD') || isKeyDown('ArrowRight') ? 1 : 0) -
        (isKeyDown('KeyA') || isKeyDown('ArrowLeft') ? 1 : 0);
      const p2Up = isKeyDown('KeyW') || isKeyDown('ArrowUp');
      const p2Down = isKeyDown('KeyS') || isKeyDown('ArrowDown');
      const p2Focus = isKeyDown('ShiftLeft') || isKeyDown('ShiftRight');
      session.syncGuestInput({ move: p2X, up: p2Up, down: p2Down, focus: p2Focus });
      if (p2Focus !== lastGuestFocus) {
        lastGuestFocus = p2Focus;
        session.sendAction('focus', { v: p2Focus });
      }
      return null;
    }

    const p1X = (isKeyDown('KeyD') ? 1 : 0) - (isKeyDown('KeyA') ? 1 : 0);
    const p1Y = (isKeyDown('KeyS') ? 1 : 0) - (isKeyDown('KeyW') ? 1 : 0);
    const p2X = (isKeyDown('ArrowRight') ? 1 : 0) - (isKeyDown('ArrowLeft') ? 1 : 0);
    const p2Y = (isKeyDown('ArrowDown') ? 1 : 0) - (isKeyDown('ArrowUp') ? 1 : 0);
    const res = {
      p1: { moveX: p1X, moveY: p1Y, focus: isKeyDown('ShiftLeft'), bomb: pendingBombP1 },
      p2: { moveX: p2X, moveY: p2Y, focus: isKeyDown('ShiftRight'), bomb: pendingBombP2 }
    };
    pendingBombP1 = false;
    pendingBombP2 = false;
    return res;
  }

  const PREVENT_CODES = new Set([
    'Space',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight'
  ]);

  function onKeyDown(e) {
    if (isInputFocused(e)) return;
    const insideOuterControl = e.target && !container.contains(e.target) && e.target.closest('button, a, input, select');
    if (PREVENT_CODES.has(e.code) && !insideOuterControl) e.preventDefault();

    keys[e.code] = true;
    if (e.repeat) return;

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (gameState.mode === 'play' || gameState.mode === 'pause') togglePause();
      return;
    }
    if (gameState.mode === 'menu' && (e.code === 'Enter' || e.code === 'NumpadEnter' || (e.code === 'Space' && !insideOuterControl))) {
      if (!insideOuterControl) startRun();
      return;
    }
    if ((gameState.mode === 'over' || gameState.mode === 'win') && e.code === 'KeyR') {
      startRun();
      return;
    }
    if (gameState.mode === 'pause' && (e.code === 'Enter' || e.code === 'NumpadEnter') && !insideOuterControl) {
      togglePause();
      return;
    }
    if (gameState.mode === 'play') {
      const role = session.getRole();
      if (role === 'guest') {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
          session.sendAction('bomb');
        }
      } else if (role === 'host') {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
          pendingBombP1 = true;
        }
      } else {
        if (e.code === 'Space') pendingBombP1 = true;
        if (e.code === 'Enter' || e.code === 'NumpadEnter') pendingBombP2 = true;
      }
    }
  }

  function onKeyUp(e) {
    keys[e.code] = false;
  }

  function clearAllKeys() {
    for (const k in keys) keys[k] = false;
    for (const k in touchKeys) touchKeys[k] = false;
    if (session.isGuest() && lastGuestFocus) {
      lastGuestFocus = false;
      session.sendAction('focus', { v: false });
    }
  }

  function onBlur() {
    clearAllKeys();
    if (gameState.mode === 'play' && session.getRole() === 'local') {
      gameState.mode = 'pause';
      syncOverlays();
    }
  }

  function onVisChange() {
    if (document.hidden) {
      clearAllKeys();
      if (gameState.mode === 'play' && session.getRole() === 'local') {
        gameState.mode = 'pause';
        syncOverlays();
      }
    }
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisChange);

  /* ============================== КНОПКИ И ТАЧ ============================== */
  function bindBtn(name, fn) {
    const el = q(name);
    if (!el) return;
    el.addEventListener('click', () => {
      fn();
      el.blur();
    });
  }
  bindBtn('btnStart', startRun);
  bindBtn('btnResume', togglePause);
  bindBtn('btnRestartP', startRun);
  bindBtn('btnMenuP', toMenu);
  bindBtn('btnRetryO', startRun);
  bindBtn('btnMenuO', toMenu);
  bindBtn('btnRetryW', startRun);
  bindBtn('btnMenuW', toMenu);
  bindBtn('btnEndless', enterEndless);
  bindBtn('btnPause', togglePause);

  container.querySelectorAll('.na-diffBtn').forEach((b) => {
    b.addEventListener('click', () => {
      setDiff(b.dataset.d);
      b.blur();
    });
  });

  const touchBar = container.querySelector('.na-touchBar');
  function onTouchDown(e) {
    const tbtn = e.target.closest('[data-tkey]');
    if (tbtn) {
      e.preventDefault();
      touchKeys[tbtn.dataset.tkey] = true;
      return;
    }
    const bbtn = e.target.closest('[data-tbomb]');
    if (bbtn && gameState.mode === 'play') {
      e.preventDefault();
      const idx = Number(bbtn.dataset.tbomb);
      if (session.isGuest()) session.sendAction('bomb');
      else if (session.isHost()) pendingBombP1 = true;
      else if (idx === 0) pendingBombP1 = true;
      else pendingBombP2 = true;
    }
  }
  function onTouchUp(e) {
    const tbtn = e.target.closest('[data-tkey]');
    if (tbtn) {
      touchKeys[tbtn.dataset.tkey] = false;
    }
  }
  touchBar.addEventListener('pointerdown', onTouchDown);
  touchBar.addEventListener('pointerup', onTouchUp);
  touchBar.addEventListener('pointercancel', onTouchUp);
  touchBar.addEventListener('pointerleave', onTouchUp);

  /* ============================== РАЗМЕР / ЦИКЛ ============================== */
  function fit() {
    const r = stageEl.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(2, Math.floor(r.width * dpr));
    cv.height = Math.max(2, Math.floor(r.height * dpr));
    SX = cv.width / W;
    SY = cv.height / H;
  }

  const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
  if (ro) ro.observe(stageEl);
  window.addEventListener('resize', fit);

  let rafId = null;
  let last = performance.now();
  let menuAcc = 0;
  let demoAcc = 0;

  function menuUpdate(dt) {
    menuAcc += dt;
    demoAcc -= dt;
    const ships = [
      [W * 0.4, H * 0.62, '#2ee6ff'],
      [W * 0.6, H * 0.62, '#ffb020']
    ];
    for (const [x, y, c] of ships) {
      if (parts.length < 700 && Math.random() < 0.5) {
        parts.push({
          x: x + rand(-3, 3),
          y: y + 12 + Math.sin(menuAcc * 2) * 6,
          vx: rand(-15, 15),
          vy: rand(50, 100),
          t: 0,
          life: 0.35,
          size: 2.6,
          color: c,
          drag: 0.94
        });
      }
    }
    if (demoAcc <= 0) {
      demoAcc = 0.35;
      if (parts.length < 700) {
        const cols = ['#ff2e88', '#b44bff', '#ff5aa0'];
        parts.push({
          x: rand(0, W),
          y: -10,
          vx: rand(-10, 10),
          vy: rand(30, 60),
          t: 0,
          life: 8,
          size: rand(2, 3.5),
          color: cols[randi(0, 2)],
          drag: 1
        });
      }
    }
    updateFxLists(dt);
  }

  function frame(now) {
    if (unmounted) return;
    rafId = requestAnimationFrame(frame);
    const rdt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;

    syncAudioGain();
    fx.hitStopT = Math.max(0, fx.hitStopT - rdt);
    fx.slowT = Math.max(0, fx.slowT - rdt);
    fx.flashA = Math.max(0, fx.flashA - rdt * 2.2);
    fx.shake = Math.max(0, fx.shake - rdt * 40);
    const target = fx.hitStopT > 0 ? 0.06 : fx.slowT > 0 ? fx.slowScale : 1;
    fx.ts += (target - fx.ts) * Math.min(1, rdt * 10);
    const dt = rdt * fx.ts;

    updateStars(rdt);

    if (session.isGuest()) {
      buildInputs();
      const pilot = guestTarget?.players[1];
      if (gameState.mode === 'play' && pilot && !pilot.downed) {
        gameState.players[1] = session.predictGuest(
          () => ({ ...pilot }), dt,
          (p, input, delta) => movePilot(p, {
            moveX: input.move, moveY: Number(input.down) - Number(input.up), focus: input.focus
          }, delta)
        );
      }
      updateFxLists(dt);
    } else if (gameState.mode === 'play') {
      const inputs = buildInputs();
      const res = stepNeonAbyss(gameState, inputs, dt);
      gameState = res.state;
      const netBatch = [];
      for (const ev of res.events) {
        processEvent(ev);
        if (!NET_SKIP_TYPES.has(ev.type)) netBatch.push(ev);
      }
      if (netBatch.length > 0) session.sendFx('batch', { events: netBatch });
      updateFxLists(dt);
      if (session.isHost()) {
        session.sendSnapshot(buildSnapshot(), { immediate: gameState.mode !== 'play' });
      }
    } else if (gameState.mode === 'menu') {
      menuUpdate(rdt);
    } else {
      updateFxLists(rdt);
    }

    render();
    hudSync();
  }

  setDiffUi(diffKey);
  syncBest();
  syncOverlays();
  fit();
  rafId = requestAnimationFrame(frame);

  return {
    restart() {
      startRun();
    },
    unmount() {
      unmounted = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (musicTimer !== null) clearInterval(musicTimer);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisChange);
      touchBar.removeEventListener('pointerdown', onTouchDown);
      touchBar.removeEventListener('pointerup', onTouchUp);
      touchBar.removeEventListener('pointercancel', onTouchUp);
      touchBar.removeEventListener('pointerleave', onTouchUp);
      session.destroy();
      for (const k of Object.keys(sprCache)) {
        sprCache[k].width = 0;
        sprCache[k].height = 0;
        delete sprCache[k];
      }
      if (AC && typeof AC.close === 'function') {
        AC.close().catch(() => {});
        AC = null;
      }
    }
  };
}
