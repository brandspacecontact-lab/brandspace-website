// Every public page. Words come from src/content (Meera), titles and questions from Kabir's plan.
import { HOST, TEL, TEL_T, ADDRESS, MAP, INSTA, HOURS, ENTITY, wa, esc, text, rich, paras, pic, has, I, tick } from './lib.mjs';
import { BUSINESS } from './layout.mjs';

const BIZ = { '@type': 'ProfessionalService', '@id': HOST + '/#business', name: 'Brandspace', url: HOST + '/', logo: HOST + '/img/icon-512.png' }, slugOf = n => n.toLowerCase().replace(/[^a-z]+/g, '-'), PERSON = n => ({ '@type': 'Person', '@id': `${HOST}/about/#${slugOf(n)}`, name: n, url: `${HOST}/about/#${slugOf(n)}` });
const waBtn = (t, label = 'WhatsApp us') => `<a class="btn" href="${wa(t)}" rel="noopener">${I.wa}${label}</a>`;
const srcs = l => l?.length ? `<section class="sec wrap srcs"><h2>Sources</h2><ul>${l.map(x => `<li><a href="${text(x.u)}" rel="noopener" target="_blank">${text(x.t)}</a></li>`).join('')}</ul></section>` : '';
const faqs = (h, list, side = '') => list?.length ? `<section class="sec wrap"><div class="qa"><div><h2>${text(h)}</h2>${side}</div><div class="qs">${list.map((f, i) => `<details${i ? '' : ' open'}><summary><h3>${text(f.q)}</h3></summary><p>${rich(f.a)}</p></details>`).join('')}</div></div></section>` : '';
const call = (h, t) => `<section class="sec wrap"><div class="call"><h2>${text(h)}</h2><div class="acts" style="margin:0">${waBtn(t)}<a class="go nb" href="tel:${TEL}">${TEL_T}</a></div></div></section>`;
const mint = s => ['meta-ads', 'google-business-profile', 'digital-branding', 'google-ads'].includes(s);
// Nikhil's moving 3D object for a service: still picture first, film only when it is on screen
const obj = (slug, alt, { eager = false } = {}) => {
  const film = has(`media/${slug}.webm`) || has(`media/${slug}.mp4`), im = has(`img/svc/${slug}-600.avif`) ? pic(`svc/${slug}`, 1200, 1200, alt, { widths: [600, 1200], sizes: '(max-width:1000px) 92vw, 40vw', eager }) : '';
  return `<div class="obj${mint(slug) ? ' m' : ''}"${film ? `${has(`media/${slug}.webm`) ? ` data-film="${slug}"` : ''}` : ''}>${im}</div>`;
};
const cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
const th = p => { const g = /services\/([\w-]+)/.exec(p.service || '')?.[1]; return g && has(`img/svc/${g}-600.avif`) ? `<span class="th">${pic(`svc/${g}`, 600, 600, '', { widths: [600], sizes: '200px' })}</span>` : ''; };
const logoArt = `<div class="obj logo-a">${pic('hero-logo', 1200, 1200, 'The Brandspace logo as a shiny 3D object', { widths: [800, 1200], sizes: '(max-width:1000px) 92vw, 40vw', eager: true })}</div>`;
const SHOTS = { 'casa-de-grande': '', 'bar-code': 'm' };
const art = (p, eager) => `<div class="art ${SHOTS[p.id] || ''}"><div class="d" data-near="1">${pic(`work/${p.id}-desk`, 1400, 875, `${p.name} website on a computer`, { widths: [800, 1400], sizes: '(max-width:760px) 105vw, 60vw', eager })}</div><div class="p" data-near="3">${pic(`work/${p.id}-phone`, 560, 1212, `${p.name} website on a phone`, { widths: [360, 560], sizes: '(max-width:760px) 32vw, 18vw' })}</div></div>`;
const photo = (name, alt, o = {}) => pic(`photo/${name}`, o.w || 1600, o.h || 1000, alt, { widths: o.widths || [800, 1600], sizes: o.sizes || '100vw', ...o });
export const PHOTOS = {};
const owed = l => l.map(n => PHOTOS['ind-' + n.slug]?.creditTall).filter(Boolean).map(c => `<p class="photo-c">${rich(c)}</p>`).join('');

