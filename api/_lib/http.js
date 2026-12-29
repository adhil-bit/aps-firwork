'use strict';
class Say extends Error { constructor(status, message) { super(message); this.status = status; } }
function send(res, status, obj, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', status === 200 && cache ? cache : 'no-store');
  res.end(JSON.stringify(obj));
}
/** The JSON body as an object. On Vercel req.body is ready; it throws when the JSON is broken. */
function body(req) {
  let b; try { b = req.body; } catch (e) { b = null; }
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Say(400, 'That request could not be read.');
  return b;
}
const str = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
/** Set by Vercel itself; a visitor cannot choose it. */
const ip = (req) => String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || '').split(',')[0].trim() || 'unknown';
const query = (req) => new URL(req.url, 'http://x').searchParams;
/** Wraps a handler: known problems become a sentence, everything else is logged and stays private. */
const route = (fn) => async (req, res) => {
  try { await fn(req, res); }
  catch (e) {
    if (e instanceof Say || (e && e.status)) return send(res, e.status, { error: e.message });
    console.error(req.method, String(req.url).split('?')[0], e && e.message);
    send(res, 500, { error: 'Something went wrong on the server. Please try again.' });
  }
};
/** At most `max` hits in `minutes` for one name. Counts the hit. */
async function limit(q, name, max, minutes, message) {
  await q("DELETE FROM pz_hit WHERE at < now() - interval '1 day'");
  const r = await q("SELECT count(*)::int AS n FROM pz_hit WHERE bucket = $1 AND at > now() - make_interval(mins => $2::int)", [name, minutes]);
  if (Number(r[0].n) >= max) throw new Say(429, message);
  await q('INSERT INTO pz_hit (bucket) VALUES ($1)', [name]);
}
module.exports = { Say, send, body, str, ip, query, route, limit };
