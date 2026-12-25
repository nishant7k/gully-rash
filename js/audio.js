/* All sound is synthesised with Web Audio, so there are no files to load. */
'use strict';
const Sound = {
  ctx: null, muted: false,
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.ctx = new A(), comp = c.createDynamicsCompressor(); comp.connect(c.destination);
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : .8; this.out.connect(comp);
    this.sfx = c.createGain(); this.sfx.connect(this.out); this.big = c.createGain(); this.big.gain.value = 2; this.big.connect(this.out); this.mus = c.createGain(); this.mus.gain.value = .3; this.mus.connect(this.out);
    const nb = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Engine: two detuned saws and a sub through a low-pass, plus wind
    const e = this.eng = { g: c.createGain(), f: c.createBiquadFilter(), o: [] }; e.g.gain.value = 0; e.f.type = 'lowpass'; e.f.Q.value = 3; e.f.connect(e.g); e.g.connect(this.sfx);
    for (const [t, r, v] of [['sawtooth', 1, .3], ['sawtooth', 1.507, .16], ['square', .5, .22]]) { const o = c.createOscillator(), g = c.createGain(); o.type = t; g.gain.value = v; o.connect(g); g.connect(e.f); o.start(); e.o.push([o, r]); }
    const w = c.createBufferSource(); w.buffer = nb; w.loop = true; const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 700; this.wind = c.createGain(); this.wind.gain.value = 0; w.connect(wf); wf.connect(this.wind); this.wind.connect(this.sfx); w.start();
    const so = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(); so.type = 'triangle'; so.frequency.value = 850; lfo.frequency.value = 1.6; lg.gain.value = 320; lfo.connect(lg); lg.connect(so.frequency); this.siren = c.createGain(); this.siren.gain.value = 0; so.connect(this.siren); this.siren.connect(this.sfx); so.start(); lfo.start();
    this.next = c.currentTime + .1; this.beat = 0; setInterval(() => this.music(), 60);
  },
  mute(m) { this.muted = m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : .8, this.ctx.currentTime, .03); },
  engine(on, v, vmax, nitro, sirenLevel) {
    if (!this.ctx) return; const t = this.ctx.currentTime, set = (p, x) => p.setTargetAtTime(x, t, .05);
    const gears = [0, .2, .38, .58, .8, 1.5], f = Math.min(v / vmax, 1.4); let g = 0; while (g < 4 && f > gears[g + 1]) g++;
    const rpm = .35 + .65 * clamp((f - gears[g] * .75) / (gears[g + 1] - gears[g] * .75), 0, 1), hz = 48 + rpm * 85 + g * 7 + (nitro ? 26 : 0);
    for (const [o, r] of this.eng.o) set(o.frequency, hz * r);
    set(this.eng.f.frequency, 260 + rpm * 900 + (nitro ? 900 : 0)); set(this.eng.g.gain, on ? (nitro ? .48 : .36) : 0); set(this.wind.gain, on ? f * f * .24 : 0); set(this.siren.gain, on ? sirenLevel * .09 : 0);
  },
  tone(type, f0, f1, dur, vol, at = 0, dest) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(dest || this.dst || this.sfx); o.start(t); o.stop(t + dur); },
  hiss(freq, dur, vol, at = 0, type = 'bandpass', dest) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(g); g.connect(dest || this.dst || this.sfx); s.start(t, Math.random() * .5); s.stop(t + dur); },
  loud: new Set(['horn', 'near', 'whoosh', 'screech', 'kick']), // lifted to be heard over the engine and music
  play(n) {
    if (!this.ctx) return; this.dst = this.loud.has(n) ? this.big : this.sfx;
    ({
      swing: () => this.hiss(1400, .14, .25), punch: () => { this.tone('sine', 190, 50, .16, .8); this.hiss(1100, .09, .6); }, bat: () => { this.tone('square', 520, 180, .07, .3); this.tone('sine', 160, 45, .2, .9); this.hiss(2300, .06, .6); },
      crash: () => { this.tone('sine', 95, 28, .45, .9); for (let i = 0; i < 6; i++) this.hiss(2900 + Math.random() * 1500, .16, .3, .3 + i * .13); /* impact, then metal scraping along the road */ this.hiss(500, .8, 1, 0, 'lowpass'); this.hiss(3600, .4, .4); for (let i = 0; i < 5; i++) this.tone('square', 300 + Math.random() * 900, 120, .09, .14, i * .09); },
      bump: () => { this.tone('sine', 120, 45, .14, .5); this.hiss(400, .1, .3); }, coin: () => { this.tone('triangle', 1050, 1050, .07, .22); this.tone('triangle', 1570, 1570, .2, .22, .06); },
      pick: () => [523, 659, 988].forEach((f, i) => this.tone('triangle', f, f, .16, .25, i * .06)), near: () => this.hiss(900, .3, .35), nitro: () => { this.hiss(700, .9, .7); this.hiss(2600, .5, .3, .05); this.tone('sawtooth', 80, 360, .6, .22); this.tone('sine', 60, 130, .5, .5); },
      kick: () => { this.tone('sine', 130, 34, .24, .45); this.hiss(520, .12, .5, 0, 'lowpass'); this.hiss(1900, .05, .35, .02); }, whoosh: () => { this.hiss(420, .34, .6); this.hiss(1300, .22, .28, .05); },
      screech: () => { this.tone('sawtooth', 1180, 860, .3, .035); this.tone('sawtooth', 1390, 1010, .26, .03, .02); this.hiss(2300, .3, .16); },
      boom: () => { this.tone('sine', 110, 25, .9, 1); this.hiss(300, 1.1, 1.3, 0, 'lowpass'); this.hiss(2400, .3, .5); }, throw: () => this.tone('triangle', 420, 900, .18, .22), count: () => this.tone('square', 440, 440, .16, .16), go: () => this.tone('square', 880, 880, .45, .2),
      horn: () => { for (const f of [392, 494]) { this.tone('sawtooth', f, f * .97, .3, .08); this.tone('sawtooth', f, f * .97, .3, .08, .36); } }, win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone('square', f, f, .22, .14, i * .13)), lose: () => [392, 330, 262].forEach((f, i) => this.tone('triangle', f, f * .97, .4, .25, i * .25))
    })[n]();
  },
  playing: false, city: null,
  music() { // dhol groove, bass and a plucked tumbi line, scheduled slightly ahead
    const c = this.ctx; if (!this.playing || c.state !== 'running') { this.next = c.currentTime + .1; return; }
    if (this.next < c.currentTime) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .18) {
      const at = this.next - c.currentTime, i = this.beat % 16, bar = (this.beat >> 4) % 8, m = this.mus, K = this.city.music, note = n => K.key * 2 ** (n / 12);
      if ([0, 3, 6, 8, 11, 14].includes(i)) this.tone('sine', 135, 46, .2, .85, at, m);
      if ([2, 4, 7, 10, 12, 15].includes(i)) { this.tone('triangle', 420, 290, .06, .35, at, m); this.hiss(2600, .05, .3, at, 'bandpass', m); }
      this.hiss(7000, .03, i % 4 === 2 ? .2 : .07, at, 'highpass', m);
      const root = K.roots[bar]; if (i % 2 === 0) this.tone('sawtooth', note(root) / 2, note(root) / 2, .13, .2, at, m);
      const line = K.lines[(bar >> 1) % 2][i];
      if (bar !== 7 && line != null) { const f = note(line + (root === -2 ? -2 : 0)); this.tone(K.wave, f * 2, f * 2, .13, K.wave === 'triangle' ? .24 : .1, at, m); this.tone('triangle', f * 4, f * 4, .07, .08, at, m); }
      this.next += 60 / K.bpm / 4; this.beat++;
    }
  }
};
