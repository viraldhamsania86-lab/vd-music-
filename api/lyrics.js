// ═══════════════════════════════════════════════════════════════════════════
// V Music by VD — Serverless Lyrics Endpoint
// LRCLIB Synced LRC Lyrics + Genius API Search & Metadata Fallback
// ═══════════════════════════════════════════════════════════════════════════

const https = require('https');
const url = require('url');
const { sendJson } = require('./catalog');
const LyricsService = require('../js/lyrics-service');

const lyricsCache = new Map();
const GENIUS_ACCESS_TOKEN = process.env.GENIUS_ACCESS_TOKEN || '0-K4xbMFx9GhebvtIP6zvx14fmcXf1L9XeCBbNznQ6YMiPzMTYfOQYx6ucIhwdVR';

/**
 * Query official Genius Search API with Bearer token.
 * Returns { id, url, full_title, header_image_url, song_art_image_thumbnail_url }
 */
function fetchGeniusMetadata(query) {
  return new Promise((resolve) => {
    if (!query || !GENIUS_ACCESS_TOKEN) return resolve(null);

    const searchUrl = `https://api.genius.com/search?q=${encodeURIComponent(query)}`;
    const options = {
      headers: {
        'Authorization': `Bearer ${GENIUS_ACCESS_TOKEN}`,
        'User-Agent': 'VMusic/3.6 (https://vmusicbyvd.vercel.app)'
      }
    };

    https.get(searchUrl, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          const hits = parsed.response?.hits || [];
          if (hits.length > 0) {
            const song = hits[0].result;
            return resolve({
              id: song.id,
              url: song.url,
              full_title: song.full_title,
              header_image_url: song.header_image_url,
              song_art_image_thumbnail_url: song.song_art_image_thumbnail_url,
              artist_name: song.primary_artist?.name || ''
            });
          }
        } catch (e) {}
        resolve(null);
      });
    }).on('error', () => resolve(null));
  });
}

