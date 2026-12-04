/**
 * Procedural Web Audio Christmas music box synthesizer.
 * Plays soft bell-like notes without requiring external audio files.
 */
export class MusicBox {
  constructor() {
    this.ctx = null;
    this.timer = null;
    this.playing = false;
    this.step = 0;

    // "Jingle Bells" + festive chime melody (MIDI note numbers, 0 = rest)
    this.melody = [
      64, 64, 64, 0, 64, 64, 64, 0,
      64, 67, 60, 62, 64, 0, 0, 0,
      65, 65, 65, 65, 65, 64, 64, 64,
      64, 62, 62, 64, 62, 0, 67, 0,
      64, 64, 64, 0, 64, 64, 64, 0,
      64, 67, 60, 62, 64, 0, 0, 0,
      65, 65, 65, 65, 65, 64, 64, 64,
      67, 67, 65, 62, 60, 0, 0, 0,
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
    if (this.playing) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.playing = true;
    this.timer = window.setInterval(() => this.#tick(), 260);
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

  #tick() {
    const note = this.melody[this.step % this.melody.length];
    this.step += 1;
    if (!note || !this.ctx) return;

    const now = this.ctx.currentTime;
    const freq = this.#midiToFreq(note);

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.08, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.9);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.95);
    overtone.stop(now + 0.5);
  }
}
