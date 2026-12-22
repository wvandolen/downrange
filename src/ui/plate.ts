// The signage: line colours and numbered station plates.
import { h } from './dom';
export interface Line { c: string; ink: string; name: string }
export const LINES: Record<string, Line> = {
  orange: { c: '#f3691b', ink: '#000', name: 'United States' }, red: { c: '#d3202b', ink: '#fff', name: 'Russia and the Soviet Union' }, crimson: { c: '#f2b900', ink: '#000', name: 'China' }, blue: { c: '#1766c2', ink: '#fff', name: 'Europe' }, red2: { c: '#e0559b', ink: '#000', name: 'Japan' }, saffron: { c: '#21934f', ink: '#fff', name: 'India' }, green: { c: '#0a9a9c', ink: '#fff', name: 'New Zealand' }, sky: { c: '#57aee6', ink: '#000', name: 'South Korea' }, brown: { c: '#94603a', ink: '#fff', name: 'Others' },
};
const CC: Record<string, string> = { US: 'orange', RU: 'red', SU: 'red', KZ: 'red', UA: 'red', CN: 'crimson', EU: 'blue', FR: 'blue', JP: 'red2', IN: 'saffron', NZ: 'green', KR: 'sky', NO: 'blue', GB: 'blue', SE: 'blue' };
export const lineOf = (cc: string): Line => LINES[CC[cc] ?? 'brown'];
export const lineKey = (cc: string) => CC[cc] ?? 'brown';
/** A station number: site letters over the pad number, in a frame of the line's colour. */
export function plate(code: string, pad: string | null, line: Line, size = 44) { return h('span', { class: 'plate' + (pad ? '' : ' solo'), style: { '--c': line.c, '--s': size + 'px' }, 'aria-hidden': 'true' }, h('b', null, code), pad ? h('i', null, pad) : null); }
