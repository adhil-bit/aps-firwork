'use strict';
const { route, Say } = require('../_lib/http');
const { q } = require('../_lib/db');
/* A product photo uploaded in the dashboard. Its address never changes content, so it may be kept for a year. */
module.exports = route(async (req, res) => {
  const id = String((req.query && req.query.id) || new URL(req.url, 'http://x').pathname.split('/').pop());
  if (req.method !== 'GET' || !/^[A-Za-z0-9_-]{16,40}$/.test(id)) throw new Say(404, 'Not found.');
  const r = await q("SELECT type, encode(bytes, 'base64') AS b FROM pz_image WHERE id = $1", [id]);
  if (!r.length) throw new Say(404, 'Not found.');
  res.statusCode = 200;
  res.setHeader('Content-Type', r[0].type);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
  res.end(Buffer.from(r[0].b, 'base64'));
});
