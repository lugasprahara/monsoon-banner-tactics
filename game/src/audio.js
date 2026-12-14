// WebAudio synth: no audio files. Short pitched blips for actions plus a
// soft filtered-noise rain bed. Everything is created lazily on first input
// (browser autoplay rules) and M mutes it all.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.rainStarted = false;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startRain();
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur = 0.14, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    env.gain.setValueAtTime(gain, t0);
    env.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(env).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  noise(dur = 0.2, gain = 0.12, freq = 900, delay = 0) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
    const env = this.ctx.createGain(); env.gain.value = gain;
    src.connect(filter).connect(env).connect(this.master);
    src.start(t0);
  }

  startRain() {
    if (this.rainStarted || !this.ctx) return;
    this.rainStarted = true;
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
    const src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1400;
    const gain = this.ctx.createGain(); gain.gain.value = 0.045;
    // Slow swell, like gusts crossing the strait.
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(); lfo.start();
  }

  play(name) {
    if (this.muted) return;
    switch (name) {
      case 'select': this.tone(660, 0.07, 'triangle', 0.08); break;
      case 'move': this.noise(0.16, 0.05, 500); this.tone(240, 0.12, 'sine', 0.05, 330); break;
      case 'attack': this.noise(0.14, 0.14, 1800); this.tone(180, 0.16, 'square', 0.07, 90); break;
      case 'crit': this.tone(880, 0.2, 'square', 0.1, 220); this.noise(0.22, 0.16, 2400); break;
      case 'miss': this.noise(0.18, 0.06, 2600); break;
      case 'heal': [523, 659, 784].forEach((f, i) => this.tone(f, 0.22, 'sine', 0.1, null, i * 0.09)); break;
      case 'rally': [392, 523, 659].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.12, null, i * 0.1)); break;
      case 'boom': this.noise(0.45, 0.22, 220); this.tone(90, 0.45, 'sine', 0.2, 40); break;
      case 'down': this.tone(320, 0.4, 'triangle', 0.12, 80); break;
      case 'victory': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.13, null, i * 0.14)); break;
      case 'defeat': [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.4, 'sine', 0.11, null, i * 0.17)); break;
      default: break;
    }
  }
}