/* ---------------- home ---------------- */
function mock() {
  const t = [['Morning reel is live', 1], ['Google profile: new photos added', 1], ['Slow pictures on the home page fixed', 1], ['Service page for October: writing', 0], ['Ad enquiries checked with your team', 0]];
  return `<div class="mock" data-mock role="img" aria-label="Sample view of the client portal: today's tasks with ticks and this week's plan">
<div class="mock-t"><span>Your business</span><span>Sample view</span></div>
<h3 aria-hidden="true">Good morning. <span class="nb"><span data-n>3</span> of 5 done today.</span></h3>
<div class="mock-g" aria-hidden="true"><div class="mock-c"><h4>Today</h4><ul class="mock-l">${t.map(([n, d]) => `<li><span class="box${d ? '' : ' no'}">${I.tick}</span>${n}</li>`).join('')}</ul></div>
<div class="mock-c"><h4>This week</h4><div class="week">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => `<i class="${i < 3 ? 'd' : i === 3 ? 't' : ''}">${d}</i>`).join('')}</div><h4 style="margin-top:20px">September goal</h4><p>More calls from Google Maps</p></div>
<div class="mock-c mock-ch"><h4>Website visits</h4><svg viewBox="0 0 600 120"><path d="M4 100 C60 96 80 84 130 86 S200 70 250 74 300 52 350 56 420 40 470 34 540 22 596 12 V118 H4Z" fill="#EFEBFF"/><path data-line d="M4 100 C60 96 80 84 130 86 S200 70 250 74 300 52 350 56 420 40 470 34 540 22 596 12" fill="none" stroke="#000" stroke-width="4" stroke-linecap="round"/><circle data-end cx="596" cy="12" r="8" fill="#8ADFB1" stroke="#000" stroke-width="3"/></svg></div></div></div>`;
}
export function home({ home: c, services, industries, work }) {
  const says = [
    `<div class="say">${I.find}<span>clinic near me</span></div>`,
    `<div class="say bub dm">${I.heart}<span>Saw your reel. Open on Sunday?</span></div>`,
    `<div class="say bub">${I.spark}<span>Which cafe in Kalyan should I try?</span></div>`,
  ];
  const nodes = ['nodeT', 'nodeR', 'nodeB'], alts = ['Google', 'social media', 'AI chat'];
  const how = ['look', 'plan', 'do', 'report'];
  return {
    title: c.title, description: c.description, home: true, js: ['home.js'], ld: [BUSINESS, { '@type': 'WebSite', '@id': HOST + '/#website', url: HOST + '/', name: 'Brandspace', inLanguage: 'en-IN', publisher: BIZ }],
    preload: `<link rel="preload" as="image" type="image/avif" href="/img/hero-logo-800.avif" imagesrcset="/img/hero-logo-800.avif 800w, /img/hero-logo-1200.avif 1200w" imagesizes="(max-width:900px) clamp(150px,calc(100svh - 420px),94vw), min(42vw,60svh)" fetchpriority="high">\n`,
    body: `<div class="stage" data-stage>
<div class="stage-gl" aria-hidden="true"><canvas></canvas></div>
<section class="hero"><div class="wrap hero-in">
<h1><span class="l"><span>Good businesses</span></span> <span class="l"><span>deserve to</span></span> <span class="l"><span class="mark">be found.</span></span></h1>
<div class="hero-side"><p>${text(c.sub)}</p><div class="hero-act">${waBtn()}<a class="go" href="/work/">See our work</a></div></div>
</div><div class="hero-logo">${pic('hero-logo', 1200, 1200, 'The Brandspace logo as a shiny 3D object: a green speech bubble with a play sign, joined to three dots', { widths: [800, 1200], sizes: '(max-width:900px) clamp(150px,calc(100svh - 420px),94vw), min(42vw,60svh)', eager: true })}</div></section>
</div>

<section class="sec wrap" aria-labelledby="places"><h2 id="places" class="places-h">${text(c.places_h)}</h2>
<div class="places">${c.places.map((p, i) => `<article class="place" data-tilt><div class="place-t"><span class="k">${text(p.k)}</span><h3>${text(p.h)}</h3><p>${rich(p.p)}</p></div><div class="place-a" aria-hidden="true"><div class="place-i" data-near="2">${pic(`dots/${nodes[i]}`, 1400, [1200, 800, 1095][i], '', { widths: [700, 1400], sizes: '(max-width:900px) 92vw, 50vw' })}</div>${says[i]}</div></article>`).join('\n')}</div></section>

<section class="sec wrap"><div class="sec-h"><h2>${text(c.services_h)}</h2><p>${rich(c.services_p)}</p></div>
<div class="svc"><div class="svc-list">${services.map((s, i) => `<a href="/services/${s.slug}/" data-svc="${s.slug}"${i ? '' : ' class="on"'}><h3>${text(s.name)}</h3><p>${text(s.short)}</p>${has(`img/svc/${s.slug}-600.avif`) ? `<img src="/img/svc/${s.slug}-600.avif" width="300" height="300" alt="" loading="lazy">` : ''}</a>`).join('')}</div>
<div class="svc-view" aria-hidden="true">${services.map((s, i) => has(`img/svc/${s.slug}-600.avif`) ? `<div class="obj${mint(s.slug) ? ' m' : ''}${i ? '' : ' on'}"${has(`media/${s.slug}.webm`) ? ` data-film="${s.slug}"` : ''} data-view="${s.slug}">${pic(`svc/${s.slug}`, 1200, 1200, '', { widths: [600, 1200], sizes: '40vw' })}</div>` : '').join('')}</div></div>
<p class="acts"><a class="go" href="/services/">See all services</a></p></section>

<section class="sec wrap"><div class="portal-p"><div><h2>${text(c.portal.h)}</h2><p class="lead">${rich(c.portal.p)}</p><ul class="pts">${c.portal.points.map(p => `<li>${tick}<div><b>${text(p.t)}</b>${rich(p.d)}</div></li>`).join('')}</ul><p class="acts"><a class="btn line" href="/portal/">Client login</a></p></div>${mock()}</div></section>

<section class="sec wrap"><div class="sec-h"><h2>${text(c.industries_h)}</h2><p>${rich(c.industries_p)}</p></div>
<div class="trades">${industries.map((n, i) => { const p = PHOTOS['ind-' + n.slug]; return `<a class="trade${i ? '' : ' on'}" href="/industries/${n.slug}/">${p ? pic(`photo/ind-${n.slug}-t`, 900, 1125, p.alt, { widths: [600, 900], sizes: '(max-width:760px) 62vw, 45vw' }) : ''}<span>${text(n.name)}</span></a>`; }).join('')}</div>${owed(industries)}
<p class="acts"><a class="go" href="/industries/">Marketing for your industry</a></p></section>

<section class="sec wrap"><div class="sec-h"><h2>${text(c.how_h)}</h2></div>
<ol class="how" data-how><svg class="how-l" aria-hidden="true" preserveAspectRatio="none"><path/></svg>${c.how.map((h, i) => `<li><img class="dot" src="/img/dots/${how[i]}.avif" width="256" height="256" alt="" loading="lazy"><h3>${text(h.t || h.h || h.k)}</h3><p>${rich(h.d || h.p)}</p></li>`).join('')}</ol></section>

<section class="sec wrap"><div class="box-l"><h2>${text(c.honest_h)}</h2><div><p class="lead">${rich(c.honest_p)}</p><p class="note">${text(c.note)}</p></div></div></section>
${faqs(c.faq_h, c.faqs)}
${contactBox({ h: c.contact_h, p: c.contact_p, services })}
<section class="wrap" style="padding-top:var(--sec)"><p class="lead">${rich(c.definition || ENTITY)} <a class="nb" href="/digital-marketing-agency-kalyan/">Our Kalyan office</a></p></section>`,
  };
}
let F = {};
export const setForm = f => { F = { ...f, ...f?.labels }; };
function contactBox({ h, p, services, pick = '', h1 = false }) {
  const g = (k, d) => text(F[k] || d);
  return `<section class="sec wrap" id="contact"><div class="box-m"><div><h${h1 ? 1 : 2}>${text(h)}</h${h1 ? 1 : 2}><p class="lead" style="margin-top:1em">${rich(p)}</p>
<div class="nap"><p><a class="tel" href="tel:${TEL}">${TEL_T}</a></p><p><b>Office</b><a href="${esc(MAP)}" rel="noopener">${esc(ADDRESS)}</a></p><p><b>Hours</b>${text(HOURS)}</p><p><b>Instagram</b><a href="${INSTA}" rel="noopener">@brandspaces.in</a></p></div></div>
<form class="form" action="/api/enquiry" method="post" data-form novalidate>
<div class="f"><label for="f-name">${g('name', 'Your name')}</label><input id="f-name" name="name" autocomplete="name" required maxlength="80" data-bad="${text(F.field_errors?.name || 'Please write your name.')}"></div>
<div class="f"><label for="f-biz">${g('business', 'Business name')}</label><input id="f-biz" name="business" autocomplete="organization" maxlength="120"></div>
<div class="f"><label for="f-tel">${g('phone', 'Phone or WhatsApp')}</label><input id="f-tel" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="24" data-bad="${text(F.field_errors?.phone || 'Please check the phone number.')}"></div>
<div class="f"><label for="f-svc">${g('service', 'What do you need help with?')}</label><select id="f-svc" name="service">${[...services.map(s => s.name), 'Not sure yet'].map(n => `<option${n === (pick || 'Not sure yet') ? ' selected' : ''}>${text(n)}</option>`).join('')}</select></div>
<div class="f w"><label for="f-msg">${g('message', 'Message')}</label><textarea id="f-msg" name="message" maxlength="2000" placeholder="${g('hint', 'What is happening now, and what would you like instead?')}"></textarea></div>
<div class="hp" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
<p class="err" role="alert" hidden data-err="${g('error', 'That did not go through. Please try again, or WhatsApp us.')}"></p>
<button class="btn w" type="submit">${g('button', 'Send')}</button>
<small>${rich(F.consent || 'We use these details only to answer you. See our [privacy policy](/privacy-policy/).')}</small>
<template data-ok><div class="form-ok w" tabindex="-1"><h3>${g('thanks_h', 'Thank you.')}</h3><p style="margin-top:.6em">${g('thanks', 'Your message has reached us.')}</p></div></template>
</form></div></section>`;
}

