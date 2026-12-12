// Synthesized WebAudio: paper snaps, brass stamps, tide bells. No audio files.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac || muted) return;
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

function noise(dur, gain = 0.08, delay = 0) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const g = ac.createGain();
  g.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  card() { noise(0.09, 0.1); tone(660, 0.08, "triangle", 0.05, 880); },
  hit(big = false) { tone(big ? 110 : 170, 0.16, "square", 0.1, 55); noise(0.12, 0.12); },
  block() { tone(420, 0.12, "triangle", 0.1, 300); tone(840, 0.08, "sine", 0.05); },
  hurt() { tone(220, 0.22, "sawtooth", 0.09, 90); },
  coin() { tone(1320, 0.09, "sine", 0.08); tone(1760, 0.14, "sine", 0.08, null, 0.07); },
  stamp() { tone(90, 0.2, "sine", 0.22, 45); noise(0.06, 0.14); },
  power() { [523, 659, 784].forEach((f, i) => tone(f, 0.18, "triangle", 0.09, null, i * 0.08)); },
  win() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.1, null, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, "triangle", 0.1, null, i * 0.16)); },
  turn() { tone(880, 0.07, "sine", 0.05); },
  select() { tone(740, 0.05, "sine", 0.04); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }
