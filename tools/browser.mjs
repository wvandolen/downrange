// Starts Chrome for the tools in this folder. They need an installed Chrome and `npm i --no-save playwright-core`.
import { createRequire } from 'module'; import fs from 'fs';
function load() { for (const from of [import.meta.url, '/opt/npm-tools/node_modules/']) for (const name of ['playwright-core', 'playwright']) try { return createRequire(from)(name); } catch { /* try the next place */ } console.error('Run "npm i --no-save playwright-core" first.'); process.exit(1); }
/** Without a graphics card the pictures are worked out on the processor: slow, but the same. */
const soft = process.platform === 'linux' && !fs.existsSync('/dev/dri') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--no-proxy-server'] : [];
export const launch = () => { const exe = '/usr/bin/google-chrome'; return load().chromium.launch({ ...(fs.existsSync(exe) ? { executablePath: exe } : { channel: 'chrome' }), args: soft }); };
