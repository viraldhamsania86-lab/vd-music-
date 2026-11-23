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
    { term: '1 hour loop', regex: /\b(\d+\s*hours?\s*loop|\d+\s*hrs?\s*loop|1\s*hour\s*loop|1\s*hour\b)/i }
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
    const targetText = `${title} ${artist} ${album}`.toLowerCase();

    // Duration extraction
    const hasDuration =
      (track.durationSec !== undefined && track.durationSec !== null) ||
      (track.duration !== undefined && track.duration !== null);

    const durationSec = hasDuration
      ? Number(track.durationSec !== undefined ? track.durationSec : track.duration)
      : 0;

    // 1. Reject fake / unofficial uploads (slowed, reverb, 8d audio, etc.)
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
    filterAuthenticTracks,
    FAKE_EDIT_PATTERNS,
    COMPILATION_PATTERNS
  };
});
