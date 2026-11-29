export const MESSAGES = {
  ru: {
    appTitle: 'Игры на двоих',
    appSubtitle: 'Локальные мини-игры для двоих на одном экране: общая клавиатура, hotseat и тач',
    backToCatalog: 'К списку игр',
    searchPlaceholder: 'Найти игру для двоих...',
    allGenres: 'Все',
    genreCoop: 'Кооп',
    genreVersus: 'Дуэль',
    genreTurn: 'По очереди',
    play: 'Играть вдвоём',
    restart: 'Заново',
    controlsTitle: 'Управление',
    bestScore: 'Рекорд пары',
    bestTime: 'Лучшее время',
    noRecord: 'Нет рекорда',
    gamesCount: 'Игр на полке',
    soundOn: 'Звук вкл',
    soundOff: 'Звук выкл',
    emptySearch: 'По этому запросу игр не нашлось. Попробуй сбросить фильтр.',
    resetFilters: 'Сбросить фильтр',
    gameNotFound: 'Игра с таким адресом не найдена в каталоге.',
    loadError: 'Не удалось запустить модуль игры.',
    scoreLabel: 'Счёт',
    p1Label: 'Игрок 1',
    p2Label: 'Игрок 2',
    statusReady: 'Готовы к игре'
  },
  en: {
    appTitle: 'Two-Player Anthology',
    appSubtitle: 'Local two-player mini-games on one screen: shared keyboard, hotseat, and touch',
    backToCatalog: 'All games',
    searchPlaceholder: 'Search 2P games...',
    allGenres: 'All',
    genreCoop: 'Co-op',
    genreVersus: 'Versus',
    genreTurn: 'Turn-based',
    play: 'Play 2P',
    restart: 'Restart',
    controlsTitle: 'Controls',
    bestScore: 'Team best',
    bestTime: 'Best time',
    noRecord: 'No record yet',
    gamesCount: 'Games on shelf',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    emptySearch: 'No games match that filter yet.',
    resetFilters: 'Reset filter',
    gameNotFound: 'No game with this slug exists in the catalog.',
    loadError: 'Failed to load this game module.',
    scoreLabel: 'Score',
    p1Label: 'Player 1',
    p2Label: 'Player 2',
    statusReady: 'Ready for 2 players'
  }
};

/**
 * Resolves initial interface language from browser locale or stored value.
 * @param {string} [navigatorLang]
 * @returns {'ru' | 'en'}
 */
export function detectLanguage(navigatorLang = 'en') {
  return String(navigatorLang).toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

/**
 * Translates a UI key for the active language.
 * @param {'ru' | 'en'} lang
 * @param {string} key
 * @returns {string}
 */
export function translate(lang, key) {
  const table = MESSAGES[lang] ?? MESSAGES.en;
  return table[key] ?? MESSAGES.en[key] ?? key;
}
