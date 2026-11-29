import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SONGS,
  DIFFS,
  MODES,
  buildSong,
  durationOf,
  intensity,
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
} from '../games/rhythm-duel/logic.js';

const DIFF_KEYS = ['easy', 'normal', 'expert'];

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key)
  };
}

test('content table: four unique tracks with sane tempo and length', () => {
  assert.equal(SONGS.length, 4);
  assert.deepEqual(new Set(SONGS.map((song) => song.id)).size, 4);
  for (const song of SONGS) {
    assert.ok(song.bpm >= 100 && song.bpm <= 200, song.id + ' bpm');
    assert.ok(song.bars >= 32, song.id + ' bars');
    assert.equal(song.prog.length, 4);
    assert.match(song.color, /^#[0-9a-f]{6}$/i);
    for (const lang of ['ru', 'en']) {
      assert.ok(song.name[lang].length > 0);
      assert.ok(song.desc[lang].length > 0);
    }
  }
});

test('difficulties: ordered judge windows and grids, modes are duel and coop', () => {
  assert.deepEqual(Object.keys(DIFFS), DIFF_KEYS);
  assert.deepEqual(DIFFS.easy.grid, 4);
  assert.deepEqual(DIFFS.normal.grid, 8);
  assert.deepEqual(DIFFS.expert.grid, 16);
  for (const key of DIFF_KEYS) {
    const diff = DIFFS[key];
    assert.ok(diff.perf < diff.great, key + ' perf < great');
    assert.ok(diff.great < diff.good, key + ' great < good');
    assert.ok(diff.good < diff.miss, key + ' good < miss');
    assert.ok(diff.mult > 0 && diff.drain > 0);
  }
  assert.ok(DIFFS.expert.perf < DIFFS.normal.perf);
  assert.ok(DIFFS.expert.mult > DIFFS.normal.mult);
  assert.deepEqual(MODES, ['duel', 'coop']);
});

test('durationOf follows bars and tempo', () => {
  for (const song of SONGS) {
    assert.equal(durationOf(song), (song.bars * 4 * 60) / song.bpm);
  }
  assert.equal(durationOf(SONGS[0]), 64);
});

test('intensity rises into the drop, dips in the breakdown and falls at the end', () => {
  const total = 32;
  assert.ok(intensity(0, total) < intensity(8, total), 'intro builds into the drop');
  assert.ok(intensity(8, total) > intensity(16, total), 'breakdown is calmer than the drop');
  assert.ok(intensity(20, total) > intensity(16, total), 'final section lifts again');
  assert.ok(intensity(31, total) < intensity(20, total), 'finale fades out');
  assert.ok(intensity(31, total) >= 0.2, 'always audible');
});

test('buildSong is deterministic per track and difficulty', () => {
  for (const song of SONGS) {
    for (const key of DIFF_KEYS) {
      const a = buildSong(song, key);
      const b = buildSong(song, key);
      assert.deepEqual(a.notes, b.notes, song.id + '/' + key + ' notes stable');
      assert.deepEqual(a.music, b.music, song.id + '/' + key + ' music stable');
      assert.equal(a.bpm, song.bpm);
      assert.equal(a.duration, durationOf(song));
      assert.equal(a.beat, 60 / song.bpm);
    }
  }
});

test('charts stay inside the song and the four lanes', () => {
  for (const song of SONGS) {
    for (const key of DIFF_KEYS) {
      const chart = buildSong(song, key);
      assert.ok(chart.notes.length > 0, song.id + '/' + key + ' has notes');
      let lastT = -Infinity;
      for (const note of chart.notes) {
        assert.ok(note.t >= lastT, 'sorted by time');
        lastT = note.t;
        assert.ok(Number.isInteger(note.lane) && note.lane >= 0 && note.lane <= 3, 'lane in range');
        assert.ok(note.t >= 0 && note.t < chart.duration, 'note inside the track');
        assert.ok(note.type === 'tap' || note.type === 'hold', 'known note type');
        if (note.type === 'hold') {
          assert.ok(note.dur > 0, 'hold has duration');
          assert.ok(note.t + note.dur <= chart.duration + chart.beat, 'hold ends inside the track');
        }
      }
    }
  }
});

test('no two notes share a lane closer than the minimum gap', () => {
  for (const song of SONGS) {
    for (const key of DIFF_KEYS) {
      const chart = buildSong(song, key);
      const byLane = [[], [], [], []];
      for (const note of chart.notes) byLane[note.lane].push(note);
      for (const laneNotes of byLane) {
        for (let i = 1; i < laneNotes.length; i++) {
          const prev = laneNotes[i - 1];
          const next = laneNotes[i];
          const prevEnd = prev.type === 'hold' ? prev.t + prev.dur : prev.t;
          assert.ok(next.t - prevEnd >= chart.beat * 0.21 - 1e-9, song.id + '/' + key + ' lane ' + prev.lane + ' gap');
        }
      }
    }
  }
});

test('harder difficulties produce more notes and holds exist', () => {
  for (const song of SONGS) {
    const easy = buildSong(song, 'easy').notes.length;
    const normal = buildSong(song, 'normal').notes.length;
    const expert = buildSong(song, 'expert').notes.length;
    assert.ok(easy < normal, song.id + ' easy < normal');
    assert.ok(normal < expert, song.id + ' normal < expert');
    const holds = DIFF_KEYS.flatMap((key) =>
      buildSong(song, key).notes.filter((note) => note.type === 'hold')
    );
    assert.ok(holds.length > 0, song.id + ' has hold notes somewhere');
    for (const hold of holds) assert.ok(hold.dur > 0);
  }
});

test('music events use known instruments inside the track', () => {
  const instruments = new Set(['kick', 'snare', 'hat', 'bass', 'lead', 'pad']);
  const chart = buildSong(SONGS[0], 'normal');
  assert.ok(chart.music.length > 0);
  for (const event of chart.music) {
    assert.ok(instruments.has(event.i), 'instrument ' + event.i);
    assert.ok(event.t >= 0 && event.t < chart.duration + chart.beat, 'music time');
    if (event.d) assert.ok(event.d > 0, 'note duration');
  }
});

test('buildSong does not mutate the song definition', () => {
  const song = SONGS[1];
  const snapshot = JSON.stringify(song);
  buildSong(song, 'expert');
  assert.equal(JSON.stringify(song), snapshot);
});

test('judgeOffset honours every window boundary', () => {
  const diff = DIFFS.normal;
  assert.equal(judgeOffset('normal', 0), 'perfect');
  assert.equal(judgeOffset('normal', diff.perf), 'perfect');
  assert.equal(judgeOffset('normal', -diff.perf), 'perfect');
  assert.equal(judgeOffset('normal', diff.perf + 0.001), 'great');
  assert.equal(judgeOffset('normal', -diff.great), 'great');
  assert.equal(judgeOffset('normal', diff.great + 0.001), 'good');
  assert.equal(judgeOffset('normal', diff.good), 'good');
  assert.equal(judgeOffset('normal', diff.good + 0.001), null);
  assert.equal(judgeOffset('normal', -diff.miss), 'good');
  assert.equal(judgeOffset('normal', -diff.miss - 0.001), null);
  assert.equal(judgeOffset('nope', 0), null);
});

test('scoreFor scales with judge, difficulty and capped combo', () => {
  assert.equal(scoreFor('perfect', 'normal', 0), 300);
  assert.equal(scoreFor('great', 'normal', 0), 200);
  assert.equal(scoreFor('good', 'normal', 0), 100);
  assert.equal(scoreFor('miss', 'normal', 0), 0);
  assert.equal(scoreFor('perfect', 'normal', 100), 360);
  assert.equal(scoreFor('perfect', 'normal', 250), 360);
  assert.equal(scoreFor('perfect', 'expert', 0), Math.round(300 * 1.3));
  assert.equal(scoreFor('perfect', 'easy', 0), Math.round(300 * 0.8));
  assert.equal(scoreFor('nonsense', 'normal', 0), 0);
  assert.equal(scoreFor('perfect', 'nope', 0), 0);
  assert.ok(scoreFor('perfect', 'normal', 100) > scoreFor('perfect', 'normal', 0));
});

test('healing and hold bonus follow the tables', () => {
  assert.equal(healFor('perfect'), 2);
  assert.equal(healFor('great'), 1.5);
  assert.equal(healFor('good'), 0.6);
  assert.equal(healFor('miss'), 0);
  assert.equal(healFor('nonsense'), 0);
  assert.equal(holdBonus('normal'), 150);
  assert.equal(holdBonus('easy'), Math.round(150 * 0.8));
  assert.equal(holdBonus('expert'), Math.round(150 * 1.3));
});

test('accuracyOf weights each judgement and defaults to 100', () => {
  assert.equal(accuracyOf({ perfect: 0, great: 0, good: 0, miss: 0 }), 100);
  assert.equal(accuracyOf({ perfect: 3, great: 0, good: 0, miss: 0 }), 100);
  assert.equal(accuracyOf({ perfect: 0, great: 1, good: 0, miss: 0 }), 70);
  assert.equal(accuracyOf({ perfect: 0, great: 0, good: 1, miss: 0 }), 40);
  assert.equal(accuracyOf({ perfect: 0, great: 0, good: 0, miss: 1 }), 0);
  const mixed = accuracyOf({ perfect: 1, great: 1, good: 1, miss: 1 });
  assert.ok(Math.abs(mixed - ((1 + 0.7 + 0.4) / 4) * 100) < 1e-9);
});

test('gradeOf maps accuracy and full combos', () => {
  assert.equal(gradeOf(100, true), 'SS');
  assert.equal(gradeOf(98, true), 'SS');
  assert.equal(gradeOf(98, false), 'S');
  assert.equal(gradeOf(95, false), 'S');
  assert.equal(gradeOf(90, false), 'A');
  assert.equal(gradeOf(80, false), 'B');
  assert.equal(gradeOf(70, false), 'C');
  assert.equal(gradeOf(69.9, false), 'D');
  assert.equal(gradeOf(97, true), 'S');
});

test('best keys are unique per track, difficulty and mode', () => {
  const keys = new Set();
  for (const song of SONGS) {
    for (const key of DIFF_KEYS) {
      for (const mode of MODES) {
        keys.add(bestKeyFor(song.id, key, mode));
      }
    }
  }
  assert.equal(keys.size, SONGS.length * DIFF_KEYS.length * MODES.length);
  assert.equal(bestKeyFor('pulse', 'normal', 'duel'), 'rd_pulse_normal_duel');
});

test('loadBest sanitizes storage and survives corrupt json', () => {
  const storage = memoryStorage();
  assert.deepEqual(loadBest(storage), {});

  saveBest(storage, { rd_pulse_normal_duel: { score: 1234, grade: 'S', acc: 97.5 } });
  assert.deepEqual(loadBest(storage), {
    rd_pulse_normal_duel: { score: 1234, grade: 'S', acc: 97.5 }
  });

  storage.setItem('rd_best_v1', 'not json');
  assert.deepEqual(loadBest(storage), {});

  storage.setItem('rd_best_v1', JSON.stringify({ a: { score: 0 }, b: { score: -5 }, c: { score: 10 }, d: null }));
  assert.deepEqual(loadBest(storage), { c: { score: 10, grade: 'D', acc: 0 } });

  const brokenStorage = {
    getItem() {
      throw new Error('denied');
    },
    setItem() {
      throw new Error('denied');
    }
  };
  assert.deepEqual(loadBest(brokenStorage), {});
  saveBest(brokenStorage, { x: { score: 1 } });
});

test('fill replaces known placeholders and keeps unknown ones', () => {
  assert.equal(fill('КООПЕРАТИВ · ранг {g}', { g: 'A' }), 'КООПЕРАТИВ · ранг A');
  assert.equal(fill('{a}+{b}', { a: 1, b: 2 }), '1+2');
  assert.equal(fill('{missing}', { other: 1 }), '{missing}');
});

test('localization tables are complete in both languages', () => {
  const ruKeys = Object.keys(TEXT.ru).sort();
  const enKeys = Object.keys(TEXT.en).sort();
  assert.deepEqual(ruKeys, enKeys);
  for (const key of ruKeys) {
    assert.equal(typeof TEXT.ru[key], 'string', 'ru ' + key);
    assert.equal(typeof TEXT.en[key], 'string', 'en ' + key);
    assert.ok(TEXT.ru[key].length > 0, 'ru ' + key + ' non-empty');
    assert.ok(TEXT.en[key].length > 0, 'en ' + key + ' non-empty');
  }
});
