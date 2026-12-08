// Sunday League Heroes — synthesised sounds only, no audio files. Every
// sound is made at run time by the browser's own audio synthesis, and only
// after the player's first click.
var SLH = globalThis.SLH || (globalThis.SLH = {});

function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    },
    tone(freq, dur, type, vol, slideTo) {
      if (this.muted || !this.ensure()) return;
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(vol || 0.2, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    noise(dur, vol, lowpass) {
      if (this.muted || !this.ensure()) return;
      const t0 = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass || 1200;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.25, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t0);
    },
    kick(power) { this.noise(0.08, 0.15 + 0.25 * (power || 0.5), 900); this.tone(140, 0.08, 'triangle', 0.25, 60); },
    click() { this.tone(660, 0.05, 'square', 0.08); },
    whistle(long) {
      this.tone(2100, long ? 0.5 : 0.18, 'square', 0.12);
      if (long) this.tone(2100, 0.4, 'square', 0.12);
    },
    cheer() { this.noise(1.4, 0.4, 2500); this.tone(520, 0.5, 'sine', 0.06, 780); },
    gasp() { this.noise(0.5, 0.22, 1800); },
    toggleMute() { this.muted = !this.muted; return this.muted; },
  };
  return audio;
}

SLH.audio = { createAudio };

if (typeof module !== 'undefined' && module.exports) module.exports = SLH.audio;
