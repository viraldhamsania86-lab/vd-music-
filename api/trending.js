// ═══════════════════════════════════════════════════════════════════════════
// V Music by VD — Serverless Trending & Categories Endpoint
// ═══════════════════════════════════════════════════════════════════════════

const url = require('url');
const { CURATED_CATALOG, ALL_TRACKS, sendJson } = require('./catalog');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
    if (typeof res.status === 'function') return res.status(204).end();
    res.writeHead(204);
    return res.end();
  }

  const parsedUrl = url.parse(req.url, true);
  const category = (req.query?.category || parsedUrl.query.category || 'all').toLowerCase();

  let results = [];
  if (category === 'all') {
    results = ALL_TRACKS;
  } else if (CURATED_CATALOG[category]) {
    results = CURATED_CATALOG[category];
  } else {
    results = ALL_TRACKS.filter(t => (t.genre && t.genre.toLowerCase() === category) || t.title.toLowerCase().includes(category));
    if (results.length === 0) results = CURATED_CATALOG.trending || ALL_TRACKS;
  }

  return sendJson(res, 200, {
    category,
    count: results.length,
    categories: Object.keys(CURATED_CATALOG),
    results
  });
};
