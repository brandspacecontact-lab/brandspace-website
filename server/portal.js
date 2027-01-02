// What a client sees. Every question to the database carries the client's own id.
import { Err, today, addDays, isDate, isId, sha } from './util.js';
import { picture } from './careers.js';
import { CHANNELS, isMetric } from './metrics.js';
const WORK = 'id,date,title,detail,service,who,status,link,done_at';
export async function whose(q, u, url) { // a client always gets their own data, whatever the address says
  const id = u.role === 'admin' ? url.searchParams.get('client') : u.client_id;
  if (!isId(id)) throw new Err(400, 'Which client?');
  const c = await q.one(`SELECT id,name,start_date,plan_name,plan_note,website,contact_name,contact_wa,logo_at FROM clients WHERE id=? ${u.role === 'admin' ? '' : `AND status='active'`}`, id);
  if (!c) throw new Err(404, 'This client was not found.'); return c;
}
// the person an admin is shown when looking as the client: that client's own first active person, never an email
export const greet = (q, c) => q.one(`SELECT id,name,title,photo_at FROM users WHERE client_id=? AND role='client' AND active=1 ORDER BY id LIMIT 1`, c.id);
// a client's own logo and own photo, only after sign-in. The address cannot choose another person's.
const KEEP = 'private, max-age=3600';
export const logo = async (q, c) => picture(await q.one('SELECT logo AS photo,logo_type AS photo_type FROM clients WHERE id=?', c.id), KEEP);
export const photo = async (q, c, u) => picture(await q.one('SELECT photo,photo_type FROM users WHERE id=?', u.role === 'admin' ? (await greet(q, c))?.id || 0 : u.id), KEEP);
const months = d => [d.slice(0, 7), addDays(d.slice(0, 7) + '-28', 7).slice(0, 7)];
export const monday = d => { const w = (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7; return addDays(d, -w); };
export async function overview(q, c) {
  const t = today(), from = monday(t);
  const [services, goals, plans, work, updates, connections, count] = await Promise.all([
    q.all(`SELECT id,name,detail,status FROM services WHERE client_id=? ORDER BY sort,id`, c.id),
    q.all(`SELECT id,title,detail,unit,start_value,target_value,current_value,due,status FROM goals WHERE client_id=? ORDER BY status='reached',sort,id`, c.id),
    q.all(`SELECT id,kind,month,title,body,points FROM plans WHERE client_id=? ORDER BY kind DESC,month DESC,sort,id LIMIT 60`, c.id),
    q.all(`SELECT ${WORK} FROM work WHERE client_id=? AND visible=1 AND date BETWEEN ? AND ? ORDER BY date,status='done',id`, c.id, from, addDays(from, 13)),
    q.all(`SELECT id,title,body,by_name,created_at FROM updates WHERE client_id=? ORDER BY created_at DESC LIMIT 12`, c.id),
    q.all(`SELECT kind,status,last_sync FROM connections WHERE client_id=?`, c.id),
    q.one(`SELECT COUNT(*) AS done, MIN(date) AS first FROM work WHERE client_id=? AND visible=1 AND status='done'`, c.id),
  ]);
  return { today: t, monday: from, months: months(t), client: c, services, goals, plans: plans.map(p => ({ ...p, points: p.points ? JSON.parse(p.points) : [] })), work, updates, connections, done: count.done, first: count.first };
}
export async function work(q, c, url) {
  const a = url.searchParams.get('from'), b = url.searchParams.get('to'); if (!isDate(a) || !isDate(b) || b < a || addDays(a, 100) < b) throw new Err(400, 'Please choose at most three months.');
  return { work: await q.all(`SELECT ${WORK} FROM work WHERE client_id=? AND visible=1 AND date BETWEEN ? AND ? ORDER BY date,id`, c.id, a, b) };
}
export async function metrics(q, c, url) {
  const days = [7, 28, 90].includes(+url.searchParams.get('days')) ? +url.searchParams.get('days') : 28, group = url.searchParams.get('group'), to = addDays(today(), -1), from = addDays(to, 1 - days * 2);
  const chans = Object.keys(CHANNELS).filter(k => CHANNELS[k].group === group); if (!chans.length) throw new Err(400, 'Which results?');
  const marks = chans.map(() => '?').join(','), [rows, last, keywords] = await Promise.all([
    q.all(`SELECT channel,metric,date,value FROM metrics WHERE client_id=? AND channel IN (${marks}) AND date BETWEEN ? AND ? ORDER BY date`, c.id, ...chans, from, today()),
    q.all(`SELECT channel,metric,MAX(date) AS date,value FROM metrics WHERE client_id=? AND channel IN (${marks}) GROUP BY channel,metric`, c.id, ...chans),
    group === 'website' ? q.all('SELECT phrase,position,previous,page,date FROM keywords WHERE client_id=? ORDER BY position IS NULL,position LIMIT 40', c.id) : [],
  ]);
  const out = {}; for (const r of rows) if (isMetric(r.channel, r.metric)) ((out[r.channel] ||= {})[r.metric] ||= []).push([r.date, r.value]);
  return { days, from: addDays(to, 1 - days), to, before: from, data: out, last, keywords };
}
export const pulse = async (q, c) => {
  const r = await q.one(`SELECT (SELECT MAX(updated_at) FROM work WHERE client_id=?1) AS w,(SELECT COUNT(*) FROM work WHERE client_id=?1) AS n,(SELECT MAX(updated_at) FROM goals WHERE client_id=?1) AS g,(SELECT MAX(updated_at) FROM plans WHERE client_id=?1) AS p,(SELECT MAX(created_at) FROM updates WHERE client_id=?1) AS u`, c.id);
  const who = await q.one(`SELECT (SELECT name||':'||COALESCE(logo_at,0) FROM clients WHERE id=?1) AS c,(SELECT group_concat(id||':'||title||':'||COALESCE(name,'')||':'||COALESCE(photo_at,0)) FROM users WHERE client_id=?1 AND role='client' AND active=1) AS p`, c.id); // hashed: no names go out
  return { v: Object.values(r).join('.') + '.' + (await sha(JSON.stringify(who))).slice(0, 12) + '.' + today() };
};
