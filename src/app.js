import { GAMES, GENRES, filterGames, getGameById } from './core/registry.js';
import { buildGameHash, parseRoomFromHash, parseRoute } from './core/router.js';
import { detectLanguage, translate } from './core/i18n.js';
import { createScoreStore } from './core/storage.js';
import { createAudioEngine } from './core/audio.js';
import { createNetManager } from './core/net.js';
import { renderCartridgeSvg } from './ui/cartridgeArt.js';
import { createOnlinePanel } from './ui/onlinePanel.js';

const GENRE_I18N_KEY = {
  all: 'allGenres',
  coop: 'genreCoop',
  versus: 'genreVersus',
  turn: 'genreTurn'
};

const store = createScoreStore();
const initialLang = store.getPref('lang', detectLanguage(navigator.language));
const initialMuted = store.getPref('muted', false);
const audio = createAudioEngine(initialMuted);
const net = createNetManager();

const state = {
  lang: initialLang === 'ru' ? 'ru' : 'en',
  genre: 'all',
  query: '',
  activeGame: null,
  activeInstance: null
};

const els = {
  catalogView: document.querySelector('[data-view="catalog"]'),
  stageView: document.querySelector('[data-view="game"]'),
  backBtn: document.querySelector('[data-role="back-btn"]'),
  soundBtn: document.querySelector('[data-role="sound-btn"]'),
  langBtn: document.querySelector('[data-role="lang-btn"]'),
  randomGame: document.querySelector('[data-role="random-game"]'),
  searchInput: document.querySelector('[data-role="search-input"]'),
  genreTabs: document.querySelector('[data-role="genre-tabs"]'),
  catalogGrid: document.querySelector('[data-role="catalog-grid"]'),
  emptyState: document.querySelector('[data-role="empty-state"]'),
  resetFiltersBtn: document.querySelector('[data-role="reset-filters"]'),
  stageTitle: document.querySelector('[data-role="stage-title"]'),
  stageStatus: document.querySelector('[data-role="stage-status"]'),
  hudScoreLabel: document.querySelector('[data-role="hud-score-label"]'),
  hudScoreValue: document.querySelector('[data-role="hud-score-value"]'),
  hudBestLabel: document.querySelector('[data-role="hud-best-label"]'),
  hudBestValue: document.querySelector('[data-role="hud-best-value"]'),
  restartBtn: document.querySelector('[data-role="restart-btn"]'),
  fullscreenBtn: document.querySelector('[data-role="fullscreen-btn"]'),
  fsExitBtn: document.querySelector('[data-role="fs-exit-btn"]'),
  consoleWell: document.querySelector('.console-well'),
  modeSwitch: document.querySelector('[data-role="mode-switch"]'),
  onlinePanel: document.querySelector('[data-role="online-panel"]'),
  gameMount: document.querySelector('[data-role="game-mount"]'),
  stageControls: document.querySelector('[data-role="stage-controls"]')
};

const onlinePanel = createOnlinePanel({
  container: els.onlinePanel,
  net,
  getLang: () => state.lang,
  translate,
  getActiveGameId: () => state.activeGame?.id ?? null,
  audio
});

function syncModeUi() {
  const snap = net.getSnapshot();
  els.modeSwitch.querySelectorAll('[data-play-mode]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.playMode === snap.mode);
  });
  els.stageView.classList.toggle('is-online-host', snap.mode === 'online' && snap.role === 'host');
  els.stageView.classList.toggle('is-online-guest', snap.mode === 'online' && snap.role === 'guest');

  if (state.activeGame) {
    if (snap.mode === 'online') {
      if (snap.connected) {
        els.stageControls.textContent =
          snap.role === 'guest' ? t('onlineControlsGuest') : t('onlineControlsHost');
      } else if (snap.role === 'host') {
        els.stageControls.textContent = t('onlineControlsWaiting');
      } else {
        els.stageControls.textContent = t('onlineJoining');
      }
    } else {
      els.stageControls.textContent = state.activeGame.controls?.[state.lang] ?? '';
    }
  }
  onlinePanel.render();
}

net.onStatus(syncModeUi);

function t(key) {
  return translate(state.lang, key);
}

