// Apply form: shows after Google sign-in, shrinks the photo here, sends it all as one request.
const box = document.querySelector('[data-apply]'), $ = s => box.querySelector(s);
const form = $('form'), signin = $('[data-signin]'), said = $('.say-a'), err = $('.err'), file = $('#a-photo'), preview = $('[data-preview]'), send = $('button[type=submit]');
let photo = '', has = false;
const say = t => { said.textContent = t; said.hidden = !t; }, fail = (t, field) => { // the message sits with the wrong field, or above the button, and is scrolled into view
  err.textContent = t; err.hidden = !t; if (!t) return;
  const near = field?.closest('.f, .pick'); near ? near.append(err) : send.before(err);
  field?.focus({ preventScroll: true }); (near || err).scrollIntoView({ block: 'center' });
};
const api = async (path, data) => {
  const r = await fetch('/api/careers/' + path, data ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-brandspace': '1' }, body: JSON.stringify(data) } : {});
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'That did not go through. Please try again.'); return j;
};
const WORDS = { again: 'The sign-in did not finish. Please try again.', cancelled: 'The sign-in was cancelled. You can try again.', setup: 'Sign-in with Google is not switched on yet. Please WhatsApp us.' };

file.addEventListener('change', async () => {
  fail(''); photo = ''; preview.hidden = !has; const f = file.files[0]; if (!f) return;
  try {
    const img = await createImageBitmap(f, { imageOrientation: 'from-image' }), side = Math.min(img.width, img.height), size = Math.min(640, side), c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
    let url, q = .86; do { url = c.toDataURL('image/jpeg', q); q -= .12; } while (url.length > 280000 && q > .3);
    photo = url.split(',')[1]; preview.src = url; preview.hidden = false;
  } catch { file.value = ''; fail('This picture could not be opened. Please choose a JPG, PNG or WebP file.', file); }
});

form.addEventListener('submit', async e => {
  e.preventDefault(); fail(''); say(''); const el = form.elements; let bad, why = '';
  for (const i of form.querySelectorAll('input:not([type=file]),textarea')) i.removeAttribute('aria-invalid');
  const check = (i, no, text) => { if (no && !bad) { bad = i; why = text; i.setAttribute('aria-invalid', 'true'); } };
  const digits = el.phone.value.replace(/\D/g, '');
  check(el.name, !el.name.value.trim(), 'Please write your name.');
  check(el.phone, digits.length < 8 || digits.length > 15, 'Please check the phone number.');
  check(el.age, !(Number(el.age.value) >= 18 && Number(el.age.value) <= 99), 'You need to be 18 or over to apply.');
  check(el.portfolio, el.portfolio.value && !el.portfolio.value.startsWith('https://'), 'The portfolio link must start with https://');
  check(el.about, !el.about.value.trim(), 'Please write a little about yourself.');
  check(file, !photo && !has, 'Please add a profile photo.');
  check(el.consent, !el.consent.checked, 'Please tick the box that lets us store your details.');
  if (bad) { fail(why, bad); return; }
  send.disabled = true; send.textContent = 'Sending';
  try {
    const r = await api('apply', { name: el.name.value, phone: el.phone.value, mode: el.mode.value, age: Number(el.age.value), portfolio: el.portfolio.value.trim(), about: el.about.value, consent: el.consent.checked, team: el.team.checked, photo });
    has = true; photo = ''; say(r.updated ? 'Your application is updated.' : 'Thank you. Your application has reached us.'); said.scrollIntoView({ block: 'center' });
  } catch (x) { fail(x.message); }
  send.disabled = false; send.textContent = has ? 'Update application' : 'Send application';
});
$('[data-out]').addEventListener('click', async () => { try { await api('out', {}); location.href = location.pathname + '#apply'; location.reload(); } catch (x) { fail(x.message); } });

const word = new URLSearchParams(location.search).get('say'); if (WORDS[word]) { say(WORDS[word]); history.replaceState(null, '', location.pathname + location.hash); }
try {
  const me = await api('me');
  if (me.signedIn) {
    const a = me.application, el = form.elements; $('[data-email]').textContent = me.email; el.name.value = a?.name || me.name || '';
    if (a) {
      for (const k of ['phone', 'age', 'about', 'portfolio']) el[k].value = a[k] ?? ''; el.consent.checked = true; el.team.checked = !!a.consent_team;
      has = true; preview.src = '/api/careers/photo?v=' + a.updated_at; preview.hidden = false; send.textContent = 'Update application'; const here = box.dataset.mode, words = m => m === 'office' ? 'office' : 'online';
      say(a.mode === here ? 'You have already applied. Change anything and send it again.' : `You applied for the ${words(a.mode)} internship. Sending this form changes your choice to the ${words(here)} internship.`);
    }
    signin.hidden = true; form.hidden = false;
  }
} catch {}
