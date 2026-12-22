// One door for every file the app reads. On the web and in the desktop app that is `fetch`. In the version that opens straight from a folder the files come packed as text inside scripts, because a page opened that way may not fetch, but may load scripts.
const w = globalThis as any; const coming = new Map<string, Promise<string>>();
/** True in the version that opens from a folder: `__box` then says which script holds which file. */
export const boxed = () => !!w.__box;
const key = (url: string) => url.replace(/^\.?\//, '');
const TYPES: Record<string, string> = { webp: 'image/webp', png: 'image/png', mp3: 'audio/mpeg', json: 'application/json', svg: 'image/svg+xml' }, type = (k: string) => TYPES[k.split('.').pop()!] ?? 'application/octet-stream';
/** Fetches the text of a packed file. The script puts it on the shelf, and it is taken off again at once so that it does not sit in memory twice. */
function pull(k: string): Promise<string> {
  let p = coming.get(k); if (p) return p; p = new Promise<string>((ok, no) => { const s = document.createElement('script'); s.src = w.__box[k]; const end = (f: () => void) => { s.remove(); coming.delete(k); f(); }; s.onload = () => end(() => { const t = w.__shelf?.[k]; if (t == null) no(new Error('empty: ' + k)); else { delete w.__shelf[k]; ok(t); } }); s.onerror = () => end(() => no(new Error('missing: ' + k))); document.head.append(s); }); coming.set(k, p); return p;
}
export async function asset(url: string): Promise<Response> { if (!w.__box) return fetch(url); const k = key(url); if (!w.__box[k]) return new Response(null, { status: 404 }); const s = atob(await pull(k)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Response(a, { headers: { 'content-type': type(k) } }); }
/** An address that an image can be given. Packed files become data addresses, which every browser lets a picture be drawn from. */
export async function assetUrl(url: string): Promise<string> { if (!w.__box) return url; const k = key(url); return w.__box[k] ? `data:${type(k)};base64,${await pull(k)}` : url; }
/** Gives an image its address, at once where that is possible, so that lazy loading keeps working. */
export function show(e: HTMLImageElement, url: string) { if (!w.__box) e.src = url; else void assetUrl(url).then(u => { e.src = u; }).catch(() => {}); return e; }
