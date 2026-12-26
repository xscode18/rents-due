// RENT'S DUE: all music and sound effects, made with Web Audio. No audio files.
let audio = null;
let mix = null;            // { music, effects, echo }: where instruments plug in
let muted = localStorage.getItem('rentsdue-muted') === '1';
let musicOn = localStorage.getItem('rentsdue-music') !== '0';
let nextBar = 0;
let bar = 0;

// Browsers only allow sound after a click, so this runs on the first one.
function startAudio() {
  if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
  audio = new AudioContext();
  mix = buildMixer(audio);
  applyVolumes();
  nextBar = audio.currentTime + 0.4;
  setInterval(playMusic, 200);
}

function buildMixer(ctx) {
  const out = ctx.createDynamicsCompressor();
  out.threshold.value = -16;
  out.ratio.value = 3;
  out.connect(ctx.destination);
  const gain = value => { const g = ctx.createGain(); g.gain.value = value; return g; };
  const music = gain(0.85), effects = gain(1), echo = gain(0.32);
  const warm = ctx.createBiquadFilter(); // takes the edge off, like an old radio
  warm.type = 'lowpass';
  warm.frequency.value = 5200;
  const room = ctx.createConvolver();    // a soft room, made from fading noise
  room.buffer = noise(ctx, 1.9, t => Math.pow(1 - t, 3.2) * 0.5);
  music.connect(warm).connect(out);
  echo.connect(room).connect(music);
  effects.connect(out);
  return { ctx, music, effects, echo, hiss: noise(ctx, 0.5, () => 1) };
}

function noise(ctx, seconds, level) {
  const size = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, size, ctx.sampleRate);
  [0, 1].forEach(side => { const data = buffer.getChannelData(side); for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * level(i / size); });
  return buffer;
}

function applyVolumes() {
  if (!mix) return;
  mix.effects.gain.setTargetAtTime(muted ? 0 : 1, audio.currentTime, 0.02);
  mix.music.gain.setTargetAtTime(muted || !musicOn ? 0 : 0.85, audio.currentTime, 0.15);
}
function setMuted(on) { muted = on; localStorage.setItem('rentsdue-muted', on ? '1' : '0'); applyVolumes(); }
function setMusic(on) { musicOn = on; localStorage.setItem('rentsdue-music', on ? '1' : '0'); applyVolumes(); }

// ---------- instruments ----------
const pitch = midi => 440 * Math.pow(2, (midi - 69) / 12);

// One wave with a quick start and a smooth fade.
function wave(m, to, freq, at, length, type, gain, attack = 0.008) {
  const osc = m.ctx.createOscillator(), env = m.ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(length, attack + 0.03));
  osc.connect(env);
  to.forEach(t => env.connect(t));
  osc.start(at);
  osc.stop(at + Math.max(length, attack + 0.03) + 0.03);
  return osc;
}
// Electric piano: a sine wave whose tone is bright at first, then mellow.
function keys(m, midi, at, length, gain) {
  const freq = pitch(midi);
  const body = wave(m, [m.music, m.echo], freq, at, length * 1.5 + 0.5, 'sine', gain);
  const colour = m.ctx.createOscillator(), depth = m.ctx.createGain();
  colour.frequency.value = freq * 2;
  depth.gain.setValueAtTime(freq * 1.1, at);
  depth.gain.exponentialRampToValueAtTime(freq * 0.08, at + 0.5);
  colour.connect(depth).connect(body.frequency);
  colour.start(at);
  colour.stop(at + length * 1.5 + 0.6);
}
// Vibraphone for the tune.
function bell(m, midi, at, length, gain) {
  wave(m, [m.music, m.echo], pitch(midi), at, length + 0.8, 'sine', gain);
  wave(m, [m.music, m.echo], pitch(midi) * 4, at, 0.22, 'sine', gain * 0.16);
}
function bass(m, midi, at, length) {
  wave(m, [m.music], pitch(midi), at, length, 'sine', 0.2, 0.02);
  wave(m, [m.music], pitch(midi), at, length * 0.7, 'triangle', 0.07, 0.02);
}
function drum(m, at, length, gain, type, freq) {
  const src = m.ctx.createBufferSource(), filter = m.ctx.createBiquadFilter(), env = m.ctx.createGain();
  src.buffer = m.hiss;
  filter.type = type;
  filter.frequency.value = freq;
  env.gain.setValueAtTime(gain, at);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  src.connect(filter).connect(env).connect(m.music);
  src.start(at, Math.random() * 0.2, length + 0.02);
}
function kick(m, at) {
  const osc = wave(m, [m.music], 105, at, 0.2, 'sine', 0.24, 0.004);
  osc.frequency.setValueAtTime(105, at);
  osc.frequency.exponentialRampToValueAtTime(46, at + 0.09);
}

