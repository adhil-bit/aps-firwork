'use strict';
const { q, configured } = require('./db');
const { Say, str } = require('./http');
const SEED = require('../../site/data/catalogue.json');
const KEY = 'catalogue';

async function load() {
  if (!configured) return SEED;
  const r = await q('SELECT rev, body FROM pz_doc WHERE key = ?1', [KEY]);
  if (!r.length) return SEED;
  const doc = typeof r[0].body === 'string' ? JSON.parse(r[0].body) : r[0].body;
  doc.rev = Number(r[0].rev); return doc;
}
async function save(doc) {
  const rev = Number(doc.rev); if (!Number.isInteger(rev) || rev < 0) throw new Say(400, 'This page is out of date. Please load it again.');
  const clean = tidy(doc), text = JSON.stringify(clean);
  if (text.length > 900000) throw new Say(400, 'The product list is too large to save.');
  const r = rev === 0
    ? await q('INSERT INTO pz_doc (key, rev, body, updated_at) VALUES (?1, 1, ?2, CAST(?3 AS INTEGER)) ON CONFLICT DO NOTHING RETURNING rev', [KEY, text, Date.now()])
    : await q('UPDATE pz_doc SET rev = rev + 1, body = ?2, updated_at = CAST(?4 AS INTEGER) WHERE key = ?1 AND rev = CAST(?3 AS INTEGER) RETURNING rev', [KEY, text, rev, Date.now()]);
  if (!r.length) throw new Say(409, 'Someone changed this on another device. Load the newest version, then make your change again.');
  return { rev: Number(r[0].rev) };
}

