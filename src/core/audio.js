/**
 * Lightweight procedural Web Audio synthesizer shared across games.
 * Requires no external sound files and respects mute state.
 */
export function createAudioEngine(initialMuted = false) {
  let muted = Boolean(initialMuted);
  let ctx = null;

  function ensureContext() {
    if (muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(
    freq,
    { type = 'triangle', duration = 0.12, gain = 0.08, slideTo = null, delay = 0 } = {}
  ) {
    const audio = ensureContext();
    if (!audio) return;
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), start + duration);
    }
    amp.gain.setValueAtTime(Math.max(0.0001, gain), start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  return {
    ensureContext,
    isMuted: () => muted,
    setMuted(next) {
      muted = Boolean(next);
    },
    playTone,
    playClick() {
      playTone(520, { duration: 0.04, type: 'sine', gain: 0.05 });
    },
    playScore() {
      playTone(587.33, { duration: 0.07, type: 'triangle', gain: 0.07, delay: 0 });
      playTone(880, { duration: 0.09, type: 'triangle', gain: 0.07, delay: 0.055 });
    },
    playBonus() {
      playTone(659.25, { duration: 0.07, type: 'sine', gain: 0.08, delay: 0 });
      playTone(987.77, { duration: 0.08, type: 'sine', gain: 0.08, delay: 0.06 });
      playTone(1318.5, { duration: 0.12, type: 'sine', gain: 0.07, delay: 0.12 });
    },
    playWin() {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        playTone(freq, { duration: 0.14, type: 'triangle', gain: 0.08, delay: idx * 0.07 });
      });
    },
    playLose() {
      playTone(240, { duration: 0.14, type: 'sawtooth', gain: 0.06, delay: 0 });
      playTone(155, { duration: 0.22, type: 'sawtooth', gain: 0.05, delay: 0.1 });
    }
  };
}
