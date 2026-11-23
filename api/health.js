// ═══════════════════════════════════════════════════════════════════════════
// V Music by VD — Serverless Health Endpoint
// ═══════════════════════════════════════════════════════════════════════════

const { sendJson } = require('./catalog');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
    if (typeof res.status === 'function') return res.status(204).end();
    res.writeHead(204);
    return res.end();
  }

  const payload = {
    status: 'online',
    app: 'V Music by VD',
    version: '3.6.0',
    platform: 'Vercel Serverless',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    features: [
      'youtube-music-v3',
      'itunes-search',
      'synced-lrc-lyrics',
      'vdai-recommendations',
      'authentic-filtering',
      'multi-platform-downloads',
      'streaming-proxy'
    ]
  };

  return sendJson(res, 200, payload);
};
