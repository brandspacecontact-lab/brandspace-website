// Sign in with Google. Invite only: the admin adds an email first. No passwords are kept anywhere.
import { Err, go, random, sha, b64u, unb64u, cookie, setCookie, seal, now } from './util.js';
import { limit, note } from './db.js';
import { careersPage, APPLY, APPLY_SECONDS } from './careers.js';
const SESSION = '__Host-bs', FLOW = '__Host-bs-flow', DAY = 86400;
export const READ_SCOPES = ['https://www.googleapis.com/auth/analytics.readonly', 'https://www.googleapis.com/auth/webmasters.readonly', 'https://www.googleapis.com/auth/business.manage'];
const pack = o => b64u(new TextEncoder().encode(JSON.stringify(o))), unpack = s => { try { return JSON.parse(new TextDecoder().decode(unb64u(s))); } catch { return null; } };
export const admins = env => String(env.ADMIN_EMAILS || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);

export async function start(req, env, url, purpose = 'login') {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return go(purpose === 'apply' ? careersPage(url.searchParams.get('mode')) + '?say=setup#apply' : '/portal/?say=setup');
  const next = url.searchParams.get('next') === 'admin' ? '/admin/' : '/portal/', f = { state: random(), nonce: random(), verifier: random(48), next, purpose, mode: url.searchParams.get('mode') };
  const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: url.origin + '/api/auth/callback', response_type: 'code', state: f.state, nonce: f.nonce, code_challenge: await sha(f.verifier), code_challenge_method: 'S256', scope: purpose === 'connect' ? ['openid', 'email', ...READ_SCOPES].join(' ') : 'openid email profile', ...(purpose === 'connect' ? { access_type: 'offline', prompt: 'consent' } : { prompt: 'select_account' }) });
  return go('https://accounts.google.com/o/oauth2/v2/auth?' + q, [setCookie(FLOW, pack(f), 600)]);
}
export async function back(req, env, url, q) {
  const f = unpack(cookie(req, FLOW)), clear = setCookie(FLOW, '', 0), say = (w, to = f?.purpose === 'apply' ? careersPage(f.mode) : '/portal/') => go(`${to}?say=${w}`, [clear]);
  if (!f?.state || url.searchParams.get('state') !== f.state) return say('again');
  if (url.searchParams.get('error') || !url.searchParams.get('code')) return say('cancelled');
  await limit(q, 'login:' + (req.headers.get('cf-connecting-ip') || 'local'), 30, 600);
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code: url.searchParams.get('code'), client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: url.origin + '/api/auth/callback', grant_type: 'authorization_code', code_verifier: f.verifier }) });
  if (!r.ok) return say('again');
  const tok = await r.json(), c = unpack(String(tok.id_token || '').split('.')[1] || ''); // it comes straight from Google over HTTPS
  if (!c || !['https://accounts.google.com', 'accounts.google.com'].includes(c.iss) || c.aud !== env.GOOGLE_CLIENT_ID || c.exp * 1000 < now() || c.nonce !== f.nonce || !c.sub || c.email_verified !== true) return say('again');
  const email = String(c.email).toLowerCase();

  if (f.purpose === 'apply') { // a job applicant: never a portal user, never a portal session
    const token = random();
    await q.batch([
      q.prep('INSERT INTO applicant_sessions (hash,google_sub,email,name,expires_at) VALUES (?,?,?,?,?)', await sha(token), c.sub, email, String(c.name || '').slice(0, 80), now() + APPLY_SECONDS * 1000),
      q.prep('DELETE FROM applicant_sessions WHERE expires_at<?', now()),
    ]);
    return go(careersPage(f.mode) + '#apply', [clear, setCookie(APPLY, token, APPLY_SECONDS)]);
  }

  if (f.purpose === 'connect') { // the agency's Google account, only to read results
    const me = await who(req, q); if (me?.role !== 'admin') return say('no');
    if (!tok.refresh_token) return say('again', '/admin/');
    await q.run(`INSERT INTO secrets (name,value,note,updated_at) VALUES ('google',?,?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value,note=excluded.note,updated_at=excluded.updated_at`, await seal(env, JSON.stringify({ refresh: tok.refresh_token })), pack({ email, scope: tok.scope || '' }), now());
    await note(q, me.email, 'connected Google', email); return say('connected', '/admin/');
  }
  let u = await q.one('SELECT * FROM users WHERE google_sub=?', c.sub) || await q.one('SELECT * FROM users WHERE email=? AND google_sub IS NULL', email);
  if (!u && admins(env).includes(email) && !await q.one(`SELECT id FROM users WHERE email=? OR (role='admin' AND active=1)`, email)) { await q.run(`INSERT INTO users (email,name,role,created_at) VALUES (?,?,'admin',?)`, email, c.name || '', now()); u = await q.one('SELECT * FROM users WHERE email=?', email); }
  if (!u || !u.active) { await note(q, email, 'was not let in'); return say('no'); }
  if (u.role === 'client' && !await q.one(`SELECT id FROM clients WHERE id=? AND status='active'`, u.client_id)) return say('no');
  const pic = /^https:\/\/lh\d\.googleusercontent\.com\//.test(c.picture || '') ? c.picture : null, token = random(), days = u.role === 'admin' ? 7 : 30;
  await q.batch([
    q.prep('UPDATE users SET google_sub=?, name=COALESCE(NULLIF(name,\'\'),?), picture=?, last_login=? WHERE id=?', c.sub, String(c.name || '').slice(0, 80), pic, now(), u.id),
    q.prep('INSERT INTO sessions (hash,user_id,created_at,expires_at) VALUES (?,?,?,?)', await sha(token), u.id, now(), now() + days * DAY * 1000),
    q.prep('DELETE FROM sessions WHERE expires_at<?', now()),
  ]);
  return go(u.role === 'admin' ? '/admin/' : '/portal/', [clear, setCookie(SESSION, token, days * DAY)]);
}
export async function who(req, q) {
  const t = cookie(req, SESSION); if (!/^[\w-]{40,60}$/.test(t)) return null;
  return q.one(`SELECT u.id,u.email,u.name,u.title,u.photo_at,u.role,u.client_id,u.picture FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=? AND s.expires_at>? AND u.active=1`, await sha(t), now());
}
export async function out(req, q) { const t = cookie(req, SESSION); if (t) await q.run('DELETE FROM sessions WHERE hash=?', await sha(t)); return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json', 'set-cookie': setCookie(SESSION, '', 0), 'cache-control': 'no-store', 'clear-site-data': '"cache"' } }); }
export const need = (u, role) => { if (!u) throw new Err(401, 'Please sign in.'); if (role && u.role !== role) throw new Err(403, 'This part is only for the Brandspace team.'); return u; };
