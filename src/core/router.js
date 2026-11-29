/**
 * Parses a location hash into a catalog or game view descriptor.
 * Uses hash routes (#/game/<id>) so GitHub Pages refreshes never 404.
 * @param {string} hash
 * @returns {{ view: 'catalog' | 'game', gameId: string | null }}
 */
export function parseRoute(hash = '') {
  const withoutQuery = String(hash).split('?')[0];
  const clean = withoutQuery.replace(/^#/, '').replace(/^\/+|\/+$/g, '');
  if (!clean) {
    return { view: 'catalog', gameId: null };
  }
  const parts = clean.split('/');
  if (parts[0] === 'game' && parts[1]) {
    return { view: 'game', gameId: decodeURIComponent(parts[1]) };
  }
  return { view: 'catalog', gameId: null };
}

/**
 * Extracts an optional ?room=<code> query parameter from a hash URL.
 * @param {string} [hash]
 * @returns {string | null}
 */
export function parseRoomFromHash(hash = '') {
  const qIdx = String(hash).indexOf('?');
  if (qIdx === -1) return null;
  const params = new URLSearchParams(String(hash).slice(qIdx + 1));
  const raw = params.get('room');
  if (!raw) return null;
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  return cleaned || null;
}

/**
 * Builds the canonical hash URL for a game, optionally including a room invite code.
 * @param {string} gameId
 * @param {{ room?: string }} [opts]
 * @returns {string}
 */
export function buildGameHash(gameId, opts = {}) {
  const base = `#/game/${encodeURIComponent(gameId)}`;
  if (opts && opts.room) {
    return `${base}?room=${encodeURIComponent(opts.room)}`;
  }
  return base;
}
