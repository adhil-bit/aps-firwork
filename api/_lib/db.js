'use strict';
/* Cloudflare D1, reached over Cloudflare's API with a token that may only touch D1.
   The database and its tables are made on first use, so there is nothing to run by hand. */
const ACCOUNT = String(process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
const TOKEN = String(process.env.CLOUDFLARE_API_TOKEN || '').trim();
const NAME = String(process.env.CLOUDFLARE_D1_NAME || 'popperzin').trim();
const BASE = String(process.env.CLOUDFLARE_API_BASE || 'https://api.cloudflare.com/client/v4');
const configured = /^[0-9a-f]{32}$/i.test(ACCOUNT) && TOKEN.length > 20;
const TABLES = [
  `CREATE TABLE IF NOT EXISTS pz_doc (key TEXT PRIMARY KEY, rev INTEGER NOT NULL, body TEXT NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS pz_admin (email TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL, created_at INTEGER NOT NULL, only_one INTEGER NOT NULL DEFAULT 1 UNIQUE CHECK (only_one = 1))`,
  `CREATE TABLE IF NOT EXISTS pz_session (token TEXT PRIMARY KEY, email TEXT NOT NULL, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS pz_hit (bucket TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS pz_hit_i ON pz_hit (bucket, at)`,
  `CREATE INDEX IF NOT EXISTS pz_hit_at ON pz_hit (at)`,
  `CREATE TABLE IF NOT EXISTS pz_image (id TEXT PRIMARY KEY, type TEXT NOT NULL, data TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS pz_enquiry (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new', note TEXT NOT NULL DEFAULT '', name TEXT NOT NULL, phone TEXT NOT NULL, message TEXT NOT NULL DEFAULT '', lines TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS pz_enquiry_i ON pz_enquiry (status, id)`
];
const fail = (status, message) => { const e = new Error(message); e.status = status; return e; };
let ready = null;

async function call(method, path, body, again) {
  let r, j;
  try {
    r = await fetch(`${BASE}/accounts/${ACCOUNT}/d1/database${path}`, {
      method, headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000)
    });
    j = await r.json();
  } catch (e) {
    if (again) return call(method, path, body, false);
    throw fail(503, 'The database did not answer. Please try again in a minute.');
  }
  if (r.ok && j && j.success) return j.result;
  if (again && r.status >= 500) return call(method, path, body, false);
  const why = ((j && j.errors) || []).map((x) => `${x.code} ${x.message}`).join('; ');
  console.error('cloudflare', r.status, why);
  if (r.status === 401 || r.status === 403 || /\b(10000|10001|6003)\b/.test(why)) throw fail(503, 'Cloudflare did not accept the token. In Vercel, check CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN. The token needs the permission D1, Edit.');
  if (r.status === 429) throw fail(503, 'The database is busy. Please try again in a few minutes.');
  const e = new Error('cloudflare ' + r.status + ' ' + why); e.sql = true; throw e;
}
async function find() {
  const list = await call('GET', '?name=' + encodeURIComponent(NAME), null, true);
  const hit = (list || []).find((x) => x.name === NAME);
  return hit ? hit.uuid : '';
}
/* Values go as text and are never part of the SQL. Only reading is repeated after a failure. */
async function run(id, sql, params) {
  const out = await call('POST', `/${id}/query`, { sql, params: (params || []).map((v) => String(v == null ? '' : v)) }, /^\s*SELECT\b/i.test(sql));
  return (Array.isArray(out) ? out[0] : out) || {};
}
async function open() {
  let id = String(process.env.CLOUDFLARE_D1_ID || '').trim() || await find();
  if (!id) {
    try { id = (await call('POST', '', { name: NAME })).uuid; }
    catch (e) { id = e.sql ? await find() : ''; if (!id) throw e; } /* another request was first */
  }
  try { await run(id, 'SELECT 1 FROM pz_enquiry LIMIT 1'); }
  catch (e) { if (!e.sql) throw e; for (const t of TABLES) await run(id, t); }
  return id;
}
/** Rows of a query, with ?1, ?2 ... for the values. */
async function q(sql, params) {
  if (!configured) throw fail(503, 'The database is not connected yet.');
  if (!ready) ready = open().catch((e) => { ready = null; throw e; });
  return (await run(await ready, sql, params)).results || [];
}
module.exports = { q, configured };