function formatBest(game) {
  if (game.scoreMode === 'versus') {
    const rec = store.getMatchRecord(game.id);
    if (rec.p1 === 0 && rec.p2 === 0 && rec.draws === 0) {
      return '';
    }
    return `P1 ${rec.p1} : ${rec.p2} P2`;
  }
  const best = store.getBest(game.id);
  if (best <= 0) return '';
  const unit = game.scoreUnit?.[state.lang] ?? '';
  return unit ? `${best} ${unit}` : String(best);
}

function applyStaticTranslations() {
  document.documentElement.lang = state.lang;
  document.title = t('appTitle');
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  els.searchInput.placeholder = t('searchPlaceholder');
  els.searchInput.setAttribute('aria-label', t('searchPlaceholder'));
  els.resetFiltersBtn.textContent = t('resetFilters');
  els.soundBtn.textContent = audio.isMuted() ? t('soundOff') : t('soundOn');
  els.soundBtn.setAttribute('aria-pressed', String(audio.isMuted()));
  els.langBtn.textContent = state.lang === 'ru' ? 'EN' : 'RU';
  syncFullscreenUi();
}

function renderGenreTabs() {
  const options = ['all', ...GENRES.filter(genre => GAMES.some(game => game.genre === genre))];
  els.genreTabs.innerHTML = '';
  for (const genre of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn btn-pill ${state.genre === genre ? 'is-active' : ''}`;
    btn.dataset.genre = genre;
    btn.setAttribute('aria-pressed', String(state.genre === genre));
    btn.textContent = t(GENRE_I18N_KEY[genre]);
    if (genre === 'all') {
      const count = document.createElement('span');
      count.textContent = String(GAMES.length);
      btn.append(count);
    }
    els.genreTabs.appendChild(btn);
  }
}

function renderCatalog() {
  const items = filterGames(GAMES, {
    genre: state.genre,
    query: state.query,
    lang: state.lang
  });

  els.randomGame.disabled = !items.length;
  els.catalogGrid.innerHTML = '';
  els.emptyState.classList.toggle('is-hidden', items.length > 0);

  for (const game of items) {
    const card = document.createElement('article');
    card.className = 'cartridge-card';
    card.style.setProperty('--card-accent', game.accent);

    const bestLabel = formatBest(game);
    const genreText = t(GENRE_I18N_KEY[game.genre] ?? 'allGenres');
    const formatText = game.format?.[state.lang] ?? '2P';

    card.innerHTML = `
      <div class="cart-art">${renderCartridgeSvg(game)}</div>
      <div class="cart-meta">
        <div class="cart-badges">
          <span class="cart-genre">${genreText}</span>
          <span class="cart-format">${formatText}</span>
        </div>
        ${bestLabel ? `<span class="cart-best">${bestLabel}</span>` : ''}
      </div>
      <h2 class="cart-title" id="title-${game.id}">${game.title[state.lang]}</h2>
      <p class="cart-desc">${game.description[state.lang]}</p>
      <a class="cart-play" id="play-${game.id}" href="${buildGameHash(game.id)}"
         aria-labelledby="play-${game.id} title-${game.id}">${game.play?.[state.lang] ?? t('play')}</a>
    `;
    els.catalogGrid.appendChild(card);
  }
}

function isNativeFullscreen() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function isStageFullscreen() {
  return isNativeFullscreen() || els.consoleWell?.classList.contains('is-pseudo-fullscreen');
}

function syncFullscreenUi() {
  if (!els.consoleWell || !els.fullscreenBtn) return;
  const active = isStageFullscreen();
  els.consoleWell.classList.toggle('is-fullscreen', active);
  els.fullscreenBtn.textContent = active ? t('fullscreenExit') : t('fullscreenEnter');
  els.fullscreenBtn.setAttribute('aria-pressed', String(active));

  const frame = els.gameMount.querySelector('.stage-iframe');
  if (frame && active) {
    frame.style.height = '';
  }
}

async function enterFullscreen() {
  if (!els.consoleWell) return;
  const req = els.consoleWell.requestFullscreen || els.consoleWell.webkitRequestFullscreen;
  if (typeof req === 'function') {
    try {
      await req.call(els.consoleWell);
      syncFullscreenUi();
      return;
    } catch {
      // Fallback to CSS pseudo-fullscreen if blocked by browser policy
    }
  }
  els.consoleWell.classList.add('is-pseudo-fullscreen');
  syncFullscreenUi();
  window.dispatchEvent(new Event('resize'));
}

async function exitFullscreen() {
  if (isNativeFullscreen()) {
    const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
    if (typeof exitFn === 'function') {
      try {
        await exitFn.call(document);
      } catch {
        // Ignore exit error
      }
    }
  }
  els.consoleWell?.classList.remove('is-pseudo-fullscreen');
  syncFullscreenUi();
  window.dispatchEvent(new Event('resize'));
}

function toggleFullscreen() {
  if (isStageFullscreen()) {
    exitFullscreen();
  } else {
    enterFullscreen();
  }
}

function unmountActiveGame() {
  if (state.activeInstance && typeof state.activeInstance.unmount === 'function') {
    state.activeInstance.unmount();
  }
  state.activeInstance = null;
  state.activeGame = null;
  els.gameMount.innerHTML = '';
}

function updateBestHud(game) {
  if (game.scoreMode === 'versus') {
    const rec = store.getMatchRecord(game.id);
    els.hudScoreLabel.textContent = t('p1Label');
    els.hudScoreValue.textContent = String(rec.p1);
    els.hudBestLabel.textContent = t('p2Label');
    els.hudBestValue.textContent = String(rec.p2);
    return;
  }
  els.hudBestLabel.textContent = game.scoreMode === 'min' ? t('bestTime') : t('bestScore');
  const best = store.getBest(game.id);
  const unit = game.scoreUnit?.[state.lang] ?? '';
  els.hudBestValue.textContent = best > 0 ? `${best}${unit ? ` ${unit}` : ''}` : '—';
}

async function openGame(gameId, { room = null } = {}) {
  const game = getGameById(gameId);
  if (game?.localOnly) room = null;
  const switchingGame = state.activeGame?.id !== gameId;
  unmountActiveGame();

  if ((switchingGame && !room) || game?.localOnly) {
    net.setMode('local');
  }

  if (!game) {
    window.location.hash = '#/';
    return;
  }

  state.activeGame = game;
  els.modeSwitch.classList.toggle('is-hidden', Boolean(game.localOnly));
  els.catalogView.classList.add('is-hidden');
  els.stageView.classList.remove('is-hidden');
  els.backBtn.classList.remove('is-hidden');

  els.stageTitle.textContent = game.title[state.lang];
  els.stageStatus.textContent = t('statusReady');
  els.hudScoreLabel.textContent = t('scoreLabel');
  els.hudScoreValue.textContent = '0';
  updateBestHud(game);
  syncModeUi();

  if (room) {
    const snap = net.getSnapshot();
    if (!snap.connected || snap.roomCode !== room) {
      net.joinRoom(room);
    }
  }

  if (game.mode === 'iframe') {
    const frame = document.createElement('iframe');
    frame.className = 'stage-iframe';
    frame.src = game.entry;
    frame.title = game.title[state.lang];
    frame.setAttribute('loading', 'eager');
    frame.setAttribute('allowfullscreen', '');
    frame.setAttribute('allow', 'fullscreen; gamepad');

    let resizeObserver = null;
    const fitIframeHeight = () => {
      if (isStageFullscreen()) {
        frame.style.height = '';
        return;
      }
      try {
        const doc = frame.contentDocument;
        if (!doc) return;
        const measured = Math.max(
          doc.documentElement?.scrollHeight || 0,
          doc.body?.scrollHeight || 0
        );
        if (measured > 0) {
          frame.style.height = `${Math.max(600, measured)}px`;
        }
      } catch {
        // Ignore cross-origin frame access
      }
    };

    frame.addEventListener('load', () => {
      fitIframeHeight();
      try {
        const doc = frame.contentDocument;
        if (doc && typeof ResizeObserver === 'function') {
          resizeObserver = new ResizeObserver(fitIframeHeight);
          resizeObserver.observe(doc.documentElement);
        }
      } catch {
        // Ignore cross-origin frame access
      }
    });

    els.gameMount.appendChild(frame);
    state.activeInstance = {
      restart() {
        frame.src = game.entry;
      },
      unmount() {
        if (resizeObserver) {
          resizeObserver.disconnect();
          resizeObserver = null;
        }
        frame.src = 'about:blank';
      }
    };
    return;
  }

  try {
    const mod = await import(`../${game.entry.replace(/^\.\//, '')}`);
    // Guard against rapid navigation while module was loading
    if (state.activeGame?.id !== game.id) return;

    state.activeInstance = mod.mount(els.gameMount, {
      lang: state.lang,
      audio,
      net,
      submitScore(value) {
        const improved = store.submitScore(game.id, value, { mode: game.scoreMode });
        if (improved) {
          updateBestHud(game);
        }
        return improved;
      },
      getMatchRecord() {
        return store.getMatchRecord(game.id);
      },
      recordMatchWin(winner) {
        const rec = store.recordMatchWin(game.id, winner);
        updateBestHud(game);
        return rec;
      },
      setHud({ scoreLabel, scoreValue, bestLabel, bestValue, statusText } = {}) {
        if (scoreLabel !== undefined) els.hudScoreLabel.textContent = scoreLabel;
        if (scoreValue !== undefined) els.hudScoreValue.textContent = String(scoreValue);
        if (bestLabel !== undefined) els.hudBestLabel.textContent = bestLabel;
        if (bestValue !== undefined) els.hudBestValue.textContent = String(bestValue);
        if (statusText !== undefined) els.stageStatus.textContent = statusText;
      }
    });
  } catch (err) {
    console.error(err);
    els.stageStatus.textContent = t('loadError');
  }
}

function showCatalog() {
  if (isStageFullscreen()) {
    exitFullscreen();
  }
  unmountActiveGame();
  net.setMode('local');
  els.stageView.classList.add('is-hidden');
  els.catalogView.classList.remove('is-hidden');
  els.backBtn.classList.add('is-hidden');
  renderGenreTabs();
  renderCatalog();
}

function handleRoute() {
  const route = parseRoute(window.location.hash);
  if (route.view === 'game' && route.gameId) {
    const room = parseRoomFromHash(window.location.hash);
    openGame(route.gameId, { room });
  } else {
    showCatalog();
  }
}

els.modeSwitch.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-play-mode]');
  if (!btn) return;
  audio.playClick();
  net.setMode(btn.dataset.playMode);
});

