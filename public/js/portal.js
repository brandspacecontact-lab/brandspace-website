// The client portal: Today, Plan, Calendar, Results.
import { $, put, h, sv, icon, tickMark, STATE, api, toast, wait, busy, add, wd, gap, long, short, week, weekL, num, full, monthName, monthAdd, clock, when, nice, chart, meter, ring, calm } from './ui.js';
import { enter } from './enter.js';
const app = $('#app'), who = new URLSearchParams(location.search).get('client'), Q = (p, o = {}) => api(p + '?' + new URLSearchParams({ ...o, ...(who ? { client: who } : {}) }));
const S = { d: null, tab: 'today', v: '', month: null, day: null, mode: 'month', work: new Map(), days: 28, group: 'social', pick: {}, res: new Map(), fresh: new Set(), n: 0, logo: 120 };
const TABS = [['today', 'Today', 'home'], ['plan', 'Plan', 'list'], ['calendar', 'Calendar', 'today'], ['results', 'Results', 'chart']];
const plural = (n, a, b = a + 's') => `${nice(n)} ${n === 1 ? a : b}`;

/* who we are greeting: first name and title, for example "Asha Sir" */
function person(d) {
  const p = d.me.role === 'admin' ? d.me.as : d.me;
  if (!p) return { full: d.client.name, first: d.client.name };
  const w = (p.name || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').trim().split(/\s+/).filter(Boolean);
  while (w.length && /^(mr|mrs|ms|shri|smt|sir|ma['’]?am|madam)\.?$/i.test(w[0])) w.shift();
  const first = /^(dr|prof)\.?$/i.test(w[0] || '') ? w.slice(0, 2).join(' ') : w[0] || '', t = (p.title || '').replace("'", '’');
  return { full: [first, t].filter(Boolean).join(' ') || 'there', first };
}
const mono = n => (n.replace(/^(dr|prof)\.?\s+/i, '')[0] || 'B').toUpperCase();
const pictureAt = (kind, v) => `/api/portal/${kind}?${new URLSearchParams({ ...(who ? { client: who } : {}), v })}`;
const face = (d, me, size) => d.me.photo_at ? h('img', { cls: 'face', src: pictureAt('photo', d.me.photo_at), width: size, height: size, alt: me.full }) : h('span', { cls: 'mono', 'aria-hidden': 'true' }, mono(me.full));

/* pieces */
const job = (w, o = {}) => h('li', { cls: `job ${w.status}${S.fresh.has(w.id) ? ' fresh' : ''}` }, tickMark(w.status, S.fresh.has(w.id)), h('div', { cls: 'job-t' }, h('b', {}, w.title), h('p', {}, [w.service, w.who && `with ${w.who}`].filter(Boolean).join(', ')), o.more && w.detail ? h('p', { cls: 'more' }, w.detail) : null, w.link ? h('a', { href: w.link, target: '_blank', rel: 'noopener noreferrer', cls: 'see' }, 'See it', icon('link')) : null), h('span', { cls: 'st' }, w.status === 'done' ? (w.done_at ? clock(w.done_at) : 'Done') : w.status === 'doing' ? h('span', { cls: 'live' }, 'Now') : STATE[w.status]));
const none = (t, p) => h('div', { cls: 'none' }, h('b', {}, t), h('p', {}, p));
const box = (t, ...k) => h('section', { cls: 'card' }, h('div', { cls: 'card-h' }, h('h2', {}, t)), ...k);
const byDay = l => { const m = new Map(); for (const w of l) m.has(w.date) ? m.get(w.date).push(w) : m.set(w.date, [w]); return m; };
const wa = t => `https://wa.me/${S.d.client.contact_wa || '919454509113'}?text=${encodeURIComponent(t)}`;

/* today */
function sentence(d, mine, done) {
  const t = d.today, now = d.work.find(w => w.status === 'doing'), next = d.work.find(w => w.date > t && w.status === 'planned'), n = mine.length;
  const day = !n ? 'Nothing is planned for today.' : done === n ? (n === 1 ? 'Today’s one job is finished.' : `All ${n} of today’s jobs are finished.`) : done ? `${done} of today’s ${n} jobs ${done === 1 ? 'is' : 'are'} finished.` : n === 1 ? 'One job is planned for today.' : `${n} jobs are planned for today.`;
  return day + (now ? ` We are working on “${now.title}” now.` : !n && next ? ` Next is “${next.title}” on ${weekL(next.date)}.` : '');
}
function art(d, me) { // the client card, with the logo picture behind it
  const since = d.client.start_date, own = me.full === d.client.name;
  const pass = h('div', { cls: 'pass' }, h('img', { cls: 'pass-logo', src: '/img/logo.svg', width: 173, height: 42, alt: 'Brandspace' }),
    h('div', { cls: 'pass-who' }, d.me.photo_at ? face(d, me, 64) : null, h('p', { cls: 'pass-name' }, me.full)),
    d.client.logo_at || !own ? h('div', { cls: 'pass-biz' }, d.client.logo_at ? h('img', { src: pictureAt('logo', d.client.logo_at), width: S.logo, height: 56, alt: d.client.name }) : null, own ? null : h('p', {}, d.client.name)) : null,
    since || d.done ? h('div', { cls: 'pass-foot' }, since ? h('p', {}, h('span', {}, 'Together since'), h('b', {}, full(since))) : null, d.done ? h('p', {}, h('b', {}, nice(d.done)), h('span', {}, d.done === 1 ? 'job finished' : 'jobs finished')) : null) : null);
  const el = h('div', { cls: 'deskart', style: { '--t': -(performance.now() / 1000) + 's' } }, h('img', { cls: 'desk-logo', src: '/img/hero-logo-800.avif', width: 800, height: 800, alt: '' }), h('div', { cls: 'float' }, pass));
  return { el, pass };
}
function tilt(area, card) { // at most 5 degrees; the loop stops when the card has settled
  if (calm || !matchMedia('(hover:hover) and (pointer:fine) and (min-width:900px)').matches) return;
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
  const step = () => { x += (tx - x) * .1; y += (ty - y) * .1; const rest = Math.abs(tx - x) + Math.abs(ty - y) < .02; if (rest) { x = tx; y = ty; } card.style.transform = `perspective(900px) rotateX(${y.toFixed(2)}deg) rotateY(${x.toFixed(2)}deg)`; raf = rest || !card.isConnected ? 0 : requestAnimationFrame(step); };
  const to = (a, b) => { tx = a; ty = b; raf ||= requestAnimationFrame(step); };
  area.addEventListener('pointermove', e => to((e.clientX / innerWidth - .5) * 10, (.5 - e.clientY / innerHeight) * 10), { passive: true });
  area.addEventListener('pointerleave', () => to(0, 0), { passive: true });
}
const note = u => h('li', {}, h('b', {}, u.title), u.body ? h('p', {}, u.body) : null, h('small', {}, [u.by_name, when(u.created_at, S.d.today)].filter(Boolean).join(', ')));
function today() {
  const { d } = S, t = d.today, me = person(d), mine = d.work.filter(w => w.date === t && w.status !== 'moved'), done = mine.filter(w => w.status === 'done').length, doing = d.work.filter(w => w.status === 'doing'), hour = +new Date(Date.now() + 198e5).toISOString().slice(11, 13), hi = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening', days = byDay(d.work);
  const l = [...mine].sort((a, b) => 'done doing planned'.indexOf(a.status) - 'done doing planned'.indexOf(b.status)), card = art(d, me);
  const hero = h('section', { cls: 'hello' }, h('div', { cls: 'hello-t' }, h('p', { cls: 'date' }, long(t)), h('h1', { cls: me.full.length > 14 ? 'long-name' : '' }, `${hi},`, h('br'), h('span', { cls: 'mark' }, me.full)), h('p', { cls: 'lead' }, sentence(d, mine, done)), mine.length ? h('div', { cls: 'steps', 'aria-hidden': 'true' }, l.map(w => h('i', { cls: w.status }))) : null), card.el);
  tilt(hero, card.pass);
  const strip = Array.from({ length: 7 }, (_, i) => add(d.monday, i)).map(x => { const w = (days.get(x) || []).filter(y => y.status !== 'moved'), n = w.filter(y => y.status === 'done').length; return h('li', {}, h('button', { type: 'button', cls: `dayb${x === t ? ' on' : ''}`, 'aria-label': `${long(x)}: ${plural(w.length, 'job')}, ${n} done`, onclick: () => { S.day = x; S.month = x.slice(0, 7); go('calendar'); } }, h('span', {}, week(x)), h('b', {}, num(x)), h('i', { cls: w.length && n === w.length ? 'all' : '' }, w.length ? (n === w.length ? icon('tick') : `${n}/${w.length}`) : ''))); });
  const month = d.plans.find(p => p.kind === 'month' && p.month === t.slice(0, 7)), goals = d.goals.filter(g => g.status === 'open').slice(0, 3);
  const news = d.updates[0] && Date.now() - d.updates[0].created_at < 7 * 864e5 ? d.updates[0] : null, older = d.updates.slice(news ? 1 : 0, 4);
  return [hero,
    doing.length ? h('section', { cls: 'now' }, h('p', { cls: 'live' }, 'Happening now'), doing.map(w => h('div', {}, h('h2', {}, w.title), h('p', {}, [w.who ? `${w.who} is on it` : 'We are on it', w.service].filter(Boolean).join('. '))))) : null,
    h('div', { cls: 'cols' },
      h('div', { cls: 'main' },
        box('Today’s work', l.length ? h('ul', { cls: 'jobs' }, l.map(w => job(w, { more: true }))) : none('A quiet day', 'Your calendar shows what comes next.')),
        box('This week', h('ul', { cls: 'strip' }, strip))),
      h('div', { cls: 'side' },
        news ? h('section', { cls: 'card word' }, h('div', { cls: 'card-h' }, h('h2', {}, 'A note for you')), h('ul', { cls: 'notes' }, note(news))) : null,
        goals.length ? box('Our goals', h('ul', { cls: 'goals' }, goals.map(goal))) : null,
        month ? box(monthName(month.month), h('p', { cls: 'big' }, month.title), h('button', { type: 'button', cls: 'go', onclick: () => go('plan') }, 'See the plan')) : null,
        older.length ? box(news ? 'Earlier notes' : 'Notes from the team', h('ul', { cls: 'notes' }, older.map(note))) : null,
        h('section', { cls: 'ask' }, h('h2', {}, `Need anything, ${me.full}?`), h('p', {}, d.client.contact_name ? `${d.client.contact_name} will answer you.` : 'We will answer you.'), h('a', { cls: 'btn', href: wa(`Hello, this is ${me.first || d.client.name}. I have a question about our work.`), target: '_blank', rel: 'noopener noreferrer' }, 'WhatsApp us'))))];
}
function goal(g) {
  const a = g.start_value ?? 0, has = g.target_value != null && g.current_value != null && g.target_value !== a, p = has ? (g.current_value - a) / (g.target_value - a) * 100 : 0;
  return h('li', {}, h('b', {}, g.title), g.detail ? h('p', {}, g.detail) : null, has ? [meter(p, g.title), h('p', { cls: 'gnum' }, h('b', {}, nice(g.current_value)), ` of ${nice(g.target_value)} ${g.unit || ''}`)] : null, h('small', {}, [g.status === 'reached' ? 'Reached' : null, g.start_value != null && has ? `Started at ${nice(g.start_value)}` : null, g.due && g.status === 'open' ? `Aim: ${full(g.due)}` : null].filter(Boolean).join('. ')));
}

/* plan */
function plan() {
  const { d } = S, st = d.plans.filter(p => p.kind === 'strategy'), m = d.plans.filter(p => p.kind === 'month'), now = d.today.slice(0, 7), cur = m.filter(p => p.month === now), next = m.filter(p => p.month > now).sort((a, b) => a.month < b.month ? -1 : 1), old = m.filter(p => p.month < now), pts = l => l.length ? h('ol', { cls: 'pts-n' }, l.map(x => h('li', {}, x))) : null;
  const mon = (p, on) => h('article', { cls: 'month' + (on ? ' on' : '') }, h('p', { cls: 'tagm' }, on ? `This month, ${monthName(p.month)}` : monthName(p.month)), h('h3', {}, p.title), p.body ? h('p', {}, p.body) : null, pts(p.points));
  return [h('header', { cls: 'ph' }, d.client.plan_name ? h('p', { cls: 'tagm' }, d.client.plan_name) : null, h('h1', {}, `Your plan, ${person(d).full}`), h('p', { cls: 'lead' }, d.client.plan_note || 'What we do for you, what we aim for and the work month by month.'), d.client.start_date ? h('p', { cls: 'fine' }, `Working together since ${full(d.client.start_date)}`) : null),
    box('What we do for you', d.services.length ? h('ul', { cls: 'servs' }, d.services.map(s => h('li', {}, h('h3', {}, s.name), s.detail ? h('p', {}, s.detail) : null, s.status === 'paused' ? h('small', {}, 'Paused for now') : null))) : none('Coming soon', 'Your team is writing this list.')),
    st.length ? h('section', { cls: 'strategy later' }, st.map(p => h('div', {}, h('p', { cls: 'tagm' }, 'Our strategy'), h('h2', {}, p.title), p.body ? h('p', { cls: 'lead' }, p.body) : null, pts(p.points)))) : null,
    h('section', { cls: 'card later' }, h('div', { cls: 'card-h' }, h('h2', {}, 'Our goals')), d.goals.length ? h('ul', { cls: 'goals wide-g' }, d.goals.map(goal)) : none('Coming soon', 'We set the goals together in the first weeks.')),
    h('section', { cls: 'card later' }, h('div', { cls: 'card-h' }, h('h2', {}, 'Month by month')), cur.length + next.length ? h('div', { cls: 'months' }, cur.map(p => mon(p, true)), next.map(p => mon(p))) : none('No month plan yet', 'It appears here before the month begins.'), old.length ? h('details', { cls: 'tab' }, h('summary', {}, 'Earlier months'), h('div', { cls: 'months' }, old.map(p => mon(p)))) : null)];
}

/* calendar */
const keep = (map, key, get) => { if (!map.has(key)) { const p = get(); map.set(key, p); p.catch(() => map.delete(key)); } return map.get(key); };
const load = m => keep(S.work, m, async () => { const a = add(m + '-01', -wd(m + '-01')); return (await Q('portal/work', { from: a, to: add(a, 41) })).work; }); // one month with the days around it
const numbers = () => keep(S.res, S.group + S.days, () => Q('portal/metrics', { group: S.group, days: S.days }));
async function calendar() {
  const { d } = S; S.month ||= d.today.slice(0, 7); S.day ||= d.today; const l = byDay(await load(S.month)), a = add(S.month + '-01', -wd(S.month + '-01')), rows = add(a, 35).slice(0, 7) === S.month ? 6 : 5, low = (d.first || d.today).slice(0, 7), inM = [...l].filter(([x]) => x.slice(0, 7) === S.month).flatMap(x => x[1]), done = inM.filter(w => w.status === 'done').length;
  const move = async n => { S.month = monthAdd(S.month, n); S.day = S.month === d.today.slice(0, 7) ? d.today : S.month + '-01'; await paint(); };
  const cells = Array.from({ length: rows * 7 }, (_, i) => add(a, i)).map(x => { const w = (l.get(x) || []).filter(y => y.status !== 'moved'), n = w.filter(y => y.status === 'done').length, out = x.slice(0, 7) !== S.month; return h('button', { type: 'button', cls: `cell${out ? ' out' : ''}${x === d.today ? ' today' : ''}${x === S.day ? ' on' : ''}${n ? ' h' + Math.min(3, n) : ''}`, 'aria-pressed': String(x === S.day), 'aria-label': `${long(x)}: ${w.length ? `${plural(w.length, 'job')}, ${n} done` : 'nothing planned'}`, onclick: e => { S.day = x; if (out) { S.month = x.slice(0, 7); return void paint(); } const host = views.calendar; $('.cell.on', host)?.setAttribute('aria-pressed', 'false'); $('.cell.on', host)?.classList.remove('on'); e.currentTarget.classList.add('on'); e.currentTarget.setAttribute('aria-pressed', 'true'); $('.dayp', host).replaceWith(dayP(x, l)); host.key = keyOf('calendar'); if (innerWidth < 1000) $('.dayp', host).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }); } }, h('b', {}, num(x)), w.length ? h('span', { cls: 'cn' }, n === w.length ? [icon('tick'), n] : n ? `${n}/${w.length}` : w.length) : null, h('span', { cls: 'ct' }, w.slice(0, 2).map(y => h('span', { cls: y.status }, y.title)), w.length > 2 ? h('em', {}, `${w.length - 2} more`) : null)); });
  const wk = Array.from({ length: 7 }, (_, i) => add(S.day, i - wd(S.day)));
  return [h('header', { cls: 'ph ph-r' }, h('div', {}, h('h1', {}, 'Your calendar'), h('p', { cls: 'lead' }, 'Look back at finished work, and ahead at what comes next.')), h('div', { cls: 'seg', role: 'group', 'aria-label': 'View' }, [['month', 'Month'], ['week', 'Week']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(S.mode === k), onclick: () => { S.mode = k; paint(); } }, t)))),
    S.mode === 'month' ? h('div', { cls: 'cal' }, h('section', { cls: 'card' }, h('div', { cls: 'cal-h' }, h('button', { type: 'button', cls: 'round', 'aria-label': 'Month before', disabled: S.month <= low, onclick: () => move(-1) }, icon('left')), h('h2', { 'aria-live': 'polite' }, monthName(S.month)), h('button', { type: 'button', cls: 'round', 'aria-label': 'Next month', disabled: S.month > d.today.slice(0, 7), onclick: () => move(1) }, icon('right')), h('p', {}, inM.length ? `${done} of ${plural(inM.length, 'job')} done` : 'Nothing planned yet')), h('div', { cls: 'wds', 'aria-hidden': 'true' }, wk.map(x => h('span', {}, week(x)))), h('div', { cls: 'grid7' }, cells)), dayP(S.day, l))
      : h('section', { cls: 'card' }, h('div', { cls: 'cal-h' }, h('button', { type: 'button', cls: 'round', 'aria-label': 'Week before', onclick: () => { S.day = add(S.day, -7); S.month = S.day.slice(0, 7); paint(); } }, icon('left')), h('h2', { 'aria-live': 'polite' }, `${short(wk[0])} to ${short(wk[6])}`), h('button', { type: 'button', cls: 'round', 'aria-label': 'Next week', disabled: wk[0] > add(d.monday, 27), onclick: () => { S.day = add(S.day, 7); S.month = S.day.slice(0, 7); paint(); } }, icon('right')), h('p', {}, wk[0] === d.monday ? 'This week' : wk[0] === add(d.monday, 7) ? 'Next week' : '')), h('div', { cls: 'weekg' }, wk.map(x => { const w = l.get(x) || []; return h('div', { cls: 'wday' + (x === d.today ? ' on' : '') }, h('h3', {}, weekL(x), h('span', {}, short(x))), w.length ? h('ul', { cls: 'jobs' }, w.map(y => job(y))) : h('p', { cls: 'fine' }, 'Nothing planned')); })))];
}
function dayP(x, l) { const w = l.get(x) || [], t = S.d.today, n = w.filter(y => y.status === 'done').length; return h('section', { cls: 'card dayp' }, h('div', { cls: 'card-h' }, h('div', {}, h('p', { cls: 'fine' }, x === t ? 'Today' : x < t ? plural(gap(x, t), 'day') + ' ago' : 'In ' + plural(gap(t, x), 'day')), h('h2', {}, long(x)))), w.length ? [h('p', { cls: 'daysum' }, x > t ? `${plural(w.length, 'job')} planned` : `${n} of ${w.length} done`), h('ul', { cls: 'jobs' }, w.map(y => job(y, { more: true })))] : none('Nothing on this day', x > t ? 'New work appears here as soon as it is planned.' : 'No work was planned for this day.')); }

