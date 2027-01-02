// The frame around every public page: head, header, footer, search data.
import { HOST, TEL, TEL_T, ADDRESS, MAP, INSTA, HOURS, ENTITY, wa, esc, text, I } from './lib.mjs';

export const BUSINESS = {
  '@type': 'ProfessionalService', '@id': HOST + '/#business', name: 'Brandspace', url: HOST + '/', logo: HOST + '/img/icon-512.png', image: HOST + '/img/share/home.jpg', description: ENTITY, telephone: TEL,
  address: { '@type': 'PostalAddress', streetAddress: '1st Floor, Abha Building, Valipeer Rd, above Kotak Bank ATM, opp. Railway Stn, Bhanu Sagar Talkies, Bhanunagar, Bhoiwada', addressLocality: 'Kalyan West', addressRegion: 'Maharashtra', postalCode: '421301', addressCountry: 'IN' },
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '10:00', closes: '20:00' }],
  areaServed: [{ '@type': 'City', name: 'Kalyan' }, { '@type': 'Country', name: 'India' }, 'Worldwide'], sameAs: [INSTA], hasMap: MAP,
};
export const crumbsLd = c => ({ '@type': 'BreadcrumbList', itemListElement: c.map(([n, h], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: HOST + h })) });
export const crumbs = c => c.length > 1 ? `<nav class="crumbs wrap" aria-label="You are here"><ol>${c.map(([n, h], i) => i < c.length - 1 ? `<li><a href="${h}">${text(n)}</a></li>` : `<li aria-current="page">${text(n)}</li>`).join('')}</ol></nav>` : '';

const NAV = [['/work/', 'Work'], ['/services/', 'Services'], ['/industries/', 'Industries'], ['/about/', 'About'], ['/blog/', 'Guides']];
const RULES = JSON.stringify({ prerender: [{ where: { and: [{ href_matches: '/*' }, ...['/portal/*', '/admin/*', '/api/*', '/img/*'].map(h => ({ not: { href_matches: h } }))] }, eagerness: 'moderate' }] });

export function page({ path, title, description, body, ld = [], trail = [], home = false, js = [], share, type = 'website', noindex = false, preload = '', css = [], cls = '', site }) {
  const url = HOST + path, img = `${HOST}/img/share/${share || 'home'}.jpg`, on = h => path === h || (h !== '/' && path.startsWith(h));
  const graph = [...ld, ...(trail.length > 1 ? [crumbsLd(trail)] : [])];
  return `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">\n<meta name="robots" content="max-image-preview:large,max-snippet:-1">`}
<meta property="og:type" content="${type}"><meta property="og:site_name" content="Brandspace"><meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="preload" href="/fonts/host.woff2" as="font" type="font/woff2" crossorigin>
${preload}<link rel="stylesheet" href="/css/site.css?v=${site.v}">${css.map(f => `\n<link rel="stylesheet" href="/css/${f}?v=${site.v}">`).join('')}
<script type="speculationrules">${RULES}</script>
${graph.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body${cls ? ` class="${cls}"` : ''}>
<a class="skip" href="#main">Skip to the content</a>
<header class="top"><div class="wrap top-in">
<a class="logo" href="/" aria-label="Brandspace, home page"><img src="/img/logo.svg" width="173" height="42" alt="Brandspace"></a>
<nav class="nav" aria-label="Main">${NAV.map(([h, t]) => `<a href="${h}"${on(h) ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<a class="login" href="/portal/">Client login</a>
<a class="btn small" href="${wa()}" rel="noopener">${I.wa}WhatsApp us</a>
<a class="wa-i" href="${wa()}" rel="noopener" aria-label="WhatsApp us">${I.wa}</a>
<button class="menu-b" type="button" popovertarget="menu" aria-label="Open the menu">${I.menu}</button>
</div></header>
<div class="menu" id="menu" popover>
<button class="menu-b menu-x" type="button" popovertarget="menu" popovertargetaction="hide" aria-label="Close the menu">${I.close}</button>
<ul>${[...NAV, ['/contact/', 'Contact']].map(([h, t]) => `<li><a href="${h}"${on(h) ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul>
<div class="more"><a class="btn" href="${wa()}" rel="noopener">${I.wa}WhatsApp us</a><a class="login" href="tel:${TEL}">Call ${TEL_T}</a><a class="login" href="/portal/">Client login</a></div>
</div>
<main id="main">
${crumbs(trail)}
${body}
</main>
<footer class="foot"><div class="wrap">
<div class="foot-g">
<div><a href="/" aria-label="Brandspace, home page"><img src="/img/logo.svg" width="206" height="50" alt="Brandspace" loading="lazy"></a>
<address><a class="tel" href="tel:${TEL}">${TEL_T}</a><br>${esc(ADDRESS)}<br>${text(HOURS)}</address></div>
<div><h2>Services</h2><ul>${site.services.map(s => `<li><a href="/services/${s.slug}/">${text(s.name)}</a></li>`).join('')}</ul></div>
<div><h2>Industries</h2><ul>${site.industries.map(s => `<li><a href="/industries/${s.slug}/">${text(s.name)}</a></li>`).join('')}</ul></div>
<div><h2>Brandspace</h2><ul><li><a href="/work/">Our work</a></li><li><a href="/about/">About</a></li><li><a href="/blog/">Guides</a></li><li><a href="/careers/">Careers</a></li><li><a href="/contact/">Contact</a></li><li><a href="/digital-marketing-agency-kalyan/">Digital marketing agency in Kalyan</a></li><li><a href="/portal/">Client login</a></li><li><a href="${INSTA}" rel="noopener me">Instagram</a></li></ul></div>
</div>
<div class="foot-b"><p>© ${site.year} Brandspace, Kalyan, India</p><p><a href="/privacy-policy/">Privacy policy</a></p><p><a href="/terms/">Terms</a></p></div>
</div></footer>
<div class="wait" id="wait" aria-hidden="true"><div class="spin"></div></div>
${/data-near|data-stage|class="peek"/.test(body) ? `<script src="/js/vendor/gsap.min.js?v=${site.v}" defer></script>\n` : ''}<script src="/js/main.js?v=${site.v}" defer></script>
${js.map(f => `<script type="module" src="/js/${f}?v=${site.v}"></script>`).join('\n')}
</body>
</html>
`;
}
