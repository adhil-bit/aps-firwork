'use strict';
const crypto = require('crypto');
const { promisify } = require('util');
const { q, configured } = require('./db');
const { Say, str, ip, limit } = require('./http');
const scrypt = promisify(crypto.scrypt);
const DAYS = 7, COOKIE = 'pz_admin';
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const derive = async (pw, salt) => (await scrypt(String(pw), salt, 32)).toString('hex');
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(String(a))), Buffer.from(sha(String(b))));
const code = () => String(process.env.ADMIN_SETUP_CODE || '').trim();
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function cookie(req) {
  const m = String(req.headers.cookie || '').match(/(?:^|;\s*)pz_admin=([A-Za-z0-9_-]{20,})/);
  return m ? m[1] : '';
}
function setCookie(req, res, value, age) {
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(String(req.headers.host || ''));
  res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${local ? '' : '; Secure'}`);
}
async function who(req) {
  const t = cookie(req); if (!t) return '';
  const r = await q('SELECT email FROM pz_session WHERE token = ?1 AND expires_at > CAST(?2 AS INTEGER)', [sha(t), Date.now()]);
  return r.length ? r[0].email : '';
}
async function need(req) { const e = await who(req); if (!e) throw new Say(401, 'Please sign in.'); return e; }
/** Every admin call that is not a plain page must come from our own page. */
function guard(req) {
  if (req.headers['x-admin'] !== '1') throw new Say(403, 'This request was not made from the dashboard.');
  const o = req.headers.origin;
  if (o) { let h = ''; try { h = new URL(o).host; } catch (e) { /* refused below */ } if (h !== req.headers.host && h !== req.headers['x-forwarded-host']) throw new Say(403, 'This request was not made from the dashboard.'); }
}
async function start(req, res, email) {
  const t = crypto.randomBytes(32).toString('base64url');
  await q('DELETE FROM pz_session WHERE expires_at < CAST(?1 AS INTEGER)', [Date.now()]);
  await q('INSERT INTO pz_session (token, email, expires_at) VALUES (?1, ?2, CAST(?3 AS INTEGER))', [sha(t), email, Date.now() + DAYS * 86400000]);
  setCookie(req, res, t, DAYS * 86400);
}
function goodPassword(pw) {
  pw = String(pw == null ? '' : pw);
  if (pw.length < 12) throw new Say(400, 'Use a password of 12 characters or more.');
  if (pw.length > 200) throw new Say(400, 'That password is too long.');
  return pw;
}
async function session(req) {
  if (!configured) return { signedIn: false, email: '', needsSetup: true, setupReady: false, message: 'The database is not connected yet. In Vercel, under Settings, Environment Variables, add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN, then deploy again.' };
  const email = await who(req), n = await q('SELECT 1 FROM pz_admin LIMIT 1'), needsSetup = !n.length;
  const ready = code().length >= 8;
  return { signedIn: Boolean(email), email, needsSetup, setupReady: ready, message: needsSetup && !ready ? 'Add ADMIN_SETUP_CODE (8 characters or more) in Vercel under Settings, Environment Variables, then deploy again.' : '' };
}
async function setup(req, res, b) {
  await limit(q, 'setup:' + ip(req), 10, 60, 'Too many tries. Please wait an hour.');
  if (code().length < 8) throw new Say(503, 'Add ADMIN_SETUP_CODE in Vercel first.');
  if (!same(str(b.code, 200), code())) throw new Say(403, 'That setup code is not right.');
  const email = str(b.email, 120).toLowerCase(); if (!EMAIL.test(email)) throw new Say(400, 'That email does not look right.');
  const salt = crypto.randomBytes(16).toString('hex'), hash = await derive(goodPassword(b.password), salt);
  const r = await q('INSERT INTO pz_admin (email, salt, hash, created_at) VALUES (?1, ?2, ?3, CAST(?4 AS INTEGER)) ON CONFLICT DO NOTHING RETURNING email', [email, salt, hash, Date.now()]);
  if (!r.length) throw new Say(409, 'The owner account already exists. Please sign in.');
  await start(req, res, email); return { ok: true, email };
}
async function check(email, password) {
  const r = await q('SELECT email, salt, hash FROM pz_admin WHERE email = ?1', [email]);
  const row = r[0] || { salt: '0'.repeat(32), hash: '' };
  return same(await derive(password, row.salt), row.hash) && Boolean(r[0]);
}
async function login(req, res, b) {
  const email = str(b.email, 120).toLowerCase(), wait = 'Too many tries. Please wait 15 minutes.';
  await limit(q, 'login:' + ip(req), 10, 15, wait);
  await limit(q, 'login:' + email, 20, 15, wait);
  if (!await check(email, String(b.password || '').slice(0, 200))) throw new Say(403, 'That email or password is not right.');
  await start(req, res, email); return { ok: true, email };
}
async function logout(req, res) { const t = cookie(req); if (t) await q('DELETE FROM pz_session WHERE token = ?1', [sha(t)]); setCookie(req, res, '', 0); return { ok: true }; }
async function password(req, res, b) {
  const email = await need(req);
  await limit(q, 'password:' + email, 10, 15, 'Too many tries. Please wait 15 minutes.');
  if (!await check(email, String(b.current || '').slice(0, 200))) throw new Say(403, 'The current password is not right.');
  const salt = crypto.randomBytes(16).toString('hex'), hash = await derive(goodPassword(b.next), salt);
  await q('UPDATE pz_admin SET salt = ?2, hash = ?3 WHERE email = ?1', [email, salt, hash]);
  await q('DELETE FROM pz_session WHERE email = ?1', [email]); /* signs out every other device */
  await start(req, res, email); return { ok: true };
}
module.exports = { session, setup, login, logout, password, need, guard };