/* ---------------- services ---------------- */
const relates = (l, all) => `<section class="sec wrap"><h2 class="sub-h">Read next</h2><div class="links">${[...new Map([...(l || []), all].map(x => [x.href, x])).values()].map(x => `<a href="${esc(x.href)}">${text(cap(x.text))}</a>`).join('')}</div></section>`;
export const service = (s, { services }) => ({
  title: s.title, description: s.description, share: `services-${s.slug}`, trail: [['Home', '/'], ['Services', '/services/'], [s.name, `/services/${s.slug}/`]],
  ld: [{ '@type': 'Service', '@id': `${HOST}/services/${s.slug}/#service`, name: s.name, serviceType: s.name, description: s.answer, url: `${HOST}/services/${s.slug}/`, provider: BIZ, areaServed: BUSINESS.areaServed }],
  body: `<section class="page-h wrap"><div class="split"><div><h1>${text(s.h1)}</h1><p class="lead">${rich(s.answer)}</p><div class="acts">${waBtn(`Hello Brandspace, I would like to talk about ${s.name}.`)}<a class="go nb" href="tel:${TEL}">${TEL_T}</a></div></div>${obj(s.slug, '', { eager: true })}</div></section>
<section class="sec wrap"><h2 class="sub-h">What is included</h2><ul class="gives">${s.included.map(x => `<li>${tick}<div><h3>${x.link ? `<a href="${x.link}">${text(x.t)}</a>` : text(x.t)}</h3><p>${rich(x.d)}</p></div></li>`).join('')}</ul></section>
<section class="sec wrap"><div class="two"><div><h2>When it is the right choice</h2>${paras(s.good)}</div><div><h2>What we cannot promise</h2>${paras(s.honest)}</div></div></section>
${faqs(`Questions about ${s.name}`, s.faqs)}${srcs(s.sources)}
${relates(s.links, { href: '/services/', text: 'all services' })}
${call(s.cta, `Hello Brandspace, I would like to talk about ${s.name}.`)}`,
});
export const servicesPage = (c, { services }) => ({
  title: c.title, description: c.description, share: 'services', trail: [['Home', '/'], ['Services', '/services/']],
  ld: [{ '@type': 'ItemList', name: 'Brandspace services', itemListElement: services.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: `${HOST}/services/${s.slug}/` })) }],
  body: `<section class="page-h wrap plain"><h1>${text(c.h1)}</h1><p class="lead">${rich(c.answer)}</p></section>
<section class="sec wrap" style="padding-top:clamp(48px,6vw,96px)"><div class="svc all"><div class="svc-list">${services.map((s, i) => `<a href="/services/${s.slug}/" data-svc="${s.slug}"><h2 style="display:contents"><span class="vh">Service: </span></h2><h3>${text(s.name)}</h3><p>${text(s.short)}</p>${has(`img/svc/${s.slug}-600.avif`) ? `<img src="/img/svc/${s.slug}-600.avif" width="300" height="300" alt="" loading="lazy">` : ''}</a>`).join('').replaceAll('<h2 style="display:contents"><span class="vh">Service: </span></h2>', '').replaceAll('<h3>', '<h2>').replaceAll('</h3>', '</h2>')}</div></div></section>
${sections(c.sections)}
${faqs(c.faq_h || 'Choosing a service', c.faqs)}
${call(c.cta || 'Not sure which one? Ask us.', 'Hello Brandspace, I am not sure which service I need.')}`,
});
const sections = list => (list || []).map(s => `<section class="sec wrap"${s.id ? ` id="${esc(s.id)}"` : ''}><h2 class="sub-h">${text(s.h2)}</h2>${s.text?.length ? `<div class="prose lead">${paras(s.text)}</div>` : ''}${s.list?.length ? `<ul class="rows"${s.text?.length ? ' style="margin-top:clamp(28px,3vw,48px)"' : ''}>${s.list.map(x => `<li><h3>${x.link ? `<a href="${x.link}">${text(x.t)}</a>` : text(x.t)}</h3><p>${rich(x.d)}</p></li>`).join('')}</ul>` : ''}</section>`).join('\n');

