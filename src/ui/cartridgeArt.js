/**
 * Generates crisp inline SVG cartridge artwork per 2-player game slug.
 * Keeps cards visually distinct without external image dependencies.
 */
export function renderCartridgeSvg(game) {
  const accent = game.accent || '#f59e0b';

  if (game.id === 'dont-drop') {
    return `
      <svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
        <rect width="240" height="120" rx="8" fill="#0e1116" />
        <rect x="0" y="94" width="110" height="26" fill="#232d3f" />
        <rect x="0" y="94" width="110" height="4" fill="#3b4963" />
        <rect x="134" y="84" width="106" height="36" fill="#232d3f" />
        <rect x="134" y="84" width="40" height="5" fill="#10b981" />
        <rect x="174" y="84" width="66" height="4" fill="#3b4963" />
        <circle cx="72" cy="79" r="14" fill="#60a5fa" stroke="#2563eb" stroke-width="2.5" />
        <text x="72" y="84" text-anchor="middle" fill="#0f172a" font-size="11" font-weight="800" font-family="ui-sans-serif, system-ui, sans-serif">1</text>
        <circle cx="168" cy="70" r="14" fill="#f472b6" stroke="#db2777" stroke-width="2.5" />
        <text x="168" y="75" text-anchor="middle" fill="#0f172a" font-size="11" font-weight="800" font-family="ui-sans-serif, system-ui, sans-serif">2</text>
        <g transform="translate(120,66) rotate(-5.5)">
          <rect x="-52" y="-4" width="104" height="8" rx="4" fill="#d97706" stroke="#fbbf24" stroke-width="1.2" />
          <rect x="-16" y="-26" width="32" height="22" rx="4" fill="rgba(56,189,248,0.22)" stroke="#bae6fd" stroke-width="2" />
          <rect x="-14" y="-19" width="28" height="13" rx="2" fill="rgba(56,189,248,0.55)" />
          <ellipse cx="0" cy="-12" rx="5" ry="3" fill="#fb923c" />
          <polygon points="-5,-12 -9,-15 -9,-9" fill="#fb923c" />
        </g>
      </svg>
    `;
  }

  if (game.id === 'cat-catapult') {
    return `
      <svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
        <rect width="240" height="120" rx="8" fill="#0e1116" />
        <rect x="0" y="96" width="240" height="24" fill="#1e293b" />
        <rect x="0" y="96" width="240" height="3" fill="#475569" />
        <rect x="135" y="48" width="54" height="7" rx="3" fill="#10b981" />
        <circle cx="62" cy="78" r="18" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2.2" />
        <line x1="44" y1="78" x2="80" y2="78" stroke="#0284c7" stroke-width="2" />
        <line x1="62" y1="60" x2="62" y2="96" stroke="#0284c7" stroke-width="2" />
        <g transform="translate(62,53) rotate(-18)">
          <ellipse cx="0" cy="0" rx="10" ry="8" fill="#f472b6" />
          <polygon points="-7,-4 -9,-12 -2,-7" fill="#f472b6" />
          <polygon points="2,-7 7,-12 7,-4" fill="#f472b6" />
          <circle cx="3" cy="-1" r="1.7" fill="#0f172a" />
          <circle cx="7" cy="-1" r="1.7" fill="#0f172a" />
        </g>
        <circle cx="96" cy="40" r="2.6" fill="#f472b6" opacity="0.9" />
        <circle cx="114" cy="30" r="2.3" fill="#f472b6" opacity="0.7" />
        <circle cx="134" cy="25" r="2" fill="#f472b6" opacity="0.5" />
        <circle cx="154" cy="24" r="1.8" fill="#f472b6" opacity="0.35" />
        <circle cx="182" cy="30" r="12" fill="#fbbf24" stroke="#fef08a" stroke-width="2" />
        <circle cx="182" cy="30" r="5" fill="#0f172a" />
        <circle cx="206" cy="70" r="10" fill="#f43f5e" stroke="#fecdd3" stroke-width="2" />
      </svg>
    `;
  }

  return `
    <svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
      <rect width="240" height="120" rx="8" fill="#0e1116" />
      <circle cx="88" cy="60" r="18" fill="none" stroke="#60a5fa" stroke-width="3" />
      <text x="88" y="65" text-anchor="middle" fill="#60a5fa" font-size="13" font-weight="800" font-family="ui-monospace, monospace">P1</text>
      <circle cx="152" cy="60" r="18" fill="none" stroke="#f472b6" stroke-width="3" />
      <text x="152" y="65" text-anchor="middle" fill="#f472b6" font-size="13" font-weight="800" font-family="ui-monospace, monospace">P2</text>
      <line x1="112" y1="60" x2="128" y2="60" stroke="${accent}" stroke-width="3" stroke-linecap="round" />
    </svg>
  `;
}
