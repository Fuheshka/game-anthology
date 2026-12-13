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

- Open `#/game/drunk-crew` or serve `games/drunk-crew/?lang=ru` from the repository root. The local-only game accepts one to three people. Left and right select a mode. Keys 1–3 toggle bots before launch. Traitor requires three people. Each reads a secret card while the others look away.
- `space.js` uses the locally vendored Three.js r170 ES module (MIT, see `games/drunk-crew/vendor/THREE-LICENSE.txt`). An orthographic WebGL2 scene draws the ship, enemies, planet and debris in simulation coordinates. Canvas draws the tactical overlay and deck and provides the fallback when WebGL2 is unavailable. Unmount disposes pooled models and the graphics context.
- `voyage.js` defines quick flight, five two-minute expedition sectors, endless, boss rush, chaos, traitor and seat rotation. The fixed 60 Hz simulation accepts the same commands from bots and players. Sector transitions carry upgrades and statistics forward and restore up to 40 hull points. The final result submits one score. The browser stores medals, paint and music preference locally.
- The quick flight has bosses at 30 and 84 seconds. In boss rush, defeating a flagship early brings the next one within 3.5 seconds. During a beam warning, direct shots deal double damage. The pilot can pull pods with T or LB at a fuel cost. Damaged engines produce asymmetric thrust. The gunner uses middle click or X for flak. Powering room 4 unlocks charged shots with C or Y and missile salvos.
- Engineer controls include WASD, 1–4 to navigate, E for service, Space for emergency repairs, G to carry a fuse from the reactor and Z/X/V to reconnect wiring. Q alternates equal power and 40/20/20/20 with 40 assigned to the active room. After rotation, mouse or gamepad controls replace WASD and E for engineering. Losing a pad or window focus pauses play.
- One local WAV holds 20 edited cues from the SSD. See [recording credits](games/drunk-crew/audio-credits.md). M toggles synthesized backing music.
- Run `node --test tests/drunk-crew*.test.js`. Automated crews completed seeds 1–12 in quick flight, rush, chaos and expedition using the first upgrade each time. This checks reachability. Physical pads and human difficulty still require a playtest.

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

## Arcade catalog

- The DuoArcade wordmark and original pixel valley belong to the catalog shell. Games keep their artwork, routes, and stage dimensions. The Latin and Cyrillic subsets of Russo One are served locally from @fontsource/russo-one 5.3.1 under the SIL Open Font License in styles/fonts.
- Genre buttons reflect the registry. Random play uses only visible game links and is disabled for an empty result. Cards show a record only when one exists.
- Check the Russian and English layouts at phone, tablet and desktop widths. Filter to a single game, launch it randomly and return to the filtered catalog. Check that a missing search term disables random play and reset restores the list.

## Online co-op latency

- Guests advertise support for a second WebRTC channel in their ping. Regular snapshots use unordered delivery with no retransmissions once that channel opens. Input, actions, effects and immediate snapshots keep reliable delivery. One frame counter across both channels prevents late snapshots from rewinding the guest.
- Skip transient frames during MQTT reconnects and under send pressure. Shared channels allow 4 KiB of pending traffic so small effects sent earlier in the same tick do not starve snapshots. The dedicated channel skips a frame whenever another send is pending.
- A changed guest input or action lets the next host update bypass the regular snapshot interval. Failed sends do not consume the interval or suppress another attempt to release a key.
- During MQTT reconnects, keep only the latest guest input in a separate slot so a queued press cannot override a release.

## Game covers and player counts

- The ten new catalog illustrations are original ImageGen artwork exported as 800 × 400 WebP files. New games use games/<slug>/cover.webp by default. Rag Knights and Dungeon Rush retain their PNGs and Drunk Crew keeps the ship SVG.
- Each localized format starts with the player count. The catalog covers one to four players locally and two online in supported games. Run node --test tests/catalog.test.js to check artwork paths and capacities against the registry.

## In-game illustration pass

- The ten games with new WebP covers now use separate scenery from two original ImageGen environment atlases. Each game loads only its own vista.webp relative to its module, including the Rocketball iframe. The covers remain static menu art.
- Canvas characters reuse the ink, path cache and transform helpers from Rag Knights. Shared platformer shapes live in src/ui/arcadeArt.js. Hospital, rhythm, space combat and football drawing routines live alongside their games in art.js. Sprites follow the existing positions, collision radii and action timers. Art extends past the collision centre for details such as boots, hats and exhaust.
- Visual checks should include a paired jump, a damaged bowl, anchor and impulse indicators, overlapping robots, the rhythm countdown, enemy fire, the hospital flashlight and powered shots. Compare against the game canvas, since menu covers do not exercise the draw loop.

## Room negotiation and guest prediction

- Room peers send the first SDP after up to 350 ms of ICE gathering and forward later candidates to the other peer. The guest requests relay after eight seconds without an open data channel. Manual codes still gather candidates before encoding.
- The host echoes the latest input identifier and how long it has been held. The guest replays recent unconfirmed ticks from a private copy of host state and smooths position corrections for the four platformers. Cat Catapult simulates aim and launch. Neon Abyss shares pilot movement with the host. Host messages own scores, damage and game outcomes. Two Minds remains turn-based.
- Prediction stops after 700 ms without a snapshot. Regular relay snapshots run at about 8 Hz because the public EMQX path stalled at the previous 22 Hz in a two-client internet test. Input changes still request an earlier update. WebRTC keeps the 33 ms cadence.

## Articulated characters

- Platformer poses use travel distance, vertical speed, grounded transitions and the current action. A per-canvas WeakMap keeps the pose separate from replicated game state. Ignore old samples after a long frame gap or teleport. Test with node --test tests/pose.test.js.
- The robot uses remaining tile travel. The cat extends its paws in flight. Hospital staff adjust their gait and grip, pilots change wing position on focus, singers react to judgments, and bumpers vent during dashes. These are visual cues only. Impact geometry and movement rules stay in the simulation.
