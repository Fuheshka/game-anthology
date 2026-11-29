export const TOTAL_CANVAS_WIDTH = 1120;
export const SECTOR_HEIGHT = 600;
export const STEPS_PER_SECTOR = 6;

/**
 * 4 hand-tuned two-player climbing expeditions with escalating height, wind, and hazards.
 */
export const LEVELS = [
  {
    id: 'foothills',
    order: 1,
    sectorsCount: 6,
    accent: '#34d399',
    title: { ru: '1. Учебный склон', en: '1. Training Slope' },
    badge: { ru: '360 м · Лёгкий', en: '360 m · Easy' },
    sectors: [
      { name: { ru: '1. Базовый лагерь', en: '1. Base Camp' }, theme: '#0f172a', windX: 0 },
      { name: { ru: '2. Утренний бриз', en: '2. Morning Breeze' }, theme: '#111b33', windX: 30 },
      { name: { ru: '3. Батутный уступ', en: '3. Bounce Ledge' }, theme: '#122629', windX: -25 },
      { name: { ru: '4. Первая наледь', en: '4. First Frost' }, theme: '#0f2238', windX: 40 },
      { name: { ru: '5. Каменный мост', en: '5. Stone Bridge' }, theme: '#172038', windX: -45 },
      { name: { ru: '6. Малый перевал', en: '6. Lower Pass' }, theme: '#1b241c', windX: 35 }
    ],
    allowedTypes: ['solid', 'bounce', 'ice']
  },
  {
    id: 'windy-gorge',
    order: 2,
    sectorsCount: 9,
    accent: '#38bdf8',
    title: { ru: '2. Ветреное ущелье', en: '2. Windy Gorge' },
    badge: { ru: '540 м · Средний', en: '540 m · Normal' },
    sectors: [
      { name: { ru: '1. Вход в каньон', en: '1. Canyon Gate' }, theme: '#0f172a', windX: 25 },
      { name: { ru: '2. Порыв слева', en: '2. East Gust' }, theme: '#111b33', windX: 70 },
      { name: { ru: '3. Хрупкие ступени', en: '3. Crumbly Steps' }, theme: '#22182e', windX: -65 },
      { name: { ru: '4. Подвесные плиты', en: '4. Moving Slabs' }, theme: '#172038', windX: 85 },
      { name: { ru: '5. Ледяной жёлоб', en: '5. Ice Chute' }, theme: '#0f2238', windX: -80 },
      { name: { ru: '6. Сквозняк ущелья', en: '6. Gorge Draft' }, theme: '#122629', windX: 110 },
      { name: { ru: '7. Батутный каскад', en: '7. Bounce Cascade' }, theme: '#1b241c', windX: -90 },
      { name: { ru: '8. Облачный мост', en: '8. Cloud Bridge' }, theme: '#1a1936', windX: 105 },
      { name: { ru: '9. Гребень ветра', en: '9. Wind Crest' }, theme: '#0e253d', windX: -75 }
    ],
    allowedTypes: ['solid', 'bounce', 'ice', 'crumble', 'moving']
  },
  {
    id: 'classic-tower',
    order: 3,
    sectorsCount: 12,
    accent: '#f59e0b',
    title: { ru: '3. Башня связки', en: '3. Twin Rope Tower' },
    badge: { ru: '720 м · Сложный', en: '720 m · Hard' },
    sectors: [
      { name: { ru: '1. Базовый утёс', en: '1. Base Cliff' }, theme: '#0f172a', windX: 0 },
      { name: { ru: '2. Ступени ветра', en: '2. Wind Steps' }, theme: '#111b33', windX: 55 },
      { name: { ru: '3. Ледяной карниз', en: '3. Ice Ledge' }, theme: '#0f2238', windX: -45 },
      { name: { ru: '4. Грибная поляна', en: '4. Spring Glade' }, theme: '#122629', windX: 30 },
      { name: { ru: '5. Хрупкие плиты', en: '5. Brittle Plates' }, theme: '#22182e', windX: -65 },
      { name: { ru: '6. Сквозняк ущелья', en: '6. Canyon Draft' }, theme: '#172038', windX: 110 },
      { name: { ru: '7. Ледяной каскад', en: '7. Glacial Cascade' }, theme: '#0e253d', windX: -95 },
      { name: { ru: '8. Пружинный штурм', en: '8. Spring Assault' }, theme: '#1b241c', windX: 75 },
      { name: { ru: '9. Пропасть маятников', en: '9. Pendulum Abyss' }, theme: '#271724', windX: -125 },
      { name: { ru: '10. Штормовой уступ', en: '10. Storm Ridge' }, theme: '#1a1936', windX: 145 },
      { name: { ru: '11. Ледяная корона', en: '11. Frost Crown' }, theme: '#0d2742', windX: -140 },
      { name: { ru: '12. Пик Титанов', en: '12. Titans Peak' }, theme: '#29171d', windX: 90 }
    ],
    allowedTypes: ['solid', 'bounce', 'ice', 'crumble', 'moving']
  },
  {
    id: 'titans-abyss',
    order: 4,
    sectorsCount: 15,
    accent: '#fb7185',
    title: { ru: '4. Хребет Титанов', en: '4. Titans Ridge' },
    badge: { ru: '900 м · Экстрим', en: '900 m · Extreme' },
    sectors: [
      { name: { ru: '1. Чёрный сланец', en: '1. Black Slate' }, theme: '#0f172a', windX: 40 },
      { name: { ru: '2. Лёд и порыв', en: '2. Ice & Gust' }, theme: '#0e253d', windX: -85 },
      { name: { ru: '3. Лифт на тросе', en: '3. Rope Ferry' }, theme: '#172038', windX: 95 },
      { name: { ru: '4. Гнилые мостки', en: '4. Rotten Planks' }, theme: '#22182e', windX: -105 },
      { name: { ru: '5. Батутный лифт', en: '5. Bounce Shaft' }, theme: '#122629', windX: 60 },
      { name: { ru: '6. Ураганный сдвиг', en: '6. Gale Shift' }, theme: '#1a1936', windX: 145 },
      { name: { ru: '7. Зеркальный лёд', en: '7. Mirror Ice' }, theme: '#0d2742', windX: -135 },
      { name: { ru: '8. Маятник бездны', en: '8. Abyss Pendulum' }, theme: '#271724', windX: 120 },
      { name: { ru: '9. Прыжок веры', en: '9. Leap of Faith' }, theme: '#1b241c', windX: -130 },
      { name: { ru: '10. Каменная осыпь', en: '10. Rockfall' }, theme: '#22182e', windX: 150 },
      { name: { ru: '11. Встречный шквал', en: '11. Crosswind' }, theme: '#172038', windX: -155 },
      { name: { ru: '12. Ледяные иглы', en: '12. Frost Needles' }, theme: '#0e253d', windX: 135 },
      { name: { ru: '13. Скользящий край', en: '13. Sliding Rim' }, theme: '#1a1936', windX: -150 },
      { name: { ru: '14. Предвершинный шторм', en: '14. Summit Squall' }, theme: '#271724', windX: 165 },
      { name: { ru: '15. Корона Титанов', en: '15. Crown of Titans' }, theme: '#29171d', windX: -115 }
    ],
    allowedTypes: ['solid', 'bounce', 'ice', 'crumble', 'moving']
  }
];

