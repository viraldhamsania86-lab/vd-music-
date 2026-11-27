window.AuraAPI = {
  async search(query, isLong = false) {
    let results = await this._runSearch(query, false, isLong);
    if (!results || results.length === 0) {
      results = await this._runSearch(query, true, isLong);
    }
    
    const isOriginalOnly = window.AuraSearch ? window.AuraSearch.isOriginalOnly : false;
    return this.deduplicateAndFilterTracks(results || [], isOriginalOnly);
  },

  async _runSearch(query, simple = false, isLong = false) {
    // 1. Try Official YouTube API first
    if (typeof YT_API_KEY === 'string' && YT_API_KEY && !YT_API_KEY.startsWith('YOUR_')) {
      try {
        const results = await this.searchYouTube(query, simple, isLong);
        if (results && results.length > 0) return results;
      } catch (e) {
        console.warn('YouTube API failed', e);
      }
    }

    // 2. Local/Vercel Serverless Backend API (Runs full YouTube v3 + Curated Catalog with Server-Side Auth)
    try {
      const bResp = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      if (bResp.ok) {
        const bData = await bResp.json();
        if (bData && bData.results && bData.results.length > 0) {
          return bData.results.map(r => {
            const rawId = String(r.id || '');
            const cleanVideoId = (r.videoId && r.videoId !== 'BddP6PYo2gs') 
              ? r.videoId 
              : (r.ytId || (rawId.startsWith('yt-') ? rawId.replace(/^yt-/, '') : (rawId.length === 11 ? rawId : null)));
            const validStreamUrl = (r.streamUrl && !r.streamUrl.includes('youtube.com') && !r.streamUrl.includes('youtu.be')) ? r.streamUrl : null;
            return {
              id: cleanVideoId ? `yt-${cleanVideoId}` : (rawId || `track-${Math.random().toString(36).substring(2, 7)}`),
              videoId: cleanVideoId,
              ytId: cleanVideoId,
              title: r.title,
              artist: r.artist || r.channelTitle || 'Unknown Artist',
              thumbnail: r.cover || r.thumbnail || 'assets/icon.jpg',
              duration: r.duration || 220,
              durationText: this.formatDuration(r.duration || 220),
              streamUrl: validStreamUrl,
              isOriginal: Boolean(r.isOfficial || r.isOriginal)
            };
          });
        }
      }
    } catch (e) {}

    // 3. Try Piped instances
    const isPodcast = (window.AuraState && window.AuraState.currentView === 'podcasts') || (window.AuraSearch && window.AuraSearch.activeFilterType === 'podcast');
    const workingPiped = [
      'https://api.piped.projectsegfau.lt',
      'https://pipedapi.tokhmi.xyz',
      'https://piped-api.garudalinux.org'
    ];
    for (const base of workingPiped) {
      try {
        const filter = isPodcast ? 'all' : 'music_songs';
        const url = `${base}/search?q=${encodeURIComponent(query)}&filter=${filter}`;
        const resp = await fetch(url, { signal: AbortSignal.timeout(3500) });
        if (!resp.ok) continue;
        const data = await resp.json();
        const pipedResults = this.normalizePiped(data.items || data, isLong);
        if (pipedResults && pipedResults.length > 0) return pipedResults;
      } catch (e) {
        console.warn(`Piped instance failed: ${base}`);
      }
    }

    // 4. Direct iTunes Search API as final fallback
    try {
      const itunesResults = await this.searchITunes(query);
      if (itunesResults && itunesResults.length > 0) return itunesResults;
    } catch (e) {
      console.warn('iTunes API failed', e);
    }

    return [];
  },

  async searchITunes(query) {
    try {
      const resp = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=30`);
      if (!resp.ok) return null;
      const data = await resp.json();
      if (!data.results || data.results.length === 0) return null;
      return data.results.map((item, idx) => {
        const durationSec = Math.round((item.trackTimeMillis || 200000) / 1000);
        return {
          id: `itunes-${item.trackId || idx}`,
          videoId: null,
          title: item.trackName || item.collectionName || query,
          artist: item.artistName || 'Unknown Artist',
          album: item.collectionName || 'Single',
          thumbnail: (item.artworkUrl100 || '').replace('100x100bb', '600x600bb') || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=450&auto=format&fit=crop&q=80',
          duration: durationSec,
          durationText: this.formatDuration(durationSec),
          streamUrl: item.previewUrl,
          genre: (item.primaryGenreName || 'Music').toLowerCase()
        };
      });
    } catch (e) {
      console.warn('iTunes API search failed', e);
      return null;
    }
  },

  async searchYouTube(query, simple = false, isLong = false) {
    let refinedQuery = query;
    const isPodcast = (window.AuraState && window.AuraState.currentView === 'podcasts') || (window.AuraSearch && window.AuraSearch.activeFilterType === 'podcast');
    const isOriginalOnly = window.AuraSearch ? window.AuraSearch.isOriginalOnly : false;

    if (isLong && !isPodcast) {
      refinedQuery += " best of jukebox compilation";
    }

    if (window.AuraSearch && window.AuraSearch.activeFilterType) {
      refinedQuery += " " + window.AuraSearch.activeFilterType;
    }

    if (!simple) {
      const excludeTerms = '-islamic -christian -gospel -qawwali -naat -church -jesus -allah -quran -gurbani -sikh -masjid -shorts -vlog -news';
      if (isPodcast) {
        refinedQuery = `${refinedQuery} podcast full episode ${excludeTerms}`;
      } else if (isOriginalOnly) {
        // Enforce official release search terms strictly when Original Mode is ON
        refinedQuery = `${refinedQuery} ("official video" OR "official audio" OR "official song" OR "official") -cover -slowed -reverb -status -reaction ${excludeTerms}`;
      } else {
        refinedQuery = `${refinedQuery} song OR audio OR music ${excludeTerms}`;
      }
    }

    const isPopularSearch = query.toLowerCase().includes('top') || query.toLowerCase().includes('famous');
    let orderParam = isPopularSearch ? '&order=viewCount' : '';
    if (window.AuraSearch && window.AuraSearch.sort === 'viewCount') {
       orderParam = '&order=viewCount';
    }

    const durationParam = isLong ? '&videoDuration=long' : '';
    
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=35&q=${encodeURIComponent(refinedQuery)}&type=video${orderParam}${durationParam}&key=${YT_API_KEY}`;
    
    const resp = await fetch(searchUrl);
    const data = await resp.json();

    if (!data.items) return null;

    // Fetch video durations
    const videoIds = data.items.map(item => item.id?.videoId).filter(Boolean).join(',');
    let durationMap = {};
    if (videoIds) {
      try {
        const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${videoIds}&key=${YT_API_KEY}`;
        const detailsResp = await fetch(detailsUrl);
        const detailsData = await detailsResp.json();
        if (detailsData && detailsData.items) {
          detailsData.items.forEach(item => {
            if (item.contentDetails && item.contentDetails.duration) {
              const dur = item.contentDetails.duration || '';
              const isLive = dur === 'P0D' || dur === 'PT0S';
              const secs = this.parseISO8601Duration(dur);
              durationMap[item.id] = {
                seconds: secs,
                text: isLive ? 'LIVE' : this.formatDuration(secs)
              };
            }
          });
        }
      } catch (e) {
        console.warn('Failed to fetch video durations from YouTube API', e);
      }
    }

    const filtered = data.items
      .filter(item => item.id && item.id.videoId)
      .map(item => {
        const d = durationMap[item.id.videoId] || { seconds: 210, text: '3:30', isLive: false };
        return {
          id: item.id.videoId,
          title: item.snippet.title,
          artist: item.snippet.channelTitle,
          thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
          duration: d.seconds,
          durationText: d.text,
          isLive: d.isLive
        };
      })
      .filter(item => {
        if (item.isLive) return false;

        const t = item.title.toLowerCase();
        let badTerms = ['shorts', '#shorts', 'short', 'vlog', 'trailer', 'teaser', 'promo', 'news', 'interview', 'behind the scenes', 'bts', 'reaction', 'unboxing'];
        if (window.AuraState && window.AuraState.currentView === 'podcasts') {
            badTerms = ['shorts', '#shorts', 'short', 'trailer', 'teaser', 'promo', 'song', 'music video'];
        }
        const isBadTerm = badTerms.some(term => t.includes(term));
        if (isBadTerm) return false;
        
        const minDuration = isLong ? 1200 : 90;
        return item.duration >= minDuration;
      });
    
    return filtered;
  },

  calculateOriginalScore(item) {
    if (!item) return 0;
    const title = (item.title || '').toLowerCase();
    const artist = (item.artist || '').toLowerCase();

    let score = 0;

    const badTerms = [
      'slowed', 'reverb', '8d', '3d audio', 'bass boosted', 'remix', 'mashup',
      'cover by', 'cover version', 'status', 'whatsapp status', 'ringtone',
      'pitch shifted', 'nightcore', 'full screen status', 'tiktok', 'speed up', 'lofi edit', 'reaction'
    ];
    if (badTerms.some(term => title.includes(term))) {
      score -= 100;
    }

    const officialChannels = [
      'vevo', 'official', 'records', 'music', 't-series', 'sony music', 'yrf',
      'zee music', 'speed records', 'saregama', 'tips', 'warner', 'universal',
      'eros now', 'aditya music', 'wave music', 'desi music factory', 'white hill', 'lahari music'
    ];
    if (officialChannels.some(ch => artist.includes(ch))) {
      score += 50;
    }

    if (title.includes('official video') || title.includes('official music video')) score += 40;
    else if (title.includes('official audio')) score += 35;
    else if (title.includes('official song') || title.includes('full song')) score += 25;
    else if (title.includes('official') || title.includes('lyrical')) score += 15;

    return score;
  },

  isOriginalTrack(item) {
    const score = this.calculateOriginalScore(item);
    return score > 10;
  },

  deduplicateAndFilterTracks(items, originalOnly = false) {
    if (!items || !Array.isArray(items)) return [];

    items.forEach(item => {
      const score = this.calculateOriginalScore(item);
      item.originalScore = score;
      item.isOriginal = score > 10;
    });

    // In All Tracks mode (originalOnly = false): allow all tracks and duplicate versions to display
    if (!originalOnly) {
      return items;
    }

    // In Original Only mode (originalOnly = true): strictly filter out non-originals and deduplicate duplicate re-uploads
    const seenMap = new Map();
    const result = [];

    items.forEach(item => {
      if (!item.isOriginal) {
        return; // Filter out unofficial / cover / duplicate uploads
      }

      const normalizedTitle = (item.title || '')
        .toLowerCase()
        .replace(/[\(\[\{].*?[\)\]\}]/g, '')
        .replace(/\|.*$/g, '')
        .replace(/full song|lyric video|official audio|official video|audio|video|hd/gi, '')
        .replace(/[^a-z0-9]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const key = normalizedTitle || item.id;

      if (!seenMap.has(key)) {
        seenMap.set(key, item);
        result.push(item);
      } else {
        const existing = seenMap.get(key);
        if (item.originalScore > existing.originalScore) {
          const index = result.indexOf(existing);
          if (index !== -1) {
            result[index] = item;
            seenMap.set(key, item);
          }
        }
      }
    });

    result.sort((a, b) => b.originalScore - a.originalScore);
    return result;
  },

  fetchVideoDescription(videoId) {
    if (typeof YT_API_KEY !== 'string' || !YT_API_KEY || YT_API_KEY.startsWith('YOUR_')) return '';
    try {
      const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${YT_API_KEY}`;
      return fetch(url).then(res => res.json()).then(data => {
        if (data.items && data.items.length > 0) {
          return data.items[0].snippet.description || '';
        }
        return '';
      });
    } catch (e) {
      console.warn('Failed to fetch video description', e);
    }
    return '';
  },

  parseISO8601Duration(duration) {
    if (!duration || duration === 'P0D' || duration === 'PT0S') return 0;
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 0;
    const hours = parseInt(match[1] || 0);
    const minutes = parseInt(match[2] || 0);
    const seconds = parseInt(match[3] || 0);
    return hours * 3600 + minutes * 60 + seconds;
  },

  normalizePiped(items, isLong = false) {
    const badTerms = ['shorts', '#shorts', 'short', 'vlog', 'trailer', 'teaser', 'promo', 'news', 'interview', 'behind the scenes', 'bts', 'reaction', 'unboxing'];
    return items
      .map(item => ({
        id: this.getVideoId(item.url),
        title: item.title,
        artist: item.uploaderName,
        thumbnail: item.thumbnail,
        duration: item.duration,
        durationText: this.formatDuration(item.duration)
      }))
      .filter(item => {
        const t = (item.title || '').toLowerCase();
        if (badTerms.some(term => t.includes(term))) return false;
        const minDuration = isLong ? 1200 : 90;
        return item.duration >= minDuration;
      });
  },

  getVideoId(url) {
    if (!url) return '';
    if (url.includes('v=')) return url.split('v=')[1].split('&')[0];
    return url.split('/').pop();
  },

  formatDuration(seconds) {
    if (!seconds) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
};