/* ---------------- industries ---------------- */
export const industry = (s) => { const p = PHOTOS['ind-' + s.slug]; return {
  title: s.title, description: s.description, share: `industries-${s.slug}`, trail: [['Home', '/'], ['Industries', '/industries/'], [s.name, `/industries/${s.slug}/`]],
  ld: [{ '@type': 'Service', name: s.h1, serviceType: 'Digital marketing', description: s.answer, url: `${HOST}/industries/${s.slug}/`, provider: BIZ, audience: { '@type': 'BusinessAudience', audienceType: s.name }, areaServed: BUSINESS.areaServed }],
  body: `<section class="page-h wrap plain"><h1>${text(s.h1)}</h1><p class="lead">${rich(s.answer)}</p><div class="acts">${waBtn(`Hello Brandspace, I would like to talk about marketing for my business (${s.name}).`)}<a class="go nb" href="tel:${TEL}">${TEL_T}</a></div>
${p ? `<div class="wide">${photo(`ind-${s.slug}-w`, p.altWide, { h: 784, sizes: '96vw', eager: true })}</div>${p.credit ? `<p class="photo-c">${rich(p.credit)}</p>` : ''}` : ''}</section>
<section class="sec wrap"><h2 class="sub-h">What usually goes wrong</h2><ul class="rows">${(s.problems || []).map(x => `<li><h3>${text(x.t)}</h3><p>${rich(x.d)}</p></li>`).join('')}</ul></section>
<section class="sec wrap"><h2 class="sub-h">What we do about it</h2><ul class="gives">${s.included.map(x => `<li>${tick}<div><h3>${x.link ? `<a href="${x.link}">${text(x.t)}</a>` : text(x.t)}</h3><p>${rich(x.d)}</p></div></li>`).join('')}</ul></section>
<section class="sec wrap"><div class="two"><div><h2>When we are a good fit</h2>${paras(s.good)}</div><div><h2>What we cannot promise</h2>${paras(s.honest)}</div></div></section>
${faqs(`Questions from ${s.name.toLowerCase()}`, s.faqs)}${srcs(s.sources)}
${relates(s.links, { href: '/industries/', text: 'all industries' })}
${call(s.cta, `Hello Brandspace, I would like to talk about marketing for my business (${s.name}).`)}`,
}; };
export const industriesPage = (c, { industries }) => ({
  title: c.title, description: c.description, share: 'industries', trail: [['Home', '/'], ['Industries', '/industries/']],
  ld: [{ '@type': 'ItemList', name: 'Industries Brandspace works with', itemListElement: industries.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: `${HOST}/industries/${s.slug}/` })) }],
  body: `<section class="page-h wrap plain"><h1>${text(c.h1)}</h1><p class="lead">${rich(c.answer)}</p></section>
<section class="wrap" style="padding-top:clamp(40px,5vw,80px)"><div class="trades">${industries.map((n, i) => { const p = PHOTOS['ind-' + n.slug]; return `<a class="trade${i ? '' : ' on'}" href="/industries/${n.slug}/">${p ? pic(`photo/ind-${n.slug}-t`, 900, 1125, p.alt, { widths: [600, 900], sizes: '(max-width:760px) 62vw, 45vw', eager: i === 0 }) : ''}<span>${text(n.name)}</span></a>`; }).join('')}</div>${owed(industries)}</section>
<section class="sec wrap"><h2 class="sub-h">What changes from trade to trade</h2><ul class="rows">${industries.map(n => `<li><h3><a href="/industries/${n.slug}/">Marketing for ${text(n.name.toLowerCase())}</a></h3><p>${text(n.short)}</p></li>`).join('')}</ul></section>
${sections(c.sections)}${faqs(c.faq_h || 'Before you choose', c.faqs)}${call(c.cta || 'Tell us about your trade.')}`,
});

