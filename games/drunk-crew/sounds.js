// Start and duration in seconds within the mono sound bank.
export const cues = {
  click: [0.0, 0.115],
  shot: [0.135, 0.125],
  missile: [0.28, 0.695],
  hit: [0.995, 0.52],
  boom: [1.535, 0.56],
  fault: [2.115, 0.61],
  fixed: [2.745, 0.485],
  patch: [3.25, 0.74],
  boost: [4.01, 0.57],
  won: [4.6, 1.045],
  lost: [5.665, 1.395],
};

function loadBank() {
  return fetch(new URL('./crew.wav',import.meta.url).href)
    .then(r => r.ok ? r.arrayBuffer() : null)
    .catch(() => null);
}

export function createCrewSounds(audio, bytes = loadBank()) {
  const active = new Set();
  const last = new Map();
  let decoded, generation = 0;

  async function play(name) {
    const cue = cues[name];
    if (!cue) return;
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const token = generation;
    decoded ??= bytes.then(data => data && ctx.decodeAudioData(data)).catch(() => null);
    const buffer = await decoded;
    if (generation !== token || audio.isMuted?.()) return;
    if (!buffer) {
      if (name === 'won') audio.playWin();
      else if (name === 'lost') audio.playLose();
      else audio.playClick();
      return;
    }
    // Coalesce simultaneous explosions and rapid boost taps.
    const interval = name === 'boost' ? .38 : .055;
    if (ctx.currentTime - (last.get(name) ?? -Infinity) < interval) return;
    last.set(name, ctx.currentTime);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => active.delete(source);
    active.add(source);
    source.start(0, ...cue);
  }

  function stop() {
    generation++;
    for (const source of active) source.stop();
    active.clear();
    last.clear();
  }
  return { play, stop };
}
