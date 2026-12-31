// Comfort for every page. The page is complete without this file.
(() => {
  const d = document, $ = (s, r = d) => r.querySelector(s), $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* the small 3D logo turns only when the next page takes longer than a moment */
  const wait = $('#wait'); let t;
  d.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || !wait || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.origin !== location.origin || a.hasAttribute('download')) return;
    if (a.pathname === location.pathname) return;
    clearTimeout(t); t = setTimeout(() => wait.classList.add('on'), 350);
  });
  addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => wait?.classList.add('rdy'), { timeout: 3000 }));
  addEventListener('pageshow', () => { clearTimeout(t); wait?.classList.remove('on'); });

  /* 3D films: load and play only on screen */
  const play = (box, on) => {
    let v = $('video', box); const f = box.dataset.film; if (!f || calm || navigator.connection?.saveData) return;
    if (on && !v) { v = d.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto' }); v.setAttribute('aria-hidden', 'true'); v.width = v.height = 1200;
      v.style.cssText = 'position:absolute;inset:0;opacity:0;transition:opacity .4s'; v.innerHTML = `<source src="/media/${f}.webm" type="video/webm"><source src="/media/${f}.mp4" type="video/mp4">`; v.addEventListener('playing', () => { v.style.opacity = 1; }, { once: true }); box.append(v); }
    if (v) on ? v.play().catch(() => {}) : v.pause();
  };
  const seen = new IntersectionObserver(es => es.forEach(e => play(e.target, e.isIntersecting)), { rootMargin: '80px' });
  $$('.obj[data-film]:not([data-view])').forEach(b => seen.observe(b));

  /* services: the picture follows the line you are on */
  $$('.svc').forEach(box => {
    const rows = $$('[data-svc]', box), views = $$('[data-view]', box); if (!views.length) { rows.forEach(r => { r.addEventListener('pointerenter', () => fine && r.classList.add('on')); r.addEventListener('pointerleave', () => r.classList.remove('on')); }); return; } let now = '', vis = false;
    const set = s => { if (s === now) return; now = s; rows.forEach(r => r.classList.toggle('on', r.dataset.svc === s)); views.forEach(v => { const on = v.dataset.view === s; v.classList.toggle('on', on); if (matchMedia('(min-width:901px)').matches) play(v, on && vis); }); };
    rows.forEach(r => { r.addEventListener('pointerenter', () => fine && set(r.dataset.svc)); r.addEventListener('focus', () => set(r.dataset.svc)); });
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; const s = now || rows[0].dataset.svc; now = ''; set(s); }).observe($('.svc-view', box));
  });

  /* trades: the tile you point at opens */
  $$('.trades').forEach(b => { const ts = $$('.trade', b); ts.forEach(x => ['pointerenter', 'focus'].forEach(ev => x.addEventListener(ev, () => { if (ev === 'focus' || fine) ts.forEach(y => y.classList.toggle('on', y === x)); }))); });

  /* the form */
  $$('[data-form]').forEach(f => {
    const err = $('.err', f), b = $('button[type=submit]', f), label = b.textContent;
    const show = m => { err.textContent = m; err.hidden = !m; };
    f.addEventListener('submit', async e => {
      e.preventDefault(); show(''); let bad;
      for (const i of $$('[required]', f)) { const digits = i.type === 'tel' ? i.value.replace(/\D/g, '') : ''; const no = !i.value.trim() || (i.type === 'tel' && (digits.length < 8 || digits.length > 15)); i.setAttribute('aria-invalid', no); if (no && !bad) bad = i; }
      if (bad) { show(bad.dataset.bad); bad.focus(); return; }
      b.disabled = true; b.textContent = 'Sending';
      try {
        const r = await fetch('/api/enquiry', { method: 'POST', headers: { 'content-type': 'application/json', 'x-brandspace': '1' }, body: JSON.stringify({ ...Object.fromEntries(new FormData(f)), page: location.pathname }) });
        if (!r.ok) throw 0; const ok = $('[data-ok]', f).content.cloneNode(true); f.replaceChildren(ok); $('.form-ok', f).focus();
      } catch { show(err.dataset.err); b.disabled = false; b.textContent = label; }
    });
  });

  d.addEventListener('touchstart', () => {}, { passive: true }); // lets iPhones show the press on cards and buttons

  /* motion: it answers the mouse, never the scroll bar */
  const g = window.gsap; if (!g || calm) return;
  if (fine) $$('.art,[data-tilt]').forEach(box => { // near things move more than far things, like looking through a window
    const parts = $$('[data-near]', box).map(e => [g.quickTo(e, 'x', { duration: .7, ease: 'power3' }), g.quickTo(e, 'y', { duration: .7, ease: 'power3' }), +e.dataset.near * 7]); let r;
    box.addEventListener('pointerenter', () => { r = box.getBoundingClientRect(); });
    box.addEventListener('pointermove', e => { r ||= box.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; parts.forEach(([a, b, n]) => { a(-x * n * 2); b(-y * n * 2); }); }, { passive: true });
    box.addEventListener('pointerleave', () => { r = null; parts.forEach(([a, b]) => { a(0); b(0); }); });
  });

  /* a label that travels with the mouse over the work */
  const peek = $('.peek'); if (peek && fine) {
    const x = g.quickTo(peek, 'x', { duration: .45, ease: 'power3' }), y = g.quickTo(peek, 'y', { duration: .45, ease: 'power3' }); g.set(peek, { xPercent: -50, yPercent: -50, scale: .6 });
    $$('.tile .art').forEach(a => { a.addEventListener('pointermove', e => { x(e.clientX); y(e.clientY); }); a.addEventListener('pointerenter', e => { g.set(peek, { x: e.clientX, y: e.clientY }); g.to(peek, { autoAlpha: 1, scale: 1, duration: .3, ease: 'back.out(1.8)' }); }); a.addEventListener('pointerleave', () => g.to(peek, { autoAlpha: 0, scale: .6, duration: .2 })); });
  }
})();
