export const TOTAL_STAGES = 12;
export const STAGE_LEN = 1000;
export const FINISH_X = TOTAL_STAGES * STAGE_LEN; // 12000

export const BIOMES = [
  {
    name: { ru: '1. Складской причал', en: '1. Warehouse Pier' },
    bg: '#171e30',
    strip: '#1e2840',
    accent: '#60a5fa'
  },
  {
    name: { ru: '2. Уступы мостостроителей', en: '2. Bridge Builders' },
    bg: '#192238',
    strip: '#222f4d',
    accent: '#38bdf8'
  },
  {
    name: { ru: '3. Батутный полигон', en: '3. Bounce Proving Ground' },
    bg: '#15292e',
    strip: '#1d383f',
    accent: '#34d399'
  },
  {
    name: { ru: '4. Хрупкие галереи', en: '4. Fragile Galleries' },
    bg: '#241a34',
    strip: '#312347',
    accent: '#c084fc'
  },
  {
    name: { ru: '5. Ледяной перевал', en: '5. Ice Pass' },
    bg: '#13273b',
    strip: '#1b3652',
    accent: '#22d3ee'
  },
  {
    name: { ru: '6. Качающиеся переправы', en: '6. Shifting Crossings' },
    bg: '#281f17',
    strip: '#382b1f',
    accent: '#fbbf24'
  },
  {
    name: { ru: '7. Глубокий каньон', en: '7. Deep Canyon' },
    bg: '#1b223b',
    strip: '#252f52',
    accent: '#818cf8'
  },
  {
    name: { ru: '8. Ступени синхрона', en: '8. Sync Steps' },
    bg: '#27182d',
    strip: '#372140',
    accent: '#f472b6'
  },
  {
    name: { ru: '9. Лавинный склон', en: '9. Avalanche Slope' },
    bg: '#2b1820',
    strip: '#3d212d',
    accent: '#fb7185'
  },
  {
    name: { ru: '10. Парящие доки', en: '10. Floating Docks' },
    bg: '#162834',
    strip: '#1f3848',
    accent: '#2dd4bf'
  },
  {
    name: { ru: '11. Испытание маятников', en: '11. Pendulum Trial' },
    bg: '#262018',
    strip: '#362d21',
    accent: '#facc15'
  },
  {
    name: { ru: '12. Цитадель Финала', en: '12. Citadel of Finish' },
    bg: '#142b2f',
    strip: '#1c3c42',
    accent: '#4ade80'
  }
];

function makePlatform({ x, y, w, h, type, moveAmpX = 0, moveSpeed = 0, phase = 0 }) {
  return {
    x,
    y,
    w,
    h,
    type,
    baseX: x,
    baseY: y,
    moveAmpX,
    moveAmpY: 0,
    moveSpeed,
    phase,
    dx: 0,
    dy: 0,
    crumbleTimer: 0,
    respawnTimer: 0,
    broken: false
  };
}

/**
 * Builds the 12-stage expedition world with non-overlapping platforms,
 * guaranteed reachable gaps, checkpoints, coins, and tank repair pickups.
 */
export function buildExpeditionWorld() {
  const platforms = [];
  const checkpoints = [];
  const coins = [];
  const repairPickups = [];

  // Starting dock: [-220, 440]
  platforms.push(
    makePlatform({
      x: -220,
      y: 460,
      w: 660,
      h: 180,
      type: 'solid'
    })
  );

  for (let s = 0; s < TOTAL_STAGES; s++) {
    const sx = s * STAGE_LEN;

    checkpoints.push({
      id: s,
      x: sx + 140,
      y: s === 0 ? 460 : 440,
      label: BIOMES[s].name,
      reached: s === 0
    });

    // Safe checkpoint landing platform for stages 2..12: [sx+50, sx+280]
    if (s > 0) {
      platforms.push(
        makePlatform({
          x: sx + 50,
          y: 440,
          w: 230,
          h: 190,
          type: 'solid'
        })
      );
    }

    // Tank repair kit every 2 stages
    if (s > 0 && s % 2 === 0) {
      repairPickups.push({
        x: sx + 165,
        y: 395,
        r: 14,
        collected: false,
        heal: 35,
        phase: s * 0.9
      });
    }

    const segs = s === 0 ? 3 : 4;
    const startX = sx + (s === 0 ? 500 : 340);
    const step = s === 0 ? 160 : 155;

    for (let i = 0; i < segs; i++) {
      const slotX = startX + i * step;
      const wave = Math.sin(s * 1.15 + i * 1.65) * 38 - ((i + s) % 2) * 24;
      const py = Math.max(285, Math.min(445, 420 + wave));

      let pType = 'solid';
      if ((s === 2 && i === 1) || (s >= 2 && (s + i) % 5 === 2)) pType = 'bounce';
      else if (s >= 3 && (s * 2 + i) % 4 === 1) pType = 'crumble';
      else if (s >= 4 && (s + i * 2) % 4 === 3) pType = 'ice';
      else if (s >= 5 && (s + i) % 3 === 0) pType = 'moving';

      let pw = 120;
      let moveAmpX = 0;
      let moveSpeed = 0;
      let px = slotX;

      if (pType === 'bounce') {
        pw = 96;
      } else if (pType === 'crumble') {
        pw = 114;
      } else if (pType === 'moving') {
        pw = 100;
        moveAmpX = 24;
        moveSpeed = 1.25;
        px = slotX + 24;
      }

      platforms.push(
        makePlatform({
          x: px,
          y: py,
          w: pw,
          h: 170,
          type: pType,
          moveAmpX,
          moveSpeed,
          phase: s * 1.1 + i * 1.5
        })
      );

      // Two coins above each platform
      for (let c = 0; c < 2; c++) {
        coins.push({
          x: px + pw * (0.28 + c * 0.44),
          y: py - 56 - (c % 2) * 14,
          r: 9,
          collected: false,
          phase: s + i + c * 1.4
        });
      }
    }
  }

  // Finish citadel platform: [11980, 12480]
  platforms.push(
    makePlatform({
      x: FINISH_X - 20,
      y: 410,
      w: 500,
      h: 200,
      type: 'solid'
    })
  );

  return { platforms, checkpoints, coins, repairPickups };
}
