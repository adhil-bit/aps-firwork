'use strict';
/* Everything behind the dashboard, as one function. */
const crypto = require('crypto');
const { route, send, Say, body, str, query } = require('../_lib/http');
const { q } = require('../_lib/db');
const auth = require('../_lib/auth');
const cat = require('../_lib/catalogue');
const STATUS = ['new', 'contacted', 'ready', 'done', 'cancelled'];

const row = (r) => ({ id: Number(r.id), createdAt: Number(r.ms), status: r.status, note: r.note, name: r.name, phone: r.phone, message: r.message, lines: typeof r.lines === 'string' ? JSON.parse(r.lines) : r.lines });
const eid = (v) => { const n = Number(v); if (!Number.isSafeInteger(n) || n < 1) throw new Say(400, 'That enquiry could not be found.'); return n; };

const DO = {
  'GET session': (req) => auth.session(req),
  'POST setup': (req, res) => auth.setup(req, res, body(req)),
  'POST login': (req, res) => auth.login(req, res, body(req)),
  'POST logout': (req, res) => auth.logout(req, res),
  'POST password': (req, res) => auth.password(req, res, body(req)),
  'GET catalogue': async (req) => { await auth.need(req); return cat.load(); },
  'PUT catalogue': async (req) => { await auth.need(req); const b = body(req); if (!b.doc || typeof b.doc !== 'object') throw new Say(400, 'There was nothing to save.'); return cat.save(b.doc); },
  'GET enquiries': async (req) => {
    await auth.need(req);
    const p = query(req), st = STATUS.includes(p.get('status')) ? p.get('status') : '', find = str(p.get('q'), 60).replace(/[\\%_]/g, '\\$&'), before = Number(p.get('before')) || 0;
    const r = await q("SELECT id, (extract(epoch FROM created_at) * 1000)::bigint AS ms, status, note, name, phone, message, lines FROM pz_enquiry WHERE ($1 = '' OR status = $1) AND ($2 = '' OR name ILIKE '%' || $2 || '%' OR phone LIKE '%' || $2 || '%' OR lines::text ILIKE '%' || $2 || '%') AND ($3::bigint = 0 OR id < $3::bigint) ORDER BY id DESC LIMIT 31", [st, find, before]);
    const counts = {}; STATUS.forEach((s) => { counts[s] = 0; });
    (await q('SELECT status, count(*)::int AS n FROM pz_enquiry GROUP BY status')).forEach((x) => { counts[x.status] = Number(x.n); });
    const list = r.slice(0, 30).map(row);
    return { list, next: r.length > 30 ? list[29].id : null, counts };
  },
  'PATCH enquiries': async (req) => {
    await auth.need(req);
    const b = body(req), st = b.status === undefined ? null : b.status, note = b.note === undefined ? null : str(b.note, 1000);
    if (st !== null && !STATUS.includes(st)) throw new Say(400, 'That status is not known.');
    const r = await q('UPDATE pz_enquiry SET status = COALESCE($2::text, status), note = COALESCE($3::text, note) WHERE id = $1 RETURNING id', [eid(b.id), st, note]);
    if (!r.length) throw new Say(404, 'That enquiry was already deleted.');
    return { ok: true };
  },
  'DELETE enquiries': async (req) => { await auth.need(req); await q('DELETE FROM pz_enquiry WHERE id = $1', [eid(body(req).id)]); return { ok: true }; },
  'POST image': async (req) => {
    await auth.need(req);
    const b = body(req), data = Buffer.from(String(b.data || ''), 'base64');
    if (!data.length || data.length > 600 * 1024) throw new Say(400, 'The photo must be smaller than 600 KB.');
    const webp = data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP', jpg = data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
    if (!webp && !jpg) throw new Say(400, 'Please use a JPG or WebP photo.');
    const id = crypto.randomBytes(15).toString('base64url');
    await q("INSERT INTO pz_image (id, type, bytes) VALUES ($1, $2, decode($3, 'base64'))", [id, webp ? 'image/webp' : 'image/jpeg', data.toString('base64')]);
    return { image: 'api/image/' + id };
  }
};
module.exports = route(async (req, res) => {
  const action = String((req.query && req.query.action) || new URL(req.url, 'http://x').pathname.split('/').filter(Boolean).pop() || '');
  auth.guard(req);
  const key = req.method + ' ' + action, fn = Object.prototype.hasOwnProperty.call(DO, key) ? DO[key] : null;
  if (!fn) throw new Say(404, 'Not found.');
  send(res, 200, await fn(req, res));
});
