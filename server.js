// ═══════════════════════════════════════════════════════════════════════════
// vmusic by vd — Backend Server & Music Streaming API Engine
// Pure Node.js (Zero external dependencies, instant startup)
// ═══════════════════════════════════════════════════════════════════════════

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const url = require('url');

// Serverless API handlers
const apiHealth = require('./api/health');
const apiSearch = require('./api/search');
const apiTrending = require('./api/trending');
const apiLyrics = require('./api/lyrics');
const apiDownloads = require('./api/downloads');
const apiLiked = require('./api/liked');
const apiAi = require('./api/ai');
const apiStream = require('./api/stream');
const apiIndex = require('./api/index');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const LIKED_FILE = path.join(DATA_DIR, 'liked.json');
const PLAYLISTS_FILE = path.join(DATA_DIR, 'playlists.json');

// Initialize data files if not present
if (!fs.existsSync(LIKED_FILE)) {
  fs.writeFileSync(LIKED_FILE, JSON.stringify([1, 2, 4], null, 2));
}
if (!fs.existsSync(PLAYLISTS_FILE)) {
  fs.writeFileSync(PLAYLISTS_FILE, JSON.stringify([
    { id: 'favs', name: 'My Favorites', songIds: [1, 2, 4], createdAt: new Date().toISOString() },
    { id: 'focus', name: 'Focus & Study', songIds: [3, 10], createdAt: new Date().toISOString() }
  ], null, 2));
}

