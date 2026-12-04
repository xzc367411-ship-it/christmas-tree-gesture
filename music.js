/**
 * Procedural Web Audio synthesizer for "Merry Christmas, Mr. Lawrence"
 * (Ryuichi Sakamoto-inspired celesta/piano motif + warm pad).
 */
export class MusicBox {
  constructor() {
    this.ctx = null;
    this.timer = null;
    this.playing = false;
    this.step = 0;

    // Iconic "Merry Christmas, Mr. Lawrence" motif (MIDI notes, 0 = sustain/rest)
    // Section A: Ostinato + signature melody in F minor / Ab major
    this.melody = [
      // Bar 1-2: signature rising/falling motif
      72, 67, 65, 67, 72, 67, 65, 67,
      72, 67, 65, 67, 75, 72, 70, 68,
      // Bar 3-4: expressive phrase
      77, 0, 75, 72, 70, 72, 68, 0,
      67, 68, 70, 72, 68, 67, 65, 0,
      // Bar 5-6: soaring variation
      72, 67, 65, 67, 72, 67, 65, 67,
      75, 72, 70, 68, 77, 75, 72, 70,
      // Bar 7-8: gentle resolution
      80, 0, 79, 77, 75, 72, 70, 68,
      67, 0, 65, 67, 65, 0, 0, 0,
    ];

    // Warm low bass notes every 8 steps
    this.bass = [
      41, 0, 0, 0, 0, 0, 0, 0, // F2
      44, 0, 0, 0, 0, 0, 0, 0, // Ab2
      46, 0, 0, 0, 0, 0, 0, 0, // Bb2
      48, 0, 0, 0, 43, 0, 0, 0, // C3 -> G2
      41, 0, 0, 0, 0, 0, 0, 0, // F2
      44, 0, 0, 0, 0, 0, 0, 0, // Ab2
      49, 0, 0, 0, 46, 0, 0, 0, // Db3 -> Bb2
      48, 0, 0, 0, 41, 0, 0, 0, // C3 -> F2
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

  start() {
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
    this.timer = window.setInterval(() => this.#tick(), 310);
  }

  resumeIfNeeded() {
    if (this.playing && this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  stop() {
    this.playing = false;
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
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.025);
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
      oGain.gain.linearRampToValueAtTime(peakGain * 0.25, now + 0.02);
      oGain.gain.exponentialRampToValueAtTime(0.0005, now + duration * 0.55);
      overtone.connect(oGain);
      oGain.connect(this.ctx.destination);
      overtone.start(now);
      overtone.stop(now + duration * 0.6);
    }
  }

  #tick() {
    const idx = this.step % this.melody.length;
    const note = this.melody[idx];
    const bassNote = this.bass[idx];
    this.step += 1;

    if (!this.ctx || this.ctx.state === 'suspended') return;

    if (note) {
      this.#playTone(this.#midiToFreq(note), 1.35, 0.095, 'sine', true);
    }
    if (bassNote) {
      this.#playTone(this.#midiToFreq(bassNote), 2.3, 0.055, 'triangle', false);
    }
  }
}
