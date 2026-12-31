// The pictures of the home page: each monument as the site itself shows it, sky and all.
//   node shoot-hero.mjs [id ...]        writes assets/hero/<id>.webp
import { openPage } from './lib/browser.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/hero');
const HOUR = { 'adiyogi': 8.4, 'mumbai-airport-t2': 8.6, 'la-martiniere-lucknow': 8.7, 'chittorgarh-fort': 15.8, 'kumbhalgarh-fort': 8.6, 'konark-sun-temple': 7.4, 'taj-mahal': 8, 'red-fort': 16, 'meenakshi-temple': 9.3, 'victoria-memorial': 16.5, 'vittala-temple-hampi': 8.2, 'virupaksha-temple-hampi': 8.6, 'lepakshi-temple': 8.8, 'pattadakal-temples': 8.6, 'lingaraja-temple': 7.9, 'trimbakeshwar-temple': 8, 'kashi-vishwanath-temple': 8.2, 'dwarkadhish-temple': 15.6, 'bhimashankar-temple': 8.4, 'nageshwar-temple': 9.2, 'gateway-of-india': 16.3, 'india-gate': 16.4, 'charminar': 9, 'sanchi-stupa': 8.6, 'ram-mandir': 8.8 };
const p = await openPage({ gl: true });
const all = await p.run(`return (await import('/js/data.js')).MONUMENTS.map((m) => m.id);`), ids = process.argv.slice(2).length ? process.argv.slice(2) : all;
fs.mkdirSync(out, { recursive: true });
for (const id of ids) {
  const q = await p.newPage({ viewport: { width: 1440, height: 900 } });
  await q.goto(`${p.origin}/index.html?detail=high#${id}`);
  await q.waitForFunction(() => document.getElementById('status').hidden, null, { timeout: 300000 });
  await q.addStyleTag({ content: '.chrome, .labels { display: none !important }' });
  await q.evaluate((h) => { document.getElementById('rotate').click(); if (h) window.setHour(h); }, HOUR[id]);
  await q.waitForFunction(() => window.skyReady(), null, { timeout: 120000 });
  await q.waitForTimeout(1500);
  const tmp = `${out}/${id}.png`;
  await q.screenshot({ path: tmp, timeout: 120000 });
  execFileSync('python3', ['-c', `from PIL import Image; import sys; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[1][:-3] + 'webp', quality=82, method=6)`, tmp]);
  fs.unlinkSync(tmp);
  console.log(id);
  await q.close();
}
await p.close();
