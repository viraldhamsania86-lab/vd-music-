// ═══════════════════════════════════════════════════════════════════════════
// V Music by VD — Audio Streaming Proxy
// Handles Range Requests, Audio Scrubbing & CORS Bypass for Streaming
// ═══════════════════════════════════════════════════════════════════════════

const http = require('http');
const https = require('https');
const url = require('url');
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

  const parsedUrl = url.parse(req.url, true);
  const audioTargetUrl = req.query?.url || parsedUrl.query.url;

  if (!audioTargetUrl) {
    return sendJson(res, 400, { error: 'Missing ?url= streaming parameter' });
  }

  try {
    const parsedTarget = url.parse(audioTargetUrl);
    if (!parsedTarget.protocol || !parsedTarget.hostname) {
      return sendJson(res, 400, { error: 'Invalid streaming URL protocol/host' });
    }

    const client = parsedTarget.protocol === 'https:' ? https : http;

    const proxyHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
      'Accept': '*/*'
    };

    if (req.headers && req.headers.range) {
      proxyHeaders['Range'] = req.headers.range;
    }

    const proxyReq = client.request(audioTargetUrl, { headers: proxyHeaders }, (proxyRes) => {
      const statusCode = proxyRes.statusCode || 200;

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Type', proxyRes.headers['content-type'] || 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');

      if (proxyRes.headers['content-length']) {
        res.setHeader('Content-Length', proxyRes.headers['content-length']);
      }
      if (proxyRes.headers['content-range']) {
        res.setHeader('Content-Range', proxyRes.headers['content-range']);
      }

      if (typeof res.status === 'function') {
        res.status(statusCode);
      } else {
        res.writeHead(statusCode);
      }

      proxyRes.pipe(res);
    });

    proxyReq.on('error', (err) => {
      console.error('Audio Stream Proxy Error:', err.message);
      if (!res.headersSent) {
        sendJson(res, 502, { error: 'Audio stream proxy connection failed' });
      }
    });

    proxyReq.end();
  } catch (err) {
    return sendJson(res, 500, { error: 'Failed to process audio streaming proxy' });
  }
};
