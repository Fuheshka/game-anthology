/** Catalog art uses 2:1 covers, except for the ship composed over its space backdrop. */
export function renderCartridgeSvg(game) {
  if (game.id === 'drunk-crew') {
    return `<svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
      <rect width="240" height="120" rx="8" fill="#101632"/>
      <circle cx="188" cy="34" r="49" fill="#924874"/>
      <path d="M106 69Q230 24 253 3" fill="none" stroke="#ffae73" stroke-width="6"/>
      <path d="M14 36h12m-6-6v12m48-26h8m-4-4v8m126 73h12m-6-6v12" stroke="white"/>
      <image href="./games/drunk-crew/ship.svg" x="-10" y="-2" width="223" height="132"/>
    </svg>`;
  }

  const extension = ['rag-knights', 'dungeon-rush'].includes(game.id) ? 'png' : 'webp';
  return `<svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
    <image href="./games/${game.id}/cover.${extension}" width="240" height="120"/>
  </svg>`;
}
