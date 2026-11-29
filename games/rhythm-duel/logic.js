/**
 * Pure rules and content for Rhythm Duel.
 * No DOM, no timers: everything here can run under `node --test`.
 */

export const SONGS = [
  {
    id: 'pulse',
    bpm: 120,
    bars: 32,
    seed: 11,
    prog: [110, 87.31, 130.81, 98],
    color: '#22d3ee',
    name: { ru: 'НЕОНОВЫЙ ПУЛЬС', en: 'NEON PULSE' },
    desc: { ru: 'синтвейв-разогрев', en: 'synthwave warm-up' }
  },
  {
    id: 'acid',
    bpm: 140,
    bars: 32,
    seed: 23,
    prog: [110, 130.81, 98, 87.31],
    color: '#3dff9a',
    name: { ru: 'КИСЛОТНЫЙ ДОЖДЬ', en: 'ACID RAIN' },
    desc: { ru: 'кислотный грув', en: 'acid groove' }
  },
  {
    id: 'hyper',
    bpm: 160,
    bars: 32,
    seed: 37,
    prog: [98, 110, 130.81, 87.31],
    color: '#ff2e88',
    name: { ru: 'ГИПЕРПРОСТРАНСТВО', en: 'HYPERSPACE' },
    desc: { ru: 'скоростной шторм', en: 'speed storm' }
  },
  {
    id: 'void',
    bpm: 180,
    bars: 36,
    seed: 51,
    prog: [110, 98, 87.31, 130.81],
    color: '#b44bff',
    name: { ru: 'СЕРДЦЕ БЕЗДНЫ', en: 'HEART OF THE ABYSS' },
    desc: { ru: 'финальный босс', en: 'final boss' }
  }
];

export const DIFFS = {
  easy: {
    label: { ru: 'ЛЁГКО', en: 'EASY' },
    density: 0.5,
    grid: 4,
    perf: 0.055,
    great: 0.105,
    good: 0.155,
    miss: 0.19,
    mult: 0.8,
    drain: 5,
    seedOffset: 1
  },
  normal: {
    label: { ru: 'НОРМА', en: 'NORMAL' },
    density: 0.85,
    grid: 8,
    perf: 0.045,
    great: 0.09,
    good: 0.135,
    miss: 0.17,
    mult: 1,
    drain: 7,
    seedOffset: 2
  },
  expert: {
    label: { ru: 'ЭКСПЕРТ', en: 'EXPERT' },
    density: 1.15,
    grid: 16,
    perf: 0.04,
    great: 0.08,
    good: 0.12,
    miss: 0.15,
    mult: 1.3,
    drain: 9,
    seedOffset: 3
  }
};

export const MODES = ['duel', 'coop'];

const BASE_SCORE = { perfect: 300, great: 200, good: 100 };
const HEAL = { perfect: 2, great: 1.5, good: 0.6 };
const BEST_KEY = 'rd_best_v1';

