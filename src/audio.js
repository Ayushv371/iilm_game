// Lightweight Web Audio synthesizer for footsteps, chimes, temple bell & UI feedback

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playStep(running = false) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(running ? 130 + Math.random() * 25 : 95 + Math.random() * 18, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.06);
    gain.gain.setValueAtTime(running ? 0.045 : 0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playJump() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.14);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playChime() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      gain.gain.setValueAtTime(0.07, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.42);
    });
  }

  playBell() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Master output with gentle warmth filter so brass rings naturally
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.42, now);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(5200, now);
    lp.frequency.exponentialRampToValueAtTime(1600, now + 3.8);
    master.connect(lp);
    lp.connect(ctx.destination);

    // 1. Metallic clapper strike transient (short filtered noise burst)
    const bufferSize = Math.floor(ctx.sampleRate * 0.06);
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.18));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const strikeFilter = ctx.createBiquadFilter();
    strikeFilter.type = 'bandpass';
    strikeFilter.frequency.setValueAtTime(2400, now);
    strikeFilter.Q.setValueAtTime(2.5, now);
    const strikeGain = ctx.createGain();
    strikeGain.gain.setValueAtTime(0.45, now);
    strikeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    noise.connect(strikeFilter);
    strikeFilter.connect(strikeGain);
    strikeGain.connect(master);
    noise.start(now);

    // 2. Authentic Indian brass temple bell (ghanta) inharmonic partial series
    // with detuned beating pairs for warm shimmering resonance
    const baseFreq = 432;
    const partials = [
      { ratio: 0.5, gain: 0.18, decay: 4.4, detune: 0.6 },   // deep warm hum
      { ratio: 1.0, gain: 0.34, decay: 3.9, detune: 1.2 },   // fundamental
      { ratio: 1.2, gain: 0.22, decay: 2.9, detune: 1.8 },   // minor third tierce
      { ratio: 2.0, gain: 0.24, decay: 2.5, detune: 2.1 },   // octave nominal
      { ratio: 2.756, gain: 0.16, decay: 1.8, detune: 2.8 }, // brass shimmer
      { ratio: 4.07, gain: 0.11, decay: 1.2, detune: 3.5 },  // upper ring
      { ratio: 5.4, gain: 0.07, decay: 0.75, detune: 4.2 },  // crisp strike sparkle
    ];

    partials.forEach(({ ratio, gain: amp, decay, detune }) => {
      [0, detune].forEach((offset, pairIdx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * ratio + offset, now);

        const pairAmp = pairIdx === 0 ? amp : amp * 0.62;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(pairAmp, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0005, now + decay);

        osc.connect(g);
        g.connect(master);
        osc.start(now);
        osc.stop(now + decay + 0.12);
      });
    });
  }

  playKick() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + 0.12);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playDoor() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.18);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }
}

export const sound = new SoundEngine();
