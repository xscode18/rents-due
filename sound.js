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
  const music = gain(0.5), effects = gain(1), echo = gain(0.2);
  const warm = ctx.createBiquadFilter(); // takes the edge off
  warm.type = 'lowpass';
  warm.frequency.value = 9000;
  const room = ctx.createConvolver();    // a soft room, made from fading noise
  room.buffer = noise(ctx, 1.9, t => Math.pow(1 - t, 3.2) * 0.5);
  music.connect(warm).connect(out);
  const pump = gain(1);                  // chords and leads dip a little on every kick
  pump.connect(music);
  echo.connect(room).connect(pump);
  effects.connect(out);
  return { ctx, music, effects, echo, pump, hiss: noise(ctx, 0.5, () => 1) };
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
  mix.music.gain.setTargetAtTime(muted || !musicOn ? 0 : 0.5, audio.currentTime, 0.15);
}
function setMuted(on) { muted = on; localStorage.setItem('rentsdue-muted', on ? '1' : '0'); applyVolumes(); }
function setMusic(on) { musicOn = on; localStorage.setItem('rentsdue-music', on ? '1' : '0'); applyVolumes(); }

// ---------- instruments ----------
const pitch = midi => 440 * Math.pow(2, (midi - 69) / 12);

// One wave with a quick start and a smooth fade.
function wave(m, to, freq, at, length, type, gain, attack = 0.008, hold = false) {
  const osc = m.ctx.createOscillator(), env = m.ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + attack);
  if (hold) env.gain.linearRampToValueAtTime(gain * 0.62, at + Math.max(attack + 0.01, length * 0.8)); // stays up for most of the note
  env.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(length, attack + 0.03));
  osc.connect(env);
  to.forEach(t => env.connect(t));
  osc.start(at);
  osc.stop(at + Math.max(length, attack + 0.03) + 0.03);
  return osc;
}
// A filter that opens on each note and closes again, which gives plucks and basses their "wow".
function wah(m, at, from, to, seconds, type = 'lowpass') {
  const f = m.ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = 2.5;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(to, at + seconds);
  return f;
}
function bass(m, midi, at, length) {
  const f = wah(m, at, 950, 240, 0.16);
  f.connect(m.music);
  wave(m, [f], pitch(midi), at, length, 'sawtooth', 0.2, 0.006, true);
  wave(m, [m.music], pitch(midi), at, length, 'sine', 0.24, 0.01, true);
}
// Short chords for the funk, long ones for the slow song.
function chord(m, notes, at, length, gain, bright = 1300) {
  const f = wah(m, at, bright, bright * 0.45, Math.max(0.12, length * 0.8));
  f.connect(m.pump);
  f.connect(m.echo);
  notes.forEach(n => [-6, 6].forEach(cents => wave(m, [f], pitch(n + cents / 100), at, length, 'sawtooth', gain, length > 0.5 ? 0.04 : 0.006, true)));
}
function pluck(m, midi, at, gain) {
  const f = wah(m, at, 2600, 500, 0.12);
  f.connect(m.pump);
  f.connect(m.echo);
  wave(m, [f], pitch(midi), at, 0.16, 'square', gain, 0.004);
}
function lead(m, midi, at, length, gain) {
  const f = wah(m, at, 2400, 1100, 0.3);
  f.connect(m.pump);
  f.connect(m.echo);
  const a = wave(m, [f], pitch(midi), at, length + 0.08, 'square', gain, 0.012, true);
  const b = wave(m, [f], pitch(midi + 0.07), at, length + 0.08, 'sawtooth', gain * 0.7, 0.012, true);
  [a, b].forEach(o => { o.frequency.setValueAtTime(pitch(midi - 0.6), at); o.frequency.exponentialRampToValueAtTime(pitch(midi), at + 0.045); }); // slides up into the note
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
function thump(m, at, gain) {
  const osc = wave(m, [m.music], 150, at, 0.24, 'sine', gain, 0.003);
  osc.frequency.setValueAtTime(150, at);
  osc.frequency.exponentialRampToValueAtTime(48, at + 0.08);
  m.pump.gain.setValueAtTime(0.62, at);
  m.pump.gain.linearRampToValueAtTime(1, at + 0.17);
}
function snare(m, at, gain) {
  drum(m, at, 0.13, gain, 'bandpass', 1900);
  drum(m, at, 0.06, gain * 0.5, 'highpass', 5000);
  wave(m, [m.music], 190, at, 0.09, 'triangle', gain * 0.7, 0.003);
}

// ---------- the songs ----------
// Each bar has 16 steps. In drum lines: x = hit, o = open or long, - = soft, . = rest.
// bass: [step, note, steps long]. chords: one per bar. riffs: two-bar tunes. Notes are MIDI numbers.
const SONGS = [
  { name: 'Payday', tempo: 104, swing: 0.56, // funk
    kick: ['x.....x...x.....', 'x..x......x...x.'], snare: '....x..-.-..x...', fill: '....x..-.-x.xxxx', hat: 'x-x-x-x-x-x-x-o.',
    stab: '...x..x....x....', stabLength: 0.15, stabGain: 0.055, bright: 1700,
    a: { chords: [[53, 57, 60, 64], [53, 57, 59, 64]], bass: [[[0, 38, 2], [3, 50, 1], [6, 48, 1], [7, 50, 2], [10, 45, 2], [14, 48, 1]], [[0, 43, 2], [3, 55, 1], [6, 53, 1], [7, 55, 2], [10, 50, 2], [14, 37, 1]]] },
    b: { chords: [[57, 60, 62, 65], [58, 62, 64, 67], [53, 57, 60, 64], [53, 57, 60, 64]], bass: [[[0, 34, 2], [3, 46, 1], [6, 45, 1], [7, 46, 2], [10, 41, 2], [14, 35, 1]], [[0, 36, 2], [3, 48, 1], [6, 46, 1], [7, 48, 2], [10, 43, 2], [14, 37, 1]], [[0, 38, 2], [3, 50, 1], [6, 48, 1], [7, 50, 2], [10, 45, 2], [14, 48, 1]], [[0, 38, 3], [6, 45, 1], [8, 38, 1], [10, 41, 1], [12, 43, 1], [14, 45, 1]]] },
    riffs: [[[[4, 69, 2], [6, 72, 2], [10, 74, 4]], [[2, 71, 1], [3, 69, 2], [6, 67, 4]]], [[[0, 74, 2], [3, 72, 1], [4, 69, 2], [8, 67, 2], [10, 69, 4]], [[8, 65, 2], [10, 67, 4]]], [[[2, 77, 2], [4, 76, 2], [6, 74, 2], [10, 69, 4]], [[2, 67, 2], [4, 69, 1], [6, 74, 6]]]] },
  { name: 'Last bus home', tempo: 82, swing: 0.59, dusty: true, // lo-fi hip-hop
    kick: ['x......x..x.....', 'x......x..x..x..'], snare: '....x.......x..-', fill: '....x..-....x.x-', hat: 'x.x-x.x.x-x.x.x-', late: 0.016,
    stab: 'o.........o.....', stabLength: 1.5, stabGain: 0.032, bright: 900,
    a: { chords: [[60, 64, 67, 71], [57, 60, 64, 67], [57, 60, 64, 65], [56, 62, 65, 71]], bass: [[[0, 45, 4], [7, 52, 1], [10, 45, 3]], [[0, 41, 4], [7, 48, 1], [10, 41, 3]], [[0, 38, 4], [7, 45, 1], [10, 38, 3]], [[0, 40, 4], [7, 47, 1], [10, 40, 2], [14, 44, 1]]] },
    b: { chords: [[57, 60, 64, 67], [59, 62, 65, 69], [55, 59, 64, 67], [60, 64, 67, 71]], bass: [[[0, 41, 4], [7, 48, 1], [10, 41, 3]], [[0, 43, 4], [7, 50, 1], [10, 43, 3]], [[0, 40, 4], [7, 47, 1], [10, 40, 3]], [[0, 45, 4], [7, 40, 1], [10, 43, 2], [14, 44, 1]]] },
    riffs: [[[[2, 76, 2], [4, 74, 1], [5, 72, 1], [6, 69, 5]], [[6, 72, 1], [7, 71, 1], [8, 69, 5]]], [[[4, 72, 2], [6, 74, 2], [8, 76, 5]], [[2, 79, 2], [4, 76, 2], [6, 72, 5]]], [[[0, 81, 3], [4, 79, 2], [6, 76, 5]], [[4, 72, 1], [5, 76, 1], [6, 74, 6]]]] },
  { name: 'City lights', tempo: 114, swing: 0.5, // synth-pop
    kick: ['x...x...x...x...', 'x...x...x...x.x.'], snare: '....x.......x...', fill: '....x..x..x.xxxx', hat: '..o...o...o...o-',
    stab: 'o...............', stabLength: 1.9, stabGain: 0.02, bright: 1500, arp: true,
    a: { chords: [[57, 60, 65, 69], [59, 62, 67, 71], [57, 60, 64, 69], [55, 60, 64, 67]], roots: [41, 43, 45, 36] },
    b: { chords: [[57, 62, 65, 69], [57, 60, 64, 69], [57, 60, 65, 69], [59, 62, 67, 71]], roots: [38, 45, 41, 43] },
    riffs: [[[[0, 72, 3], [3, 76, 3], [6, 77, 2], [8, 76, 4]], [[0, 74, 3], [3, 71, 3], [6, 74, 6]]], [[[4, 77, 2], [6, 76, 2], [8, 72, 5]], [[4, 74, 2], [6, 76, 2], [8, 79, 5]]], [[[0, 81, 4], [6, 79, 1], [7, 77, 1], [8, 76, 4]], [[2, 74, 2], [4, 76, 2], [6, 74, 6]]]] },
];
// Eight bars each. Layers drop in and out so the loop never wears thin.
const SECTIONS = [
  { part: 'a', drums: 1, bass: 1 }, { part: 'a', drums: 1, bass: 1, chords: 1 }, { part: 'a', drums: 1, bass: 1, chords: 1, riff: 0 }, { part: 'b', drums: 1, bass: 1, chords: 1 },
  { part: 'a', drums: 1, bass: 1, riff: 1 }, { part: 'a', bass: 1, chords: 1 }, { part: 'b', drums: 1, bass: 1, chords: 1, riff: 2 },
];
const SONG_BARS = SECTIONS.length * 8;

// Plays one bar and returns how long it lasts.
function playBar(m, count, at) {
  const song = SONGS[Math.floor(count / SONG_BARS) % SONGS.length];
  const section = SECTIONS[Math.floor(count / 8) % SECTIONS.length], n = count % 8, part = song[section.part];
  const step = 60 / song.tempo / 4;
  const when = s => at + (s + (s % 2 ? (song.swing - 0.5) * 2 : 0)) * step;
  const human = () => 0.9 + Math.random() * 0.2;
  const line = (pattern, play) => [...pattern].forEach((c, s) => { if (c !== '.') play(when(s), c); });
  const notes = part.chords[n % part.chords.length];
  if (section.drums) {
    line(song.kick[n % 2], t => thump(m, t, 0.34 * human()));
    line(n === 7 ? song.fill : song.snare, (t, c) => snare(m, t + (song.late || 0), (c === '-' ? 0.03 : 0.12) * human()));
    line(song.hat, (t, c) => drum(m, t, c === 'o' ? 0.16 : 0.035, (c === '-' ? 0.014 : 0.03) * human(), 'highpass', 7800));
  } else line('x.....x.........', t => thump(m, t, 0.26));
  if (section.bass && part.bass) part.bass[n % part.bass.length].forEach(([s, note, length]) => bass(m, note, when(s), length * step * 0.95));
  if (section.bass && part.roots) [0, 2, 4, 6, 8, 10, 12, 14].forEach((s, i) => bass(m, part.roots[n % 4] + (i % 4 === 3 ? 12 : 0), when(s), step * 1.5));
  if (section.chords) line(song.stab, t => chord(m, notes, t, song.stabLength, song.stabGain * human(), song.bright));
  if (section.chords && song.arp) [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 3, 1, 2].forEach((k, s) => { if (s % 8 !== 7) pluck(m, notes[k] + 12, when(s), 0.02 * human()); });
  // The tune answers itself: two bars on, two bars off.
  if (section.riff !== undefined && n % 4 < 2) song.riffs[(section.riff + (n > 3 ? 1 : 0)) % 3][n % 2].forEach(([s, note, length]) => lead(m, note, when(s), length * step * 0.95, 0.036));
  if (song.dusty) for (let i = 0; i < 5; i++) drum(m, at + Math.random() * step * 15, 0.012, 0.012 * Math.random(), 'highpass', 3000); // record crackle
  return step * 16;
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
