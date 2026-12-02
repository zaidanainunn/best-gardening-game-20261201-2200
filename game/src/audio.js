// KEBUN SENJA — bunyi sintetis WebAudio, tanpa file suara luar.
// Semua SFX dibuat dari oscillator/noise di sini; gagal diam-diam bila audio diblokir.

let ctx = null;
let muted = false;

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
  const c = ac();
  if (!c || muted) return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  } catch { /* audio opsional */ }
}

function noise(dur, vol = 0.08, freq = 1200) {
  const c = ac();
  if (!c || muted) return;
  try {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  } catch { /* audio opsional */ }
}

export const sfx = {
  plant() { tone(420, 0.12, 'sine', 0.12, 640); noise(0.08, 0.04, 900); },
  water() { noise(0.5, 0.09, 2400); tone(300, 0.3, 'sine', 0.05, 180); },
  harvest() { tone(660, 0.1, 'sine', 0.12); setTimeout(() => tone(880, 0.14, 'sine', 0.12), 90); },
  coin() { tone(990, 0.09, 'triangle', 0.12); setTimeout(() => tone(1320, 0.16, 'triangle', 0.12), 80); },
  snail() { tone(220, 0.15, 'square', 0.06, 140); },
  sleep() { tone(523, 0.25, 'sine', 0.08, 392); setTimeout(() => tone(392, 0.35, 'sine', 0.08, 330), 200); },
  error() { tone(160, 0.15, 'square', 0.06, 120); },
  wither() { tone(300, 0.4, 'sawtooth', 0.05, 140); },
  click() { tone(700, 0.05, 'sine', 0.06); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
  unlock() { ac(); },
};
