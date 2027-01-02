// Careers pages: motion, the turning 3D logo, and the profile builder. The words are complete without this file.
const d = document, $$ = (s, r = d) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

/* ---- the loader: only the turning logo, and only when something takes longer than a moment ---- */
const loader = d.querySelector('#wait'); let lt;
const wait = on => { clearTimeout(lt); if (on) lt = setTimeout(() => loader?.classList.add('on'), 300); else loader?.classList.remove('on'); };

/* ---- the 3D logo: turns all the time, leans to the finger or mouse, rests when off screen ---- */
async function logo(host) {
  if (calm || navigator.connection?.saveData) return;
  const { createLogo } = await import('./logo3d.js'), canvas = host.querySelector('canvas'), L = await createLogo(canvas, { maxDpr: innerWidth < 900 ? 1.25 : 1.75 });
  let seen = true, raf = 0, tx = 0, ty = 0, x = 0, y = 0;
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  let last = 0, count = 0, slow = 0;
  const t0 = performance.now(), frame = n => {
    raf = seen ? requestAnimationFrame(frame) : 0; if (n - last < 30) return; // about 30 pictures a second is plenty and leaves the phone free to scroll
    if (last && count++ < 40) { slow += n - last > 55; if (count === 40 && slow > 20) L.setDpr(.8); } last = n; const s = (n - t0) / 1000; x += (tx - x) * .06; y += (ty - y) * .06;
    const c = s % 7, k = c < 2.6 ? (p => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2)(c / 2.6) : 1; // one full turn, then a calm sway
    L.draw({ eye: [0, .2, 5], at: [0, 0, 0], fov: .52, rot: [-.08 + y * .16 + Math.sin(s * .8) * .05, -.42 + k * Math.PI * 2 + x * .35 + Math.sin(s * .6) * .12, 0], pos: [0, Math.sin(s * 1.1) * .04, 0], env: [x * .35 + s * .08, y * .12], sweep: c < 2.8 ? -2 + c * 1.5 : 9 });
  };
  frame(performance.now()); host.classList.add('is3d');
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(frame); }).observe(host);
}
// the words arrive first; the 3D starts after them so building it never stalls the headline
setTimeout(() => $$('[data-logo]').forEach(h => logo(h).catch(() => {})), 1400);

/* ---- motion that follows the page: reveals, words that light up, the moving band ---- */
if (!calm) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('off'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach((el, i) => { if (el.getBoundingClientRect().top > innerHeight) { el.style.transitionDelay = (i % 3) * 70 + 'ms'; el.classList.add('off'); el.addEventListener('transitionend', () => { el.style.transitionDelay = ''; }, { once: true }); io.observe(el); } });
  const big = d.querySelector('[data-words]'), band = d.querySelector('[data-band]'); let words = [], busy = false;
  if (big) { const t = big.textContent.split(' '); big.setAttribute('aria-label', t.join(' ')); big.replaceChildren(...t.flatMap(w => { const s = d.createElement('span'); s.textContent = w; s.setAttribute('aria-hidden', 'true'); return [s, ' ']; })); words = $$('span', big); big.classList.add('live'); }
  const move = () => {
    busy = false;
    if (big) { const r = big.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .9 - r.top) / (r.height + innerHeight * .35))); words.forEach((w, i) => w.classList.toggle('lit', i < p * words.length)); }
    if (band) [...band.children].forEach((row, i) => row.style.setProperty('--x', `${(i ? 1 : -1) * scrollY * .18 - (i ? 260 : 0)}px`));
  };
  addEventListener('scroll', () => { if (!busy) { busy = true; requestAnimationFrame(move); } }, { passive: true }); move();
  if (fine) $$('[data-tilt]').forEach(c => { c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.transform = `perspective(900px) rotateX(${((e.clientY - r.top) / r.height - .5) * -6}deg) rotateY(${((e.clientX - r.left) / r.width - .5) * 6}deg) translateY(-4px)`; }); c.addEventListener('pointerleave', () => { c.style.transform = ''; }); });
}

/* ---- thank-you page: the way back to the page they applied on ---- */
const backTo = d.querySelector('[data-back-to]'), from = new URLSearchParams(location.search).get('mode');
if (backTo && ['office', 'online'].includes(from)) backTo.href = `/careers/creative-media-intern-${from}/#apply`;