export function mulberry32(seed) {
  let a = seed | 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Musical energy for a bar: intro, build, drop, breakdown, finale. */
export function intensity(bar, total) {
  if (bar < 1) return 0.2;
  if (bar < 2) return 0.32;
  const phase = bar / total;
  if (phase < 0.25) return 0.6;
  if (phase < 0.5) return 0.95;
  if (phase < 0.62) return 0.42;
  if (phase < 0.95) return 1;
  return 0.35;
}

export function durationOf(song) {
  return (song.bars * 4 * 60) / song.bpm;
}

export function buildSong(song, diffKey) {
  const diff = DIFFS[diffKey];
  if (!diff) throw new Error('Unknown difficulty: ' + diffKey);

  const rnd = mulberry32(song.seed * 97 + diff.seedOffset);
  // Every random draw must use the seeded generator, otherwise the same
  // track would generate a different chart on every run.
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));

  const beat = 60 / song.bpm;
  const bar = beat * 4;
  const duration = song.bars * bar;
  const music = [];
  const notes = [];

  for (let b = 0; b < song.bars; b++) {
    const it = intensity(b, song.bars);
    const root = song.prog[b % 4];
    const t0 = b * bar;

    if (it > 0.3) music.push({ t: t0, i: 'pad', f: root, d: bar * 0.95 });
    for (let bt = 0; bt < 4; bt++) {
      const t = t0 + bt * beat;
      if (it > 0.3) music.push({ t, i: 'kick' });
      if (it > 0.45 && (bt === 1 || bt === 3)) music.push({ t, i: 'snare' });
      if (it > 0.45) {
        music.push({ t, i: 'hat', o: false });
        music.push({ t: t + beat / 2, i: 'hat', o: true });
      }
      if (it > 0.35) {
        music.push({ t, i: 'bass', f: root / 2, d: beat * 0.45 });
        music.push({ t: t + beat / 2, i: 'bass', f: root, d: beat * 0.4 });
      }
      if (it > 0.7) {
        const tones = [2, 2.5, 3, 4];
        for (let q = 0; q < 4; q++) {
          music.push({ t: t + (q * beat) / 4, i: 'lead', f: root * tones[(bt * 4 + q) % 4], d: beat * 0.22 });
        }
      }
    }
  }
  music.sort((a, b) => a.t - b.t);

  const busy = [0, 0, 0, 0];
  let prev = ri(0, 3);
  const steps = diff.grid;

  for (let b = 1; b < song.bars - 1; b++) {
    const it = intensity(b, song.bars);
    const t0 = b * bar;
    for (let st = 0; st < steps; st++) {
      const t = t0 + st * (bar / steps);
      const strong = st % (steps / 4) === 0;
      let prob = it * diff.density * (strong ? 1 : 0.55);
      if (diffKey === 'easy' && !strong) prob = 0;
      if (rnd() >= prob) continue;

      let lane = Math.max(0, Math.min(3, prev + (rnd() < 0.5 ? -1 : 1) * (rnd() < 0.7 ? 1 : 2)));
      if (rnd() < 0.2) lane = ri(0, 3);
      if (busy[lane] > t) lane = (lane + 1) % 4;
      if (busy[lane] > t) continue;

      const isHold = strong && it < 0.55 && rnd() < 0.28;
      if (isHold) {
        const holdDur = beat * (rnd() < 0.5 ? 1 : 2);
        notes.push({ t, lane, type: 'hold', dur: holdDur });
        busy[lane] = t + holdDur + beat * 0.3;
      } else {
        notes.push({ t, lane, type: 'tap' });
        busy[lane] = t + beat * 0.22;
        if (diffKey !== 'easy' && strong && rnd() < 0.13) {
          const lane2 = (lane + ri(1, 3)) % 4;
          if (busy[lane2] <= t) {
            notes.push({ t, lane: lane2, type: 'tap' });
            busy[lane2] = t + beat * 0.22;
          }
        }
      }
      prev = lane;
    }
  }
  notes.sort((a, b) => a.t - b.t);
  return { bpm: song.bpm, duration, beat, notes, music };
}

/**
 * Judges a key press against a note.
 * `dt` is note time minus now: positive means the note is still ahead.
 * Returns 'perfect' | 'great' | 'good' | null.
 */
export function judgeOffset(diffKey, dt) {
  const diff = DIFFS[diffKey];
  if (!diff) return null;
  if (dt > diff.good || dt < -diff.miss) return null;
  const abs = Math.abs(dt);
  if (abs <= diff.perf) return 'perfect';
  if (abs <= diff.great) return 'great';
  return 'good';
}

export function scoreFor(judge, diffKey, combo) {
  const diff = DIFFS[diffKey];
  if (!diff || judge === 'miss' || !BASE_SCORE[judge]) return 0;
  const mult = 1 + Math.min(combo, 100) * 0.002;
  return Math.round(BASE_SCORE[judge] * diff.mult * mult);
}

export function healFor(judge) {
  return HEAL[judge] || 0;
}

export function holdBonus(diffKey) {
  return Math.round(150 * DIFFS[diffKey].mult);
}

export function accuracyOf(counts) {
  const total = counts.perfect + counts.great + counts.good + counts.miss;
  if (!total) return 100;
  return ((counts.perfect + 0.7 * counts.great + 0.4 * counts.good) / total) * 100;
}

