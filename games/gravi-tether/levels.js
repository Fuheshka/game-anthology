export const STAGE_WIDTH = 1280;
export const BASE_FLOOR_Y = 430;

const STAGE_PALETTES = [
  { title: { ru: 'Разминочный мост', en: 'Warmup Bridge' }, bg: '#13203b', accent: '#38bdf8' },
  { title: { ru: 'Ступени пустоты', en: 'Void Steps' }, bg: '#162342', accent: '#60a5fa' },
  { title: { ru: 'Батутные уступы', en: 'Bounce Ledges' }, bg: '#132d33', accent: '#34d399' },
  { title: { ru: 'Хрупкий каньон', en: 'Crumbly Canyon' }, bg: '#271c38', accent: '#c084fc' },
  { title: { ru: 'Скользкий ледник', en: 'Slippery Glacier' }, bg: '#122c46', accent: '#22d3ee' },
  { title: { ru: 'Подвижные мосты', en: 'Moving Bridges' }, bg: '#2b2018', accent: '#fbbf24' },
  { title: { ru: 'Сквозняк бездны', en: 'Abyss Draft' }, bg: '#1a2442', accent: '#818cf8' },
  { title: { ru: 'Двойной импульс', en: 'Double Impulse' }, bg: '#261930', accent: '#f472b6' },
  { title: { ru: 'Каскад обвалов', en: 'Collapse Cascade' }, bg: '#2e1922', accent: '#fb7185' },
  { title: { ru: 'Цитадель Финала', en: 'Citadel Finale' }, bg: '#142d37', accent: '#2dd4bf' },
  { title: { ru: 'Орбитальный шторм', en: 'Orbital Storm' }, bg: '#1b1d3a', accent: '#a78bfa' },
  { title: { ru: 'Ядро Горизонта', en: 'Horizon Core' }, bg: '#112a36', accent: '#2dd4bf' }
];

export const EXPEDITIONS = [
  {
    id: 'orbit-bridge',
    order: 1,
    stagesCount: 6,
    title: { ru: '1. Орбитальный мост', en: '1. Orbit Bridge' },
    badge: { ru: '6 этапов · Лёгкий', en: '6 stages · Easy' },
    allowedTypes: ['solid', 'bounce', 'crumble']
  },
  {
    id: 'classic-expedition',
    order: 2,
    stagesCount: 10,
    title: { ru: '2. Кооп-экспедиция', en: '2. Co-op Expedition' },
    badge: { ru: '10 этапов · Средний', en: '10 stages · Normal' },
    allowedTypes: ['solid', 'bounce', 'crumble', 'ice', 'moving']
  },
  {
    id: 'pulse-canyon',
    order: 3,
    stagesCount: 12,
    title: { ru: '3. Каньон импульсов', en: '3. Pulse Canyon' },
    badge: { ru: '12 этапов · Экстрим', en: '12 stages · Extreme' },
    allowedTypes: ['solid', 'bounce', 'crumble', 'ice', 'moving']
  }
];

export function getExpeditionById(id) {
  return EXPEDITIONS.find((e) => e.id === id) ?? EXPEDITIONS[1];
}

export function getStageTheme(stageIdx) {
  return STAGE_PALETTES[stageIdx % STAGE_PALETTES.length];
}

/**
 * Generates platforms, collectible cores, and checkpoints for a given expedition.
 */
export function buildExpeditionWorld(expedition) {
  const totalStages = expedition.stagesCount;
  const platforms = [];
  const cores = [];
  const checkpoints = [];

  for (let s = 0; s < totalStages; s++) {
    const sx = s * STAGE_WIDTH;
    const palette = getStageTheme(s);

    checkpoints.push({
      id: s,
      labelRu: `Этап ${s + 1}: ${s + 1}. ${palette.title.ru}`,
      labelEn: `Stage ${s + 1}: ${s + 1}. ${palette.title.en}`,
      x: sx + 160,
      y: BASE_FLOOR_Y - 20,
      reached: s === 0
    });

    platforms.push({
      x: sx + 40,
      y: BASE_FLOOR_Y,
      w: 270,
      h: 26,
      type: 'solid',
      baseX: sx + 40,
      moveAmp: 0,
      moveSpeed: 0,
      phase: 0,
      dx: 0,
      crumbleTimer: 0,
      respawnTimer: 0,
      broken: false
    });

    const segCount = 4;
    const usableW = STAGE_WIDTH - 460;
    const stepW = usableW / segCount;

    for (let i = 0; i < segCount; i++) {
      const px = sx + 355 + i * stepW;
      const elevShift = Math.sin(s * 1.3 + i * 1.7 + expedition.order * 0.4) * 45 - (i % 2) * 28;
      const py = Math.max(255, Math.min(445, BASE_FLOOR_Y + elevShift));

      let pType = 'solid';
      if (expedition.allowedTypes.includes('bounce') && ((s === 2 && i === 1) || (s >= 1 && (s + i) % 5 === 2))) {
        pType = 'bounce';
      } else if (expedition.allowedTypes.includes('crumble') && s >= 2 && (s * 2 + i + expedition.order) % 4 === 1) {
        pType = 'crumble';
      } else if (expedition.allowedTypes.includes('ice') && s >= 3 && (s + i * 2) % 4 === 3) {
        pType = 'ice';
      } else if (expedition.allowedTypes.includes('moving') && s >= 4 && (s + i) % 3 === 0) {
        pType = 'moving';
      }

      const narrowByDiff = expedition.order === 3 ? 16 : 0;
      const pw =
        pType === 'bounce'
          ? Math.max(115, 135 - narrowByDiff)
          : pType === 'crumble'
            ? Math.max(155, 185 - narrowByDiff)
            : Math.max(175, 210 - narrowByDiff);
      const moveAmp = pType === 'moving' ? (expedition.order === 3 ? 64 : 52) : 0;
      const moveSpeed = pType === 'moving' ? (expedition.order === 3 ? 1.55 : 1.35) : 0;

      platforms.push({
        x: px,
        y: py,
        w: pw,
        h: 18,
        type: pType,
        baseX: px,
        moveAmp,
        moveSpeed,
        phase: s + i * 1.4,
        dx: 0,
        crumbleTimer: 0,
        respawnTimer: 0,
        broken: false
      });

      if (i < 3) {
        cores.push({
          id: s * 3 + i,
          x: px + pw * 0.5,
          y: py - 52,
          r: 12,
          collected: false,
          phase: i * 1.2 + s
        });
      }
    }
  }

  const finishX = totalStages * STAGE_WIDTH + 40;
  platforms.push({
    x: finishX,
    y: BASE_FLOOR_Y,
    w: 420,
    h: 30,
    type: 'solid',
    baseX: finishX,
    moveAmp: 0,
    moveSpeed: 0,
    phase: 0,
    dx: 0,
    crumbleTimer: 0,
    respawnTimer: 0,
    broken: false
  });

  return {
    totalStages,
    platforms,
    cores,
    checkpoints,
    finishX: finishX + 180
  };
}