/* ---- the profile builder ---- */
async function builder(box) {
  const $ = s => box.querySelector(s), mode = box.dataset.mode;
  const form = $('form'), signin = $('[data-signin]'), said = $('.say-a'), err = $('.err'), file = $('#a-photo'), preview = $('[data-preview]'), initial = $('[data-initial]'), send = $('button[type=submit]'), back = $('[data-back]'), view = $('[data-view]'), stepsBox = $('[data-steps]');
  const steps = $$('.step', box), marks = $$('.prog li', box), el = form.elements;
  let photo = '', has = false, at = 0, sending = false;
  const say = t => { said.textContent = t; said.hidden = !t; };
  const fail = (t, field) => { // the message sits with the wrong field, or above the buttons, and is scrolled into view
    err.textContent = t; err.hidden = !t; if (!t) return;
    const near = field?.closest('.f, .pick'); near ? near.append(err) : $('.nav-b').before(err);
    field?.focus({ preventScroll: true }); (near || err).scrollIntoView({ block: 'center' });
  };
  const api = async (path, data) => {
    const r = await fetch('/api/careers/' + path, data ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-brandspace': '1' }, body: JSON.stringify(data) } : {});
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'That did not go through. Please try again.'); return j;
  };
  const show = i => {
    at = i; steps.forEach((s, n) => s.classList.toggle('on', n === i)); marks.forEach((m, n) => { m.classList.toggle('ok', n < i); n === i ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current'); });
    $('.bar i').style.setProperty('--p', `${(i + 1) / steps.length * 100}%`); back.hidden = !i; send.textContent = i < steps.length - 1 ? 'Next' : has ? 'Update application' : 'Send application';
  };
  const live = () => { // the card fills itself as you type
    const name = el.name.value.trim(), about = el.about.value.trim(), tag = (k, t) => { const n = $(`[data-live=${k}]`); n.textContent = t; n.hidden = !t; };
    $('[data-live=name]').textContent = name || 'Your name'; $('[data-live=about]').textContent = about || 'A few words about you will show here.';
    initial.textContent = name ? [...name][0].toUpperCase() : '+'; tag('age', el.age.value ? `${el.age.value} years` : ''); tag('portfolio', el.portfolio.value.startsWith('https://') ? 'Portfolio added' : '');
  };
  const picture = src => { preview.src = src; preview.hidden = !src; initial.hidden = !!src; };
  form.addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); if (!err.hidden && e.target !== file) fail(''); live(); });

  file.addEventListener('change', async () => {
    fail(''); photo = ''; if (!has) picture(''); const f = file.files[0]; if (!f) return;
    wait(true);
    try {
      const img = await createImageBitmap(f, { imageOrientation: 'from-image' }), side = Math.min(img.width, img.height), size = Math.min(640, side), c = d.createElement('canvas'); c.width = c.height = size;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      let url, q = .86; do { url = c.toDataURL('image/jpeg', q); q -= .12; } while (url.length > 280000 && q > .3);
      photo = url.split(',')[1]; picture(url);
    } catch { file.value = ''; fail('This picture could not be opened. Please choose a JPG, PNG or WebP file.', file); }
    wait(false);
  });

  // [step, field, is it wrong, message]
  const rules = () => [
    [0, file, !photo && !has, 'Please add a profile photo.'],
    [0, el.name, !el.name.value.trim(), 'Please write your name.'],
    [1, el.phone, (n => n < 8 || n > 15)(el.phone.value.replace(/\D/g, '').length), 'Please check the phone number.'],
    [1, el.age, !(Number(el.age.value) >= 18 && Number(el.age.value) <= 99), 'You need to be 18 or over to apply.'],
    [1, el.portfolio, el.portfolio.value && !el.portfolio.value.startsWith('https://'), 'The portfolio link must start with https://'],
    [2, el.about, !el.about.value.trim(), 'Please write a little about yourself.'],
    [2, el.consent, !el.consent.checked, 'Please tick the box that lets us store your details.'],
  ];
  const stop = upto => { const r = rules().find(x => x[0] <= upto && x[2]); if (!r) return false; const [step, field, , text] = r; if (step !== at) show(step); field.setAttribute('aria-invalid', 'true'); fail(text, field); return true; };
  back.addEventListener('click', () => { fail(''); show(at - 1); });
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (sending) return; fail(''); say('');
    if (at < steps.length - 1) { if (!stop(at)) { show(at + 1); form.querySelector('.panel').scrollIntoView({ block: 'start' }); steps[at].querySelector('input,textarea').focus({ preventScroll: true }); } return; }
    if (stop(2)) return;
    sending = true; send.disabled = true; send.textContent = 'Sending'; wait(true);
    try {
      await api('apply', { name: el.name.value, phone: el.phone.value, mode: el.mode.value, age: Number(el.age.value), portfolio: el.portfolio.value.trim(), about: el.about.value, consent: el.consent.checked, team: el.team.checked, photo });
      location.assign('/careers/thank-you/?mode=' + mode); return;
    } catch (x) { fail(x.message); }
    sending = false; send.disabled = false; wait(false); show(at);
  });
  $('[data-out]').addEventListener('click', async () => { try { await api('out', {}); location.replace(location.pathname); } catch (x) { fail(x.message); } });
  $('[data-edit]').addEventListener('click', () => { view.hidden = true; stepsBox.hidden = false; file.disabled = false; say(''); show(0); el.name.focus({ preventScroll: true }); });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); // coming back from the thank-you page

  const words = { again: 'The sign-in did not finish. Please try again.', cancelled: 'The sign-in was cancelled. You can try again.', setup: 'Sign-in with Google is not switched on yet. Please WhatsApp us.' }, word = new URLSearchParams(location.search).get('say');
  if (words[word]) { say(words[word]); history.replaceState(null, '', location.pathname + location.hash); }
  wait(location.hash === '#apply');
  try {
    const me = await api('me');
    if (me.signedIn) {
      const a = me.application; $('[data-email]').textContent = me.email; el.name.value = a?.name || me.name || '';
      if (a) {
        for (const k of ['phone', 'age', 'about', 'portfolio']) el[k].value = a[k] ?? ''; el.consent.checked = true; el.team.checked = !!a.consent_team;
        has = true; picture('/api/careers/photo?v=' + a.updated_at); view.hidden = false; stepsBox.hidden = true; file.disabled = true;
        if (a.mode !== mode) { $('[data-view-note]').textContent = `You applied for the ${a.mode} internship. If you edit and send it here, your choice changes to the ${mode} internship.`; $('.pplace').textContent = a.mode === 'office' ? 'Kalyan office' : 'Online'; $('[data-edit]').addEventListener('click', () => { $('.pplace').textContent = mode === 'office' ? 'Kalyan office' : 'Online'; say(`Sending this changes your choice to the ${mode} internship.`); }); }
      }
      signin.hidden = true; form.hidden = false; live();
      if (location.hash === '#apply') box.scrollIntoView();
    }
  } catch {}
  wait(false);
}
const box = d.querySelector('[data-apply]'); if (box) builder(box);
