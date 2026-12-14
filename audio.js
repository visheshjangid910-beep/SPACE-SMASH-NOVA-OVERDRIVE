(function () {
  window.SS3D = window.SS3D || {};

  // Procedural sci-fi Web Audio synthesizer for Space Smash 3D
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem('ss3d_muted') === '1';
      this.noiseBuffer = null;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.noiseBuffer = this._createNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _createNoiseBuffer() {
      if (!this.ctx) return null;
      const len = this.ctx.sampleRate * 1.2;
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    setMuted(m) {
      this.muted = m;
      localStorage.setItem('ss3d_muted', m ? '1' : '0');
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    _tone(freqStart, freqEnd, duration, type = 'sine', vol = 0.05, delay = 0) {
      if (this.muted) return;
      const ctx = this.init();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, t);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
      }
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duration);
    }

    _noise(duration, filterFreq, vol = 0.08, delay = 0) {
      if (this.muted) return;
      const ctx = this.init();
      if (!ctx || !this.noiseBuffer) return;
      const t = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, t);
      filter.frequency.exponentialRampToValueAtTime(90, t + duration);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t);
      src.stop(t + duration);
    }

    shoot(mode = 'normal') {
      if (mode === 'infinity') {
        this._tone(1180, 260, 0.14, 'sawtooth', 0.045);
        this._tone(580, 140, 0.16, 'triangle', 0.04);
      } else if (mode === 'double') {
        this._tone(920, 240, 0.09, 'sawtooth', 0.032);
        this._tone(1060, 290, 0.09, 'square', 0.018, 0.015);
      } else {
        this._tone(780, 220, 0.075, 'sawtooth', 0.03);
      }
    }

    hit() {
      this._tone(180, 75, 0.08, 'triangle', 0.045);
      this._noise(0.07, 900, 0.035);
    }

    explosion(size = 1) {
      const dur = Math.min(0.65, 0.22 + size * 0.12);
      this._tone(130, 32, dur, 'sine', Math.min(0.14, 0.07 + size * 0.02));
      this._noise(dur, 1200 + size * 200, Math.min(0.14, 0.06 + size * 0.02));
    }

    damage() {
      this._tone(190, 55, 0.25, 'sawtooth', 0.09);
      this._noise(0.22, 650, 0.09);
    }

    shieldBlock() {
      this._tone(420, 860, 0.16, 'sine', 0.06);
      this._tone(640, 320, 0.2, 'triangle', 0.04);
    }

    powerup() {
      this._tone(523.25, 659.25, 0.09, 'sine', 0.055, 0);
      this._tone(659.25, 783.99, 0.09, 'sine', 0.055, 0.07);
      this._tone(783.99, 1046.5, 0.18, 'triangle', 0.06, 0.14);
    }

    gem() {
      this._tone(987.77, 1318.5, 0.08, 'sine', 0.04);
    }

    nova() {
      this._tone(240, 40, 0.6, 'sawtooth', 0.1);
      this._noise(0.55, 2200, 0.12);
      this._tone(880, 220, 0.35, 'sine', 0.06);
    }

    levelUp() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this._tone(n, n * 1.02, 0.22, 'triangle', 0.06, idx * 0.085);
      });
    }
  }

  window.SS3D.sound = new SoundEngine();
})();
