// The client portal: Today, Plan, Calendar, Results.
import { $, put, h, sv, icon, tickMark, STATE, api, toast, wait, busy, add, wd, gap, long, short, week, weekL, num, full, monthName, monthAdd, clock, when, nice, count, chart, meter, ring, calm } from './ui.js';
import { enter, spin } from './enter.js';
const app = $('#app'), who = new URLSearchParams(location.search).get('client'), Q = (p, o = {}) => api(p + '?' + new URLSearchParams({ ...o, ...(who ? { client: who } : {}) }));
const S = { d: null, tab: 'today', v: '', month: null, day: null, mode: 'month', work: new Map(), days: 28, group: 'social', pick: {}, res: new Map(), fresh: new Set() };
const TABS = [['today', 'Today', 'home'], ['plan', 'Plan', 'list'], ['calendar', 'Calendar', 'today'], ['results', 'Results', 'chart']];
const first = n => (n || '').trim().split(/\s+/)[0], plural = (n, a, b = a + 's') => `${nice(n)} ${n === 1 ? a : b}`;

/* pieces */
const job = (w, o = {}) => h('li', { cls: `job ${w.status}${S.fresh.has(w.id) ? ' fresh' : ''}` }, tickMark(w.status, S.fresh.has(w.id)), h('div', { cls: 'job-t' }, h('b', {}, w.title), h('p', {}, [w.service, w.who && `with ${w.who}`].filter(Boolean).join(', ')), o.more && w.detail ? h('p', { cls: 'more' }, w.detail) : null, w.link ? h('a', { href: w.link, target: '_blank', rel: 'noopener noreferrer', cls: 'see' }, 'See it', icon('link')) : null), h('span', { cls: 'st' }, w.status === 'done' ? (w.done_at ? clock(w.done_at) : 'Done') : w.status === 'doing' ? h('span', { cls: 'live' }, 'Now') : STATE[w.status]));
const none = (t, p) => h('div', { cls: 'none' }, h('b', {}, t), h('p', {}, p));
const box = (t, ...k) => h('section', { cls: 'card' }, h('div', { cls: 'card-h' }, h('h2', {}, t)), ...k);
const byDay = l => { const m = new Map(); for (const w of l) m.has(w.date) ? m.get(w.date).push(w) : m.set(w.date, [w]); return m; };
const wa = t => `https://wa.me/${S.d.client.contact_wa || '919454509113'}?text=${encodeURIComponent(t)}`;

