const STORAGE_KEY = 'rocketball_muted';

export function createAudio() {
  let ctx = null;
  let muted = false;
  const lastPlayed = new Map();

  try {
    muted = localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    muted = false;
  }

  function nowMs() {
    return typeof performance !== 'undefined' ? performance.now() : Date.now();
  }

  function canPlay(channel, minGapMs) {
    const t = nowMs();
    const prev = lastPlayed.get(channel) ?? -Infinity;
    if (t - prev < minGapMs) return false;
    lastPlayed.set(channel, t);
    return true;
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone({
    freq = 440,
    endFreq = freq,
    duration = 0.12,
    type = 'sine',
    gain = 0.14,
    delay = 0
  }) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const amp = c.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    unlock() {
      ensureContext();
    },
    isMuted() {
      return muted;
    },
    setMuted(next) {
      muted = Boolean(next);
      try {
        localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return muted;
    },
    toggleMute() {
      return this.setMuted(!muted);
    },
    kick(intensity = 0.6) {
      if (!canPlay('kick', 85)) return;
      const p = Math.max(0.2, Math.min(1, intensity));
      tone({ freq: 135 + p * 45, endFreq: 55, duration: 0.08, type: 'sine', gain: 0.11 * p + 0.04 });
    },
    powerShot() {
      if (!canPlay('powerShot', 180)) return;
      tone({ freq: 210, endFreq: 65, duration: 0.18, type: 'triangle', gain: 0.16 });
      tone({ freq: 380, endFreq: 140, duration: 0.14, type: 'sine', gain: 0.10 });
    },
    dash() {
      if (!canPlay('dash', 90)) return;
      tone({ freq: 190, endFreq: 380, duration: 0.08, type: 'sine', gain: 0.09 });
    },
    wallBounce(intensity = 0.5) {
      if (!canPlay('wall', 75)) return;
      const p = Math.max(0.15, Math.min(1, intensity));
      tone({ freq: 110 + p * 35, endFreq: 65, duration: 0.06, type: 'sine', gain: 0.06 * p });
    },
    postHit() {
      if (!canPlay('post', 110)) return;
      tone({ freq: 760, endFreq: 560, duration: 0.11, type: 'triangle', gain: 0.12 });
    },
    blocked() {
      if (!canPlay('blocked', 150)) return;
      tone({ freq: 320, endFreq: 220, duration: 0.11, type: 'sine', gain: 0.11 });
    },
    boostPad() {
      if (!canPlay('pad', 120)) return;
      tone({ freq: 440, endFreq: 780, duration: 0.10, type: 'sine', gain: 0.10 });
    },
    powerup() {
      tone({ freq: 523.25, endFreq: 523.25, duration: 0.07, type: 'triangle', gain: 0.10, delay: 0 });
      tone({ freq: 659.25, endFreq: 659.25, duration: 0.07, type: 'triangle', gain: 0.10, delay: 0.05 });
      tone({ freq: 783.99, endFreq: 1046.5, duration: 0.12, type: 'triangle', gain: 0.11, delay: 0.10 });
    },
    nova() {
      if (!canPlay('nova', 160)) return;
      tone({ freq: 280, endFreq: 55, duration: 0.28, type: 'triangle', gain: 0.18 });
      tone({ freq: 520, endFreq: 110, duration: 0.24, type: 'sine', gain: 0.12 });
    },
    save() {
      if (!canPlay('save', 200)) return;
      tone({ freq: 587.33, endFreq: 880, duration: 0.12, type: 'triangle', gain: 0.12 });
    },
    countdown(isGo = false) {
      if (isGo) {
        tone({ freq: 880, endFreq: 1174.66, duration: 0.15, type: 'triangle', gain: 0.14 });
      } else {
        tone({ freq: 440, endFreq: 440, duration: 0.08, type: 'sine', gain: 0.10 });
      }
    },
    goal() {
      tone({ freq: 130, endFreq: 45, duration: 0.34, type: 'triangle', gain: 0.20 });
      tone({ freq: 523.25, endFreq: 523.25, duration: 0.11, type: 'triangle', gain: 0.14, delay: 0.05 });
      tone({ freq: 659.25, endFreq: 659.25, duration: 0.11, type: 'triangle', gain: 0.14, delay: 0.14 });
      tone({ freq: 783.99, endFreq: 1046.5, duration: 0.22, type: 'triangle', gain: 0.16, delay: 0.23 });
    },
    overtime() {
      tone({ freq: 330, endFreq: 660, duration: 0.18, type: 'triangle', gain: 0.13 });
      tone({ freq: 440, endFreq: 880, duration: 0.22, type: 'triangle', gain: 0.14, delay: 0.14 });
    },
    victory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        tone({ freq: n, endFreq: n, duration: 0.18, type: 'triangle', gain: 0.14, delay: i * 0.09 });
      });
    }
  };
}
