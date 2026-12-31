// Small helpers for the page templates. Node only, no packages.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const ROOT = fileURLToPath(new URL('..', import.meta.url)), PUB = path.join(ROOT, 'public');
export const HOST = 'https://www.brandspaces.in';
export const TEL = '+919454509113', TEL_T = '+91 94545 09113';
export const wa = (t = 'Hello Brandspace, I would like to talk about my business.') => `https://wa.me/${TEL.slice(1)}?text=${encodeURIComponent(t)}`;
export const ADDRESS = '1st Floor, Abha Building, Valipeer Rd, above Kotak Bank ATM, opp. Railway Stn, Bhanu Sagar Talkies, Bhanunagar, Kalyan (West), Bhoiwada, Kalyan, Maharashtra 421301';
export const MAP = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Abha Building, Valipeer Road, Kalyan West, Maharashtra 421301');
export const INSTA = 'https://www.instagram.com/brandspaces.in/';
export const HOURS = 'Monday to Saturday, 10 am to 8 pm. Sunday closed.';
export const ENTITY = 'Brandspace is a marketing agency in Kalyan, Maharashtra, India, that provides websites, SEO, social media, ads, branding, AI automation and AI search visibility for businesses in Kalyan, across India and worldwide.';
export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tie = s => s.replaceAll(TEL_T, `<span class="nb">${TEL_T}</span>`).replace(/\bGoogle (Ads|Maps)\b/g, 'Google&nbsp;$1').replace(/\b(10) (am)\b/g, '$1&nbsp;$2').replace(/\b(8) (pm)\b/g, '$1&nbsp;$2');
export const text = s => tie(esc(s));
export const rich = s => tie(esc(s).replace(/\[([^\]]+)\]\((\/[^)\s]*|https:\/\/[^)\s]+|tel:[^)\s]+)\)|(https:\/\/[^\s<)]+[^\s<).,;])/g, (_, t, h, bare) => bare ? `<a href="${bare}" rel="noopener">${bare}</a>` : `<a href="${h}"${h.startsWith('http') ? ' rel="noopener"' : ''}>${t}</a>`));
export const paras = p => [p].flat().filter(Boolean).map(t => `<p>${rich(t)}</p>`).join('');
export const load = (dir, name) => { const f = path.join(ROOT, 'src', 'content', dir, name + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
export const names = dir => { const d = path.join(ROOT, 'src', 'content', dir); return fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)) : []; };
export const has = f => fs.existsSync(path.join(PUB, f));
// picture in AVIF with WebP behind it. sizes are the widths that exist: /img/<name>-<w>.avif
export function pic(name, w, h, alt, { widths = [800, 1400], sizes = '100vw', eager = false, cls = '', style = '' } = {}) {
  const set = x => widths.map(n => `/img/${name}-${n}.${x} ${n}w`).join(', ');
  return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><img src="/img/${name}-${widths[0]}.webp" srcset="${set('webp')}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''}${style ? ` style="${style}"` : ''}${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}></picture>`;
}
const svg = (p, v = 24) => `<svg viewBox="0 0 ${v} ${v}" aria-hidden="true">${p}</svg>`;
export const I = {
  wa: svg('<path fill="currentColor" d="M12 2a9.9 9.9 0 0 0-8.5 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm0 18.1c-1.5 0-2.9-.4-4.1-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.1 8.1 0 1 1 12 20.1Zm4.6-6c-.3-.1-1.5-.8-1.7-.8-.2-.1-.4-.1-.6.1l-.7 1c-.2.2-.3.2-.6.1-.7-.3-2-.8-3.3-2.6-.2-.3-.2-.5 0-.7l.5-.6.3-.5v-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-1 .9-1 2.3s1 2.7 1.1 2.9c.2.2 2 3.1 4.9 4.3 2.9 1.1 2.9.7 3.4.7.5 0 1.6-.7 1.9-1.3.2-.7.2-1.2.1-1.3l-.7-.4Z"/>'),
  tel: svg('<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M5 3.5h3.2l1.7 4.3-2.2 1.7a13 13 0 0 0 6.8 6.8l1.7-2.2 4.3 1.7V19a2 2 0 0 1-2.2 2C10.5 20.3 3.7 13.5 3 5.7A2 2 0 0 1 5 3.5Z"/>'),
  menu: svg('<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M4 9h16M4 15h16"/>'),
  close: svg('<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M6 6l12 12M18 6 6 18"/>'),
  tick: svg('<path d="M3.5 8.5l3 3 6-7"/>', 16),
  find: svg('<g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></g>'),
  heart: svg('<path fill="currentColor" d="M12 21C5 15.5 2.5 12 2.5 8.3A5 5 0 0 1 12 6a5 5 0 0 1 9.5 2.3C21.5 12 19 15.5 12 21Z"/>'),
  spark: svg('<path fill="currentColor" d="M12 1.5c.9 6.6 3 9.5 10.5 10.5C15 13 12.9 15.9 12 22.5 11.1 15.9 9 13 1.5 12 9 11 11.1 8.1 12 1.5Z"/>'),
};
export const tick = `<span class="tick">${I.tick}</span>`;