/* today */
function today() {
  const { d } = S, t = d.today, mine = d.work.filter(w => w.date === t && w.status !== 'moved'), done = mine.filter(w => w.status === 'done').length, doing = d.work.filter(w => w.status === 'doing'), hour = +new Date(Date.now() + 198e5).toISOString().slice(11, 13), hi = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening', days = byDay(d.work), upcoming = d.work.find(w => w.date > t && w.status === 'planned');
  const big = h('span', {}, String(done)), line = !mine.length ? (upcoming ? `Nothing is planned for today. Next: ${upcoming.title}, ${weekL(upcoming.date)}.` : 'Nothing is planned for today.') : done === mine.length ? 'Everything planned for today is finished.' : done ? 'Finished so far today.' : 'Today’s work is planned. Each line gets a tick when it is finished.';
  const l = [...mine].sort((a, b) => 'done doing planned'.indexOf(a.status) - 'done doing planned'.indexOf(b.status));
  const hero = h('section', { cls: 'hello' }, h('div', { cls: 'hello-t' }, h('p', { cls: 'date' }, h('b', { cls: 'biz' }, d.client.name), long(t)), h('h1', {}, `${hi}, ${(d.me.role === 'admin' ? d.client.name : first(d.me.name)) || 'there'}`), mine.length ? h('p', { cls: 'score', 'aria-label': `${done} of ${mine.length} done today` }, big, h('i', {}, `of ${mine.length}`)) : null, h('p', { cls: 'lead' }, line), mine.length ? h('div', { cls: 'steps', 'aria-hidden': 'true' }, l.map(w => h('i', { cls: w.status }))) : null), h('div', { cls: 'hello-l', 'aria-hidden': 'true' }, h('img', { src: '/img/hero-logo-800.avif', width: 800, height: 800, alt: '' }), h('canvas')));
  count(big, done);
  const strip = Array.from({ length: 7 }, (_, i) => add(d.monday, i)).map(x => { const w = (days.get(x) || []).filter(y => y.status !== 'moved'), n = w.filter(y => y.status === 'done').length; return h('li', {}, h('button', { type: 'button', cls: `dayb${x === t ? ' on' : ''}`, 'aria-label': `${long(x)}: ${plural(w.length, 'job')}, ${n} done`, onclick: () => { S.day = x; S.month = x.slice(0, 7); go('calendar'); } }, h('span', {}, week(x)), h('b', {}, num(x)), h('i', { cls: w.length && n === w.length ? 'all' : '' }, w.length ? (n === w.length ? icon('tick') : `${n}/${w.length}`) : '–'))); });
  const month = d.plans.find(p => p.kind === 'month' && p.month === t.slice(0, 7));
  const notes = d.updates.length ? box('Notes from the team', h('ul', { cls: 'notes' }, d.updates.slice(0, 4).map(u => h('li', {}, h('b', {}, u.title), u.body ? h('p', {}, u.body) : null, h('small', {}, [u.by_name, when(u.created_at, t)].filter(Boolean).join(', ')))))) : null;
  return [hero, h('div', { cls: 'cols' },
    h('div', { cls: 'main' },
      doing.length ? h('section', { cls: 'now' }, h('p', { cls: 'live' }, 'Being done right now'), doing.map(w => h('div', {}, h('h2', {}, w.title), h('p', {}, [w.who ? `${w.who} is on it` : 'We are on it', w.service].filter(Boolean).join('. '))))) : null,
      box('Today’s work', l.length ? h('ul', { cls: 'jobs' }, l.map(w => job(w, { more: true }))) : none('A quiet day', 'Your calendar shows what comes next.')),
      box('This week', h('ul', { cls: 'strip' }, strip)),
      notes),
    h('div', { cls: 'side' },
      h('section', { cls: 'total' }, h('b', {}, nice(d.done)), h('p', {}, d.first ? `pieces of work finished for ${d.client.name} since ${full(d.first)}` : 'pieces of work finished so far')),
      d.goals.filter(g => g.status === 'open').length ? box('Our goals', h('ul', { cls: 'goals' }, d.goals.filter(g => g.status === 'open').slice(0, 3).map(goal))) : null,
      month ? box(monthName(month.month), h('p', { cls: 'big' }, month.title), h('button', { type: 'button', cls: 'go', onclick: () => go('plan') }, 'See the plan')) : null,
      h('section', { cls: 'ask' }, h('p', {}, h('b', {}, d.client.contact_name ? `Questions? Ask ${d.client.contact_name}.` : 'Questions? Ask us.')), h('a', { cls: 'btn', href: wa(`Hello, this is ${first(d.me.name) || d.client.name}. I have a question about our work.`), target: '_blank', rel: 'noopener noreferrer' }, 'WhatsApp us'))))];
}
function goal(g) {
  const a = g.start_value ?? 0, has = g.target_value != null && g.current_value != null && g.target_value !== a, p = has ? (g.current_value - a) / (g.target_value - a) * 100 : 0;
  return h('li', {}, h('b', {}, g.title), g.detail ? h('p', {}, g.detail) : null, has ? [meter(p, g.title), h('p', { cls: 'gnum' }, h('b', {}, nice(g.current_value)), ` of ${nice(g.target_value)} ${g.unit || ''}`)] : null, h('small', {}, [g.status === 'reached' ? 'Reached' : null, g.start_value != null && has ? `Started at ${nice(g.start_value)}` : null, g.due && g.status === 'open' ? `Aim: ${full(g.due)}` : null].filter(Boolean).join('. ')));
}

/* plan */
function plan() {
  const { d } = S, st = d.plans.filter(p => p.kind === 'strategy'), m = d.plans.filter(p => p.kind === 'month'), now = d.today.slice(0, 7), cur = m.filter(p => p.month === now), next = m.filter(p => p.month > now).sort((a, b) => a.month < b.month ? -1 : 1), old = m.filter(p => p.month < now), pts = l => l.length ? h('ol', { cls: 'pts-n' }, l.map(x => h('li', {}, x))) : null;
  const mon = (p, on) => h('article', { cls: 'month' + (on ? ' on' : '') }, h('p', { cls: 'tagm' }, on ? `This month, ${monthName(p.month)}` : monthName(p.month)), h('h3', {}, p.title), p.body ? h('p', {}, p.body) : null, pts(p.points));
  return [h('header', { cls: 'ph' }, h('h1', {}, d.client.plan_name || 'Your plan'), h('p', { cls: 'lead' }, d.client.plan_note || ''), d.client.start_date ? h('p', { cls: 'fine' }, `Working together since ${full(d.client.start_date)}`) : null),
    box('What we do for you', d.services.length ? h('ul', { cls: 'servs' }, d.services.map(s => h('li', {}, h('h3', {}, s.name), s.detail ? h('p', {}, s.detail) : null, s.status === 'paused' ? h('small', {}, 'Paused for now') : null))) : none('Coming soon', 'Your team is writing this list.')),
    st.length ? h('section', { cls: 'strategy' }, st.map(p => h('div', {}, h('p', { cls: 'tagm' }, 'Our strategy'), h('h2', {}, p.title), p.body ? h('p', { cls: 'lead' }, p.body) : null, pts(p.points)))) : null,
    box('Our goals', d.goals.length ? h('ul', { cls: 'goals wide-g' }, d.goals.map(goal)) : none('Coming soon', 'We set the goals together in the first weeks.')),
    box('Month by month', cur.length + next.length ? h('div', { cls: 'months' }, cur.map(p => mon(p, true)), next.map(p => mon(p))) : none('No month plan yet', 'It appears here before the month begins.'), old.length ? h('details', { cls: 'tab' }, h('summary', {}, 'Earlier months'), h('div', { cls: 'months' }, old.map(p => mon(p)))) : null)];
}

