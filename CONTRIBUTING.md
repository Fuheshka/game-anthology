# Как добавить игру для двоих (Contributing)

## Архитектура проекта

Весь сайт работает на одном `index.html` без сборщиков и внешних зависимостей:
- `src/core/registry.js` – единый список игр (`GAMES`), жанры (`coop`, `versus`, `turn`), валидация и фильтрация.
- `src/core/router.js` – хэш-роутинг (`#/`, `#/game/<id>`), безопасный для GitHub Pages.
- `games/<slug>/` – папка конкретной игры (`logic.js` + `index.js`).

## Добавление нативной JS-игры (рекомендуется)

1. Скопировать `games/_template/` в `games/<slug>/`.
2. Чистую игровую логику вынести в `games/<slug>/logic.js` без привязки к DOM.
3. Реализовать `mount(container, api)` в `games/<slug>/index.js` и обязательно снимать таймеры, `requestAnimationFrame` и глобальные слушатели в `unmount()`.
4. Зарегистрировать игру в `GAMES` внутри `src/core/registry.js` с полями `title.ru/en`, `description.ru/en`, `controls.ru/en`, `format.ru/en`, `genre` (`coop` | `versus` | `turn`), `scoreMode` (`max` | `min` | `versus`).
5. Добавить тесты в `tests/` и проверить `npm test`.

## Подключение готовой HTML-игры (режим `iframe`)

Если игра уже собрана как отдельный `index.html`:
1. Положить её в `games/<slug>/`.
2. Добавить запись в `src/core/registry.js` с `mode: 'iframe'` и `entry: './games/<slug>/index.html'`.

## Локальный запуск и тесты

```bash
npm test
python3 -m http.server 8080
```

## Ветки, ревью и релиз

- `dev` : интеграционная ветка. Сюда идут все изменения, здесь гоняются тесты. GitHub Pages с неё не публикуется.
- `feat/<name>` : короткая ветка под одну фичу или фикс, создаётся от `dev` и вливается обратно в `dev`.
- `main` : стабильная ветка, только код, готовый к публикации. Пуш или мерж в `main` запускает `.github/workflows/deploy.yml` и выкладывает сайт на GitHub Pages.

Порядок работы:

```bash
git switch dev
git pull origin dev
git switch -c feat/my-game
# ... правки, тесты ...
npm test
git add -A && git commit -m "feat(scope): ..."
git push -u origin feat/my-game
# PR: feat/my-game -> dev, после зелёного Tests мерж
```

Когда `dev` проверен и готов к релизу:

```bash
gh pr create --base main --head dev --title "release: ..." --body "..."
gh pr merge --merge
```

Ветка `main` защищена: прямой пуш запрещён, изменения проходят только через pull request с обязательной проверкой `test`. Мерж в `main` автоматически перезапускает тесты и деплой Pages.
