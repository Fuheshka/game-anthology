# Игры на двоих (Two-Player Anthology)

[![Views](https://komarev.com/ghpvc/?username=Fuheshka-game-anthology&label=Views&color=10b981&style=flat)](https://github.com/Fuheshka/game-anthology)
[![Downloads](https://img.shields.io/github/downloads/Fuheshka/game-anthology/total?style=flat&color=f59e0b)](https://github.com/Fuheshka/game-anthology/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

[English version](README.en.md)

Одностраничная полка локальных браузерных мини-игр для двоих на одном экране (общая клавиатура, hotseat, тач) для публикации через GitHub Pages. Все игры открываются и запускаются на одной странице (`index.html`) без внешней сборки и зависимостей.

Онлайн-демо (после включения GitHub Pages): `https://fuheshka.github.io/game-anthology/`

## Что внутри

| Игра | Режим | Особенности |
| :--- | :--- | :--- |
| Неси, не урони! (`dont-drop`) | Кооп (`coop`) | Кооперативный платформер на двоих: общая доска с физикой наклона, хрупкий аквариум с рыбкой, батуты, пропасти, тач-кнопки |
| Котопульта на шаре (`cat-catapult`) | Кооп (`coop`) | Кооперативный тир-платформер: один игрок катит шар и прыгает по батутам, второй прицеливается и запускает кота по 12 мишеням за 60 секунд |
| Связка на границе (`rope-climb`) | Кооп (`coop`) | Вертикальное кооп-восхождение в связке на верёвке по 4 уровням (360–900 м): ветер, лёд, батуты, хрупкие плиты, якорь, звёзды и чекпоинты |
| Грави-связка (`gravi-tether`) | Кооп (`coop`) | Горизонтальная кооп-экспедиция на энергетическом тросе через 3 маршрута (6–12 этапов): сбор ядер, импульс притяжения, батуты, лёд и чекпоинты |

Дополнительно в ядре:
- Хэш-роутинг (`#/`, `#/game/<id>`) – обновление страницы на GitHub Pages никогда не даёт 404.
- Двуязычный интерфейс RU / EN с автоопределением языка браузера.
- Процедурный звук через Web Audio API с кнопкой отключения.
- Локальное сохранение рекордов пары и счёта побед в `localStorage`.
- Поддержка двух форматов игр: нативные ES-модули (`mode: 'module'`) и готовые HTML-проекты внутри сцены (`mode: 'iframe'`).

## Запуск локально

```bash
# Статический сервер (ES-модули требуют HTTP, а не file://)
python3 -m http.server 8080
```

Открыть в браузере: `http://localhost:8080`.

Запуск юнит-тестов (требуется Node.js 20+):

```bash
npm test
```

## Публикация на GitHub Pages

В репозитории настроен workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): при каждом пуше в ветку `main` сайт автоматически выкладывается на Pages. В настройках репозитория (`Settings -> Pages -> Source`) выберите `GitHub Actions`.

Разработка идёт в ветке `dev` (или в `feat/*` от неё), `main` остаётся стабильной и защищена: изменения попадают туда только через pull request с зелёной проверкой `test`. Подробный порядок работы описан в [`CONTRIBUTING.md`](CONTRIBUTING.md#ветки-ревью-и-релиз).

## Как добавить игру

Новые игры для двоих добавляются одной папкой в `games/<slug>/` и одной записью в `src/core/registry.js`. Подробная инструкция и шаблон: [`CONTRIBUTING.md`](CONTRIBUTING.md) и `games/_template/`.

## Автор и поддержка

Автор: **Даниил К. (Fuheshka)** – [GitHub](https://github.com/Fuheshka)

- Telegram: [@fuheshka](https://t.me/fuheshka)
- Email: `me@kuviko.ru`
- Поддержать проект: [CloudTips](https://pay.cloudtips.ru/p/7adeaa28)
- Лицензия: [MIT](LICENSE)
