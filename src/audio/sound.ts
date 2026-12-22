// Turns the numbers from ear.ts into something to hear. The noise and the voices it plays are in public/sound, made by tools/noise.py and tools/voices.py.
import { asset } from '../app/files';
import { axes, bangs, Bang, boomAt, cTo, heard, Jet, jets, Mic, Place, rest } from './ear';
import { clamp, len, mul, R, smooth, sub, V3 } from '../sim/earth';
import type { Body, Flight } from '../sim/types';
import { WHO, Who } from './lines';

type Loop = 'roar' | 'crackle' | 'rumble' | 'hull' | 'air' | 'surf' | 'night' | 'room';
/** Everything the mix depends on. `jump` says the clock was moved by hand, `cut` that the picture changed to another camera. */
export interface Moment { f: Flight; T: number; rate: number; mic: Mic; focus: Body; jump: boolean; cut: boolean; /** Thruster puffs that have just started, where they are in the world. */ puffs: V3[]; /** The launch pad, and how far up the vehicle vents. */ pad: V3; vent: V3 }
export interface Levels { rocket: number; voice: number; place: number }
const dB = (x: number) => 10 ** (x / 20), HRTF = 'HRTF' as PanningModelType, FLAT = 'equalpower' as PanningModelType, LEAD = 0.1;
/** Slider position to loudness: 0.7 leaves the mix as it is. */
export const gainOf = (s: number) => (s / 0.7) ** 2;

/** A loop that is only taken out of its box while somebody can hear it, so that a phone never plays twenty at once. */
class Tape {
  out: GainNode; private src: AudioBufferSourceNode | null = null; private rate = 0; private idle = 0;
  constructor(private s: Sound, private name: Loop, private from: number) { this.out = s.c!.createGain(); }
  run(on: boolean, rate = 1, k = 0.06) {
    const c = this.s.c!, t = c.currentTime; if (!on) { if (!this.src) return; if (!this.idle) this.idle = t; else if (t - this.idle > 1.5) { this.src.stop(); this.src.disconnect(); this.src = null; this.idle = 0; } return; } this.idle = 0;
    if (!this.src) { const b = this.s.ask(this.name), len = this.s.period(this.name); if (!b) return; const q = this.src = c.createBufferSource(); q.buffer = b; q.loop = true; q.loopStart = 0.1; q.loopEnd = 0.1 + len; q.playbackRate.value = this.rate = rate; q.connect(this.out); q.start(t, 0.1 + (this.from + t * 0.37) % len); } else if (Math.abs(rate / this.rate - 1) > 0.003) { this.rate = rate; this.src.playbackRate.setTargetAtTime(rate, t, k); }
  }
}
/** One set of engines on the mixing desk. */
class Strip {
  id = ''; tapes: Tape[]; g: GainNode[]; lp: BiquadFilterNode; lc: BiquadFilterNode; pt: GainNode; pan: PannerNode; wd: GainNode; wet: GainNode;
  constructor(s: Sound, n: number, to: AudioNode, verb: AudioNode) {
    const c = s.c!, G = () => { const g = c.createGain(); g.gain.value = 0; return g; }; const F = () => { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.5; return f; }, sum = c.createGain(); this.lp = F(); this.lc = F(); this.lp.connect(sum); this.lc.connect(sum); this.tapes = (['roar', 'crackle', 'rumble'] as Loop[]).map((k, i) => new Tape(s, k, n * 3.7 + i * 1.3)); this.g = this.tapes.map((t, i) => { const g = G(); t.out.connect(g); g.connect(i === 1 ? this.lc : this.lp); return g; });
    this.pt = G(); this.pt.channelCount = 1; this.pt.channelCountMode = 'explicit'; this.pan = s.panner(); this.wd = G(); this.wet = G(); sum.connect(this.pt); this.pt.connect(this.pan); this.pan.connect(to); sum.connect(this.wd); this.wd.connect(to); sum.connect(this.wet); this.wet.connect(verb);
  }
}

