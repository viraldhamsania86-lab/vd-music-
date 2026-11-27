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

/**
 * Fetch and extract verified song lyrics directly from a Genius song page.
 */
function fetchGeniusLyrics(songUrl) {
  return new Promise((resolve) => {
    if (!songUrl) return resolve(null);
    const options = {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
      }
    };

    https.get(songUrl, options, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return fetchGeniusLyrics(res.headers.location).then(resolve);
      }
      let html = '';
      res.on('data', chunk => html += chunk);
      res.on('end', () => {
        try {
          const regex = /<div[^>]*data-lyrics-container="true"[^>]*>([\s\S]*?)<\/div>/g;
          let match;
          let text = '';
          while ((match = regex.exec(html)) !== null) {
            text += match[1] + '\n';
          }
          if (!text) {
            const oldMatch = html.match(/<div class="lyrics">([\s\S]*?)<\/div>/i);
            if (oldMatch) text = oldMatch[1];
          }

          if (text) {
            const clean = text
              .replace(/<br\s*\/?>/gi, '\n')
              .replace(/<[^>]+>/g, '')
              .replace(/&amp;/g, '&')
              .replace(/&#x27;/g, "'")
              .replace(/&quot;/g, '"')
              .replace(/&#(\d+);/g, (m, dec) => String.fromCharCode(dec))
              .replace(/\[[^\]]+\]/g, '') // remove section headers like [Chorus]
              .split('\n')
              .map(l => l.trim())
              .filter(l => l.length > 0 && !l.includes('Contributors') && !l.includes('Translations'))
              .join('\n');

            if (clean && clean.length > 20) {
              return resolve(clean);
            }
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
    const isLabel = /vevo|official|channel|records|music|t-series|sony|yrf|zee|saregama|tips/i.test(cleanArtist || '');
    const validArtist = isLabel ? '' : cleanArtist;
    const qArtist = encodeURIComponent(validArtist || '');

    let durParam = '';
    if (duration && Number(duration) > 0) {
      durParam = `&duration=${Math.round(Number(duration))}`;
    }

    const headers = {
      'User-Agent': 'VMusic/3.6 (https://vmusicbyvd.vercel.app)',
      'Lrclib-Client': 'VMusic v3.6.0 (https://vmusicbyvd.vercel.app)'
    };

    const trySearch = (searchQ) => {
      return new Promise((sResolve) => {
        const searchUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(searchQ)}`;
        https.get(searchUrl, { headers }, (searchRes) => {
          let sData = '';
          searchRes.on('data', chunk => sData += chunk);
          searchRes.on('end', () => {
            try {
              const list = JSON.parse(sData);
              if (Array.isArray(list) && list.length > 0) {
                // Prioritize synced lyrics, matching cleanTitle
                const cleanLower = cleanTitle.toLowerCase();
                const syncedMatch = list.find(it => it.syncedLyrics && (it.trackName || '').toLowerCase().includes(cleanLower));
                if (syncedMatch) return sResolve(syncedMatch);

                const anySynced = list.find(it => it.syncedLyrics);
                if (anySynced) return sResolve(anySynced);

                const plainMatch = list.find(it => it.plainLyrics && (it.trackName || '').toLowerCase().includes(cleanLower));
                if (plainMatch) return sResolve(plainMatch);

                const anyPlain = list.find(it => it.plainLyrics);
                if (anyPlain) return sResolve(anyPlain);
              }
            } catch (e) {}
            sResolve(null);
          });
        }).on('error', () => sResolve(null));
      });
    };

    // If valid artist is known, try direct get
    if (validArtist) {
      const primaryUrl = `https://lrclib.net/api/get?track_name=${qTitle}&artist_name=${qArtist}${durParam}`;
      https.get(primaryUrl, { headers }, async (apiRes) => {
        let data = '';
        apiRes.on('data', chunk => data += chunk);
        apiRes.on('end', async () => {
          try {
            const parsed = JSON.parse(data);
            if (parsed && (parsed.syncedLyrics || parsed.plainLyrics)) {
              return resolve({
                title: cleanTitle,
                artist: validArtist,
                syncedLyrics: parsed.syncedLyrics || null,
                plainLyrics: parsed.plainLyrics || parsed.syncedLyrics,
                source: 'LRCLIB'
              });
            }
          } catch (e) {}

          // Search with title + artist
          let match = await trySearch(`${cleanTitle} ${validArtist}`);
          if (!match) match = await trySearch(cleanTitle);

          if (match) {
            return resolve({
              title: cleanTitle,
              artist: match.artistName || validArtist,
              syncedLyrics: match.syncedLyrics || null,
              plainLyrics: match.plainLyrics || match.syncedLyrics,
              source: 'LRCLIB Search'
            });
          }
          resolve(null);
        });
      }).on('error', () => resolve(null));
    } else {
      // Search with cleanTitle alone
      trySearch(cleanTitle).then(match => {
        if (match) {
          resolve({
            title: cleanTitle,
            artist: match.artistName || '',
            syncedLyrics: match.syncedLyrics || null,
            plainLyrics: match.plainLyrics || match.syncedLyrics,
            source: 'LRCLIB Search'
          });
        } else {
          resolve(null);
        }
      });
    }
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

    // If LRCLIB was missing lyrics, extract verified lyrics from Genius song page
    if (!response.syncedLyrics && !response.plainLyrics) {
      try {
        const actualLyrics = await fetchGeniusLyrics(geniusData.url);
        if (actualLyrics && actualLyrics.length > 20) {
          response.plainLyrics = actualLyrics;
          response.source = 'Genius Lyrics';
        } else {
          response.plainLyrics = `[00:00.00] ${geniusData.full_title}\n[00:04.00] Verified Genius Track • Official Annotation Available\n[00:08.00] Lyrics & Song Bio: ${geniusData.url}\n[00:15.00] V Music by VD High-Fidelity Audio Active.`;
          response.source = 'Genius';
        }
      } catch (err) {
        response.plainLyrics = `[00:00.00] ${geniusData.full_title}\n[00:04.00] Verified Genius Track • Official Annotation Available\n[00:08.00] Lyrics & Song Bio: ${geniusData.url}\n[00:15.00] V Music by VD High-Fidelity Audio Active.`;
        response.source = 'Genius';
      }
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
