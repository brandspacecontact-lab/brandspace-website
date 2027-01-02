// Job applications. Applicants are not portal users: their own cookie and tables, which can never open /portal or /admin.
import { Err, json, body, str, sha, cookie, setCookie, now } from './util.js';
import { limit, note } from './db.js';
export const MODES = ['office', 'online'], careersPage = mode => MODES.includes(mode) ? `/careers/creative-media-intern-${mode}/` : '/careers/';
export const APPLY = '__Host-bs-apply', APPLY_SECONDS = 86400;
const ROLE = 'Creative Media Intern', MAX_PHOTO = 220000, STATUS = ['new', 'shortlisted', 'selected', 'not selected'];

async function applicant(req, q) {
  const t = cookie(req, APPLY); if (!/^[\w-]{40,60}$/.test(t)) return null;
  return q.one('SELECT google_sub,email,name FROM applicant_sessions WHERE hash=? AND expires_at>?', await sha(t), now());
}
export const picture = (row, cache = 'no-store') => {
  if (!row?.photo) throw new Err(404, 'There is no picture here.');
  return new Response(Uint8Array.from(atob(row.photo), c => c.charCodeAt(0)), { headers: { 'content-type': row.photo_type, 'cache-control': cache, ...(cache.startsWith('private') ? { vary: 'Cookie' } : {}), 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'content-disposition': 'inline', 'content-security-policy': "default-src 'none'" } });
};
export function checkPhoto(data) { // the real first bytes decide the type, not what the sender says
  if (typeof data !== 'string' || data.length > Math.ceil(MAX_PHOTO / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) throw new Err(400, 'The photo is too large or could not be read. Please choose another one.');
  let b; try { b = atob(data); } catch { throw new Err(400, 'The photo could not be read.'); }
  const type = b.startsWith('\xFF\xD8\xFF') ? 'image/jpeg' : b.startsWith('\x89PNG\r\n\x1a\n') ? 'image/png' : b.startsWith('RIFF') && b.slice(8, 12) === 'WEBP' ? 'image/webp' : null;
  if (!type || b.length > MAX_PHOTO) throw new Err(400, 'The photo must be a JPG, PNG or WebP picture.');
  return type;
}

// the privacy policy promises this: not selected and not shown on the team, gone 2 months after the last change
export const forget = q => q.run(`DELETE FROM applicants WHERE status<>'selected' AND show_team=0 AND updated_at < CAST(strftime('%s','now','-2 months') AS INTEGER)*1000`);

// the applicant's own side, and the public team list
export async function careers(req, q, p, url) {
  const get = req.method === 'GET';
  await forget(q);
  if (p === 'team' && get) return json({ people: await q.all('SELECT id,name,? AS role FROM applicants WHERE show_team=1 AND consent_team=1 ORDER BY shown_at,id', ROLE) });
  if (p === 'team/photo' && get) return picture(await q.one('SELECT photo,photo_type FROM applicants WHERE id=? AND show_team=1 AND consent_team=1', Number(url.searchParams.get('id')) || 0));
  const a = await applicant(req, q);
  if (p === 'careers/me' && get) {
    if (!a) return json({ signedIn: false });
    const row = await q.one('SELECT name,phone,mode,age,about,portfolio,consent_team,updated_at FROM applicants WHERE google_sub=?', a.google_sub);
    return json({ signedIn: true, email: a.email, name: a.name, application: row });
  }
  if (p === 'careers/out' && !get) { const t = cookie(req, APPLY); if (t) await q.run('DELETE FROM applicant_sessions WHERE hash=?', await sha(t)); return json({ ok: true }, 200, { 'set-cookie': setCookie(APPLY, '', 0) }); }
  if (!a) throw new Err(401, 'Please sign in with Google again.');
  if (p === 'careers/photo' && get) return picture(await q.one('SELECT photo,photo_type FROM applicants WHERE google_sub=?', a.google_sub));
  if (p === 'careers/apply' && !get) {
    await limit(q, 'apply:' + a.google_sub, 10, 600);
    const b = await body(req, 320000), old = await q.one('SELECT photo,photo_type FROM applicants WHERE google_sub=?', a.google_sub);
    if (b.consent !== true) throw new Err(400, 'Please tick the box that lets us store your details.');
    const name = str(b.name, 80, { need: true, name: 'Your name' }), phone = str(b.phone, 24, { need: true, name: 'The phone number' }), n = phone.replace(/\D/g, '');
    if (n.length < 8 || n.length > 15 || !/^[+\d\s().-]+$/.test(phone)) throw new Err(400, 'Please check the phone number.');
    if (!MODES.includes(b.mode)) throw new Err(400, 'Please choose office or online.');
    const age = Number(b.age); if (!Number.isInteger(age) || age > 99) throw new Err(400, 'Please write your age in years.'); if (age < 18) throw new Err(400, 'You need to be 18 or over to apply.');
    const about = str(b.about, 1500, { need: true, name: 'About yourself' }), portfolio = str(b.portfolio, 300);
    if (portfolio && !/^https:\/\/[^\s"<>]+$/.test(portfolio)) throw new Err(400, 'The portfolio link must start with https://');
    const type = b.photo ? checkPhoto(b.photo) : old?.photo_type, photo = b.photo || old?.photo;
    if (!photo) throw new Err(400, 'Please add a profile photo.');
    if (!old) await limit(q, 'apply:all', 120, 3600); // only new, complete applications use up the shared limit
    const t = now();
    // any change takes the person off the public page until the team has looked again
    await q.run(`INSERT INTO applicants (google_sub,email,name,phone,mode,age,about,portfolio,photo,photo_type,consent_team,consented_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(google_sub) DO UPDATE SET email=excluded.email,name=excluded.name,phone=excluded.phone,mode=excluded.mode,age=excluded.age,about=excluded.about,portfolio=excluded.portfolio,photo=excluded.photo,photo_type=excluded.photo_type,consent_team=excluded.consent_team,consented_at=excluded.consented_at,show_team=0,shown_at=NULL,updated_at=excluded.updated_at`,
      a.google_sub, a.email, name, phone, b.mode, age, about, portfolio, photo, type, b.team === true ? 1 : 0, t, t, t);
    return json({ ok: true, updated: !!old });
  }
  throw new Err(404, 'There is nothing at this address.');
}

// the team's side (the caller has already checked that this is an admin)
export const applicants = async q => { await forget(q); return q.all('SELECT id,email,name,phone,mode,age,about,portfolio,consent_team,show_team,status,created_at,updated_at FROM applicants ORDER BY created_at DESC LIMIT 300'); };
export const applicantPhoto = async (q, id) => await forget(q) && picture(await q.one('SELECT photo,photo_type FROM applicants WHERE id=?', Number(id) || 0));
export async function applicantChange(q, u, { id, action, status, seen }) {
  await forget(q);
  const a = await q.one('SELECT id,google_sub,consent_team FROM applicants WHERE id=?', Number(id) || 0); if (!a) throw new Err(404, 'This application was not found.');
  if (action === 'status') { if (!STATUS.includes(status)) throw new Err(400, 'This status is not known.'); await q.run('UPDATE applicants SET status=? WHERE id=?', status, a.id); }
  else if (action === 'show') { if (!a.consent_team) throw new Err(400, 'This person has not agreed to be shown.'); const m = await q.run('UPDATE applicants SET show_team=1,shown_at=? WHERE id=? AND updated_at=? AND consent_team=1', now(), a.id, Number(seen) || 0); if (!m.changes) throw new Err(409, 'This person changed their application. Reload the page and look again.'); }
  else if (action === 'hide') await q.run('UPDATE applicants SET show_team=0,shown_at=NULL WHERE id=?', a.id);
  else if (action === 'delete') await q.batch([q.prep('DELETE FROM applicant_sessions WHERE google_sub=?', a.google_sub), q.prep('DELETE FROM applicants WHERE id=?', a.id)]);
  else throw new Err(400, 'This is not possible here.');
  await note(q, u.email, `applicant ${action}`, a.id); return { ok: true };
}