export class Sound {
  /** What the user chose. */ on = true; vol: Levels = { rocket: 0.7, voice: 0.7, place: 0.7 }; /** No sound at all in a vacuum. */ quiet = false; /** Full 3D for headphones. */ phones = false;
  c: BaseAudioContext | null = null; /** Browsers stay silent until the first tap or key press. */ open = false; onopen: () => void = () => {}; end!: AudioNode; private run = false; private halt = 0;
  private list: Bang[] = []; private place: Place = { surf: 0, night: 0, wind: 0, steam: false, water: null }; private fired = new Set<unknown>(); private T0 = 0; private last = -1; private was = new WeakMap<AudioParam, number>(); private boomKey = ''; private booms: { b: Body; t: number; d: number; te: number }[] = [];
  private index: { loops: Record<string, number>; hits: Record<string, [number, number]> } | null = null; private loops: Partial<Record<Loop, AudioBuffer>> = {}; private asked = new Set<string>(); private hits: Record<string, AudioBuffer> = {}; waits: Promise<unknown>[] = [];
  private gate!: GainNode; private rocket!: GainNode; private duck!: GainNode; private vR!: GainNode; private vV!: GainNode; private vP!: GainNode; private verb!: ConvolverNode; private strips: Strip[] = []; private pans: PannerNode[] = []; private t!: Record<'hull' | 'wind' | 'breeze' | 'steam' | 'water' | 'surf' | 'night' | 'room', Tape>; private g!: Record<'hull' | 'wind' | 'breeze' | 'steam' | 'water' | 'surf' | 'night' | 'room', GainNode>; private hullF!: BiquadFilterNode; private windF!: BiquadFilterNode; private steamP!: PannerNode; private waterP!: PannerNode; private desks!: Record<'desk' | 'radio' | 'cabin', GainNode>; private pa!: GainNode; private live = new Set<{ stop(t: number): void; g: GainNode }>();
  constructor(private base: string) {}

  // ------------------------------------------------------------------------------------------ power
  /** Has to be called from inside a tap or a key press at least once. */
  wake(loud = false) { if (!this.on || (!this.c && navigator.userActivation && !navigator.userActivation.hasBeenActive)) return; if (loud) { try { (navigator as any).audioSession.type = 'playback'; } catch { /* only iPhones have this: it lets a tap on the speaker win over the silent switch */ } } if (!this.c) { const A = window.AudioContext ?? (window as any).webkitAudioContext; if (!A) return; this.build(new A({ latencyHint: 'interactive' })); } const c = this.c as AudioContext; if (c.state === 'running') this.opened(); else if (this.run || !this.open) void c.resume().then(() => this.opened()).catch(() => {}); }
  private opened() { if (this.open || this.c?.state !== 'running') return; this.open = true; this.onopen(); if (!this.run) this.freeze(); }
  /** Stops the desk where it is, voices and all, and lets it go on from the same spot. */
  play(b: boolean) { if (b === this.run) return; this.run = b; const c = this.c as AudioContext | null; if (!c) return; clearTimeout(this.halt); const now = c.currentTime, g = this.gate.gain; if (b && this.on) { void c.resume?.(); g.cancelScheduledValues(now); g.setTargetAtTime(1, now, 0.03); } else { g.cancelScheduledValues(now); g.setTargetAtTime(0, now, 0.02); this.halt = window.setTimeout(() => this.freeze(), 120); } }
  private freeze() { const c = this.c as AudioContext | null; if (c && !(this.run && this.on) && c.state === 'running') void c.suspend?.(); }
  toggle(b = !this.on) { this.on = b; if (b) { const r = this.run; this.run = false; this.wake(true); this.play(r); } else { const r = this.run; this.play(false); this.run = r; } return b; }
  levels() { if (!this.c) return; this.set(this.vR.gain, gainOf(this.vol.rocket), 0.03); this.set(this.vV.gain, gainOf(this.vol.voice), 0.03); this.set(this.vP.gain, gainOf(this.vol.place), 0.03); for (const p of this.pans) p.panningModel = this.phones ? HRTF : FLAT; }

