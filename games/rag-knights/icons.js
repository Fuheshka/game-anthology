const icons = {
  replay: 'M3 10a9 9 0 1 1 2 9M3 4v6h6M10 8.5l5 3.5-5 3.5z',
  back: 'M20 12H4M11 5l-7 7 7 7',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q8 8 0 16',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  shrink: 'M4 9h5V4m6 0v5h5M9 20v-5H4m16 0h-5v5',
  bot: 'M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2zM12 7V3m-1 0h2M8 12v2m8-2v2M1 12v3m22-3v3',
  duo: 'M2 20v-2a6 5 0 0 1 12 0v2M8 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M15 4a3 3 0 1 1 0 6m2 3q5 0 5 6',
  trio: 'M7 20v-2a5 5 0 0 1 10 0v2M12 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M5 6a3 3 0 0 0 0 6m14-6a3 3 0 0 1 0 6M1 19q0-4 3-4m19 4q0-4-3-4',
  fight: 'M15 12l6-6V3h-3l-6 6M9 12l-4 4m-2-2 7 7m-4-3-3 3M19 16 6 3H3v3l13 13m-2 2 7-7m-3 4 3 3',
  keys: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8',
  pause: 'M6 4h3v16H6zM15 4h3v16h-3z',
  crown: 'M3 7l5 4 4-7 4 7 5-4-2 10H5zM6 20h12',
  grab: 'M6 13V6a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v7-5a2 2 0 0 1 4 0v6-3a2 2 0 0 1 4 0v5q-1 8-9 8-5 0-10-8-1-4 3-1z',
  jump: 'M12 20V4m-7 7 7-7 7 7',
  dash: 'M4 5l7 7-7 7m9-14 7 7-7 7'
};
export const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
