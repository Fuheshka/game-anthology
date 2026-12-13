/**
 * Procedural Web Audio synthesizer for Don't Wake the Patient.
 * Respects the anthology audio engine's mute flag.
 */
export function createWardSfx(audioEngine) {
  let ctx = null;
  let noiseBuffer = null;

  function ensureCtx() {
    if (audioEngine?.isMuted?.()) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!noiseBuffer) {
      const length = ctx.sampleRate * 0.4;
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return ctx;
  }

  function tone(freq, { type = 'sine', duration = 0.12, gain = 0.06, slideTo = null, delay = 0 } = {}) {
    const audio = ensureCtx();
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

  function noiseBurst({ filterType = 'bandpass', freq = 1400, q = 1.2, duration = 0.14, gain = 0.07 } = {}) {
    const audio = ensureCtx();
    if (!audio || !noiseBuffer) return;
    const start = audio.currentTime;
    const src = audio.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = audio.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, start);
    filter.Q.setValueAtTime(q, start);
    const amp = audio.createGain();
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(audio.destination);
    src.start(start);
    src.stop(start + duration + 0.02);
  }

  return {
    playStep(sneak) {
      tone(sneak ? 105 : 138, {
        type: 'triangle',
        duration: sneak ? 0.04 : 0.055,
        gain: sneak ? 0.015 : 0.032,
        slideTo: 55
      });
    },
    playCreak() {
      tone(165, { type: 'sawtooth', duration: 0.22, gain: 0.045, slideTo: 112 });
      tone(215, { type: 'sawtooth', duration: 0.18, gain: 0.03, slideTo: 150, delay: 0.04 });
    },
    playGlass() {
      noiseBurst({ filterType: 'highpass', freq: 2400, q: 0.9, duration: 0.18, gain: 0.09 });
      tone(2850, { type: 'triangle', duration: 0.08, gain: 0.03, slideTo: 1450 });
    },
    playSplash() {
      noiseBurst({ filterType: 'bandpass', freq: 850, q: 1.5, duration: 0.16, gain: 0.06 });
    },
    playCarry(coop = false) {
      tone(340, { type: 'sine', duration: 0.07, gain: 0.05, slideTo: 440 });
      if (coop) {
        tone(520, { type: 'triangle', duration: 0.09, gain: 0.055, delay: 0.055, slideTo: 660 });
      }
    },
    playDrop() {
      tone(130, { type: 'triangle', duration: 0.14, gain: 0.075, slideTo: 58 });
    },
    playSoothe() {
      tone(523.25, { type: 'sine', duration: 0.16, gain: 0.055, delay: 0 });
      tone(659.25, { type: 'sine', duration: 0.18, gain: 0.05, delay: 0.07 });
      tone(783.99, { type: 'sine', duration: 0.24, gain: 0.045, delay: 0.14 });
    },
    playSedative() {
      tone(698.46, { type: 'triangle', duration: 0.08, gain: 0.055, delay: 0 });
      tone(1046.5, { type: 'triangle', duration: 0.16, gain: 0.06, delay: 0.06 });
    },
    playWake() {
      tone(280, { type: 'sawtooth', duration: 0.2, gain: 0.075, slideTo: 390 });
      tone(296, { type: 'sawtooth', duration: 0.22, gain: 0.065, delay: 0.04, slideTo: 420 });
    },
    playSensorBeep() {
      tone(1180, { type: 'square', duration: 0.07, gain: 0.035 });
      tone(1480, { type: 'square', duration: 0.07, gain: 0.03, delay: 0.08 });
    },
    playLights() {
      tone(880, { type: 'square', duration: 0.025, gain: 0.04, slideTo: 320 });
    },
    playDeliver(silent = false) {
      if (silent) {
        audioEngine?.playBonus?.();
      } else {
        audioEngine?.playScore?.();
      }
    },
    playHeartbeat() {
      tone(78, { type: 'sine', duration: 0.08, gain: 0.055, slideTo: 52 });
      tone(68, { type: 'sine', duration: 0.09, gain: 0.04, delay: 0.14, slideTo: 48 });
    },
    playWin() {
      audioEngine?.playWin?.();
    },
    playLose() {
      audioEngine?.playLose?.();
    }
  };
}
