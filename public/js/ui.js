// Shared by the client portal and the admin portal. Text from the server is always put in as text, never as code.
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
function fill(e, p, kids) {
  for (const [k, v] of Object.entries(p || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') for (const [a, b] of Object.entries(v)) e.style.setProperty(a, b); else if (k === 'data') Object.assign(e.dataset, v); else if (k === 'value') e.value = v; else e.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : v); }
  e.append(...kids.flat(9).filter(x => x != null && x !== false && x !== '')); return e;
}
export const put = (e, ...k) => e.replaceChildren(...k.flat(9).filter(x => x != null && x !== false));
export const h = (t, p, ...k) => fill(document.createElement(t), p, k), sv = (t, p, ...k) => fill(document.createElementNS(NS, t), p, k);
const P = { tick: 'M3.5 8.5l3 3 6-7', left: 'M10 3 5 8l5 5', right: 'M6 3l5 5-5 5', plus: 'M8 3v10M3 8h10', x: 'M4 4l8 8M12 4l-8 8', out: 'M6 3H3v10h3M7 8h6M10.5 5l3 3-3 3', today: 'M3 4h10v9H3zM3 7h10M6 2v3M10 2v3', home: 'M3 7.5 8 3l5 4.5V13H3z', list: 'M3 4h10M3 8h10M3 12h6', chart: 'M3 13V8M8 13V3M13 13V6', link: 'M6 10l5-5M7 4h5v5', pen: 'M3 13l1-3 7-7 2 2-7 7zM3 13', people: 'M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM3 13c.5-3 9.5-3 10 0' };
export const icon = n => sv('svg', { viewBox: '0 0 16 16', class: 'ic', 'aria-hidden': 'true' }, sv('path', { d: P[n], fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
export const tickMark = (st, fresh) => h('span', { cls: `tk ${st}${fresh ? ' fresh' : ''}`, 'aria-hidden': 'true' }, st === 'done' ? icon('tick') : null);
export const STATE = { planned: 'Planned', doing: 'Being done now', done: 'Done', moved: 'Moved' };

/* the server */
export async function api(path, data) {
  let r; try { r = await fetch('/api/' + path, data ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-brandspace': '1' }, body: JSON.stringify(data) } : {}); } catch { throw Object.assign(new Error('No internet right now. Please try again.'), { status: 0 }); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong. Please try again.'), { status: r.status }); return j;
}
let box; export function toast(t, bad) { box ||= document.body.appendChild(h('div', { cls: 'toasts', role: 'status', 'aria-live': 'polite' })); const e = h('div', { cls: 'toast' + (bad ? ' bad' : '') }, bad ? null : tickMark('done', true), h('span', {}, t)); box.append(e); setTimeout(() => { e.classList.add('off'); setTimeout(() => e.remove(), 300); }, bad ? 6000 : 3600); }
let wt; export const wait = on => { clearTimeout(wt); const w = $('#wait'); if (on) wt = setTimeout(() => w.classList.add('on'), 300); else w.classList.remove('on'); };
export async function busy(btn, job) { if (btn.disabled) return; btn.disabled = true; btn.setAttribute('aria-busy', 'true'); try { return await job(); } catch (e) { toast(e.message, true); } finally { btn.disabled = false; btn.removeAttribute('aria-busy'); } }

/* days (all dates are days in India, written as 2026-12-31) */
const D = s => new Date(s + 'T00:00:00Z'), f = o => { const x = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o }); return s => x.format(D(s)); };
export const add = (s, n) => new Date(+D(s) + n * 864e5).toISOString().slice(0, 10), wd = s => (D(s).getUTCDay() + 6) % 7, gap = (a, b) => Math.round((D(b) - D(a)) / 864e5);
export const long = f({ weekday: 'long', day: 'numeric', month: 'long' }), short = f({ day: 'numeric', month: 'short' }), week = f({ weekday: 'short' }), weekL = f({ weekday: 'long' }), num = f({ day: 'numeric' }), full = f({ day: 'numeric', month: 'long', year: 'numeric' });
export const monthName = m => f({ month: 'long', year: 'numeric' })(m + '-01'), monthAdd = (m, n) => { const x = D(m + '-01'); x.setUTCMonth(x.getUTCMonth() + n); return x.toISOString().slice(0, 7); };
export const clock = t => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).format(t).replace(/\u202f/g, ' ');
export const when = (t, today) => { const d = new Date(+t + 198e5).toISOString().slice(0, 10), n = gap(d, today); return n <= 0 ? 'today, ' + clock(t) : n === 1 ? 'yesterday, ' + clock(t) : n < 7 ? weekL(d) : full(d); };
export const nice = (v, most = 1) => v == null ? '–' : Math.abs(v) >= 1e7 ? (v / 1e7).toFixed(1).replace('.0', '') + ' crore' : Math.abs(v) >= 1e5 ? (v / 1e5).toFixed(1).replace('.0', '') + ' lakh' : new Intl.NumberFormat('en-IN', { maximumFractionDigits: Number.isInteger(v) ? 0 : most }).format(v);

/* a line chart: one line, its earlier period in grey, a reading line under the finger and a table */
export function chart({ now, before = [], from, days, label, down = false, unit = '' }) {
  const wrap = h('div', { cls: 'chart' }), at = new Map(now), old = new Map(before), xs = Array.from({ length: days }, (_, i) => add(from, i)), tip = h('div', { cls: 'tip', hidden: true });
  const vals = [...now, ...before].map(p => p[1]), hi = Math.max(...vals), lo = Math.min(...vals), flat = down || lo > hi * .6, step = (r => { const p = 10 ** Math.floor(Math.log10(r)); return [1, 2, 5, 10].find(k => k * p >= r) * p; })(Math.max((hi - (flat ? lo : 0)) / 3, down || hi < 6 ? .5 : 1)), a = flat ? Math.max(0, Math.floor(lo / step) * step) : 0, b = Math.max(a + step, Math.ceil(hi / step) * step);
  let W = 0, hot = -1, first = true;
  function draw(w) {
    if (!w || w === W) return; W = w; const H = w < 520 ? 220 : 300, L = 8 + Math.max(...[a, b].map(v => nice(v).length)) * 8, R = 14, T = 14, B = 30, X = i => L + (w - L - R) * (days < 2 ? .5 : i / (days - 1)), Y = v => { const t = (v - a) / (b - a || 1); return T + (H - T - B) * (down ? t : 1 - t); };
    const path = m => xs.map((d, i) => m.has(d) ? [X(i), Y(m.get(d))] : null).filter(Boolean).map((p, i) => (i ? 'L' : 'M') + p.map(v => v.toFixed(1))).join(''), shift = new Map([...old].map(([d, v]) => [add(d, days), v])), line = path(at), pts = xs.map((d, i) => at.has(d) ? i : -1).filter(i => i >= 0), base = down ? T : H - B;
    const g = [], id = 'g' + Math.random().toString(36).slice(2, 8); for (let v = a; v <= b + 1e-9; v += step) g.push(sv('line', { x1: L, x2: w - R, y1: Y(v), y2: Y(v), class: 'grid' }), sv('text', { x: L - 8, y: Y(v) + 4, 'text-anchor': 'end' }, nice(Math.round(v * 100) / 100)));
    const every = Math.max(1, Math.ceil(days / Math.max(2, Math.floor((w - L) / 76)))); xs.forEach((d, i) => { if ((days - 1 - i) % every === 0) g.push(sv('text', { x: X(i), y: H - 8, 'text-anchor': i === days - 1 ? 'end' : i ? 'middle' : 'start' }, days <= 7 ? week(d) : short(d))); });
    const cur = sv('g', { class: 'cur', visibility: 'hidden' }, sv('line', { y1: T, y2: H - B }), sv('circle', { r: 5 })), end = pts.at(-1);
    const s = sv('svg', { width: w, height: H, viewBox: `0 0 ${w} ${H}`, tabindex: 0, role: 'img', 'aria-label': `${label}. Use the left and right arrow keys to read each day. A table is below.` }, sv('defs', {}, sv('linearGradient', { id, x1: 0, x2: 0, y1: down ? 1 : 0, y2: down ? 0 : 1 }, sv('stop', { offset: 0, 'stop-color': '#CFC2FF' }), sv('stop', { offset: 1, 'stop-color': '#CFC2FF', 'stop-opacity': 0 }))), g, pts.length > 1 ? sv('path', { d: `${line}L${X(end).toFixed(1)},${base}L${X(pts[0]).toFixed(1)},${base}Z`, fill: `url(#${id})`, class: 'wash' }) : null, before.length > 1 ? sv('path', { d: path(shift), class: 'old' }) : null, sv('path', { d: line, class: 'line' + (first && !calm ? ' go' : ''), pathLength: 1 }), end != null ? sv('circle', { cx: X(end), cy: Y(at.get(xs[end])), r: 5, class: 'end' }) : null, cur);
    const show = i => { hot = i; if (i < 0) { cur.setAttribute('visibility', 'hidden'); tip.hidden = true; return; } const d = xs[i], v = at.get(d), o = old.get(add(d, -days)), x = X(i); cur.setAttribute('visibility', 'visible'); cur.firstChild.setAttribute('x1', x); cur.firstChild.setAttribute('x2', x); const c = cur.lastChild; c.setAttribute('visibility', v == null ? 'hidden' : 'inherit'); if (v != null) { c.setAttribute('cx', x); c.setAttribute('cy', Y(v)); } put(tip, h('span', {}, `${week(d)} ${short(d)}`), h('b', {}, v == null ? 'No number' : nice(v) + unit), o == null ? null : h('span', { cls: 'was' }, `${nice(o)}${unit} on ${short(add(d, -days))}`)); tip.hidden = false; tip.style.left = Math.min(w - tip.offsetWidth - 4, Math.max(4, x - tip.offsetWidth / 2)) + 'px'; };
    s.addEventListener('pointermove', e => show(Math.max(0, Math.min(days - 1, Math.round((e.clientX - s.getBoundingClientRect().left - L) / (w - L - R) * (days - 1)))))); s.addEventListener('pointerleave', () => show(-1)); s.addEventListener('blur', () => show(-1)); s.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); show(Math.max(0, Math.min(days - 1, (hot < 0 ? days - 1 : hot) + (hot < 0 ? 0 : k)))); } });
    wrap.replaceChildren(s, tip); first = false;
  }
  // drawn a frame after it is on the screen (or near it); the width comes from the observer, so no forced layout
  const size = new ResizeObserver(([e]) => draw(Math.round(e.contentRect.width))), near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return void (first = false); near.disconnect(); size.observe(wrap); }, { rootMargin: '200px' });
  near.observe(wrap);
  const key = h('p', { cls: 'key' }, h('span', {}, h('i', { cls: 'k1' }), `Last ${days} days`), before.length > 1 ? h('span', {}, h('i', { cls: 'k2' }), `The ${days} days before`) : null);
  const table = h('details', { cls: 'tab' }, h('summary', {}, 'See every day in a table')); table.addEventListener('toggle', () => { if (table.open && !table.querySelector('table')) table.append(h('div', { cls: 'scroll', tabindex: 0 }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Day'), h('th', {}, label), before.length ? h('th', {}, `${days} days earlier`) : null)), h('tbody', {}, [...xs].reverse().map(d => h('tr', {}, h('td', {}, long(d)), h('td', {}, nice(at.get(d))), before.length ? h('td', {}, nice(old.get(add(d, -days)))) : null)))))); });
  return h('div', { cls: 'chart-b' }, key, wrap, table);
}
export const meter = (p, label) => h('div', { cls: 'meter', role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(p), 'aria-label': label }, h('i', { style: { '--p': Math.max(0, Math.min(100, p)) + '%' } }));
export const ring = (v, label, words) => { const c = 2 * Math.PI * 42; return h('div', { cls: 'ring' }, sv('svg', { viewBox: '0 0 100 100', role: 'img', 'aria-label': `${label}: ${v} out of 100` }, sv('circle', { cx: 50, cy: 50, r: 42, class: 'r0' }), sv('circle', { cx: 50, cy: 50, r: 42, class: 'r1', 'stroke-dasharray': c, style: { '--c': c, '--o': c * (1 - v / 100) }, transform: 'rotate(-90 50 50)' }), sv('text', { x: 50, y: 60, 'text-anchor': 'middle' }, String(v))), h('div', {}, h('b', {}, label), h('p', {}, words))); };
export function dialog(title, ...kids) { const d = h('dialog', { cls: 'dlg', 'aria-label': title }, h('div', { cls: 'dlg-h' }, h('h2', {}, title), h('button', { type: 'button', cls: 'round', 'aria-label': 'Close', onclick: () => d.close() }, icon('x'))), ...kids); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); document.body.append(d); d.showModal(); d.querySelector('input:not([type=hidden]):not([type=file]),select,textarea')?.focus(); return d; }
