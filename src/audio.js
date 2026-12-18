import { STORAGE_MUTE_KEY } from "./constants.js";

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try {
      this.muted = localStorage.getItem(STORAGE_MUTE_KEY) === "1";
    } catch {
      this.muted = false;
    }
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(STORAGE_MUTE_KEY, this.muted ? "1" : "0");
    } catch {
      // ignore storage errors
    }
    return this.muted;
  }

  _ready() {
    if (this.muted) return false;
    if (!this.ctx) return false;
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx.state === "running";
  }

  _tone({ type = "sine", f1 = 440, f2 = 220, dur = 0.12, gain = 0.12, delay = 0 }) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, f1), t);
    if (f2 !== f1) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noise({ dur = 0.12, gain = 0.1, filterFreq = 1200, filterType = "bandpass", delay = 0 }) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime + delay;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start(t);
  }

  playFireball() {
    this._tone({ type: "triangle", f1: 380, f2: 140, dur: 0.11, gain: 0.09 });
    this._noise({ dur: 0.08, gain: 0.05, filterFreq: 900 });
  }

  playFireRing() {
    this._tone({ type: "sawtooth", f1: 180, f2: 420, dur: 0.22, gain: 0.08 });
    this._noise({ dur: 0.28, gain: 0.12, filterFreq: 650, filterType: "lowpass" });
  }

  playMeteor() {
    this._tone({ type: "sawtooth", f1: 160, f2: 48, dur: 0.32, gain: 0.14 });
    this._noise({ dur: 0.3, gain: 0.15, filterFreq: 480, filterType: "lowpass" });
  }

  playWaterBolt() {
    this._tone({ type: "sine", f1: 680, f2: 390, dur: 0.09, gain: 0.08 });
    this._noise({ dur: 0.06, gain: 0.04, filterFreq: 2200 });
  }

  playRainZone() {
    this._tone({ type: "sine", f1: 523, f2: 784, dur: 0.18, gain: 0.08 });
    this._tone({ type: "sine", f1: 659, f2: 987, dur: 0.22, gain: 0.07, delay: 0.06 });
    this._noise({ dur: 0.26, gain: 0.05, filterFreq: 2600 });
  }

  playTidalWave() {
    this._noise({ dur: 0.45, gain: 0.14, filterFreq: 800, filterType: "bandpass" });
    this._tone({ type: "sine", f1: 240, f2: 110, dur: 0.38, gain: 0.11 });
  }

  playSwordSlash(comboStep = 0) {
    const pitch = 1 + comboStep * 0.12;
    this._noise({ dur: 0.11, gain: 0.09, filterFreq: 1900 * pitch, filterType: "bandpass" });
    this._tone({ type: "triangle", f1: 310 * pitch, f2: 130 * pitch, dur: 0.09, gain: 0.06 });
  }

  playIceNova() {
    this._tone({ type: "sine", f1: 920, f2: 1480, dur: 0.16, gain: 0.09 });
    this._tone({ type: "triangle", f1: 1240, f2: 680, dur: 0.22, gain: 0.07, delay: 0.03 });
  }

  playIceOrbit() {
    this._tone({ type: "sine", f1: 784, f2: 1175, dur: 0.15, gain: 0.08 });
    this._tone({ type: "sine", f1: 1046, f2: 1568, dur: 0.18, gain: 0.07, delay: 0.05 });
  }

  playHit(isCrit = false) {
    this._tone({
      type: "triangle",
      f1: isCrit ? 320 : 210,
      f2: 75,
      dur: 0.08,
      gain: isCrit ? 0.11 : 0.07,
    });
  }

  playReaction(kind) {
    if (kind === "VAPORIZE") {
      this._noise({ dur: 0.24, gain: 0.13, filterFreq: 1600 });
      this._tone({ type: "sine", f1: 587, f2: 880, dur: 0.2, gain: 0.11 });
      this._tone({ type: "triangle", f1: 880, f2: 1318, dur: 0.22, gain: 0.09, delay: 0.05 });
    } else if (kind === "MELT") {
      this._tone({ type: "sawtooth", f1: 440, f2: 880, dur: 0.18, gain: 0.09 });
      this._tone({ type: "sine", f1: 660, f2: 1320, dur: 0.24, gain: 0.11, delay: 0.04 });
    } else if (kind === "FREEZE") {
      this._tone({ type: "sine", f1: 1175, f2: 1760, dur: 0.18, gain: 0.09 });
      this._tone({ type: "sine", f1: 1568, f2: 2093, dur: 0.2, gain: 0.07, delay: 0.05 });
    } else if (kind === "SHATTER") {
      this._noise({ dur: 0.18, gain: 0.14, filterFreq: 3200, filterType: "highpass" });
      this._tone({ type: "square", f1: 620, f2: 180, dur: 0.14, gain: 0.08 });
    }
  }

  playDash() {
    this._noise({ dur: 0.12, gain: 0.07, filterFreq: 1400 });
    this._tone({ type: "sine", f1: 300, f2: 520, dur: 0.1, gain: 0.05 });
  }

  playSwitch() {
    this._tone({ type: "sine", f1: 520, f2: 780, dur: 0.1, gain: 0.07 });
  }

  playOrb() {
    this._tone({ type: "sine", f1: 880, f2: 1320, dur: 0.09, gain: 0.05 });
  }

  playChestUnlock() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone({ type: "triangle", f1: n, f2: n * 1.01, dur: 0.22, gain: 0.1, delay: idx * 0.08 });
    });
  }

  playBossSlam() {
    this._tone({ type: "sine", f1: 120, f2: 38, dur: 0.35, gain: 0.18 });
    this._noise({ dur: 0.28, gain: 0.15, filterFreq: 420, filterType: "lowpass" });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this._tone({ type: "triangle", f1: n, f2: n, dur: 0.28, gain: 0.11, delay: idx * 0.11 });
    });
  }
}

export const sound = new SoundEngine();
