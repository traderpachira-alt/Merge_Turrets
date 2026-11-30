// Tiny procedural sound effects (the asset pack has no audio).
let ctx = null;
let master = null;
const settings = { sound: true, vibra: true };

try {
  const s = JSON.parse(localStorage.getItem('mt_settings') || '{}');
  Object.assign(settings, s);
} catch {
  /* storage unavailable */
}

export function getSettings() {
  return settings;
}

export function setSetting(key, value) {
  settings[key] = value;
  try {
    localStorage.setItem('mt_settings', JSON.stringify(settings));
  } catch {
    /* ignore */
  }
}

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Call from a user gesture so browsers allow audio.
export function unlockAudio() {
  ensure();
}

let lastShot = 0;

function tone({ freq = 440, to = freq, dur = 0.1, type = 'square', vol = 0.3, noise = false }) {
  if (!settings.sound) return;
  const c = ensure();
  if (!c) return;
  const t = c.currentTime;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  g.connect(master);
  if (noise) {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur);
    src.connect(f).connect(g);
    src.start(t);
  } else {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
}

export const sfx = {
  shoot() {
    const now = performance.now();
    if (now - lastShot < 45) return; // avoid a wall of noise
    lastShot = now;
    tone({ freq: 900, to: 200, dur: 0.07, type: 'square', vol: 0.08 });
  },
  hit() {
    tone({ freq: 1200, to: 300, dur: 0.05, noise: true, vol: 0.12 });
  },
  explode() {
    tone({ freq: 1800, to: 60, dur: 0.35, noise: true, vol: 0.35 });
  },
  buy() {
    tone({ freq: 520, to: 780, dur: 0.12, type: 'triangle', vol: 0.3 });
  },
  merge() {
    tone({ freq: 440, to: 880, dur: 0.12, type: 'triangle', vol: 0.3 });
    setTimeout(() => tone({ freq: 660, to: 1320, dur: 0.16, type: 'triangle', vol: 0.3 }), 90);
  },
  error() {
    tone({ freq: 180, to: 120, dur: 0.15, type: 'sawtooth', vol: 0.15 });
  },
  baseHit() {
    tone({ freq: 140, to: 60, dur: 0.12, type: 'square', vol: 0.12 });
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone({ freq: f, dur: 0.18, type: 'triangle', vol: 0.3 }), i * 110));
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone({ freq: f, dur: 0.25, type: 'sawtooth', vol: 0.15 }), i * 160));
  },
};

export function vibrate(ms) {
  if (settings.vibra && navigator.vibrate) {
    try {
      navigator.vibrate(ms);
    } catch {
      /* ignore */
    }
  }
}
