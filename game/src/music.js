// Frostline Curling — the rink's own song, composed in code: a slow
// four-chord loop (Am - F - C - G) carried by a soft pad, a plucked bass
// and a bell that answers every second beat. All WebAudio, nothing
// sampled or borrowed. M toggles the whole thing.
import { audio } from './audio.js';

let master = null;
let playing = false;
let step = 0;
let timer = null;

// The loop runs at a gentle 72 BPM: one bass+pad chord every 8 beats,
// the bell answering on beats 3 and 6 of each chord.
const BEAT = 60 / 72;

// Am, F, C, G — the pad voices per chord, and the plucked root.
const CHORDS = [
  { root: 110.0, pad: [220.0, 261.63, 329.63] },   // A minor
  { root: 87.31, pad: [174.61, 220.0, 261.63] },   // F major
  { root: 65.41, pad: [261.63, 329.63, 392.0] },   // C major
  { root: 98.0,  pad: [196.0, 246.94, 293.66] },   // G major
];

function pluck(ac, freq, at, vol = 0.14) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + 0.7);
  osc.connect(gain).connect(master);
  osc.start(at);
  osc.stop(at + 0.75);
}

function bell(ac, freq, at) {
  const osc = ac.createOscillator();
  const osc2 = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc2.type = 'sine';
  osc.frequency.value = freq;
  osc2.frequency.value = freq * 2.01;   // a bright overtone, not a fifth
  gain.gain.setValueAtTime(0.0, at);
  gain.gain.linearRampToValueAtTime(0.09, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, at + 1.4);
  osc.connect(gain);
  osc2.connect(gain);
  gain.connect(master);
  osc.start(at); osc2.start(at);
  osc.stop(at + 1.5); osc2.stop(at + 1.5);
}

function pad(ac, freqs, at) {
  for (const f of freqs) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = f;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    gain.gain.setValueAtTime(0.0, at);
    gain.gain.linearRampToValueAtTime(0.028, at + 1.6);
    gain.gain.linearRampToValueAtTime(0.0, at + BEAT * 8 - 0.3);
    osc.connect(filter).connect(gain).connect(master);
    osc.start(at);
    osc.stop(at + BEAT * 8);
  }
}

// One step of the sequencer: called every beat, schedules this beat's voices.
function tick() {
  const ac = audio();
  if (!ac || !playing) return;
  const beatInLoop = step % 32;          // 4 chords x 8 beats
  const chord = CHORDS[(step / 8 | 0) % CHORDS.length];
  if (beatInLoop % 8 === 0) {
    pad(ac, chord.pad, ac.currentTime);
    pluck(ac, chord.root, ac.currentTime, 0.18);
  }
  if (beatInLoop % 8 === 3 || beatInLoop % 8 === 6) {
    bell(ac, chord.pad[(beatInLoop % 8 === 3) ? 1 : 2] * 2, ac.currentTime);
  }
  step++;
}

export function musicStart() {
  const ac = audio();
  if (!ac || playing) return;
  if (!master) {
    master = ac.createGain();
    master.gain.value = 0.9;
    master.connect(ac.destination);
  }
  playing = true;
  step = 0;
  timer = setInterval(tick, BEAT * 1000);
  tick();
}

export function musicStop() {
  playing = false;
  if (timer) { clearInterval(timer); timer = null; }
}

export function musicToggle() {
  if (playing) musicStop(); else musicStart();
  return playing;
}