/* calendar */
async function load(m) { // one month with the days around it
  if (S.work.has(m)) return S.work.get(m); const a = add(m + '-01', -wd(m + '-01')), b = add(a, 41), r = (await Q('portal/work', { from: a, to: b })).work; S.work.set(m, r); return r;
}
async function calendar(host) {
  const { d } = S; S.month ||= d.today.slice(0, 7); S.day ||= d.today; const l = byDay(await load(S.month)), a = add(S.month + '-01', -wd(S.month + '-01')), rows = add(a, 35).slice(0, 7) === S.month ? 6 : 5, low = (d.first || d.today).slice(0, 7), inM = [...l].filter(([x]) => x.slice(0, 7) === S.month).flatMap(x => x[1]), done = inM.filter(w => w.status === 'done').length;
  const move = async n => { S.month = monthAdd(S.month, n); S.day = S.month === d.today.slice(0, 7) ? d.today : S.month + '-01'; await paint(); };
  const cells = Array.from({ length: rows * 7 }, (_, i) => add(a, i)).map(x => { const w = (l.get(x) || []).filter(y => y.status !== 'moved'), n = w.filter(y => y.status === 'done').length, out = x.slice(0, 7) !== S.month; return h('button', { type: 'button', cls: `cell${out ? ' out' : ''}${x === d.today ? ' today' : ''}${x === S.day ? ' on' : ''}${n ? ' h' + Math.min(3, n) : ''}`, 'aria-pressed': String(x === S.day), 'aria-label': `${long(x)}: ${w.length ? `${plural(w.length, 'job')}, ${n} done` : 'nothing planned'}`, onclick: e => { S.day = x; if (out) { S.month = x.slice(0, 7); return void paint(); } $('.cell.on', host)?.setAttribute('aria-pressed', 'false'); $('.cell.on', host)?.classList.remove('on'); e.currentTarget.classList.add('on'); e.currentTarget.setAttribute('aria-pressed', 'true'); $('.dayp', host).replaceWith(dayP(x, l)); if (innerWidth < 1000) $('.dayp', host).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }); } }, h('b', {}, num(x)), w.length ? h('span', { cls: 'cn' }, n === w.length ? [icon('tick'), n] : n ? `${n}/${w.length}` : w.length) : null, h('span', { cls: 'ct' }, w.slice(0, 2).map(y => h('span', { cls: y.status }, y.title)), w.length > 2 ? h('em', {}, `${w.length - 2} more`) : null)); });
  const wk = Array.from({ length: 7 }, (_, i) => add(S.day, i - wd(S.day)));
  put(host, h('header', { cls: 'ph ph-r' }, h('div', {}, h('h1', {}, 'Calendar'), h('p', { cls: 'lead' }, 'Look back at finished work, and ahead at what comes next.')), h('div', { cls: 'seg', role: 'group', 'aria-label': 'View' }, [['month', 'Month'], ['week', 'Week']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(S.mode === k), onclick: () => { S.mode = k; paint(); } }, t)))),
    S.mode === 'month' ? h('div', { cls: 'cal' }, h('section', { cls: 'card' }, h('div', { cls: 'cal-h' }, h('button', { type: 'button', cls: 'round', 'aria-label': 'Month before', disabled: S.month <= low, onclick: () => move(-1) }, icon('left')), h('h2', { 'aria-live': 'polite' }, monthName(S.month)), h('button', { type: 'button', cls: 'round', 'aria-label': 'Next month', disabled: S.month > d.today.slice(0, 7), onclick: () => move(1) }, icon('right')), h('p', {}, inM.length ? `${done} of ${plural(inM.length, 'job')} done` : 'Nothing planned yet')), h('div', { cls: 'wds', 'aria-hidden': 'true' }, wk.map(x => h('span', {}, week(x)))), h('div', { cls: 'grid7' }, cells)), dayP(S.day, l))
      : h('section', { cls: 'card' }, h('div', { cls: 'cal-h' }, h('button', { type: 'button', cls: 'round', 'aria-label': 'Week before', onclick: () => { S.day = add(S.day, -7); S.month = S.day.slice(0, 7); paint(); } }, icon('left')), h('h2', { 'aria-live': 'polite' }, `${short(wk[0])} to ${short(wk[6])}`), h('button', { type: 'button', cls: 'round', 'aria-label': 'Next week', disabled: wk[0] > add(d.monday, 27), onclick: () => { S.day = add(S.day, 7); S.month = S.day.slice(0, 7); paint(); } }, icon('right')), h('p', {}, wk[0] === d.monday ? 'This week' : wk[0] === add(d.monday, 7) ? 'Next week' : '')), h('div', { cls: 'weekg' }, wk.map(x => { const w = l.get(x) || []; return h('div', { cls: 'wday' + (x === d.today ? ' on' : '') }, h('h3', {}, weekL(x), h('span', {}, short(x))), w.length ? h('ul', { cls: 'jobs' }, w.map(y => job(y))) : h('p', { cls: 'fine' }, 'Nothing planned')); }))));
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
function channel(r, ch, title) {
  const keys = Object.keys(M[ch]).filter(k => r.data[ch]?.[k]?.length), conn = S.d.connections.find(c => c.kind === KIND[ch]);
  if (!keys.length) return h('section', { cls: 'card' }, h('div', { cls: 'card-h' }, h('h2', {}, title)), none(conn ? 'Connected. The first numbers are on their way.' : 'Not connected yet', conn ? 'They usually arrive within a day.' : 'Your team connects this account with you. After that, the numbers appear here by themselves.'));
  let on = keys.includes(S.pick[ch]) ? S.pick[ch] : keys[0]; const view = h('div', { cls: 'view' });
  const draw = () => { const [n, how, tell, unit = '', down] = M[ch][on], c = compare(r, ch, on), best = how === 'sum' && c.now.length > 6 ? c.now.reduce((a, p) => p[1] > a[1] ? p : a) : null; view.replaceChildren(h('p', { cls: 'tell' }, h('b', {}, n + ': '), tell, best?.[1] ? ` Best day: ${long(best[0])} with ${nice(best[1])}.` : ''), c.now.length ? chart({ now: c.now, before: c.before, from: r.from, days: r.days, label: n, unit, down }) : none('No numbers in these days', 'Choose a longer time above.')); };
  const tiles = h('div', { cls: 'stats', role: 'group', 'aria-label': `${title}: choose a number` }, keys.map(k => { const c = compare(r, ch, k), b = h('b'), [n, , , unit = ''] = M[ch][k]; count(b, c.v); return h('button', { type: 'button', cls: 'stat', 'aria-pressed': String(k === on), data: { k }, onclick: e => { on = S.pick[ch] = k; for (const x of tiles.children) x.setAttribute('aria-pressed', String(x.dataset.k === k)); draw(); } }, h('span', {}, n), h('span', { cls: 'sv' }, b, unit ? h('i', {}, unit) : null), h('small', { cls: c.good == null ? '' : c.good ? 'up' : 'dn' }, c.word || (c.before.length ? '' : 'first numbers'))); }));
  draw(); return h('section', { cls: 'card' }, h('div', { cls: 'card-h' }, h('h2', {}, title), conn?.last_sync ? h('small', {}, `Updated ${when(conn.last_sync, S.d.today)}`) : null), tiles, view);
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
async function results(host) {
  const key = S.group + S.days, had = $('.res', host); if (!S.res.has(key)) { had?.classList.add('old'); S.res.set(key, await Q('portal/metrics', { group: S.group, days: S.days })); } const r = S.res.get(key);
  put(host, h('header', { cls: 'ph' }, h('h1', {}, 'Results'), h('p', { cls: 'lead' }, 'Your real numbers. Tap a number to see it day by day.')),
    h('div', { cls: 'filters' }, h('div', { cls: 'seg', role: 'group', 'aria-label': 'Days' }, [7, 28, 90].map(n => h('button', { type: 'button', 'aria-pressed': String(S.days === n), onclick: () => { S.days = n; paint(); } }, `${n} days`))), h('div', { cls: 'seg', role: 'group', 'aria-label': 'Which results' }, [['social', 'Social media'], ['website', 'Website'], ['google', 'Google']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(S.group === k), onclick: () => { S.group = k; paint(); } }, t))), h('p', { cls: 'fine' }, `${short(r.from)} to ${short(r.to)}, next to the ${r.days} days before`)),
    h('div', { cls: 'res' }, S.group === 'website' ? [channel(r, 'website', CH.website[0][1]), health(r), channel(r, 'search', 'Google Search'), words(r)] : CH[S.group].map(([k, t]) => channel(r, k, t))));
}