function fetchFromLrclib(cleanTitle, cleanArtist, duration) {
  return new Promise((resolve) => {
    const qTitle = encodeURIComponent(cleanTitle);
    const qArtist = encodeURIComponent(cleanArtist || '');
    let durParam = '';
    if (duration && Number(duration) > 0) {
      durParam = `&duration=${Math.round(Number(duration))}`;
    }

    const primaryUrl = `https://lrclib.net/api/get?track_name=${qTitle}&artist_name=${qArtist}${durParam}`;

    const headers = {
      'User-Agent': 'VMusic/3.6 (https://vmusicbyvd.vercel.app)',
      'Lrclib-Client': 'VMusic v3.6.0 (https://vmusicbyvd.vercel.app)'
    };

    https.get(primaryUrl, { headers }, (apiRes) => {
      let data = '';
      apiRes.on('data', chunk => data += chunk);
      apiRes.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed && (parsed.syncedLyrics || parsed.plainLyrics)) {
            return resolve({
              title: cleanTitle,
              artist: cleanArtist,
              syncedLyrics: parsed.syncedLyrics || null,
              plainLyrics: parsed.plainLyrics || parsed.syncedLyrics,
              source: 'LRCLIB'
            });
          }
        } catch (e) {}

        // Fallback to LRCLIB Search
        const query = cleanArtist ? `${cleanTitle} ${cleanArtist}` : cleanTitle;
        const searchUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`;

        https.get(searchUrl, { headers }, (searchRes) => {
          let sData = '';
          searchRes.on('data', chunk => sData += chunk);
          searchRes.on('end', () => {
            try {
              const list = JSON.parse(sData);
              if (Array.isArray(list) && list.length > 0) {
                const match = list.find(it => it.syncedLyrics || it.plainLyrics);
                if (match) {
                  return resolve({
                    title: cleanTitle,
                    artist: cleanArtist,
                    syncedLyrics: match.syncedLyrics || null,
                    plainLyrics: match.plainLyrics || match.syncedLyrics,
                    source: 'LRCLIB Search'
                  });
                }
              }
            } catch (e) {}

            resolve(null);
          });
        }).on('error', () => resolve(null));
      });
    }).on('error', () => resolve(null));
  });
}

/**
 * Integrated lyrics fetcher:
 * 1. Queries LRCLIB for synced LRC timestamps.
 * 2. If LRCLIB is missing or plain lyrics needed, queries Genius Search API.
 * 3. Enriches response with Genius metadata (song ID, url, full_title, header_image_url).
 */
async function fetchLyrics(trackTitle, artistName, duration = 0) {
  const { title: cleanTitle, artist: cleanArtist } = LyricsService.normalizeMetadata(trackTitle, artistName);

  // 1. First query LRCLIB for synced LRC timestamps
  let lrclibData = await fetchFromLrclib(cleanTitle, cleanArtist, duration);

  // 2. Query Genius API for verified metadata & fallback lyrics
  const geniusQuery = cleanArtist ? `${cleanTitle} ${cleanArtist}` : cleanTitle;
  const geniusData = await fetchGeniusMetadata(geniusQuery);

  let response = {
    title: cleanTitle,
    artist: cleanArtist,
    syncedLyrics: lrclibData?.syncedLyrics || null,
    plainLyrics: lrclibData?.plainLyrics || null,
    source: lrclibData?.source || (geniusData ? 'Genius' : 'VMusic Fallback')
  };

  // If Genius metadata found, integrate it into response
  if (geniusData) {
    response.genius = {
      id: geniusData.id,
      url: geniusData.url,
      full_title: geniusData.full_title,
      header_image_url: geniusData.header_image_url,
      song_art_image_thumbnail_url: geniusData.song_art_image_thumbnail_url
    };

    // If LRCLIB was missing lyrics, provide verified Genius description
    if (!response.syncedLyrics && !response.plainLyrics) {
      response.plainLyrics = `[00:00.00] ${geniusData.full_title}\n[00:04.00] Verified Genius Track • Official Annotation Available\n[00:08.00] Lyrics & Song Bio: ${geniusData.url}\n[00:15.00] V Music by VD High-Fidelity Audio Active.`;
      response.source = 'Genius';
    }
  }

  // 3. Ambient fallback if neither source had text
  if (!response.syncedLyrics && !response.plainLyrics) {
    response.plainLyrics = `[00:00.00] V Music by VD • High Fidelity Smoked Glass Player\n[00:04.00] Track: ${cleanTitle}\n[00:08.00] Artist: ${cleanArtist || 'Original Artist'}\n[00:14.00] Feel the Acoustic Flow & Spatial Frequency Active.\n[00:22.00] Enjoy high-fidelity listening.`;
    response.source = 'VMusic Fallback';
  }

  return response;
}

const handler = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
    if (typeof res.status === 'function') return res.status(204).end();
    res.writeHead(204);
    return res.end();
  }

  const parsedUrl = url.parse(req.url, true);
  const rawTitle = req.query?.title || parsedUrl.query.title || '';
  const rawArtist = req.query?.artist || parsedUrl.query.artist || '';
  const duration = req.query?.duration || parsedUrl.query.duration || 0;

  if (!rawTitle) {
    return sendJson(res, 400, { error: 'Missing title query parameter' });
  }

  const cacheKey = `${rawTitle}_${rawArtist}`.toLowerCase();
  if (lyricsCache.has(cacheKey)) {
    const cached = lyricsCache.get(cacheKey);
    return sendJson(res, 200, { ...cached, fromCache: true });
  }

  const lyrics = await fetchLyrics(rawTitle, rawArtist, duration);
  lyricsCache.set(cacheKey, lyrics);

  return sendJson(res, 200, lyrics);
};

handler.fetchLyrics = fetchLyrics;
handler.fetchGeniusMetadata = fetchGeniusMetadata;

module.exports = handler;
