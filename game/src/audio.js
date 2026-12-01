// Sound: WebAudio tones synthesized in code — no audio files, no network.
// Everything is guarded: no gesture yet, no sound; no AudioContext, no sound.
let ctx = null;
function ac() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}
function tone(freq, dur, type, vol, slideTo) {
  const c = ac();
  if (!c) return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  } catch { /* sound is decoration, never a crash */ }
}
export const sfx = {
  eat() { tone(880, 0.12, 'sine', 0.07, 1320); },
  graze() { tone(660, 0.18, 'triangle', 0.08, 990); },
  bank() { tone(523, 0.1, 'sine', 0.08); setTimeout(() => tone(784, 0.16, 'sine', 0.08), 90); },
  flash() { tone(220, 0.35, 'sawtooth', 0.05, 880); },
  plant() { tone(392, 0.2, 'sine', 0.07, 587); },
  hurt() { tone(180, 0.3, 'square', 0.06, 90); },
  burst() { tone(440, 0.5, 'triangle', 0.09, 1760); },
  wave() { tone(330, 0.15, 'sine', 0.07); setTimeout(() => tone(494, 0.2, 'sine', 0.07), 120); },
};
