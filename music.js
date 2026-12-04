/**
 * Procedural Web Audio synthesizer for "Merry Christmas, Mr. Lawrence"
 * (Ryuichi Sakamoto — Fmaj7 - G - Am7 - Em7 ostinato & main theme).
 */
export class MusicBox {
  constructor() {
    this.ctx = null;
    this.timer = null;
    this.playing = false;
    this.step = 0;
    this.audioEl = null;
    this.audioUrl = null;

    // Signature ostinato + main melody in A minor / C major (MIDI notes)
    // D5=74, E5=76, C5=72, G5=79, A4=69, G4=67
    this.melody = [
      // Section A: Iconic ostinato (Fmaj7 - G - Am7 - Em7)
      74, 69, 67, 69, 74, 69, 67, 69,
      74, 69, 67, 69, 74, 69, 67, 69,
      76, 69, 67, 69, 76, 69, 67, 69,
      74, 69, 67, 69, 72, 69, 67, 69,
      // Section B: Soaring theme
      74, 76, 69, 67, 69, 74, 76, 69,
      79, 76, 74, 72, 74, 76, 74, 72,
      76, 69, 67, 69, 76, 74, 72, 69,
      74, 72, 69, 67, 69, 0, 67, 0,
    ];

    // Warm chord root bass (F2 - G2 - A2 - E2)
    this.bass = [
      41, 0, 48, 0, 57, 0, 0, 0, // Fmaj7
      43, 0, 50, 0, 59, 0, 0, 0, // G
      45, 0, 52, 0, 60, 0, 0, 0, // Am7
      40, 0, 47, 0, 55, 0, 0, 0, // Em7
      41, 0, 48, 0, 57, 0, 0, 0, // Fmaj7
      43, 0, 50, 0, 59, 0, 0, 0, // G
      45, 0, 52, 0, 60, 0, 0, 0, // Am7
      40, 0, 47, 0, 55, 0, 0, 0, // Em7
    ];
  }

  toggle() {
    if (this.playing) {
      this.stop();
    } else {
      this.start();
    }
    return this.playing;
  }

  loadAudioFile(file) {
    if (this.audioUrl) URL.revokeObjectURL(this.audioUrl);
    this.audioUrl = URL.createObjectURL(file);
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.loop = true;
    }
    this.audioEl.src = this.audioUrl;
    this.stop();
    this.start();
  }

  start() {
    if (this.audioEl) {
      this.playing = true;
      this.audioEl.play().catch(() => {});
      return;
    }
    if (this.playing) {
      if (this.ctx?.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.playing = true;
    this.timer = window.setInterval(() => this.#tick(), 260);
  }

  resumeIfNeeded() {
    if (this.playing && this.audioEl && this.audioEl.paused) {
      this.audioEl.play().catch(() => {});
      return;
    }
    if (this.playing && this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  stop() {
    this.playing = false;
    if (this.audioEl) {
      this.audioEl.pause();
    }
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  #midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  #playTone(freq, duration, peakGain, type = 'sine', shimmer = true) {
    if (!this.ctx || this.ctx.state === 'suspended') return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);

    if (shimmer) {
      const overtone = this.ctx.createOscillator();
      const oGain = this.ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);
      oGain.gain.setValueAtTime(0.0005, now);
      oGain.gain.linearRampToValueAtTime(peakGain * 0.24, now + 0.015);
      oGain.gain.exponentialRampToValueAtTime(0.0005, now + duration * 0.5);
      overtone.connect(oGain);
      oGain.connect(this.ctx.destination);
      overtone.start(now);
      overtone.stop(now + duration * 0.55);
    }
  }

  #tick() {
    const idx = this.step % this.melody.length;
    const note = this.melody[idx];
    const bassNote = this.bass[idx];
    this.step += 1;

    if (!this.ctx || this.ctx.state === 'suspended') return;

    if (note) {
      this.#playTone(this.#midiToFreq(note), 1.25, 0.095, 'sine', true);
    }
    if (bassNote) {
      this.#playTone(this.#midiToFreq(bassNote), 1.9, 0.048, 'triangle', false);
    }
  }
}