// ---------- the two songs ----------
// chords: one bar each, as [beat, bass note, notes]. tune: one bar each, as [beat, note, length]. Notes are MIDI numbers.
const SONGS = [
  { tempo: 76, swing: 0.62, stabs: [[0, 1.3], [1.5, 0.5], [2.5, 1.2]], // Sunday morning, before the rent
    chords: [[[0, 41, [57, 60, 64, 67]]], [[0, 40, [58, 62, 64, 67]], [2, 45, [55, 61, 64, 69]]], [[0, 38, [53, 57, 60, 64]]], [[0, 36, [51, 55, 58, 62]], [2, 41, [51, 57, 62, 67]]],
      [[0, 46, [53, 57, 60, 62]]], [[0, 45, [55, 60, 64, 67]], [2, 38, [54, 60, 64, 69]]], [[0, 43, [53, 58, 62, 69]]], [[0, 36, [52, 58, 62, 69]]]],
    tune: [[[0, 69, 1], [1, 72, 0.5], [1.5, 76, 1.5], [3, 74, 0.5], [3.5, 72, 0.5]], [[0, 74, 1], [1, 70, 0.5], [1.5, 67, 0.5], [2, 73, 1], [3, 76, 1]], [[0, 77, 1.5], [1.5, 76, 0.5], [2, 74, 0.5], [2.5, 72, 1.5]], [[0, 75, 1], [1, 74, 0.5], [1.5, 72, 0.5], [2, 69, 1], [3, 72, 1]],
      [[0, 74, 1.5], [1.5, 72, 0.5], [2, 69, 2]], [[0, 72, 1], [1, 69, 0.5], [1.5, 67, 0.5], [2, 66, 1], [3, 69, 1]], [[0, 70, 1], [1, 74, 0.5], [1.5, 77, 1.5], [3, 76, 0.5], [3.5, 74, 0.5]], [[0, 76, 1], [1, 74, 0.5], [1.5, 69, 0.5], [2, 67, 2]]] },
  { tempo: 104, swing: 0.5, stabs: [[0, 1], [1.5, 0.6], [3, 0.6]], // bossa nova for the walk to the bank
    chords: [[[0, 43, [59, 62, 66, 69]]], [[0, 42, [57, 61, 64, 69]]], [[0, 40, [55, 59, 62, 66]]], [[0, 45, [55, 59, 61, 66]]], [[0, 38, [57, 61, 64, 66]]], [[0, 47, [57, 61, 62, 66]]], [[0, 40, [55, 59, 62, 66]]], [[0, 45, [55, 59, 62, 64]]]],
    tune: [[[0, 71, 1.5], [1.5, 74, 1], [2.5, 78, 1.5]], [[0, 76, 1.5], [1.5, 73, 1], [2.5, 69, 1.5]], [[0, 67, 1], [1, 71, 0.5], [1.5, 74, 1], [2.5, 78, 1]], [[0, 76, 2], [2.5, 73, 0.5], [3, 71, 1]],
      [[0, 69, 1.5], [1.5, 73, 1], [2.5, 76, 1.5]], [[0, 74, 1.5], [1.5, 73, 0.5], [2, 71, 2]], [[0, 67, 1], [1, 69, 0.5], [1.5, 71, 1], [2.5, 74, 1.5]], [[0, 74, 1], [1, 71, 2.5]]] },
];
// Each song plays four rounds of eight bars: gentle start, tune, tune an octave down with less drums, tune again.
const ROUNDS = [{ tune: null, drums: 1 }, { tune: 0, drums: 2 }, { tune: -12, drums: 0 }, { tune: 0, drums: 2 }];

