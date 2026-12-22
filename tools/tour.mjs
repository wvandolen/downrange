// node tools/tour.mjs WxH[@dpr] "path" name=js[;;js] ...   -- one browser, many photographs, saved to /tmp/<name>.png
import { launch } from './browser.mjs';
const [size, path, ...jobs] = process.argv.slice(2), [wh, dpr = '1'] = size.split('@'), [w, h] = wh.split('x').map(Number);
const b = await launch(); const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +dpr, hasTouch: w < 600, isMobile: w < 600 }), p = await c.newPage();
p.on('console', m => { if (/error|warn/i.test(m.type()) && !/Driver|ERR_|Failed to load resource/.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 900)); }); p.on('pageerror', e => console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')));
await p.goto((process.env.HOST || 'http://localhost:5199/') + path); await p.waitForFunction(`window.__app && !document.getElementById('sign')`, null, { timeout: 240000 }).catch(() => console.log('timeout'));
for (const j of jobs) { const i = j.indexOf('='), name = j.slice(0, i); for (const s of j.slice(i + 1).split(';;').filter(Boolean)) { if (/^\d+$/.test(s)) { await p.waitForTimeout(+s); continue; } const r = await p.evaluate(s).catch(e => 'ERR ' + e.message); if (r != null) console.log(name, '=>', typeof r === 'object' ? JSON.stringify(r).slice(0, 1500) : r); await p.waitForTimeout(250); await p.waitForFunction(`!document.getElementById('sign')`, null, { timeout: 120000 }).catch(() => {}); } await p.waitForTimeout(1800); await p.screenshot({ path: `/tmp/${name}.png`, timeout: 120000 }); }
await b.close();
