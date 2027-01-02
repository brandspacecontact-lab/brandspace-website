// The database (Cloudflare D1). It builds and updates its own tables the first time it is used.
import { Err } from './util.js';
const V = [[
  `CREATE TABLE clients (id TEXT PRIMARY KEY, name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', start_date TEXT, plan_name TEXT, plan_note TEXT, website TEXT, contact_name TEXT, contact_wa TEXT, created_at INTEGER, updated_at INTEGER)`,
  `CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT, role TEXT NOT NULL CHECK (role IN ('client','admin')), client_id TEXT, google_sub TEXT UNIQUE, picture TEXT, active INTEGER NOT NULL DEFAULT 1, created_at INTEGER, last_login INTEGER)`,
  `CREATE TABLE sessions (hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at INTEGER, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE services (id INTEGER PRIMARY KEY, client_id TEXT NOT NULL, name TEXT NOT NULL, detail TEXT, status TEXT NOT NULL DEFAULT 'active', sort INTEGER DEFAULT 0, updated_at INTEGER)`,
  `CREATE TABLE goals (id INTEGER PRIMARY KEY, client_id TEXT NOT NULL, title TEXT NOT NULL, detail TEXT, unit TEXT, start_value REAL, target_value REAL, current_value REAL, due TEXT, status TEXT NOT NULL DEFAULT 'open', sort INTEGER DEFAULT 0, updated_at INTEGER)`,
  `CREATE TABLE plans (id INTEGER PRIMARY KEY, client_id TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('strategy','month')), month TEXT NOT NULL DEFAULT '', title TEXT NOT NULL, body TEXT, points TEXT, sort INTEGER DEFAULT 0, updated_at INTEGER, ext_id TEXT, UNIQUE (client_id, ext_id))`,
  `CREATE TABLE work (id INTEGER PRIMARY KEY, client_id TEXT NOT NULL, date TEXT NOT NULL, title TEXT NOT NULL, detail TEXT, service TEXT, who TEXT, status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','doing','done','moved')), link TEXT, source TEXT NOT NULL DEFAULT 'admin', ext_id TEXT, visible INTEGER NOT NULL DEFAULT 1, locked INTEGER NOT NULL DEFAULT 0, created_at INTEGER, updated_at INTEGER, done_at INTEGER, UNIQUE (client_id, ext_id))`,
  `CREATE INDEX work_day ON work (client_id, date)`,
  `CREATE TABLE metrics (client_id TEXT NOT NULL, channel TEXT NOT NULL, metric TEXT NOT NULL, date TEXT NOT NULL, value REAL NOT NULL, source TEXT, PRIMARY KEY (client_id, channel, metric, date)) WITHOUT ROWID`,
  `CREATE TABLE keywords (id INTEGER PRIMARY KEY, client_id TEXT NOT NULL, phrase TEXT NOT NULL, position REAL, previous REAL, page TEXT, source TEXT, date TEXT, updated_at INTEGER, UNIQUE (client_id, phrase))`,
  `CREATE TABLE connections (client_id TEXT NOT NULL, kind TEXT NOT NULL, account TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', error TEXT, last_sync INTEGER, updated_at INTEGER, PRIMARY KEY (client_id, kind))`,
  `CREATE TABLE updates (id INTEGER PRIMARY KEY, client_id TEXT NOT NULL, title TEXT NOT NULL, body TEXT, by_name TEXT, created_at INTEGER, updated_at INTEGER)`,
  `CREATE TABLE enquiries (id INTEGER PRIMARY KEY, name TEXT, business TEXT, phone TEXT, service TEXT, message TEXT, page TEXT, status TEXT NOT NULL DEFAULT 'new', created_at INTEGER, updated_at INTEGER)`,
  `CREATE TABLE audit (id INTEGER PRIMARY KEY, who TEXT, action TEXT, target TEXT, created_at INTEGER)`,
  `CREATE TABLE rate (name TEXT NOT NULL, slot INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (name, slot))`,
  `CREATE TABLE secrets (name TEXT PRIMARY KEY, value TEXT NOT NULL, note TEXT, updated_at INTEGER)`,
], [
  `CREATE TABLE applicants (id INTEGER PRIMARY KEY, google_sub TEXT NOT NULL UNIQUE, email TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, mode TEXT NOT NULL CHECK (mode IN ('office','online')), age INTEGER NOT NULL CHECK (age >= 18), about TEXT NOT NULL, portfolio TEXT, photo TEXT NOT NULL, photo_type TEXT NOT NULL, consent_team INTEGER NOT NULL DEFAULT 0, consented_at INTEGER NOT NULL, show_team INTEGER NOT NULL DEFAULT 0, shown_at INTEGER, status TEXT NOT NULL DEFAULT 'new', created_at INTEGER, updated_at INTEGER)`,
  `CREATE TABLE applicant_sessions (hash TEXT PRIMARY KEY, google_sub TEXT NOT NULL, email TEXT NOT NULL, name TEXT, expires_at INTEGER NOT NULL)`,
], [
  `ALTER TABLE users ADD COLUMN title TEXT NOT NULL DEFAULT 'Sir'`, // how the portal greets this person
  `ALTER TABLE users ADD COLUMN photo TEXT`, `ALTER TABLE users ADD COLUMN photo_type TEXT`, `ALTER TABLE users ADD COLUMN photo_at INTEGER`,
  `ALTER TABLE clients ADD COLUMN logo TEXT`, `ALTER TABLE clients ADD COLUMN logo_type TEXT`, `ALTER TABLE clients ADD COLUMN logo_at INTEGER`,
]];
let ready = null;
export async function db(env) {
  if (!env.DB) throw new Err(503, 'The database is not connected yet.');
  ready ||= (async () => {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS meta (name TEXT PRIMARY KEY, value TEXT)').run();
    const at = Number((await env.DB.prepare(`SELECT value FROM meta WHERE name='schema'`).first())?.value || 0);
    for (let v = at; v < V.length; v++) await env.DB.batch([...V[v].map(s => env.DB.prepare(s)), env.DB.prepare(`INSERT INTO meta (name,value) VALUES ('schema',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value`).bind(String(v + 1))]);
  })().catch(e => { ready = null; throw e; });
  await ready;
  const p = (sql, a) => env.DB.prepare(sql).bind(...a.map(x => x === undefined ? null : x));
  return { all: async (sql, ...a) => (await p(sql, a).all()).results, one: (sql, ...a) => p(sql, a).first(), run: async (sql, ...a) => (await p(sql, a).run()).meta, prep: (sql, ...a) => p(sql, a), batch: l => l.length ? env.DB.batch(l) : [] };
}
export async function limit(q, name, max, seconds) { // at most max tries in this time window
  const slot = Math.floor(Date.now() / 1000 / seconds);
  const r = await q.one('INSERT INTO rate (name,slot,n) VALUES (?,?,1) ON CONFLICT(name,slot) DO UPDATE SET n=n+1 RETURNING n', name + ':' + seconds, slot);
  if (r.n === 1) await q.run('DELETE FROM rate WHERE name=? AND slot<?', name + ':' + seconds, slot);
  if (r.n > max) throw new Err(429, 'Too many tries. Please wait a little and try again.');
}
export const note = (q, who, action, target = '') => q.run('INSERT INTO audit (who,action,target,created_at) VALUES (?,?,?,?)', who, action, String(target).slice(0, 200), Date.now());