const list = (v, max, what) => { if (v == null) return []; if (!Array.isArray(v)) throw new Say(400, what + ' could not be read.'); if (v.length > max) throw new Say(400, `There can be at most ${max} ${what}.`); return v; };
function id(v, seen, what) {
  const s = String(v || ''); if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(s)) throw new Say(400, `A ${what} has a code that is not allowed.`);
  if (seen.has(s)) throw new Say(400, `Two of the ${what}s share the code "${s}".`); seen.add(s); return s;
}
const name = (v, what) => { const s = str(v, 80); if (!s) throw new Say(400, `Every ${what} needs a name.`); return s; };
function price(v, what) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v); if (!Number.isInteger(n) || n < 0 || n > 10000000) throw new Say(400, `The shop price of "${what}" must be a whole number of rupees.`);
  return n;
}
/* the Malayalam text beside an English one; kept only when it is filled in */
const ml = (x, key, max) => { const s = str(x && x[key], max); return s ? { [key]: s } : {}; };
const pick = (v, ok, d) => (ok.includes(v) ? v : d);
function image(v) {
  const s = str(v, 120);
  if (!s || /^sample:[a-z0-9-]{1,60}$/.test(s) || /^api\/image\/[A-Za-z0-9_-]{16,40}$/.test(s)) return s;
  throw new Say(400, 'A photo has an address that is not allowed. Please upload it again.');
}
/** Checks the whole document field by field and keeps only what we know. */
function tidy(d) {
  const S = ['active', 'soldout', 'hidden'], V = ['active', 'soldout'], c = new Set(), m = new Set(), i = new Set(), b = new Set(), sh = d.shop || {};
  const out = { shop: { phone: str(sh.phone, 40), whatsapp: str(sh.whatsapp, 40), address: str(sh.address, 300), hours: str(sh.hours, 200) } };
  out.categories = list(d.categories, 20, 'categories').map((x) => ({ id: id(x && x.id, c, 'category'), name: name(x.name, 'category'), ...ml(x, 'nameMl', 80) }));
  out.modifiers = list(d.modifiers, 40, 'modifiers').map((x) => {
    const o = new Set(), g = { id: id(x && x.id, m, 'modifier'), name: name(x.name, 'modifier'), help: str(x.help, 160), ...ml(x, 'nameMl', 80), ...ml(x, 'helpMl', 160) };
    g.options = list(x.options, 20, 'options').map((y) => { const n = name(y && y.name, 'option'); return { id: id(y.id, o, 'option'), name: n, ...ml(y, 'nameMl', 80), price: price(y.price, n) }; });
    if (!g.options.length) throw new Say(400, `"${g.name}" needs at least one option.`);
    g.max = Math.min(g.options.length, Math.max(1, Math.trunc(Number(x.max)) || 1)); g.min = Math.min(g.max, Math.max(0, Math.trunc(Number(x.min)) || 0)); return g;
  });
  out.items = list(d.items, 200, 'products').map((x) => {
    const v = new Set(), n = name(x && x.name, 'product'), sc = Number(x.scene);
    return { id: id(x.id, i, 'product'), name: n, ...ml(x, 'nameMl', 80), category: c.has(x.category) ? x.category : '', desc: str(x.desc, 400), ...ml(x, 'descMl', 400), image: image(x.image), status: pick(x.status, S, 'hidden'),
      scene: x.scene !== null && x.scene !== undefined && Number.isInteger(sc) && sc >= 0 && sc <= 4 ? sc : null, price: price(x.price, n),
      variants: list(x.variants, 20, 'variants').map((y) => { const vn = name(y && y.name, 'variant'); return { id: id(y.id, v, 'variant'), name: vn, ...ml(y, 'nameMl', 80), price: price(y.price, n + ', ' + vn), status: pick(y.status, V, 'active') }; }),
      modifiers: [...new Set(list(x.modifiers, 40, 'modifiers').filter((y) => m.has(y)))] };
  });
  const find = new Map(out.items.map((x) => [x.id, x]));
  out.combos = list(d.combos, 100, 'combos').map((x) => {
    const n = name(x && x.name, 'combo');
    const lines = list(x.lines, 30, 'products in a combo').map((y) => {
      const it = find.get(y && y.item); if (!it) throw new Say(400, `The combo "${n}" has a product that no longer exists.`);
      const va = String(y.variant || ''); if (va && !it.variants.some((z) => z.id === va)) throw new Say(400, `The combo "${n}" uses a variant of ${it.name} that no longer exists.`);
      return { item: it.id, variant: va, qty: Math.min(99, Math.max(1, Math.trunc(Number(y.qty)) || 1)) };
    });
    if (!lines.length) throw new Say(400, `The combo "${n}" needs at least one product.`);
    return { id: id(x.id, b, 'combo'), name: n, desc: str(x.desc, 400), ...ml(x, 'nameMl', 80), ...ml(x, 'descMl', 400), image: image(x.image), status: pick(x.status, S, 'hidden'), price: price(x.price, n), lines };
  });
  return out;
}
/** What visitors may see: nothing hidden, and never a price. */
function open(d) {
  const items = d.items.filter((x) => x.status !== 'hidden'), ids = new Set(items.map((x) => x.id));
  return { shop: d.shop, categories: d.categories,
    modifiers: d.modifiers.map((g) => ({ id: g.id, name: g.name, help: g.help, nameMl: g.nameMl, helpMl: g.helpMl, min: g.min, max: g.max, options: g.options.map((o) => ({ id: o.id, name: o.name, nameMl: o.nameMl })) })),
    items: items.map((x) => ({ id: x.id, name: x.name, nameMl: x.nameMl, descMl: x.descMl, category: x.category, desc: x.desc, image: x.image, status: x.status, scene: x.scene, modifiers: x.modifiers, variants: x.variants.map((v) => ({ id: v.id, name: v.name, nameMl: v.nameMl, status: v.status })) })),
    combos: d.combos.filter((x) => x.status !== 'hidden' && x.lines.every((l) => ids.has(l.item))).map((x) => ({ id: x.id, name: x.name, nameMl: x.nameMl, desc: x.desc, descMl: x.descMl, image: x.image, status: x.status, lines: x.lines })) };
}
/** Turns what a visitor picked into lines with names and the shop's private prices, from our own list. */
function resolve(d, picks) {
  if (!Array.isArray(picks) || !picks.length) throw new Say(400, 'Please add at least one cracker to your list.');
  if (picks.length > 60) throw new Say(400, 'That list is too long. Please send it in two parts.');
  const gone = 'Something on your list is no longer available. Please check your list and send it again.';
  return picks.map((p) => {
    const qty = Math.min(999, Math.max(1, Math.trunc(Number(p && p.qty)) || 1));
    if (p && p.kind === 'combo') {
      const c = d.combos.find((x) => x.id === p.id && x.status === 'active'); if (!c) throw new Say(400, gone);
      return { kind: 'combo', id: c.id, name: c.name, variant: '', options: c.lines.map((l) => { const it = d.items.find((x) => x.id === l.item), v = it && it.variants.find((y) => y.id === l.variant); return `${l.qty} x ${it ? it.name : l.item}${v ? ', ' + v.name : ''}`; }), qty, price: c.price };
    }
    const it = d.items.find((x) => x.id === (p && p.id) && x.status === 'active'); if (!it) throw new Say(400, gone);
    let unit = it.price, va = null;
    if (it.variants.length) { va = it.variants.find((v) => v.id === p.variant && v.status === 'active'); if (!va) throw new Say(400, `Please choose a type of ${it.name}.`); unit = va.price; }
    const want = new Set(Array.isArray(p.options) ? p.options.map(String).slice(0, 100) : []), options = [];
    it.modifiers.forEach((gid) => {
      const g = d.modifiers.find((x) => x.id === gid); if (!g) return;
      const got = g.options.filter((o) => want.has(g.id + ':' + o.id));
      if (got.length < g.min) throw new Say(400, `Please choose ${g.name} for ${it.name}.`);
      if (got.length > g.max) throw new Say(400, `Please choose at most ${g.max} for ${g.name}.`);
      got.forEach((o) => { options.push(`${g.name}: ${o.name}`); if (unit !== null && o.price) unit += o.price; });
    });
    return { kind: 'item', id: it.id, name: it.name, variant: va ? va.name : '', options, qty, price: unit };
  });
}
module.exports = { load, save, open, resolve, tidy };
