export const WORLD_W = 1024;
export const WORLD_H = 576;
export const WALL_THICKNESS = 14;

export const OUTER_WALLS = [
  { x: 0, y: 0, w: WORLD_W, h: WALL_THICKNESS, kind: 'wall' },
  { x: 0, y: WORLD_H - WALL_THICKNESS, w: WORLD_W, h: WALL_THICKNESS, kind: 'wall' },
  { x: 0, y: 0, w: WALL_THICKNESS, h: WORLD_H, kind: 'wall' },
  { x: WORLD_W - WALL_THICKNESS, y: 0, w: WALL_THICKNESS, h: WORLD_H, kind: 'wall' }
];

export const LEVELS = [
  {
    id: 'quiet-ward',
    name: { ru: 'Тихая палата', en: 'Quiet Ward' },
    subtitle: { ru: 'Смена 1 · Обучение', en: 'Shift 1 · Onboarding' },
    parTime: 75,
    flicker: false,
    delivery: { x: 814, y: 178, w: 160, h: 220 },
    spawns: [
      { x: 350, y: 495 },
      { x: 465, y: 495 },
      { x: 580, y: 495 }
    ],
    beds: [
      { x: 110, y: 140, type: 'normal' },
      { x: 110, y: 288, type: 'normal' },
      { x: 110, y: 436, type: 'normal' }
    ],
    walls: [
      { x: 360, y: 245, w: 280, h: 36, kind: 'desk' },
      { x: 230, y: 105, w: 44, h: 110, kind: 'cabinet' },
      { x: 230, y: 365, w: 44, h: 110, kind: 'cabinet' },
      { x: 700, y: 90, w: 44, h: 140, kind: 'cabinet' },
      { x: 700, y: 346, w: 44, h: 140, kind: 'cabinet' }
    ],
    hazards: [
      { kind: 'creak', x: 440, y: 115, w: 120, h: 75 },
      { kind: 'creak', x: 440, y: 355, w: 120, h: 75 }
    ],
    sensors: [],
    pickups: [
      { x: 500, y: 205, kind: 'sedative' }
    ]
  },
  {
    id: 'glass-corridor',
    name: { ru: 'Стеклянный коридор', en: 'Glass Corridor' },
    subtitle: { ru: 'Смена 2 · Тяжёлые и чуткие', en: 'Shift 2 · Heavy & Light' },
    parTime: 95,
    flicker: false,
    delivery: { x: 820, y: 60, w: 155, h: 160 },
    spawns: [
      { x: 120, y: 500 },
      { x: 205, y: 500 },
      { x: 290, y: 500 }
    ],
    beds: [
      { x: 105, y: 120, type: 'normal' },
      { x: 105, y: 255, type: 'light' },
      { x: 350, y: 120, type: 'heavy' },
      { x: 580, y: 455, type: 'normal' }
    ],
    walls: [
      { x: 220, y: 14, w: 36, h: 250, kind: 'wall' },
      { x: 455, y: 195, w: 36, h: 270, kind: 'wall' },
      { x: 690, y: 260, w: 210, h: 36, kind: 'desk' },
      { x: 690, y: 296, w: 36, h: 160, kind: 'cabinet' }
    ],
    hazards: [
      { kind: 'glass', x: 280, y: 340, w: 140, h: 90 },
      { kind: 'glass', x: 525, y: 95, w: 130, h: 85 },
      { kind: 'creak', x: 525, y: 290, w: 125, h: 80 }
    ],
    sensors: [],
    pickups: [
      { x: 350, y: 495, kind: 'sedative' }
    ]
  },
  {
    id: 'sleep-lab',
    name: { ru: 'Отделение сна', en: 'Sleep Lab' },
    subtitle: { ru: 'Смена 3 · Лужи и датчик', en: 'Shift 3 · Puddles & Sensor' },
    parTime: 105,
    flicker: false,
    delivery: { x: 820, y: 355, w: 155, h: 170 },
    spawns: [
      { x: 130, y: 505 },
      { x: 220, y: 505 },
      { x: 310, y: 505 }
    ],
    beds: [
      { x: 105, y: 115, type: 'normal' },
      { x: 105, y: 255, type: 'light' },
      { x: 485, y: 115, type: 'heavy' },
      { x: 525, y: 455, type: 'wanderer' }
    ],
    walls: [
      { x: 245, y: 80, w: 36, h: 190, kind: 'wall' },
      { x: 245, y: 345, w: 150, h: 34, kind: 'desk' },
      { x: 590, y: 14, w: 36, h: 175, kind: 'wall' },
      { x: 590, y: 270, w: 170, h: 34, kind: 'cabinet' }
    ],
    hazards: [
      { kind: 'puddle', x: 350, y: 145, w: 145, h: 80 },
      { kind: 'creak', x: 430, y: 340, w: 120, h: 75 },
      { kind: 'puddle', x: 655, y: 375, w: 120, h: 85 }
    ],
    sensors: [
      {
        x: 760,
        y: 90,
        baseAngle: Math.PI * 0.72,
        sweepAngle: 0.52,
        speed: 1.05,
        range: 265,
        halfFov: 0.34
      }
    ],
    pickups: [
      { x: 420, y: 255, kind: 'sedative' }
    ]
  },
  {
    id: 'night-rounds',
    name: { ru: 'Ночной обход', en: 'Night Rounds' },
    subtitle: { ru: 'Смена 4 · Двойной контроль', en: 'Shift 4 · Dual Sweep' },
    parTime: 125,
    flicker: false,
    delivery: { x: 825, y: 185, w: 150, h: 205 },
    spawns: [
      { x: 455, y: 505 },
      { x: 535, y: 505 },
      { x: 615, y: 505 }
    ],
    beds: [
      { x: 105, y: 110, type: 'light' },
      { x: 105, y: 288, type: 'normal' },
      { x: 105, y: 465, type: 'heavy' },
      { x: 385, y: 105, type: 'light' },
      { x: 655, y: 105, type: 'wanderer' }
    ],
    walls: [
      { x: 230, y: 150, w: 36, h: 145, kind: 'cabinet' },
      { x: 230, y: 365, w: 36, h: 115, kind: 'cabinet' },
      { x: 420, y: 205, w: 220, h: 36, kind: 'desk' },
      { x: 420, y: 345, w: 155, h: 36, kind: 'desk' },
      { x: 725, y: 90, w: 36, h: 130, kind: 'wall' },
      { x: 725, y: 360, w: 36, h: 130, kind: 'wall' }
    ],
    hazards: [
      { kind: 'glass', x: 295, y: 130, w: 110, h: 75 },
      { kind: 'puddle', x: 300, y: 370, w: 105, h: 80 },
      { kind: 'creak', x: 595, y: 270, w: 110, h: 85 }
    ],
    sensors: [
      {
        x: 320,
        y: 36,
        baseAngle: Math.PI * 0.5,
        sweepAngle: 0.65,
        speed: 1.15,
        range: 235,
        halfFov: 0.3
      },
      {
        x: 710,
        y: 540,
        baseAngle: -Math.PI * 0.55,
        sweepAngle: 0.55,
        speed: 1.25,
        range: 245,
        halfFov: 0.3
      }
    ],
    pickups: [
      { x: 340, y: 290, kind: 'sedative' },
      { x: 655, y: 420, kind: 'sedative' }
    ]
  },
  {
    id: 'icu-chaos',
    name: { ru: 'Реанимация', en: 'ICU Chaos' },
    subtitle: { ru: 'Смена 5 · Сбои питания', en: 'Shift 5 · Power Flicker' },
    parTime: 145,
    flicker: true,
    delivery: { x: 828, y: 195, w: 148, h: 186 },
    spawns: [
      { x: 430, y: 288 },
      { x: 500, y: 288 },
      { x: 570, y: 288 }
    ],
    beds: [
      { x: 100, y: 98, type: 'light' },
      { x: 100, y: 288, type: 'heavy' },
      { x: 100, y: 478, type: 'light' },
      { x: 350, y: 100, type: 'wanderer' },
      { x: 350, y: 476, type: 'heavy' },
      { x: 640, y: 100, type: 'normal' }
    ],
    walls: [
      { x: 220, y: 14, w: 36, h: 155, kind: 'wall' },
      { x: 220, y: 240, w: 36, h: 105, kind: 'cabinet' },
      { x: 220, y: 415, w: 36, h: 147, kind: 'wall' },
      { x: 475, y: 135, w: 36, h: 95, kind: 'cabinet' },
      { x: 475, y: 348, w: 36, h: 95, kind: 'cabinet' },
      { x: 685, y: 180, w: 36, h: 215, kind: 'wall' }
    ],
    hazards: [
      { kind: 'glass', x: 285, y: 190, w: 120, h: 75 },
      { kind: 'puddle', x: 285, y: 325, w: 120, h: 75 },
      { kind: 'creak', x: 545, y: 120, w: 110, h: 75 },
      { kind: 'glass', x: 545, y: 390, w: 110, h: 75 }
    ],
    sensors: [
      {
        x: 580,
        y: 36,
        baseAngle: Math.PI * 0.5,
        sweepAngle: 0.62,
        speed: 1.35,
        range: 235,
        halfFov: 0.31
      },
      {
        x: 620,
        y: 540,
        baseAngle: -Math.PI * 0.5,
        sweepAngle: 0.62,
        speed: 1.35,
        range: 235,
        halfFov: 0.31
      }
    ],
    pickups: [
      { x: 350, y: 288, kind: 'sedative' },
      { x: 630, y: 475, kind: 'sedative' }
    ]
  }
];
