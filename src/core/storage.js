const BEST_PREFIX = 'ga:best:';
const MATCH_PREFIX = 'ga:match:';
const PREF_PREFIX = 'ga:pref:';

/**
 * Creates a safe localStorage wrapper for per-game records, 2P match tallies, and UI preferences.
 * @param {Storage | null} [storage]
 */
export function createScoreStore(storage = globalThis.localStorage ?? null) {
  function readJson(key, fallback) {
    if (!storage) return fallback;
    try {
      const raw = storage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    if (!storage) return;
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota / privacy mode storage failures
    }
  }

  return {
    getBest(gameId) {
      const val = readJson(`${BEST_PREFIX}${gameId}`, 0);
      return typeof val === 'number' && Number.isFinite(val) ? val : 0;
    },

    /**
     * Stores score if it improves on the previous record.
     * @param {string} gameId
     * @param {number} value
     * @param {{ mode?: 'max' | 'min' }} [options]
     * @returns {boolean} True when a new record was set.
     */
    submitScore(gameId, value, { mode = 'max' } = {}) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        return false;
      }
      const key = `${BEST_PREFIX}${gameId}`;
      const raw = storage ? storage.getItem(key) : null;
      if (raw === null) {
        writeJson(key, value);
        return true;
      }
      const prev = this.getBest(gameId);
      const improved = mode === 'min' ? value < prev : value > prev;
      if (improved) {
        writeJson(key, value);
        return true;
      }
      return false;
    },

    getMatchRecord(gameId) {
      const fallback = { p1: 0, p2: 0, draws: 0 };
      const val = readJson(`${MATCH_PREFIX}${gameId}`, fallback);
      if (!val || typeof val !== 'object') return fallback;
      return {
        p1: Number.isFinite(val.p1) ? val.p1 : 0,
        p2: Number.isFinite(val.p2) ? val.p2 : 0,
        draws: Number.isFinite(val.draws) ? val.draws : 0
      };
    },

    /**
     * Records a 2-player match outcome ('p1' | 'p2' | 'draw') for versus/turn games.
     * @param {string} gameId
     * @param {'p1' | 'p2' | 'draw'} winner
     */
    recordMatchWin(gameId, winner) {
      const rec = this.getMatchRecord(gameId);
      if (winner === 'p1') rec.p1 += 1;
      else if (winner === 'p2') rec.p2 += 1;
      else if (winner === 'draw') rec.draws += 1;
      else return rec;
      writeJson(`${MATCH_PREFIX}${gameId}`, rec);
      return rec;
    },

    getPref(name, fallback) {
      return readJson(`${PREF_PREFIX}${name}`, fallback);
    },

    setPref(name, value) {
      writeJson(`${PREF_PREFIX}${name}`, value);
    }
  };
}
