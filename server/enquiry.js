// The contact form.
import { Err, body, str, sha, now, go, json } from './util.js';
import { limit } from './db.js';
export async function enquiry(req, q) {
  if (!(req.headers.get('content-type') || '').includes('json') && !(Number(req.headers.get('content-length')) <= 20000)) throw new Err(413, 'Too much data at once.');
  const plain = !(req.headers.get('content-type') || '').includes('json'), b = plain ? Object.fromEntries((await req.formData()).entries()) : await body(req, 20000);
  const ok = () => plain ? go('/contact/?sent=1') : json({ ok: true });
  if (b.website) return ok(); // only a robot fills the hidden field
  const v = { name: str(b.name, 80, { need: true, name: 'Your name' }), business: str(b.business, 120), phone: str(b.phone, 24, { need: true, name: 'The phone number' }), service: str(b.service, 80), message: str(b.message, 2000), page: str(b.page, 200) };
  const n = v.phone.replace(/\D/g, ''); if (n.length < 8 || n.length > 15 || !/^[+\d\s().-]+$/.test(v.phone)) throw new Err(400, 'Please check the phone number.');
  await limit(q, 'enquiry:' + (await sha(req.headers.get('cf-connecting-ip') || 'local')).slice(0, 16), 5, 900); await limit(q, 'enquiry:all', 200, 3600);
  const same = await q.one('SELECT id FROM enquiries WHERE phone=? AND message=? AND created_at>?', v.phone, v.message, now() - 600000);
  if (!same) await q.run('INSERT INTO enquiries (name,business,phone,service,message,page,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)', v.name, v.business, v.phone, v.service, v.message, v.page, now(), now());
  return ok();
}