export function gradeOf(accuracy, fullCombo) {
  if (fullCombo && accuracy >= 98) return 'SS';
  if (accuracy >= 95) return 'S';
  if (accuracy >= 90) return 'A';
  if (accuracy >= 80) return 'B';
  if (accuracy >= 70) return 'C';
  return 'D';
}

export function bestKeyFor(songId, diffKey, mode) {
  return 'rd_' + songId + '_' + diffKey + '_' + mode;
}

export function loadBest(storage) {
  const out = {};
  try {
    const raw = JSON.parse(storage.getItem(BEST_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return out;
    for (const key of Object.keys(raw)) {
      const value = raw[key];
      if (!value || !Number.isFinite(value.score) || value.score <= 0) continue;
      out[key] = {
        score: Math.round(value.score),
        grade: typeof value.grade === 'string' ? value.grade : 'D',
        acc: Number.isFinite(value.acc) ? value.acc : 0
      };
    }
  } catch {
    return {};
  }
  return out;
}

export function saveBest(storage, best) {
  try {
    storage.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    /* storage can be unavailable in private mode */
  }
}

export function fill(template, vars) {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match
  );
}

export const TEXT = {
  ru: {
    logo: 'РИТМ-ДУЭЛЬ',
    logoSub: 'NEON RHYTHM · 2P',
    pickTrack: 'Выберите трек',
    best: 'РЕКОРД',
    pause: 'ПАУЗА',
    resume: 'ИГРА',
    tag: '2 игрока · 1 клавиатура · 4 трека · дуэль и кооп',
    track: 'ТРЕК',
    modeSect: 'РЕЖИМ',
    diffSect: 'СЛОЖНОСТЬ',
    speed: 'СКОРОСТЬ ЛЕНТЫ',
    duel: 'ДУЭЛЬ',
    duelHint: 'кто точнее — тот победил',
    coop: 'КООП',
    coopHint: 'общий счёт и здоровье',
    easy: 'ЛЁГКО',
    easyHint: 'широкие окна · мало нот',
    normal: 'НОРМА',
    normalHint: 'восьмые · холды',
    expert: 'ЭКСПЕРТ',
    expertHint: 'шестнадцатые · потоки',
    p1: 'ИГРОК 1 — Циан',
    p2: 'ИГРОК 2 — Магента',
    lanesHint: '4 дорожки слева направо',
    ruleHit: 'Бей ноту у <b>линии</b>',
    ruleHold: '<b>Холды</b> — держи до хвоста',
    ruleMiss: 'Промах теряет <b>HP</b> · 0 = нокаут',
    ruleEsc: '<b>ESC</b> — пауза',
    start: 'НАЧАТЬ ▸',
    trackBest: 'Рекорд трека:',
    needKeyboard: 'Нужна физическая клавиатура или сенсорные кнопки. Играйте вдвоём за одним экраном.',
    pauseTitle: 'ПАУЗА',
    p1short: 'P1: <b>A S D F</b>',
    p2short: 'P2: <b>← ↓ ↑ →</b>',
    escPause: '<b>ESC / P</b> — пауза',
    resumeBtn: 'ПРОДОЛЖИТЬ ▸',
    restartBtn: '↺ ЗАНОВО',
    menuBtn: 'В МЕНЮ',
    newRecord: '★ НОВЫЙ РЕКОРД ★',
    again: '↺ ЕЩЁ РАЗ',
    next: 'СЛЕДУЮЩИЙ ▸',
    quickRestart: 'R — быстрый рестарт',
    fail: 'ПРОВАЛ',
    failSub: 'общее здоровье иссякло',
    cleared: 'ТРЕК ПРОЙДЕН',
    clearedSub: 'кооператив · ранг {g}',
    ko: 'НОКАУТ!',
    koSub: 'игрок {n} победил досрочно',
    draw: 'НИЧЬЯ',
    drawSub: 'идеальное равновесие',
    win: 'ПОБЕДА · ИГРОК {n}',
    winSub: 'трек завершён',
    player: 'ИГРОК {n}',
    playerKo: ' · НОКАУТ',
    score: 'Счёт',
    accuracy: 'Точность',
    maxCombo: 'Макс комбо',
    perfect: 'Идеал',
    great: 'Отлично',
    good: 'Хорошо',
    miss: 'Мимо',
    combo: 'КОМБО',
    accShort: 'ТОЧН',
    getReady: 'ПРИГОТОВЬТЕСЬ',
    duelCenter: 'ДУЭЛЬ',
    coopCenter: 'КООПЕРАТИВ',
    sharedHp: 'ОБЩЕЕ ЗДОРОВЬЕ {v}',
    noRecord: 'нет рекорда',
    statusMenu: 'Меню',
    statusPlay: 'Игра',
    statusPause: 'Пауза',
    statusResults: 'Результаты',
    scoreLabel: 'Счёт',
    holdOk: 'ХОЛД ✓',
    holdBreak: 'СРЫВ',
    comboPop: '{n} КОМБО!',
    perfectJudge: 'ИДЕАЛ',
    greatJudge: 'ОТЛИЧНО',
    goodJudge: 'ХОРОШО',
    missJudge: 'МИМО'
  },
  en: {
    logo: 'RHYTHM DUEL',
    logoSub: 'NEON RHYTHM · 2P',
    pickTrack: 'Pick a track',
    best: 'BEST',
    pause: 'PAUSE',
    resume: 'PLAY',
    tag: '2 players · 1 keyboard · 4 tracks · duel & co-op',
    track: 'TRACK',
    modeSect: 'MODE',
    diffSect: 'DIFFICULTY',
    speed: 'LANE SPEED',
    duel: 'DUEL',
    duelHint: 'the sharper player wins',
    coop: 'CO-OP',
    coopHint: 'shared score and health',
    easy: 'EASY',
    easyHint: 'wide windows · few notes',
    normal: 'NORMAL',
    normalHint: 'eighths · holds',
    expert: 'EXPERT',
    expertHint: 'sixteenths · streams',
    p1: 'PLAYER 1 — Cyan',
    p2: 'PLAYER 2 — Magenta',
    lanesHint: '4 lanes from left to right',
    ruleHit: 'Hit the note at the <b>line</b>',
    ruleHold: '<b>Holds</b> — keep the key down',
    ruleMiss: 'A miss costs <b>HP</b> · 0 = knockout',
    ruleEsc: '<b>ESC</b> — pause',
    start: 'START ▸',
    trackBest: 'Track best:',
    needKeyboard: 'A physical keyboard or the touch pads are required. Play together on one screen.',
    pauseTitle: 'PAUSED',
    p1short: 'P1: <b>A S D F</b>',
    p2short: 'P2: <b>← ↓ ↑ →</b>',
    escPause: '<b>ESC / P</b> — pause',
    resumeBtn: 'RESUME ▸',
    restartBtn: '↺ RESTART',
    menuBtn: 'MENU',
    newRecord: '★ NEW RECORD ★',
    again: '↺ AGAIN',
    next: 'NEXT ▸',
    quickRestart: 'R — quick restart',
    fail: 'FAILED',
    failSub: 'shared health ran out',
    cleared: 'TRACK CLEARED',
    clearedSub: 'co-op · rank {g}',
    ko: 'KNOCKOUT!',
    koSub: 'player {n} wins early',
    draw: 'DRAW',
    drawSub: 'perfect equilibrium',
    win: 'PLAYER {n} WINS',
    winSub: 'track complete',
    player: 'PLAYER {n}',
    playerKo: ' · KNOCKOUT',
    score: 'Score',
    accuracy: 'Accuracy',
    maxCombo: 'Max combo',
    perfect: 'Perfect',
    great: 'Great',
    good: 'Good',
    miss: 'Miss',
    combo: 'COMBO',
    accShort: 'ACC',
    getReady: 'GET READY',
    duelCenter: 'DUEL',
    coopCenter: 'CO-OP',
    sharedHp: 'SHARED HEALTH {v}',
    noRecord: 'no record',
    statusMenu: 'Menu',
    statusPlay: 'Playing',
    statusPause: 'Paused',
    statusResults: 'Results',
    scoreLabel: 'Score',
    holdOk: 'HOLD ✓',
    holdBreak: 'BREAK',
    comboPop: '{n} COMBO!',
    perfectJudge: 'PERFECT',
    greatJudge: 'GREAT',
    goodJudge: 'GOOD',
    missJudge: 'MISS'
  }
};
