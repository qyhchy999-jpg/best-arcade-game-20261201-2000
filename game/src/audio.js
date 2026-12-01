// Tiny synthesized sounds, all generated with WebAudio: no audio files,
// no network, nothing to load. The context starts on the first gesture.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  ensure() {
    if (!this.context) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One short oscillator note with a quick decay envelope.
  note(freq, seconds, type, gainValue, when = 0) {
    if (this.muted || !this.context) return;
    const t0 = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.context.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  // Catch blip: pitch climbs with the combo, so long streaks sound brighter.
  catch(combo) {
    const step = Math.min(combo, 20);
    this.note(520 + step * 22, 0.12, 'sine', 0.16);
    this.note(780 + step * 22, 0.09, 'triangle', 0.07, 0.02);
  }

  gold() {
    [660, 880, 1320].forEach((f, i) => this.note(f, 0.22, 'triangle', 0.14, i * 0.06));
  }

  gloom() {
    this.note(140, 0.28, 'sawtooth', 0.18);
    this.note(90, 0.34, 'sine', 0.2, 0.03);
  }

  wave() {
    this.note(392, 0.14, 'triangle', 0.12);
    this.note(523, 0.2, 'triangle', 0.12, 0.12);
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.note(f, 0.3, 'triangle', 0.13, i * 0.14));
  }

  start() {
    [262, 392, 523].forEach((f, i) => this.note(f, 0.16, 'triangle', 0.11, i * 0.07));
  }
}
