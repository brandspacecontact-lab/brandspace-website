// The list of addresses under /api/ and who may use them.
import { Err, json, body } from './util.js';
import { db, limit } from './db.js';
import { start, back, who, out, need, admins } from './auth.js';
import * as P from './portal.js';
import * as A from './admin.js';
import * as O from './office.js';
import { enquiry } from './enquiry.js';
import { careers, applicantPhoto, applicantChange } from './careers.js';
import { refresh } from './connect.js';

async function me(q, c, u) { // who is looking, and how the client is greeted
  const m = { name: u.name, title: u.title, picture: u.picture, role: u.role, photo_at: u.photo_at };
  if (u.role !== 'admin') return m;
  const p = await P.greet(q, c); return { ...m, photo_at: p?.photo_at ?? null, as: p ? { name: p.name, title: p.title } : null };
}

export async function handle(req, env, later = () => {}) {
  const url = new URL(req.url), p = url.pathname.replace(/^\/api\/?|\/$/g, ''), get = req.method === 'GET', post = req.method === 'POST';
  try {
    if (!get && !post) throw new Err(405, 'This is not possible here.');
    if (p === 'office/push' && post) { const q = await db(env); await O.guard(req, env, q); const r = await O.push(req, q); later(refresh(env, q, { most: 1 }).catch(() => {})); return json(r); }
    if (post) { // a change must come from our own page
      if (req.headers.get('origin') !== url.origin) throw new Err(403, 'This request did not come from our website.');
      if (p !== 'enquiry' && req.headers.get('x-brandspace') !== '1') throw new Err(403, 'This request did not come from our website.');
    }
    if (p === 'auth/google' && get) return start(req, env, url);
    if (p === 'careers/google' && get) return start(req, env, url, 'apply');
    const q = await db(env);
    if (p === 'team' || p.startsWith('team/') || p.startsWith('careers/')) return await careers(req, q, p, url);
    if (p === 'enquiry' && post) return await enquiry(req, q);
    if (p === 'auth/callback' && get) return await back(req, env, url, q);
    if (p === 'auth/logout' && post) return await out(req, q);
    const u = await who(req, q);
    if (p === 'me' && get) return json({ user: u && { name: u.name, email: u.email, role: u.role, picture: u.picture }, ready: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && admins(env).length) });
    need(u); await limit(q, 'user:' + u.id, 600, 300);
    if (p === 'portal' || p.startsWith('portal/')) {
      if (!get) throw new Err(405, 'This is not possible here.'); const c = await P.whose(q, u, url);
      if (p === 'portal') { later(refresh(env, q, { client: c.id }).catch(() => {})); return json({ ...await P.overview(q, c), me: await me(q, c, u) }); }
      if (p === 'portal/logo') return await P.logo(q, c);
      if (p === 'portal/photo') return await P.photo(q, c, u);
      if (p === 'portal/work') return json(await P.work(q, c, url));
      if (p === 'portal/metrics') return json(await P.metrics(q, c, url));
      if (p === 'portal/pulse') return json(await P.pulse(q, c));
    }
    if (p.startsWith('admin/')) {
      need(u, 'admin'); const a = p.slice(6);
      if (get) { if (a === 'home') return json({ ...await A.home(q, env), me: { name: u.name, email: u.email, picture: u.picture } }); if (a === 'client') return json(await A.full(q, await P.whose(q, u, url))); if (a === 'connect') return start(req, env, url, 'connect'); if (a === 'applicant-photo') return await applicantPhoto(q, url.searchParams.get('id')); if (a === 'photo') return await A.personPhoto(q, url.searchParams.get('id')); }
      else { const b = await body(req, a === 'picture' ? 320000 : undefined); if (a === 'picture') return json(await A.savePicture(q, u, b)); if (a === 'save') return json(await A.save(q, u, b)); if (a === 'remove') return json(await A.remove(q, u, b)); if (a === 'numbers') return json(await A.importRows(q, u, b)); if (a === 'enquiry') return json(await A.enquiryStatus(q, u, b)); if (a === 'applicant') return json(await applicantChange(q, u, b)); if (a === 'sync') return json({ results: await refresh(env, q, { client: String(b.client || ''), force: true, most: 7 }) }); }
    }
    throw new Err(404, 'There is nothing at this address.');
  } catch (e) {
    if (e instanceof Err) return json({ error: e.message }, e.status, e.status === 429 ? { 'retry-after': '60' } : {});
    console.error('api', p, e?.message); return json({ error: 'Something went wrong on our side. Please try again.' }, 500);
  }
}
