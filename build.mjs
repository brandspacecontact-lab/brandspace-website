// Cloudflare Pages runs this: make the pages, then put public/ into dist/. No packages needed.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { generate } from './src/generate.mjs';
const at = p => fileURLToPath(new URL(p, import.meta.url));
console.log(`${generate().length} pages`);
mkdirSync(at('./dist'), { recursive: true });
for (const f of readdirSync(at('./dist'))) rmSync(at('./dist/') + f, { recursive: true, force: true });
cpSync(at('./public'), at('./dist'), { recursive: true });
// every script file carries the version in its address, so browsers may keep it for a year and still get a new one at once
const v = /main\.js\?v=(\w+)/.exec(readFileSync(at('./dist/index.html'), 'utf8'))[1];
for (const f of readdirSync(at('./dist/js')).filter(f => f.endsWith('.js'))) { const p = at('./dist/js/' + f); writeFileSync(p, readFileSync(p, 'utf8').replace(/((?:from\s*|import\()['"]\.\/[\w-]+\.js)(['"])/g, `$1?v=${v}$2`)); }
