'use strict';
const { route, send, Say } = require('./_lib/http');
const cat = require('./_lib/catalogue');
/* What the website shows. Changes in the dashboard appear within about half a minute. */
module.exports = route(async (req, res) => {
  if (req.method !== 'GET') throw new Say(405, 'Not allowed.');
  send(res, 200, cat.open(await cat.load()), 'public, max-age=0, s-maxage=20, stale-while-revalidate=60');
});
