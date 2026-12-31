// The sign-in screen with the live 3D logo.
import { $, calm } from './ui.js';
const SAY = { no: 'This Google account has no invitation yet. Ask your Brandspace contact to add your email, or choose another account.', again: 'The sign-in did not finish. Please try again.', cancelled: 'The sign-in was cancelled. You can try again.', setup: 'Sign-in with Google is not switched on yet.', out: 'You are signed out.' };
export async function enter(word) {
  const b = $('#login'), say = $('#say'), w = word || new URLSearchParams(location.search).get('say'); b.hidden = false; $('#app').hidden = true;
  if (SAY[w]) { say.textContent = SAY[w]; say.hidden = false; if (location.search) history.replaceState(null, '', location.pathname); }
  document.documentElement.classList.add('in');
  if (calm || innerWidth < 900 || navigator.connection?.saveData) return;
  try { const { createLogo } = await import('./logo3d.js'); spin(await createLogo($('canvas', b), {}), $('.login-r', b)); } catch {}
}
export function spin(L, host, { turn = 1 } = {}) { // the logo floats, follows the mouse and turns once now and then
  const m = { x: 0, y: 0, tx: 0, ty: 0 }; let on = true, raf, t0 = performance.now(); host.classList.add('is3d');
  addEventListener('pointermove', e => { m.tx = e.clientX / innerWidth * 2 - 1; m.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const E = t => t < .5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2, f = n => { if (!on) return; raf = requestAnimationFrame(f); const s = (n - t0) / 1000, c = s % 9, k = turn * E(Math.min(1, c / 2.4)); m.x += (m.tx - m.x) * .06; m.y += (m.ty - m.y) * .06;
    L.draw({ eye: [0, .2, 5], at: [0, 0, 0], fov: .52, ox: 0, oy: 0, rot: [-.08 + m.y * .13 + Math.sin(s * .7) * .03, -.42 + m.x * .3 + Math.sin(s * .55) * .08 + k * Math.PI * 2, 0], pos: [0, Math.sin(s * .9) * .03, 0], env: [m.x * .35 + s * .05, m.y * .12], sweep: c < 2.6 ? -2 + c * 1.6 : 9 }); };
  raf = requestAnimationFrame(f);
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { on = true; requestAnimationFrame(f); } on = e.isIntersecting; }).observe(host);
  return () => { t0 = performance.now(); };
}
