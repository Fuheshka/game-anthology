/**
 * Generates crisp inline SVG cartridge artwork per 2-player game slug.
 * Keeps cards visually distinct without external image dependencies.
 */
export function renderCartridgeSvg(game) {
  const accent = game.accent || '#f59e0b';

  if (game.id === 'dungeon-rush') {
    return `<svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
      <image href="./games/dungeon-rush/cover.png" width="240" height="120"/>
    </svg>`;
  }

  if (game.id === 'rag-knights') {
    return `<svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
      <image href="./games/rag-knights/cover.png" width="240" height="120"/>
    </svg>`;
  }

  if (game.id === 'drunk-crew') {
    return `<svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
      <rect width="240" height="120" rx="8" fill="#101632"/>
      <circle cx="188" cy="34" r="49" fill="#924874"/>
      <path d="M106 69Q230 24 253 3" fill="none" stroke="#ffae73" stroke-width="6"/>
      <path d="M14 36h12m-6-6v12m48-26h8m-4-4v8m126 73h12m-6-6v12" stroke="white"/>
      <image href="./games/drunk-crew/ship.svg" x="-10" y="-2" width="223" height="132"/>
    </svg>`;
  }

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

  if (game.id === 'rope-climb') {
    return `
      <svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
        <rect width="240" height="120" rx="8" fill="#0e1116" />
        <rect x="0" y="0" width="12" height="120" fill="#1e293b" />
        <rect x="228" y="0" width="12" height="120" fill="#1e293b" />
        <rect x="34" y="88" width="76" height="10" rx="3" fill="#475569" stroke="#94a3b8" stroke-width="1" />
        <rect x="132" y="54" width="74" height="10" rx="3" fill="#38bdf8" stroke="#bae6fd" stroke-width="1" />
        <rect x="96" y="22" width="54" height="8" rx="3" fill="#10b981" />
        <path d="M74 74 Q118 82 162 40" fill="none" stroke="#fbbf24" stroke-width="2.5" />
        <circle cx="74" cy="74" r="11" fill="#38bdf8" stroke="#0284c7" stroke-width="2" />
        <circle cx="162" cy="40" r="11" fill="#fb7185" stroke="#fbbf24" stroke-width="2.5" />
        <line x1="154" y1="53" x2="170" y2="53" stroke="#fbbf24" stroke-width="2.5" />
        <polygon points="186,32 190,40 198,41 192,46 194,54 186,50 178,54 180,46 174,41 182,40" fill="#fbbf24" opacity="0.9" />
      </svg>
    `;
  }

  if (game.id === 'gravi-tether') {
    return `
      <svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
        <rect width="240" height="120" rx="8" fill="#0e1116" />
        <rect x="18" y="88" width="70" height="10" rx="4" fill="#64748b" />
        <rect x="106" y="66" width="52" height="10" rx="4" fill="#10b981" />
        <rect x="172" y="80" width="52" height="10" rx="4" fill="#f59e0b" />
        <path d="M58 68 Q112 88 156 44" fill="none" stroke="#fde047" stroke-width="3" />
        <circle cx="58" cy="68" r="12" fill="#38bdf8" stroke="#0284c7" stroke-width="2" />
        <circle cx="156" cy="44" r="18" fill="none" stroke="rgba(253,224,71,0.45)" stroke-width="2" />
        <circle cx="156" cy="44" r="12" fill="#f472b6" stroke="#db2777" stroke-width="2" />
        <circle cx="132" cy="36" r="8" fill="#fbbf24" stroke="#fef08a" stroke-width="2" />
        <circle cx="198" cy="48" r="8" fill="#fbbf24" stroke="#fef08a" stroke-width="2" />
      </svg>
    `;
  }

  if (game.id === 'dont-drop-expedition') {
    return `
      <svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
        <rect width="240" height="120" rx="8" fill="#0e1116" />
        <rect x="0" y="92" width="84" height="28" fill="#232d3f" />
        <rect x="0" y="92" width="84" height="4" fill="#38bdf8" />
        <rect x="96" y="84" width="52" height="14" rx="3" fill="#9333ea" />
        <rect x="160" y="88" width="80" height="32" fill="#232d3f" />
        <rect x="160" y="88" width="80" height="4" fill="#f59e0b" />
        <line x1="204" y1="54" x2="204" y2="88" stroke="#2dd4bf" stroke-width="2.5" />
        <polygon points="206,54 224,61 206,68" fill="#2dd4bf" />
        <circle cx="62" cy="77" r="13" fill="#60a5fa" stroke="#2563eb" stroke-width="2.5" />
        <circle cx="164" cy="73" r="13" fill="#f472b6" stroke="#db2777" stroke-width="2.5" />
        <g transform="translate(113,65) rotate(-2.5)">
          <rect x="-54" y="-4" width="108" height="8" rx="4" fill="#d97706" stroke="#fbbf24" stroke-width="1.2" />
          <rect x="-16" y="-26" width="32" height="22" rx="4" fill="rgba(56,189,248,0.22)" stroke="#bae6fd" stroke-width="2" />
          <rect x="-14" y="-19" width="28" height="13" rx="2" fill="rgba(56,189,248,0.55)" />
          <ellipse cx="0" cy="-12" rx="5" ry="3" fill="#fb923c" />
          <polygon points="-5,-12 -9,-15 -9,-9" fill="#fb923c" />
        </g>
        <circle cx="116" cy="24" r="6" fill="#fbbf24" stroke="#fef08a" stroke-width="1.5" />
      </svg>
    `;
  }

  if (game.id === 'two-minds') {
    return `
      <svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
        <rect width="240" height="120" rx="8" fill="#0e1116" />
        <rect x="114" y="10" width="12" height="100" rx="2" fill="#283044" />
        <rect x="18" y="82" width="24" height="24" rx="4" fill="#3b151c" stroke="#ff5a5a" stroke-width="2" />
        <rect x="198" y="82" width="24" height="24" rx="4" fill="#152744" stroke="#5aa7ff" stroke-width="2" />
        <rect x="52" y="34" width="24" height="24" rx="3" fill="#b88246" stroke="#fde047" stroke-width="1.8" />
        <line x1="56" y1="38" x2="72" y2="54" stroke="#6b4720" stroke-width="2" />
        <line x1="72" y1="38" x2="56" y2="54" stroke="#6b4720" stroke-width="2" />
        <rect x="52" y="64" width="24" height="6" rx="2" fill="#fbbf24" />
        <circle cx="94" cy="34" r="11" fill="rgba(168,85,247,0.35)" stroke="#c084fc" stroke-width="2" stroke-dasharray="4 3" />
        <circle cx="146" cy="34" r="11" fill="rgba(168,85,247,0.35)" stroke="#c084fc" stroke-width="2" stroke-dasharray="4 3" />
        <circle cx="46" cy="86" r="12" fill="#ff5a5a" stroke="#fda4af" stroke-width="2" />
        <circle cx="42" cy="84" r="2" fill="#ffffff" />
        <circle cx="50" cy="84" r="2" fill="#ffffff" />
        <circle cx="176" cy="86" r="12" fill="#5aa7ff" stroke="#bae6fd" stroke-width="2" />
        <circle cx="172" cy="84" r="2" fill="#ffffff" />
        <circle cx="180" cy="84" r="2" fill="#ffffff" />
        <polygon points="154,78 160,64 166,78" fill="#fb3758" />
      </svg>
    `;
  }

  if (game.id === 'neon-abyss') {
    return `
      <svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
        <rect width="240" height="120" rx="8" fill="#060312" />
        <circle cx="56" cy="24" r="46" fill="rgba(180,75,255,0.16)" />
        <circle cx="184" cy="34" r="42" fill="rgba(255,46,136,0.14)" />
        <circle cx="120" cy="32" r="20" fill="rgba(255,46,136,0.22)" stroke="#ff2e88" stroke-width="3" stroke-dasharray="14 8" />
        <circle cx="120" cy="32" r="11" fill="#ff2e88" />
        <circle cx="120" cy="32" r="4.5" fill="#ffffff" />
        <circle cx="88" cy="52" r="3" fill="#ff2e88" />
        <circle cx="152" cy="52" r="3" fill="#b44bff" />
        <circle cx="104" cy="64" r="3" fill="#b44bff" />
        <circle cx="136" cy="64" r="3" fill="#ff2e88" />
        <circle cx="70" cy="66" r="2.5" fill="#ff9f43" />
        <circle cx="170" cy="66" r="2.5" fill="#ff9f43" />
        <rect x="86" y="68" width="4" height="14" rx="2" fill="#2ee6ff" opacity="0.85" />
        <rect x="150" y="68" width="4" height="14" rx="2" fill="#ffb020" opacity="0.85" />
        <polygon points="88,82 98,104 88,99 78,104" fill="#2ee6ff" stroke="#ffffff" stroke-width="1" />
        <polygon points="152,82 162,104 152,99 142,104" fill="#ffb020" stroke="#ffffff" stroke-width="1" />
      </svg>
    `;
  }

  if (game.id === 'dont-wake-patient') {
    return `
      <svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
        <rect width="240" height="120" rx="8" fill="#080c13" />
        <rect x="176" y="24" width="52" height="72" rx="8" fill="rgba(87,227,137,0.18)" stroke="#57e389" stroke-width="2" />
        <rect x="14" y="20" width="32" height="20" rx="4" fill="#20364d" />
        <circle cx="30" cy="30" r="6" fill="#4ade80" />
        <rect x="14" y="50" width="32" height="20" rx="4" fill="#20364d" />
        <circle cx="30" cy="60" r="6" fill="#fbbf24" />
        <rect x="14" y="80" width="32" height="20" rx="4" fill="#20364d" />
        <circle cx="30" cy="90" r="6" fill="#ff5d5d" />
        <path d="M124 62 L180 42 L180 82 Z" fill="rgba(255,255,255,0.08)" />
        <circle cx="88" cy="44" r="9" fill="#ff5d5d" />
        <circle cx="104" cy="84" r="9" fill="#5aa2ff" />
        <circle cx="124" cy="62" r="9" fill="#57e389" />
      </svg>
    `;
  }

  if (game.id === 'rocketball') {
    return `
      <svg viewBox="0 0 240 120" class="cart-svg" aria-hidden="true">
        <rect width="240" height="120" rx="8" fill="#111823" />
        <line x1="120" y1="6" x2="120" y2="114" stroke="rgba(255,255,255,0.12)" stroke-width="2" />
        <circle cx="120" cy="60" r="24" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2" />
        <rect x="0" y="34" width="10" height="52" fill="rgba(255,255,255,0.18)" />
        <rect x="230" y="34" width="10" height="52" fill="rgba(255,255,255,0.18)" />
        <circle cx="64" cy="54" r="10" fill="#ff5d5d" stroke="#081018" stroke-width="2" />
        <circle cx="176" cy="48" r="10" fill="#5aa2ff" stroke="#081018" stroke-width="2" />
        <circle cx="116" cy="92" r="10" fill="#57e389" stroke="#081018" stroke-width="2" />
        <circle cx="120" cy="56" r="7" fill="#ffd75e" stroke="#081018" stroke-width="2" />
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
