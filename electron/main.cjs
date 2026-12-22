// Desktop shell. Serves the built app over its own scheme so that fetch, modules and textures behave as they do on the web.
const { app, BrowserWindow, Menu, protocol, shell } = require('electron');
const path = require('node:path'); const fs = require('node:fs/promises');
const ROOT = path.join(__dirname, '..', 'dist');
protocol.registerSchemesAsPrivileged([{ scheme: 'downrange', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
app.commandLine.appendSwitch('force_high_performance_gpu');
if (!app.requestSingleInstanceLock()) app.quit();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
let win;
function open() {
  win = new BrowserWindow({ width: 1440, height: 900, minWidth: 380, minHeight: 560, backgroundColor: '#000000', title: 'Downrange', autoHideMenuBar: true, webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.loadURL('downrange://app/index.html');
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('downrange://app/')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && (i.key === 'F11' || (i.key.toLowerCase() === 'f' && (i.control || i.meta) && i.shift))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  protocol.handle('downrange', async req => {
    const p = decodeURIComponent(new URL(req.url).pathname), file = path.normalize(path.join(ROOT, p === '/' ? 'index.html' : p));
    if (!file.startsWith(ROOT + path.sep)) return new Response('Not found', { status: 404 });
    try { return new Response(await fs.readFile(file), { headers: { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' } }); } catch { return new Response('Not found', { status: 404 }); }
  });
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null); open(); app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) open(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
