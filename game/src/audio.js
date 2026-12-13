// WebAudio bleeps only — no audio files, no network.
// Created lazily on the first user gesture so browsers allow it.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.08); },
  move() { tone(440, 0.08, 'sine', 0.09); tone(554, 0.08, 'sine', 0.07, 0.06); },
  slash() { tone(220, 0.12, 'sawtooth', 0.10); tone(110, 0.16, 'sawtooth', 0.08, 0.05); },
  bow() { tone(880, 0.06, 'triangle', 0.09); tone(1320, 0.10, 'sine', 0.06, 0.05); },
  heal() { tone(523, 0.14, 'sine', 0.09); tone(784, 0.18, 'sine', 0.08, 0.09); },
  hurt() { tone(160, 0.15, 'square', 0.07); },
  turn() { tone(392, 0.10, 'triangle', 0.08); tone(523, 0.12, 'triangle', 0.08, 0.09); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.10, i * 0.12)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'sawtooth', 0.07, i * 0.14)); },
  click() { tone(520, 0.05, 'triangle', 0.06); },
};

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
