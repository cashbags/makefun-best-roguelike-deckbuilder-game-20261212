// WebAudio synth — no audio files. Paper, ink and fire: a card played is a
// page-snap, a flare is a whoosh of burning paper, a foe dying is a soft
// collapse of loose leaves. Everything is oscillators and filtered noise,
// created lazily on the first user gesture so Chrome never complains.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, filterFreq, gain = 0.1, delay = 0, type = 'bandpass') {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click: () => tone(660, 0.06, 'triangle', 0.05),
  draw: () => noise(0.12, 2400, 0.05),
  play: (age = 0) => { noise(0.1, 1800 + age * 700, 0.09); tone(320 + age * 140, 0.12, 'triangle', 0.06, 520 + age * 200); },
  hit: () => { noise(0.14, 700, 0.14, 0, 'lowpass'); tone(150, 0.14, 'sawtooth', 0.05, 70); },
  blocked: () => tone(240, 0.1, 'square', 0.04, 180),
  block: () => { tone(420, 0.14, 'triangle', 0.07); tone(630, 0.18, 'triangle', 0.05, null, 0.05); },
  hurt: () => { tone(196, 0.22, 'sawtooth', 0.09, 98); noise(0.18, 500, 0.1, 0, 'lowpass'); },
  heal: () => { tone(523, 0.2, 'sine', 0.07); tone(784, 0.28, 'sine', 0.06, null, 0.09); },
  gold: () => { tone(1318, 0.1, 'triangle', 0.06); tone(1760, 0.16, 'triangle', 0.05, null, 0.06); },
  age: () => noise(0.2, 3200, 0.035),
  flare: () => { noise(0.55, 900, 0.2, 0, 'lowpass'); noise(0.4, 2600, 0.1, 0.05); tone(880, 0.4, 'sawtooth', 0.04, 220); },
  die: () => { noise(0.4, 1200, 0.1); tone(330, 0.35, 'triangle', 0.06, 82); },
  turn: () => tone(440, 0.09, 'triangle', 0.05),
  reward: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, null, i * 0.09)); },
  relic: () => { [392, 587, 880, 1174].forEach((f, i) => tone(f, 0.3, 'sine', 0.06, null, i * 0.08)); },
  win: () => { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.45, 'triangle', 0.08, null, i * 0.13)); },
  lose: () => { [330, 262, 196, 131].forEach((f, i) => tone(f, 0.5, 'triangle', 0.08, null, i * 0.16)); },
  error: () => tone(140, 0.14, 'square', 0.05, 110),
};
