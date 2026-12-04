/**
 * Warm, low-pass filtered felt-piano & winter chime ambient synthesizer.
 * Also supports importing any local audio file via loadAudioFile().
 */
export class MusicBox {
  constructor() {
    this.ctx = null;
    this.filter = null;
    this.timer = null;
    this.playing = false;
    this.step = 0;
    this.audioEl = null;
    this.audioUrl = null;

    // Gentle, lush winter felt-piano arpeggio (Cmaj7 -> Am7 -> Fmaj7 -> G6)
    this.arpeggio = [
      48, 55, 60, 64, 67, 64, 60, 55, // Cmaj7
      45, 52, 57, 60, 64, 60, 57, 52, // Am7
      41, 48, 53, 57, 60, 57, 53, 48, // Fmaj7
      43, 50, 55, 59, 62, 59, 55, 50, // G6
    ];

    // Sparse delicate high bell melody
    this.chimes = [
      76, 0, 0, 0, 79, 0, 76, 0,
      72, 0, 0, 0, 76, 0, 72, 0,
      69, 0, 0, 0, 72, 0, 76, 0,
      74, 0, 0, 0, 71, 0, 0, 0,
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
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 1150;
      this.filter.Q.value = 0.7;
      this.filter.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.playing = true;
    this.timer = window.setInterval(() => this.#tick(), 420);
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

  #playSoftNote(freq, duration, peakGain) {
    if (!this.ctx || !this.filter || this.ctx.state === 'suspended') return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Smooth felt-piano envelope (no harsh click)
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.065);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + duration);

    osc.connect(gain);
    gain.connect(this.filter);
    osc.start(now);
    osc.stop(now + duration + 0.08);
  }

  #tick() {
    const idx = this.step % this.arpeggio.length;
    const arpNote = this.arpeggio[idx];
    const chimeNote = this.chimes[idx];
    this.step += 1;

    if (!this.ctx || this.ctx.state === 'suspended') return;

    if (arpNote) {
      this.#playSoftNote(this.#midiToFreq(arpNote), 2.1, 0.042);
    }
    if (chimeNote) {
      this.#playSoftNote(this.#midiToFreq(chimeNote), 2.8, 0.036);
    }
  }
}
