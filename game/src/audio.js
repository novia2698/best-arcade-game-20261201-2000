// VOID SWARM — sound. Everything is synthesised with WebAudio: short
// oscillator blips and filtered noise bursts, plus a tiny bass loop.
// No audio files are shipped, so the game stays fully offline.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Browsers only let audio start after a user gesture, so the game calls
  // this from its first click / keypress. Calling it twice is harmless.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  shoot() {
    this.tone(720, 0.08, 'square', 0.12, 320);
  }

  boom(big) {
    this.noise(big ? 0.45 : 0.25, big ? 0.5 : 0.3, big ? 900 : 1600);
    this.tone(big ? 160 : 220, 0.3, 'sawtooth', 0.18, 40);
  }

  hit() {
    this.noise(0.3, 0.4, 700);
    this.tone(320, 0.35, 'sawtooth', 0.22, 60);
  }

  power() {
    this.tone(523, 0.09, 'sine', 0.2);
    setTimeout(() => this.tone(659, 0.09, 'sine', 0.2), 80);
    setTimeout(() => this.tone(784, 0.16, 'sine', 0.22), 160);
  }

  wave() {
    this.tone(392, 0.12, 'triangle', 0.2);
    setTimeout(() => this.tone(523, 0.2, 'triangle', 0.2), 110);
  }

  over() {
    const notes = [392, 330, 262, 196];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.22), i * 170));
  }

  // A quiet bass pulse under the game: root notes that walk up a minor
  // ladder, one tick per step, with a soft hat on the off-beats. It starts
  // on the first user gesture and stops when the tab is left alone.
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const roots = [55, 55, 65.41, 49, 55, 55, 82.41, 73.42];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const step = this.musicStep++;
      const root = roots[step % roots.length];
      if (step % 2 === 0) this.tone(root, 0.22, 'triangle', 0.1);
      if (step % 4 === 2) this.tone(root * 2, 0.1, 'sine', 0.06);
      if (step % 2 === 1) this.noise(0.03, 0.03, 6000);
    }, 240);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
