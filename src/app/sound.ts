// Rocket noise from nothing but filtered noise. It arrives late, the way it does when you stand three miles away.
export class Sound {
  on = false; private c: AudioContext | null = null; private out!: GainNode; private rum!: GainNode; private lp!: BiquadFilterNode; private crk!: GainNode; private wind!: GainNode; private wf!: BiquadFilterNode; private hum!: GainNode; private boom!: GainNode; private last = 0; end!: AudioNode;
  toggle() { this.on = !this.on; if (this.on && !this.c) this.build(); if (this.c) { if (this.on) void this.c.resume(); this.out.gain.setTargetAtTime(this.on ? 0.9 : 0, this.c.currentTime, 0.1); } return this.on; }
  private build() {
    const c = this.c = new AudioContext(), S = c.sampleRate, buf = (sec: number, f: (d: Float32Array) => void) => { const b = c.createBuffer(1, S * sec, S); f(b.getChannelData(0)); const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; }, G = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g; }, F = (t: BiquadFilterType, f: number, q = 0.7) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; };
    const comp = c.createDynamicsCompressor(), lim = c.createDynamicsCompressor(), sub = F('highpass', 32, 0.7), trim = G(0.42); comp.threshold.value = -20; comp.ratio.value = 4; lim.threshold.value = -4; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12; this.out = G(0); this.out.connect(sub); sub.connect(trim); trim.connect(comp); comp.connect(lim); lim.connect(c.destination); this.end = lim;
    const brown = buf(7, d => { let y = 0; for (let i = 0; i < d.length; i++) { y = (y + (Math.random() * 2 - 1) * 0.02) / 1.008; d[i] = y * 5.5; } const n = 4000; for (let i = 0; i < n; i++) d[i] = d[i] * i / n + d[d.length - n + i] * (1 - i / n); });
    const white = buf(5, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    // crackle: sharp one-sided pressure jumps riding on the roar, bunched together by a slow random envelope
    const crack = buf(9, d => { let e = 0, k = 0, v = 0; for (let i = 0; i < d.length; i++) { if (i % 900 === 0) k = Math.random() ** 2; v += (k - v) * 0.0006; if (Math.random() < 0.0019 * v * 4) e = 0.35 + Math.random() * 0.9; d[i] = e * 1.6 - 0.12; e *= 0.9925; } });
    this.lp = F('lowpass', 900, 0.4); this.rum = G(); brown.connect(this.lp); this.lp.connect(this.rum); this.rum.connect(this.out); const bp = F('highpass', 160), lp2 = F('lowpass', 3800); this.crk = G(); crack.connect(bp); bp.connect(lp2); lp2.connect(this.crk); this.crk.connect(this.out);
    this.wf = F('bandpass', 700, 0.5); this.wind = G(); white.connect(this.wf); this.wf.connect(this.wind); this.wind.connect(this.out); const hl = F('lowpass', 110, 1.2); this.hum = G(); brown.connect(hl); hl.connect(this.hum); this.hum.connect(this.out); this.boom = G(); white.connect(F('lowpass', 200)).connect(this.boom); this.boom.connect(this.out);
  }
  /** `level` is thrust in MN as heard now, `dist` in metres, `pa` air pressure where the listener is. */
  update(o: { level: number; dist: number; pa: number; q: number; aboard: boolean; live: boolean }) {
    const c = this.c; if (!c || !this.on) return; const t = c.currentTime; if (t - this.last < 0.04) return; this.last = t; const set = (p: AudioParam, v: number, k = 0.08) => p.setTargetAtTime(v, t, k); const air = Math.min(1, o.pa / 60000), L = o.live ? Math.min(1.6, Math.pow(o.level / 12, 0.36)) : 0, near = 1 / (1 + (o.dist / 900) ** 0.85), ab = o.aboard ? 1 : 0;
    set(this.rum.gain, ab ? L * 0.5 * (0.35 + 0.65 * air) : L * near * air * 1.5); set(this.lp.frequency, ab ? 420 : 160 + 2200 * near); set(this.crk.gain, ab ? 0 : L * L * near * air * 0.55); set(this.wind.gain, o.live ? Math.min(0.5, (o.q / 32000) ** 0.7 * (ab ? 0.34 : 0.1 * near)) : 0); set(this.wf.frequency, 500 + 700 * Math.min(1, o.q / 30000)); set(this.hum.gain, ab && o.live ? L * 0.9 : 0);
  }
  thud(k: number) { const c = this.c; if (!c || !this.on) return; const g = this.boom.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(0.9 * k, t); g.exponentialRampToValueAtTime(0.0008, t + 0.9); }
}
