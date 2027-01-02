// Writes the finished HTML into public/. Runs with Node alone: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { PUB, ROOT, HOST, TEL_T, ADDRESS, INSTA, ENTITY, load, names, text } from './lib.mjs';
import { page } from './layout.mjs';
import * as P from './pages.mjs';
import * as C2 from './careers.mjs';
import { portal, admin } from './app.mjs';

const ORDER = ['web-development-seo', 'social-media-management', 'meta-ads', 'google-ads', 'google-business-profile', 'digital-branding', 'ai-automation', 'geo-aeo'];
const TRADES = ['clinics', 'real-estate', 'restaurants-cafes', 'garages', 'hospitals'];
export function generate() {
  const services = ORDER.map(s => load('services', s)).filter(Boolean), industries = TRADES.map(s => load('industries', s)).filter(Boolean);
  const posts = names('blog').map(s => load('blog', s)).sort((a, b) => b.date.localeCompare(a.date)), C = n => load('pages', n);
  const h = crypto.createHash('sha1'); for (const f of ['css', 'js', 'js/vendor'].flatMap(x => fs.readdirSync(path.join(PUB, x)).sort().map(n => `${x}/${n}`)).filter(f => /\.(css|js)$/.test(f))) h.update(fs.readFileSync(path.join(PUB, f)));
  const site = { services, industries, posts, v: h.digest('hex').slice(0, 8), year: new Date().getFullYear() }, all = { services, industries, posts, home: C('home'), work: C('work') };
  const ph = path.join(ROOT, 'src', 'content', 'photos.json'); if (fs.existsSync(ph)) Object.assign(P.PHOTOS, JSON.parse(fs.readFileSync(ph, 'utf8')));
  P.setForm(C('contact').form);
  const out = [], put = (url, d, file) => { const f = path.join(PUB, file || url.slice(1) + 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, page({ ...d, path: url, site })); if (!d.noindex) out.push({ url, title: d.title, share: d.share, h1: d.h1 }); };
  put('/', P.home(all));
  put('/services/', P.servicesPage(C('services'), all)); for (const s of services) put(`/services/${s.slug}/`, P.service(s, all));
  put('/industries/', P.industriesPage(C('industries'), all)); for (const s of industries) put(`/industries/${s.slug}/`, P.industry(s));
  put('/digital-marketing-agency-kalyan/', P.kalyanPage(C('kalyan'), all)); put('/work/', P.workPage(C('work'))); put('/about/', P.aboutPage(C('about'))); put('/contact/', P.contactPage(C('contact'), all));
  put('/careers/', C2.careersPage()); for (const m of ['office', 'online']) put(`/careers/creative-media-intern-${m}/`, C2.internPage(m));
  put('/careers/thank-you/', C2.thanksPage());
  put('/blog/', P.blogPage(C('blog'), all)); for (const p of posts) put(`/blog/${p.slug}/`, P.post(p, all));
  // the applicant part lives outside pages/, so copying new words in cannot remove it
  const privacy = C('privacy-policy'), extra = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'content', 'privacy-applicants.json'), 'utf8')), at = privacy.sections.findIndex(s => s.id === 'accounts');
  privacy.sections.splice(at < 0 ? privacy.sections.length : at, 0, extra.section);
  privacy.answer = privacy.answer.replace(/Last updated: [^.]+\./, `Last updated: ${extra.updated}.`).replace('this website and the client portal', 'this website, job applications and the client portal');
  privacy.sections.find(s => s.id === 'cookies').text.splice(1, 0, extra.cookie);
  put('/privacy-policy/', P.legal(privacy, '/privacy-policy/')); put('/terms/', P.legal(C('terms'), '/terms/')); put('/404', P.lost(), '404.html');
  for (const [d, f] of [['portal', portal], ['admin', admin]]) { fs.mkdirSync(path.join(PUB, d), { recursive: true }); fs.writeFileSync(path.join(PUB, d, 'index.html'), f(site.v)); }

  const mod = u => posts.find(p => u === `/blog/${p.slug}/`)?.modified || (['/careers/', '/careers/creative-media-intern-office/', '/careers/creative-media-intern-online/', '/privacy-policy/', '/about/'].includes(u) ? '2027-01-02' : '2026-12-31'), w = (f, s) => fs.writeFileSync(path.join(PUB, f), s);
  w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${out.map(o => `<url><loc>${HOST}${o.url}</loc><lastmod>${mod(o.url)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  w('robots.txt', `${['*', 'Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'GPTBot', 'ClaudeBot', 'Google-Extended'].map(b => 'User-agent: ' + b).join('\n')}\nAllow: /\nDisallow: /api/\n\nSitemap: ${HOST}/sitemap.xml\n`);
  w('llms.txt', `# Brandspace\n> ${ENTITY}\n\n## Facts\n- Phone and WhatsApp: ${TEL_T}\n- Office: ${ADDRESS}\n- Office visits: Monday to Saturday, 10 am to 8 pm. Sunday closed.\n- Instagram: ${INSTA}\n\n## Services\n${services.map(s => `- [${s.name}](${HOST}/services/${s.slug}/): ${s.short}`).join('\n')}\n\n## Industries\n${industries.map(s => `- [${s.name}](${HOST}/industries/${s.slug}/): ${s.short}`).join('\n')}\n\n## Guides\n${posts.map(p => `- [${p.h1}](${HOST}/blog/${p.slug}/)`).join('\n')}\n\n## More\n- [Our work](${HOST}/work/)\n- [About](${HOST}/about/)\n- [Creative media internship at the Kalyan office](${HOST}/careers/creative-media-intern-office/)\n- [Creative media internship online](${HOST}/careers/creative-media-intern-online/)\n- [Digital marketing agency in Kalyan](${HOST}/digital-marketing-agency-kalyan/)\n- [Contact](${HOST}/contact/)\n`);
  return out;
}
