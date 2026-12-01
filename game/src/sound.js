// Tiny sounds, made with the Web Audio oscillator — no audio files, nothing to load.
// Each action has its own little blip; the garden also hums a soft chord when a day ends.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(frequency, duration, type, volume, delay = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  return {
    plant() { tone(420, 0.12, 'triangle', 0.12); tone(640, 0.1, 'triangle', 0.08, 0.06); },
    water() { tone(900, 0.08, 'sine', 0.06); tone(700, 0.1, 'sine', 0.06, 0.07); tone(520, 0.12, 'sine', 0.05, 0.14); },
    harvest() { tone(520, 0.1, 'triangle', 0.12); tone(780, 0.14, 'triangle', 0.12, 0.08); },
    coin() { tone(980, 0.09, 'square', 0.05); tone(1320, 0.14, 'square', 0.05, 0.07); },
    till() { tone(180, 0.1, 'sawtooth', 0.05); },
    weed() { tone(300, 0.1, 'triangle', 0.1); tone(240, 0.12, 'triangle', 0.08, 0.06); },
    error() { tone(160, 0.16, 'square', 0.05); },
    dayEnd() { tone(392, 0.22, 'triangle', 0.09); tone(523, 0.22, 'triangle', 0.09, 0.14); tone(659, 0.3, 'triangle', 0.09, 0.28); },
    quest() { tone(523, 0.12, 'triangle', 0.1); tone(659, 0.12, 'triangle', 0.1, 0.1); tone(784, 0.2, 'triangle', 0.1, 0.2); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
  };
}
