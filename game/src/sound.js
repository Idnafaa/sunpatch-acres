// Sunpatch Acres — sounds, synthesised live with WebAudio.
// No audio files: every chirp, splash and coin ring is an oscillator
// with an envelope. The context only starts after a first gesture.

export function makeBoard() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx || muted) return ctx;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    } catch (err) {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      if (ac.state === 'suspended') ac.resume();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur + 0.02);
    } catch (err) {
      // Sound is garnish; a failure must never break the game.
    }
  }

  function pat(steps, gap) {
    steps.forEach((step, i) => {
      setTimeout(() => tone(step[0], step[1], step[2], step[3], step[4]), i * (gap || 70));
    });
  }

  return {
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    click() {
      tone(520, 0.06, 'triangle', 0.06);
    },
    plant() {
      pat([[300, 0.09, 'sine', 0.12], [380, 0.1, 'sine', 0.1]]);
    },
    water() {
      pat([[700, 0.12, 'sine', 0.09, 320], [560, 0.12, 'sine', 0.08, 260], [440, 0.14, 'sine', 0.07, 210]], 90);
    },
    harvest() {
      pat([[523, 0.1, 'triangle', 0.12], [659, 0.1, 'triangle', 0.12], [784, 0.16, 'triangle', 0.12]], 80);
    },
    coins() {
      pat([[880, 0.09, 'square', 0.05], [1174, 0.09, 'square', 0.05], [1568, 0.18, 'square', 0.05]], 70);
    },
    win() {
      pat([[523, 0.12, 'triangle', 0.12], [659, 0.12, 'triangle', 0.12], [784, 0.12, 'triangle', 0.12], [1046, 0.22, 'triangle', 0.12]], 100);
    },
    spray() {
      pat([[1200, 0.08, 'sawtooth', 0.04, 900], [1000, 0.1, 'sawtooth', 0.04, 700]], 60);
    },
    feed() {
      pat([[240, 0.12, 'sine', 0.11, 360], [360, 0.14, 'sine', 0.1, 480]], 90);
    },
    dayChime() {
      pat([[392, 0.14, 'sine', 0.09], [523, 0.2, 'sine', 0.09]], 120);
    },
    error() {
      tone(160, 0.18, 'sawtooth', 0.07, 110);
    },
  };
}
