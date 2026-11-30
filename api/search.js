// ═══════════════════════════════════════════════════════════════════════════
// V Music by VD — Serverless Search Endpoint
// YouTube Data API v3 + iTunes Search + Curated Catalog + Official Ranking
// ═══════════════════════════════════════════════════════════════════════════

const https = require('https');
const url = require('url');
const { ALL_TRACKS, sendJson } = require('./catalog');
const SongFilter = require('../js/song-filter');

const YT_KEY = process.env.YOUTUBE_API_KEY || 'AIzaSyDDItGsKmVsXKM-EiYp1afqCCAzGDJms1c';

// Search YouTube Data API v3
function searchYouTube(query, maxResults = 20) {
  return new Promise((resolve) => {
    if (!query || !YT_KEY) return resolve([]);

    const endpoint = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=${maxResults}&q=${encodeURIComponent(query)}&type=video&key=${YT_KEY}`;

    https.get(endpoint, (apiRes) => {
      let data = '';
      apiRes.on('data', chunk => data += chunk);
      apiRes.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (!parsed.items || !Array.isArray(parsed.items)) return resolve([]);

          const results = parsed.items.map((item, idx) => {
            const videoId = item.id ? (item.id.videoId || item.id) : null;
            if (!videoId) return null;

            const snippet = item.snippet || {};
            const title = (snippet.title || '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
            const channelTitle = snippet.channelTitle || '';
            const thumbs = snippet.thumbnails || {};
            const cover = (thumbs.high || thumbs.medium || thumbs.default || {}).url || 'assets/icon.jpg';

            return {
              id: `yt-${videoId}`,
              videoId: videoId,
              ytId: videoId,
              title: title,
              artist: channelTitle || 'YouTube Music',
              channelTitle: channelTitle,
              channelId: snippet.channelId,
              album: 'YouTube Music',
              duration: 220,
              durationSec: 220,
              cover: cover,
              thumbnail: cover,
              streamUrl: null,
              source: 'youtube',
              isOfficial: /vevo|official|t-series|sony|zee|yrf|tips/i.test(channelTitle)
            };
          }).filter(Boolean);

          resolve(results);
        } catch (e) {
          resolve([]);
        }
      });
    }).on('error', () => resolve([]));
  });
}

// Parse "3:55" or "1:02:10" into seconds
function parseLengthText(text) {
  if (!text || typeof text !== 'string') return 220;
  const parts = text.trim().split(':').map(n => parseInt(n, 10));
  if (parts.some(isNaN)) return 220;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 220;
}

// Keyless YouTube search fallback when Data API v3 quota is exceeded
function searchYouTubeKeyless(query, maxResults = 15) {
  return new Promise((resolve) => {
    if (!query) return resolve([]);
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    const req = https.get(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9'
      },
      timeout: 5000
    }, (apiRes) => {
      if (apiRes.statusCode !== 200) {
        apiRes.resume();
        return resolve([]);
      }
      let data = '';
      apiRes.on('data', chunk => {
        data += chunk;
        if (data.length > 2500000) {
          apiRes.destroy();
        }
      });
      apiRes.on('end', () => {
        try {
          const match = data.match(/var ytInitialData = (\{.*?\});<\/script>/);
          if (!match) return resolve([]);
          const parsed = JSON.parse(match[1]);
          const sections = parsed?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
          const results = [];
          for (const sec of sections) {
            const items = sec?.itemSectionRenderer?.contents || [];
            for (const item of items) {
              const vr = item.videoRenderer;
              if (!vr || !vr.videoId) continue;
              const title = vr.title?.runs?.map(r => r.text).join('') || '';
              if (!title) continue;
              const channelTitle = vr.ownerText?.runs?.[0]?.text || 'YouTube Music';
              const lengthText = vr.lengthText?.simpleText || '';
              const durationSec = parseLengthText(lengthText);
              const thumbs = vr.thumbnail?.thumbnails || [];
              const cover = (thumbs[thumbs.length - 1] && thumbs[thumbs.length - 1].url) || `https://i.ytimg.com/vi/${vr.videoId}/hqdefault.jpg`;

              results.push({
                id: `yt-${vr.videoId}`,
                videoId: vr.videoId,
                ytId: vr.videoId,
                title,
                artist: channelTitle,
                channelTitle,
                album: 'YouTube Music',
                duration: durationSec,
                durationSec,
                cover,
                thumbnail: cover,
                streamUrl: null,
                source: 'youtube',
                isOfficial: /vevo|official|t-series|sony|zee|yrf|tips|topic/i.test(channelTitle) || /official/i.test(title)
              });
              if (results.length >= maxResults) break;
            }
            if (results.length >= maxResults) break;
          }
          resolve(results);
        } catch (e) {
          resolve([]);
        }
      });
    });
    req.on('timeout', () => { req.destroy(); resolve([]); });
    req.on('error', () => resolve([]));
  });
}

