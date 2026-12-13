import { singer } from './art.js';
/**
 * Rhythm Duel — a two-player neon rhythm game for one keyboard.
 * Pure chart/judging rules live in ./logic.js; this file owns DOM, audio,
 * input and the render loop, and releases all of it in unmount().
 */
import { isInputFocused } from '../../src/core/coopSession.js';
import {
  SONGS,
  DIFFS,
  buildSong,
  judgeOffset,
  scoreFor,
  healFor,
  holdBonus,
  accuracyOf,
  gradeOf,
  bestKeyFor,
  loadBest,
  saveBest,
  fill,
  TEXT
} from './logic.js';

const W = 1240;
const H = 760;
const TAU = Math.PI * 2;
const LANES = 4;
const LANE_W = 76;
const FIELD_W = LANES * LANE_W;
const P1X = 64;
const P2X = W - 64 - FIELD_W;
const HITY = H - 112;
const CX = W / 2;
const P1CODES = ['KeyA', 'KeyS', 'KeyD', 'KeyF'];
const P2CODES = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'];
const P1LABEL = ['A', 'S', 'D', 'F'];
const P2LABEL = ['←', '↓', '↑', '→'];
const PCOL = ['#22d3ee', '#ff2e88'];
const PCOL2 = ['#67e8f9', '#f472b6'];
const PREVENT = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pad2 = (n) => String(n).padStart(2, '0');

function hexA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function rr(c, x, y, w, h, radius) {
  c.beginPath();
  c.moveTo(x + radius, y);
  c.arcTo(x + w, y, x + w, y + h, radius);
  c.arcTo(x + w, y + h, x, y + h, radius);
  c.arcTo(x, y + h, x, y, radius);
  c.arcTo(x, y, x + w, y, radius);
  c.closePath();
}

function safeStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function mount(container, api) {
  const lang = api.lang === 'ru' ? 'ru' : 'en';
  const L = TEXT[lang];
  const locale = lang === 'ru' ? 'ru-RU' : 'en-US';
  const numberFormat = new Intl.NumberFormat(locale);
  const fmt = (n) => numberFormat.format(Math.round(n));

  container.innerHTML = `
    <div class="rd-shell" data-rd="root">
      <div class="rd-head">
        <div class="rd-logo">${L.logo}<small>${L.logoSub}</small></div>
        <div class="rd-song-info">
          <div class="rd-song-title" data-rd="song-label">${L.pickTrack}</div>
          <div class="rd-prog"><div class="rd-prog-fill" data-rd="prog"></div></div>
        </div>
        <div class="rd-head-right">
          <span class="rd-best">${L.best} <b data-rd="best-label">—</b></span>
          <button class="rd-icon-btn" type="button" data-rd="pause-btn" disabled>⏸ ${L.pause}</button>
        </div>
      </div>

      <div class="rd-main" data-rd="main">
        <div class="rd-stage" data-rd="stage">
          <canvas class="rd-cv" data-rd="cv"></canvas>

          <div class="rd-overlay" data-rd="ov-menu" style="background:linear-gradient(#07052555,#08022288),url('${new URL('cover.webp', import.meta.url).href}') center/cover">
            <div class="rd-panel rd-menu-panel">
              <div class="rd-title">${L.logo}</div>
              <div class="rd-tag">${L.tag}</div>
              <div class="rd-menu-grid">
                <div class="rd-menu-col">
                  <div class="rd-sect">${L.track}</div>
                  <div class="rd-songs" data-rd="song-cards"></div>
                  <div class="rd-sect">${L.modeSect}</div>
                  <div class="rd-row">
                    <button class="rd-seg rd-sel" type="button" data-mode="duel">${L.duel}<small>${L.duelHint}</small></button>
                    <button class="rd-seg" type="button" data-mode="coop">${L.coop}<small>${L.coopHint}</small></button>
                  </div>
                  <div class="rd-sect">${L.diffSect}</div>
                  <div class="rd-row">
                    <button class="rd-seg" type="button" data-diff="easy">${L.easy}<small>${L.easyHint}</small></button>
                    <button class="rd-seg rd-sel" type="button" data-diff="normal">${L.normal}<small>${L.normalHint}</small></button>
                    <button class="rd-seg" type="button" data-diff="expert">${L.expert}<small>${L.expertHint}</small></button>
                  </div>
                </div>
                <div class="rd-menu-col">
                  <div class="rd-cards">
                    <div class="rd-pcard rd-pcard-1"><h3>${L.p1}</h3>
                      <div class="rd-keys"><span class="rd-key">A</span><span class="rd-key">S</span><span class="rd-key">D</span><span class="rd-key">F</span></div>
                      <div class="rd-hint">${L.lanesHint}</div>
                    </div>
                    <div class="rd-pcard rd-pcard-2"><h3>${L.p2}</h3>
                      <div class="rd-keys"><span class="rd-key">←</span><span class="rd-key">↓</span><span class="rd-key">↑</span><span class="rd-key">→</span></div>
                      <div class="rd-hint">${L.lanesHint}</div>
                    </div>
                  </div>
                  <div class="rd-rules">
                    <span class="rd-rule">${L.ruleHit}</span>
                    <span class="rd-rule">${L.ruleHold}</span>
                    <span class="rd-rule">${L.ruleMiss}</span>
                    <span class="rd-rule">${L.ruleEsc}</span>
                  </div>
                  <div class="rd-speed-row">
                    <label for="rd-speed">${L.speed}</label>
                    <input id="rd-speed" type="range" min="300" max="760" step="20" value="480" data-rd="speed">
                    <span class="rd-speed-val" data-rd="speed-val">480</span>
                  </div>
                </div>
              </div>
              <div class="rd-menu-start">
                <button class="rd-big-btn" type="button" data-rd="start-btn">${L.start}</button>
                <div class="rd-menu-best">${L.trackBest} <b data-rd="menu-best">—</b></div>
                <div class="rd-note">${L.needKeyboard}</div>
              </div>
            </div>
          </div>

          <div class="rd-overlay rd-hidden" data-rd="ov-pause">
            <div class="rd-panel">
              <div class="rd-title rd-title-small">${L.pauseTitle}</div>
              <div class="rd-pause-info" data-rd="pause-info"></div>
              <div class="rd-rules">
                <span class="rd-rule">${L.p1short}</span>
                <span class="rd-rule">${L.p2short}</span>
                <span class="rd-rule">${L.escPause}</span>
              </div>
              <div class="rd-btn-row">
                <button class="rd-big-btn" type="button" data-rd="resume-btn">${L.resumeBtn}</button>
                <button class="rd-big-btn rd-ghost" type="button" data-rd="restart-p-btn">${L.restartBtn}</button>
                <button class="rd-big-btn rd-ghost" type="button" data-rd="menu-p-btn">${L.menuBtn}</button>
              </div>
            </div>
          </div>

          <div class="rd-overlay rd-hidden" data-rd="ov-results">
            <div class="rd-panel">
              <div class="rd-title rd-title-gold" data-rd="res-title">—</div>
              <div class="rd-tag" data-rd="res-sub"></div>
              <div class="rd-record rd-hidden" data-rd="res-record">${L.newRecord}</div>
              <div class="rd-res-cols" data-rd="res-cols"></div>
              <div class="rd-btn-row">
                <button class="rd-big-btn" type="button" data-rd="retry-btn">${L.again}</button>
                <button class="rd-big-btn rd-ghost" type="button" data-rd="next-btn">${L.next}</button>
                <button class="rd-big-btn rd-ghost" type="button" data-rd="menu-r-btn">${L.menuBtn}</button>
              </div>
              <div class="rd-note">${L.quickRestart}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="rd-touch" data-rd="touch">
        <div class="rd-touch-group">
          ${P1CODES.map((code, i) => `<button class="rd-touch-btn" type="button" data-code="${code}">${P1LABEL[i]}</button>`).join('')}
        </div>
        <div class="rd-touch-group">
          ${P2CODES.map((code, i) => `<button class="rd-touch-btn" type="button" data-code="${code}">${P2LABEL[i]}</button>`).join('')}
        </div>
      </div>

      <div class="rd-bottom">
        <div class="rd-pp" data-rd="p1-panel">
          <div class="rd-pp-top"><span class="rd-pp-name">${lang === 'ru' ? 'ИГРОК 1' : 'PLAYER 1'}</span><span class="rd-pp-score" data-rd="p1-score">0</span></div>
          <div class="rd-pp-mid"><span>${L.combo} <b data-rd="p1-combo">0</b></span><span>${L.accShort} <b data-rd="p1-acc">100%</b></span><span class="rd-grade" data-rd="p1-grade">—</span></div>
          <div class="rd-hp-bar"><div class="rd-hp-fill" data-rd="p1-hp"></div></div>
          <div class="rd-pp-mid rd-counts" data-rd="p1-counts"></div>
        </div>
        <div class="rd-pp" data-rd="p2-panel">
          <div class="rd-pp-top"><span class="rd-pp-name">${lang === 'ru' ? 'ИГРОК 2' : 'PLAYER 2'}</span><span class="rd-pp-score" data-rd="p2-score">0</span></div>
          <div class="rd-pp-mid"><span>${L.combo} <b data-rd="p2-combo">0</b></span><span>${L.accShort} <b data-rd="p2-acc">100%</b></span><span class="rd-grade" data-rd="p2-grade">—</span></div>
          <div class="rd-hp-bar"><div class="rd-hp-fill" data-rd="p2-hp"></div></div>
          <div class="rd-pp-mid rd-counts" data-rd="p2-counts"></div>
        </div>
      </div>
    </div>
  `;

  const q = (name) => container.querySelector(`[data-rd="${name}"]`);
  const el = {
    root: q('root'),
    main: q('main'),
    stage: q('stage'),
    cv: q('cv'),
    songLabel: q('song-label'),
    prog: q('prog'),
    bestLabel: q('best-label'),
    pauseBtn: q('pause-btn'),
    songCards: q('song-cards'),
    speed: q('speed'),
    speedVal: q('speed-val'),
    menuBest: q('menu-best'),
    pauseInfo: q('pause-info'),
    resTitle: q('res-title'),
    resSub: q('res-sub'),
    resRecord: q('res-record'),
    resCols: q('res-cols'),
    touch: q('touch'),
    p1Panel: q('p1-panel'),
    p2Panel: q('p2-panel')
  };

  const vista = new Image();
  vista.src = new URL('./vista.webp', import.meta.url).href;
  const ctx = el.cv.getContext('2d', { alpha: false });
  if (!ctx) {
    container.textContent = 'Canvas 2D is not supported in this browser.';
    return { restart() {}, unmount() {} };
  }

  const overlays = {
    menu: q('ov-menu'),
    pause: q('ov-pause'),
    results: q('ov-results')
  };
  const startBtn = q('start-btn');
  const resumeBtn = q('resume-btn');
  const restartPBtn = q('restart-p-btn');
  const menuPBtn = q('menu-p-btn');
  const retryBtn = q('retry-btn');
  const nextBtn = q('next-btn');
  const menuRBtn = q('menu-r-btn');

  const storage = safeStorage();
  const bestCache = storage ? loadBest(storage) : {};

  /* ============================ STATE ============================ */
  let state = 'menu';
  let songIdx = 0;
  let diffKey = 'normal';
  let mode = 'duel';
  let speed = 480;
  let song = null;
  let chart = null;
  let musicEvents = [];
  let evIdx = 0;
  let duration = 0;
  let beatDur = 0.5;
  let timelineStart = 0;
  let pausedAt = 0;
  let pauseAccum = 0;
  let players = [];
  let sharedHp = 100;
  let parts = [];
  let pops = [];
  let rings = [];
  let shake = 0;
  let flashA = 0;
  let flashC = '#fff';
  let finished = false;
  let siteScore = -1;
  let siteStatus = '';
  let unmounted = false;
  let lastFrame = performance.now();
  let rafId = 0;
  const keys = {};
  const freqData = new Uint8Array(128);
  const textCache = new WeakMap();
  const sprCache = {};

  /* ============================ AUDIO ============================ */
  let AC = null;
  let busG = null;
  let musicG = null;
  let sfxG = null;
  let masterG = null;
  let analyser = null;
  let noiseBuf = null;
  let schedTimer = 0;
  let acOffset = null;

  function initAudio() {
    if (unmounted) return;
    if (AC) {
      if (AC.state === 'suspended') AC.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      AC = new AudioCtor();
      busG = AC.createGain();
      busG.gain.value = 1;
      analyser = AC.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      masterG = AC.createGain();
      masterG.gain.value = 0.9;
      busG.connect(analyser);
      analyser.connect(masterG);
      masterG.connect(AC.destination);
      musicG = AC.createGain();
      musicG.gain.value = 0.5;
      musicG.connect(busG);
      sfxG = AC.createGain();
      sfxG.gain.value = 0.5;
      sfxG.connect(busG);
      noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      schedTimer = setInterval(scheduler, 40);
      if (AC.state === 'suspended') AC.resume().catch(() => {});
    } catch {
      AC = null;
    }
  }

  function isMuted() {
    return Boolean(api.audio && api.audio.isMuted && api.audio.isMuted());
  }

  function syncMuteGain() {
    if (!AC || !masterG) return;
    const target = isMuted() ? 0.0001 : 0.9;
    masterG.gain.setTargetAtTime(target, AC.currentTime, 0.02);
  }

  function env(gain, t, attack, peak, dur) {
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  function osc(t, f0, f1, dur, type, vol, dest) {
    if (!AC || isMuted()) return;
    const o = AC.createOscillator();
    const g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    env(g, t, 0.005, vol, dur);
    o.connect(g);
    g.connect(dest || sfxG);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function nz(t, dur, vol, fc, type, dest) {
    if (!AC || isMuted()) return;
    const s = AC.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    const f = AC.createBiquadFilter();
    f.type = type || 'lowpass';
    f.frequency.value = fc;
    const g = AC.createGain();
    env(g, t, 0.003, vol, dur);
    s.connect(f);
    f.connect(g);
    g.connect(dest || sfxG);
    s.start(t);
    s.stop(t + dur + 0.03);
  }

  function blip(f0, f1, dur, type, vol, delay = 0) {
    if (!AC || isMuted()) return;
    osc(AC.currentTime + delay, f0, f1, dur, type, vol, sfxG);
  }

  const sfx = {
    perfect: () => blip(1300, 1700, 0.05, 'sine', 0.07),
    great: () => blip(950, 1150, 0.05, 'sine', 0.06),
    good: () => blip(620, 720, 0.05, 'triangle', 0.05),
    miss: () => {
      nz(AC ? AC.currentTime : 0, 0.14, 0.16, 500, 'lowpass', sfxG);
      blip(180, 90, 0.14, 'sawtooth', 0.08);
    },
    hold: () => blip(800, 1400, 0.1, 'sine', 0.07),
    milestone: () => [523, 659, 784, 1046].forEach((f, i) => blip(f, f, 0.16, 'triangle', 0.09, i * 0.04)),
    win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => blip(f, f, 0.3, 'triangle', 0.13, i * 0.11)),
    lose: () => [392, 330, 262, 196].forEach((f, i) => blip(f, f * 0.9, 0.35, 'sawtooth', 0.11, i * 0.16)),
    ui: () => blip(600, 800, 0.05, 'square', 0.06)
  };

  function playInst(ev, t) {
    if (!AC || isMuted()) return;
    switch (ev.i) {
      case 'kick':
        osc(t, 150, 45, 0.16, 'sine', 0.85, musicG);
        break;
      case 'snare':
        nz(t, 0.12, 0.4, 1900, 'bandpass', musicG);
        osc(t, 190, 120, 0.08, 'triangle', 0.2, musicG);
        break;
      case 'hat':
        nz(t, ev.o ? 0.11 : 0.035, 0.14, 8000, 'highpass', musicG);
        break;
      case 'bass': {
        const o = AC.createOscillator();
        const g = AC.createGain();
        const f = AC.createBiquadFilter();
        o.type = 'sawtooth';
        o.frequency.value = ev.f;
        f.type = 'lowpass';
        f.frequency.value = 520;
        env(g, t, 0.01, 0.3, ev.d);
        o.connect(f);
        f.connect(g);
        g.connect(musicG);
        o.start(t);
        o.stop(t + ev.d + 0.03);
        break;
      }
      case 'lead': {
        const o = AC.createOscillator();
        const g = AC.createGain();
        const f = AC.createBiquadFilter();
        o.type = 'square';
        o.frequency.value = ev.f;
        f.type = 'lowpass';
        f.frequency.value = 2600;
        env(g, t, 0.008, 0.16, ev.d);
        o.connect(f);
        f.connect(g);
        g.connect(musicG);
        o.start(t);
        o.stop(t + ev.d + 0.03);
        break;
      }
      case 'pad': {
        [1, 1.5, 2].forEach((m) => {
          const o = AC.createOscillator();
          const g = AC.createGain();
          o.type = 'triangle';
          o.frequency.value = ev.f * m;
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(0.05, t + 0.3);
          g.gain.exponentialRampToValueAtTime(0.0001, t + ev.d);
          o.connect(g);
          g.connect(musicG);
          o.start(t);
          o.stop(t + ev.d + 0.05);
        });
        break;
      }
      default:
        break;
    }
  }

  function scheduler() {
    if (!AC || AC.state !== 'running') return;
    syncMuteGain();
    if (state !== 'play') return;
    if (acOffset === null) acOffset = AC.currentTime - songTime();
    const ahead = AC.currentTime + 0.22;
    // Drop events that were missed while audio was suspended, then schedule ahead.
    while (evIdx < musicEvents.length && acOffset + musicEvents[evIdx].t < AC.currentTime - 0.12) evIdx++;
    while (evIdx < musicEvents.length && acOffset + musicEvents[evIdx].t < ahead) {
      const ev = musicEvents[evIdx];
      playInst(ev, acOffset + ev.t);
      evIdx++;
    }
  }

  /* ============================ TIMELINE ============================ */
  const nowPerf = () => performance.now() / 1000;

  function songTime() {
    const frozen = pausedAt || nowPerf();
    return frozen - timelineStart - pauseAccum;
  }

  function suspendAudio() {
    if (AC && AC.state === 'running') AC.suspend().catch(() => {});
  }

  function resumeAudio() {
    if (AC && AC.state === 'suspended') AC.resume().catch(() => {});
  }

  function stopAudio() {
    suspendAudio();
    acOffset = null;
  }

  function scheduleCountdown() {
    if (!AC) return;
    const fire = () => {
      if (unmounted || state !== 'play') return;
      const untilStart = -songTime();
      if (untilStart < -0.05 || untilStart > 3.3) return;
      for (let i = 0; i < 3; i++) {
        const delay = untilStart - (3 - i);
        if (delay >= 0) osc(AC.currentTime + delay, 700, 700, 0.08, 'square', 0.12, sfxG);
      }
      [523, 659, 784].forEach((f) =>
        osc(AC.currentTime + untilStart, f, f, 0.25, 'triangle', 0.13, sfxG)
      );
    };
    if (AC.state === 'running') fire();
    else AC.resume().then(fire).catch(() => {});
  }

  /* ============================ PLAYERS / JUDGING ============================ */
  function makePlayer(id, notes) {
    return {
      id,
      color: PCOL[id],
      color2: PCOL2[id],
      x0: id === 0 ? P1X : P2X,
      notes: notes.map((n) => ({ ...n, judged: false, holding: false })),
      score: 0,
      combo: 0,
      maxCombo: 0,
      hp: 100,
      counts: { perfect: 0, great: 0, good: 0, miss: 0 },
      holdBreaks: 0,
      laneFlash: [0, 0, 0, 0],
      laneHeld: [false, false, false, false],
      judge: null,
      comboPop: 0,
      ko: false
    };
  }

  const laneX = (p, lane) => p.x0 + lane * LANE_W + LANE_W / 2;
  const accOf = (p) => accuracyOf(p.counts);

  function heal(p, value) {
    if (mode === 'coop') sharedHp = clamp(sharedHp + value, 0, 100);
    else p.hp = clamp(p.hp + value, 0, 100);
  }

  function drain(p, value) {
    if (mode === 'coop') {
      sharedHp = clamp(sharedHp - value, 0, 100);
      if (sharedHp <= 0) finish('fail');
    } else {
      p.hp = clamp(p.hp - value, 0, 100);
      if (p.hp <= 0 && !p.ko) {
        p.ko = true;
        finish('ko', 1 - p.id);
      }
    }
  }

  function addPop(p, text, color, big) {
    pops.push({ x: p.x0 + FIELD_W / 2, y: HITY - 72, text, color, t: 0, life: big ? 1 : 0.7, big: Boolean(big) });
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      if (parts.length > 500) return;
      const angle = rand(0, TAU);
      const sp = rand(60, 300);
      parts.push({
        x,
        y,
        vx: Math.cos(angle) * sp,
        vy: Math.sin(angle) * sp - 60,
        t: 0,
        life: rand(0.3, 0.7),
        size: rand(2, 4),
        color
      });
    }
  }

  function judgeText(judge) {
    if (judge === 'perfect') return L.perfectJudge;
    if (judge === 'great') return L.greatJudge;
    if (judge === 'good') return L.goodJudge;
    return L.missJudge;
  }

  function applyJudge(p, note, judge) {
    // A knockout or a track end can happen mid-frame; nothing may score after
    // the results snapshot, otherwise the panels and the result cards disagree.
    if (finished) return;
    p.counts[judge]++;
    p.expression = { judge, at: performance.now() };
    if (judge === 'miss') {
      p.combo = 0;
      addPop(p, L.missJudge, '#ff4655');
      drain(p, DIFFS[diffKey].drain);
      shake = Math.max(shake, 5);
      sfx.miss();
      p.laneFlash[note.lane] = Math.max(p.laneFlash[note.lane], 0.5);
      return;
    }
    p.combo++;
    p.maxCombo = Math.max(p.maxCombo, p.combo);
    p.comboPop = 1;
    p.score += scoreFor(judge, diffKey, p.combo);
    heal(p, healFor(judge));
    p.judge = { text: judgeText(judge), color: JUDGE_COLOR[judge], t: 0 };
    addPop(p, judgeText(judge), JUDGE_COLOR[judge]);
    p.laneFlash[note.lane] = 1;
    const lx = laneX(p, note.lane);
    burst(lx, HITY, judge === 'perfect' ? '#ffd166' : p.color, judge === 'perfect' ? 16 : 10);
    rings.push({
      x: lx,
      y: HITY,
      r: 10,
      max: judge === 'perfect' ? 60 : 44,
      color: JUDGE_COLOR[judge],
      t: 0,
      life: 0.4
    });
    sfx[judge]();
    if (p.combo > 0 && p.combo % 50 === 0) {
      shake = Math.max(shake, 9);
      flashA = Math.max(flashA, 0.14);
      flashC = p.color;
      addPop(p, fill(L.comboPop, { n: p.combo }), p.color, true);
      sfx.milestone();
      burst(lx, HITY, p.color, 24);
    }
  }

  const JUDGE_COLOR = { perfect: '#ffd166', great: '#3dff9a', good: '#60a5fa', miss: '#ff4655' };

  function judgeLane(p, lane) {
    if (state !== 'play' || p.ko) return;
    const diff = DIFFS[diffKey];
    p.laneFlash[lane] = Math.max(p.laneFlash[lane], 0.6);
    let best = null;
    let bestDt = Infinity;
    for (const note of p.notes) {
      if (note.lane !== lane || note.judged || note.holding) continue;
      const dt = note.t - songTime();
      if (dt > diff.good || dt < -diff.miss) continue;
      if (Math.abs(dt) < Math.abs(bestDt)) {
        best = note;
        bestDt = dt;
      }
    }
    if (!best) return;
    const judge = judgeOffset(diffKey, bestDt);
    if (!judge) return;
    applyJudge(p, best, judge);
    if (best.type === 'hold') best.holding = true;
    else best.judged = true;
  }

  function completeHold(p, note) {
    note.holding = false;
    note.judged = true;
    p.score += holdBonus(diffKey);
    heal(p, 2);
    burst(laneX(p, note.lane), HITY, p.color, 14);
    rings.push({ x: laneX(p, note.lane), y: HITY, r: 10, max: 56, color: p.color, t: 0, life: 0.4 });
    addPop(p, L.holdOk, p.color);
    sfx.hold();
  }

  function breakHold(p, note) {
    note.holding = false;
    note.judged = true;
    p.holdBreaks++;
    p.combo = 0;
    drain(p, 4);
    addPop(p, L.holdBreak, JUDGE_COLOR.miss);
    sfx.miss();
    shake = Math.max(shake, 4);
  }

  function releaseLane(p, lane) {
    const t = songTime();
    for (const note of p.notes) {
      if (note.holding && note.lane === lane) {
        if (t >= note.t + note.dur - 0.1) completeHold(p, note);
        else breakHold(p, note);
      }
    }
  }

  function updateNotes() {
    const t = songTime();
    const diff = DIFFS[diffKey];
    for (const p of players) {
      if (finished) break;
      if (p.ko) continue;
      for (const note of p.notes) {
        if (finished) break;
        if (note.judged) continue;
        if (note.holding) {
          const code = (p.id === 0 ? P1CODES : P2CODES)[note.lane];
          if (!keys[code]) {
            if (t >= note.t + note.dur - 0.1) completeHold(p, note);
            else breakHold(p, note);
          } else if (t >= note.t + note.dur) {
            completeHold(p, note);
          }
          continue;
        }
        if (t > note.t + diff.miss) {
          note.judged = true;
          applyJudge(p, note, 'miss');
        }
      }
    }
  }

  /* ============================ RUN CONTROL ============================ */
  function trackLabel() {
    return song ? song.name[lang] + ' · ' + song.bpm + ' BPM · ' + DIFFS[diffKey].label[lang] + ' · ' + (mode === 'duel' ? L.duel : L.coop) : L.pickTrack;
  }

  function startRun() {
    if (unmounted) return;
    initAudio();
    song = SONGS[songIdx];
    chart = buildSong(song, diffKey);
    musicEvents = chart.music;
    evIdx = 0;
    duration = chart.duration;
    beatDur = chart.beat;
    players = [makePlayer(0, chart.notes), makePlayer(1, chart.notes)];
    sharedHp = 100;
    parts = [];
    pops = [];
    rings = [];
    shake = 0;
    flashA = 0;
    finished = false;
    timelineStart = nowPerf() + 3;
    pausedAt = 0;
    pauseAccum = 0;
    acOffset = null;
    siteScore = -1;
    resetPanels();
    el.songLabel.innerHTML = trackLabel();
    el.pauseInfo.textContent = trackLabel();
    setState('play');
    syncBestLabel();
    scheduleCountdown();
    syncSiteHud(true);
    fit();
  }

  function finish(kind, winner) {
    if (finished || state !== 'play') return;
    finished = true;
    const p1 = players[0];
    const p2 = players[1];
    let title;
    let sub;
    let cls = 'gold';

    if (mode === 'coop') {
      if (kind === 'fail') {
        title = L.fail;
        sub = L.failSub;
        cls = 'red';
        sfx.lose();
      } else {
        const acc = (accOf(p1) + accOf(p2)) / 2;
        const g = gradeOf(acc, p1.counts.miss === 0 && p2.counts.miss === 0);
        title = L.cleared;
        sub = fill(L.clearedSub, { g });
        sfx.win();
      }
    } else if (kind === 'ko') {
      title = L.ko;
      sub = fill(L.koSub, { n: winner + 1 });
      cls = winner === 0 ? 'gold' : 'red';
      sfx.win();
    } else {
      if (p1.score === p2.score) {
        title = L.draw;
        sub = L.drawSub;
      } else {
        const w = p1.score > p2.score ? 0 : 1;
        title = fill(L.win, { n: w + 1 });
        sub = L.winSub;
        cls = w === 0 ? 'gold' : 'red';
      }
      sfx.win();
    }

    el.resTitle.textContent = title;
    el.resTitle.className = 'rd-title rd-title-' + cls;
    el.resSub.textContent = sub;

    const top = Math.max(p1.score, p2.score);
    const key = bestKeyFor(song.id, diffKey, mode);
    const old = bestCache[key];
    let isRecord = false;
    if (!old || top > old.score) {
      const topAcc = Math.max(accOf(p1), accOf(p2));
      bestCache[key] = { score: top, grade: gradeOf(topAcc, false), acc: topAcc };
      if (storage) saveBest(storage, bestCache);
      isRecord = true;
    }
    el.resRecord.classList.toggle('rd-hidden', !isRecord);
    el.resCols.innerHTML = players.map(resCol).join('');
    if (top > 0) {
      try {
        api.submitScore(top);
      } catch {
        /* score storage is optional */
      }
    }
    setState('results');
    syncBestLabel();
    renderSongCards();
    syncSiteHud(true);
  }

  function resCol(p) {
    const acc = accOf(p);
    const fc = p.counts.miss === 0 && p.holdBreaks === 0;
    const grade = gradeOf(acc, fc);
    const gradeClass = grade === 'SS' || grade === 'S' ? ' rd-grade-s' : grade === 'D' ? ' rd-grade-d' : '';
    const ko = p.ko ? L.playerKo : '';
    return `<div class="rd-res-col rd-res-col-${p.id + 1}">
      <div class="rd-who">${fill(L.player, { n: p.id + 1 })}${ko}</div>
      <div class="rd-res-grade${gradeClass}">${grade}</div>
      ${fc ? '<div class="rd-fc">★ FULL COMBO ★</div>' : ''}
      <div class="rd-res-stats">
        <div><span>${L.score}</span><b>${fmt(p.score)}</b></div>
        <div><span>${L.accuracy}</span><b>${acc.toFixed(1)}%</b></div>
        <div><span>${L.maxCombo}</span><b>${p.maxCombo}</b></div>
        <div><span class="rd-c-perfect">${L.perfect}</span><b>${p.counts.perfect}</b></div>
        <div><span class="rd-c-great">${L.great}</span><b>${p.counts.great}</b></div>
        <div><span class="rd-c-good">${L.good}</span><b>${p.counts.good}</b></div>
        <div><span class="rd-c-miss">${L.miss}</span><b>${p.counts.miss}</b></div>
      </div>
    </div>`;
  }

  function toMenu() {
    setState('menu');
    players = [];
    sharedHp = 100;
    song = null;
    chart = null;
    duration = 0;
    parts = [];
    pops = [];
    rings = [];
    el.songLabel.textContent = L.pickTrack;
    el.prog.style.width = '0%';
    resetPanels();
    renderSongCards();
    syncBestLabel();
    syncSiteHud(true);
  }

  function syncBestLabel() {
    const key = bestKeyFor(SONGS[songIdx].id, diffKey, mode);
    const best = bestCache[key];
    el.bestLabel.textContent = best ? fmt(best.score) : '—';
    const menuBest = bestCache[bestKeyFor(SONGS[songIdx].id, diffKey, mode)];
    el.menuBest.textContent = menuBest ? fmt(menuBest.score) + ' · ' + menuBest.grade : L.noRecord;
  }

  /* ============================ UPDATE ============================ */
  function update(dt) {
    const t = songTime();
    if (t > duration + 0.8) {
      finish('songend');
      return;
    }
    updateNotes();
    if (finished) return;
    for (const p of players) {
      for (let lane = 0; lane < 4; lane++) {
        p.laneFlash[lane] = Math.max(0, p.laneFlash[lane] - dt * 4);
        p.laneHeld[lane] = Boolean(keys[(p.id === 0 ? P1CODES : P2CODES)[lane]]);
      }
      p.comboPop = Math.max(0, p.comboPop - dt * 3);
      if (p.judge) {
        p.judge.t += dt;
        if (p.judge.t > 0.6) p.judge = null;
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i];
      q.t += dt;
      if (q.t >= q.life) {
        parts.splice(i, 1);
        continue;
      }
      q.vx *= Math.pow(0.9, dt * 60);
      q.vy = q.vy * Math.pow(0.9, dt * 60) + 200 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    for (let i = pops.length - 1; i >= 0; i--) {
      const q = pops[i];
      q.t += dt;
      q.y -= 30 * dt;
      if (q.t >= q.life) pops.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const q = rings[i];
      q.t += dt;
      if (q.t >= q.life) rings.splice(i, 1);
    }
    shake = Math.max(0, shake - dt * 30);
    flashA = Math.max(0, flashA - dt * 2);
  }

  /* ============================ SPRITES / BACKGROUND ============================ */
  function dot(color, radius) {
    const key = 'd' + color + radius;
    if (sprCache[key]) return sprCache[key];
    const size = Math.ceil(radius * 4);
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.3, hexA(color, 1));
    gr.addColorStop(0.6, hexA(color, 0.4));
    gr.addColorStop(1, hexA(color, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    sprCache[key] = c;
    return c;
  }

  function noteSpr(color) {
    const key = 'n' + color;
    if (sprCache[key]) return sprCache[key];
    const w = LANE_W - 14;
    const h = 26;
    const c = document.createElement('canvas');
    c.width = w + 16;
    c.height = h + 16;
    const g = c.getContext('2d');
    g.drawImage(dot(color, 14), -6, -6, w + 28, h + 28);
    const gr = g.createLinearGradient(0, 8, 0, 8 + h);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.5, color);
    gr.addColorStop(1, hexA(color, 0.85));
    g.fillStyle = gr;
    rr(g, 8, 8, w, h, 9);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.8)';
    g.lineWidth = 1.5;
    rr(g, 8, 8, w, h, 9);
    g.stroke();
    sprCache[key] = c;
    return c;
  }

  let neb = null;
  let vig = null;

  function makeBg() {
    neb = document.createElement('canvas');
    neb.width = W;
    neb.height = H;
    const g = neb.getContext('2d');
    g.fillStyle = '#080414';
    g.fillRect(0, 0, W, H);
    const blob = (x, y, r, color, alpha) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, hexA(color, alpha));
      gr.addColorStop(1, hexA(color, 0));
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    };
    blob(W * 0.18, H * 0.1, 460, '#b44bff', 0.13);
    blob(W * 0.85, H * 0.2, 420, '#ff2e88', 0.1);
    blob(W * 0.5, H * 0.95, 500, '#22d3ee', 0.08);
    blob(CX, H * 0.4, 340, '#3d2d72', 0.2);

    vig = document.createElement('canvas');
    vig.width = W;
    vig.height = H;
    const v = vig.getContext('2d');
    const gr = v.createRadialGradient(CX, H / 2, H * 0.35, CX, H / 2, H * 0.85);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(3,0,14,.55)');
    v.fillStyle = gr;
    v.fillRect(0, 0, W, H);
  }

  /* ============================ RENDER ============================ */
  function drawField(p, t, beatPhase) {
    const pulse = Math.max(0, 1 - beatPhase * 2.2);
    const px = speed;
    ctx.save();
    ctx.fillStyle = '#07061bc9';
    ctx.fillRect(p.x0, 0, FIELD_W, H);
    for (let lane = 0; lane < 4; lane++) {
      const x = p.x0 + lane * LANE_W;
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, hexA(p.color, 0.02));
      gr.addColorStop(1, hexA(p.color, 0.09));
      ctx.fillStyle = gr;
      ctx.fillRect(x, 0, LANE_W, H);
      if (p.laneHeld[lane]) {
        ctx.fillStyle = hexA(p.color, 0.1);
        ctx.fillRect(x, 0, LANE_W, H);
      }
      ctx.strokeStyle = hexA(p.color, 0.18);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    ctx.strokeStyle = hexA(p.color, 0.18);
    ctx.beginPath();
    ctx.moveTo(p.x0 + FIELD_W, 0);
    ctx.lineTo(p.x0 + FIELD_W, H);
    ctx.stroke();

    ctx.strokeStyle = hexA(p.color, 0.07);
    for (let b = Math.floor(t / beatDur); b < Math.floor(t / beatDur) + 8; b++) {
      const y = HITY - (b * beatDur - t) * px;
      if (y > 0 && y < H) {
        ctx.beginPath();
        ctx.moveTo(p.x0, y);
        ctx.lineTo(p.x0 + FIELD_W, y);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = hexA(p.color, 0.5 + pulse * 0.4);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x0, HITY);
    ctx.lineTo(p.x0 + FIELD_W, HITY);
    ctx.stroke();

    ctx.globalCompositeOperation = 'lighter';
    for (const note of p.notes) {
      if (note.judged && !note.holding) continue;
      const x = laneX(p, note.lane);
      if (note.type === 'hold') {
        const headY = note.holding ? HITY : HITY - (note.t - t) * px;
        const tailY = HITY - (note.t + note.dur - t) * px;
        if (headY < -60 && tailY < -60) continue;
        if (tailY > H + 60) continue;
        const top = Math.max(-20, tailY);
        const bottom = Math.min(H + 20, headY);
        const gr = ctx.createLinearGradient(0, top, 0, bottom);
        gr.addColorStop(0, hexA(p.color, 0.25));
        gr.addColorStop(1, hexA(p.color, note.holding ? 0.7 : 0.45));
        ctx.fillStyle = gr;
        rr(ctx, x - 14, top, 28, bottom - top, 8);
        ctx.fill();
        if (note.holding) {
          ctx.fillStyle = hexA('#ffffff', 0.5 + Math.sin(performance.now() / 60) * 0.2);
          rr(ctx, x - 14, HITY - 8, 28, 16, 6);
          ctx.fill();
        }
        ctx.drawImage(noteSpr(p.color), x - (LANE_W - 14) / 2 - 8, headY - 13 - 8);
        ctx.fillStyle = hexA(p.color2, 0.9);
        rr(ctx, x - 16, tailY - 5, 32, 10, 5);
        ctx.fill();
      } else {
        const y = HITY - (note.t - t) * px;
        if (y < -40 || y > H + 40) continue;
        ctx.drawImage(noteSpr(p.color), x - (LANE_W - 14) / 2 - 8, y - 13 - 8);
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    for (let lane = 0; lane < 4; lane++) {
      const x = laneX(p, lane);
      const flash = p.laneFlash[lane];
      const scale = 1 + pulse * 0.08 + flash * 0.25;
      ctx.save();
      ctx.translate(x, HITY);
      ctx.scale(scale, scale);
      ctx.strokeStyle = hexA(p.color, 0.5 + flash * 0.5);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = hexA(p.color, 0.08 + flash * 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, TAU);
      ctx.fill();
      if (flash > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = flash;
        ctx.drawImage(dot(p.color, 16), -32, -32, 64, 64);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
      ctx.fillStyle = hexA(p.color, 0.6 + flash * 0.4);
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((p.id === 0 ? P1LABEL : P2LABEL)[lane], x, HITY + 42);
    }

    if (p.combo > 1) {
      const scale = 1 + p.comboPop * 0.3;
      ctx.save();
      ctx.translate(p.x0 + FIELD_W / 2, HITY - 150);
      ctx.scale(scale, scale);
      ctx.font = '700 46px "Russo One", system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = hexA(p.color, 0.9);
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 20;
      ctx.fillText(p.combo, 0, 0);
      ctx.shadowBlur = 0;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillStyle = hexA(p.color, 0.6);
      ctx.fillText(L.combo, 0, 30);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawCenter(t, beatPhase) {
    if (analyser) analyser.getByteFrequencyData(freqData);
    const pulse = Math.max(0, 1 - beatPhase * 2.2);
    const cx = CX;
    const cy = 280;
    const R = 120;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const bars = 64;
    for (let i = 0; i < bars; i++) {
      const value = analyser ? freqData[i + 2] / 255 : 0;
      const idle = 0.12 + 0.08 * Math.sin(performance.now() / 400 + i * 0.3);
      const amp = Math.max(value, idle);
      const angle = (i / bars) * TAU - Math.PI / 2;
      const r0 = R + 6;
      const r1 = R + 6 + amp * 90;
      const color = i < bars / 2 ? PCOL[0] : PCOL[1];
      ctx.strokeStyle = hexA(color, 0.3 + amp * 0.6);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
      ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = hexA('#b44bff', 0.4 + pulse * 0.4);
    ctx.lineWidth = 2 + pulse * 3;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = hexA('#b44bff', 0.06 + pulse * 0.1);
    ctx.beginPath();
    ctx.arc(cx, cy, R * (0.9 + pulse * 0.08), 0, TAU);
    ctx.fill();
    ctx.restore();

    singer(ctx, cx - 163, cy + 70, 1, pulse, players[0]);
    singer(ctx, cx + 163, cy + 70, -1, pulse, players[1]);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (state === 'play' && t < 0) {
      const n = Math.ceil(-t);
      ctx.font = '700 90px "Russo One", system-ui';
      ctx.fillStyle = '#fff';
      ctx.shadowColor = '#b44bff';
      ctx.shadowBlur = 30;
      ctx.fillText(n > 0 ? n : 'GO!', cx, cy);
      ctx.shadowBlur = 0;
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillStyle = hexA('#8f86b8', 0.9);
      ctx.fillText(L.getReady, cx, cy + 70);
    } else {
      ctx.font = '700 26px "Russo One", system-ui';
      ctx.fillStyle = mode === 'duel' ? '#b44bff' : '#3dff9a';
      ctx.fillText(mode === 'duel' ? 'VS' : 'CO-OP', cx, cy - 10);
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillStyle = hexA('#8f86b8', 0.9);
      ctx.fillText(mode === 'duel' ? L.duelCenter : L.coopCenter, cx, cy + 18);
    }

    const bw = 380;
    const bx = cx - bw / 2;
    const by = 470;
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    rr(ctx, bx, by, bw, 18, 9);
    ctx.fill();
    if (mode === 'duel' && players.length) {
      const p1 = players[0];
      const p2 = players[1];
      const total = p1.hp + p2.hp;
      const frac = total > 0 ? p1.hp / total : 0.5;
      ctx.save();
      rr(ctx, bx, by, bw, 18, 9);
      ctx.clip();
      ctx.fillStyle = hexA(PCOL[0], 0.8);
      ctx.fillRect(bx, by, bw * frac, 18);
      ctx.fillStyle = hexA(PCOL[1], 0.8);
      ctx.fillRect(bx + bw * frac, by, bw * (1 - frac), 18);
      ctx.fillStyle = '#fff';
      ctx.fillRect(bx + bw * frac - 2, by, 4, 18);
      ctx.restore();
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = PCOL[0];
      ctx.textAlign = 'left';
      ctx.fillText('P1', bx, by - 8);
      ctx.fillStyle = PCOL[1];
      ctx.textAlign = 'right';
      ctx.fillText('P2', bx + bw, by - 8);
    } else if (players.length) {
      ctx.save();
      rr(ctx, bx, by, bw, 18, 9);
      ctx.clip();
      ctx.fillStyle = hexA('#3dff9a', 0.8);
      ctx.fillRect(bx, by, (bw * sharedHp) / 100, 18);
      ctx.restore();
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#3dff9a';
      ctx.textAlign = 'center';
      ctx.fillText(fill(L.sharedHp, { v: Math.round(sharedHp) }), cx, by - 8);
    }
    ctx.strokeStyle = hexA('#3d2d72', 0.8);
    ctx.lineWidth = 1;
    rr(ctx, bx, by, bw, 18, 9);
    ctx.stroke();
  }

  function render() {
    if (!neb) return;
    const shx = shake > 0 ? rand(-shake, shake) : 0;
    const shy = shake > 0 ? rand(-shake, shake) : 0;
    ctx.setTransform(SX, 0, 0, SY, shx * SX, shy * SY);
    ctx.drawImage(neb, -30, -30, W + 60, H + 60);
    if (vista.naturalWidth) {
      ctx.save();
      ctx.globalAlpha = 0.46;
      ctx.drawImage(vista, 0, 0, W, H);
      ctx.restore();
    }
    const t = state === 'play' || state === 'pause' || state === 'results' ? songTime() : 0;
    const beatPhase = t >= 0 ? (t / beatDur) % 1 : 0;
    if (state === 'play' && t >= 0) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - beatPhase * 2.2) * 0.05;
      ctx.fillStyle = song ? song.color : '#b44bff';
      ctx.fillRect(-30, -30, W + 60, H + 60);
      ctx.restore();
    }
    if (players.length) {
      drawField(players[0], t, beatPhase);
      drawField(players[1], t, beatPhase);
    }
    drawCenter(t, beatPhase);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const q of rings) {
      const k = q.t / q.life;
      ctx.globalAlpha = (1 - k) * 0.8;
      ctx.strokeStyle = q.color;
      ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.max * k, 0, TAU);
      ctx.stroke();
    }
    for (const q of parts) {
      ctx.globalAlpha = Math.max(0, 1 - q.t / q.life);
      const s = q.size * 4;
      ctx.drawImage(dot(q.color, q.size), q.x - s / 2, q.y - s / 2, s, s);
    }
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const q of pops) {
      const k = q.t / q.life;
      ctx.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      ctx.font = '700 ' + (q.big ? 26 : 18) + 'px "Russo One", system-ui';
      ctx.strokeStyle = 'rgba(5,3,14,.8)';
      ctx.lineWidth = 4;
      ctx.strokeText(q.text, q.x, q.y);
      ctx.fillStyle = q.color;
      ctx.fillText(q.text, q.x, q.y);
    }
    ctx.globalAlpha = 1;
    if (flashA > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.5, flashA);
      ctx.fillStyle = flashC;
      ctx.fillRect(-30, -30, W + 60, H + 60);
      ctx.restore();
    }
    if (vig) ctx.drawImage(vig, -30, -30, W + 60, H + 60);
  }

  /* ============================ HUD ============================ */
  function setText(node, value) {
    if (!node) return;
    if (textCache.get(node) === value) return;
    textCache.set(node, value);
    node.textContent = value;
  }

  function resetPanels() {
    for (const n of [1, 2]) {
      setText(q('p' + n + '-score'), '0');
      setText(q('p' + n + '-combo'), '0');
      setText(q('p' + n + '-acc'), '100%');
      setText(q('p' + n + '-grade'), '—');
      q('p' + n + '-hp').style.width = '100%';
      q('p' + n + '-counts').innerHTML = '';
      q('p' + n + '-panel').classList.remove('rd-ko');
    }
  }

  function hudSync() {
    if (state === 'play' || state === 'pause' || state === 'results') {
      el.prog.style.width = clamp((songTime() / duration) * 100, 0, 100) + '%';
    }
    if (!players.length) return;
    for (const p of players) {
      const n = p.id + 1;
      const acc = accOf(p);
      const fc = p.counts.miss === 0 && p.holdBreaks === 0;
      setText(q('p' + n + '-score'), fmt(p.score));
      setText(q('p' + n + '-combo'), String(p.combo));
      setText(q('p' + n + '-acc'), acc.toFixed(1) + '%');
      const grade = gradeOf(acc, fc);
      const gradeNode = q('p' + n + '-grade');
      setText(gradeNode, grade);
      gradeNode.style.color =
        grade === 'SS' || grade === 'S'
          ? 'var(--rd-gold)'
          : grade === 'D'
            ? 'var(--rd-red)'
            : grade === 'A'
              ? 'var(--rd-grn)'
              : 'var(--rd-txt)';
      q('p' + n + '-hp').style.width = (mode === 'coop' ? sharedHp : p.hp) + '%';
      q('p' + n + '-panel').classList.toggle('rd-ko', p.ko || (mode === 'coop' && sharedHp <= 0));
      const c = p.counts;
      const html = `<span class="rd-c-perfect">◆${c.perfect}</span> <span class="rd-c-great">◆${c.great}</span> <span class="rd-c-good">◆${c.good}</span> <span class="rd-c-miss">✕${c.miss}</span>`;
      const countsNode = q('p' + n + '-counts');
      if (textCache.get(countsNode) !== html) {
        textCache.set(countsNode, html);
        countsNode.innerHTML = html;
      }
    }
    syncSiteHud(false);
  }

  function syncSiteHud(force) {
    const top = players.length ? Math.round(Math.max(players[0].score, players[1].score)) : 0;
    if (force || top !== siteScore) {
      siteScore = top;
      api.setHud({ scoreLabel: L.scoreLabel, scoreValue: fmt(top) });
    }
    const status =
      state === 'play'
        ? trackLabel()
        : state === 'pause'
          ? L.statusPause
          : state === 'results'
            ? L.statusResults
            : L.statusMenu;
    if (force || status !== siteStatus) {
      siteStatus = status;
      api.setHud({ statusText: status });
    }
  }

  /* ============================ UI ============================ */
  function uiClick() {
    initAudio();
    sfx.ui();
  }

  function renderSongCards() {
    el.songCards.innerHTML = '';
    SONGS.forEach((s, i) => {
      const best = bestCache[bestKeyFor(s.id, diffKey, mode)];
      const len = Math.round(durationOf(s));
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'rd-song-card' + (i === songIdx ? ' rd-sel' : '');
      button.style.setProperty('--rd-sc', s.color);
      button.innerHTML = `<span class="rd-song-num">${i + 1}</span><div class="rd-song-name">${s.name[lang]}</div>
        <div class="rd-meta"><span>${s.bpm} BPM</span><span>${pad2(Math.floor(len / 60))}:${pad2(len % 60)}</span></div>
        <div class="rd-meta"><span>${s.desc[lang]}</span></div>
        <div class="rd-song-best">${best ? '★ ' + fmt(best.score) + ' · ' + best.grade : L.noRecord}</div>`;
      button.addEventListener('click', () => {
        songIdx = i;
        uiClick();
        renderSongCards();
        syncBestLabel();
        button.blur();
      });
      el.songCards.appendChild(button);
    });
  }

  function durationOf(s) {
    return (s.bars * 4 * 60) / s.bpm;
  }

  function setState(next) {
    const prev = state;
    if (next === 'pause' && prev === 'play') {
      pausedAt = nowPerf();
      suspendAudio();
    } else if (next === 'play' && prev === 'pause') {
      if (pausedAt) {
        pauseAccum += nowPerf() - pausedAt;
        pausedAt = 0;
      }
      resumeAudio();
    } else if (next === 'menu') {
      stopAudio();
    }
    state = next;
    for (const key of Object.keys(overlays)) {
      overlays[key].classList.toggle('rd-hidden', key !== next);
    }
    el.pauseBtn.disabled = !(next === 'play' || next === 'pause');
    el.pauseBtn.textContent = (next === 'pause' ? '▶ ' : '⏸ ') + (next === 'pause' ? L.resume : L.pause);
    if (next === 'pause') el.pauseInfo.textContent = trackLabel();
    syncSiteHud(true);
  }

  function togglePause() {
    if (state === 'play') setState('pause');
    else if (state === 'pause') setState('play');
  }

  /* ============================ INPUT ============================ */
  function laneFromCode(code) {
    let i = P1CODES.indexOf(code);
    if (i >= 0) return { p: 0, l: i };
    i = P2CODES.indexOf(code);
    if (i >= 0) return { p: 1, l: i };
    return null;
  }

  function onKeyDown(e) {
    if (unmounted || isInputFocused(e)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (PREVENT.includes(e.code)) e.preventDefault();
    keys[e.code] = true;
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (state === 'play' || state === 'pause') togglePause();
      return;
    }
    if (state === 'menu' && (e.code === 'Enter' || e.code === 'Space')) {
      startRun();
      return;
    }
    if (state === 'results' && e.code === 'KeyR') {
      startRun();
      return;
    }
    if (state === 'pause' && e.code === 'Enter') {
      setState('play');
      return;
    }
    if (state === 'play') {
      const hit = laneFromCode(e.code);
      if (hit) judgeLane(players[hit.p], hit.l);
    }
  }

  function onKeyUp(e) {
    if (unmounted) return;
    keys[e.code] = false;
    if (state === 'play' && !isInputFocused(e)) {
      const hit = laneFromCode(e.code);
      if (hit) releaseLane(players[hit.p], hit.l);
    }
  }

  function onBlur() {
    if (state === 'play') setState('pause');
    for (const code of Object.keys(keys)) keys[code] = false;
  }

  function onVisibility() {
    if (document.hidden && state === 'play') setState('pause');
  }

  function onTouchDown(e) {
    const button = e.target.closest('button[data-code]');
    if (!button) return;
    e.preventDefault();
    const code = button.dataset.code;
    keys[code] = true;
    if (button.setPointerCapture) {
      try {
        button.setPointerCapture(e.pointerId);
      } catch {
        /* pointer may already be gone */
      }
    }
    const hit = laneFromCode(code);
    if (hit && state === 'play') judgeLane(players[hit.p], hit.l);
  }

  function onTouchUp(e) {
    const button = e.target.closest('button[data-code]');
    if (!button) return;
    const code = button.dataset.code;
    keys[code] = false;
    const hit = laneFromCode(code);
    if (hit && state === 'play') releaseLane(players[hit.p], hit.l);
  }

  function onTouchCancel() {
    for (const code of Object.keys(keys)) keys[code] = false;
  }

  function onSpeedInput() {
    speed = Number(el.speed.value) || 480;
    el.speedVal.textContent = String(speed);
  }

  function onRootPointerDown() {
    initAudio();
  }

  /* ============================ SIZE / LOOP ============================ */
  let SX = 1;
  let SY = 1;

  function fit() {
    const rect = el.main.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scale = Math.max(0.1, Math.min(rect.width / W, rect.height / H));
    el.stage.style.width = Math.floor(W * scale) + 'px';
    el.stage.style.height = Math.floor(H * scale) + 'px';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.cv.width = Math.max(2, Math.floor(W * scale * dpr));
    el.cv.height = Math.max(2, Math.floor(H * scale * dpr));
    SX = el.cv.width / W;
    SY = el.cv.height / H;
  }

  function frame(now) {
    if (unmounted) return;
    rafId = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (state === 'play') update(dt);
    render();
    hudSync();
  }

  /* ============================ WIRING ============================ */
  startBtn.addEventListener('click', () => {
    uiClick();
    startRun();
  });
  resumeBtn.addEventListener('click', () => {
    uiClick();
    setState('play');
    resumeAudio();
  });
  restartPBtn.addEventListener('click', () => {
    uiClick();
    startRun();
  });
  menuPBtn.addEventListener('click', () => {
    uiClick();
    toMenu();
  });
  retryBtn.addEventListener('click', () => {
    uiClick();
    startRun();
  });
  nextBtn.addEventListener('click', () => {
    uiClick();
    songIdx = (songIdx + 1) % SONGS.length;
    startRun();
  });
  menuRBtn.addEventListener('click', () => {
    uiClick();
    toMenu();
  });
  el.pauseBtn.addEventListener('click', () => {
    uiClick();
    togglePause();
  });
  el.speed.addEventListener('input', onSpeedInput);
  container.querySelectorAll('[data-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      mode = button.dataset.mode;
      container.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('rd-sel', b === button));
      uiClick();
      renderSongCards();
      syncBestLabel();
      button.blur();
    });
  });
  container.querySelectorAll('[data-diff]').forEach((button) => {
    button.addEventListener('click', () => {
      diffKey = button.dataset.diff;
      container.querySelectorAll('[data-diff]').forEach((b) => b.classList.toggle('rd-sel', b === button));
      uiClick();
      renderSongCards();
      syncBestLabel();
      button.blur();
    });
  });
  el.touch.addEventListener('pointerdown', onTouchDown);
  el.touch.addEventListener('pointerup', onTouchUp);
  el.touch.addEventListener('pointercancel', onTouchCancel);
  el.touch.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('resize', fit);
  document.addEventListener('visibilitychange', onVisibility);
  el.root.addEventListener('pointerdown', onRootPointerDown, { once: true });
  const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
  if (ro) ro.observe(el.main);

  /* ============================ INIT ============================ */
  makeBg();
  renderSongCards();
  syncBestLabel();
  setState('menu');
  resetPanels();
  api.setHud({ scoreLabel: L.scoreLabel, scoreValue: '0', statusText: L.statusMenu });
  fit();
  rafId = requestAnimationFrame(frame);
  requestAnimationFrame(fit);

  return {
    restart() {
      startRun();
    },
    unmount() {
      unmounted = true;
      cancelAnimationFrame(rafId);
      clearInterval(schedTimer);
      if (ro) ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', fit);
      document.removeEventListener('visibilitychange', onVisibility);
      el.touch.removeEventListener('pointerdown', onTouchDown);
      el.touch.removeEventListener('pointerup', onTouchUp);
      el.touch.removeEventListener('pointercancel', onTouchCancel);
      if (AC) {
        try {
          AC.close();
        } catch {
          /* already closed */
        }
        AC = null;
      }
    }
  };
}
