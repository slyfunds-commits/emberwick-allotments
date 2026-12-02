// Sound only: a tiny WebAudio synth, no audio files. A soft blip for every
// action (till, plant, water, harvest), a coin arpeggio for a sale, and a
// two-note chime when the day ends. Silent until the first gesture, so the
// game never surprises a browser's autoplay rules.
// Every sound is a few oscillators: nothing to download, nothing to license.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(gain, ctx.currentTime + when);
      amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(ctx.currentTime + when);
      osc.stop(ctx.currentTime + when + dur + 0.02);
    } catch {
      // Audio is garnish: a failure here must never break the game.
    }
  }

  return {
    /** Call from any real gesture so the context is allowed to start. */
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    till() {
      tone(140, 0.08, 'triangle', 0.07);
    },
    plant() {
      tone(520, 0.09, 'sine', 0.07);
      tone(660, 0.1, 'sine', 0.06, 0.07);
    },
    water() {
      tone(880, 0.12, 'sine', 0.05);
      tone(740, 0.14, 'sine', 0.04, 0.08);
    },
    harvest() {
      tone(660, 0.08, 'triangle', 0.07);
      tone(880, 0.1, 'triangle', 0.06, 0.06);
    },
    coin() {
      tone(988, 0.09, 'sine', 0.07);
      tone(1319, 0.14, 'sine', 0.06, 0.08);
    },
    dayEnd() {
      tone(523, 0.16, 'sine', 0.07);
      tone(784, 0.24, 'sine', 0.06, 0.14);
    },
    deny() {
      tone(180, 0.12, 'square', 0.04);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
