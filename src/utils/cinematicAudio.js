// Procedural Web Audio API cinematic orchestral space score + interaction sound effects.
// Audio starts strictly on user interaction to comply with browser autoplay policies.

class CinematicScoreEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.nodes = [];
    this.chimeTimer = null;
    this.isPlaying = false;
    this.isMuted = false;
  }

  ensureContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  start() {
    if (this.isPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.001, now);
    this.masterGain.gain.exponentialRampToValueAtTime(this.isMuted ? 0.0001 : 0.3, now + 2.2);
    this.masterGain.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.linearRampToValueAtTime(1450, now + 28);
    filter.frequency.linearRampToValueAtTime(920, now + 52);
    filter.connect(this.masterGain);

    const freqs = [36.71, 55.0, 73.42, 174.61, 220.0, 329.63];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      osc.type = idx < 2 ? 'sawtooth' : idx < 4 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * (idx * 2.5), now);

      voiceGain.gain.setValueAtTime(idx < 2 ? 0.14 : 0.09, now);
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start(now);
      this.nodes.push(osc, voiceGain);
    });

    const chimeScale = [587.33, 659.25, 698.46, 880.0, 1046.5, 1174.66];
    let step = 0;
    this.chimeTimer = setInterval(() => {
      if (!this.ctx || !this.masterGain || !this.isPlaying) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(chimeScale[step % chimeScale.length], t);
      step += 1;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.055, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 3.6);
    }, 3200);

    this.isPlaying = true;
  }

  // Subtle futuristic telemetry ping when selecting objects or changing scenes
  playInteractionChime(freq = 740) {
    if (!this.isPlaying || this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, t + 0.18);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.38);
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.3, now, 0.25);
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.chimeTimer) {
      clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
    this.nodes.forEach((n) => {
      try {
        if (typeof n.stop === 'function') n.stop();
        n.disconnect();
      } catch {
        // Ignore stopped oscillators
      }
    });
    this.nodes = [];
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore
      }
      this.masterGain = null;
    }
  }
}

export const cinematicScore = new CinematicScoreEngine();
export default cinematicScore;
