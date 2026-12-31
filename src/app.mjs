// The two pages behind the login. They hold no client data: it arrives only after sign-in.
const HEAD = (t, v) => `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${t}</title>
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="same-origin">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/img/icon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="preload" href="/fonts/host.woff2" as="font" type="font/woff2" crossorigin>
<link rel="modulepreload" href="/js/ui.js?v=${v}">
<link rel="stylesheet" href="/css/site.css?v=${v}"><link rel="stylesheet" href="/css/app.css?v=${v}">
</head>`;
const G = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.2 3.5-8.8Z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8L20 3.2A12 12 0 0 0 1.3 6.6l4 3.1C6.2 6.9 8.9 4.8 12 4.8Z"/></svg>';
const LOGIN = (h, p, next) => `<section class="login-p" id="login" hidden>
<div class="login-l"><a href="/" aria-label="Brandspace, home page"><img src="/img/logo.svg" width="206" height="50" alt="Brandspace"></a>
<div><h1>${h}</h1><p class="lead">${p}</p>
<p class="say" id="say" role="alert" hidden></p>
<a class="g-btn" href="/api/auth/google?next=${next}">${G}Continue with Google</a>
<p class="fine">We only read your name, email and picture from Google. You need an invitation from Brandspace. Read our <a href="/privacy-policy/">privacy policy</a>.</p></div>
<p class="fine">Need help? <a href="https://wa.me/919454509113" rel="noopener">WhatsApp us</a></p></div>
<div class="login-r" aria-hidden="true"><img src="/img/hero-logo-800.webp" srcset="/img/hero-logo-800.avif" width="800" height="800" alt=""><canvas></canvas></div>
</section>
<noscript><p class="login-l">This page needs JavaScript. Please switch it on, or call us on +91 94545 09113.</p></noscript>`;
const END = (f, v) => `<div class="wait" id="wait" aria-hidden="true"><div class="spin"></div></div>\n<script type="module" src="/js/${f}.js?v=${v}"></script>\n</body>\n</html>\n`;
export const portal = v => `${HEAD('Your portal | Brandspace', v)}\n<body class="app">\n${LOGIN('See your work <span class="mark">happen</span>', 'Your plan, this week’s work, every finished task and your results, in one place.', 'portal')}\n<div id="app" hidden></div>\n${END('portal', v)}`;
export const admin = v => `${HEAD('Team | Brandspace', v)}\n<body class="app admin">\n${LOGIN('Brandspace team', 'Clients, daily work, plans and results.', 'admin')}\n<div id="app" hidden></div>\n${END('admin', v)}`;
