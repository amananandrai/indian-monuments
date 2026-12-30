// Bakes assets/real/mughal-*.webp: node bake/bake-mughal.mjs (needs python3 with pillow, numpy, scipy).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openPage } from '../lib/browser.mjs';
const out = '/tmp/mughal-bake'; fs.mkdirSync(out, { recursive: true });
const page = await openPage({ gl: true });
const save = (f, url) => fs.writeFileSync(`${out}/${f}.png`, Buffer.from(url.split(',')[1], 'base64'));
const names = await page.run(`return Object.keys((await import('/tools/bake/inlay.js')).BANDS);`);
for (const n of names) save('band-' + n, await page.run(`return (await import('/tools/bake/inlay.js')).band(args.n).toDataURL();`, { n }));
save('spandrel', await page.run(`return (await import('/tools/bake/inlay.js')).spandrel().toDataURL();`));
save('spandrel-white', await page.run(`return (await import('/tools/bake/inlay.js')).spandrel(true).toDataURL();`));
save('inscription', await page.run(`return (await (await import('/tools/bake/inlay.js')).inscription()).toDataURL();`));
fs.writeFileSync(`${out}/bands.json`, JSON.stringify(names));
await page.close();
execFileSync('node', ['bake/bake-reliefs.mjs', out, '/tools/bake/mughal-reliefs.js'], { stdio: 'inherit' });
execFileSync('python3', ['tools/bake/mughal.py', out], { cwd: '..', stdio: 'inherit' });