// Search iTunes Search API
function searchItunes(query, limit = 15) {
  return new Promise((resolve) => {
    if (!query) return resolve([]);
    const searchUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${limit}`;

    https.get(searchUrl, (apiRes) => {
      let data = '';
      apiRes.on('data', chunk => data += chunk);
      apiRes.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          const results = (parsed.results || []).map((item, idx) => {
            const title = item.trackName || item.collectionName || query;
            const artist = item.artistName || 'Unknown Artist';
            const durationSec = Math.round((item.trackTimeMillis || 210000) / 1000);
            const cover = (item.artworkUrl100 || '').replace('100x100bb', '600x600bb') || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=450&auto=format&fit=crop&q=80';

            return {
              id: `itunes-${item.trackId || idx}`,
              title,
              artist,
              album: item.collectionName || 'Single',
              duration: durationSec,
              durationSec: durationSec,
              cover,
              streamUrl: item.previewUrl,
              genre: (item.primaryGenreName || 'Pop').toLowerCase(),
              source: 'itunes',
              channelTitle: item.artistName || ''
            };
          });
          resolve(results);
        } catch (e) {
          resolve([]);
        }
      });
    }).on('error', () => resolve([]));
  });
}

// Parse "3:55" or "1:02:10" into seconds
function parseLengthText(text) {
  if (!text || typeof text !== 'string') return 220;
  const parts = text.trim().split(':').map(n => parseInt(n, 10));
  if (parts.some(isNaN)) return 220;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 220;
}

// Keyless YouTube search fallback when Data API v3 quota is exceeded
function searchYouTubeKeyless(query, maxResults = 15) {
  return new Promise((resolve) => {
    if (!query) return resolve([]);
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    const req = https.get(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9'
      },
      timeout: 5000
    }, (apiRes) => {
      if (apiRes.statusCode !== 200) {
        apiRes.resume();
        return resolve([]);
      }
      let data = '';
      apiRes.on('data', chunk => {
        data += chunk;
        if (data.length > 2500000) {
          apiRes.destroy();
        }
      });
      apiRes.on('end', () => {
        try {
          const match = data.match(/var ytInitialData = (\{.*?\});<\/script>/);
          if (!match) return resolve([]);
          const parsed = JSON.parse(match[1]);
          const sections = parsed?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
          const results = [];
          for (const sec of sections) {
            const items = sec?.itemSectionRenderer?.contents || [];
            for (const item of items) {
              const vr = item.videoRenderer;
              if (!vr || !vr.videoId) continue;
              const title = vr.title?.runs?.map(r => r.text).join('') || '';
              if (!title) continue;
              const channelTitle = vr.ownerText?.runs?.[0]?.text || 'YouTube Music';
              const lengthText = vr.lengthText?.simpleText || '';
              const durationSec = parseLengthText(lengthText);
              const thumbs = vr.thumbnail?.thumbnails || [];
              const cover = (thumbs[thumbs.length - 1] && thumbs[thumbs.length - 1].url) || `https://i.ytimg.com/vi/${vr.videoId}/hqdefault.jpg`;

              results.push({
                id: `yt-${vr.videoId}`,
                videoId: vr.videoId,
                ytId: vr.videoId,
                title,
                artist: channelTitle,
                channelTitle,
                album: 'YouTube Music',
                duration: durationSec,
                durationSec,
                cover,
                thumbnail: cover,
                streamUrl: null,
                source: 'youtube',
                isOfficial: /vevo|official|t-series|sony|zee|yrf|tips|topic/i.test(channelTitle) || /official/i.test(title)
              });
              if (results.length >= maxResults) break;
            }
            if (results.length >= maxResults) break;
          }
          resolve(results);
        } catch (e) {
          resolve([]);
        }
      });
    });
    req.on('timeout', () => { req.destroy(); resolve([]); });
    req.on('error', () => resolve([]));
  });
}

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
  const q = (req.query?.q || parsedUrl.query.q || '').trim();
  const rawOriginalOnly = req.query?.originalOnly !== undefined
    ? req.query.originalOnly
    : (parsedUrl.query.originalOnly || parsedUrl.query.originals);

  const originalOnly = rawOriginalOnly === 'true' || rawOriginalOnly === '1' || rawOriginalOnly === true;

  if (!q) {
    const rankedDefault = SongFilter.rankSearchResults(ALL_TRACKS.slice(0, 10), originalOnly);
    return sendJson(res, 200, {
      query: '',
      originalOnly,
      count: rankedDefault.length,
      results: rankedDefault
    });
  }

  // 1. Curated local matches
  const qLower = q.toLowerCase();
  const localMatches = ALL_TRACKS.filter(t =>
    t.title.toLowerCase().includes(qLower) ||
    t.artist.toLowerCase().includes(qLower) ||
    (t.genre && t.genre.toLowerCase().includes(qLower))
  );

  // 2. Parallel remote fetch: YouTube + iTunes
  let [ytResults, itunesResults] = await Promise.all([
    searchYouTube(q, 20),
    searchItunes(q, 15)
  ]);

  if (!ytResults || ytResults.length === 0) {
    ytResults = await searchYouTubeKeyless(q, 15);
  }

  // 3. Merge without duplicate titles/ids
  const combined = [...localMatches];

  ytResults.forEach(item => {
    if (!combined.some(c => c.videoId && c.videoId === item.videoId)) {
      combined.push(item);
    }
  });

  itunesResults.forEach(item => {
    if (!combined.some(c => c.title.toLowerCase() === item.title.toLowerCase())) {
      combined.push(item);
    }
  });

  // 4. Rank with official scoring (T-Series, Sony, Zee, etc. first; covers penalized/filtered)
  const ranked = SongFilter.rankSearchResults(combined, originalOnly);

  return sendJson(res, 200, {
    query: q,
    originalOnly,
    count: ranked.length,
    results: ranked
  });
};