export function getLevelById(levelId) {
  return LEVELS.find((lvl) => lvl.id === levelId) ?? LEVELS[2];
}

/**
 * Builds platforms, checkpoints, and collectible stars for the given level.
 * Guarantees jumpable horizontal reach between consecutive ledges.
 */
export function buildLevelCourse(level) {
  const totalSectors = level.sectorsCount;
  const topAltitudeY = -totalSectors * SECTOR_HEIGHT;
  const platforms = [];
  const stars = [];

  // Starting base shelf
  platforms.push({
    x: 140,
    y: 0,
    w: 840,
    h: 36,
    type: 'solid',
    baseX: 140,
    moveAmp: 0,
    moveSpeed: 0,
    phase: 0,
    brokenTimer: 0,
    respawnTimer: 0,
    isBroken: false,
    dx: 0
  });

  // Track previous center X so every step remains fairly reachable via jump + rope swing
  let prevCenterX = 560;
  const minPlayableX = 110;
  const maxPlayableX = TOTAL_CANVAS_WIDTH - 110;

  for (let s = 0; s < totalSectors; s++) {
    const yStart = -s * SECTOR_HEIGHT;
    const stepH = SECTOR_HEIGHT / STEPS_PER_SECTOR;

    for (let i = 1; i <= STEPS_PER_SECTOR; i++) {
      const y = yStart - i * stepH;
      const isCheckpointShelf = i === STEPS_PER_SECTOR;

      if (isCheckpointShelf) {
        platforms.push({
          x: 240,
          y,
          w: 640,
          h: 24,
          type: 'solid',
          baseX: 240,
          moveAmp: 0,
          moveSpeed: 0,
          phase: i,
          brokenTimer: 0,
          respawnTimer: 0,
          isBroken: false,
          dx: 0
        });
        prevCenterX = 560;
        continue;
      }

      const seed = (s * 11 + i * 5 + level.order * 3) % 12;
      let type = 'solid';
      if (level.allowedTypes.includes('ice') && s >= 1 && seed % 5 === 1) type = 'ice';
      if (level.allowedTypes.includes('bounce') && seed % 6 === 2) type = 'bounce';
      if (level.allowedTypes.includes('crumble') && s >= 2 && seed % 5 === 3) type = 'crumble';
      if (level.allowedTypes.includes('moving') && s >= 3 && seed % 5 === 4) type = 'moving';
      if (level.order >= 4 && s >= 5 && seed === 0) type = i % 2 === 0 ? 'crumble' : 'ice';

      const narrowPenalty = Math.min(35, (level.order - 1) * 10 + Math.floor(s / 4) * 5);
      const w =
        type === 'bounce'
          ? Math.max(120, 155 - Math.floor(narrowPenalty * 0.5))
          : type === 'crumble'
            ? Math.max(155, 210 - narrowPenalty)
            : Math.max(175, 250 - narrowPenalty);

      // Alternate left/right cleanly within jumpable horizontal span (~260 px center-to-center)
      const dir = (s + i) % 2 === 0 ? 1 : -1;
      const offset = 150 + ((seed * 37) % 120);
      let targetCenter = prevCenterX + dir * offset;
      if (targetCenter < minPlayableX + w * 0.5) targetCenter = prevCenterX + Math.abs(offset);
      if (targetCenter > maxPlayableX - w * 0.5) targetCenter = prevCenterX - Math.abs(offset);
      targetCenter = Math.max(minPlayableX + w * 0.5, Math.min(maxPlayableX - w * 0.5, targetCenter));

      const moveAmp = type === 'moving' ? Math.min(130, 85 + level.order * 12) : 0;
      const moveSpeed = type === 'moving' ? 1.05 + (s % 4) * 0.22 + (level.order - 1) * 0.12 : 0;
      const baseX = Math.max(
        70 + moveAmp,
        Math.min(TOTAL_CANVAS_WIDTH - 70 - w - moveAmp, Math.round(targetCenter - w * 0.5))
      );

      platforms.push({
        x: baseX,
        y,
        w,
        h: 18,
        type,
        baseX,
        moveAmp,
        moveSpeed,
        phase: s * 0.9 + i * 1.15,
        brokenTimer: 0,
        respawnTimer: 0,
        isBroken: false,
        dx: 0
      });

      prevCenterX = baseX + w * 0.5;

      // Place one collectible star per sector on step 3 or 5
      if (i === 3 || (level.order >= 3 && i === 5)) {
        const starSide = prevCenterX > 560 ? -95 : 95;
        const starX = Math.max(90, Math.min(TOTAL_CANVAS_WIDTH - 90, prevCenterX + starSide));
        stars.push({
          id: `${level.id}-s${s}-i${i}`,
          x: starX,
          y: y - 48,
          r: 13,
          collected: false,
          phase: s * 0.7 + i
        });
      }
    }
  }

  // Summit finish platform
  platforms.push({
    x: 220,
    y: topAltitudeY - 70,
    w: 680,
    h: 28,
    type: 'solid',
    baseX: 220,
    moveAmp: 0,
    moveSpeed: 0,
    phase: 0,
    brokenTimer: 0,
    respawnTimer: 0,
    isBroken: false,
    dx: 0
  });

  const checkpoints = [{ id: 0, labelRu: 'База (0 м)', labelEn: 'Base (0 m)', x: 560, y: -22, reached: true }];
  for (let s = 1; s <= totalSectors; s++) {
    checkpoints.push({
      id: s,
      labelRu: `Чекпоинт ${s} (${s * 60} м)`,
      labelEn: `Checkpoint ${s} (${s * 60} m)`,
      x: 560,
      y: -s * SECTOR_HEIGHT - 22,
      reached: false
    });
  }

  return {
    platforms,
    checkpoints,
    stars,
    totalSectors,
    topAltitudeY
  };
}
