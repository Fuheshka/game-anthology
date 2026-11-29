# Project Guidelines (Two-Player Anthology)

- Target: Local two-player browser mini-games on a single screen (shared keyboard, hotseat, touch).
- Stack: Vanilla ES Modules, HTML5, CSS3, Canvas 2D, Web Audio API. Zero npm runtime dependencies, no bundler.
- Routing: Hash routes (`#/`, `#/game/<id>`) so GitHub Pages reloads never 404.
- Genres: `coop`, `versus`, `turn` in `src/core/registry.js`.
- Game lifecycle: Every native game module in `games/<slug>/index.js` exports `mount(container, api)` and returns `{ restart(), unmount() }`. All global listeners, timers, and `requestAnimationFrame` handles must be cleaned up inside `unmount()`.
- Pure logic separation: Keep state transitions in `games/<slug>/logic.js` and test them with `node --test tests/*.test.js`.
- Branches: develop in `dev` (or `feat/*` from `dev`). `main` is stable and protected: changes land only through a pull request from `dev`/`feat/*` with the `test` check green. Merging to `main` triggers the GitHub Pages deploy via `.github/workflows/deploy.yml`.
