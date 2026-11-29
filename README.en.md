# Two-Player Anthology

[![Views](https://komarev.com/ghpvc/?username=Fuheshka-game-anthology&label=Views&color=10b981&style=flat)](https://github.com/Fuheshka/game-anthology)
[![Downloads](https://img.shields.io/github/downloads/Fuheshka/game-anthology/total?style=flat&color=f59e0b)](https://github.com/Fuheshka/game-anthology/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

[Русская версия](README.md)

Single-page shelf of local two-player browser mini-games (shared keyboard, hotseat, touch) built for GitHub Pages. Every game mounts and runs inside a single `index.html` with zero build step and zero runtime dependencies.

Live URL (once GitHub Pages is enabled): `https://fuheshka.github.io/game-anthology/`

## Included Games

| Game | Mode | Highlights |
| :--- | :--- | :--- |
| Carry It! Don't Drop! (`dont-drop`) | Co-op (`coop`) | Two-player physics platformer: shared plank tilt physics, fragile fishbowl cargo, bounce pads, pit hazards, touch controls |
| Catapult on a Ball (`cat-catapult`) | Co-op (`coop`) | Co-op physics shooter: one player rolls and jumps the ball, the other aims and fires the cat at 12 targets within 60 seconds |
| Twin Rope Climb (`rope-climb`) | Co-op (`coop`) | Vertical 2P rope-climbing expedition across 4 levels (360–900 m): wind gusts, ice, bounce pads, crumbling ledges, belay anchors, stars, and checkpoints |
| Gravi-Tether (`gravi-tether`) | Co-op (`coop`) | Horizontal 2P tether expedition across 3 routes (6–12 stages): energy cores, tether pulse, bounce pads, ice, and checkpoints |

## Run Locally

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080`. Run unit tests with Node.js 20+:

```bash
npm test
```

## Author & Support

Author: **Daniil K. (Fuheshka)** – [GitHub](https://github.com/Fuheshka)

- Telegram: [@fuheshka](https://t.me/fuheshka)
- Email: `me@kuviko.ru`
- Support: [CloudTips](https://pay.cloudtips.ru/p/7adeaa28)
- License: [MIT](LICENSE)
