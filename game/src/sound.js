// WebAudio blips, synthesised in code — no sound files anywhere.
// Browsers only let an AudioContext run after a gesture, so every
// sound waits until the player's first click or keypress.

let audioCtx = null;

export function wakeAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function blip(freq, at, len, wave = 'sine', vol = 0.08) {
  if (!audioCtx) return;
  const start = audioCtx.currentTime + at;
  const osc = audioCtx.createOscillator();
  const amp = audioCtx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(vol, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + len);
  osc.connect(amp).connect(audioCtx.destination);
  osc.start(start);
  osc.stop(start + len + 0.02);
}

export const sfx = {
  plant() { blip(320, 0, 0.09, 'triangle'); blip(210, 0.05, 0.1, 'triangle'); },
  water() { blip(700, 0, 0.16, 'sine', 0.05); blip(520, 0.07, 0.16, 'sine', 0.05); blip(880, 0.13, 0.1, 'sine', 0.04); },
  harvest() { blip(523, 0, 0.09, 'triangle'); blip(659, 0.07, 0.09, 'triangle'); blip(784, 0.14, 0.14, 'triangle'); },
  coin() { blip(988, 0, 0.08, 'square', 0.05); blip(1319, 0.07, 0.16, 'square', 0.05); },
  spray() { blip(1200, 0, 0.05, 'sawtooth', 0.03); blip(1000, 0.05, 0.05, 'sawtooth', 0.03); },
  thud() { blip(140, 0, 0.12, 'sine', 0.1); },
  error() { blip(180, 0, 0.14, 'square', 0.05); },
  dawn() { blip(392, 0, 0.12, 'sine', 0.05); blip(523, 0.1, 0.12, 'sine', 0.05); blip(659, 0.2, 0.2, 'sine', 0.05); },
};
