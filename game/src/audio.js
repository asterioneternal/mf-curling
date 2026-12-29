// Frostline Curling — synthesized audio (WebAudio, no asset files): stone growl, brush hiss, chime.
let ctx = null;
export function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  return ctx;
}

// low granular rumble when a stone is released
export function stoneGrowl(pitch = 1) {
  const ac = audio(); if (!ac) return;
  const o = ac.createOscillator(); const g = ac.createGain();
  o.type = 'sawtooth'; o.frequency.value = 90 * pitch;
  g.gain.setValueAtTime(0.12, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.5);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + 0.5);
}

// brush hiss, held while sweeping
export function brushHiss(on) {
  const ac = audio(); if (!ac) return;
  if (on && !brushHiss.node) {
    const buf = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
    const src = ac.createBufferSource(); const g = ac.createGain();
    src.buffer = buf; src.loop = true;
    g.gain.value = 0.05;
    src.connect(g).connect(ac.destination);
    src.start();
    brushHiss.node = src;
  } else if (!on && brushHiss.node) {
    brushHiss.node.stop(); brushHiss.node = null;
  }
}

export function chime(freq = 660) {
  const ac = audio(); if (!ac) return;
  const o = ac.createOscillator(); const g = ac.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.15, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.8);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + 0.8);
}

// sharp stone-on-stone clack, volume from impact strength (0..1)
let clackBuf = null;
export function stoneClack(vol = 0.5) {
  const ac = audio(); if (!ac) return;
  if (!clackBuf) {
    clackBuf = ac.createBuffer(1, ac.sampleRate * 0.08, ac.sampleRate);
    const d = clackBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  }
  const src = ac.createBufferSource(); const g = ac.createGain(); const f = ac.createBiquadFilter();
  src.buffer = clackBuf;
  f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 1.4;
  g.gain.value = Math.min(0.5, 0.06 + vol * 0.44);
  src.connect(f).connect(g).connect(ac.destination);
  src.start();
}