// ─── Curated Category Catalog ───
const CURATED_CATALOG = {
  sacred: [
    { id: 101, title: "Shiv Tandav Stotram", artist: "Cosmic Chants", album: "Shiva Transcendence", duration: 345, cover: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/rain_heavy.ogg", freq: 220.0, genre: "bhakti" },
    { id: 102, title: "Hanuman Chalisa", artist: "Hariharan • Gulshan Kumar", album: "Shree Hanuman Chalisa", duration: 580, cover: "https://images.unsplash.com/photo-1567653418876-5bb0e566e1c2?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/temple_bell.ogg", freq: 196.0, genre: "bhakti" },
    { id: 103, title: "Mahamrityunjaya Mantra", artist: "Shankar Sahney", album: "Mantra Shakti", duration: 310, cover: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/waves_crashing.ogg", freq: 246.9, genre: "bhakti" },
    { id: 104, title: "Kaal Bhairav Ashtakam", artist: "Devotional Waves", album: "Kashi Bhairav", duration: 290, cover: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/wind_arctic_howl.ogg", freq: 220.0, genre: "bhakti" }
  ],
  vocals: [
    { id: 201, title: "Kesariya", artist: "Arijit Singh • Pritam", album: "Brahmastra", duration: 268, cover: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/light_rain.ogg", freq: 261.6, genre: "bollywood" },
    { id: 202, title: "Tum Hi Ho", artist: "Arijit Singh • Mithoon", album: "Aashiqui 2", duration: 262, cover: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/gentle_stream.ogg", freq: 329.6, genre: "bollywood" },
    { id: 203, title: "Heeriye", artist: "Arijit Singh & Jasleen Royal", album: "Heeriye Single", duration: 195, cover: "https://images.unsplash.com/photo-1487180144351-b8472da7d491?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/thunder_rumble.ogg", freq: 392.0, genre: "bollywood" },
    { id: 204, title: "Channa Mereya", artist: "Arijit Singh • Pritam", album: "Ae Dil Hai Mushkil", duration: 289, cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/outdoor_ambience.ogg", freq: 293.7, genre: "bollywood" }
  ],
  pop: [
    { id: 301, title: "Blinding Lights", artist: "The Weeknd", album: "After Hours", duration: 200, cover: "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/rain_heavy.ogg", freq: 349.2, genre: "pop" },
    { id: 302, title: "Shape of You", artist: "Ed Sheeran", album: "Divide", duration: 233, cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg", freq: 293.7, genre: "pop" },
    { id: 303, title: "Starboy", artist: "The Weeknd ft. Daft Punk", album: "Starboy", duration: 230, cover: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/science_fiction/force_field_hum.ogg", freq: 261.6, genre: "pop" },
    { id: 304, title: "Levitating", artist: "Dua Lipa", album: "Future Nostalgia", duration: 203, cover: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/household/clock_ticking.ogg", freq: 329.6, genre: "pop" }
  ],
  ambient: [
    { id: 401, title: "Shree Krishna Govind", artist: "Jubin Nautiyal", album: "Bhakti Sagar", duration: 310, cover: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/gentle_stream.ogg", freq: 246.9, genre: "bhakti" },
    { id: 402, title: "Achyutam Keshavam", artist: "Vikram Hazra", album: "Art of Living", duration: 280, cover: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/temple_bell.ogg", freq: 220.0, genre: "bhakti" },
    { id: 403, title: "Ram Siya Ram", artist: "Sachet-Parampara", album: "Adipurush", duration: 230, cover: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/light_rain.ogg", freq: 261.6, genre: "bhakti" }
  ],
  rock: [
    { id: 501, title: "Believer", artist: "Imagine Dragons", album: "Evolve", duration: 204, cover: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/thunder_rumble.ogg", freq: 174.6, genre: "rock" },
    { id: 502, title: "Bones", artist: "Imagine Dragons", album: "Mercury - Act 2", duration: 165, cover: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/waves_crashing.ogg", freq: 220.0, genre: "rock" },
    { id: 503, title: "In The End", artist: "Linkin Park", album: "Hybrid Theory", duration: 216, cover: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/rain_heavy.ogg", freq: 196.0, genre: "rock" }
  ],
  electronic: [
    { id: 601, title: "Midnight Rain Lofi", artist: "vmusic Chill Lab", album: "Late Night Focus", duration: 215, cover: "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/light_rain.ogg", freq: 220.0, genre: "lofi" },
    { id: 602, title: "Faded", artist: "Alan Walker", album: "Different World", duration: 212, cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/science_fiction/force_field_hum.ogg", freq: 293.7, genre: "electronic" },
    { id: 603, title: "Alone", artist: "Alan Walker", album: "Different World", duration: 161, cover: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/waves_crashing.ogg", freq: 329.6, genre: "electronic" }
  ],
  cosmic: [
    { id: 701, title: "Shiv Tandav Stotram (Trance Mix)", artist: "vmusic Cosmic Lab", album: "Cosmic Chants", duration: 345, cover: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/rain_heavy.ogg", freq: 220.0, genre: "bhakti" },
    { id: 702, title: "Har Har Shambhu", artist: "Abhilipsa Panda • Jeetu Sharma", album: "Devotional Trance", duration: 320, cover: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/temple_bell.ogg", freq: 246.9, genre: "bhakti" }
  ],
  trending: [
    { id: 801, title: "Kesariya", artist: "Arijit Singh", album: "Brahmastra", duration: 268, cover: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/light_rain.ogg", freq: 261.6, genre: "bollywood" },
    { id: 802, title: "Blinding Lights", artist: "The Weeknd", album: "After Hours", duration: 200, cover: "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/rain_heavy.ogg", freq: 349.2, genre: "pop" },
    { id: 803, title: "Shiv Tandav Stotram", artist: "Ravana Chants", album: "Cosmic Shiva", duration: 345, cover: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/temple_bell.ogg", freq: 220.0, genre: "bhakti" },
    { id: 804, title: "Believer", artist: "Imagine Dragons", album: "Evolve", duration: 204, cover: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/thunder_rumble.ogg", freq: 174.6, genre: "rock" }
  ]
};

// Flattened list of all curated tracks for search
const ALL_TRACKS = Object.values(CURATED_CATALOG).flat().filter((t, i, arr) => arr.findIndex(x => x.title === t.title) === i);

// Helper: HTTP JSON response
function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Range'
  });
  res.end(JSON.stringify(data));
}

// Helper: Query iTunes Music Search API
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

// Helper: Fetch real lyrics from LRCLIB with Genius API fallback
function fetchLyrics(trackTitle, artistName) {
  return apiLyrics.fetchLyrics(trackTitle, artistName);
}

// ─── HTTP Server ───
const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Range'
    });
    return res.end();
  }

  // ─── API Routes (Dispatched directly to serverless handlers) ───
  if (pathname === '/api/health') return apiHealth(req, res);
  if (pathname === '/api/search') return apiSearch(req, res);
  if (pathname === '/api/trending') return apiTrending(req, res);
  if (pathname === '/api/lyrics') return apiLyrics(req, res);
  if (pathname === '/api/downloads') return apiDownloads(req, res);
  if (pathname === '/api/liked') return apiLiked(req, res);
  if (pathname === '/api/ai') return apiAi(req, res);
  if (pathname === '/api/stream') return apiStream(req, res);
  if (pathname === '/api' || pathname === '/api/') return apiIndex(req, res);

  // Quick download redirect aliases
  if (pathname === '/download/windows') {
    res.writeHead(302, { 'Location': '/vmusicbyvd.exe' });
    return res.end();
  }
  if (pathname === '/download/android') {
    res.writeHead(302, { 'Location': '/vmusicbyvd.apk' });
    return res.end();
  }
  if (pathname === '/download/macos' || pathname === '/download/mac') {
    res.writeHead(302, { 'Location': '/vmusicbyvd-mac.zip' });
    return res.end();
  }

  // ─── Static File Serving ───
  let safePath = pathname === '/' ? '/index.html' : pathname;
  let filePath = path.join(__dirname, safePath);

  // Security check: stay within __dirname
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  // Fallback to index.html for SPA routes (if file doesn't exist and not an API call)
  if (!fs.existsSync(filePath)) {
    filePath = path.join(__dirname, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.apk': 'application/vnd.android.package-archive',
    '.exe': 'application/vnd.microsoft.portable-executable',
    '.dmg': 'application/x-apple-diskimage',
    '.zip': 'application/zip'
  };

  const contentType = mimeTypes[ext] || 'application/octet-stream';
  const isBinaryDownload = ['.apk', '.exe', '.dmg', '.zip'].includes(ext);

  if (isBinaryDownload) {
    try {
      const stat = fs.statSync(filePath);
      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': stat.size,
        'Content-Disposition': `attachment; filename="${path.basename(filePath)}"`,
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*'
      });
      const stream = fs.createReadStream(filePath);
      return stream.pipe(res);
    } catch (e) {
      res.writeHead(404);
      return res.end('File not found');
    }
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      return res.end('File not found');
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*'
    });
    res.end(content);
  });
});

// Start the server
server.listen(PORT, () => {
  console.log(`\n🎵 ========================================================`);
  console.log(`   vmusic by vd — Ad-Free Backend Server Running`);
  console.log(`   URL: http://localhost:${PORT}`);
  console.log(`   API Endpoints:`);
  console.log(`     - GET  /api/health       (Status check)`);
  console.log(`     - GET  /api/search?q=    (Live iTunes & catalog music search)`);
  console.log(`     - GET  /api/trending     (Curated category playlists)`);
  console.log(`     - GET  /api/stream?url=  (CORS-free audio streaming proxy)`);
  console.log(`     - GET  /api/lyrics?title=&artist= (Real synced & plain lyrics)`);
  console.log(`     - GET/POST /api/liked    (Persistent favorites)`);
  console.log(`     - POST /api/ai/compose   (AI acoustic synthesizer)`);
  console.log(`========================================================\n`);
});