/* the frame */
let shown;
async function paint() {
  const host = $('#view'), t = S.tab, y = scrollY; try { if (t === 'today') host.replaceChildren(...today().filter(Boolean)); else if (t === 'plan') host.replaceChildren(...plan().filter(Boolean)); else { if (shown !== t) wait(true); await (t === 'calendar' ? calendar : results)(host); } } catch (e) { if (e.status === 401) return enter('again'); toast(e.message, true); if (shown !== t) host.replaceChildren(none('This could not be loaded', e.message)); } finally { wait(false); }
  document.title = `${TABS.find(x => x[0] === t)[1]} | ${S.d.client.name}`; for (const a of document.querySelectorAll('[data-tab]')) a.dataset.tab === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (shown === t) scrollTo(0, y); else { shown = t; scrollTo(0, 0); if (!calm) host.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.23,1,.32,1)' }); }
  if (t === 'today') logo();
}
const go = t => { if (location.hash !== '#' + t) location.hash = t; else paint(); };
const fromHash = () => { const t = location.hash.slice(1); S.tab = TABS.some(x => x[0] === t) ? t : 'today'; };
let L; async function logo() { const b = $('.hello-l'); if (!b || calm || innerWidth < 760 || navigator.connection?.saveData) return; try { const { createLogo } = await import('./logo3d.js'); L?.lose?.(); L = await createLogo($('canvas', b), { maxDpr: 1.75 }); if (b.isConnected) spin(L, b, { turn: 0 }); } catch {} }
function frame() {
  const { d } = S, link = ([k, t, i]) => h('a', { href: '#' + k, data: { tab: k } }, icon(i), h('span', {}, t));
  put(app, h('header', { cls: 'atop' }, h('a', { cls: 'logo', href: '/', 'aria-label': 'Brandspace, home page' }, h('img', { src: '/img/logo.svg', width: 173, height: 42, alt: 'Brandspace' })), h('nav', { cls: 'atabs', 'aria-label': 'Portal' }, TABS.map(link)), h('div', { cls: 'me' }, h('span', { cls: 'cname' }, d.client.name), d.me.role === 'admin' ? h('a', { cls: 'login', href: '/admin/#' + d.client.id }, 'Back to admin') : h('button', { type: 'button', cls: 'login', onclick: e => busy(e.currentTarget, async () => { await api('auth/logout', {}); location.href = '/portal/?say=out'; }) }, 'Sign out'))),
    d.me.role === 'admin' ? h('p', { cls: 'peek' }, `You see what ${d.client.name} sees.`) : null, h('main', { id: 'view', cls: 'view-p' }), h('nav', { cls: 'btabs', 'aria-label': 'Portal' }, TABS.map(link)));
}
async function pulse() { // looks every half minute; new ticks appear by themselves
  if (document.hidden || !S.d) return; try { const { v } = await Q('portal/pulse'); if (S.v && v !== S.v) { const was = new Map(S.d.work.map(w => [w.id, w.status])); S.d = await Q('portal'); S.work.clear(); const news = S.d.work.filter(w => was.has(w.id) && w.status === 'done' && was.get(w.id) !== 'done'); S.fresh = new Set(news.map(w => w.id)); await paint(); news.slice(0, 3).forEach(w => toast(`Just finished: ${w.title}`)); setTimeout(() => S.fresh.clear(), 1500); } S.v = v; } catch (e) { if (e.status === 401) enter('again'); }
}
async function boot() {
  wait(true); const say = new URLSearchParams(location.search).get('say'); try { if (say) { const me = await api('me'); if (!me.user) return enter(); } S.d = await Q('portal'); if (say) history.replaceState(null, '', location.pathname + location.hash); } catch (e) { return e.status === 401 ? enter() : e.status === 400 ? location.replace('/admin/') : (app.hidden = false, app.replaceChildren(none('The portal could not be opened', e.message))); } finally { wait(false); }
  app.hidden = false; $('#login').hidden = true; document.documentElement.classList.add('in'); frame(); fromHash(); await paint(); addEventListener('hashchange', () => { fromHash(); paint(); }); pulse(); setInterval(pulse, 30000); document.addEventListener('visibilitychange', pulse);
}
boot();
