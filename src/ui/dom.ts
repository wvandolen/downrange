// Small helpers for building the interface without a framework.
export type Kid = Node | string | number | null | undefined | false | Kid[];
type Props = Record<string, any>;
const put = (e: Element, k: Kid) => { if (Array.isArray(k)) k.forEach(x => put(e, x)); else if (k != null && k !== false) e.append(k instanceof Node ? k : String(k)); };
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, p: Props | null = null, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (p) for (const [k, v] of Object.entries(p)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style' && typeof v === 'object') for (const s in v) s.startsWith('--') ? e.style.setProperty(s, v[s]) : ((e.style as any)[s] = v[s]); else if (k in e && k !== 'list' && typeof v !== 'string') (e as any)[k] = v; else e.setAttribute(k, v === true ? '' : v); } kids.forEach(k => put(e, k)); return e;
}
export function s(tag: string, p: Props | null = null, ...kids: Kid[]): SVGElement { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); if (p) for (const [k, v] of Object.entries(p)) if (v != null && v !== false) e.setAttribute(k, String(v)); kids.forEach(k => put(e, k)); return e; }
/** Writes text only when it changed, so a busy panel does not make the browser lay out the page 60 times a second. */
export const txt = (e: Node, v: string) => { if (e.textContent !== v) e.textContent = v; };
export const swap = (e: Element, ...kids: Kid[]) => { e.replaceChildren(); kids.forEach(k => put(e, k)); };
const P: Record<string, string> = {
  look: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm0 2.400v13.200a6.600 6.600 0 0 0 0-13.200z', cam: 'M3.500 7.500h4.200L9.200 5h5.600l1.500 2.500h4.200v11.500h-17zM12 9.200a3.700 3.700 0 1 0 0 7.400 3.700 3.700 0 0 0 0-7.400zm0 2a1.700 1.700 0 1 1 0 3.400 1.700 1.700 0 0 1 0-3.400z',
  play: 'M6 3.5v17l14-8.5z', pause: 'M6 4h4.2v16H6zM13.8 4H18v16h-4.2z', next: 'M4 4.5v15l10.5-7.5zM16 4.5h3.4v15H16z', prev: 'M20 4.5v15L9.5 12zM4.6 4.5H8v15H4.6z', close: 'M5.4 3.6 12 10.2l6.6-6.6 1.8 1.8-6.6 6.6 6.6 6.6-1.8 1.8-6.6-6.6-6.6 6.6-1.8-1.8 6.6-6.6-6.6-6.6z',
  sound: 'M4 9v6h4l6 5V4L8 9zM16 8.2c1.3 1 2 2.3 2 3.8s-.7 2.800-2 3.800zM17.600 4.800C20 6.500 21.300 9 21.300 12s-1.300 5.500-3.700 7.200l-1-1.500c1.900-1.400 2.900-3.300 2.900-5.700s-1-4.300-2.900-5.700z', mute: 'M4 9v6h4l6 5V4L8 9zM16.300 9.300l1.100-1.100 1.900 1.900 1.900-1.900 1.100 1.100-1.900 1.900 1.900 1.900-1.100 1.100-1.900-1.900-1.900 1.900-1.100-1.100 1.900-1.900z', hide: 'M3 3h7v2.400H5.400V10H3zM14 3h7v7h-2.400V5.400H14zM3 14h2.400v4.600H10V21H3zM18.600 14H21v7h-7v-2.400h4.600z', back: 'M10.500 4.500 12.300 6.300 7.900 10.700H21v2.600H7.900l4.400 4.400-1.800 1.800L3 12z', cog: 'M4 6.200h9.200v2H4zM17.500 6.200H20v2h-2.500zM13.800 4.200h3v6h-3zM4 15.800h2.500v2H4zM10.800 15.800H20v2h-9.200zM7.200 13.800h3v6h-3z', minus: 'M4 10.700h16v2.600H4z', plus: 'M10.700 4h2.600v6.700H20v2.600h-6.700V20h-2.600v-6.700H4v-2.600h6.700z', search: 'M10.500 3.500a7 7 0 0 1 5.600 11.200l4.700 4.700-1.700 1.700-4.700-4.700a7 7 0 1 1-3.900-12.900zm0 2.400a4.600 4.600 0 1 0 0 9.200 4.600 4.600 0 0 0 0-9.200z', dial: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm0 2.400a6.600 6.600 0 1 0 0 13.200 6.600 6.600 0 0 0 0-13.200zM11 7.500h2l-.3 5.500h-1.400z',
};
export const icon = (k: keyof typeof P | string, size = 20) => s('svg', { viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': 'true', fill: 'currentColor' }, s('path', { d: P[k], 'fill-rule': 'evenodd' }));
export const n0 = (x: number) => Math.round(x).toLocaleString('en-US');
export const fx = (x: number, d: number) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
/** Three significant figures or so, for readouts that run from tenths to thousands. */
export const sig = (x: number) => { const a = Math.abs(x); return a >= 100 ? n0(x) : a >= 10 ? fx(x, 1) : fx(x, 2); };
export const clock = (t: number, sign = true) => { const a = Math.floor(Math.abs(t < 0 ? Math.ceil(-t) : t)), H = Math.floor(a / 3600), m = Math.floor(a / 60) % 60, q = a % 60, z = (v: number) => String(v).padStart(2, '0'); return (sign ? (t < 0 ? 'T−' : 'T+') : '') + `${z(H)}:${z(m)}:${z(q)}`; };
export const short = (t: number) => { const a = Math.max(0, Math.round(t)), H = Math.floor(a / 3600), m = Math.floor(a / 60) % 60, q = String(a % 60).padStart(2, '0'); return H ? `${H}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}`; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dateUTC = (u: number, year = true) => { const d = new Date(u * 1000); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}${year ? ' ' + d.getUTCFullYear() : ''}`; };
export const timeUTC = (u: number) => { const d = new Date(u * 1000); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
export const dateHere = (u: number, year = false) => { const d = new Date(u * 1000); return `${d.getDate()} ${MON[d.getMonth()]}${year ? ' ' + d.getFullYear() : ''}`; };
export const timeHere = (u: number) => { const d = new Date(u * 1000); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
/** True when the device asks for less motion. */
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/** Starts a CSS animation over again. */
export const again = (e: HTMLElement, c: string) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
/** Same test as the stacked layout in style.css. */
export const PHONE = '(max-width:980px) and (min-height:561px),(max-aspect-ratio:1/1)';