  // ------------------------------------------------------------------------------------------ the desk
  build(c: BaseAudioContext) {
    this.c = c; const G = (v: number, to?: AudioNode) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, F = (type: BiquadFilterType, f: number, to: AudioNode, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }, squash = (th: number, knee: number, ratio: number, a: number, r: number, to: AudioNode) => { const d = c.createDynamicsCompressor(); d.threshold.value = th; d.knee.value = knee; d.ratio.value = ratio; d.attack.value = a; d.release.value = r; d.connect(to); return d; };
    const top = this.end = c.createWaveShaper(), bow = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); bow[i] = Math.sign(x) * (a < 0.75 ? a : 0.75 + 0.22 * Math.tanh((a - 0.75) / 0.22)); } top.curve = bow; const half = G(0.5, top), lim = squash(-3, 0, 20, 0.002, 0.14, half); top.connect(c.destination);   // whatever slips past the limiter is rounded off instead of cut
     this.gate = G(this.run && this.on ? 1 : 0, lim); const trim = G(0.9, this.gate), press = squash(-9, 10, 2, 0.015, 0.3, trim), low = F('highpass', 26, press);   // the press lifts quiet parts, so the trim takes that back
    this.vR = G(gainOf(this.vol.rocket), low); const near = G(0.42, low); this.vP = G(gainOf(this.vol.place), near); const said = G(0.8, this.gate); this.vV = G(gainOf(this.vol.voice), squash(-28, 10, 3, 0.004, 0.16, said)); this.duck = G(1, this.vR); this.rocket = G(1, this.duck); this.verb = c.createConvolver(); this.verb.normalize = false; this.verb.buffer = this.field(c); this.verb.connect(this.rocket);
    this.strips = [0, 1, 2].map(n => new Strip(this, n, this.rocket, this.verb)); const T = (k: Loop, from: number) => new Tape(this, k, from); this.t = { hull: T('hull', 0), wind: T('air', 1), breeze: T('air', 3), steam: T('air', 5), water: T('air', 7), surf: T('surf', 0), night: T('night', 0), room: T('room', 0) };
    const lane = (k: keyof typeof this.t, to: AudioNode, ...fs: [BiquadFilterType, number][]) => { const g = G(0, to); let n: AudioNode = g; const made: BiquadFilterNode[] = []; for (const [type, f] of [...fs].reverse()) { const b = F(type, f, n); made.unshift(b); n = b; } this.t[k].out.connect(n); this.g[k] = g; return made; }; this.g = {} as typeof this.g; this.steamP = this.panner(); this.waterP = this.panner(); this.steamP.connect(this.vP); this.waterP.connect(this.vP);
    [this.hullF] = lane('hull', this.rocket, ['lowpass', 900]); [, this.windF] = lane('wind', this.rocket, ['highpass', 90], ['lowpass', 900]); lane('breeze', this.vP, ['lowpass', 420], ['highpass', 60]); lane('steam', this.steamP, ['highpass', 2600], ['lowpass', 9000]); lane('water', this.waterP, ['highpass', 160], ['lowpass', 3400]); lane('surf', this.vP); lane('night', this.vP); lane('room', this.vP);
    // voices: people at desks, people on the radio, people strapped into a capsule
    const bend = (k: number) => { const w = c.createWaveShaper(), a = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; a[i] = Math.tanh(k * x) / Math.tanh(k); } w.curve = a; return w; }, line = (lo: number, hi: number, k: number, v: number) => { const o = G(v, this.vV), w = bend(k); w.connect(o); const b = F('lowpass', hi, w, 0.8), d = F('lowpass', hi * 1.15, b, 0.6), e = F('highpass', lo, d, 0.8), h = F('highpass', lo, e, 0.6), pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1900; pk.Q.value = 0.8; pk.gain.value = 3; pk.connect(h); const i = G(1, pk); return i; };
    this.desks = { desk: line(190, 5200, 1.1, 0.92), radio: line(320, 3400, 1.9, 0.72), cabin: line(420, 3000, 2.8, 0.56) };
    // loudspeakers across the field: the same words again, late and dull
    this.pa = G(0); const tone = F('bandpass', 1100, this.vV, 0.6), a = c.createDelay(1), b = c.createDelay(1), back = G(0.42); a.delayTime.value = 0.21; b.delayTime.value = 0.34; this.pa.connect(a); a.connect(tone); a.connect(b); b.connect(back); back.connect(a);
    this.levels(); this.waits.push(this.load());
  }
  /** Open ground: a few echoes off buildings, then a low roll that dies away. */
  private field(c: BaseAudioContext) { const S = c.sampleRate, n = Math.floor(2.6 * S), b = c.createBuffer(2, n, S); let x = 9; const rnd = () => { x = (x * 16807) % 2147483647; return x / 1073741823.5 - 1; }; for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0, e = 0; for (let i = 0; i < n; i++) { const t = i / S, k = Math.min(0.5, 0.34 * Math.exp(-t / 0.8) + 0.035); y += (rnd() - y) * k; d[i] = y * Math.exp(-t / 0.62) * Math.min(1, t / 0.05); e += d[i] * d[i]; } for (let q = 0; q < 7; q++) { const i = Math.floor((0.12 + 1.3 * Math.abs(rnd())) * S), a = 0.5 * Math.exp(-i / S / 0.6); for (let j = 0; j < 60; j++) d[i + j] += a * Math.sin(Math.PI * j / 60) * (1 - j / 60); } const k = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= k; } return b; }
  panner() { const p = this.c!.createPanner(); p.panningModel = this.phones ? HRTF : FLAT; p.distanceModel = 'linear'; p.rolloffFactor = 0; p.positionZ.value = -1; this.pans.push(p); return p; }
  private aim(p: PannerNode, d: V3, k: number) { this.set(p.positionX, d[0], k); this.set(p.positionY, d[1], k); this.set(p.positionZ, d[2], k); }

  // ------------------------------------------------------------------------------------------ the shelf
  private get(file: string) { return asset(`${this.base}sound/${file}`).then(r => { if (!r.ok) throw new Error(file); return r.arrayBuffer(); }); }
  private async load() { try { this.index = await (await asset(this.base + 'sound/sound.json')).json(); } catch { return; } for (const k of ['roar', 'crackle', 'rumble', 'hull', 'air'] as Loop[]) this.ask(k); const w = this.get('hits.mp3').then(a => Promise.all(Object.entries(this.index!.hits).map(async ([k, [o, n]]) => { this.hits[k] = await this.c!.decodeAudioData(a.slice(o, o + n)); }))).catch(() => {}); this.waits.push(w); }
  /** Settles when this flight can be heard from its first second. */
  async ready(comms: { fetch(): Promise<unknown> }) { if (!this.c || !this.on) return; await comms.fetch(); for (let n = -1; n !== this.waits.length;) { n = this.waits.length; await Promise.all(this.waits); } }
  period(k: Loop) { return this.index?.loops[k] ?? 8; }
  /** Hands over a loop, or sends for it when it is not here yet. */
  ask(k: Loop) { const b = this.loops[k]; if (!b && this.index && !this.asked.has(k)) { this.asked.add(k); this.waits.push(this.get(k + '.mp3').then(a => this.c!.decodeAudioData(a)).then(x => { this.loops[k] = x; }).catch(() => {})); } return b; }

  // ------------------------------------------------------------------------------------------ every frame
  set(p: AudioParam, v: number, k: number) { const a = this.was.get(p); if (a !== undefined && Math.abs(a - v) <= Math.max(2e-5, Math.abs(v) * 0.004)) return; this.was.set(p, v); p.setTargetAtTime(v, this.c!.currentTime, k); }
  /** A new flight: works out what is going to bang, and what the place is like. */
  flight(f: Flight, span: (b: Body) => [number, number], place: Place, wings: number) { this.list = bangs(f, span, wings); this.place = place; this.fired.clear(); this.hush(); this.booms = []; this.boomKey = ''; if (this.c) { if (place.surf) this.ask('surf'); if (place.night) this.ask('night'); } }
  hush() { if (!this.c) return; const t = this.c.currentTime; for (const x of this.live) { x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0, t, 0.02); x.stop(t + 0.15); } this.live.clear(); this.duck.gain.cancelScheduledValues(t); this.duck.gain.setTargetAtTime(1, t, 0.05); }
  update(o: Moment) {
    const c = this.c; if (!c || !this.on || !this.run) return; const t = c.currentTime, sharp = o.jump || o.cut; if (!sharp && t - this.last < 0.03 && t >= this.last) return; this.last = t; const k = sharp ? 0.015 : 0.07, m = o.mic, live = o.rate <= 5, warp = clamp(o.rate, 0.2, 5) ** 0.3, S = (p: AudioParam, v: number, kk = k) => this.set(p, v, kk);
    if (o.jump) { this.hush(); this.fired.clear(); this.T0 = o.T; }
    // engines
    const J = live ? jets(o.f, o.T, m).slice(0, 3) : [], left = new Map(J.map(j => [j.id, j])); for (const s of this.strips) if (s.id) { const j = left.get(s.id); if (j) { this.jet(s, j, warp, k); left.delete(s.id); } else { s.id = ''; for (const g of s.g) S(g.gain, 0); } } for (const j of left.values()) { const s = this.strips.find(s => !s.id); if (s) { s.id = j.id; this.jet(s, j, warp, 0.01); } } for (const s of this.strips) if (!s.id) for (const x of s.tapes) x.run(false);
    // the hull and the wind
    const r = live ? rest(o.f, o.T, m, o.focus) : { hull: 0, hullCut: 900, bed: 0, wind: 0, windCut: 900, size: 1 }, hull = m.on ? r.hull * 0.43 : this.quiet ? 0 : r.bed * 0.3, sway = 1 + 0.16 * Math.sin(o.T * 1.7) + 0.12 * Math.sin(o.T * 4.1 + 1); S(this.g.hull.gain, hull); S(this.hullF.frequency, m.on ? r.hullCut : 230); this.t.hull.run(hull > 0.002, r.size ** 0.6 * warp); S(this.g.wind.gain, r.wind * sway * 0.8); S(this.windF.frequency, r.windCut); this.t.wind.run(r.wind > 0.002, warp);
    // the place
    const P = this.place, gnd = !live || m.map ? 0 : m.still ? 1 : smooth(1500, 150, len(m.pos) - R), cam = axes(m), to = (p: V3): [V3, number] => { const q = sub(p, m.pos), d = Math.max(1, len(q)); return [cam(mul(q, 1 / d)), d]; }, lane = (n: keyof typeof this.g, v: number, rate = 1) => { S(this.g[n].gain, v, sharp ? 0.05 : 0.25); this.t[n].run(v > 0.0015, rate * warp); }, gust = 0.75 + 0.3 * Math.sin(o.T * 0.31 + 2) + 0.2 * Math.sin(o.T * 0.83);
    lane('breeze', gnd * P.wind * 0.42 * gust, 0.6); lane('surf', gnd * P.surf * 0.75); lane('night', gnd * P.night * 0.9); lane('room', m.map ? 0.42 : m.still || this.quiet ? 0 : 0.12 * smooth(9e4, 1.5e5, len(m.pos) - R), 1 / warp);   // far out, the line to the control room stays open
     { const [d, a] = to(o.vent), v = gnd && P.steam && o.T < 2.5 ? 0.3 * 60 / (60 + a) * (o.T > 0 ? 1 - o.T / 2.5 : 1) : 0; if (v) this.aim(this.steamP, d, k); lane('steam', v); } { const w = P.water, [d, a] = to(o.pad), v = gnd && w && o.T > w[0] && o.T < w[1] ? 0.62 * Math.min(1, (o.T - w[0]) / 2.5) * Math.min(1, (w[1] - o.T) / 3) * 90 / (90 + a) : 0; if (v) this.aim(this.waterP, d, k); lane('water', v, 0.9); }
    // short sounds, each of them started to the millisecond
    const till = o.T + LEAD * o.rate, at = (x: number) => t + Math.max(0, (x - o.T) / o.rate); if (live) for (const q of this.list) { if (q.t > till || q.t < o.T - 140 || this.fired.has(q)) continue; const h = heard(q, m, this.quiet), when = q.t + (m.still && !q.room ? h.d / 330 : 0); if (when > till || when < this.T0) continue; this.fired.add(q); if (h.gain > 0.0015) this.hit(q.hit, at(when), h.gain * 1.5, h.cut, m.on === q.b && !q.room ? null : h.dir, q.rate * (q.room ? 1 : warp), h.wet, q.room); }
    if (m.still && live) { const key = m.pos.map(x => Math.round(x / 15)).join(); if (key !== this.boomKey) { this.boomKey = key; this.booms = []; for (const b of o.f.bodies) if (b.end === 'landed') { const ld = o.f.events.find(e => e.id === b.id + 'ld' || (b.main && e.id === 'shipcatch'))?.t; if (!ld || o.T < ld - 100 || o.T > ld + 60) { if (ld && o.T < ld) this.boomKey = ''; continue; } const q = boomAt(b, m.pos, ld - 170, ld - 0.5); if (q) this.booms.push({ b, ...q }); } } for (const q of this.booms) if (q.t < till && q.t >= this.T0 && !this.fired.has(q.b)) { this.fired.add(q.b); const big = q.b.dia > 6, p = o.f && q.b, h = heard({ t: q.te, hit: '', b: p, y: p.cg, g: 0, rate: 1 }, m, true); this.hit(big ? 'boom2' : 'boom3', at(q.t), clamp((5000 / q.d) ** 0.5, 0.25, 1.15), 9000, h.dir, 1, 0.22); } }
    for (const p of o.puffs) { const [d, a] = to(p), g = m.on ? 0.2 : this.quiet || m.still ? 0 : 0.085 * Math.min(1, 60 / a); if (g > 0.004 && live) this.hit('puff', t, g, m.on ? 2600 : 1500, d, warp, 0); }
    this.T0 = till;
  }
  private jet(s: Strip, j: Jet, warp: number, k: number) { const S = (p: AudioParam, v: number) => this.set(p, v, k), r = j.rate * warp; S(s.g[0].gain, 0.8 * j.gain); S(s.g[1].gain, 1.5 * j.gain * j.crackle); S(s.g[2].gain, 1.0 * j.gain * j.low); s.tapes[0].run(true, r, k); s.tapes[1].run(true, r, k); s.tapes[2].run(true, Math.sqrt(r), k); S(s.lp.frequency, j.cut); S(s.lc.frequency, Math.min(16000, j.cut * 2.8));   // loud sound steepens as it travels, so its crackle stays sharp for miles
     S(s.wd.gain, j.wide); S(s.pt.gain, 1.25 * Math.sqrt(1 - j.wide * j.wide)); S(s.wet.gain, j.wet); this.aim(s.pan, j.dir, k); }
  private track(src: AudioScheduledSourceNode, g: GainNode, ...more: AudioNode[]) { const x = { stop: (t: number) => { try { src.stop(t); } catch { /* it had ended */ } }, g }; this.live.add(x); src.onended = () => { this.live.delete(x); src.disconnect(); g.disconnect(); more.forEach(n => n.disconnect()); }; }
  private hit(name: string, when: number, gain: number, cut: number, dir: V3 | null, rate: number, wet: number, room = false) { const c = this.c!, b = this.hits[name]; if (!b) return; const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.5; s.connect(f); f.connect(g); const extra: AudioNode[] = [f]; if (room) g.connect(this.vV); else if (dir) { const p = c.createPanner(); p.panningModel = this.phones ? HRTF : FLAT; p.rolloffFactor = 0; p.positionX.value = dir[0]; p.positionY.value = dir[1]; p.positionZ.value = dir[2]; g.connect(p); p.connect(this.rocket); extra.push(p); } else g.connect(this.rocket); if (wet > 0.01) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.verb); extra.push(w); } this.track(s, g, ...extra); s.start(when, 0.024); }
  /** The doors of the sign slide open, with the little tune that trains play. */
  chime() { if (!this.c || !this.on || !this.run) return; const t = this.c.currentTime + 0.02, v = gainOf(this.vol.place); this.hit('doors', t, 0.1 * v, 5000, null, 1, 0, true); this.hit('chime', t + 0.1, 0.085 * v, 6000, null, 1, 0, true); }

  // ------------------------------------------------------------------------------------------ voices
  /** Says a line at an exact time. `far` adds the loudspeakers round the pad, `beep` the tones that keyed the radio in the days of Apollo and the Shuttle. */
  speak(b: AudioBuffer, who: Who, when: number, far: boolean, beep: boolean) {
    const c = this.c!, s = c.createBufferSource(), g = c.createGain(), end = when + b.duration; s.buffer = b; g.connect(this.desks[who === 'W' ? 'cabin' : who === 'C' ? 'radio' : 'desk']); if (far) { const q = c.createGain(); q.gain.value = 0.3; g.connect(q); q.connect(this.pa); } this.pa.gain.value = 1; s.connect(g); this.track(s, g); s.start(when); const d = this.duck.gain; d.setTargetAtTime(0.5, Math.max(c.currentTime, when - 0.08), 0.06); d.setTargetAtTime(1, end + 0.05, 0.28);
    const tone = (f: number, t: number) => { if (t < c.currentTime) return; const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.05, t + 0.006); e.gain.setValueAtTime(0.05, t + 0.2); e.gain.linearRampToValueAtTime(0, t + 0.21); o.connect(e); e.connect(this.vV); this.track(o, e); o.start(t); o.stop(t + 0.22); }, air = this.ask('air'); if (beep) { tone(2525, when - 0.24); tone(2475, end + 0.04); } if (air && (who === 'C' || who === 'W')) { const n = c.createBufferSource(), e = c.createGain(), v = who === 'W' ? 0.05 : 0.026; n.buffer = air; e.gain.setValueAtTime(v, when - 0.03 > 0 ? when - 0.03 : 0); e.gain.setValueAtTime(v, end); e.gain.setValueAtTime(v * 3, end + 0.01); e.gain.linearRampToValueAtTime(0, end + 0.09); n.connect(e); e.connect(this.desks[who === 'W' ? 'cabin' : 'radio']); this.track(n, e); n.start(Math.max(0, when - 0.03), 0.2 + (when % 5)); n.stop(end + 0.1); }
  }
  decode(a: ArrayBuffer) { return this.c!.decodeAudioData(a); }
}
export const speaker = (w: Who) => WHO[w]; export { cTo };
