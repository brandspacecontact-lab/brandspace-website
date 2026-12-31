// Copies Meera's words into the site. Run after the words change: node dev/content.mjs
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const from = fileURLToPath(new URL('../../../meera/website/', import.meta.url)), to = fileURLToPath(new URL('../src/content/', import.meta.url));
for (const d of ['services', 'industries', 'pages', 'blog']) { fs.mkdirSync(to + d, { recursive: true }); for (const f of fs.readdirSync(from + d)) if (f.endsWith('.json')) { const j = JSON.parse(fs.readFileSync(from + d + '/' + f, 'utf8')); fs.writeFileSync(to + d + '/' + f, JSON.stringify(j, null, 1)); } }
console.log('words copied');
