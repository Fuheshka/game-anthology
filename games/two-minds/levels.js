/**
 * Level definitions for "Two Minds" ("Два разума"), a 15x10 grid co-op puzzle.
 *
 * Legend:
 *   #  Wall
 *   .  Floor
 *   R  Red player start
 *   B  Blue player start
 *   r  Red exit door (opens when button 1 or 3 is pressed)
 *   b  Blue exit door (opens when button 2 or 3 is pressed)
 *   D  Shared exit door (both players must stand inside while open)
 *   1  Button opening door r
 *   2  Button opening door b
 *   3  Universal button opening r, b, and D
 *   X  Pushable crate (also accepts '[' for legacy prototype maps)
 *   T  Teleporter A
 *   t  Teleporter B
 *   ^  Spikes (lethal on step)
 */

export const COLS = 15;
export const ROWS = 10;
export const TILE = 50;

export const LEVELS = [
  {
    id: 'doors-and-buttons',
    title: {
      ru: '1. Кнопки и двери',
      en: '1. Buttons & Doors'
    },
    subtitle: {
      ru: 'Толкните ящики на кнопки партнёра, чтобы открыть выходы друг другу',
      en: 'Push crates onto your partner’s button to unlock each other’s exit'
    },
    map: [
      '###############',
      '#R....#.......#',
      '#..X..#...X...#',
      '#.....#.......#',
      '#..2..#...1...#',
      '#..##.#...##..#',
      '#.............#',
      '#..##.#...##..#',
      '#r....#.....bB#',
      '###############'
    ]
  },
  {
    id: 'crates-and-teleports',
    title: {
      ru: '2. Ящики и телепорты',
      en: '2. Crates & Teleports'
    },
    subtitle: {
      ru: 'Стена разделила комнаты — переправьте ящик через портал A → B',
      en: 'A solid wall splits the room — send a crate through portal A → B'
    },
    map: [
      '###############',
      '#R....#.......#',
      '#...T.#..t....#',
      '#..X..#.......#',
      '#.....#.......#',
      '#.X...#.......#',
      '#..1..#...2...#',
      '#..##.#...##..#',
      '#r....#.....bB#',
      '###############'
    ]
  },
  {
    id: 'spikes-and-sync',
    title: {
      ru: '3. Шипы и телепорт',
      en: '3. Spikes & Sync'
    },
    subtitle: {
      ru: 'Обойдите шипы и передайте ящик через телепорт B → A прямо к цели',
      en: 'Dodge the spikes and warp a crate through portal B → A across the barrier'
    },
    map: [
      '###############',
      '#R..^....^....#',
      '#...^..X.^..T.#',
      '#..X.....^....#',
      '#....^...^....#',
      '#.1..^...^..2.#',
      '#.##.^...^.##.#',
      '#......t......#',
      '#r.......#..bB#',
      '###############'
    ]
  },
  {
    id: 'shared-door',
    title: {
      ru: '4. Общая дверь',
      en: '4. Shared Door'
    },
    subtitle: {
      ru: 'Переправьте ящик-ключ на кнопку 3 и войдите в общую дверь вдвоём',
      en: 'Deliver the key crate onto button 3 and enter the shared door together'
    },
    map: [
      '###############',
      '#R....#.......#',
      '#..X..#.....t.#',
      '#..^..#.###...#',
      '#.....#.#D#...#',
      '#..^..#...^...#',
      '#..T..#...3...#',
      '#.....#...#...#',
      '#.....#......B#',
      '###############'
    ]
  },
  {
    id: 'final-trial',
    title: {
      ru: '5. Финал: всё сразу',
      en: '5. Final Trial'
    },
    subtitle: {
      ru: 'Откройте центральный проход, разведите ящики и пройдите в портал',
      en: 'Clear the center gate, route both crates, and warp to the red exit'
    },
    map: [
      '###############',
      '#R..^..#....T.#',
      '#...^..##.X...#',
      '#..1...#..^...#',
      '#..##..X......#',
      '#......#..^2..#',
      '####^..#..##..#',
      '#.t.#..#......#',
      '#r..#..#....Bb#',
      '###############'
    ]
  }
];
