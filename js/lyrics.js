/* ============================================================
   VMUSIC REAL-TIME SYNCHRONIZED LYRICS ENGINE (LRC, YAML & Auto-Sync)
   ============================================================ */

window.AuraLyrics = {
  lyricsList: [],
  currentTrackId: null,

  toggle() {
    const overlay = document.getElementById('lyrics-overlay');
    if (overlay) {
      if (overlay.classList.contains('active')) {
        this.hide();
      } else {
        this.show();
      }
    }
  },

  show() {
    const overlay = document.getElementById('lyrics-overlay');
    if (!overlay) return;
    overlay.classList.add('active');

    // Update track info in lyrics overlay header
    const track = window.AuraState.currentTrack;
    if (track) {
      const titleEl = document.querySelector('.lyrics-song-title');
      const artistEl = document.querySelector('.lyrics-song-artist');
      const artEl = document.querySelector('.lyrics-song-art');
      const bgEl = document.querySelector('.lyrics-bg');

      if (titleEl) titleEl.innerText = track.title || 'Unknown Title';
      if (artistEl) artistEl.innerText = track.artist || 'Unknown Artist';
      if (artEl) artEl.src = track.thumbnail || 'assets/icon.jpg';
      if (bgEl) bgEl.style.backgroundImage = `url(${track.thumbnail || 'assets/icon.jpg'})`;

      if (this.currentTrackId !== track.id || !this.lyricsList || this.lyricsList.length === 0) {
        this.currentTrackId = track.id;
        this.loadLyrics(track);
      }
    } else {
      const titleEl = document.querySelector('.lyrics-song-title');
      const artistEl = document.querySelector('.lyrics-song-artist');
      const artEl = document.querySelector('.lyrics-song-art');
      const bgEl = document.querySelector('.lyrics-bg');

      if (titleEl) titleEl.innerText = 'Not Playing';
      if (artistEl) artistEl.innerText = 'Select a song';
      if (artEl) artEl.src = 'assets/icon.jpg';
      if (bgEl) bgEl.style.backgroundImage = 'none';

      const container = document.querySelector('.lyrics-container');
      if (container) {
        container.innerHTML = `
          <div class="lyrics-message">
            <i class="fas fa-music"></i>
            <span>No song playing</span>
          </div>
        `;
      }
    }
  },

  hide() {
    const overlay = document.getElementById('lyrics-overlay');
    if (overlay) {
      overlay.classList.remove('active');
    }
  },

  isBestOfCompilation(track) {
    if (!track) return false;
    const title = (track.title || '').toLowerCase();
    const duration = track.duration || 0;

    const compilationTerms = [
      'best of', 'jukebox', 'compilation', 'non stop', 'non-stop',
      'hits collection', 'all songs', 'top 10 songs', 'top 20 songs',
      'mashup compilation', 'audio jukebox', 'video jukebox', 'full album', 'album jukebox'
    ];

    const hasTerm = compilationTerms.some(term => title.includes(term));
    const isLongCompilation = duration >= 600 || (window.AuraSearch && window.AuraSearch.isLongFilter);

    return hasTerm || isLongCompilation;
  },

  cleanTrackInfo(rawTitle, rawArtist) {
    if (window.VMusicLyricsService && typeof window.VMusicLyricsService.normalizeMetadata === 'function') {
      const norm = window.VMusicLyricsService.normalizeMetadata(rawTitle, rawArtist);
      return { cleanTitle: norm.title, cleanArtist: norm.artist };
    }

    let title = rawTitle || '';
    let artist = rawArtist || '';

    // 1. Remove bracketed junk: (Official Video), [Full Song], (Audio), (Lyric Video), etc.
    title = title.replace(/[\(\[\{].*?[\)\]\}]/g, '');

    // 2. Remove pipe '|' or colon ':' segments
    if (title.includes('|')) title = title.split('|')[0];
    if (title.includes(':')) title = title.split(':')[0];

    // 3. Handle "Artist - Song" or "Song - Movie/Album"
    if (title.includes(' - ')) {
      const parts = title.split(' - ');
      const p0 = parts[0].trim();
      const p1 = parts[1].trim();

      if (artist && p0.toLowerCase().includes(artist.toLowerCase())) {
        title = p1;
      } else {
        title = p0;
        if (!artist || artist === 'Unknown' || /vevo|t-series|sony|yrf|zee|saregama|tips/i.test(artist)) {
          artist = p1;
        }
      }
    }

    // 4. Remove common junk YouTube metadata words
    const junkWords = [
      /official video/gi, /official audio/gi, /official song/gi, /full song/gi, /lyric video/gi,
      /lyrical/gi, /audio/gi, /video/gi, /hd/gi, /4k/gi, /mp3/gi, /remix/gi, /reverb/gi,
      /slowed/gi, /8d/gi, /status/gi, /whatsapp/gi, /viral/gi, /trending/gi
    ];

    junkWords.forEach(regex => {
      title = title.replace(regex, '');
    });

    title = title.trim();

    if (artist) {
      artist = artist.replace(/vevo|official|channel|records|music|t-series|sony|yrf|zee|saregama|tips/gi, '').trim();
    }

    return { cleanTitle: title, cleanArtist: artist };
  },

  async loadLyrics(track) {
    const container = document.querySelector('.lyrics-container');
    if (!container) return;

    // Check for Best of / Jukebox compilation
    if (this.isBestOfCompilation(track)) {
      this.lyricsList = [];
      container.innerHTML = `
        <div class="lyrics-message" style="max-width: 550px; margin: 40px auto; text-align: center; background: rgba(255,255,255,0.03); border: 1px solid rgba(168,85,247,0.3); padding: 36px 24px; border-radius: 24px; backdrop-filter: blur(15px);">
          <i class="fas fa-compact-disc" style="font-size: 52px; color: #a855f7; margin-bottom: 16px; display: inline-block;"></i>
          <h3 style="font-family: 'Syne', sans-serif; font-size: 22px; font-weight: 800; color: #ffffff; margin: 0 0 10px 0;">Best of / Jukebox Compilation</h3>
          <p style="color: #d8b4fe; font-size: 15px; line-height: 1.6; margin: 0 0 16px 0;">
            Synced LRC lyrics are disabled for multi-song Best of compilations.
          </p>
          <div style="display: inline-block; background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.4); color: #6ee7b7; font-weight: 800; font-size: 13px; padding: 8px 18px; border-radius: 20px; letter-spacing: 0.5px;">
            ⚡ In Best of compilations we are working on it! 🚀
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="lyrics-message">
        <i class="fas fa-spinner fa-spin" style="color:#a855f7;"></i>
        <span>Fetching Real-Time Synced LRC Lyrics...</span>
      </div>
    `;

    // 1. Primary Unified Lyrics Engine (VMusicLyricsService with LRCLIB + Genius API + Serverless Fallback)
    if (window.VMusicLyricsService && typeof window.VMusicLyricsService.getLyrics === 'function') {
      try {
        const result = await window.VMusicLyricsService.getLyrics(track);
        if (result && Array.isArray(result.lines) && result.lines.length > 0) {
          this.lyricsList = result.lines.map(line => ({
            time: typeof line.startSec === 'number' ? line.startSec : (line.time || 0),
            end_time: typeof line.endSec === 'number' ? line.endSec : (line.end_time || (line.startSec || 0) + 4),
            text: line.text
          }));

          let badge = '⚡ Auto-Synced Lyrics';
          if (result.isSynced) {
            badge = '✨ Real-Time Synced LRC';
          } else if (result.source === 'genius' || result.source === 'Genius Lyrics' || (result.genius && result.genius.url)) {
            badge = '📖 Verified Genius Lyrics';
          }
          this.renderSyncedLyrics(container, badge);
          return;
        }
      } catch (err) {
        console.warn('VMusicLyricsService query error:', err);
      }
    }

    const { cleanTitle, cleanArtist } = this.cleanTrackInfo(track.title, track.artist);
    const duration = track.duration || 180;

    const directBtn = document.getElementById('lrclib-direct-btn');
    if (directBtn) {
      if (cleanTitle && cleanArtist) {
        directBtn.href = `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(cleanArtist)}`;
      } else if (cleanTitle) {
        directBtn.href = `https://lrclib.net/api/search?q=${encodeURIComponent(cleanTitle)}`;
      } else {
        directBtn.href = `https://lrclib.net`;
      }
    }

    const clientHeader = { 'Lrclib-Client': 'VMusic v3.6.0 (https://vmusicbyvd.vercel.app)' };

    try {
      // 1. Try LRCLIB API direct match with duration parameter if cleanTitle and cleanArtist are present
      if (cleanTitle && cleanArtist) {
        const roundedDur = Math.round(duration);
        const lrclibUrl = `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(cleanArtist)}&duration=${roundedDur}`;
        let resp = await fetch(lrclibUrl, { headers: clientHeader });

        // If 404 due to strict duration matching, try without duration
        if (resp.status === 404) {
          const fallbackGetUrl = `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(cleanArtist)}`;
          resp = await fetch(fallbackGetUrl, { headers: clientHeader });
        }

        if (resp.status === 429) {
          console.warn("LRCLIB Rate limit reached, using alternative sources.");
        } else if (resp.ok) {
          const data = await resp.json();
          // Check next-gen Lyricsfile YAML response from LRCLIB
          if (data && data.lyricsfile) {
            const parsedYaml = this.parseLyricsFileYAML(data.lyricsfile);
            if (parsedYaml && parsedYaml.length > 0) {
              this.lyricsList = parsedYaml;
              this.renderSyncedLyrics(container, '✨ Next-Gen .lyrics YAML Synced');
              return;
            }
          }
          if (data && data.syncedLyrics) {
            const parsed = this.parseLRC(data.syncedLyrics);
            if (parsed && parsed.length > 0) {
              this.lyricsList = parsed;
              this.renderSyncedLyrics(container, '✨ Real-Time Synced LRC');
              return;
            }
          }
          if (data && data.plainLyrics) {
            const plainLines = data.plainLyrics.split('\n').map(l => l.trim()).filter(l => l.length > 0);
            if (plainLines.length > 0) {
              this.lyricsList = this.generateAutoSyncedLines(plainLines, duration);
              this.renderSyncedLyrics(container, '⚡ LRCLIB Auto-Synced Lyrics');
              return;
            }
          }
        }
      }

      // 2. Try LRCLIB Search with Clean Song Title & Artist
      if (cleanTitle) {
        const searchQuery = cleanArtist ? `${cleanTitle} ${cleanArtist}` : cleanTitle;
        const searchUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(searchQuery)}`;
        let resp = await fetch(searchUrl, { headers: clientHeader });
        if (resp.ok) {
          const searchResults = await resp.json();
          if (Array.isArray(searchResults) && searchResults.length > 0) {
            const matchWithLyrics = searchResults.find(item => item.lyricsfile || item.syncedLyrics || item.plainLyrics);
            if (matchWithLyrics) {
              if (matchWithLyrics.lyricsfile) {
                const parsedYaml = this.parseLyricsFileYAML(matchWithLyrics.lyricsfile);
                if (parsedYaml && parsedYaml.length > 0) {
                  this.lyricsList = parsedYaml;
                  this.renderSyncedLyrics(container, '✨ Next-Gen .lyrics YAML Synced');
                  return;
                }
              }
              if (matchWithLyrics.syncedLyrics) {
                const parsed = this.parseLRC(matchWithLyrics.syncedLyrics);
                if (parsed && parsed.length > 0) {
                  this.lyricsList = parsed;
                  this.renderSyncedLyrics(container, '✨ Real-Time Synced LRC');
                  return;
                }
              }
              if (matchWithLyrics.plainLyrics) {
                const plainLines = matchWithLyrics.plainLyrics.split('\n').map(l => l.trim()).filter(l => l.length > 0);
                if (plainLines.length > 0) {
                  this.lyricsList = this.generateAutoSyncedLines(plainLines, duration);
                  this.renderSyncedLyrics(container, '⚡ LRCLIB Auto-Synced Lyrics');
                  return;
                }
              }
            }
          }
        }
      }

      // 3. Try JioSaavn Official Lyrics API
      if (cleanTitle) {
        const saavnLyrics = await this.fetchJioSaavnHindiLyrics(cleanTitle);
        if (saavnLyrics && saavnLyrics.length > 0) {
          this.lyricsList = this.generateAutoSyncedLines(saavnLyrics, duration);
          this.renderSyncedLyrics(container, '🇮🇳 Official Synced Lyrics');
          return;
        }
      }

      // 4. Try Lyrics.ovh API fallback
      if (cleanTitle) {
        const ovhArtist = cleanArtist || 'Arijit Singh';
        const ovhUrl = `https://api.lyrics.ovh/v1/${encodeURIComponent(ovhArtist)}/${encodeURIComponent(cleanTitle)}`;
        let resp = await fetch(ovhUrl);
        if (resp.ok) {
          const ovhData = await resp.json();
          if (ovhData && ovhData.lyrics) {
            const lines = ovhData.lyrics.split('\n').map(l => l.trim()).filter(l => l.length > 0);
            if (lines.length > 0) {
              this.lyricsList = this.generateAutoSyncedLines(lines, duration);
              this.renderSyncedLyrics(container, '⚡ Auto-Synced Line Lyrics');
              return;
            }
          }
        }
      }

      throw new Error('No lyrics available from services');
    } catch (e) {
      console.warn("Lyrics fetch fallback:", e);
      this.generateFallbackLyrics(track);
    }
  },

  importLocalLyricsFile(file) {
    if (!file) return;
    const container = document.querySelector('.lyrics-container');
    const reader = new FileReader();

    reader.onload = (e) => {
      const content = e.target.result;
      if (!content) return;

      // 1. Try parsing as .lyrics YAML format (from lyrics imp spec)
      if (file.name.endsWith('.lyrics') || file.name.endsWith('.yaml') || content.includes('lines:') || content.includes('version:')) {
        const parsedYaml = this.parseLyricsFileYAML(content);
        if (parsedYaml && parsedYaml.length > 0) {
          this.lyricsList = parsedYaml;
          this.renderSyncedLyrics(container, `📂 Local .lyrics (${file.name})`);
          window.AuraUI?.showToast(`Loaded ${parsedYaml.length} lines from ${file.name}`);
          return;
        }
      }

      // 2. Try parsing as standard .lrc format
      const parsedLrc = this.parseLRC(content);
      if (parsedLrc && parsedLrc.length > 0) {
        this.lyricsList = parsedLrc;
        this.renderSyncedLyrics(container, `📂 Local .lrc (${file.name})`);
        window.AuraUI?.showToast(`Loaded ${parsedLrc.length} synced lines from ${file.name}`);
        return;
      }

      // 3. Fallback to plain text multiline with auto-sync
      const plainLines = content.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      if (plainLines.length > 0) {
        const duration = window.AuraState.currentTrack?.duration || 180;
        this.lyricsList = this.generateAutoSyncedLines(plainLines, duration);
        this.renderSyncedLyrics(container, `📂 Local Text (${file.name})`);
        window.AuraUI?.showToast(`Loaded ${plainLines.length} lines from ${file.name}`);
      }
    };

    reader.readAsText(file);
  },

  parseLyricsFileYAML(yamlStr) {
    if (!yamlStr) return [];
    
    const lines = [];
    let currentLine = null;
    let inLinesSection = false;

    const rawLines = yamlStr.split('\n');

    for (let l of rawLines) {
      const trimmed = l.trim();
      if (trimmed.startsWith('lines:')) {
        inLinesSection = true;
        continue;
      }
      if (inLinesSection && (trimmed.startsWith('plain:') || trimmed.startsWith('metadata:'))) {
        inLinesSection = false;
        continue;
      }

      if (inLinesSection) {
        if (trimmed.startsWith('- text:')) {
          if (currentLine && currentLine.text) lines.push(currentLine);
          const textMatch = trimmed.match(/- text:\s*"?(.*?)"?$/);
          currentLine = {
            text: textMatch ? textMatch[1] : '',
            time: 0,
            end_time: 0
          };
        } else if (trimmed.startsWith('start_ms:') && currentLine) {
          const msMatch = trimmed.match(/start_ms:\s*(\d+)/);
          if (msMatch) currentLine.time = parseInt(msMatch[1], 10) / 1000;
        } else if (trimmed.startsWith('end_ms:') && currentLine) {
          const msMatch = trimmed.match(/end_ms:\s*(\d+)/);
          if (msMatch) currentLine.end_time = parseInt(msMatch[1], 10) / 1000;
        }
      }
    }

    if (currentLine && currentLine.text) lines.push(currentLine);

    lines.sort((a, b) => a.time - b.time);
    return lines;
  },

  async fetchJioSaavnHindiLyrics(query) {
    if (!query) return null;
    try {
      const searchUrl = `https://saavn.dev/api/search/songs?query=${encodeURIComponent(query)}`;
      const resp = await fetch(searchUrl);
      if (!resp.ok) return null;
      const data = await resp.json();
      const songs = data?.data?.results || data?.results;
      if (songs && Array.isArray(songs) && songs.length > 0) {
        const topSong = songs[0];
        if (topSong.id) {
          const lyricsUrl = `https://saavn.dev/api/songs/${topSong.id}/lyrics`;
          const lyricsResp = await fetch(lyricsUrl);
          if (lyricsResp.ok) {
            const lyricsData = await lyricsResp.json();
            const rawLyricsHtml = lyricsData?.data?.lyrics || lyricsData?.lyrics;
            if (rawLyricsHtml) {
              const text = rawLyricsHtml
                .replace(/<br\s*[\/]?>/gi, '\n')
                .replace(/<[^>]+>/g, '')
                .replace(/&quot;/g, '"')
                .replace(/&amp;/g, '&')
                .replace(/&#039;/g, "'");

              const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
              if (lines.length > 0) return lines;
            }
          }
        }
      }
    } catch (e) {
      console.warn("JioSaavn Official lyrics API fetch failed:", e);
    }
    return null;
  },

  parseLRC(lrcText) {
    if (!lrcText) return [];
    const lines = lrcText.split('\n');
    const result = [];
    const timestampRegex = /\[(\d{2,}):(\d{2})(?:\.(\d{2,3}))?\]/g;

    lines.forEach(line => {
      const matches = [...line.matchAll(timestampRegex)];
      if (matches.length > 0) {
        const text = line.replace(timestampRegex, '').trim();
        if (text) {
          matches.forEach(m => {
            const minutes = parseInt(m[1], 10);
            const seconds = parseInt(m[2], 10);
            const ms = m[3] ? parseFloat('0.' + m[3]) : 0;
            const time = minutes * 60 + seconds + ms;
            result.push({ time, text });
          });
        }
      }
    });

    result.sort((a, b) => a.time - b.time);
    return result;
  },

  generateAutoSyncedLines(plainLines, durationSeconds) {
    const totalLines = plainLines.length;
    if (totalLines === 0) return [];

    const duration = durationSeconds > 30 ? durationSeconds : 180;
    const startOffset = Math.min(10, duration * 0.05);
    const endOffset = Math.max(duration - 10, duration * 0.95);
    const availableTime = endOffset - startOffset;

    return plainLines.map((text, i) => {
      const time = startOffset + (i / totalLines) * availableTime;
      return { time: parseFloat(time.toFixed(2)), text };
    });
  },

  renderSyncedLyrics(container, modeTag = 'Synced Lyrics') {
    if (!container) return;
    this.currentActiveIdx = -1;
    let html = `
      <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; color: #6ee7b7; text-align: center; margin-bottom: 20px; opacity: 0.8;">
        ${modeTag} · Tap line to seek
      </div>
    `;

    html += this.lyricsList.map((line, idx) => `
      <div class="lyric-line" id="lyric-line-${idx}" onclick="window.AuraLyrics.seekToLine(${idx})">
        ${this.escHtml(line.text)}
      </div>
    `).join('');

    container.innerHTML = html;
  },

  generateFallbackLyrics(track) {
    const container = document.querySelector('.lyrics-container');
    if (!container) return;

    const title = track.title || 'Unknown Track';
    const artist = track.artist || 'VMusic';
    const duration = track.duration || 180;

    const fallbackLines = [
      `🎵 Listening to "${title}"`,
      `Artist: ${artist}`,
      "✨ Feel the rhythm and acoustic flow",
      "🔊 Music brings warmth to the soul",
      "⚡ Pure high-fidelity audio streaming",
      "🌈 Experience the sound revolution",
      "💫 Let the music inspire your day",
      "🎵 VMusic Premium Sound Experience",
      "🌸 Creating moments with every note",
      "✨ Enjoy the vibe ✨"
    ];

    this.lyricsList = this.generateAutoSyncedLines(fallbackLines, duration);
    this.renderSyncedLyrics(container, '🎵 Ambient Synced Music');
  },

  updateTime(seconds) {
    if (!this.lyricsList || this.lyricsList.length === 0) return;

    let activeIdx = -1;
    for (let i = 0; i < this.lyricsList.length; i++) {
      if (seconds >= this.lyricsList[i].time) {
        activeIdx = i;
      } else {
        break;
      }
    }

    if (activeIdx > -1 && this.currentActiveIdx !== activeIdx) {
      this.currentActiveIdx = activeIdx;
      const lines = document.querySelectorAll('.lyric-line');
      lines.forEach((el, idx) => {
        const isCurrent = idx === activeIdx;
        const isPast = idx < activeIdx;

        el.classList.toggle('active', isCurrent);
        el.classList.toggle('past', isPast);
        
        if (isCurrent) {
          const body = document.querySelector('.lyrics-body');
          if (body) {
            const elTop = el.offsetTop;
            const bodyHeight = body.clientHeight;
            body.scrollTo({
              top: elTop - bodyHeight / 2 + el.clientHeight / 2,
              behavior: 'smooth'
            });
          }
        }
      });
    }
  },

  seekToLine(idx) {
    const line = this.lyricsList[idx];
    if (line) {
      if (window.AuraState.player && typeof window.AuraState.player.seekTo === 'function') {
        try { window.AuraState.player.seekTo(line.time, true); } catch(e) {}
      } else if (window.AuraPlayer && window.AuraPlayer.html5Audio) {
        try { window.AuraPlayer.html5Audio.currentTime = line.time; } catch(e) {}
      }
      this.updateTime(line.time);
      window.AuraUI?.showToast(`Jumped to: ${window.AuraAPI.formatDuration(line.time)}`);
    }
  },

  escHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
};