// Plays one bar and returns how long it lasts.
function playBar(m, count, at) {
  const song = SONGS[Math.floor(count / 32) % SONGS.length];
  const round = ROUNDS[Math.floor(count / 8) % 4], n = count % 8;
  const beat = 60 / song.tempo;
  const when = b => at + (Math.floor(b) + (b % 1 === 0.5 ? song.swing : b % 1)) * beat;
  const chords = song.chords[n];
  chords.forEach(([start, root]) => {
    const span = chords.length > 1 ? 2 : 4;
    bass(m, root, when(start), beat * 1.3);
    bass(m, span === 4 ? root + 7 : root + 12, when(start + (span === 4 ? 2 : 1)), beat * 0.9);
    if (span === 4) bass(m, root, when(3.5), beat * 0.4);
  });
  song.stabs.forEach(([b, length], i) => {
    const chord = [...chords].reverse().find(c => c[0] <= b);
    chord[2].forEach((note, k) => keys(m, note, when(b) + k * 0.012, length * beat, i ? 0.026 : 0.036));
  });
  if (round.tune !== null) song.tune[n].forEach(([b, note, length]) => bell(m, note + round.tune, when(b), length * beat, 0.06));
  if (round.drums > 0) { kick(m, when(0)); kick(m, when(2.5)); [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach(b => drum(m, when(b), 0.05, b % 1 ? 0.014 : 0.024, 'highpass', 7500)); }
  if (round.drums > 1) [1, 3].forEach(b => drum(m, when(b), 0.16, 0.05, 'bandpass', 1900));
  return beat * 4;
}
function playMusic() {
  if (muted || !musicOn || document.hidden) { nextBar = Math.max(nextBar, audio.currentTime + 0.1); return; }
  while (nextBar < audio.currentTime + 0.6) {
    const at = Math.max(nextBar, audio.currentTime + 0.05); // never catch up on missed bars all at once
    nextBar = at + playBar(mix, bar++, at);
  }
}

// ---------- effects ----------
// name: [note, start, length, volume]
const SOUNDS = {
  click: [[76, 0, 0.06, 0.05]],
  travel: [[60, 0, 0.12, 0.09], [67, 0.08, 0.16, 0.09]],
  coin: [[83, 0, 0.12, 0.08], [88, 0.08, 0.4, 0.09]],
  good: [[72, 0, 0.16, 0.09], [76, 0.08, 0.16, 0.09], [79, 0.16, 0.34, 0.1]],
  study: [[69, 0, 0.16, 0.09], [73, 0.1, 0.16, 0.09], [76, 0.2, 0.3, 0.09]],
  turn: [[67, 0, 0.2, 0.09], [72, 0.1, 0.2, 0.09], [76, 0.2, 0.45, 0.1]],
  bad: [[58, 0, 0.2, 0.12], [55, 0.14, 0.4, 0.12]],
  news: [[74, 0, 0.1, 0.08], [74, 0.12, 0.1, 0.08], [81, 0.24, 0.35, 0.09]],
  reels: [[72, 0, 0.05, 0.06], [74, 0.09, 0.05, 0.06], [72, 0.18, 0.05, 0.06], [74, 0.27, 0.05, 0.06], [72, 0.36, 0.05, 0.06], [79, 0.5, 0.2, 0.08]],
  win: [[72, 0, 0.2, 0.1], [76, 0.11, 0.2, 0.1], [79, 0.22, 0.2, 0.1], [84, 0.33, 0.4, 0.11], [79, 0.5, 0.2, 0.09], [84, 0.62, 0.9, 0.12]],
};
function sfx(name) {
  if (!audio || muted) return;
  SOUNDS[name].forEach(([note, start, length, gain]) => { const at = audio.currentTime + start; wave(mix, [mix.effects], pitch(note), at, length + 0.1, 'triangle', gain); wave(mix, [mix.effects], pitch(note) * 2, at, length * 0.6, 'sine', gain * 0.35); });
}
