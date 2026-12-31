// Small shared tools: answers, errors, checks and encryption. Web standards only.
export class Err extends Error { constructor(status, message) { super(message); this.status = status; } }
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', ...headers } });
export const go = (to, cookies = []) => { const h = new Headers({ location: to, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); cookies.forEach(c => h.append('set-cookie', c)); return new Response(null, { status: 302, headers: h }); };

const te = new TextEncoder(), td = new TextDecoder();
export const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const random = (n = 32) => b64u(crypto.getRandomValues(new Uint8Array(n)));
export const sha = async s => b64u(await crypto.subtle.digest('SHA-256', te.encode(s)));
export async function same(a, b) { // compares without telling how much was right
  const [x, y] = await Promise.all([a, b].map(v => crypto.subtle.digest('SHA-256', te.encode(String(v ?? '')))));
  const p = new Uint8Array(x), q = new Uint8Array(y); let d = 0; for (let i = 0; i < p.length; i++) d |= p[i] ^ q[i]; return d === 0;
}
const key = async env => { if (!env.DATA_KEY || env.DATA_KEY.length < 32) throw new Err(503, 'The encryption key (DATA_KEY) is not set yet.'); return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', te.encode(env.DATA_KEY)), 'AES-GCM', false, ['encrypt', 'decrypt']); };
export async function seal(env, text) { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64u(iv) + '.' + b64u(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(env), te.encode(text))); }
export async function open(env, box) { const [iv, c] = box.split('.'); return td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(iv) }, await key(env), unb64u(c))); }

export const now = () => Date.now();
export const today = (shift = 0) => new Date(Date.now() + 19800000 + shift * 86400000).toISOString().slice(0, 10); // the date in India
export const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
export const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
export const isId = s => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,48}$/.test(s);
export const isEmail = s => typeof s === 'string' && s.length <= 254 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(s);
export const str = (v, max, { need = false, name = 'This field' } = {}) => { const s = String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim(); if (need && !s) throw new Err(400, `${name} is empty.`); if (s.length > max) throw new Err(400, `${name} is too long (max ${max}).`); return s; };
export const cookie = (req, name) => { for (const p of (req.headers.get('cookie') || '').split(/;\s*/)) if (p.startsWith(name + '=')) return p.slice(name.length + 1); return ''; };
export const setCookie = (name, value, seconds) => `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${seconds}`;
export async function body(req, max = 300000) {
  if (Number(req.headers.get('content-length') || 0) > max) throw new Err(413, 'Too much data at once.');
  const t = await req.text(); if (t.length > max) throw new Err(413, 'Too much data at once.');
  try { const j = JSON.parse(t); if (j && typeof j === 'object' && !Array.isArray(j)) return j; } catch {} throw new Err(400, 'The data could not be read.');
}