/* ---------------- work, about, contact, Kalyan ---------------- */
export const workPage = c => ({
  title: c.title, description: c.description, share: 'work', trail: [['Home', '/'], ['Our work', '/work/']],
  ld: [{ '@type': 'CollectionPage', name: c.h1, url: HOST + '/work/', about: BIZ, mainEntity: { '@type': 'ItemList', itemListElement: c.projects.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${HOST}/work/#${p.id}` })) } }],
  body: `<section class="page-h wrap plain"><h1>${text(c.h1)}</h1><p class="lead">${rich(c.answer)}</p></section>
<section class="wrap" style="padding-top:clamp(48px,6vw,96px)">${c.projects.map((p, i) => `<article class="proj" id="${p.id}">${art(p, i === 0)}<div class="proj-b"><div><h2>${text(p.name)}</h2><p class="ty">${text([p.type, p.place].filter(Boolean).join(', '))}</p>${p.url ? `<p class="acts" style="margin-top:14px"><a class="go" href="${esc(p.url)}" rel="noopener" target="_blank">Visit the website</a></p>` : ''}</div>
<div><p class="lead">${rich(p.brief)}</p>${p.did?.length ? `<ul class="did">${p.did.map(d => `<li>${tick}<div><b>${text(d.t)}</b><br>${rich(d.d)}</div></li>`).join('')}</ul>` : ''}</div></div></article>`).join('\n')}</section>
${sections(c.sections)}${faqs(c.faq_h || 'About this work', c.faqs)}${call(c.cta || 'Your business could be next.')}`,
});
export const aboutPage = c => ({
  title: c.title, description: c.description, share: 'about', js: ['team.js'], trail: [['Home', '/'], ['About', '/about/']],
  ld: [{ '@type': 'AboutPage', name: c.h1, url: HOST + '/about/', about: BIZ }, ...(c.team || []).map(m => ({ ...PERSON(m.name), jobTitle: m.role, worksFor: BIZ }))],
  body: `<section class="page-h wrap"><div class="split"><div><h1>${text(c.h1)}</h1><p class="lead">${rich(c.answer)}</p></div>${logoArt}</div></section>
${c.team?.length ? `<section class="sec wrap"><h2 class="sub-h">${text(c.team_h || 'Who runs Brandspace')}</h2><ul class="team">${c.team.map(m => `<li id="${slugOf(m.name)}"><h3>${text(m.name)}</h3><b>${text(m.role)}</b><p>${rich(m.line || m.d || '')}</p></li>`).join('')}</ul></section>` : ''}
<section class="sec wrap" data-people hidden><h2 class="sub-h">Also on the team</h2><ul class="people"></ul></section>
${sections(c.sections)}
${c.ai ? `<section class="sec wrap"><div class="two"><div><h2>${text(c.ai.h || c.ai_h || 'Is AI used in the work?')}</h2>${paras(c.ai.p || c.ai.text || c.ai)}</div><div><h2>Where to find us</h2><p>${esc(ADDRESS)}</p><p style="margin-top:1em">${text(HOURS)}</p></div></div></section>` : ''}
${faqs(c.faq_h || 'Questions about us', c.faqs)}${call(c.cta || 'Come and say hello.')}`,
});
const INTERN = {
  office: { short: 'office', h1: 'Creative media intern, Kalyan office', title: 'Creative Media Internship in Kalyan | Brandspace', description: 'Apply for the office internship in creative media at Brandspace in Kalyan: content, design, reels and social media. Age 18 and over.',
    lead: 'Brandspace is a marketing agency in Kalyan. We are looking for an intern for creative media work at our office: content, design, reels and social media.',
    where: ['Where you work', `At our office: ${esc(ADDRESS)}. The office is open Monday to Saturday, 10 am to 8 pm.`], other: ['online', 'Cannot come to Kalyan? See the online internship'] },
  online: { short: 'online', h1: 'Creative media intern, online', title: 'Online Creative Media Internship | Brandspace', description: 'Apply for the online internship in creative media at Brandspace: content, design, reels and social media from where you are. Age 18 and over.',
    lead: 'Brandspace is a marketing agency in Kalyan, India. We are looking for an online intern for creative media work: content, design, reels and social media.',
    where: ['Where you work', 'Online, from where you are. You do not need to come to our office.'], other: ['office', 'Near Kalyan? See the office internship'] },
};
const internAt = mode => `/careers/creative-media-intern-${mode}/`;
export const careersPage = () => ({
  title: 'Careers: Creative Media Internship | Brandspace', description: 'Creative media internships at Brandspace, a marketing agency in Kalyan. Choose the office internship or the online internship and apply.',
  trail: [['Home', '/'], ['Careers', '/careers/']],
  body: `<section class="page-h wrap plain"><h1>Creative media internship</h1><p class="lead">Brandspace is a marketing agency in Kalyan. We are looking for interns for creative media work: content, design, reels and social media. There are two ways to do it. Choose the one that suits you.</p></section>
<section class="sec wrap"><ul class="rows">
<li><h2><a href="${internAt('office')}">Office internship in Kalyan</a></h2><p>You work at our office in Kalyan West, opposite the railway station. Open to anyone aged 18 or over.</p></li>
<li><h2><a href="${internAt('online')}">Online internship</a></h2><p>You work from where you are. Open to anyone aged 18 or over.</p></li>
</ul></section>
<section class="sec wrap"><h2 class="sub-h">How to apply</h2><p class="lead">Open one of the two pages, sign in with Google and fill in the form. You can have one application at a time. Questions: call or WhatsApp <a class="nb" href="tel:${TEL}">${TEL_T}</a>.</p></section>`,
});
export const internPage = mode => { const m = INTERN[mode]; return {
  title: m.title, description: m.description, trail: [['Home', '/'], ['Careers', '/careers/'], [m.h1, internAt(mode)]], js: ['careers.js'],
  body: `<section class="page-h wrap plain"><h1>${m.h1}</h1><p class="lead">${m.lead}</p><div class="acts"><a class="btn" href="#apply">Apply now</a><a class="go" href="${internAt(m.other[0])}">${m.other[1]}</a></div></section>
<section class="sec wrap"><h2 class="sub-h">About the internship</h2><ul class="rows">
<li><h3>The work</h3><p>Creative media: content, design, reels and social media.</p></li>
<li><h3>${m.where[0]}</h3><p>${m.where[1]}</p></li>
<li><h3>Who can apply</h3><p>Anyone aged 18 or over. You need a Google account to send the form.</p></li>
<li><h3>Questions</h3><p>Call or WhatsApp <a class="nb" href="tel:${TEL}">${TEL_T}</a>.</p></li>
</ul></section>
<section class="sec wrap" id="apply"><div class="box-m apply"><div><h2>Apply for the ${m.short} internship</h2><p class="lead" style="margin-top:1em">Sign in with Google, then fill in the form. One application for each Google account. You can sign in again to change it.</p></div>
<div data-apply data-mode="${mode}">
<p class="say-a" role="status" hidden></p>
<div data-signin><a class="btn w" href="/api/careers/google?mode=${mode}">Sign in with Google</a><p class="small">We read your name and email from Google. See the <a href="/privacy-policy/#applicants">privacy policy</a>.</p><noscript><p class="small">The form needs JavaScript. Please switch it on, or WhatsApp us.</p></noscript></div>
<form class="form" novalidate hidden>
<p class="w who">Signed in as <b data-email></b>. <button type="button" class="link" data-out>Sign out</button></p>
<div class="f"><label for="a-name">Your name</label><input id="a-name" name="name" autocomplete="name" required maxlength="80"></div>
<div class="f"><label for="a-tel">Phone or WhatsApp</label><input id="a-tel" name="phone" type="tel" autocomplete="tel" required maxlength="24"></div>
<input type="hidden" name="mode" value="${mode}">
<div class="f"><label for="a-age">Age</label><input id="a-age" name="age" type="number" inputmode="numeric" min="18" max="99" required></div>
<div class="f"><label for="a-link">Portfolio link (optional)</label><input id="a-link" name="portfolio" type="url" maxlength="300" placeholder="https://"></div>
<div class="f w"><label for="a-about">About yourself</label><textarea id="a-about" name="about" required maxlength="1500" placeholder="What you like making, what you have tried, and why you want this."></textarea></div>
<div class="f w photo"><label for="a-photo">Profile photo</label><img data-preview width="96" height="96" alt="Your chosen photo" hidden><input id="a-photo" type="file" accept="image/jpeg,image/png,image/webp"><small>We crop it to a square and make it small before sending.</small></div>
<div class="w pick"><label><input type="checkbox" name="consent" required> I agree that Brandspace may store these details to consider my application.</label><label><input type="checkbox" name="team"> If I am selected, show my name and photo on the Brandspace team page. (Optional)</label></div>
<p class="err" role="alert" hidden></p>
<button class="btn w" type="submit">Send application</button>
</form>
</div></div></section>`,
}; };
export const contactPage = (c, { services }) => ({
  title: c.title, description: c.description, share: 'contact', trail: [['Home', '/'], ['Contact', '/contact/']], ld: [{ '@type': 'ContactPage', name: c.h1, url: HOST + '/contact/', about: BIZ }, BUSINESS],
  body: `${contactBox({ h: c.h1, p: c.answer, services, h1: true }).replace('class="sec wrap"', 'class="wrap" style="padding-top:24px"')}
${sections(c.sections)}${faqs(c.faq_h || 'Before you message', c.faqs)}
<section class="sec wrap"><div class="links"><a href="/digital-marketing-agency-kalyan/">Services in Kalyan</a><a href="/services/">All services</a><a href="/work/">Our work</a></div></section>`,
});
export const kalyanPage = (c, { services, industries }) => { const p = PHOTOS['kalyan-1']; return {
  title: c.title, description: c.description, share: 'kalyan', trail: [['Home', '/'], ['Digital marketing agency in Kalyan', '/digital-marketing-agency-kalyan/']], ld: [BUSINESS],
  body: `<section class="page-h wrap"><div class="split"><div><h1>${text(c.h1)}</h1><p class="lead">${rich(c.answer)}</p><div class="acts">${waBtn('Hello Brandspace, I have a business in Kalyan.')}<a class="go" href="${esc(MAP)}" rel="noopener">Open in Google Maps</a></div></div>${obj('google-business-profile', '', { eager: true })}</div>
${p ? `<div class="wide">${photo('kalyan-1-w', p.alt, { h: 784, sizes: '96vw', eager: true })}</div>${p.credit ? `<p class="photo-c">${rich(p.credit)}</p>` : ''}` : ''}</section>
${sections((c.sections || []).filter(x => x.id !== 'office'))}
<section class="sec wrap" id="office"><div class="two"><div><h2>Visit us</h2><p>${esc(ADDRESS)}</p>${paras((c.sections || []).find(x => x.id === 'office')?.text.slice(-1))}</div><div><h2>Call or WhatsApp</h2><p><a class="nb" href="tel:${TEL}">${TEL_T}</a></p><p style="margin-top:1em">${text(HOURS)}</p></div></div></section>
${faqs(c.faq_h || 'Questions from Kalyan', c.faqs)}${call(c.cta || 'We are near the station.', 'Hello Brandspace, I have a business in Kalyan.')}`,
}; };

/* ---------------- guides and plain pages ---------------- */
const day = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const blogPage = (c, { posts }) => ({
  title: c.title, description: c.description, share: 'blog', trail: [['Home', '/'], ['Guides', '/blog/']], ld: [{ '@type': 'Blog', '@id': HOST + '/blog/#blog', name: c.h1, url: HOST + '/blog/', publisher: BIZ, blogPost: posts.map(p => ({ '@type': 'BlogPosting', headline: p.h1, url: `${HOST}/blog/${p.slug}/`, datePublished: p.date, dateModified: p.modified })) }],
  body: `<section class="page-h wrap plain"><h1>${text(c.h1)}</h1><p class="lead">${rich(c.answer)}</p></section>
<section class="wrap" style="padding-top:clamp(48px,6vw,96px)"><div class="posts">${posts.map(p => `<a href="/blog/${p.slug}/">${th(p)}<div><b>${text(p.category)}</b><h2>${text(p.h1)}</h2><p>${text(p.description)}</p></div><time datetime="${p.modified}">Updated ${day(p.modified)}</time></a>`).join('')}</div></section>
${sections(c.sections)}${faqs(c.faq_h || 'Where to begin', c.faqs)}${call(c.cta || 'Rather have us do it?')}`,
});
export const post = (p, { posts, services }) => { const s = services.find(x => p.service?.includes(`/${x.slug}/`)), rel = (p.related || []).map(r => posts.find(x => x.slug === r)).filter(Boolean); return {
  title: p.title.length > 48 ? p.title : `${p.title} | Brandspace`, description: p.description, type: 'article', share: `blog-${p.slug}`, trail: [['Home', '/'], ['Guides', '/blog/'], [p.h1, `/blog/${p.slug}/`]],
  ld: [{ '@type': 'BlogPosting', headline: p.h1, description: p.description, url: `${HOST}/blog/${p.slug}/`, mainEntityOfPage: `${HOST}/blog/${p.slug}/`, datePublished: p.date, dateModified: p.modified, author: p.author === 'Brandspace' || !p.author ? BIZ : { ...PERSON(p.author), worksFor: BIZ }, publisher: BIZ, image: `${HOST}/img/share/blog-${p.slug}.jpg`, inLanguage: 'en-IN', articleSection: p.category }],
  body: `<article><header class="page-h wrap plain"><h1>${text(p.h1)}</h1><p class="meta">${p.author && p.author !== 'Brandspace' ? `<a href="/about/#${slugOf(p.author)}" rel="author">${text(p.author)}</a>` : '<span>Brandspace</span>'}<time datetime="${p.date}">Published ${day(p.date)}</time><time datetime="${p.modified}">Updated ${day(p.modified)}</time></p></header>
<div class="wrap post" style="padding-top:clamp(36px,4.5vw,72px)"><div class="prose"><p class="answer">${rich(p.answer)}</p>${p.body.map(b => b.h2 ? `<h2>${text(b.h2)}</h2>` : b.p ? `<p>${rich(b.p)}</p>` : b.ul ? `<ul>${b.ul.map(x => `<li>${rich(x)}</li>`).join('')}</ul>` : b.ol ? `<ol>${b.ol.map(x => `<li>${rich(x)}</li>`).join('')}</ol>` : b.quote ? `<blockquote>${rich(b.quote)}</blockquote>` : '').join('\n')}</div>
<aside>${s ? `<div>${obj(s.slug, '')}<p style="margin-top:16px"><b>${text(s.name)}</b></p><p>${text(s.short)}</p><a class="go" href="/services/${s.slug}/">How we do it</a></div>` : ''}</aside></div></article>
${faqs('Short answers', p.faqs)}${srcs(p.sources)}
${rel.length ? `<section class="sec wrap"><h2 class="sub-h">Read next</h2><div class="posts">${rel.map(r => `<a href="/blog/${r.slug}/">${th(r)}<div><b>${text(r.category)}</b><h3>${text(r.h1)}</h3></div></a>`).join('')}</div></section>` : ''}
${call('Want a hand with this?', `Hello Brandspace, I read your guide: ${p.h1}`)}`,
}; };
export const legal = (c, path) => ({
  title: c.title, description: c.description, trail: [['Home', '/'], [c.h1, path]],
  body: `<section class="page-h wrap plain"><h1>${text(c.h1)}</h1></section><section class="wrap" style="padding-top:clamp(36px,4.5vw,72px)"><div class="prose">${c.answer ? `<p class="answer">${rich(c.answer)}</p>` : ''}${(c.sections || []).map(s => `<h2${s.id ? ` id="${esc(s.id)}"` : ''}>${text(s.h2)}</h2>${paras(s.text)}${s.list?.length ? `<ul>${s.list.map(x => `<li><b>${text(x.t)}</b>${x.d ? ' ' + rich(x.d) : ''}</li>`).join('')}</ul>` : ''}`).join('\n')}${(c.faqs || []).map(f => `<h2>${text(f.q)}</h2><p>${rich(f.a)}</p>`).join('')}</div></section>`,
});
export const lost = () => ({ title: 'Page not found | Brandspace', description: 'This page is not here.', noindex: true, body: `<section class="page-h wrap plain" style="padding-block:clamp(40px,8vw,120px) 0"><h1>This page cannot <span class="mark">be found.</span></h1><p class="lead">A little embarrassing for us. Everything else is where it should be.</p><div class="acts"><a class="btn" href="/">Go to the home page</a><a class="go" href="/contact/">Contact us</a></div></section>` });
