import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GAMES,
  GENRES,
  filterGames,
  getGameById,
  validateRegistry
} from '../src/core/registry.js';
import {
  parseRoute,
  buildGameHash
} from '../src/core/router.js';
import {
  MESSAGES,
  detectLanguage,
  translate
} from '../src/core/i18n.js';
import { createScoreStore } from '../src/core/storage.js';

test('registry contains valid unique two-player games', () => {
  const result = validateRegistry(GAMES);
  assert.equal(result.ok, true, result.errors.join('; '));
  assert.ok(GAMES.length >= 1);
  assert.deepEqual(GENRES, ['coop', 'versus', 'turn']);
});

test('getGameById returns matching game or null', () => {
  assert.equal(getGameById('dont-drop')?.id, 'dont-drop');
  assert.equal(getGameById('cat-catapult')?.id, 'cat-catapult');
  assert.equal(getGameById('rope-climb')?.id, 'rope-climb');
  assert.equal(getGameById('gravi-tether')?.id, 'gravi-tether');
  assert.equal(getGameById('two-minds')?.id, 'two-minds');
  assert.equal(getGameById('neon-abyss')?.id, 'neon-abyss');
  assert.equal(getGameById('nonexistent'), null);
});

test('filterGames filters by genre and query in ru/en', () => {
  const coopGames = filterGames(GAMES, { genre: 'coop', query: '', lang: 'ru' });
  assert.ok(coopGames.length >= 4);
  assert.ok(coopGames.every((g) => g.genre === 'coop'));

  const byRuQuery = filterGames(GAMES, { genre: 'all', query: 'аквариум', lang: 'ru' });
  assert.equal(byRuQuery.length, 2);
  assert.ok(byRuQuery.some((g) => g.id === 'dont-drop'));
  assert.ok(byRuQuery.some((g) => g.id === 'dont-drop-expedition'));

  const byEnQuery = filterGames(GAMES, { genre: 'all', query: 'catapult', lang: 'en' });
  assert.equal(byEnQuery.length, 1);
  assert.equal(byEnQuery[0].id, 'cat-catapult');
});

test('router parses catalog and game routes safely', () => {
  assert.deepEqual(parseRoute(''), { view: 'catalog', gameId: null });
  assert.deepEqual(parseRoute('#/'), { view: 'catalog', gameId: null });
  assert.deepEqual(parseRoute('#/game/dont-drop'), { view: 'game', gameId: 'dont-drop' });
  assert.deepEqual(parseRoute('#/game/dont-drop/'), { view: 'game', gameId: 'dont-drop' });
  assert.equal(buildGameHash('dont-drop'), '#/game/dont-drop');
});

test('i18n has matching keys across ru and en and detects language', () => {
  const ruKeys = Object.keys(MESSAGES.ru).sort();
  const enKeys = Object.keys(MESSAGES.en).sort();
  assert.deepEqual(ruKeys, enKeys);

  assert.equal(detectLanguage('ru-RU'), 'ru');
  assert.equal(detectLanguage('en-US'), 'en');
  assert.equal(translate('ru', 'appTitle'), MESSAGES.ru.appTitle);
  assert.equal(translate('en', 'appTitle'), MESSAGES.en.appTitle);
});

test('score store updates best score and tracks 2P match tallies', () => {
  const backing = new Map();
  const mockStorage = {
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => backing.set(k, String(v))
  };
  const store = createScoreStore(mockStorage);

  assert.equal(store.getBest('dont-drop'), 0);
  assert.equal(store.submitScore('dont-drop', 420), true);
  assert.equal(store.getBest('dont-drop'), 420);
  assert.equal(store.submitScore('dont-drop', 200), false);
  assert.equal(store.getBest('dont-drop'), 420);

  assert.equal(store.submitScore('speed-duel', 45, { mode: 'min' }), true);
  assert.equal(store.submitScore('speed-duel', 60, { mode: 'min' }), false);
  assert.equal(store.submitScore('speed-duel', 30, { mode: 'min' }), true);
  assert.equal(store.getBest('speed-duel'), 30);

  assert.deepEqual(store.getMatchRecord('duel-x'), { p1: 0, p2: 0, draws: 0 });
  store.recordMatchWin('duel-x', 'p1');
  store.recordMatchWin('duel-x', 'p2');
  store.recordMatchWin('duel-x', 'p1');
  store.recordMatchWin('duel-x', 'draw');
  assert.deepEqual(store.getMatchRecord('duel-x'), { p1: 2, p2: 1, draws: 1 });
});