/* results */
const CH = { social: [['instagram', 'Instagram'], ['youtube', 'YouTube'], ['facebook', 'Facebook']], website: [['website', 'Visitors on your website'], ['speed', 'Website health'], ['search', 'Google Search']], google: [['google', 'Google Business Profile']] };
const M = { // name, how to add up, what it means, unit, lower is better
  instagram: { views: ['Views', 'sum', 'How often your posts, reels and stories were seen.'], reach: ['People reached', 'sum', 'Different accounts that saw you, added up day by day.'], engagement: ['Engagement', 'sum', 'Likes, comments, saves and shares together.'], likes: ['Likes', 'sum', 'Likes on your posts and reels.'], comments: ['Comments', 'sum', 'Comments people wrote.'], saves: ['Saves', 'sum', 'People who kept a post to see it again.'], shares: ['Shares', 'sum', 'People who sent a post to someone.'], followers: ['Followers', 'last', 'Accounts that follow you.'] },
  youtube: { views: ['Views', 'sum', 'How often your videos were watched.'], likes: ['Likes', 'sum', 'Likes on your videos.'], comments: ['Comments', 'sum', 'Comments people wrote.'], watch: ['Minutes watched', 'sum', 'Total time people watched you.'], followers: ['Subscribers', 'last', 'People who subscribed to your channel.'] },
  facebook: { views: ['Views', 'sum', 'How often your page and posts were seen.'], reach: ['People reached', 'sum', 'Different people who saw you, added up day by day.'], engagement: ['Engagement', 'sum', 'Reactions, comments, shares and clicks.'], followers: ['Followers', 'last', 'People who follow your page.'] },
  website: { users: ['Visitors', 'sum', 'People who opened your website, counted per day.'], sessions: ['Visits', 'sum', 'One person can visit more than once.'], pageviews: ['Pages opened', 'sum', 'All pages people looked at.'], enquiries: ['Enquiries', 'sum', 'Calls, messages and forms started on your website.'], engaged: ['Engaged visits', 'avg', 'Visits where people stayed or did something.', '%'] },
  search: { clicks: ['Clicks from Google', 'sum', 'People who found you on Google and opened your website.'], shown: ['Times shown', 'sum', 'How often Google showed your website.'], position: ['Average position', 'avg', 'Your usual place in the results. A lower number is better.', '', true] },
  google: { calls: ['Calls', 'sum', 'People who tapped Call on your profile.'], directions: ['Direction requests', 'sum', 'People who asked Google Maps for the way to you.'], website: ['Website clicks', 'sum', 'People who went from your profile to your website.'], maps: ['Seen on Maps', 'sum', 'How often your profile was shown on Google Maps.'], search: ['Seen on Search', 'sum', 'How often your profile was shown in Google Search.'], messages: ['Messages', 'sum', 'People who started a chat from your profile.'], reviews: ['Reviews', 'last', 'All reviews on your profile.'], rating: ['Rating', 'last', 'Your average from all reviews.', ' of 5'] },
};
const KIND = { website: 'ga4', search: 'gsc', google: 'gbp', speed: 'speed', instagram: 'instagram', youtube: 'youtube', facebook: 'facebook' };
const sum = (l, how) => !l.length ? null : how === 'last' ? l.at(-1)[1] : how === 'avg' ? l.reduce((a, p) => a + p[1], 0) / l.length : l.reduce((a, p) => a + p[1], 0);
function compare(r, ch, k) {
  const [, how, , , down] = M[ch][k], all = r.data[ch]?.[k] || [], now = all.filter(p => p[0] >= r.from && p[0] <= r.to), before = all.filter(p => p[0] < r.from), v = how === 'last' ? all.at(-1)?.[1] ?? null : sum(now, how), full = before.length >= r.days * .8, b = how === 'last' ? before.at(-1)?.[1] ?? null : full ? sum(before, how) : null;
  let word = '', good = null; if (v != null && b != null) { const x = v - b; if (how === 'sum') { if (b) { const p = Math.round(x / b * 100); word = p ? `${p > 0 ? 'up' : 'down'} ${Math.abs(p)}%` : 'same as before'; } else if (v) word = `up from 0`; } else { const y = Math.round(x * 10) / 10; word = !y ? 'same as before' : down ? `${nice(Math.abs(y))} ${y < 0 ? 'higher up' : 'lower down'}` : `${y > 0 ? 'up' : 'down'} ${nice(Math.abs(y))}`; } if (x && word !== 'same as before') good = down ? x < 0 : x > 0; }
  return { now, before, v, word, good };
}
const SAYS = { // the first line of each channel, from its most telling number
  instagram: [['views', n => `Your posts were seen ${n} times`]], facebook: [['views', n => `Your page and posts were seen ${n} times`]], youtube: [['views', n => `Your videos were watched ${n} times`]],
  website: [['users', n => `Your website had ${n} visitors`]], search: [['clicks', n => `Google brought ${n} clicks to your website`]],
  google: [['calls', n => `People tapped Call on your profile ${n} times`], ['maps', n => `Your profile was seen on Google Maps ${n} times`]],
};
function plainly(r, ch) {
  for (const [k, say] of SAYS[ch] || []) { if (!r.data[ch]?.[k]?.length) continue; const c = compare(r, ch, k); if (!c.v || c.v < 2) continue; return h('p', { cls: 'says' }, `${say(nice(c.v))} in ${r.days} days${c.word === 'same as before' ? ', the same as before' : c.word ? ', ' + c.word : ''}.`); }
  return null;
}
function channel(r, ch, title) {
  const keys = Object.keys(M[ch]).filter(k => r.data[ch]?.[k]?.length), conn = S.d.connections.find(c => c.kind === KIND[ch]);
  if (!keys.length) return h('section', { cls: 'card' }, h('div', { cls: 'card-h' }, h('h2', {}, title)), none(conn ? 'Connected. The first numbers are on their way.' : 'Not connected yet', conn ? 'They usually arrive within a day.' : 'Your team connects this account with you. After that, the numbers appear here by themselves.'));
  let on = keys.includes(S.pick[ch]) ? S.pick[ch] : keys[0]; const view = h('div', { cls: 'view' });
  const draw = () => { const [n, how, tell, unit = '', down] = M[ch][on], c = compare(r, ch, on), best = how === 'sum' && c.now.length > 6 ? c.now.reduce((a, p) => p[1] > a[1] ? p : a) : null; view.replaceChildren(h('p', { cls: 'tell' }, h('b', {}, n + ': '), tell, best?.[1] ? ` Best day: ${long(best[0])} with ${nice(best[1])}.` : ''), c.now.length ? chart({ now: c.now, before: c.before, from: r.from, days: r.days, label: n, unit, down }) : none('No numbers in these days', 'Choose a longer time above.')); };
  const tiles = h('div', { cls: 'stats', role: 'group', 'aria-label': `${title}: choose a number` }, keys.map(k => { const c = compare(r, ch, k), b = h('b', {}, nice(c.v)), [n, , , unit = ''] = M[ch][k]; return h('button', { type: 'button', cls: 'stat', 'aria-pressed': String(k === on), data: { k }, onclick: e => { on = S.pick[ch] = k; for (const x of tiles.children) x.setAttribute('aria-pressed', String(x.dataset.k === k)); draw(); } }, h('span', {}, n), h('span', { cls: 'sv' }, b, unit ? h('i', {}, unit) : null), h('small', { cls: c.good == null ? '' : c.good ? 'up' : 'dn' }, c.word || (c.before.length ? '' : 'first numbers'))); }));
  draw(); return h('section', { cls: 'card later' }, h('div', { cls: 'card-h' }, h('h2', {}, title), conn?.last_sync ? h('small', {}, `Updated ${when(conn.last_sync, S.d.today)}`) : null), plainly(r, ch), tiles, view);
}
const WORDS = { speed: ['Speed', 'How fast your pages open on a phone.'], seo: ['SEO basics', 'How well Google can read your pages.'], access: ['Easy to use', 'How easy it is for everyone to use.'], practice: ['Good practice', 'Safe and modern building.'] };
function health(r) {
  const m = r.last.filter(x => x.channel === 'speed'); if (!m.length) return channel(r, 'speed', 'Website health'); const t = m[0].date;
  return h('section', { cls: 'card' }, h('div', { cls: 'card-h' }, h('h2', {}, 'Website health'), h('small', {}, `Google PageSpeed test, ${short(t)}`)), h('div', { cls: 'rings' }, Object.keys(WORDS).flatMap(k => { const x = m.find(y => y.metric === k); return x ? ring(Math.round(x.value), ...WORDS[k]) : []; })), h('p', { cls: 'fine' }, '90 or more is good. The test is done again and again, so small changes are normal.'));
}
function words(r) {
  if (!r.keywords.length) return null; const one = v => v == null ? '–' : nice(v);
  return h('section', { cls: 'card' }, h('div', { cls: 'card-h' }, h('h2', {}, 'Your place on Google'), h('small', {}, r.keywords[0].date ? `28 days until ${short(r.keywords[0].date)}` : '')), h('p', { cls: 'tell' }, 'What people typed, and where your website was shown. Place 1 is the top. The first page has about 10 places.'), h('div', { cls: 'scroll', tabindex: 0 }, h('table', { cls: 'kw' }, h('thead', {}, h('tr', {}, h('th', {}, 'Search'), h('th', {}, 'Place now'), h('th', {}, 'Before'), h('th', {}, 'Change'))), h('tbody', {}, r.keywords.map(k => { const c = k.position != null && k.previous != null ? Math.round((k.previous - k.position) * 10) / 10 : null; return h('tr', {}, h('td', {}, k.phrase), h('td', {}, h('b', {}, one(k.position))), h('td', {}, one(k.previous)), h('td', { cls: c > 0 ? 'up' : c < 0 ? 'dn' : '' }, c == null ? 'new' : c > 0 ? `${nice(c)} higher` : c < 0 ? `${nice(-c)} lower` : 'same')); })))));
}
async function results() {
  const had = views.results?.querySelector('.res'), dim = setTimeout(() => had?.classList.add('old'), 200), r = await numbers().finally(() => clearTimeout(dim));
  return [h('header', { cls: 'ph' }, h('h1', {}, `Your results, ${person(S.d).full}`), h('p', { cls: 'lead' }, 'Your real numbers. Tap a number to see it day by day.')),
    h('div', { cls: 'filters' }, h('div', { cls: 'seg', role: 'group', 'aria-label': 'Which results' }, [['social', 'Social media'], ['website', 'Website'], ['google', 'Google']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(S.group === k), onclick: () => { S.group = k; paint(); } }, t))), h('div', { cls: 'seg', role: 'group', 'aria-label': 'Days' }, [7, 28, 90].map(n => h('button', { type: 'button', 'aria-pressed': String(S.days === n), onclick: () => { S.days = n; paint(); } }, `${n} days`))), h('p', { cls: 'fine' }, `${short(r.from)} to ${short(r.to)}, next to the ${r.days} days before`)),
    h('div', { cls: 'res' }, S.group === 'website' ? [channel(r, 'website', CH.website[0][1]), health(r), channel(r, 'search', 'Google Search'), words(r)] : CH[S.group].map(([k, t]) => channel(r, k, t)))];
}

