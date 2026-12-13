// Seven 1.5-second slots in effects.mp3. Cooldowns limit overlapping party sounds.
const cues = {
  // slot, gain, minimum interval, playback rate
  swing:  [0, .12, .10, 1],
  dash:   [0, .22, .08, .72],
  attack: [1, .08, .10, 1],
  hurt:   [2, .14, .12, 1],
  down:   [2, .21, .12, .62],
  slam:   [2, .24, .12, .42],
  coin:   [3, .10, .10, 1],
  loot:   [4, .20, .40, 1],
  heal:   [5, .13, .35, 1],
  revive: [6, .22, .35, 1]
};

export function dungeonSound(audio) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const next = new Map();
  let ctx, master, buffer;
  const url = new URL('./effects.mp3', import.meta.url);
  const controller = new AbortController();
  function enable() {
    if (!Audio || audio.isMuted()) return;
    if (!ctx) {
      ctx = new Audio();
      master = ctx.createGain();
      master.connect(ctx.destination);
      fetch(url, {signal: controller.signal})
        .then(response => response.arrayBuffer())
        .then(data => ctx.decodeAudioData(data))
        .then(decoded => { buffer = decoded; })
        .catch(() => { /* The synthesized cues remain available offline. */ });
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  return {
    enable,
    sync(paused) {
      if (master) master.gain.value = paused || audio.isMuted() ? 0 : 1;
    },
    play(kind) {
      if (!cues[kind] || !buffer || ctx.state !== 'running') return false;
      if (audio.isMuted() || ctx.currentTime < next.get(kind)) return true;
      const [slot, volume, interval, rate] = cues[kind];
      next.set(kind, ctx.currentTime + interval);
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      gain.gain.value = volume;
      source.connect(gain).connect(master);
      source.start(0, slot * 1.5, 1.5);
      return true;
    },
    close() {
      controller.abort();
      ctx?.close();
    }
  };
}
