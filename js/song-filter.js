/**
 * VMusicFilter
 * Authentic Track Quality Engine & Anti-Noise Filter
 *
 * Enforces studio-quality audio verification:
 * - Rejects clips < 90s ("Blocked (< 90s clip)")
 * - Rejects fake/unofficial edits: slowed, reverb, 8d audio, nightcore, sped up, bass boosted,
 *   tiktok version, status video, ringtone, karaoke, cover by, fan made, 1 hour loop
 * - Rejects short compilations: best of, top 10, top 20, top 50, mashup, jukebox, non-stop, greatest hits, mega mix
 * - Approves 20m+ mixes (durationSec >= 1200 or 20+ tracks) with badge "20m+ Mix"
 * - Approves authentic studio tracks with badge "Studio"
 *
 * Supported environments: Browser (window.VMusicFilter) & Node.js (module.exports)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VMusicFilter = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  // Fake / unofficial uploads patterns
  const FAKE_EDIT_PATTERNS = [
    { term: 'slowed', regex: /\bslowed\b/i },
    { term: 'reverb', regex: /\breverb\b/i },
    { term: '8d audio', regex: /\b8d(\s*audio)?\b/i },
    { term: 'nightcore', regex: /\bnightcore\b/i },
    { term: 'sped up', regex: /\b(sped\s*up|speed\s*up|speedup|spedup)\b/i },
    { term: 'bass boosted', regex: /\bbass\s*boost(ed)?\b/i },
    { term: 'tiktok version', regex: /\btiktok(\s*version)?\b/i },
    { term: 'status video', regex: /\b(status\s*video|whatsapp\s*status|\bstatus\b)/i },
    { term: 'ringtone', regex: /\bringtone\b/i },
    { term: 'karaoke', regex: /\bkaraoke\b/i },
    { term: 'cover by', regex: /\bcover\s*by\b|\(cover\)|\bcover\s*song\b|\bcover\b/i },
    { term: 'fan made', regex: /\b(fan\s*made|fanmade)\b/i },
    { term: '1 hour loop', regex: /\b(\d+\s*hours?\s*loop|\d+\s*hrs?\s*loop|1\s*hour\s*loop|1\s*hour\b)/i },
    { term: 'YouTube Shorts', regex: /(?:#shorts?\b|\byoutube\s*shorts?\b|\byt\s*shorts?\b|\bshorts\b|\bshortvideo\b|\breels?\b)/i }
  ];

  // Compilation patterns
  const COMPILATION_PATTERNS = [
    { term: 'best of', regex: /\bbest\s*of\b/i },
    { term: 'top 10', regex: /\btop\s*10\b/i },
    { term: 'top 20', regex: /\btop\s*20\b/i },
    { term: 'top 50', regex: /\btop\s*50\b/i },
    { term: 'mashup', regex: /\bmashup\b/i },
    { term: 'jukebox', regex: /\bjukebox\b/i },
    { term: 'non-stop', regex: /\bnon[\s-]*stop\b/i },
    { term: 'greatest hits', regex: /\bgreatest\s*hits\b/i },
    { term: 'mega mix', regex: /\b(mega\s*mix|megamix)\b/i }
  ];

  // Official Record Labels for positive scoring boost
  const OFFICIAL_LABELS = [
    't-series', 'tseries', 'sony music', 'zee music', 'yrf', 'vevo',
    'saregama', 'tips official', 'tips music', 'speed records', 'eros now',
    'aditya music', 'universal music', 'warner music'
  ];

  // Official track media keywords for positive scoring boost
  const OFFICIAL_KEYWORDS = [
    'official video', 'official music video', 'official audio',
    'original soundtrack', 'ost', 'official song'
  ];

  // Strong negative penalty terms (-100 each)
  const PENALTY_KEYWORDS = [
    'cover', 'cover by', 'slowed', 'reverb', 'remix', 'mashup',
    'status', 'ringtone', 'nightcore', 'speed up', 'sped up', 'tiktok', '8d audio',
    'fan made', '1 hour loop', 'shorts', '#shorts', 'yt shorts', 'youtube shorts'
  ];

  /**
   * Detect YouTube Shorts / vertical short-form clips strictly.
   * Ensures V Music by VD only surfaces full songs, never YT Shorts.
   */
  function isYouTubeShort(track) {
    if (!track || typeof track !== 'object') return false;
    if (track.isShort === true) return true;
    const urlStr = `${track.url || ''} ${track.streamUrl || ''} ${track.link || ''}`.toLowerCase();
    if (urlStr.includes('/shorts/') || urlStr.includes('youtube.com/shorts')) return true;
    const textStr = `${track.title || ''} ${track.artist || ''} ${track.channelTitle || ''} ${track.description || ''}`.toLowerCase();
    if (/(?:#shorts?\b|\byoutube\s*shorts?\b|\byt\s*shorts?\b|\bshortvideo\b|\breels?\b)/i.test(textStr)) {
      return true;
    }
    const dur = Number(track.durationSec !== undefined ? track.durationSec : (track.duration || 0));
    // YouTube videos under 62s are almost always YT Shorts (if not a valid song without duration)
    if (dur > 0 && dur <= 62 && (track.videoId || track.ytId || track.source === 'youtube')) {
      return true;
    }
    return false;
  }

  /**
   * Calculate original score for search ranking.
   * Gives high positive boost (+80 to +120) for official record labels (T-Series, Sony, Zee, etc.)
   * and official video/audio/OST keywords (+50), and strong negative penalty (-100) for
   * covers, slowed, reverb, remix, mashup, status, ringtone, nightcore, tiktok, etc.
   *
   * @param {object} item - Track or search result item
   * @returns {number} Score (higher = more likely official original release)
   */
  function calculateOriginalScore(item) {
    if (!item || typeof item !== 'object') return -999;

    let score = 0;
    const title = (item.title || '').toString().toLowerCase();
    const artist = (item.artist || '').toString().toLowerCase();
    const album = (item.album || item.collectionName || '').toString().toLowerCase();
    const channelTitle = (item.channelTitle || item.channel || '').toString().toLowerCase();
    const label = (item.label || item.recordLabel || '').toString().toLowerCase();
    const description = (item.description || '').toString().toLowerCase();

    const targetText = `${title} ${artist} ${album} ${channelTitle} ${label}`;

    // 1. High positive boost for official record labels
    for (const recordLabel of OFFICIAL_LABELS) {
      if (channelTitle.includes(recordLabel) || label.includes(recordLabel)) {
        score += 120;
        break;
      } else if (artist.includes(recordLabel) || title.includes(recordLabel) || description.includes(recordLabel)) {
        score += 80;
        break;
      }
    }

    // 2. Boost for official media keywords
    for (const kw of OFFICIAL_KEYWORDS) {
      if (title.includes(kw) || description.includes(kw)) {
        score += 50;
        break;
      }
    }

    // 3. VEVO / Official badge
    if (channelTitle.includes('vevo') || channelTitle.includes('official') || item.isOfficial) {
      score += 40;
    }

    // 4. Strong negative penalty (-100) for covers, fake edits, unofficial uploads
    for (const pen of PENALTY_KEYWORDS) {
      const reg = new RegExp(`(^|[^a-z0-9])${pen.replace('+', '\\+')}([^a-z0-9]|$)`, 'i');
      if (reg.test(targetText)) {
        score -= 100;
      }
    }

    // 5. Short clip & YouTube Shorts penalty
    if (isYouTubeShort(item)) {
      score -= 250;
    }
    const dur = Number(item.durationSec !== undefined ? item.durationSec : (item.duration || 0));
    if (dur > 0 && dur < 90) {
      score -= 80;
    }

    return score;
  }

  /**
   * Rank search results placing official originals first.
   * Always strips YouTube Shorts; when originalOnly=true, filters out covers and fake edits completely.
   *
   * @param {Array<object>} results
   * @param {boolean} [originalOnly=false]
   * @returns {Array<object>}
   */
  function rankSearchResults(results, originalOnly = false) {
    if (!Array.isArray(results)) return [];

    // Always exclude YouTube Shorts so V Music only plays real full-length songs
    const songsOnly = results.filter(item => item && !isYouTubeShort(item));

    const scored = songsOnly.map(item => {
      const score = calculateOriginalScore(item);
      const authentic = isAuthenticTrack(item);
      return { item, score, authentic };
    });

    let filtered = scored;

    if (originalOnly) {
      filtered = scored.filter(({ item, score, authentic }) => {
        if (score < 0) return false;
        if (!authentic.allowed && authentic.badge !== '20m+ Mix') return false;
        const t = (item.title || '').toLowerCase();
        for (const pen of PENALTY_KEYWORDS) {
          const reg = new RegExp(`(^|[^a-z0-9])${pen.replace('+', '\\+')}([^a-z0-9]|$)`, 'i');
          if (reg.test(t)) return false;
        }
        return true;
      });
    }

    // Sort descending by score
    filtered.sort((a, b) => b.score - a.score);

    return filtered.map(({ item, score }) => {
      item.originalScore = score;
      return item;
    });
  }

  /**
   * Determine if a single track is authentic and allowed.
   *
   * @param {object} track - { id, title, artist, album, durationSec, duration, ... }
   * @returns {{ allowed: boolean, reason?: string, badge?: string }}
   */
  function isAuthenticTrack(track) {
    if (!track || typeof track !== 'object') {
      return {
        allowed: false,
        reason: 'Invalid track data'
      };
    }

    const title = (track.title || '').toString();
    const artist = (track.artist || '').toString();
    const album = (track.album || '').toString();
    const channelTitle = (track.channelTitle || track.channel || '').toString();
    const targetText = `${title} ${artist} ${album} ${channelTitle}`.toLowerCase();

    // 0. Reject YouTube Shorts URLs or flags explicitly
    const urlStr = `${track.url || ''} ${track.streamUrl || ''} ${track.link || ''}`.toLowerCase();
    if (track.isShort === true || urlStr.includes('/shorts/') || urlStr.includes('youtube.com/shorts')) {
      return {
        allowed: false,
        reason: 'Blocked (Unofficial edit: YouTube Shorts)'
      };
    }

    // Duration extraction
    const hasDuration =
      (track.durationSec !== undefined && track.durationSec !== null) ||
      (track.duration !== undefined && track.duration !== null);

    const durationSec = hasDuration
      ? Number(track.durationSec !== undefined ? track.durationSec : track.duration)
      : 0;

    // 1. Reject fake / unofficial uploads (slowed, reverb, 8d audio, YouTube Shorts, etc.)
    for (const pattern of FAKE_EDIT_PATTERNS) {
      if (pattern.regex.test(targetText)) {
        return {
          allowed: false,
          reason: `Blocked (Unofficial edit: ${pattern.term})`
        };
      }
    }

    // 2. Reject short clips (< 90 seconds)
    if (hasDuration && durationSec < 90) {
      return {
        allowed: false,
        reason: 'Blocked (< 90s clip)'
      };
    }

    // 3. Check for compilations
    let matchedCompilation = null;
    for (const pattern of COMPILATION_PATTERNS) {
      if (pattern.regex.test(targetText)) {
        matchedCompilation = pattern;
        break;
      }
    }

    // Check if track qualifies as 20+ min mix or 20+ track collection
    const isLongMix = durationSec >= 1200;
    const is20PlusCollection =
      track.isOfficialCollection === true ||
      (typeof track.trackCount === 'number' && track.trackCount >= 20) ||
      (typeof track.trackCount === 'string' && parseInt(track.trackCount, 10) >= 20) ||
      (Array.isArray(track.tracks) && track.tracks.length >= 20);

    if (matchedCompilation) {
      if (isLongMix || is20PlusCollection) {
        return {
          allowed: true,
          badge: '20m+ Mix'
        };
      } else {
        return {
          allowed: false,
          reason: `Blocked (Compilation < 20m: ${matchedCompilation.term})`
        };
      }
    }

    // 4. Standalone 20+ min mix / continuous set
    if (isLongMix || is20PlusCollection) {
      return {
        allowed: true,
        badge: '20m+ Mix'
      };
    }

    // 5. Official studio track
    return {
      allowed: true,
      badge: 'Studio'
    };
  }

  /**
   * Filter an array of track objects.
   *
   * @param {Array<object>} tracks
   * @returns {{ allowed: Array<object>, blocked: Array<{ track: object, reason: string }> }}
   */
  function filterAuthenticTracks(tracks) {
    if (!Array.isArray(tracks)) {
      return { allowed: [], blocked: [] };
    }

    const allowed = [];
    const blocked = [];

    for (const track of tracks) {
      if (!track || typeof track !== 'object') continue;

      const auth = isAuthenticTrack(track);

      // In-place annotations for convenience in UI/player pipelines
      track.isAllowed = auth.allowed;
      if (auth.badge) track.badge = auth.badge;
      if (auth.reason) track.blockReason = auth.reason;

      if (auth.allowed) {
        allowed.push(track);
      } else {
        blocked.push({
          track,
          reason: auth.reason || 'Blocked'
        });
      }
    }

    return { allowed, blocked };
  }

  return {
    isAuthenticTrack,
    isYouTubeShort,
    filterAuthenticTracks,
    calculateOriginalScore,
    rankSearchResults,
    OFFICIAL_LABELS,
    OFFICIAL_KEYWORDS,
    PENALTY_KEYWORDS,
    FAKE_EDIT_PATTERNS,
    COMPILATION_PATTERNS
  };
});