/* the frame */
const soft = () => h('div', { cls: 'skel', role: 'status', 'aria-label': 'Loading' }, h('i'), h('i'), h('i'));
const sig = e => e.tagName + '|' + (e.getAttribute('aria-label') || e.textContent);
// each tab is built once and then only shown or hidden; it is built again when what it shows has changed
const views = {}, BUILD = { today, plan, calendar, results };
const view = t => views[t] ||= $('#view').appendChild(h('div', { cls: 'tabv', hidden: true }));
const keyOf = t => JSON.stringify([S.n, t === 'today' ? new Date(Date.now() + 198e5).toISOString().slice(0, 13) : t === 'calendar' ? [S.month, S.day, S.mode] : t === 'results' ? [S.group, S.days] : 0]);
const show = t => { for (const k in views) views[k].hidden = k !== t; };
const arrive = (t, v) => { shown = t; scrollTo(0, 0); if (!calm) v.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.23,1,.32,1)' }); };
let shown, turn = 0;
async function paint() {
  const t = S.tab, mine = ++turn, n = TABS.findIndex(x => x[0] === t), v = view(t);
  document.title = `${TABS[n][1]} | ${S.d.client.name}`; app.dataset.on = t;
  for (const a of document.querySelectorAll('[data-tab]')) a.dataset.tab === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  for (const a of document.querySelectorAll('.glider')) a.style.setProperty('--i', n);
  if (v.key === keyOf(t)) { show(t); if (shown !== t) arrive(t, v); return; }
  const slow = shown !== t ? setTimeout(() => { if (mine !== turn) return; if (!v.key) v.replaceChildren(soft()); show(t); scrollTo(0, 0); }, 200) : 0;
  let nodes, failed; try { nodes = await BUILD[t](); } catch (e) { if (e.status === 401) return enter('again'); if (mine !== turn) return; toast(e.message, true); if (shown === t) return; failed = true; nodes = [none('This could not be loaded', e.message)]; } finally { clearTimeout(slow); }
  if (mine !== turn) return;
  const same = shown === t, y = scrollY, at = same && v.contains(document.activeElement) ? sig(document.activeElement) : null, open = [...v.querySelectorAll('details[open]>summary')].map(sig);
  put(v, nodes); v.key = failed ? null : keyOf(t);
  for (const x of v.querySelectorAll('summary')) if (open.includes(sig(x))) x.parentElement.open = true;
  show(t);
  if (at) [...v.querySelectorAll('a,button,summary,[tabindex]')].find(e => sig(e) === at)?.focus({ preventScroll: true });
  if (same) scrollTo(0, y); else arrive(t, v);
}
const go = t => { if (location.hash !== '#' + t) location.hash = t; else paint(); };
const fromHash = () => { const t = location.hash.slice(1); S.tab = TABS.some(x => x[0] === t) ? t : 'today'; };
const idle = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 300));
async function ahead() { // the other tabs are made ready while nothing else is happening
  for (const t of ['plan', 'calendar', 'results']) {
    await idle(); const v = view(t); if (v.key || S.tab === t) continue;
    try { const nodes = await BUILD[t](); if (!v.key && S.tab !== t) { put(v, nodes); v.key = keyOf(t); v.classList.add('warm'); v.hidden = false; v.offsetHeight; v.hidden = true; v.classList.remove('warm'); } } catch {}
  }
}
async function measureLogo() { // the logo's own width, known before it is put on the card, so nothing jumps
  if (!S.d.client.logo_at) return; const i = new Image(); i.src = pictureAt('logo', S.d.client.logo_at);
  await Promise.race([i.decode().catch(() => {}), new Promise(r => setTimeout(r, 1200))]);
  S.logo = i.naturalHeight ? Math.min(120, Math.round(56 * i.naturalWidth / i.naturalHeight)) : 120;
}
function account() { // name and sign out on wide screens; a small menu behind the picture on phones
  const { d } = S, me = person(d), biz = me.full === d.client.name ? null : h('span', {}, d.client.name);
  const leave = () => d.me.role === 'admin' ? h('a', { cls: 'login', href: '/admin/#' + d.client.id }, 'Back to admin') : h('button', { type: 'button', cls: 'login', onclick: e => busy(e.currentTarget, async () => { await api('auth/logout', {}); location.href = '/portal/?say=out'; }) }, 'Sign out');
  return h('div', { cls: 'me' }, h('div', { cls: 'me-w' }, face(d, me, 40), h('span', { cls: 'who' }, h('b', {}, me.full), biz), leave()),
    h('button', { type: 'button', cls: 'me-b', popovertarget: 'pm', 'aria-label': 'Your account' }, face(d, me, 40)),
    h('div', { cls: 'pm', id: 'pm', popover: 'auto' }, h('b', {}, me.full), me.full === d.client.name ? null : h('span', {}, d.client.name), leave()));
}
function frame() {
  const { d } = S, link = ([k, t, i]) => h('a', { href: '#' + k, data: { tab: k } }, icon(i), h('span', {}, t)), nav = cls => h('nav', { cls: cls + ' glider', 'aria-label': 'Portal' }, h('i', { cls: 'glide', 'aria-hidden': 'true' }), TABS.map(link));
  put(app, h('header', { cls: 'atop' }, h('a', { cls: 'logo', href: '/', 'aria-label': 'Brandspace, home page' }, h('img', { src: '/img/logo.svg', width: 173, height: 42, alt: 'Brandspace' })), nav('atabs'), account()),
    d.me.role === 'admin' ? h('p', { cls: 'viewing' }, `You see what ${d.client.name} sees.`) : null, h('main', { id: 'view', cls: 'view-p' }), nav('btabs'));
}
async function pulse() { // looks every half minute; new ticks appear by themselves
  if (document.hidden || !S.d) return; try { const { v } = await Q('portal/pulse'); if (S.v && v !== S.v) { const was = new Map(S.d.work.map(w => [w.id, w.status])), face0 = JSON.stringify([S.d.me, S.d.client]); S.d = await Q('portal'); await measureLogo(); S.work.clear(); S.n++; if (face0 !== JSON.stringify([S.d.me, S.d.client])) $('.me', app).replaceWith(account()); const news = S.d.work.filter(w => was.has(w.id) && w.status === 'done' && was.get(w.id) !== 'done'); S.fresh = new Set(news.map(w => w.id)); await paint(); news.slice(0, 3).forEach(w => toast(`Just finished: ${w.title}`)); setTimeout(() => S.fresh.clear(), 1500); } S.v = v; } catch (e) { if (e.status === 401) enter('again'); }
}
async function boot() {
  const say = new URLSearchParams(location.search).get('say'), slow = setTimeout(() => { app.hidden = false; app.replaceChildren(h('div', { cls: 'atop' }), h('div', { cls: 'view-p' }, soft())); }, 150);
  try { if (say) { const me = await api('me'); if (!me.user) { clearTimeout(slow); return enter(); } } S.d = await Q('portal'); if (say) history.replaceState(null, '', location.pathname + location.hash); await measureLogo(); } catch (e) { return e.status === 401 ? enter() : e.status === 400 ? location.replace('/admin/') : (app.hidden = false, app.replaceChildren(none('The portal could not be opened', e.message))); } finally { clearTimeout(slow); }
  app.hidden = false; $('#login').hidden = true; document.documentElement.classList.add('in'); frame(); fromHash(); await paint(); ahead(); addEventListener('hashchange', () => { fromHash(); paint(); }); pulse(); setInterval(pulse, 30000);
  document.addEventListener('visibilitychange', () => { document.documentElement.classList.toggle('asleep', document.hidden); pulse(); });
}
boot();
