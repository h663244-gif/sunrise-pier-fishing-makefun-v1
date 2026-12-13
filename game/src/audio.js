// Gentle WebAudio bleeps, synthesised on the fly — no audio files, nothing
// loaded. The context is only created after the player's first gesture, and
// every call is guarded so a silent or blocked context never breaks play.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx || this.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && this.ctx) this.ctx.suspend().catch(() => {});
    if (!this.muted) {
      this.ensure();
      if (this.ctx) this.ctx.resume().catch(() => {});
    }
    return this.muted;
  }

  tone(freq, dur, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
      amp.gain.setValueAtTime(gain, t0);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(amp).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // A failed bleep is not worth a crashed game.
    }
  }

  cast() { this.tone(520, 0.28, { type: 'triangle', gain: 0.07, slideTo: 180 }); }
  splash() { this.tone(300, 0.18, { type: 'sine', gain: 0.1, slideTo: 90 }); }
  nibble() { this.tone(880, 0.07, { type: 'sine', gain: 0.05 }); }
  bite() {
    this.tone(1175, 0.12, { type: 'square', gain: 0.06 });
    this.tone(1568, 0.16, { type: 'square', gain: 0.06, delay: 0.09 });
  }
  hook() { this.tone(660, 0.14, { type: 'triangle', gain: 0.12, slideTo: 990 }); }
  reelTick() { this.tone(1400, 0.03, { type: 'square', gain: 0.025 }); }
  strain() { this.tone(196, 0.2, { type: 'sawtooth', gain: 0.05, slideTo: 147 }); }
  snap() { this.tone(900, 0.3, { type: 'sawtooth', gain: 0.1, slideTo: 80 }); }
  caught() {
    [523, 659, 784, 1047].forEach((f, i) =>
      this.tone(f, 0.22, { type: 'triangle', gain: 0.11, delay: i * 0.09 }));
  }
  coin() {
    this.tone(1320, 0.09, { type: 'square', gain: 0.05 });
    this.tone(1760, 0.18, { type: 'square', gain: 0.05, delay: 0.07 });
  }
  buy() {
    this.tone(784, 0.12, { type: 'triangle', gain: 0.1 });
    this.tone(1175, 0.2, { type: 'triangle', gain: 0.1, delay: 0.1 });
  }
  denied() { this.tone(220, 0.18, { type: 'square', gain: 0.06, slideTo: 185 }); }
  dayEnd() {
    [392, 523, 659, 784].forEach((f, i) =>
      this.tone(f, 0.4, { type: 'sine', gain: 0.1, delay: i * 0.16 }));
  }
}
