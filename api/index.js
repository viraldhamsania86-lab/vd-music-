// ═══════════════════════════════════════════════════════════════════════════
// vmusic by vd — Vercel Serverless API Handler
// Handles /api/health, /api/search, /api/trending, /api/lyrics, /api/liked, /api/ai
// ═══════════════════════════════════════════════════════════════════════════

const https = require('https');
const http = require('http');
const url = require('url');

const CURATED_CATALOG = {
  sacred: [
    { id: 101, title: "Shiv Tandav Stotram", artist: "Cosmic Chants", album: "Shiva Transcendence", duration: 345, cover: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/rain_heavy.ogg", freq: 220.0, genre: "bhakti", ytId: "hbmf0tB45X8" },
    { id: 102, title: "Hanuman Chalisa", artist: "Hariharan • Gulshan Kumar", album: "Shree Hanuman Chalisa", duration: 580, cover: "https://images.unsplash.com/photo-1567653418876-5bb0e566e1c2?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/temple_bell.ogg", freq: 196.0, genre: "bhakti", ytId: "AETFvQonfV8" },
    { id: 103, title: "Mahamrityunjaya Mantra", artist: "Shankar Sahney", album: "Mantra Shakti", duration: 310, cover: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/waves_crashing.ogg", freq: 246.9, genre: "bhakti", ytId: "BddP6PYo2gs" }
  ],
  vocals: [
    { id: 201, title: "Kesariya", artist: "Arijit Singh • Pritam", album: "Brahmastra", duration: 268, cover: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/light_rain.ogg", freq: 261.6, genre: "bollywood", ytId: "BddP6PYo2gs" },
    { id: 202, title: "Tum Hi Ho", artist: "Arijit Singh • Mithoon", album: "Aashiqui 2", duration: 262, cover: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/gentle_stream.ogg", freq: 329.6, genre: "bollywood", ytId: "IJq0yyWug1k" },
    { id: 203, title: "Heeriye", artist: "Arijit Singh & Jasleen Royal", album: "Heeriye Single", duration: 195, cover: "https://images.unsplash.com/photo-1487180144351-b8472da7d491?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/thunder_rumble.ogg", freq: 392.0, genre: "bollywood", ytId: "RLzC55ai0eo" }
  ],
  pop: [
    { id: 301, title: "Blinding Lights", artist: "The Weeknd", album: "After Hours", duration: 200, cover: "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/rain_heavy.ogg", freq: 349.2, genre: "pop", ytId: "4NRXx6U8ABQ" },
    { id: 302, title: "Shape of You", artist: "Ed Sheeran", album: "Divide", duration: 233, cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg", freq: 293.7, genre: "pop", ytId: "JGwWNGJdvx8" }
  ],
  ambient: [
    { id: 401, title: "Shree Krishna Govind", artist: "Jubin Nautiyal", album: "Bhakti Sagar", duration: 310, cover: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/gentle_stream.ogg", freq: 246.9, genre: "bhakti", ytId: "2p3zZoncGUw" }
  ],
  rock: [
    { id: 501, title: "Believer", artist: "Imagine Dragons", album: "Evolve", duration: 204, cover: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/thunder_rumble.ogg", freq: 174.6, genre: "rock", ytId: "7wtfhZwyrcc" }
  ],
  electronic: [
    { id: 601, title: "Midnight Rain Lofi", artist: "vmusic Chill Lab", album: "Late Night Focus", duration: 215, cover: "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/light_rain.ogg", freq: 220.0, genre: "lofi", ytId: "jfKfPfyJRdk" }
  ],
  cosmic: [
    { id: 701, title: "Shiv Tandav Stotram (Trance Mix)", artist: "vmusic Cosmic Lab", album: "Cosmic Chants", duration: 345, cover: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/rain_heavy.ogg", freq: 220.0, genre: "bhakti", ytId: "hbmf0tB45X8" }
  ],
  trending: [
    { id: 801, title: "Kesariya", artist: "Arijit Singh", album: "Brahmastra", duration: 268, cover: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/light_rain.ogg", freq: 261.6, genre: "bollywood", ytId: "BddP6PYo2gs" },
    { id: 802, title: "Blinding Lights", artist: "The Weeknd", album: "After Hours", duration: 200, cover: "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/rain_heavy.ogg", freq: 349.2, genre: "pop", ytId: "4NRXx6U8ABQ" },
    { id: 803, title: "Shiv Tandav Stotram", artist: "Ravana Chants", album: "Cosmic Shiva", duration: 345, cover: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/temple_bell.ogg", freq: 220.0, genre: "bhakti", ytId: "hbmf0tB45X8" }
  ]
};

const ALL_TRACKS = Object.values(CURATED_CATALOG).flat().filter((t, i, arr) => arr.findIndex(x => x.title === t.title) === i);

function sendJson(res, statusCode, data) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
  res.status ? res.status(statusCode).json(data) : (res.writeHead(statusCode), res.end(JSON.stringify(data)));
}

function searchItunes(query, limit = 20) {
  return new Promise((resolve) => {
    const encoded = encodeURIComponent(query);
    const searchUrl = `https://itunes.apple.com/search?term=${encoded}&media=music&entity=song&limit=${limit}`;

    https.get(searchUrl, (apiRes) => {
      let data = '';
      apiRes.on('data', chunk => data += chunk);
      apiRes.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          const results = (parsed.results || []).map((item, idx) => ({
            id: `itunes-${item.trackId || idx}`,
            title: item.trackName || item.collectionName || query,
            artist: item.artistName || 'Unknown Artist',
            album: item.collectionName || 'Single',
            duration: Math.round((item.trackTimeMillis || 200000) / 1000),
            cover: (item.artworkUrl100 || '').replace('100x100bb', '600x600bb') || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=450&auto=format&fit=crop&q=80',
            streamUrl: item.previewUrl,
            genre: (item.primaryGenreName || 'Pop').toLowerCase(),
            freq: 261.6 + ((idx % 8) * 20),
            formula: `${item.primaryGenreName || 'Stereo'} • 320kbps Hi-Fi`
          }));
          resolve(results);
        } catch (e) {
          resolve([]);
        }
      });
    }).on('error', () => resolve([]));
  });
}

function fetchLyrics(trackTitle, artistName) {
  return new Promise((resolve) => {
    const qTitle = encodeURIComponent(trackTitle);
    const qArtist = encodeURIComponent(artistName);
    const lrclibUrl = `https://lrclib.net/api/get?track_name=${qTitle}&artist_name=${qArtist}`;

    https.get(lrclibUrl, { headers: { 'User-Agent': 'vmusicbyvd/3.4 (https://vd-music.app)' } }, (apiRes) => {
      let data = '';
      apiRes.on('data', chunk => data += chunk);
      apiRes.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed && (parsed.syncedLyrics || parsed.plainLyrics)) {
            resolve({
              title: trackTitle,
              artist: artistName,
              syncedLyrics: parsed.syncedLyrics || null,
              plainLyrics: parsed.plainLyrics || parsed.syncedLyrics,
              source: 'LRCLIB'
            });
            return;
          }
        } catch (e) {}
        
        resolve({
          title: trackTitle,
          artist: artistName,
          plainLyrics: `[00:00.00] vmusic by vd • 100% Ad-Free Audio Stream\n[00:05.00] Track: ${trackTitle}\n[00:09.00] Artist: ${artistName}\n[00:15.00] Pure spatial frequency resonance active\n[00:25.00] Feel the Sound — Uninterrupted high-fidelity listening.`,
          source: 'vmusic AI'
        });
      });
    }).on('error', () => {
      resolve({
        title: trackTitle,
        artist: artistName,
        plainLyrics: `[00:00.00] vmusic by vd • 100% Ad-Free Audio Stream\n[00:05.00] Track: ${trackTitle}\n[00:09.00] Artist: ${artistName}`,
        source: 'vmusic fallback'
      });
    });
  });
}

module.exports = async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname || '';
  const method = req.method;

  if (method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
    res.writeHead(204);
    return res.end();
  }

  // Health
  if (pathname.includes('/health')) {
    return sendJson(res, 200, {
      status: 'online',
      platform: 'Vercel Serverless',
      app: 'vmusic by vd',
      version: '3.6.0'
    });
  }

  // Downloads Metadata
  if (pathname.includes('/downloads')) {
    return sendJson(res, 200, {
      app: "V Music by VD",
      version: "3.6.0",
      platforms: {
        android: {
          name: "Android (.apk)",
          filename: "vmusicbyvd.apk",
          url: "/vmusicbyvd.apk",
          size: 31532698,
          description: "Full Android package with background lockscreen playback & notification controls."
        },
        windows: {
          name: "Windows (.exe)",
          filename: "vmusicbyvd.exe",
          url: "/vmusicbyvd.exe",
          size: 94358170,
          description: "Lossless studio player for Windows 10/11 with media key overlays."
        },
        macos: {
          name: "macOS (.zip)",
          filename: "vmusicbyvd-mac.zip",
          url: "/vmusicbyvd-mac.zip",
          size: 197274520,
          description: "Universal desktop build for macOS (Intel & Apple Silicon)."
        },
        ios: {
          name: "iOS (PWA Web App)",
          url: "/#ios-install",
          type: "pwa",
          description: "Install directly from Safari: Tap Share -> 'Add to Home Screen'."
        },
        web: {
          name: "Web Player (All Devices)",
          url: "/",
          type: "web",
          description: "Instant architectural smoked Liquid Glass streaming in any modern browser."
        }
      }
    });
  }

  // Search
  if (pathname.includes('/search')) {
    const q = (parsedUrl.query.q || '').trim();
    if (!q) return sendJson(res, 200, { results: ALL_TRACKS.slice(0, 10), query: '' });

    const localMatches = ALL_TRACKS.filter(t => 
      t.title.toLowerCase().includes(q.toLowerCase()) || 
      t.artist.toLowerCase().includes(q.toLowerCase())
    );
    const remoteMatches = await searchItunes(q, 15);
    const combined = [...localMatches];
    remoteMatches.forEach(item => {
      if (!combined.some(c => c.title.toLowerCase() === item.title.toLowerCase())) {
        combined.push(item);
      }
    });
    return sendJson(res, 200, { query: q, count: combined.length, results: combined });
  }

  // Trending
  if (pathname.includes('/trending')) {
    const category = (parsedUrl.query.category || 'all').toLowerCase();
    let results = CURATED_CATALOG[category] || ALL_TRACKS;
    return sendJson(res, 200, { category, results });
  }

  // Lyrics
  if (pathname.includes('/lyrics')) {
    const title = parsedUrl.query.title || '';
    const artist = parsedUrl.query.artist || '';
    const lyricsData = await fetchLyrics(title, artist);
    return sendJson(res, 200, lyricsData);
  }

  // Fallback
  return sendJson(res, 200, { app: 'vmusic by vd API', endpoints: ['/api/health', '/api/search', '/api/trending', '/api/lyrics'] });
};
