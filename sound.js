// RENT'S DUE: all sound, made with Web Audio. No audio files.
let audio = null;
let master = null;
let muted = localStorage.getItem('rentsdue-muted') === '1';
let nextBar = 0;
let bar = 0;

// Browsers only allow sound after a click, so this runs on the first one.
function startAudio() {
  if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
  audio = new AudioContext();
  master = audio.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(audio.destination);
  nextBar = audio.currentTime + 0.3;
  setInterval(music, 200);
}

function setMuted(on) {
  muted = on;
  localStorage.setItem('rentsdue-muted', on ? '1' : '0');
  if (master) master.gain.setTargetAtTime(on ? 0 : 1, audio.currentTime, 0.02);
}

function tone(freq, at, length, type = 'triangle', gain = 0.12) {
  const osc = audio.createOscillator();
  const env = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(env).connect(master);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

// name: [frequency, start, length, wave, volume]
const SOUNDS = {
  click: [[660, 0, 0.05, 'triangle', 0.06]],
  travel: [[330, 0, 0.08], [440, 0.07, 0.1]],
  coin: [[988, 0, 0.09, 'square', 0.045], [1319, 0.08, 0.3, 'square', 0.045]],
  good: [[523, 0, 0.12], [784, 0.09, 0.22]],
  study: [[440, 0, 0.12], [554, 0.1, 0.12], [659, 0.2, 0.2]],
  turn: [[392, 0, 0.18], [523, 0.09, 0.18], [659, 0.18, 0.35]],
  bad: [[294, 0, 0.2, 'sawtooth', 0.05], [277, 0.15, 0.2, 'sawtooth', 0.05], [262, 0.3, 0.4, 'sawtooth', 0.05]],
  news: [[587, 0, 0.08, 'square', 0.03], [587, 0.12, 0.08, 'square', 0.03], [880, 0.24, 0.2, 'square', 0.03]],
  win: [[523, 0, 0.2], [659, 0.11, 0.2], [784, 0.22, 0.2], [1047, 0.33, 0.3], [784, 0.5, 0.15], [1047, 0.62, 0.7]],
};
function sfx(name) {
  if (!audio || muted) return;
  SOUNDS[name].forEach(([freq, at, length, type, gain]) => tone(freq, audio.currentTime + at, length, type, gain));
}

// A slow four-chord loop with a wandering melody.
const CHORDS = [[196, 247, 294, 370], [165, 196, 247, 330], [131, 196, 262, 330], [147, 220, 262, 349]];
const TUNE = [[2, 3, 1, null], [3, null, 2, 1], [null, 3, 2, 3], [1, 2, null, null]];
function music() {
  if (muted || document.hidden) { nextBar = Math.max(nextBar, audio.currentTime + 0.1); return; }
  while (nextBar < audio.currentTime + 0.5) {
    const beat = 60 / 84;
    const chord = CHORDS[bar % 4];
    tone(chord[0] / 2, nextBar, beat * 3.4, 'sine', 0.06);
    chord.forEach((f, i) => tone(f, nextBar + i * 0.03, beat * 3.6, 'sine', 0.018));
    TUNE[(bar + (bar >> 2)) % 4].forEach((n, i) => { if (n !== null) tone(chord[n] * 2, nextBar + i * beat, beat * 0.9, 'triangle', 0.016); });
    nextBar += beat * 4;
    bar++;
  }
}
