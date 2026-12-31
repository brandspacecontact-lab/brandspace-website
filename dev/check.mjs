// Quick check of every finished page: titles, descriptions, headings, links, pictures, schema, scripts. Run: node dev/check.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const D = fileURLToPath(new URL('../dist/', import.meta.url)), files = fs.readdirSync(D, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.html')), bad = [], say = (f, t) => bad.push(`${f}: ${t}`), titles = new Map(), descs = new Map(), linked = new Set();
const sitemap = fs.readFileSync(D + 'sitemap.xml', 'utf8'), plain = s => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<template[\s\S]*?<\/template>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
for (const f of files) {
  const t = fs.readFileSync(D + f, 'utf8'), app = /^(portal|admin)\//.test(f), none = /name="robots" content="noindex/.test(t), url = '/' + f.replace(/index\.html$/, ''), g = r => (r.exec(t)?.[1] || '').replaceAll('&amp;', '&').replaceAll('&#39;', "'");
  if (/<script(?![^>]*(src=|application\/ld\+json|speculationrules))/.test(t)) say(f, 'script inside the page'); if (/ScrollTrigger|SplitText/.test(t)) say(f, 'scroll script'); if (/<style/.test(t)) say(f, 'style block inside the page');
  for (const [, a] of t.matchAll(/(?:src|href)="(\/[^"#?]*)/g)) { if (a.startsWith('/api/')) continue; linked.add(a); const p = a.endsWith('/') ? a + 'index.html' : a; if (!fs.existsSync(D + p.slice(1))) say(f, 'broken: ' + a); }
  for (const [, l] of t.matchAll(/srcset="([^"]+)"/g)) for (const x of l.split(',')) { const p = x.trim().split(' ')[0]; if (!fs.existsSync(D + p.slice(1))) say(f, 'missing picture ' + p); }
  for (const [, u, id] of t.matchAll(/href="(\/[^"#]*)#([\w-]+)"/g)) { const q = fs.readFileSync(D + u.slice(1) + 'index.html', 'utf8'); if (!q.includes(`id="${id}"`)) say(f, `no place #${id} on ${u}`); }
  if (app) continue; const title = g(/<title>([^<]*)/), d = g(/name="description" content="([^"]*)/);
  if (title.length < 20 || title.length > 65) say(f, `title ${title.length} letters`); if (!none && (d.length < 70 || d.length > 165)) say(f, `description ${d.length} letters`);
  if (titles.has(title)) say(f, 'same title as ' + titles.get(title)); titles.set(title, f); if (!none) { if (descs.has(d)) say(f, 'same description as ' + descs.get(d)); descs.set(d, f); }
  if ((t.match(/<h1[ >]/g) || []).length !== 1) say(f, 'not one h1'); let last = 0; for (const [, n] of t.replace(/<template[\s\S]*?<\/template>/g, '').matchAll(/<h([1-6])[ >]/g)) { if (+n > last + 1) say(f, `heading jumps from h${last} to h${n}`); last = +n; }
  for (const [i] of t.matchAll(/<img [^>]*>/g)) if (!/ alt="/.test(i) || !/width="\d+" height="\d+"/.test(i)) say(f, 'picture without alt or size ' + i.slice(0, 90));
  if (!none) { if (g(/rel="canonical" href="([^"]*)/) !== 'https://www.brandspaces.in' + url) say(f, 'canonical'); if (!sitemap.includes(`<loc>https://www.brandspaces.in${url}</loc>`)) say(f, 'not in the sitemap'); const o = g(/og:image" content="https:\/\/www\.brandspaces\.in(\/[^"]*)/); if (!o || !fs.existsSync(D + o.slice(1))) say(f, 'no share picture ' + o); }
  for (const [, j] of t.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(j); } catch { say(f, 'schema cannot be read'); }
  const w = plain(t); if (/undefined|\bNaN\b|\[object|null</.test(w)) say(f, 'odd word: ' + /.{20}(undefined|NaN|\[object).{10}/.exec(w)?.[0]); if (/lotus/i.test(t)) say(f, 'names another client'); if (/—|–/.test(w)) say(f, 'long dash: ' + /.{25}[—–].{15}/.exec(w)[0]);
  if (w.length < 900 && !none) say(f, 'very short page');
}
for (const [, u] of sitemap.matchAll(/<loc>https:\/\/www\.brandspaces\.in([^<]*)/g)) if (u !== '/' && !linked.has(u)) say(u, 'no page links here');
console.log(bad.length ? bad.join('\n') : `All good: ${files.length} pages`); process.exitCode = bad.length ? 1 : 0;