els.backBtn.addEventListener('click', () => {
  audio.playClick();
  window.location.hash = '#/';
});

els.restartBtn.addEventListener('click', () => {
  audio.playClick();
  if (state.activeInstance && typeof state.activeInstance.restart === 'function') {
    state.activeInstance.restart();
  }
});

els.fullscreenBtn?.addEventListener('click', () => {
  audio.playClick();
  toggleFullscreen();
});

els.fsExitBtn?.addEventListener('click', () => {
  audio.playClick();
  exitFullscreen();
});

document.addEventListener('fullscreenchange', () => {
  syncFullscreenUi();
  window.dispatchEvent(new Event('resize'));
});

document.addEventListener('webkitfullscreenchange', () => {
  syncFullscreenUi();
  window.dispatchEvent(new Event('resize'));
});

els.soundBtn.addEventListener('click', () => {
  audio.setMuted(!audio.isMuted());
  store.setPref('muted', audio.isMuted());
  applyStaticTranslations();
  if (!audio.isMuted()) audio.playClick();
});

els.langBtn.addEventListener('click', () => {
  state.lang = state.lang === 'ru' ? 'en' : 'ru';
  store.setPref('lang', state.lang);
  audio.playClick();
  applyStaticTranslations();
  if (state.activeGame) {
    openGame(state.activeGame.id);
  } else {
    renderGenreTabs();
    renderCatalog();
  }
  syncModeUi();
});

els.searchInput.addEventListener('input', (e) => {
  state.query = e.target.value;
  renderCatalog();
});

els.randomGame.addEventListener('click', () => {
  const links = els.catalogGrid.querySelectorAll('.cart-play');
  links[Math.floor(Math.random() * links.length)]?.click();
});

els.genreTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-genre]');
  if (!btn) return;
  state.genre = btn.dataset.genre;
  audio.playClick();
  for (const option of els.genreTabs.children) {
    option.classList.toggle('is-active', option === btn);
    option.setAttribute('aria-pressed', String(option === btn));
  }
  renderCatalog();
});

els.resetFiltersBtn.addEventListener('click', () => {
  state.genre = 'all';
  state.query = '';
  els.searchInput.value = '';
  els.searchInput.focus();
  renderGenreTabs();
  renderCatalog();
});

window.addEventListener('hashchange', handleRoute);

applyStaticTranslations();
handleRoute();
