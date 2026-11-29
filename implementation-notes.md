# Implementation Notes

## Architecture Choices

1. **Zero-build Vanilla ES Modules over React/Vite**:
   - Keeps `path: '.'` deploy on GitHub Pages instant without build artifacts or `node_modules`.
   - Allows `node --test` (Node 20+/26+) to import `src/core/*.js` and `games/*/logic.js` directly with zero transpilation.
2. **Hash routing (`#/game/<id>`) over History API (`pushState`)**:
   - GitHub Pages returns 404 on hard refresh for nested History API paths unless a `404.html` redirect hack is used. Hash routing guarantees deep links and F5 refreshes work reliably under `/game-anthology/`.
3. **Dual game adapter (`module` + `iframe`)**:
   - Native ES module games mount into the shared stage with unified HUD, audio, and `localStorage` best-score hooks.
   - `iframe` mode is already wired in `src/app.js` so standalone HTML5 or exported WebGL games can be added to the shelf without rewriting them.
4. **Clean teardown contract**:
   - Each game module returns `{ restart, unmount }` and cleans up `window` key listeners and `setInterval` timers on `unmount()`.
   - Async module import checks `state.activeGame?.id === game.id` before mounting to avoid race conditions during fast route switching.
