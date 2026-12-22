// Makes the zip for the releases page: a folder that runs on any computer by opening index.html. No server, no installing, no internet.
// A page opened from a folder may not fetch files or load modules, so the app becomes one plain script and every picture, sound and list is wrapped in a small script of its own.
import { build } from 'vite'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'release', 'folder'), top = path.join(out, 'Downrange'), files = path.join(top, 'files'), pub = path.join(root, 'public'), pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(files, { recursive: true });
await build({ root, base: './', logLevel: 'error', publicDir: false, configFile: false, define: { 'process.env.NODE_ENV': '"production"' }, build: { target: 'es2022', outDir: files, emptyOutDir: false, copyPublicDir: false, cssCodeSplit: false, minify: true, lib: { entry: path.join(root, 'src/main.ts'), formats: ['iife'], name: 'Downrange', fileName: () => 'app.js', cssFileName: 'app' } } });
// letters go inside the style sheet
{ const f = path.join(files, 'app.css'); let n = 0; const css = fs.readFileSync(f, 'utf8').replace(/url\((["']?)\.?\/?fonts\/([\w.-]+)\1\)/g, (_, q, name) => { n++; return `url(data:font/woff2;base64,${fs.readFileSync(path.join(pub, 'fonts', name)).toString('base64')})`; }); if (!n || /url\(["']?\.?\/?fonts/.test(css)) throw new Error('fonts were not packed'); fs.writeFileSync(f, css); }
// everything else, one script each
const box = {}, walk = d => fs.readdirSync(path.join(pub, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + e.name + '/') : [d + e.name]); for (const k of walk('')) { if (/^fonts\/|^icon|\.DS_Store/.test(k)) continue; const f = path.join(files, k + '.js'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `(window.__shelf=window.__shelf||{})[${JSON.stringify(k)}]="${fs.readFileSync(path.join(pub, k)).toString('base64')}";`); box[k] = 'files/' + k + '.js'; }
fs.copyFileSync(path.join(pub, 'icon.svg'), path.join(files, 'icon.svg')); for (const [a, b] of [['LICENSE', 'LICENSE.txt'], ['CREDITS.md', 'CREDITS.txt'], ['public/fonts/OFL.txt', 'FONT-LICENSE.txt']]) fs.copyFileSync(path.join(root, a), path.join(files, b));
const head = fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/<meta name="description"[^>]*>/)[0];
fs.writeFileSync(path.join(top, 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Downrange</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=overlays-content">
<meta name="theme-color" content="#000000">
${head}
<link rel="icon" type="image/svg+xml" href="files/icon.svg">
<link rel="stylesheet" href="files/app.css">
<script>window.__box=${JSON.stringify(box)};</script>
<script defer src="files/app.js" onerror="document.body.innerHTML='&lt;p style=&quot;font:18px/1.5 sans-serif;max-width:32em;margin:15vh auto;padding:0 20px&quot;>The files folder is missing. Extract the whole zip first, then open index.html from the extracted folder.&lt;/p>'"></script>
</head>
<body>
<noscript>Downrange needs JavaScript and WebGL 2.</noscript>
</body>
</html>
`);
fs.writeFileSync(path.join(top, 'README.txt'), `DOWNRANGE ${pkg.version}

1. Extract the whole zip. Opening it without extracting does not work.
2. Open the Downrange folder and double-click index.html.

It runs in the browser you already have, on Windows, macOS and Linux:
Chrome, Edge, Firefox or Safari, any version from the last three years.
Nothing is installed and no internet is needed. With internet, the
departures board also asks for the latest launch dates.

If the picture stays black or it says WebGL 2 is missing, turn on
"hardware acceleration" (or "graphics acceleration") in the settings of
the browser and start it again.

If the wrong program opens, right-click index.html, choose Open with,
and pick a browser.

Phones cannot open a folder like this one. Put the folder on any web
host, or run a small server in it on your computer and visit that from
the phone. With Python installed:

    python3 -m http.server 8000

then open http://the-address-of-the-computer:8000 on the phone.

Source code, licence and credits: files/LICENSE.txt, files/CREDITS.txt
and https://github.com/wvandolen/downrange
`.replace(/\n/g, '\r\n'));
// ---- the zip itself
const name = `Downrange-${pkg.version}-any-computer.zip`, zip = path.join(root, 'release', name), parts = [], dir = []; let at = 0; const put = b => { parts.push(b); at += b.length; }, when = new Date(), dos = (when.getHours() << 11 | when.getMinutes() << 5 | when.getSeconds() >> 1) >>> 0, day = ((when.getFullYear() - 1980) << 9 | (when.getMonth() + 1) << 5 | when.getDate()) >>> 0;
const every = d => fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => +a.isDirectory() - +b.isDirectory() || (a.name < b.name ? -1 : 1)).flatMap(e => e.isDirectory() ? every(path.join(d, e.name)) : [path.join(d, e.name)]); for (const f of every(top)) {
  const n = Buffer.from(path.relative(out, f).split(path.sep).join('/')), raw = fs.readFileSync(f), z = zlib.deflateRawSync(raw, { level: 9 }), crc = zlib.crc32(raw), h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(dos, 10); h.writeUInt16LE(day, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
  const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(0x0314, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE((0o100644 << 16) >>> 0, 38); c.writeUInt32LE(at, 42); dir.push(c, n); put(h); put(n); put(z); }
{ const s = at, n = dir.length / 2; for (const b of dir) put(b); const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(n, 8); e.writeUInt16LE(n, 10); e.writeUInt32LE(at - s, 12); e.writeUInt32LE(s, 16); put(e); } fs.writeFileSync(zip, Buffer.concat(parts)); console.log(`${path.relative(root, zip)}  ${(at / 1e6).toFixed(1)} MB, ${dir.length / 2} files`);
