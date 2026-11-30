class FoundryAudio {
  constructor() { this.enabled = false; this.step = 0; this.nextBeat = 0; }
  enable(enabled) {
    if (!this.ctx && enabled) this.ctx = new AudioContext();
    this.enabled = enabled;
    if (enabled) { this.ctx.resume(); this.nextBeat = this.ctx.currentTime; }
    else if (this.ctx) this.ctx.suspend();
  }
  tone(hz, end, duration, shape, volume, delay = 0) {
    if (!this.enabled) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = shape;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + .006);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + duration);
  }
  play(event) {
    const sounds = {
      light: [150, 39, .12, 'sawtooth', .13], heavy: [190, 27, .21, 'sawtooth', .17],
      block: [1150, 390, .13, 'triangle', .14], special: [145, 790, .29, 'sawtooth', .08],
      ko: [175, 31, .75, 'square', .1], bell: [860, 600, .32, 'sine', .13],
    };
    this.tone(...sounds[event]);
    if (event === 'block') this.tone(1900, 800, .11, 'sine', .05);
    if (event === 'ko') this.tone(262, 131, .6, 'triangle', .12, .17);
  }
  music() {
    if (!this.enabled || this.ctx.state !== 'running' || this.ctx.currentTime < this.nextBeat) return;
    this.nextBeat = this.ctx.currentTime + .19;
    const i = this.step++ % 16;
    const note = [98, 98, 116.54, 130.81][i >> 2];
    if (i % 2 === 0) this.tone(note, note, .14, 'triangle', .055);
    if (i % 4 === 0) this.tone(100, 35, .12, 'sine', .08);
    if (i % 4 === 2) this.tone(220, 58, .075, 'square', .018);
    if ([3, 7, 10, 13].includes(i)) this.tone(note * 4, note * 4, .12, 'triangle', .028);
  }
}
