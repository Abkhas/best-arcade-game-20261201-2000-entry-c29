// MOTHERLODE — tiny synthesised sound.
//
// No audio files: every sound is a WebAudio oscillator burst. A pickaxe
// thunk, a gold chime on a perfect dig, a low rumble when the Mole King
// digs in, and a rising arpeggio on a gold rush. Silent until the first
// keypress (browsers demand a gesture before audio starts).

export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, ms, type, gain) {
    const ac = ensure();
    if (!ac || muted) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'square';
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.06, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + ms / 1000);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + ms / 1000);
  }
  return {
    unlock() { ensure(); },
    swing() { tone(180, 70, 'triangle', 0.05); },
    perfect() { tone(880, 120, 'sine', 0.08); tone(1320, 160, 'sine', 0.06); },
    gold() { tone(660, 90, 'sine', 0.05); },
    rumble() { tone(55, 300, 'sawtooth', 0.09); },
    rush() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 140, 'sine', 0.07), i * 90)); },
    death() { tone(110, 400, 'sawtooth', 0.08); },
    toggleMute() { muted = !muted; return muted; },
  };
}
