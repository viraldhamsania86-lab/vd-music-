// ═══════════════════════════════════════════════════════════════════════════
// V Music by VD — Central Serverless Router & Root Handler
// Dispatches to individual serverless functions or provides directory overview
// ═══════════════════════════════════════════════════════════════════════════

const url = require('url');
const { sendJson } = require('./catalog');

const healthHandler = require('./health');
const searchHandler = require('./search');
const trendingHandler = require('./trending');
const lyricsHandler = require('./lyrics');
const downloadsHandler = require('./downloads');
const likedHandler = require('./liked');
const aiHandler = require('./ai');
const streamHandler = require('./stream');

module.exports = async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname || '';

  // Options CORS preflight
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
    if (typeof res.status === 'function') return res.status(204).end();
    res.writeHead(204);
    return res.end();
  }

  if (pathname.includes('/health')) {
    return healthHandler(req, res);
  }
  if (pathname.includes('/search')) {
    return searchHandler(req, res);
  }
  if (pathname.includes('/trending')) {
    return trendingHandler(req, res);
  }
  if (pathname.includes('/lyrics')) {
    return lyricsHandler(req, res);
  }
  if (pathname.includes('/downloads')) {
    return downloadsHandler(req, res);
  }
  if (pathname.includes('/liked')) {
    return likedHandler(req, res);
  }
  if (pathname.includes('/ai')) {
    return aiHandler(req, res);
  }
  if (pathname.includes('/stream')) {
    return streamHandler(req, res);
  }

  // Root /api handler: Return directory index
  return sendJson(res, 200, {
    app: "V Music by VD API",
    version: "3.6.0",
    engine: "Smoked Liquid Glass Audio Service",
    endpoints: {
      health: "/api/health",
      search: "/api/search?q={query}&originalOnly={true|false}",
      trending: "/api/trending?category={sacred|vocals|pop|rock|all}",
      lyrics: "/api/lyrics?title={title}&artist={artist}",
      downloads: "/api/downloads",
      liked: "/api/liked",
      ai: "/api/ai",
      stream: "/api/stream?url={audioUrl}"
    }
  });
};
