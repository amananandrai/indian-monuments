// Checks the list of monuments: the site loads each builder from js/data.js, and each monument has
// a builder (js/monuments/<id>.js) and a detail file (js/details/<id>.js) named after its id.
//   node check-registry.mjs
// Runs in Node, without a browser. Exits 1 if a file is missing, is not named after its monument,
// does not export the function js/data.js names, or belongs to no monument.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const data = read('js/data.js');

const entries = [...data.matchAll(/^\s*\{ id: '([^']+)'([^\n]*)/gm)].map(([, id, rest]) => {
  const m = rest.match(/load: \(\) => import\('\.\/monuments\/([^']+)\.js'\), fn: '(\w+)'/);
  return { id, file: m && m[1], fn: m && m[2] };
});

const problems = [], seen = new Set();
for (const { id, file, fn } of entries) {
  if (seen.has(id)) problems.push(`${id}: listed twice in js/data.js`);
  seen.add(id);
  if (!file) { problems.push(`${id}: no load/fn in js/data.js`); continue; }
  if (file !== id) problems.push(`${id}: its builder is js/monuments/${file}.js, not named after the id`);
  for (const dir of ['monuments', 'details']) if (!fs.existsSync(path.join(root, 'js', dir, `${file}.js`))) problems.push(`${id}: js/${dir}/${file}.js is missing`);
  if (fs.existsSync(path.join(root, 'js/monuments', `${file}.js`)) && !new RegExp(`export (async )?function ${fn}\\b`).test(read(`js/monuments/${file}.js`))) problems.push(`${id}: js/monuments/${file}.js does not export ${fn}`);
}
const files = new Set(entries.map((e) => e.file));
for (const dir of ['monuments', 'details']) {
  for (const f of fs.readdirSync(path.join(root, 'js', dir))) {
    if (f.endsWith('.js') && !files.has(f.slice(0, -3))) problems.push(`js/${dir}/${f} belongs to no monument in js/data.js`);
  }
}

console.log(`${entries.length} monuments in js/data.js.`);
if (problems.length) {
  for (const p of problems) console.log(`  ${p}`);
  process.exit(1);
}
console.log('Every monument has its files.');
