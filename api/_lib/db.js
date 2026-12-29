'use strict';
/* Neon Postgres. The connection string comes from Vercel (Storage > Neon sets it by itself).
   The tables are made on first use, so there is nothing to run by hand. */
const URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
const configured = Boolean(URL);
const TABLES = [
  `CREATE TABLE IF NOT EXISTS pz_doc (key text PRIMARY KEY, rev integer NOT NULL, body jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS pz_admin (email text PRIMARY KEY, salt text NOT NULL, hash text NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS pz_admin_single ON pz_admin ((true))`,
  `CREATE TABLE IF NOT EXISTS pz_session (token text PRIMARY KEY, email text NOT NULL, expires_at timestamptz NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS pz_hit (bucket text NOT NULL, at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS pz_hit_i ON pz_hit (bucket, at)`,
  `CREATE TABLE IF NOT EXISTS pz_image (id text PRIMARY KEY, type text NOT NULL, bytes bytea NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS pz_enquiry (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), status text NOT NULL DEFAULT 'new', note text NOT NULL DEFAULT '', name text NOT NULL, phone text NOT NULL, message text NOT NULL DEFAULT '', lines jsonb NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS pz_enquiry_i ON pz_enquiry (status, id DESC)`
];
let client = null, ready = null;
function sql() {
  if (!client) client = require('@neondatabase/serverless').neon(URL, { fullResults: true });
  return client;
}
async function raw(text, params) { return sql().query(text, params || []); }
async function ensure() {
  if (!ready) ready = (async () => {
    try { await raw('SELECT 1 FROM pz_enquiry LIMIT 1'); return; } catch (e) { /* first run: make the tables */ }
    for (const t of TABLES) await raw(t);
  })().catch((e) => { ready = null; throw e; });
  return ready;
}
/** Rows of a query. Values always travel as $1, $2 ... never inside the text. */
async function q(text, params) {
  if (!configured) { const e = new Error('The database is not connected yet.'); e.status = 503; throw e; }
  await ensure();
  const r = await raw(text, params);
  const rows = r.rows || [];
  rows.count = Number(r.rowCount || 0);
  return rows;
}
module.exports = { q, configured };
