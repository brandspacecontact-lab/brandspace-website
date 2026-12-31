// Home page: the live 3D logo in the first screen, the joined steps and the sample portal. Nothing here is tied to scrolling.
import { createLogo } from './logo3d.js';

const d = document, $ = (s, r = d) => r.querySelector(s), $$ = (s, r = d) => [...r.querySelectorAll(s)];
const g = window.gsap, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const mix = (a, b, t) => a + (b - a) * t;

/* ---- the logo: turns once when it arrives, floats, looks at the mouse, turns again when you press it ---- */
async function logo() {
  const stage = $('[data-stage]'), canvas = $('canvas', stage), still = $('.hero-logo', stage), REST = [-.08, -.42, 0];
  const L = await createLogo(canvas, { maxDpr: innerWidth < 900 ? 1.75 : 2 }); let hero;
  const measure = () => { const W = canvas.clientWidth, H = canvas.clientHeight, c = canvas.getBoundingClientRect(), s = still.getBoundingClientRect(), z = s.width; hero = { fov: 2 * Math.atan(Math.tan(.26) * H / z), ox: (s.left - c.left + z / 2 - W / 2) / (W / 2), oy: -(s.top - c.top + z / 2 - H / 2) / (H / 2) }; };
  measure(); new ResizeObserver(measure).observe(stage); d.fonts?.ready.then(measure);
  const m = { x: 0, y: 0, tx: 0, ty: 0 }, k = { spin: 0, sweep: 9, turn: 0 }; let on = true, slow = 0, n = 0, last = performance.now();
  if (fine) addEventListener('pointermove', e => { m.tx = e.clientX / innerWidth * 2 - 1; m.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const view = () => ({ eye: [0, .2, 5], at: [0, 0, 0], ...hero });
  function frame(now) {
    if (!on) return; requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000), f = 1 - Math.exp(-dt * 5.4), s = now / 1000; last = now;
    if (dt > .024) slow++; if (++n === 60) { if (slow > 24 && L.dpr > 1) L.setDpr(Math.max(1, L.dpr * .75)); n = slow = 0; }
    m.x = mix(m.x, m.tx, f); m.y = mix(m.y, m.ty, f);
    L.draw({ ...view(), rot: [REST[0] + m.y * .13 + Math.sin(s * .7) * .022, REST[1] + m.x * .22 + Math.sin(s * .55) * .05 + k.spin + k.turn, 0], pos: [0, Math.sin(s * .9) * .016, 0], env: [m.x * .35, m.y * .12], sweep: k.sweep });
  }
  L.draw({ ...view(), rot: REST }); d.documentElement.classList.add('gl'); // the still picture hands over to the live one at the same size and angle
  requestAnimationFrame(frame);
  new IntersectionObserver(([e]) => { const v = e.isIntersecting; if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(frame); } on = v; }).observe(stage); // rests when you cannot see it
  let tl; const spin = delay => { if (tl?.isActive()) return; tl = g.timeline({ delay }).to(k, { spin: Math.PI * 2, duration: 2.1, ease: 'expo.inOut' }, 0).fromTo(k, { sweep: -2 }, { sweep: 2, duration: 1.5, ease: 'power2.inOut' }, .65).set(k, { sweep: 9, spin: 0 }); };
  spin(.15);
  let from = null, moved = false; // a finger turns it left and right; let go and it swings home
  still.addEventListener('click', () => { if (!moved) spin(0); });
  if (!fine) {
    const home = () => { if (from === null) return; from = null; g.to(k, { turn: 0, duration: 1.4, ease: 'elastic.out(1,.55)' }); };
    still.addEventListener('pointerdown', e => { from = e.clientX; moved = false; g.killTweensOf(k, 'turn'); });
    still.addEventListener('pointermove', e => { if (from === null) return; const x = e.clientX - from; if (Math.abs(x) > 6) moved = true; k.turn = Math.max(-1.3, Math.min(1.3, x * .011)); }, { passive: true });
    addEventListener('pointerup', home); addEventListener('pointercancel', home);
    setInterval(() => { if (on && from === null && !d.hidden) spin(0); }, 11000);
  }
  canvas.addEventListener('webglcontextlost', () => { on = false; d.documentElement.classList.remove('gl'); });
}
if (g && !calm && !navigator.connection?.saveData) {
  const go = () => (window.requestIdleCallback || setTimeout)(() => logo().catch(() => {}), { timeout: 1200 });
  d.prerendering ? d.addEventListener('prerenderingchange', go, { once: true }) : d.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
}

/* ---- the four steps, joined like the logo ---- */
const how = $('[data-how]');
if (how) {
  const path = $('.how-l path', how), svg = $('.how-l', how);
  const lay = () => { const b = how.getBoundingClientRect(), c = $$('.dot', how).map(e => { const r = e.getBoundingClientRect(); return `${(r.left + r.width / 2 - b.left).toFixed(1)} ${(r.top + r.height / 2 - b.top).toFixed(1)}`; }); svg.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`); path.setAttribute('d', 'M' + c.join('L')); };
  lay(); new ResizeObserver(lay).observe(how);
}

/* ---- the sample portal: its day plays once more when you point at it; on a phone, on a tap and every few seconds ---- */
const mock = $('[data-mock]');
if (mock && g && !calm) {
  const open = $$('.box.no', mock), box = $$('.box:not(.no)', mock), num = $('[data-n]', mock), ln = $('[data-line]', mock), set = v => { num.textContent = v; }; let tl;
  const run = () => {
    if (tl?.isActive()) return; if (tl) tl.revert();
    tl = g.timeline().call(set, [0], 0).fromTo(ln, { strokeDasharray: '1200 1200', strokeDashoffset: 1200 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, 0).from($('[data-end]', mock), { scale: 0, transformOrigin: '50% 50%', duration: .45, ease: 'back.out(2.4)' }, 1.45);
    box.forEach((b, i) => tl.fromTo(b, { '--on': 0 }, { '--on': 1, duration: .3, ease: 'back.out(2)' }, .15 + i * .32).from($('svg', b), { scale: 0, duration: .3, ease: 'back.out(2.6)' }, .22 + i * .32).call(set, [i + 1], .22 + i * .32));
    tl.to(open[0], { '--on': 1, duration: .32, ease: 'back.out(2)' }, 1.9).to($('svg', open[0]), { opacity: 1, duration: .15 }, 1.96).call(set, [4], 2);
  };
  if (fine) mock.addEventListener('pointerenter', run);
  else { let seen = false; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(mock); mock.addEventListener('click', run); setInterval(() => { if (seen && !d.hidden) run(); }, 6000); }
}
