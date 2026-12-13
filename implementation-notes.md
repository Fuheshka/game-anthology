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

## Ragdoll Knights

- Open `#/game/rag-knights` in the anthology or serve `games/rag-knights/` from the repository root. The same Canvas module mounts in both pages. A shadow root isolates its HUD and controls.
- The simulation advances at 120 Hz. Falls and knockouts eliminate individual knights. The last survivor wins. After 60 seconds the surviving knight with the most health wins, with equal top health counted as a draw. Every three rounds the arena size and grip change.
- Solo play uses a bot. Two or three local players can share a keyboard, touch controls or up to three gamepads. Pads fill the last human slots first. Purple uses the numeric keypad or 8/U/I/O and N/M/comma/period. Trio scores carry over between rounds, separate from the anthology's two-player records.
- Attacks target the nearest available rival. A third fighter can interrupt a grab. Simultaneous grabs rebound and contested pickups wait for a clear nearest fighter.
- A fresh jump breaks a grab, with three seconds between escapes. Holding for 0.42 seconds charges a throw to full force. A thrown knight can hit a third player once. A forced fall gives one 0.9-second chance to jump back per round. Walking off still eliminates the knight. The front spawn rotates each round.
- The results screen offers a half-speed replay. A circular buffer stores the latest 150 poses at 60 Hz in memory. Playback draws snapshots without running combat or recording another win. Reduced-motion mode disables camera shake and zoom.
- The three playable ellipses now have radii of 685 × 430, 640 × 410 and 620 × 457 world units. The Canvas 2D renderer uses these same radii. On tall phones it zooms in up to 1.52× around the centre and pulls back as a knight approaches either side. Reduced-motion mode keeps the full view.
- Arena events start with a 1.25-second warning at 1.75 seconds and repeat every 5.5 seconds. The opening event rotates between meteors, portals, a vortex, spring mushrooms, lightning and low gravity. Compute the phase from the round and tick so replays and pauses preserve the timing. Each knight can use one portal or mushroom per event. Forced falls stay eligible for a rescue until the first landing even in low gravity.
- Run `node --test tests/rag-knights.test.js` for combat, item and round regression tests.

## Dungeon Rush

- Open `#/game/dungeon-rush`. The two local gamepad slots keep their assignments across index gaps. A bot fills each empty slot. P3 uses the keyboard. Players can change any role in the lobby.
- Sprint uses a seeded 60 Hz simulation to generate five rooms with varying boundaries, traps and enemies. Each chest grants one upgrade to the party. The run clock stops during loot selection and pause. Only a victory submits a time in seconds to the anthology's minimum-score store.
- In Sprint each enemy drops one shared coin. Expedition pays every third regular kill and awards bonuses for elites, guardians and dangerous rooms. A nearby survivor spends six to revive an ally at half health. Bots rescue automatically only if all human players are down.
- Run `node --test tests/dungeon*.test.js` to check combat, movement, loot, revival, defeat and a full seeded run.
- Dungeon Rush uses seven edited excerpts from the SSD's Sonniss GDC 2023 bundle in `effects.mp3`. The source sets are RYK-Sounds (Retro Game SFX and Laser Guns), Justsoundeffects (Transition Whooshes Vol. 1) and CB Sound Design (Whoosh And Push). The recordings retain their original rights under the bundle's License.pdf and are excluded from the project's MIT code license. The game loads a single audio sprite, limits repeated cues and falls back to synthesized effects if decoding fails.
- Each chest offers one optional party relic for ten coins in addition to a free upgrade. R or gamepad Y toggles it before the upgrade is confirmed. The relic rotation uses the original seed without consuming the room generator. The four Sprint effects are a dash blast, reflected contact damage, a short team shield and a three-player hit within 1.5 seconds. Hall times include the walk to the chest and exclude loot selection.
- Thieves gain 2.5 seconds of protection when casting haste. AI thieves take turns casting while the team buff is inactive.

- Expedition is the default mode. Q / gamepad X cycles to Abyss (hard) and Sprint. Expedition and Abyss each have their own time record in browser storage. The catalog keeps the five-room Sprint record. Navigation, training and event choices pause the clock.
- The seed determines three chapters, each with three branching battles, an event and a guardian. The first chest and the first two guardians grant individual talent choices. Six other chests offer upgrades and relics, including kill healing and spell bursts. Single-use shrines offer healing, damage or protection depending on the chapter.
- Defeating guardians permanently unlocks starting keepsakes in this browser. Use R / Y in the lobby to cycle them. T / X on a result screen repeats the same map and party. A new run clears temporary gear, talents, effects and resources.
