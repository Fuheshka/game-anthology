export const GENRES = ['coop', 'versus', 'turn'];

export const GAMES = [
  {
    id: 'rag-knights',
    mode: 'module',
    entry: './games/rag-knights/index.js',
    genre: 'versus',
    players: 3,
    localOnly: true,
    accent: '#ffbf36',
    scoreMode: 'versus',
    format: { ru: '1–3 игрока · 1 экран', en: '1–3 players · local' },
    title: { ru: 'Тряпичные рыцари', en: 'Ragdoll Knights' },
    description: {
      ru: 'Хватай соперника и бросай за край. Берегись бананов и успей подобрать сковородку первым!',
      en: 'Grab your rival and throw them off the island. Dodge banana peels and race for the frying pan!'
    },
    controls: {
      ru: 'Синий · WASD, F, G, H, пробел. Красный · стрелки, J, K, L, Enter. Фиолетовый · Num 8456, 1, 2, 3, 0. Геймпад · стик, X, Y, B, A.',
      en: 'Blue · WASD, F, G, H, Space. Red · arrows, J, K, L, Enter. Purple · Num 8456, 1, 2, 3, 0. Gamepad · stick, X, Y, B, A.'
    }
  },
  {
    id: 'dungeon-rush',
    mode: 'module',
    entry: './games/dungeon-rush/index.js',
    genre: 'coop',
    players: 3,
    localOnly: true,
    accent: '#ffc158',
    scoreMode: 'min',
    scoreUnit: { ru: 'с', en: 's' },
    format: { ru: '1–3 игрока · геймпады', en: '1–3 players · gamepads' },
    title: { ru: 'Подземелье на скорость', en: 'Dungeon Rush' },
    play: { ru: 'Собрать отряд', en: 'Pick heroes' },
    description: {
      ru: 'Проведите отряд через три главы. Выбирайте маршрут и таланты, торгуйте и победите трёх боссов. Для короткого забега есть спринт.',
      en: 'Lead three heroes through a branching dungeon. Trade, learn talents and beat three bosses, or race through a five-room sprint.'
    },
    controls: {
      ru: 'Q / X режим · WASD / стик · J / X атака · K / Y навык · L / A сундук или воскрешение · Пробел / B рывок · P / Start пауза. Нажмите кнопку на геймпаде, чтобы заменить бота.',
      en: 'Q / X mode · WASD / stick · J / X attack · K / Y skill · L / A chest or revive · Space / B dash · P / Start pause. Press a gamepad button to take over a bot.'
    }
  },
  {
    id: 'drunk-crew',
    mode: 'module',
    entry: './games/drunk-crew/index.js',
    genre: 'coop',
    players: 3,
    localOnly: true,
    accent: '#52e5e9',
    scoreMode: 'max',
    scoreUnit: { ru: 'очк.', en: 'pts' },
    format: { ru: '1–3 игрока · 1 экран', en: '1–3 players · local' },
    title: { ru: 'Пьяный экипаж', en: 'Drunk Crew' },
    play: { ru: 'Собрать экипаж', en: 'Pick crew' },
    description: {
      ru: 'Делите один корабль с друзьями или ботами. Семь режимов от двухминутного боя до экспедиции с улучшениями.',
      en: 'Share a ship with friends or bots. Choose among seven modes, from a two-minute battle to a five-sector expedition with upgrades.'
    },
    controls: {
      ru: 'Пилот · стики и триггеры или стрелки и Shift. Стрелок · правый стик и A/B или мышь и ЛКМ/ПКМ. Инженер · WASD, 1–4 к станции, держите E для ремонта и зарядки, Q для перераспределения энергии, пробел для аварийной починки. P пауза.',
      en: 'Pilot · sticks and triggers or arrows and Shift. Gunner · right stick and A/B or mouse and left/right click. Engineer · WASD, 1–4 to station, hold E to repair and recharge, Q to divert power, Space to patch. P pauses.'
    }
  },
  {
    id: 'dont-drop',
    mode: 'module',
    entry: './games/dont-drop/index.js',
    genre: 'coop',
    players: 2,
    accent: '#38bdf8',
    scoreMode: 'max',
    scoreUnit: { ru: 'м', en: 'm' },
    format: {
      ru: '2 игрока · локально / онлайн',
      en: '2 players · local / online'
    },
    title: {
      ru: 'Неси, не урони!',
      en: "Carry It! Don't Drop!"
    },
    description: {
      ru: 'Кооперативный платформер: донесите вдвоём хрупкий аквариум с рыбкой на общей доске через пропасти и батуты до финиша.',
      en: 'Co-op physics platformer: balance a fragile fishbowl on a shared plank across gaps and bounce pads to the finish.'
    },
    controls: {
      ru: 'Игрок 1: A / D и W (прыжок) · Игрок 2: ← / → и ↑ (прыжок) · R — рестарт.',
      en: 'Player 1: A / D + W (jump) · Player 2: ← / → + ↑ (jump) · R to restart.'
    }
  },
  {
    id: 'cat-catapult',
    mode: 'module',
    entry: './games/cat-catapult/index.js',
    genre: 'coop',
    players: 2,
    accent: '#f472b6',
    scoreMode: 'max',
    scoreUnit: { ru: 'цел.', en: 'hits' },
    format: {
      ru: '2 игрока · локально / онлайн',
      en: '2 players · local / online'
    },
    title: {
      ru: 'Котопульта на шаре',
      en: 'Catapult on a Ball'
    },
    description: {
      ru: 'Кооперативный тир-платформер: один катит и подпрыгивает шаром, второй прицеливается и запускает кота-стрелка по 12 мишеням за 60 секунд.',
      en: 'Co-op physics shooter: Player 1 rolls and bounces the ball while Player 2 aims and launches the gunner cat at 12 targets in 60 seconds.'
    },
    controls: {
      ru: 'И1 (Шар): A / D и W (прыжок) · И2 (Стрелок): ← / → угол, ↑ / ↓ сила, Space / Enter — выстрел · R — рестарт.',
      en: 'P1 (Ball): A / D + W (jump) · P2 (Gunner): ← / → angle, ↑ / ↓ power, Space / Enter — fire · R to restart.'
    }
  },
  {
    id: 'rope-climb',
    mode: 'module',
    entry: './games/rope-climb/index.js',
    genre: 'coop',
    players: 2,
    accent: '#fb7185',
    scoreMode: 'max',
    scoreUnit: { ru: 'м', en: 'm' },
    format: {
      ru: '2 игрока · 4 уровня',
      en: '2 players · 4 levels'
    },
    title: {
      ru: 'Связка на границе',
      en: 'Twin Rope Climb'
    },
    description: {
      ru: 'Вертикальное кооп-восхождение в связке на верёвке по 4 горам (от 360 м до 900 м): ветер, лёд, батуты, хрупкие плиты, якорь и чекпоинты.',
      en: 'Vertical 2P rope-climbing expedition across 4 peaks (360 m to 900 m): wind gusts, ice, bounce pads, crumbling ledges, belay anchors, and checkpoints.'
    },
    controls: {
      ru: 'И1: A/D ход, W прыжок/тяга, S якорь · И2: ←/→ ход, ↑ прыжок/тяга, ↓ якорь · C чекпоинт · R рестарт.',
      en: 'P1: A/D move, W jump/pull, S anchor · P2: ←/→ move, ↑ jump/pull, ↓ anchor · C checkpoint · R restart.'
    }
  },
  {
    id: 'gravi-tether',
    mode: 'module',
    entry: './games/gravi-tether/index.js',
    genre: 'coop',
    players: 2,
    accent: '#2dd4bf',
    scoreMode: 'max',
    scoreUnit: { ru: 'яд.', en: 'cores' },
    format: {
      ru: '2 игрока · 3 экспедиции',
      en: '2 players · 3 routes'
    },
    title: {
      ru: 'Грави-связка',
      en: 'Gravi-Tether'
    },
    description: {
      ru: 'Горизонтальная кооп-экспедиция на энергетическом тросе через 3 маршрута (6–12 этапов): сбор ядер, грави-импульс, батуты, лёд и чекпоинты.',
      en: 'Horizontal 2P tether expedition across 3 routes (6–12 stages): energy cores, tether pulse, bounce pads, ice, and checkpoints.'
    },
    controls: {
      ru: 'И1: A/D, W прыжок, S импульс · И2: ←/→, ↑ прыжок, ↓ импульс · C чекпоинт · R рестарт.',
      en: 'P1: A/D, W jump, S pulse · P2: ←/→, ↑ jump, ↓ pulse · C checkpoint · R restart.'
    }
  },
  {
    id: 'dont-drop-expedition',
    mode: 'module',
    entry: './games/dont-drop-expedition/index.js',
    genre: 'coop',
    players: 2,
    accent: '#fbbf24',
    scoreMode: 'max',
    scoreUnit: { ru: 'м', en: 'm' },
    format: {
      ru: '2 игрока · 12 этапов',
      en: '2 players · 12 stages'
    },
    title: {
      ru: 'Неси, не урони! Великая Экспедиция',
      en: "Don't Drop! Grand Expedition"
    },
    description: {
      ru: 'Большая кооп-экспедиция на 12 этапов: пронесите аквариум с рыбкой через лёд, батуты, хрупкие и движущиеся платформы с чекпоинтами и ремкомплектами.',
      en: '12-stage co-op expedition: balance the fragile fishbowl across ice, bounce pads, crumbling and moving platforms with checkpoints and repair kits.'
    },
    controls: {
      ru: 'И1: A/D, W прыжок, S баланс · И2: ←/→, ↑ прыжок, ↓ баланс · C чекпоинт · R рестарт.',
      en: 'P1: A/D, W jump, S balance · P2: ←/→, ↑ jump, ↓ balance · C checkpoint · R restart.'
    }
  },
  {
    id: 'two-minds',
    mode: 'module',
    entry: './games/two-minds/index.js',
    genre: 'coop',
    players: 2,
    accent: '#a855f7',
    scoreMode: 'max',
    scoreUnit: { ru: 'ур.', en: 'lvl' },
    format: {
      ru: '2 игрока · 5 уровней',
      en: '2 players · 5 levels'
    },
    title: {
      ru: 'Два разума',
      en: 'Two Minds'
    },
    description: {
      ru: 'Кооперативная головоломка на двоих через 5 комнат: толкайте ящики на кнопки 1/2/3, переправляйтесь через телепорты, обходите шипы и откройте двери.',
      en: 'Co-op grid puzzle across 5 chambers: push crates onto buttons 1/2/3, warp through teleporters, dodge spikes, and unlock the exit doors together.'
    },
    controls: {
      ru: 'Красный: W A S D · Синий: ← ↑ → ↓ · Z отмена хода · R рестарт.',
      en: 'Red: W A S D · Blue: ← ↑ → ↓ · Z undo · R restart.'
    }
  },
  {
    id: 'neon-abyss',
    mode: 'module',
    entry: './games/neon-abyss/index.js',
    genre: 'coop',
    players: 2,
    accent: '#ff2e88',
    scoreMode: 'max',
    scoreUnit: { ru: 'очк.', en: 'pts' },
    format: {
      ru: '2 игрока · локально / онлайн',
      en: '2 players · local / online'
    },
    title: {
      ru: 'Неоновая Бездна',
      en: 'Neon Abyss'
    },
    description: {
      ru: 'Кооперативный bullet-hell шутер на 15 волн и 3 босса (плюс бесконечный режим): автоогонь, граза для заряда бомб, 6 видов оружия и воскрешение напарника.',
      en: 'Co-op bullet-hell shooter across 15 waves and 3 bosses (plus endless mode): auto-fire, bullet-graze bomb charging, 6 weapons, and partner revival.'
    },
    controls: {
      ru: 'И1: WASD + Space (бомба) + L-Shift (фокус) · И2: ←↑→↓ + Enter (бомба) + R-Shift (фокус) · Esc/P пауза.',
      en: 'P1: WASD + Space (bomb) + L-Shift (focus) · P2: Arrows + Enter (bomb) + R-Shift (focus) · Esc/P pause.'
    }
  },
  {
    id: 'rhythm-duel',
    mode: 'module',
    entry: './games/rhythm-duel/index.js',
    genre: 'versus',
    players: 2,
    accent: '#b44bff',
    scoreMode: 'max',
    scoreUnit: { ru: 'очк.', en: 'pts' },
    format: {
      ru: '2 игрока · 1 экран',
      en: '2 players · local'
    },
    title: {
      ru: 'Ритм-дуэль',
      en: 'Rhythm Duel'
    },
    description: {
      ru: 'Музыкальная дуэль на одном экране: 4 трека, 3 сложности, синтезированная музыка. Держите комбо, не роняйте шкалу жизни и переиграйте соперника на четыре дорожки, а в кооп-режиме вдвоём держите общий счёт.',
      en: 'One-screen music duel: 4 tracks, 3 difficulties, synthesized music. Hold your combo, protect your life bar and outscore your rival across four lanes, or team up in co-op to chase a shared score.'
    },
    controls: {
      ru: 'И1: A S D F · И2: ← ↓ ↑ → · Esc/P пауза · R рестарт.',
      en: 'P1: A S D F · P2: ← ↓ ↑ → · Esc/P pause · R restart.'
    }
  },
  {
    id: 'dont-wake-patient',
    mode: 'module',
    entry: './games/dont-wake-patient/index.js',
    genre: 'coop',
    players: 3,
    accent: '#57e389',
    scoreMode: 'max',
    scoreUnit: { ru: 'очк.', en: 'pts' },
    format: {
      ru: '1–3 игрока · 5 смен',
      en: '1–3 players · 5 shifts'
    },
    title: {
      ru: 'Не разбуди пациента',
      en: "Don't Wake the Patient"
    },
    description: {
      ru: 'Стелс-кооп на 5 больничных смен: несите спящих пациентов разных типов вдвоём или втроём через стекло, лужи, скрип и лучи датчиков с динамическими тенями фонариков.',
      en: '5-shift stealth co-op: carry sleeping patient archetypes through creaky floors, broken glass, puddles, and motion sensors with raycasted flashlight shadows.'
    },
    controls: {
      ru: 'P1: геймпад 1 / стрелки + Enter + RShift + M · P2: геймпад 2 / IJKL + O + U + P · P3: WASD + E + LShift + Q · F свет · R рестарт.',
      en: 'P1: pad 1 / Arrows + Enter + RShift + M · P2: pad 2 / IJKL + O + U + P · P3: WASD + E + LShift + Q · F lights · R restart.'
    }
  },
  {
    id: 'rocketball',
    mode: 'iframe',
    entry: './games/rocketball/index.html',
    genre: 'versus',
    players: 4,
    accent: '#ffd75e',
    scoreMode: 'max',
    scoreUnit: { ru: 'гол.', en: 'goals' },
    format: {
      ru: '1–4 игрока · боты · геймпады',
      en: '1–4 players · bots · gamepads'
    },
    title: {
      ru: 'Ракетбол',
      en: 'Rocketball'
    },
    description: {
      ru: 'Аркадный кибер-футбол (FFA 3P, 2v2, 1v1) со скошенными углами, мощным ударом с рывка, буст-падами, бонусами (Турбо, Гигант, Магнит, Нова), овертаймом и умными ботами.',
      en: 'Arcade cyber-arena ball (FFA 3P, 2v2, 1v1) with chamfered walls, dash power-shots, boost pads, power-ups (Turbo, Giant, Magnet, Nova), golden-goal overtime, and AI bots.'
    },
    controls: {
      ru: 'P1: стрелки + Enter / Геймпад 1 · P2: WASD + Space / Геймпад 2 · P3: IJKL + O / Геймпад 3 · P4: TFGH + Y · P пауза · R рестарт · M звук.',
      en: 'P1: Arrows + Enter / Pad 1 · P2: WASD + Space / Pad 2 · P3: IJKL + O / Pad 3 · P4: TFGH + Y · P pause · R restart · M mute.'
    }
  }
];

