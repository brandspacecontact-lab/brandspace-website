// Reads each client's own results from Google and Meta. It only reads. Nothing is posted or changed there.
import { Err, open, now, today, addDays } from './util.js';
import { KINDS } from './metrics.js';
const GRAPH = 'https://graph.facebook.com/v27.0/', STALE = 6 * 3600000;
const ymd = d => ({ y: +d.slice(0, 4), m: +d.slice(5, 7), d: +d.slice(8) }), days = (a, b) => { const l = []; for (let d = a; d <= b; d = addDays(d, 1)) l.push(d); return l; };
async function call(url, o = {}) {
  const r = await fetch(url, { ...o, signal: AbortSignal.timeout(28000) }), j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) { const m = j.error?.message || j.error_description || `Answer ${r.status}`; throw Object.assign(new Error(String(m).replace(/access_token=[^&\s]+/g, '').slice(0, 220)), { status: r.status }); } return j;
}
async function google(env, q, box) { // a fresh one-hour pass from the stored, encrypted key
  if (box.g) return box.g; const s = await q.one(`SELECT value FROM secrets WHERE name='google'`); if (!s) throw new Err(400, 'The agency Google account is not connected yet.');
  const { refresh } = JSON.parse(await open(env, s.value));
  return box.g = { authorization: 'Bearer ' + (await call('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: refresh, grant_type: 'refresh_token' }) })).access_token, 'content-type': 'application/json' };
}
const meta = env => { if (!env.META_TOKEN) throw new Err(400, 'The Meta key (META_TOKEN) is not set yet.'); return { headers: { authorization: 'Bearer ' + env.META_TOKEN } }; };
const apiKey = env => { if (!env.GOOGLE_API_KEY) throw new Err(400, 'The Google API key (GOOGLE_API_KEY) is not set yet.'); return env.GOOGLE_API_KEY; };

const READ = { // each one gives back lines: [channel, metric, date, value]
  async ga4({ env, q, account, box, to }) {
    const names = ['users', 'sessions', 'pageviews', 'enquiries', 'engaged'], r = await call(`https://analyticsdata.googleapis.com/v1beta/properties/${account}:runReport`, { method: 'POST', headers: await google(env, q, box), body: JSON.stringify({ dateRanges: [{ startDate: '90daysAgo', endDate: 'yesterday' }], dimensions: [{ name: 'date' }], metrics: ['activeUsers', 'sessions', 'screenPageViews', 'keyEvents', 'engagementRate'].map(name => ({ name })), limit: 200 }) });
    return (r.rows || []).flatMap(x => { const d = x.dimensionValues[0].value.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'); return names.map((n, i) => ['website', n, d, +x.metricValues[i].value * (n === 'engaged' ? 100 : 1)]); });
  },
  async gsc({ env, q, account, box, to, client }) {
    const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(account)}/searchAnalytics/query`, ask = async b => (await call(url, { method: 'POST', headers: await google(env, q, box), body: JSON.stringify(b) })).rows || [];
    const [byDay, nowQ, oldQ] = [await ask({ startDate: addDays(to, -89), endDate: to, dimensions: ['date'], rowLimit: 100 }), await ask({ startDate: addDays(to, -27), endDate: to, dimensions: ['query'], rowLimit: 30 }), await ask({ startDate: addDays(to, -55), endDate: addDays(to, -28), dimensions: ['query'], rowLimit: 200 })];
    const old = new Map(oldQ.map(r => [r.keys[0], r.position])), t = now(), r1 = v => v == null ? null : Math.round(v * 10) / 10;
    if (nowQ.length) await q.batch([q.prep(`DELETE FROM keywords WHERE client_id=? AND source='google'`, client), ...nowQ.map(r => q.prep(`INSERT INTO keywords (client_id,phrase,position,previous,source,date,updated_at) VALUES (?,?,?,?,'google',?,?) ON CONFLICT(client_id,phrase) DO NOTHING`, client, r.keys[0].slice(0, 160), r1(r.position), r1(old.get(r.keys[0])), to, t))]);
    return byDay.flatMap(r => [['search', 'clicks', r.keys[0], r.clicks], ['search', 'shown', r.keys[0], r.impressions], ...(r.impressions ? [['search', 'position', r.keys[0], r.position]] : [])]);
  },
  async gbp({ env, q, account, box, to }) {
    const M = { CALL_CLICKS: 'calls', BUSINESS_DIRECTION_REQUESTS: 'directions', WEBSITE_CLICKS: 'website', BUSINESS_CONVERSATIONS: 'messages', BUSINESS_IMPRESSIONS_DESKTOP_MAPS: 'maps', BUSINESS_IMPRESSIONS_MOBILE_MAPS: 'maps', BUSINESS_IMPRESSIONS_DESKTOP_SEARCH: 'search', BUSINESS_IMPRESSIONS_MOBILE_SEARCH: 'search' };
    const a = ymd(addDays(to, -89)), b = ymd(to), p = new URLSearchParams([...Object.keys(M).map(m => ['dailyMetrics', m]), ...[['start_date', a], ['end_date', b]].flatMap(([k, v]) => [[`dailyRange.${k}.year`, v.y], [`dailyRange.${k}.month`, v.m], [`dailyRange.${k}.day`, v.d]])]);
    const r = await call(`https://businessprofileperformance.googleapis.com/v1/locations/${account}:fetchMultiDailyMetricsTimeSeries?${p}`, { headers: await google(env, q, box) }), sum = new Map();
    for (const m of (r.multiDailyMetricTimeSeries || []).flatMap(x => x.dailyMetricTimeSeries || [])) for (const v of m.timeSeries?.datedValues || []) { const d = `${v.date.year}-${String(v.date.month).padStart(2, '0')}-${String(v.date.day).padStart(2, '0')}`, k = M[m.dailyMetric] + '|' + d; if (M[m.dailyMetric]) sum.set(k, (sum.get(k) || 0) + Number(v.value || 0)); }
    return [...sum].map(([k, v]) => ['google', ...k.split('|'), v]);
  },
  async speed({ env, account }) {
    const p = new URLSearchParams({ url: account, strategy: 'mobile', key: apiKey(env), fields: 'lighthouseResult/categories/*/score' }); ['performance', 'seo', 'accessibility', 'best-practices'].forEach(c => p.append('category', c));
    const c = (await call('https://www.googleapis.com/pagespeedonline/v5/runPagespeed?' + p)).lighthouseResult?.categories || {}, M = { performance: 'speed', seo: 'seo', accessibility: 'access', 'best-practices': 'practice' };
    return Object.entries(M).filter(([k]) => c[k]?.score != null).map(([k, n]) => ['speed', n, today(), Math.round(c[k].score * 100)]);
  },
  async youtube({ env, q, account, client }) { // public totals once a day; a day's views are the difference between two days
    const s = (await call(`https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${account}&key=${encodeURIComponent(apiKey(env))}`)).items?.[0]?.statistics; if (!s) throw new Err(400, 'YouTube does not know this channel ID.');
    const t = today(), before = await q.one(`SELECT value,date FROM metrics WHERE client_id=? AND channel='youtube' AND metric='_total' AND date<? ORDER BY date DESC LIMIT 1`, client, t), l = [['youtube', '_total', t, +s.viewCount]];
    if (!s.hiddenSubscriberCount) l.push(['youtube', 'followers', t, +s.subscriberCount]); if (before && before.date === addDays(t, -1)) l.push(['youtube', 'views', before.date, Math.max(0, s.viewCount - before.value)]); return l;
  },
  async instagram({ env, q, account, client, to }) {
    const o = meta(env), M = { views: 'views', reach: 'reach', total_interactions: 'engagement', likes: 'likes', comments: 'comments', saves: 'saves', shares: 'shares' }, l = [];
    const p = await call(`${GRAPH}${account}?fields=followers_count`, o); l.push(['instagram', 'followers', today(), p.followers_count]);
    const have = new Set((await q.all(`SELECT DISTINCT date FROM metrics WHERE client_id=? AND channel='instagram' AND metric='reach' AND date>=?`, client, addDays(to, -29))).map(r => r.date)), want = days(addDays(to, -29), to).filter(d => !have.has(d) || d >= addDays(to, -1)).slice(-12);
    for (const d of want) { const a = Date.parse(d + 'T00:00:00+05:30') / 1000, r = await call(`${GRAPH}${account}/insights?metric=${Object.keys(M)}&period=day&metric_type=total_value&since=${a}&until=${a + 86400}`, o); for (const m of r.data || []) if (M[m.name] && m.total_value) l.push(['instagram', M[m.name], d, m.total_value.value]); }
    return l;
  },
  async facebook({ env, account, to }) { // Meta renames these often: ask one by one, keep what is still answered
    const o = meta(env), l = [], p = await call(`${GRAPH}${account}?fields=followers_count,access_token`, o); if (p.followers_count != null) l.push(['facebook', 'followers', today(), p.followers_count]);
    const page = p.access_token ? { headers: { authorization: 'Bearer ' + p.access_token } } : o; let miss = '';
    for (const [n, names] of [['views', ['page_media_view']], ['reach', ['page_total_media_view_unique']], ['engagement', ['page_post_engagements']]]) for (const m of names) try { const r = await call(`${GRAPH}${account}/insights/${m}?period=day&since=${addDays(to, -88)}&until=${addDays(to, 1)}`, page); for (const v of r.data?.[0]?.values || []) if (typeof v.value === 'number') l.push(['facebook', n, addDays(v.end_time.slice(0, 10), -1), v.value]); break; } catch (e) { miss = e.message; }
    if (l.length < 2 && miss) throw new Error(miss); return l;
  },
};
export async function refresh(env, q, { client = null, force = false, most = 3 } = {}) {
  const old = force ? now() + 1 : now() - STALE, list = await q.all(`SELECT c.* FROM connections c JOIN clients k ON k.id=c.client_id AND k.status='active' WHERE (c.last_sync IS NULL OR c.last_sync<?)${client ? ' AND c.client_id=?' : ''} ORDER BY c.last_sync IS NOT NULL,c.last_sync LIMIT ?`, old, ...(client ? [client] : []), most), box = {}, out = [];
  for (const c of list) {
    const mine = await q.run('UPDATE connections SET last_sync=? WHERE client_id=? AND kind=? AND last_sync IS ?', now(), c.client_id, c.kind, c.last_sync); if (!mine.changes) continue; // another visit is already on it
    try {
      const rows = (await READ[c.kind]({ env, q, box, account: c.account, client: c.client_id, to: addDays(today(), -1) })).filter(r => Number.isFinite(+r[3]));
      for (let i = 0; i < rows.length; i += 90) await q.batch(rows.slice(i, i + 90).map(r => q.prep(`INSERT INTO metrics (client_id,channel,metric,date,value,source) VALUES (?,?,?,?,?,?) ON CONFLICT(client_id,channel,metric,date) DO UPDATE SET value=excluded.value,source=excluded.source WHERE metrics.source IS NOT 'admin'`, c.client_id, r[0], r[1], r[2], +r[3], c.kind)));
      await q.run(`UPDATE connections SET status='ok',error=NULL WHERE client_id=? AND kind=?`, c.client_id, c.kind); out.push({ client: c.client_id, kind: c.kind, ok: true, lines: rows.length });
    } catch (e) { const m = String(e?.message || 'No answer').slice(0, 220); await q.run(`UPDATE connections SET status='error',error=? WHERE client_id=? AND kind=?`, m, c.client_id, c.kind); out.push({ client: c.client_id, kind: c.kind, ok: false, error: `${KINDS[c.kind].name}: ${m}` }); }
  }
  return out;
}
