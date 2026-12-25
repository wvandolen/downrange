// Runs the mission control loop for the flight on screen: who speaks now, what they say, and the same in writing.
import { asset } from '../app/files';
import { Cue, house, script } from './script';
import { Lang, native, packsOf, tongueOf, TONGUES } from './tongues';
import { line, Who, WHO } from './lines';
import type { Sound } from './sound';
import type { Flight } from '../sim/types';
type Index = Record<string, Record<string, [number, number, number]>>;
export interface Caption { role: Who; who: string; text: string; /** The same in the language that is spoken; the English goes under it. */ own?: { lang: Lang; rtl: boolean; who: string; text: string } }
export class Comms {
  cues: Cue[] = []; private index: Index | null = null; private bytes = new Map<string, Promise<ArrayBuffer>>(); private packs: string[] = []; private tape = new Map<string, AudioBuffer | null>(); private said = new Set<Cue>(); private begun = new Set<Cue>(); private T0 = 0; private busy = 0; private beep = false; private f: Flight | null = null; private country = ''; /** The language of this control room, when it is not English. */ lang: Lang | null = null; /** Whether every control room speaks its own language. */ own = true;
  constructor(private base: string, private sound: Sound) { void this.table(); }
  private table() { return asset(this.base + 'sound/voice.json').then(r => r.json()).then(j => { this.index = j; if (this.f) this.write(); }).catch(() => {}); }
  /** How long a line lasts. A fair guess does until the list is in. */
  private dur = (id: string) => this.where(id)?.[1][2] ?? 0.4 + 0.058 * line(id).show.length;
  /** The recording of a line: which file, and where in it. A line that was never recorded in the room's own language is heard in English. */
  private where(id: string): [string, [number, number, number]] | null { const n = this.lang && this.own ? native(this.lang, id) : null, r = n && this.index?.[n.pack]?.[n.key]; if (n && r) return [n.pack, r]; const [p, k] = id.split('.'), e = this.index?.[p]?.[k]; return e ? [p, e] : null; }
  /** Switches between the room's own language and English. */
  speak(own: boolean) { if (own === this.own) return; this.own = own; if (this.f) this.flight(this.f, this.country); }
  private write() { this.cues = script(this.f!, this.country, this.dur); this.said.clear(); this.begun.clear(); this.T0 = 1e9; this.tape.clear(); }
  /** Writes the call sheet for a flight and sends for the voices it needs. */
  flight(f: Flight, country: string) { this.f = f; this.country = country; const h = house(f, country); this.lang = tongueOf(h.house, country); this.packs = this.lang && this.own ? packsOf(this.lang, h.packs) : h.packs; this.beep = h.house === 'apollo' || h.house === 'shuttle'; this.write(); this.fetch(); }
  fetch() { if (!this.sound.c || !this.sound.on || !this.cues.length) return Promise.resolve(); return Promise.all(this.packs.map(p => this.pack(p))).then(() => {}, () => {}); }
  private pack(p: string) { let b = this.bytes.get(p); if (!b) { b = asset(`${this.base}sound/voice-${p}.mp3`).then(r => { if (!r.ok) throw new Error(p); return r.arrayBuffer(); }); b.catch(() => this.bytes.delete(p)); this.bytes.set(p, b); } return b; }
  /** Gets a line ready a few seconds before it is due. */
  private ready(id: string) { if (this.tape.has(id)) return; const w = this.where(id); if (!w) return; const [p, r] = w; this.tape.set(id, null); void this.pack(p).then(a => this.sound.decode(a.slice(r[0], r[0] + r[1]))).then(x => { this.tape.set(id, x); }).catch(() => this.tape.delete(id)); }
  /** Called for every picture. A line that should already have begun is never picked up halfway. */
  tick(T: number, rate: number, o: { playing: boolean; jump: boolean; ground: boolean }): Caption | null {
    const S = this.sound, c = S.c; if (o.jump) { this.said.clear(); this.begun.clear(); this.busy = 0; this.T0 = T; } let now: Cue | null = null; if (rate <= 5) for (const q of this.cues) { if (q.t > T) break; if (rate > 1 && q.p > 1) continue; if (q.t > this.T0) this.begun.add(q); if (T < q.t + (q.d + (this.begun.has(q) ? 1.5 : 0)) * rate) now = q; } this.T0 = T;
    if (c && S.on && o.playing && rate <= 5) for (const q of this.cues) { if (q.t < T - 0.05) continue; if (q.t > T + 14 * rate) break; this.ready(q.id); if (q.t > T + 0.12 * rate || this.said.has(q)) continue; if (rate > 1 && q.p > 1) continue; const at = c.currentTime + Math.max(0, (q.t - T) / rate), b = this.tape.get(q.id); if (!b || at < this.busy) continue; this.said.add(q); this.busy = at + b.duration + 0.05; const who = line(q.id).who; S.speak(b, who, at, o.ground, this.beep && who === 'C'); }
    if (!now) return null; const l = line(now.id), n = this.lang && this.own ? native(this.lang, now.id) : null; return { role: l.who, who: WHO[l.who], text: l.show, own: n ? { lang: this.lang!, rtl: !!TONGUES[this.lang!].rtl, who: TONGUES[this.lang!].who[l.who], text: n.text } : undefined };
  }
}
