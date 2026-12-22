// node tools/shot.mjs out.png "query" [w h]  -- several "out|query" pairs may be given
import { createRequire } from 'module'; const require = createRequire('/opt/npm-tools/node_modules/'); const { chromium } = require('playwright');
const page0 = process.env.PAGE || 'lab.html'; const jobs = process.argv.slice(2).map(a => { const i = a.indexOf('|'); return [a.slice(0, i), a.slice(i + 1)]; });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-background-networking', '--proxy-bypass-list=*', '--no-proxy-server'] });
for (const [out, q] of jobs) { const u = new URLSearchParams(q), w = +(u.get('w') || 960), h = +(u.get('h') || 540); const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('console', m => { if (/error|warn/i.test(m.type())) console.log('  [' + m.type() + ']', m.text().slice(0, 1500)); }); p.on('pageerror', e => console.log('  [pageerror]', e.message));
  await p.goto(`http://localhost:5199/${page0}?${q}`); try { await p.waitForFunction('window.ready===1||document.title.startsWith("error")', null, { timeout: 240000 }); } catch (e) { console.log('timeout'); }
  console.log(out, await p.title()); await p.waitForTimeout(150); await p.screenshot({ path: out, timeout: 120000 }); await p.close(); }
await b.close();
