/**
 * VMusicLyricsService
 * Real-time Synchronized Lyrics Engine (LRC Parser, LRCLIB API, Caching, Metadata Normalizer)
 *
 * Supported environments: Browser (window.VMusicLyricsService) & Node.js (module.exports)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VMusicLyricsService = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  // In-memory cache fallback for Node.js or fast access
  const memoryCache = new Map();

  const KNOWN_ARTISTS = [
    'Arijit Singh', 'Pritam', 'Anirudh Ravichander', 'Anirudh', 'Sachin-Jigar', 'A.R. Rahman', 'AR Rahman',
    'Shreya Ghoshal', 'Neha Kakkar', 'Badshah', 'Diljit Dosanjh', 'Sidhu Moose Wala', 'Sidhu Moosewala',
    'Vishal Mishra', 'Shilpa Rao', 'Jubin Nautiyal', 'Atif Aslam', 'Mohit Chauhan', 'KK', 'Kumar Sanu',
    'Udit Narayan', 'Alka Yagnik', 'Sonu Nigam', 'Sunidhi Chauhan', 'Yo Yo Honey Singh', 'Honey Singh',
    'Karan Aujla', 'AP Dhillon', 'Gurinder Gill', 'Divine', 'MC Stan', 'King', 'B Praak', 'Jasleen Royal',
    'Mithoon', 'Amit Trivedi', 'The Weeknd', 'Ed Sheeran', 'Imagine Dragons', 'Taylor Swift', 'Dua Lipa',
    'Drake', 'Post Malone', 'Bruno Mars', 'Billie Eilish', 'Justin Bieber', 'Alan Walker'
  ];

  /**
   * Helper: Normalize song metadata to improve lyrics search accuracy
   * Strips "(Official Video)", "(Official Audio)", "(Lyrical)", "[Remastered]",
   * "(Remastered)", "[Official Music Video]", "ft.", "feat.", and bracketed fluff.
   *
   * @param {string|object} rawTitle - Song title or object with { title, artist }
   * @param {string} [rawArtist] - Song artist name
   * @returns {{ title: string, artist: string, detectedSinger?: string }}
   */
  function normalizeMetadata(rawTitle, rawArtist) {
    let title = '';
    let artist = '';

    if (typeof rawTitle === 'object' && rawTitle !== null) {
      artist = rawTitle.artist || '';
      title = rawTitle.title || '';
    } else {
      title = rawTitle ? String(rawTitle) : '';
      artist = rawArtist ? String(rawArtist) : '';
    }

    const fullRaw = `${title} ${artist}`;

    // Detect singer if artist is a record label or generic channel
    let detectedSinger = '';
    for (const name of KNOWN_ARTISTS) {
      const re = new RegExp(`\\b${name.replace('-', '[- ]')}\\b`, 'i');
      if (re.test(fullRaw)) {
        detectedSinger = name;
        break;
      }
    }

    let cleanTitle = title;
    let cleanArtist = artist;

    // 1. Remove bracketed noise patterns from title and artist
    const bracketFluffPatterns = [
      /\s*[\(\[]\s*official\s*(music\s*)?video\s*[\)\]]/gi,
      /\s*[\(\[]\s*official\s*audio\s*[\)\]]/gi,
      /\s*[\(\[]\s*official\s*song\s*[\)\]]/gi,
      /\s*[\(\[]\s*lyrical(\s*video)?\s*[\)\]]/gi,
      /\s*[\(\[]\s*lyric\s*video\s*[\)\]]/gi,
      /\s*[\(\[]\s*remaster(ed)?(\s*\d+)?\s*[\)\]]/gi,
      /\s*[\(\[]\s*\d+\s*remaster(ed)?\s*[\)\]]/gi,
      /\s*[\(\[]\s*music\s*video\s*[\)\]]/gi,
      /\s*[\(\[]\s*full\s*(audio|song|video)\s*[\)\]]/gi,
      /\s*[\(\[]\s*video\s*[\)\]]/gi,
      /\s*[\(\[]\s*audio\s*[\)\]]/gi,
      /\s*[\(\[]\s*(hd|4k|hq|visualizer|audio\s*track)\s*[\)\]]/gi,
      /\s*[\(\[]\s*(?:hindi|punjabi|tamil|telugu|bengali|marathi|gujarati)\s*[\)\]]/gi,
      /\s*[\(\[]\s*(?:from\s*["'][^"']+["'])\s*[\)\]]/gi,
      /\s*[\(\[]\s*(?:feat\.?|ft\.?|featuring)\b[^\)\]]*[\)\]]/gi
    ];

    bracketFluffPatterns.forEach(pattern => {
      cleanTitle = cleanTitle.replace(pattern, '');
      cleanArtist = cleanArtist.replace(pattern, '');
    });

    // 2. If title has '|', take the first segment (before movie/actor credits)
    if (cleanTitle.includes('|')) {
      cleanTitle = cleanTitle.split('|')[0];
    }

    // 3. Strip standalone "ft." / "feat." / "featuring" tags
    cleanTitle = cleanTitle.replace(/\s+(?:ft\.?|feat\.?|featuring)\b.*$/i, '');
    cleanArtist = cleanArtist.replace(/\s+(?:ft\.?|feat\.?|featuring)\b.*$/i, '');

    // 4. Strip remaining bracketed fluff containing metadata keywords
    cleanTitle = cleanTitle.replace(/\s*[\(\[][^\)\]]*(?:official|audio|video|lyric|remaster|soundtrack|visualizer|album\s*version|hq|hd|4k)[^\)\]]*[\)\]]/gi, '');
    cleanArtist = cleanArtist.replace(/\s*[\(\[][^\)\]]*(?:official|audio|video|lyric|remaster|channel|records|vevo)[^\)\]]*[\)\]]/gi, '');

    // 5. Remove empty brackets
    cleanTitle = cleanTitle.replace(/[\(\[]\s*[\)\]]/g, '');
    cleanArtist = cleanArtist.replace(/[\(\[]\s*[\)\]]/g, '');

    // 6. If title contains "Artist - Title" or "Title - Movie", separate cleanly
    if (cleanTitle.includes(' - ')) {
      const parts = cleanTitle.split(' - ');
      const p0 = parts[0].trim();
      const p1 = parts.slice(1).join(' - ').trim();

      const isLabel = /vevo|t-series|sony|yrf|zee|saregama|tips|music|channel|records/i.test(cleanArtist);
      if (cleanArtist && p0.toLowerCase().includes(cleanArtist.toLowerCase())) {
        cleanTitle = p1;
      } else if (!cleanArtist || isLabel) {
        cleanTitle = p0;
        if (!detectedSinger && p1 && !p1.toLowerCase().includes('movie')) {
          cleanArtist = p1;
        }
      }
    }

    // 7. Strip trailing fluff words like "Full Song", "Lyrical", etc.
    cleanTitle = cleanTitle.replace(/\s+(?:full\s*song|song|audio|video|lyrics|lyrical|remix|slowed|reverb)\b.*$/gi, '');

    // 8. Final whitespace & trim clean
    cleanTitle = cleanTitle.replace(/\s+/g, ' ').replace(/^[\s\-–—]+|[\s\-–—]+$/g, '').trim();
    cleanArtist = cleanArtist.replace(/\s+/g, ' ').replace(/^[\s\-–—]+|[\s\-–—]+$/g, '').trim();

    const isLabelArtist = /vevo|t-series|sony|yrf|zee|saregama|tips|channel|records/i.test(cleanArtist);
    if ((isLabelArtist || !cleanArtist) && detectedSinger) {
      cleanArtist = detectedSinger;
    }

    return {
      title: cleanTitle,
      artist: cleanArtist,
      detectedSinger
    };
  }

  /**
   * Helper: Evaluate lyrics candidate accuracy and duration synchronization.
   * Prevents mismatching songs and eliminates false/out-of-sync lyrics.
   *
   * @param {object} item - LRCLIB candidate { trackName, artistName, duration, syncedLyrics, plainLyrics }
   * @param {string} cleanTitle - Normalized song title
   * @param {string} cleanArtist - Normalized artist name
   * @param {number} [durationSec=0] - Audio playback duration in seconds
   * @returns {number} Confidence match score (0..100)
   */
  function scoreLyricsMatch(item, cleanTitle, cleanArtist, durationSec) {
    if (!item) return 0;
    const cTitle = (item.trackName || '').toLowerCase().trim();
    const cArtist = (item.artistName || '').toLowerCase().trim();
    const qTitle = (cleanTitle || '').toLowerCase().trim();
    const qArtist = (cleanArtist || '').toLowerCase().trim();

    if (!cTitle || !qTitle) return 0;

    let titleScore = 0;
    if (cTitle === qTitle) {
      titleScore = 60;
    } else if (cTitle.includes(qTitle) || qTitle.includes(cTitle)) {
      titleScore = 45;
    } else {
      const qWords = qTitle.split(/\s+/).filter(w => w.length > 2);
      const cWords = new Set(cTitle.split(/\s+/).filter(w => w.length > 2));
      let matches = 0;
      for (const w of qWords) {
        if (cWords.has(w)) matches++;
      }
      const ratio = qWords.length > 0 ? (matches / qWords.length) : 0;
      if (ratio >= 0.75) {
        titleScore = 35;
      } else if (ratio >= 0.5) {
        titleScore = 20;
      } else {
        // Less than 50% title word overlap -> completely different song, reject!
        return 0;
      }
    }

    let artistScore = 0;
    if (qArtist && cArtist) {
      if (cArtist.includes(qArtist) || qArtist.includes(cArtist)) {
        artistScore = 25;
      } else {
        const qAWords = qArtist.split(/\s+/).filter(w => w.length > 2);
        const cAWords = new Set(cArtist.split(/\s+/).filter(w => w.length > 2));
        for (const w of qAWords) {
          if (cAWords.has(w)) { artistScore = 15; break; }
        }
      }
    }

    let durationScore = 0;
    const cDur = Number(item.duration) || 0;
    const tDur = Number(durationSec) || 0;
    if (tDur > 0 && cDur > 0) {
      const diff = Math.abs(tDur - cDur);
      if (diff <= 5) {
        durationScore = 25; // Spot-on audio duration sync
      } else if (diff <= 12) {
        durationScore = 15;
      } else if (diff <= 25) {
        durationScore = 5;
      } else if (diff > 35) {
        // Severe mismatch (e.g. extended/live version or wrong cut)
        durationScore = -40;
      }
    }

    const syncBonus = item.syncedLyrics ? 15 : 0;
    return titleScore + artistScore + durationScore + syncBonus;
  }

  /**
   * Helper: Convert mm:ss.xx / mm:ss.xxx into total seconds
   */
  function parseTimestampToSec(minStr, secStr, fracStr) {
    const min = parseInt(minStr, 10) || 0;
    const sec = parseInt(secStr, 10) || 0;
    let frac = 0;
    if (fracStr) {
      if (fracStr.length === 2) {
        frac = parseInt(fracStr, 10) / 100;
      } else if (fracStr.length === 3) {
        frac = parseInt(fracStr, 10) / 1000;
      } else {
        frac = parseFloat('0.' + fracStr) || 0;
      }
    }
    return parseFloat((min * 60 + sec + frac).toFixed(3));
  }

  /**
   * Parse LRC text with standard [mm:ss.xx] and 3-digit [mm:ss.xxx] timestamps.
   * Sorts by startSec, computes endSec for each line, returns array of { startSec, endSec, text }.
   * If no timestamps, parses as plain lines or returns [] if instrumental/unavailable.
   *
   * @param {string} lrcText - Raw LRC or plain lyrics string
   * @param {number} [durationSec=180] - Optional song duration fallback for plain lyrics
   * @returns {Array<{ startSec: number, endSec: number, text: string }>}
   */
  function parseLrc(lrcText, durationSec = 180) {
    if (!lrcText || typeof lrcText !== 'string') return [];

    const trimmed = lrcText.trim();
    if (!trimmed) return [];

    // Check for instrumental / unavailable lyrics
    const cleanLower = trimmed.toLowerCase();
    const isInstrumentalOrUnavailable =
      cleanLower === 'instrumental' ||
      cleanLower === '[instrumental]' ||
      cleanLower === '(instrumental)' ||
      cleanLower === 'lyrics unavailable' ||
      cleanLower === 'no lyrics found' ||
      cleanLower === 'no lyrics available';

    if (isInstrumentalOrUnavailable) {
      return [];
    }

    const rawLines = trimmed.split(/\r?\n/);
    const parsedLines = [];
    const timestampRegex = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;

    let hasAnyTimestamp = false;

    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i].trim();
      if (!line) continue;

      const timeMatches = [...line.matchAll(timestampRegex)];
      if (timeMatches.length > 0) {
        hasAnyTimestamp = true;
        const text = line.replace(timestampRegex, '').trim();

        // If line is purely instrumental indicator
        if (/^(instrumental|\(instrumental\)|\[instrumental\])$/i.test(text)) {
          continue;
        }

        if (text) {
          for (const match of timeMatches) {
            const startSec = parseTimestampToSec(match[1], match[2], match[3]);
            parsedLines.push({
              startSec,
              text
            });
          }
        }
      }
    }

    // Case 1: Timestamps found -> sort and compute endSec
    if (hasAnyTimestamp) {
      if (parsedLines.length === 0) {
        return [];
      }

      // Sort ascending by startSec
      parsedLines.sort((a, b) => a.startSec - b.startSec);

      // Compute endSec for each line
      for (let i = 0; i < parsedLines.length; i++) {
        let nextStart = null;
        for (let j = i + 1; j < parsedLines.length; j++) {
          if (parsedLines[j].startSec > parsedLines[i].startSec) {
            nextStart = parsedLines[j].startSec;
            break;
          }
        }

        if (nextStart !== null) {
          parsedLines[i].endSec = nextStart;
        } else {
          // Last line gets a standard 5s duration
          parsedLines[i].endSec = parseFloat((parsedLines[i].startSec + 5.0).toFixed(3));
        }

        parsedLines[i].startSec = parseFloat(parsedLines[i].startSec.toFixed(3));
        parsedLines[i].endSec = parseFloat(parsedLines[i].endSec.toFixed(3));
      }

      return parsedLines;
    }

    // Case 2: No timestamps found -> check if instrumental metadata
    const metadataOnly = rawLines.every(l => /^\[[a-z]+:.*\]$/i.test(l.trim()));
    if (metadataOnly) {
      return [];
    }

    // Filter out metadata tags like [ar:...], [ti:...]
    const plainLines = rawLines
      .map(l => l.trim())
      .filter(l => l.length > 0 && !/^\[[a-z]+:.*\]$/i.test(l));

    if (plainLines.length === 0) {
      return [];
    }

    // If only instrumental / unavailable plain lines
    const isAllInstrumentalOrUnavailable = plainLines.every(l => {
      const stripped = l.replace(/\[\d{1,3}:\d{2}(?:\.\d{1,3})?\]/g, '').replace(/[\(\[\]\)]/g, '').trim().toLowerCase();
      return stripped === '' || stripped === 'instrumental' || stripped === 'unavailable' || stripped === 'no lyrics' || stripped === 'no lyrics available';
    });

    if (isAllInstrumentalOrUnavailable) {
      return [];
    }

    // Distribute plain lines across duration
    const dur = Math.max(30, Number(durationSec) || 180);
    const startOffset = Math.min(8, dur * 0.04);
    const endOffset = Math.max(dur - 8, dur * 0.96);
    const available = Math.max(10, endOffset - startOffset);
    const step = available / plainLines.length;

    return plainLines.map((text, idx) => {
      const startSec = parseFloat((startOffset + idx * step).toFixed(3));
      const endSec = parseFloat((startOffset + (idx + 1) * step).toFixed(3));
      return { startSec, endSec, text };
    });
  }

  /**
   * Compute horizontal word-sweep progress percentage (0..100) clamped.
   *
   * @param {number} currentTime - Current audio playback time in seconds
   * @param {number} startSec - Line start timestamp in seconds
   * @param {number} endSec - Line end timestamp in seconds
   * @returns {number} Clamped percentage 0..100
   */
  function computeLineProgress(currentTime, startSec, endSec) {
    const cur = Number(currentTime);
    const start = Number(startSec);
    const end = Number(endSec);

    if (isNaN(cur) || isNaN(start) || isNaN(end)) return 0;
    if (cur <= start) return 0;
    if (cur >= end) return 100;
    if (end <= start) return 100;

    const progress = ((cur - start) / (end - start)) * 100;
    return Math.max(0, Math.min(100, parseFloat(progress.toFixed(2))));
  }

  // ─── Storage Helpers (IndexedDB & LocalStorage) ───

  function openIndexedDB() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    return new Promise(resolve => {
      try {
        const req = indexedDB.open('vmusic_lyrics_db', 1);
        req.onupgradeneeded = e => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('lyrics')) {
            db.createObjectStore('lyrics', { keyPath: 'key' });
          }
        };
        req.onsuccess = e => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }

  async function getFromIndexedDB(key) {
    try {
      const db = await openIndexedDB();
      if (!db) return null;
      return new Promise(resolve => {
        try {
          const tx = db.transaction('lyrics', 'readonly');
          const store = tx.objectStore('lyrics');
          const req = store.get(key);
          req.onsuccess = () => resolve(req.result ? req.result.data : null);
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    } catch (e) {
      return null;
    }
  }

  async function saveToIndexedDB(key, data) {
    try {
      const db = await openIndexedDB();
      if (!db) return;
      try {
        const tx = db.transaction('lyrics', 'readwrite');
        const store = tx.objectStore('lyrics');
        store.put({ key, data, updatedAt: Date.now() });
      } catch (e) {}
    } catch (e) {}
  }

  function getFromLocalStorage(key) {
    try {
      if (typeof localStorage !== 'undefined' && localStorage !== null) {
        const item = localStorage.getItem(key);
        if (item) return JSON.parse(item);
      }
    } catch (e) {}
    return null;
  }

  function saveToLocalStorage(key, val) {
    try {
      if (typeof localStorage !== 'undefined' && localStorage !== null) {
        localStorage.setItem(key, JSON.stringify(val));
      }
    } catch (e) {}
  }

  async function readCache(key) {
    // 1. Memory cache
    if (memoryCache.has(key)) {
      return memoryCache.get(key);
    }
    // 2. localStorage
    const local = getFromLocalStorage(key);
    if (local) {
      memoryCache.set(key, local);
      return local;
    }
    // 3. IndexedDB
    const idb = await getFromIndexedDB(key);
    if (idb) {
      memoryCache.set(key, idb);
      saveToLocalStorage(key, idb);
      return idb;
    }
    return null;
  }

  async function writeCache(key, data) {
    memoryCache.set(key, data);
    saveToLocalStorage(key, data);
    await saveToIndexedDB(key, data);
  }

  const DEFAULT_GENIUS_TOKEN = '0-K4xbMFx9GhebvtIP6zvx14fmcXf1L9XeCBbNznQ6YMiPzMTYfOQYx6ucIhwdVR';

  function getGeniusToken() {
    try {
      if (typeof window !== 'undefined' && window.GENIUS_ACCESS_TOKEN) {
        return window.GENIUS_ACCESS_TOKEN;
      }
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem('VMUSIC_GENIUS_ACCESS_TOKEN');
        if (stored) return stored;
      }
      if (typeof process !== 'undefined' && process.env && process.env.GENIUS_ACCESS_TOKEN) {
        return process.env.GENIUS_ACCESS_TOKEN;
      }
    } catch (e) {}
    return DEFAULT_GENIUS_TOKEN;
  }

  async function queryGenius(query) {
    if (!query) return null;
    const token = getGeniusToken();
    try {
      const searchUrl = `https://api.genius.com/search?q=${encodeURIComponent(query)}`;
      const resp = await fetch(searchUrl, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'User-Agent': 'VMusic/3.6 (https://vmusicbyvd.vercel.app)'
        }
      });
      if (resp.ok) {
        const data = await resp.json();
        const hits = data?.response?.hits || [];
        if (hits.length > 0) {
          const song = hits[0].result;
          return {
            id: song.id,
            url: song.url,
            full_title: song.full_title,
            header_image_url: song.header_image_url,
            song_art_image_thumbnail_url: song.song_art_image_thumbnail_url,
            artist_name: song.primary_artist?.name || ''
          };
        }
      }
    } catch (e) {}
    return null;
  }

  /**
   * Fetch and parse lyrics for a track with multi-tier fallback:
   * 1. IndexedDB / localStorage cache (key vmusic_lyrics_TRACKID)
   * 2. LRCLIB GET https://lrclib.net/api/get?...
   * 3. LRCLIB GET https://lrclib.net/api/search?q=... (closest duration +-5s)
   * 4. Internal server fallback: /api/lyrics?title=...&artist=...
   *
   * @param {object} track - { id, title, artist, album, durationSec, duration }
   * @returns {Promise<{ trackId: string, lines: Array, syncedLyrics: string|null, plainLyrics: string|null, isSynced: boolean, source: string }>}
   */
  async function getLyrics(track) {
    if (!track) {
      return {
        trackId: '',
        lines: [],
        syncedLyrics: null,
        plainLyrics: null,
        isSynced: false,
        source: 'empty'
      };
    }

    const trackId = (track.id !== undefined && track.id !== null)
      ? String(track.id)
      : (track.trackId ? String(track.trackId) : `${track.title || 'unknown'}_${track.artist || 'unknown'}`);

    const cacheKey = `vmusic_lyrics_${trackId}`;

    // 1. Check Cache First
    const cached = await readCache(cacheKey);
    if (cached && Array.isArray(cached.lines) && cached.lines.length > 0) {
      return {
        ...cached,
        fromCache: true,
        source: 'cache'
      };
    }

    const { title: cleanTitle, artist: cleanArtist } = normalizeMetadata(track.title, track.artist);
    const album = track.album || '';
    const durationSec = Math.round(Number(track.durationSec !== undefined ? track.durationSec : (track.duration || 0)));

    const clientHeaders = {
      'Lrclib-Client': 'VMusic v3.6.0 (https://vmusicbyvd.vercel.app)'
    };

    // 2. Fetch from LRCLIB direct get endpoint
    if (cleanTitle) {
      try {
        const params = new URLSearchParams();
        params.append('track_name', cleanTitle);
        if (cleanArtist) params.append('artist_name', cleanArtist);
        if (album) params.append('album_name', album);
        if (durationSec > 0) params.append('duration', String(durationSec));

        const getUrl = `https://lrclib.net/api/get?${params.toString()}`;
        const resp = await fetch(getUrl, { headers: clientHeaders });

        if (resp.ok) {
          const data = await resp.json();
          if (data && (data.syncedLyrics || data.plainLyrics)) {
            const raw = data.syncedLyrics || data.plainLyrics;
            const lines = parseLrc(raw, durationSec);
            if (lines.length > 0) {
              const result = {
                trackId,
                title: cleanTitle,
                artist: cleanArtist,
                lines,
                syncedLyrics: data.syncedLyrics || null,
                plainLyrics: data.plainLyrics || null,
                isSynced: !!data.syncedLyrics,
                source: 'lrclib'
              };
              await writeCache(cacheKey, result);
              return result;
            }
          }
        }
      } catch (err) {
        // Direct match failed, proceed to search
      }
    }

    // 3. Fallback to LRCLIB search endpoint (trying title + artist, then title alone)
    if (cleanTitle) {
      try {
        const queries = [];
        if (cleanArtist) queries.push(`${cleanTitle} ${cleanArtist}`);
        queries.push(cleanTitle);

        // If title contains multiple words, also try the first 3 words
        const words = cleanTitle.split(/\s+/);
        if (words.length > 3) {
          queries.push(words.slice(0, 3).join(' '));
        }

        let bestMatch = null;
        let bestScore = 0;

        for (const q of queries) {
          if (bestMatch && bestScore >= 50) break;
          try {
            const searchUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`;
            const resp = await fetch(searchUrl, { headers: clientHeaders });
            if (resp.ok) {
              const results = await resp.json();
              if (Array.isArray(results) && results.length > 0) {
                const candidates = results.filter(item => item && (item.syncedLyrics || item.plainLyrics));
                for (const item of candidates) {
                  const score = scoreLyricsMatch(item, cleanTitle, cleanArtist, durationSec);
                  // Strict accuracy check: minimum confidence score 35 required
                  if (score > bestScore && score >= 35) {
                    bestScore = score;
                    bestMatch = item;
                  }
                }
              }
            }
          } catch (e) {}
        }

        if (bestMatch && (bestMatch.syncedLyrics || bestMatch.plainLyrics)) {
          const raw = bestMatch.syncedLyrics || bestMatch.plainLyrics;
          const lines = parseLrc(raw, durationSec);
          if (lines.length > 0) {
            const result = {
              trackId,
              title: cleanTitle,
              artist: bestMatch.artistName || cleanArtist,
              lines,
              syncedLyrics: bestMatch.syncedLyrics || null,
              plainLyrics: bestMatch.plainLyrics || null,
              isSynced: !!bestMatch.syncedLyrics,
              matchScore: bestScore,
              source: 'lrclib-search'
            };
            await writeCache(cacheKey, result);
            return result;
          }
        }
      } catch (err) {
        // Search failed, proceed to server fallback
      }
    }

    // 4. Remote LRCLIB failed -> fallback to /api/lyrics from our backend server
    if (cleanTitle) {
      try {
        const isBrowser = typeof window !== 'undefined' && window.location;
        const _host = (isBrowser && window.location.hostname) ? window.location.hostname : '';
        const _proto = (isBrowser && window.location.protocol) ? window.location.protocol : '';
        const isLocalApp = isBrowser && (
          _host === 'appassets.androidplatform.net' ||
          _proto === 'file:' ||
          _host.endsWith('.web.app') ||
          _host.endsWith('.firebaseapp.com')
        );
        const baseUrl = isBrowser
          ? (window.VMUSIC_API_BASE || (isLocalApp ? 'https://vmusicbyvd.vercel.app' : ''))
          : (process.env.SERVER_URL || 'http://localhost:3000');

        const serverUrl = `${baseUrl}/api/lyrics?title=${encodeURIComponent(cleanTitle)}&artist=${encodeURIComponent(cleanArtist)}`;
        const resp = await fetch(serverUrl);

        if (resp.ok) {
          const data = await resp.json();
          if (data && (data.syncedLyrics || data.plainLyrics)) {
            const raw = data.syncedLyrics || data.plainLyrics;
            const lines = parseLrc(raw, durationSec);
            if (lines.length > 0) {
              const result = {
                trackId,
                title: cleanTitle,
                artist: cleanArtist,
                lines,
                syncedLyrics: data.syncedLyrics || null,
                plainLyrics: data.plainLyrics || null,
                isSynced: !!data.syncedLyrics,
                source: data.source || 'server',
                genius: data.genius || null
              };
              await writeCache(cacheKey, result);
              return result;
            }
          }
        }
      } catch (err) {
        // Server fallback unavailable
      }
    }

    // 5. Final fallback when no lyrics found or unverified
    return {
      trackId,
      title: cleanTitle,
      artist: cleanArtist,
      lines: [],
      syncedLyrics: null,
      plainLyrics: null,
      isSynced: false,
      source: 'none',
      message: 'No lyrics available, we work on it'
    };
  }

  return {
    normalizeMetadata,
    scoreLyricsMatch,
    parseLrc,
    computeLineProgress,
    getLyrics,
    queryGenius,
    getGeniusToken,
    DEFAULT_GENIUS_TOKEN,
    memoryCache
  };
});
