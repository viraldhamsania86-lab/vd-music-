// ═══════════════════════════════════════════════════════════════════════════
// V Music by VD — VDAI Smart Recommendations Feed Engine
// Analyzes User Listening History, Liked Tracks, and Genres to Generate
// Personalized Singles Recommendations with Match Percentages
// ═══════════════════════════════════════════════════════════════════════════

const url = require('url');
const { ALL_TRACKS, sendJson } = require('./catalog');

/**
 * Generate VDAI recommendations based on user history, liked songs, and genre affinities.
 */
function generateVdaiRecommendations(userContext) {
  const history = Array.isArray(userContext?.history) ? userContext.history : [];
  const liked = Array.isArray(userContext?.liked) ? userContext.liked : [];
  const preferredGenres = Array.isArray(userContext?.genres) ? userContext.genres : [];

  // 1. Tally artist and genre affinities
  const artistCounts = {};
  const genreCounts = {};

  preferredGenres.forEach(g => {
    const key = String(g).toLowerCase().trim();
    if (key) genreCounts[key] = (genreCounts[key] || 0) + 3;
  });

  liked.forEach(item => {
    let track = typeof item === 'object' ? item : ALL_TRACKS.find(t => String(t.id) === String(item));
    if (track) {
      if (track.artist) {
        const a = track.artist.toLowerCase();
        artistCounts[a] = (artistCounts[a] || 0) + 3;
      }
      if (track.genre) {
        const g = track.genre.toLowerCase();
        genreCounts[g] = (genreCounts[g] || 0) + 3;
      }
    }
  });

  history.forEach(item => {
    const track = typeof item === 'object' ? item : ALL_TRACKS.find(t => String(t.id) === String(item));
    if (track) {
      if (track.artist) {
        const a = track.artist.toLowerCase();
        artistCounts[a] = (artistCounts[a] || 0) + 1;
      }
      if (track.genre) {
        const g = track.genre.toLowerCase();
        genreCounts[g] = (genreCounts[g] || 0) + 1;
      }
    }
  });

  // Extract top artists and top genres
  const sortedArtists = Object.entries(artistCounts).sort((a, b) => b[1] - a[1]).map(e => e[0]);
  const sortedGenres = Object.entries(genreCounts).sort((a, b) => b[1] - a[1]).map(e => e[0]);

  const topArtists = sortedArtists.slice(0, 3);
  const topGenres = sortedGenres.slice(0, 3);

  // 2. Score candidate tracks
  const candidates = ALL_TRACKS.map(track => {
    let score = 50; // Base score
    const tArtist = (track.artist || '').toLowerCase();
    const tGenre = (track.genre || '').toLowerCase();

    // Check artist affinity
    if (topArtists.some(a => tArtist.includes(a) || a.includes(tArtist))) {
      score += 35;
    }

    // Check genre affinity
    if (topGenres.some(g => tGenre.includes(g) || g.includes(tGenre))) {
      score += 25;
    }

    // Curated studio bonus
    if (track.freq && track.freq >= 200) score += 5;

    // Normalize match percentage between 82% and 99%
    const matchPct = Math.min(99, Math.max(82, Math.round(score)));

    let reason = "Recommended for your acoustic profile";
    if (topArtists.length > 0 && topGenres.length > 0) {
      reason = `Matches your taste in ${topArtists[0]} & ${topGenres[0]}`;
    } else if (topArtists.length > 0) {
      reason = `Inspired by your listening to ${topArtists[0]}`;
    } else if (topGenres.length > 0) {
      reason = `Trending in your favorite genre: ${topGenres[0]}`;
    }

    return {
      ...track,
      vdAiMatch: `${matchPct}% Match`,
      matchScore: matchPct,
      vdAiReason: reason
    };
  });

  // 3. Sort descending by matchScore
  candidates.sort((a, b) => b.matchScore - a.matchScore);

  return {
    engine: "VDAI Neural Music Matcher",
    version: "2.4",
    tasteProfile: {
      topArtists: topArtists.length > 0 ? topArtists : ["Arijit Singh", "The Weeknd"],
      topGenres: topGenres.length > 0 ? topGenres : ["bollywood", "pop", "bhakti"],
      vibe: "Spatial Liquid Glass Resonance"
    },
    count: candidates.length,
    recommendations: candidates
  };
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
    if (typeof res.status === 'function') return res.status(204).end();
    res.writeHead(204);
    return res.end();
  }

  let userContext = {};

  if (req.method === 'POST') {
    let body = req.body;
    if (!body) {
      body = await new Promise((resolve) => {
        let raw = '';
        req.on('data', chunk => raw += chunk);
        req.on('end', () => {
          try {
            resolve(JSON.parse(raw));
          } catch (e) {
            resolve({});
          }
        });
      });
    }
    userContext = body || {};
  } else {
    // GET request query params fallback
    const parsedUrl = url.parse(req.url, true);
    const genres = (req.query?.genres || parsedUrl.query.genres || '').split(',').map(s => s.trim()).filter(Boolean);
    const artists = (req.query?.artists || parsedUrl.query.artists || '').split(',').map(s => s.trim()).filter(Boolean);
    const history = artists.map(a => ({ artist: a }));
    userContext = { genres, history };
  }

  const result = generateVdaiRecommendations(userContext);
  return sendJson(res, 200, result);
};
