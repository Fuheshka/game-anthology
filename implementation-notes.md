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

## Drunk Crew

- One local WAV holds 11 edited cues from the SSD. The shared Web Audio context decodes it once per game mount, with simultaneous explosions coalesced. See [recording credits](games/drunk-crew/audio-credits.md).
- The native `drunk-crew` game uses one local display. The registry's optional `localOnly` flag hides the two-player lobby and ignores incoming room codes. The optional localized `play` label lets the card specify three players.
- A seeded 60 Hz simulation runs three 40-second waves. The pilot steers independently of the turret. The engineer can walk or navigate to a station with keys 1–4. Holding E repairs that station before cooling, charging, refueling or loading it.
- Gamepad slots survive gaps in browser indices. Losing a controller or window focus pauses the run. The keyboard and mouse remain available in parallel. The game submits one score on loss or extraction.
- Serve the repository root and open `#/game/drunk-crew` or `games/drunk-crew/?lang=ru`. Run `node --test tests/drunk-crew.test.js` for simulation and input checks.
