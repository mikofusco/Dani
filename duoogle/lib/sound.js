// Duoogle sound effects, generated with the Web Audio API (no audio files).
(function () {
  let ctx = null;
  let enabled = true;

  function audio() {
    if (!ctx) {
      const AC = self.AudioContext || self.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // One soft note: frequency (Hz), start offset (s), length (s), wave shape, volume.
  function note(freq, at, len, type = "triangle", vol = 0.16, slideTo) {
    const a = audio();
    if (!a) return;
    const t = a.currentTime + at;
    const osc = a.createOscillator(), gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + len);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain).connect(a.destination);
    osc.start(t);
    osc.stop(t + len + 0.02);
  }

  const SOUNDS = {
    // Bright rising "ding-ding!"
    correct() { note(784, 0, 0.14, "sine", 0.18); note(1175, 0.09, 0.28, "sine", 0.18); note(2350, 0.09, 0.2, "sine", 0.04); },
    // Soft low "bonk-bonk"
    wrong() { note(220, 0, 0.16, "triangle", 0.2, 180); note(165, 0.14, 0.26, "triangle", 0.2, 130); },
    // Little fanfare for finishing a lesson / reaching a goal
    celebrate() {
      [523, 659, 784].forEach((f, i) => note(f, i * 0.09, 0.16, "triangle", 0.15));
      note(1047, 0.27, 0.45, "sine", 0.17); note(1319, 0.27, 0.45, "sine", 0.08);
    },
    // Tiny tick when a match pair is found
    tick() { note(1320, 0, 0.07, "sine", 0.08); },
  };

  function play(name) {
    if (!enabled || !SOUNDS[name]) return;
    try { SOUNDS[name](); } catch {}
  }

  self.DUOOGLE_SOUND = { play, setEnabled: (on) => { enabled = !!on; }, get enabled() { return enabled; } };
})();
