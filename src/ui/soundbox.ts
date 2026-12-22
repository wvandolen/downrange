// The Sound box, and the line of text that shows what mission control is saying.
import type { Caption } from '../audio/comms';
import type { Levels } from '../audio/sound';
import { again, h, icon } from './dom';
export interface Ears { on: boolean; vol: Levels; words: boolean; quiet: boolean; phones: boolean; bells: boolean }
export function soundBox(o: Ears & { set<K extends keyof Ears>(k: K, v: Ears[K]): void; close(): void }) {
  const flip = (k: 'on' | 'words' | 'quiet' | 'phones' | 'bells', name: string, more?: string) => { const b = h('button', { class: 'sw', role: 'switch', 'aria-checked': String(o[k]), onclick: () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); o.set(k, v); if (k === 'on') mix.classList.toggle('off', !v); } }, h('span', null, name, more ? h('small', null, more) : null), h('i')); return b; };
  const slide = (k: keyof Levels, name: string) => { const e = h('input', { type: 'range', min: '0', max: '1', step: '0.02' }), paint = () => e.style.setProperty('--p', `${+e.value * 100}%`); e.value = String(o.vol[k]); paint(); e.addEventListener('input', () => { paint(); o.vol = { ...o.vol, [k]: +e.value }; o.set('vol', o.vol); }); return h('label', null, h('span', null, name), e); };
  const mix = h('div', { class: 'mix' + (o.on ? '' : ' off') }, slide('rocket', 'Rocket'), slide('voice', 'Mission control'), slide('place', 'Surroundings'));
  return h('div', { class: 'dbox sbox', role: 'dialog', 'aria-label': 'Sound' }, h('header', null, h('h2', null, 'Sound'), h('button', { class: 'x', 'aria-label': 'Close', onclick: () => o.close() }, icon('close'))), flip('on', 'Sound on'), mix, flip('words', 'Captions', 'What mission control says, in writing. The voices are synthetic.'), flip('quiet', 'Silence in space', 'Vacuum carries no sound, so cameras outside go quiet.'), flip('bells', 'Bells for pressure waves', 'With the rocket turned all the way down, operator mode rings a bell for every ring a wave crosses.'), flip('phones', '3D sound for headphones', 'Tells above from below and front from back.'));
}
export class Captions {
  root = h('p', { class: 'cap', hidden: true }); private who = h('b'); private text = h('span'); private k = '';
  constructor() { this.root.append(this.who, this.text); }
  /** Steps up when something else is using the bottom of the picture. */
  fit(stage: HTMLElement) { if (this.root.hidden) return; const r = this.root.getBoundingClientRect(), up0 = +(this.root.dataset.up ?? 0), top = r.top + up0; let up = 0; for (const e of stage.querySelectorAll<HTMLElement>(':scope > .skip:not([hidden]), :scope > .hint')) { const b = e.getBoundingClientRect(); if (b.width && r.left < b.right + 6 && r.right > b.left - 6 && top + r.height > b.top - 8 && top < b.bottom) up = Math.max(up, Math.ceil(top + r.height - b.top + 8)); } if (up !== up0) { this.root.dataset.up = String(up); this.root.style.transform = up ? `translateY(${-up}px)` : ''; } }
  set(c: Caption | null) { const k = c ? c.who + c.text : ''; if (k === this.k) return; this.k = k; this.root.hidden = !c; document.body.classList.toggle('talk', !!c); if (!c) return; this.who.textContent = c.who; this.text.textContent = c.text; again(this.root, 'roll'); }
}
