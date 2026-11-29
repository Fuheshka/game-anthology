/**
 * Parses a location hash into a catalog or game view descriptor.
 * Uses hash routes (#/game/<id>) so GitHub Pages refreshes never 404.
 * @param {string} hash
 * @returns {{ view: 'catalog' | 'game', gameId: string | null }}
 */
export function parseRoute(hash = '') {
  const clean = String(hash).replace(/^#/, '').replace(/^\/+|\/+$/g, '');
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
 * Builds the canonical hash URL for a game.
 * @param {string} gameId
 * @returns {string}
 */
export function buildGameHash(gameId) {
  return `#/game/${encodeURIComponent(gameId)}`;
}
