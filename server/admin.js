// What the Brandspace team can change.
import { Err, str, isDate, isId, isEmail, now, today, addDays } from './util.js';
import { isMetric, CHANNELS, KINDS } from './metrics.js';
import { note } from './db.js';
import { overview } from './portal.js';
import { applicants, picture, checkPhoto } from './careers.js';
const num = v => { if (v === '' || v == null) return null; const n = Number(v); if (!Number.isFinite(n) || Math.abs(n) > 1e12) throw new Err(400, 'Please write a number.'); return n; };
const one = (v, list, d) => list.includes(v) ? v : d, flag = v => v === false || v === 0 || v === '0' ? 0 : 1;
const date = (v, need = true) => { if (!v && !need) return null; if (!isDate(v)) throw new Err(400, 'Please choose a date.'); return v; };
const link = v => { const s = str(v, 400); if (s && !/^https:\/\/[^\s"<>]+$/.test(s)) throw new Err(400, 'A link must start with https://'); return s; };
const TITLES = ['Sir', 'Ma\'am', ''];
const T = { // every table that may be edited, field by field
  services: r => ({ name: str(r.name, 120, { need: true, name: 'The service' }), detail: str(r.detail, 600), status: one(r.status, ['active', 'paused'], 'active'), sort: num(r.sort) || 0 }),
  goals: r => ({ title: str(r.title, 160, { need: true, name: 'The goal' }), detail: str(r.detail, 600), unit: str(r.unit, 30), start_value: num(r.start_value), target_value: num(r.target_value), current_value: num(r.current_value), due: date(r.due, false), status: one(r.status, ['open', 'reached', 'stopped'], 'open'), sort: num(r.sort) || 0 }),
  plans: r => { const kind = one(r.kind, ['strategy', 'month'], 'month'), month = str(r.month, 7); if (kind === 'month' && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Err(400, 'Please choose the month.'); return { kind, month: kind === 'month' ? month : '', title: str(r.title, 160, { need: true, name: 'The title' }), body: str(r.body, 4000), points: JSON.stringify((Array.isArray(r.points) ? r.points : String(r.points || '').split('\n')).map(p => str(p, 240)).filter(Boolean).slice(0, 30)), sort: num(r.sort) || 0 }; },
  work: r => { const status = one(r.status, ['planned', 'doing', 'done', 'moved'], 'planned'); return { date: date(r.date), title: str(r.title, 160, { need: true, name: 'The task' }), detail: str(r.detail, 1200), service: str(r.service, 80), who: str(r.who, 60), status, link: link(r.link), visible: flag(r.visible), locked: 1 }; },
  updates: r => ({ title: str(r.title, 160, { need: true, name: 'The title' }), body: str(r.body, 3000), by_name: str(r.by_name, 60) }),
  keywords: r => ({ phrase: str(r.phrase, 160, { need: true, name: 'The search' }), position: num(r.position), previous: num(r.previous), page: str(r.page, 300), source: 'admin', date: date(r.date || today()) }),
};
export async function save(q, u, b) {
  const { table, client, id } = b, r = b.row || {}, t = now();
  if (table === 'clients') {
    const name = str(r.name, 80, { need: true, name: 'The client name' }), cid = client || str(r.id, 49); if (!isId(cid)) throw new Err(400, 'The short name may only have small letters, numbers and lines (like casa-de-grande).');
    const v = { name, status: one(r.status, ['active', 'paused'], 'active'), start_date: date(r.start_date, false), plan_name: str(r.plan_name, 80), plan_note: str(r.plan_note, 800), website: link(r.website), contact_name: str(r.contact_name, 60), contact_wa: str(r.contact_wa, 20).replace(/\D/g, '') };
    const old = await q.one('SELECT id FROM clients WHERE id=?', cid); if (!client && old) throw new Err(409, 'This short name is already used.'); if (client && !old) throw new Err(404, 'This client was not found.');
    const k = Object.keys(v); if (old) await q.run(`UPDATE clients SET ${k.map(x => x + '=?').join(',')},updated_at=? WHERE id=?`, ...Object.values(v), t, cid); else await q.run(`INSERT INTO clients (id,${k.join(',')},created_at,updated_at) VALUES (?,${k.map(() => '?').join(',')},?,?)`, cid, ...Object.values(v), t, t);
    if (v.status !== 'active') await q.run('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE client_id=? AND role=\'client\')', cid);
    await note(q, u.email, old ? 'changed client' : 'added client', cid); return { id: cid };
  }
  if (table === 'users') {
    const email = String(r.email || '').trim().toLowerCase(); if (!isEmail(email)) throw new Err(400, 'Please check the email address.');
    const role = one(r.role, ['client', 'admin'], 'client'), cid = role === 'client' ? client || r.client_id : null; if (role === 'client' && !await q.one('SELECT id FROM clients WHERE id=?', cid || '')) throw new Err(400, 'Please choose the client.');
    const title = r.title ?? null; if (title !== null && !TITLES.includes(title)) throw new Err(400, 'Please choose how we greet this person.'); // missing: keep it, or Sir for a new person
    const old = await q.one('SELECT id,email,client_id,role FROM users WHERE email=?', email); if (old && old.id !== id) throw new Err(409, 'This email already has access.');
    if (id) { const cur = await q.one('SELECT id,email FROM users WHERE id=?', id); if (!cur) throw new Err(404, 'This person was not found.'); if (cur.id === u.id && (role !== 'admin' || !flag(r.active))) throw new Err(400, 'You cannot remove your own access.');
      await q.run('UPDATE users SET email=?,name=?,title=COALESCE(?,title),photo=CASE WHEN email=? THEN photo ELSE NULL END,photo_type=CASE WHEN email=? THEN photo_type ELSE NULL END,photo_at=CASE WHEN email=? THEN photo_at ELSE NULL END,role=?,client_id=?,active=?,google_sub=CASE WHEN email=? THEN google_sub ELSE NULL END WHERE id=?', email, str(r.name, 80), title, email, email, email, role, cid, flag(r.active), email, id); await q.run('DELETE FROM sessions WHERE user_id=? AND user_id<>?', id, u.id); }
    else await q.run('INSERT INTO users (email,name,title,role,client_id,created_at) VALUES (?,?,?,?,?,?)', email, str(r.name, 80), title ?? 'Sir', role, cid, t);
    await note(q, u.email, id ? 'changed access' : 'gave access', `${email} ${cid || 'admin'}`); return { ok: true };
  }
  if (!await q.one('SELECT id FROM clients WHERE id=?', client || '')) throw new Err(400, 'Please choose the client.');
  if (table === 'connections') {
    const kind = r.kind; if (!Object.hasOwn(KINDS, kind)) throw new Err(400, 'Please choose the account type.'); const account = str(r.account, 200, { need: true, name: 'The account' });
    const ok = { ga4: /^\d{4,15}$/, gsc: /^(sc-domain:[a-z0-9.-]+|https?:\/\/[^\s"<>]+\/)$/, gbp: /^\d{5,25}$/, speed: /^https:\/\/[^\s"<>]+$/, youtube: /^UC[\w-]{22}$/, instagram: /^\d{5,25}$/, facebook: /^\d{5,25}$/ }[kind]; if (!ok.test(account)) throw new Err(400, `This does not look right. Needed: ${KINDS[kind].ask}`);
    await q.run(`INSERT INTO connections (client_id,kind,account,updated_at) VALUES (?,?,?,?) ON CONFLICT(client_id,kind) DO UPDATE SET account=excluded.account,status='new',error=NULL,last_sync=NULL,updated_at=excluded.updated_at`, client, kind, account, t); await note(q, u.email, 'connected ' + kind, client); return { ok: true };
  }
  if (!Object.hasOwn(T, table)) throw new Err(400, 'This cannot be saved.');
  const v = T[table](r), k = Object.keys(v); let rid = id;
  if (id) { const m = await q.run(`UPDATE ${table} SET ${k.map(x => x + '=?').join(',')},updated_at=? WHERE id=? AND client_id=?`, ...Object.values(v), t, id, client); if (!m.changes) throw new Err(404, 'This line was not found.'); }
  else { const made = ['work', 'updates'].includes(table); rid = (await q.one(`INSERT INTO ${table} (client_id,${k.join(',')},updated_at${made ? ',created_at' : ''}) VALUES (?,${k.map(() => '?').join(',')},?${made ? ',?' : ''}) RETURNING id`, client, ...Object.values(v), t, ...(made ? [t] : []))).id; }
  if (table === 'work') await q.run(`UPDATE work SET done_at=CASE WHEN status='done' THEN COALESCE(done_at,?) ELSE NULL END WHERE id=?`, t, rid);
  await note(q, u.email, `saved ${table}`, `${client} ${rid}`); return { id: rid };
}
export async function remove(q, u, { table, client, id, kind }) {
  if (table === 'connections') await q.run('DELETE FROM connections WHERE client_id=? AND kind=?', client, kind);
  else if (table === 'users') { if (id === u.id) throw new Err(400, 'You cannot remove your own access.'); await q.batch([q.prep('DELETE FROM sessions WHERE user_id=?', id), q.prep('DELETE FROM users WHERE id=?', id)]); }
  else if (table === 'enquiries') await q.run('DELETE FROM enquiries WHERE id=?', id);
  else if (table === 'work') await q.run('UPDATE work SET visible=0,locked=1,updated_at=? WHERE id=? AND client_id=?', now(), id, client); // stays hidden, so the office cannot bring it back
  else if (Object.hasOwn(T, table)) await q.run(`DELETE FROM ${table} WHERE id=? AND client_id=?`, id, client);
  else throw new Err(400, 'This cannot be removed.');
  await note(q, u.email, `removed ${table}`, `${client || ''} ${id || kind}`); return { ok: true };
}
export async function importRows(q, u, { client, rows }) { // numbers from a file or typed by hand
  if (!await q.one('SELECT id FROM clients WHERE id=?', client || '')) throw new Err(400, 'Please choose the client.');
  if (!Array.isArray(rows) || !rows.length || rows.length > 3000) throw new Err(400, 'Between 1 and 3,000 lines at once.');
  const l = rows.map((r, i) => { const [d, c, m, v] = r; if (!isDate(d) || d > today() || !isMetric(c, m) || !Number.isFinite(Number(v)) || v === '' || Number(v) < 0) throw new Err(400, `Line ${i + 1} is not right: ${[d, c, m, v].join(', ').slice(0, 80)}`); return [client, c, m, d, Number(v)]; });
  for (let i = 0; i < l.length; i += 100) await q.batch(l.slice(i, i + 100).map(r => q.prep(`INSERT INTO metrics (client_id,channel,metric,date,value,source) VALUES (?,?,?,?,?,'admin') ON CONFLICT(client_id,channel,metric,date) DO UPDATE SET value=excluded.value,source='admin'`, ...r)));
  await note(q, u.email, 'added numbers', `${client} ${l.length}`); return { saved: l.length };
}
export async function savePicture(q, u, { kind, client, id, data }) { // a client's logo or a person's photo; no data takes it away
  if (kind !== 'logo' && kind !== 'photo') throw new Err(400, 'This cannot be saved.');
  const type = data ? checkPhoto(data) : null, t = data ? now() : null, pic = data || null;
  const m = kind === 'logo' ? await q.run('UPDATE clients SET logo=?,logo_type=?,logo_at=? WHERE id=?', pic, type, t, String(client || '')) : await q.run('UPDATE users SET photo=?,photo_type=?,photo_at=? WHERE id=?', pic, type, t, Number(id) || 0);
  if (!m.changes) throw new Err(404, kind === 'logo' ? 'This client was not found.' : 'This person was not found.');
  await note(q, u.email, `${data ? 'added' : 'removed'} ${kind}`, kind === 'logo' ? client : id); return { at: t };
}
export const personPhoto = async (q, id) => picture(await q.one('SELECT photo,photo_type FROM users WHERE id=?', Number(id) || 0), 'private, max-age=3600');
export async function home(q, env) {
  const cols = 'id,name,status,start_date,plan_name,plan_note,website,contact_name,contact_wa,created_at,updated_at,logo_at'; // never the picture itself
  const t = today(), [clients, enquiries, team, google, office, log, applied] = await Promise.all([
    q.all(`SELECT ${cols.split(',').map(x => 'c.' + x).join(',')},(SELECT COUNT(*) FROM work w WHERE w.client_id=c.id AND w.date=? AND w.visible=1) AS today_all,(SELECT COUNT(*) FROM work w WHERE w.client_id=c.id AND w.date=? AND w.visible=1 AND w.status='done') AS today_done,(SELECT COUNT(*) FROM users u WHERE u.client_id=c.id) AS people,(SELECT MAX(last_login) FROM users u WHERE u.client_id=c.id) AS seen FROM clients c ORDER BY c.status,c.name`, t, t),
    q.all('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 100'), q.all(`SELECT id,email,name,title,photo_at,role,active,last_login FROM users WHERE role='admin' ORDER BY id`),
    q.one(`SELECT note,updated_at FROM secrets WHERE name='google'`), q.one(`SELECT value FROM meta WHERE name='office_push'`), q.all('SELECT who,action,target,created_at FROM audit ORDER BY id DESC LIMIT 30'),
    applicants(q),
  ]);
  let g = null; try { g = google && { ...JSON.parse(atob(google.note.replace(/-/g, '+').replace(/_/g, '/'))), at: google.updated_at }; } catch {}
  return { today: t, clients, enquiries, applicants: applied, team, google: g, office: office ? JSON.parse(office.value) : null, log, set: { google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), office: !!env.OFFICE_KEY, data: !!env.DATA_KEY, key: !!env.GOOGLE_API_KEY, meta: !!env.META_TOKEN } };
}
export async function full(q, c) {
  const [o, people, conns, work, keywords, latest] = await Promise.all([overview(q, c), q.all('SELECT id,email,name,title,photo_at,role,active,last_login FROM users WHERE client_id=? ORDER BY id', c.id), q.all('SELECT * FROM connections WHERE client_id=?', c.id),
    q.all('SELECT * FROM work WHERE client_id=? AND visible=1 AND date BETWEEN ? AND ? ORDER BY date,id', c.id, addDays(today(), -31), addDays(today(), 45)), q.all('SELECT * FROM keywords WHERE client_id=? ORDER BY position IS NULL,position', c.id), q.all('SELECT channel,metric,MAX(date) AS date,value,source FROM metrics WHERE client_id=? GROUP BY channel,metric', c.id)]);
  return { ...o, row: await q.one('SELECT id,name,status,start_date,plan_name,plan_note,website,contact_name,contact_wa,logo_at FROM clients WHERE id=?', c.id), people, conns, work, keywords, latest, channels: CHANNELS, kinds: KINDS };
}
export async function enquiryStatus(q, u, { id, status }) { await q.run('UPDATE enquiries SET status=?,updated_at=? WHERE id=?', one(status, ['new', 'talking', 'won', 'closed'], 'new'), now(), id); return { ok: true }; }