/**
 * Validates game registry definitions for uniqueness and required fields.
 * @param {Array<object>} games
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateRegistry(games) {
  const errors = [];
  const seen = new Set();

  if (!Array.isArray(games) || games.length === 0) {
    return { ok: false, errors: ['Registry must be a non-empty array'] };
  }

  for (const game of games) {
    if (!game || typeof game.id !== 'string' || !/^[a-z0-9-]+$/.test(game.id)) {
      errors.push(`Invalid game id: ${String(game?.id)}`);
      continue;
    }
    if (seen.has(game.id)) {
      errors.push(`Duplicate game id: ${game.id}`);
    }
    seen.add(game.id);

    if (!['module', 'iframe'].includes(game.mode)) {
      errors.push(`Game ${game.id}: unsupported mode "${game.mode}"`);
    }
    if (typeof game.entry !== 'string' || game.entry.length === 0) {
      errors.push(`Game ${game.id}: missing entry path`);
    }
    if (!GENRES.includes(game.genre)) {
      errors.push(`Game ${game.id}: invalid genre "${game.genre}"`);
    }
    if (!game.title?.ru || !game.title?.en) {
      errors.push(`Game ${game.id}: missing ru/en title`);
    }
    if (!game.description?.ru || !game.description?.en) {
      errors.push(`Game ${game.id}: missing ru/en description`);
    }
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Finds a game definition by slug id.
 * @param {string | null | undefined} id
 * @param {Array<object>} [games]
 * @returns {object | null}
 */
export function getGameById(id, games = GAMES) {
  if (!id) return null;
  return games.find((game) => game.id === id) ?? null;
}

/**
 * Filters games by genre and free-text query in the active language.
 * @param {Array<object>} games
 * @param {{ genre?: string, query?: string, lang?: string }} options
 * @returns {Array<object>}
 */
export function filterGames(games, { genre = 'all', query = '', lang = 'ru' } = {}) {
  const normalizedQuery = query.trim().toLowerCase();
  return games.filter((game) => {
    if (genre !== 'all' && game.genre !== genre) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const haystack = [
      game.id,
      game.title?.[lang] ?? '',
      game.title?.en ?? '',
      game.title?.ru ?? '',
      game.description?.[lang] ?? '',
      game.format?.[lang] ?? ''
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}
