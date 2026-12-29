'use strict';
const { route, send, Say, body, str, ip, limit } = require('./_lib/http');
const { q } = require('./_lib/db');
const cat = require('./_lib/catalogue');
/* A visitor's list. Nothing is sold or paid here: the shop calls back. */
module.exports = route(async (req, res) => {
  if (req.method !== 'POST') throw new Say(405, 'Not allowed.');
  const b = body(req);
  if (b.website) return send(res, 200, { ok: true }); /* a field people never see; only robots fill it */
  const name = str(b.name, 80), phone = str(b.phone, 30).replace(/[^\d+]/g, ''), digits = phone.replace(/\D/g, '');
  if (name.length < 2) throw new Say(400, 'Please give your name.');
  if (digits.length < 10 || digits.length > 15) throw new Say(400, 'Please give a phone number with at least 10 digits.');
  const lines = cat.resolve(await cat.load(), b.lines);
  await limit(q, 'enquiry:' + ip(req), 8, 60, 'You have sent several lists already. Please call the shop, or try again in an hour.');
  const r = await q('INSERT INTO pz_enquiry (name, phone, message, lines, created_at) VALUES (?1, ?2, ?3, ?4, CAST(?5 AS INTEGER)) RETURNING id', [name, phone, str(b.message, 1000), JSON.stringify(lines), Date.now()]);
  send(res, 200, { ok: true, id: Number(r[0].id) });
});
