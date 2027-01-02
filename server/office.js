// The door for the virtual office. It brings work in: planned, being done, done. It cannot read clients' results or change logins.
import { Err, same, str, isDate, isId, now, body } from './util.js';
import { limit, note } from './db.js';
export async function guard(req, env, q) {
  if (!env.OFFICE_KEY || env.OFFICE_KEY.length < 32) throw new Err(503, 'The office key (OFFICE_KEY) is not set yet.');
  const ip = req.headers.get('cf-connecting-ip') || 'local';
  if (!await same(req.headers.get('authorization') || '', 'Bearer ' + env.OFFICE_KEY)) { await limit(q, 'office-no:' + ip, 20, 600); throw new Err(401, 'Wrong office key.'); }
}
export async function push(req, q) {
  const b = await body(req, 800000), t = now(), known = new Set((await q.all('SELECT id FROM clients')).map(r => r.id)), unknown = new Set(), l = []; let n = 0;
  const work = Array.isArray(b.work) ? b.work : [], gone = Array.isArray(b.gone) ? b.gone : []; if (work.length > 500 || gone.length > 500) throw new Err(400, 'At most 500 lines at once.');
  for (const c of (Array.isArray(b.clients) ? b.clients : []).slice(0, 20)) { // a new client from the office. It never changes a client who is already there, and gives nobody a login.
    if (!isId(c.id)) throw new Err(400, 'A client from the office is not right.'); if (known.has(c.id)) continue;
    const site = str(c.website, 400);
    await q.run('INSERT INTO clients (id,name,status,website,created_at,updated_at) VALUES (?,?,?,?,?,?)', c.id, str(c.name, 80, { need: true, name: 'The client name' }), 'active', /^https:\/\/[^\s"<>]+$/.test(site) ? site : '', t, t); await note(q, 'office', 'added client', c.id); known.add(c.id);
  }
  for (const w of work) {
    if (!isId(w.client) || !isDate(w.date) || !/^[\w:.-]{3,90}$/.test(w.ext_id || '')) throw new Err(400, 'A line from the office is not right.');
    if (!known.has(w.client)) { unknown.add(w.client); continue; }
    const st = ['planned', 'doing', 'done', 'moved'].includes(w.status) ? w.status : 'planned', at = st === 'done' ? Number(w.done_at) || t : null; n++;
    // a line the admin changed by hand keeps its words and its day; the office may only move it forward to doing or done
    l.push(q.prep(`INSERT INTO work (client_id,ext_id,date,title,detail,service,who,status,source,created_at,updated_at,done_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,'office',?9,?9,?10)
      ON CONFLICT(client_id,ext_id) DO UPDATE SET date=CASE WHEN locked=1 THEN date ELSE excluded.date END,title=CASE WHEN locked=1 THEN title ELSE excluded.title END,detail=CASE WHEN locked=1 THEN detail ELSE excluded.detail END,service=CASE WHEN locked=1 THEN service ELSE excluded.service END,who=CASE WHEN locked=1 THEN who ELSE excluded.who END,
      status=CASE WHEN locked=1 AND (status IN ('moved','done') OR excluded.status NOT IN ('doing','done')) THEN status ELSE excluded.status END,done_at=CASE WHEN locked=1 AND status='done' THEN done_at ELSE excluded.done_at END,updated_at=excluded.updated_at
      WHERE work.date IS NOT excluded.date OR work.title IS NOT excluded.title OR work.detail IS NOT excluded.detail OR work.status IS NOT excluded.status OR work.who IS NOT excluded.who OR work.service IS NOT excluded.service`,
      w.client, w.ext_id, w.date, str(w.title, 160, { need: true, name: 'The task' }), str(w.detail, 1200), str(w.service, 80), str(w.who, 60), st, t, at));
  }
  for (const p of (Array.isArray(b.plans) ? b.plans : []).slice(0, 50)) { // approved by the owner in the office
    const kind = p.kind === 'strategy' ? 'strategy' : 'month', month = kind === 'month' ? String(p.month || '') : ''; if (!isId(p.client) || (kind === 'month' && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month))) throw new Err(400, 'A plan from the office is not right.'); if (!known.has(p.client)) { unknown.add(p.client); continue; }
    l.push(q.prep(`INSERT INTO plans (client_id,ext_id,kind,month,title,body,points,updated_at) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(client_id,ext_id) DO UPDATE SET title=excluded.title,body=excluded.body,points=excluded.points,updated_at=excluded.updated_at`, p.client, kind + ':' + month, kind, month, str(p.title, 160, { need: true, name: 'The title' }), str(p.body, 4000), JSON.stringify((Array.isArray(p.points) ? p.points : []).map(x => str(x, 240)).filter(Boolean).slice(0, 30)), t));
  }
  for (const g of gone) if (isId(g.client) && known.has(g.client)) l.push(q.prep(`DELETE FROM work WHERE client_id=? AND ext_id=? AND source='office' AND locked=0 AND status IN ('planned','doing')`, g.client, String(g.ext_id)));
  for (let i = 0; i < l.length; i += 80) await q.batch(l.slice(i, i + 80));
  await q.run(`INSERT INTO meta (name,value) VALUES ('office_push',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value`, JSON.stringify({ at: t, lines: n, unknown: [...unknown] }));
  return { ok: true, saved: n, unknown: [...unknown], clients: [...known], enquiries: (await q.one(`SELECT COUNT(*) AS n FROM enquiries WHERE status='new'`)).n };
}
