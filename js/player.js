window.AuraPlayer = {
  getYtVideoId(track) {
    if (!track) return null;
    // 1. Explicit videoId string (reject fallback default placeholder)
    if (track.videoId && typeof track.videoId === 'string' && track.videoId !== 'BddP6PYo2gs' && track.videoId.length === 11) {
      return track.videoId;
    }
    // 2. ytId property (common in curated catalog)
    if (track.ytId && typeof track.ytId === 'string' && track.ytId.length === 11) {
      return track.ytId;
    }
    // 3. Clean 'yt-' prefix from track.id
    if (typeof track.id === 'string') {
      if (track.id.startsWith('yt-')) {
        const idWithoutPrefix = track.id.slice(3);
        if (idWithoutPrefix.length === 11) return idWithoutPrefix;
      }
      if (track.id.length === 11 && !track.id.startsWith('itunes-')) {
        return track.id;
      }
    }
    // 4. Any other non-itunes videoId property
    if (track.videoId && typeof track.videoId === 'string' && !track.videoId.startsWith('itunes-')) {
      const clean = track.videoId.replace(/^yt-/, '');
      if (clean.length === 11) return clean;
    }
    return null;
  },

  isDirectAudio(track) {
    if (!track) return false;
    if (track.isLocalFile || track.audioBlob) return true;
    if (window.AuraOffline && window.AuraOffline.isOfflineMode) return true;
    if (!navigator.onLine) return true;

    // If online and track has a valid YouTube ID, prefer official YouTube playback
    if (this.getYtVideoId(track)) return false;

    const url = track.audioUrl || track.url || track.streamUrl;
    if (url && typeof url === 'string') {
      // Must NOT be a youtube watch/embed URL
      if (url.includes('youtube.com') || url.includes('youtu.be')) return false;
      // Recognized audio files or stream proxies
      if (/\.(mp3|ogg|m4a|wav|aac|flac)($|\?)/i.test(url) ||
          url.includes('actions.google.com') ||
          url.includes('audio-ssl.itunes.apple.com') ||
          url.includes('/api/stream')) {
        return true;
      }
    }
    return false;
  },

  init() {
    this.targetVolume = 80;
    this.playSequence = 0;

    const createPlayer = () => {
      if (window.AuraState.player && window.AuraState.ytReady) return;
      const playerEl = document.getElementById('yt-player');
      if (!playerEl) return;

      try {
        window.AuraState.player = new YT.Player('yt-player', {
          height: '1',
          width: '1',
          playerVars: {
            'autoplay': 0,
            'controls': 0,
            'disablekb': 1,
            'modestbranding': 1,
            'rel': 0,
            'playsinline': 1,
            'enablejsapi': 1,
            'origin': (window.location && window.location.origin) ? window.location.origin : undefined
          },
          events: {
            'onReady': this.onReady.bind(this),
            'onStateChange': this.onStateChange.bind(this),
            'onError': this.onError.bind(this)
          }
        });
      } catch (err) {
        console.warn('YT.Player instantiation error:', err);
      }
    };

    if (typeof YT !== 'undefined' && YT.Player) {
      createPlayer();
    } else {
      const prevOnReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevOnReady === 'function') prevOnReady();
        createPlayer();
      };

      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = "https://www.youtube.com/iframe_api";
        const firstScriptTag = document.getElementsByTagName('script')[0];
        if (firstScriptTag && firstScriptTag.parentNode) {
          firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
        } else {
          document.head.appendChild(tag);
        }
      }
    }

    // Setup interactive progress scrubber
    this.setupScrubber();
  },

  onReady(event) {
    window.AuraState.ytReady = true;
    const volSlider = document.getElementById('vol-slider');
    this.targetVolume = volSlider ? parseInt(volSlider.value) : 80;
    event.target.setVolume(this.targetVolume);
  },

  onStateChange(event) {
    if (event.data === YT.PlayerState.PLAYING) {
      window.AuraState.isPlaying = true;
      window.AuraUI.updatePlayBtn(true);
      this.startTimer();
      
      if (this.isFadingIn) {
        this.isFadingIn = false;
        const target = this.targetVolume !== undefined ? this.targetVolume : 80;
        this.fadeVolume(0, target, 600);
      } else {
        const target = this.targetVolume !== undefined ? this.targetVolume : 80;
        try {
          window.AuraState.player.setVolume(target);
        } catch (e) {}
      }

      if (this.shouldSeekTo > 0) {
        const seekTime = this.shouldSeekTo;
        this.shouldSeekTo = 0; // Prevent seeking again on resume
        try {
          window.AuraState.player.seekTo(seekTime);
        } catch(e) {}
      }
    } else if (event.data === YT.PlayerState.PAUSED) {
      window.AuraState.isPlaying = false;
      window.AuraUI.updatePlayBtn(false);
      clearInterval(window.AuraState.progressTimer);
    } else if (event.data === YT.PlayerState.ENDED) {
      window.AuraState.isPlaying = false;
      this.handleTrackEnd();
    }
  },

  onError(event) {
    console.error('YT Player Error:', event.data);
    window.AuraState.errorCount = (window.AuraState.errorCount || 0) + 1;

    // Check if the current track has a direct audio fallback
    const track = window.AuraState.currentTrack;
    if (track && track.streamUrl && !track.streamUrl.includes('youtube.com') && !track.streamUrl.includes('youtu.be')) {
      console.log('Attempting audio stream fallback on YT error...');
      this.playOfflineTrack(track);
      return;
    }

    if (window.AuraState.errorCount > 2) {
      window.AuraUI.showToast("This video cannot be played. Tap another song.");
      window.AuraState.errorCount = 0;
      return;
    }

    // Do NOT automatically skip to another song and surprise the user!
    window.AuraUI.showToast("Playback restricted for this video. Please select another song.");
  },

  async playOfflineTrack(track) {
    if (!this.html5Audio) {
      this.html5Audio = new Audio();
      this.html5Audio.addEventListener('ended', () => this.handleTrackEnd());
      this.html5Audio.addEventListener('timeupdate', () => this.startTimer());
    }

    if (window.AuraState.player && typeof window.AuraState.player.pauseVideo === 'function') {
      try { window.AuraState.player.pauseVideo(); } catch(e) {}
    }

    let audioSrc = track.audioUrl || track.url || track.streamUrl;
    if (track.audioBlob) {
      audioSrc = URL.createObjectURL(track.audioBlob);
    } else if (window.AuraOffline) {
      const dbSong = await window.AuraOffline.getSong(track.id);
      if (dbSong && dbSong.audioBlob) {
        audioSrc = URL.createObjectURL(dbSong.audioBlob);
      }
    }

    if (audioSrc && typeof audioSrc === 'string' && !audioSrc.includes('youtube.com') && !audioSrc.includes('youtu.be')) {
      try {
        this.isOfflinePlaying = true;
        this.html5Audio.src = audioSrc;
        this.html5Audio.volume = (this.targetVolume || 80) / 100;
        await this.html5Audio.play();
        window.AuraState.isPlaying = true;
        window.AuraState.currentTrack = track;
        window.AuraUI.updatePlayBtn(true);
        window.AuraUI.updatePlayerUI(track);
        window.AuraUI.refreshRows();
        document.title = `${track.title} - VMusic`;
        this.startTimer();

        // Trigger lyrics load for playing track
        if (window.AuraLyrics && typeof window.AuraLyrics.loadLyrics === 'function') {
          window.AuraLyrics.currentTrackId = track.id;
          window.AuraLyrics.loadLyrics(track);
        }
        return true;
      } catch (err) {
        console.warn('HTML5 audio play failed:', err);
      }
    }
    return false;
  },

  async play(track) {
    if (!track) {
      console.error('Invalid track data', track);
      return;
    }

    // Stop existing HTML5 audio if playing
    if (this.html5Audio && this.isOfflinePlaying) {
      try { this.html5Audio.pause(); } catch(e) {}
      this.isOfflinePlaying = false;
    }

    // 1. Check if track should play via Offline/Direct HTML5 Audio Engine
    if (this.isDirectAudio(track)) {
      const played = await this.playOfflineTrack(track);
      if (played) return;
    }

    // 2. Resolve clean 11-char YouTube Video ID
    const cleanYtId = this.getYtVideoId(track);

    if (!cleanYtId) {
      // If no valid YouTube ID found, attempt offline/stream playback
      const played = await this.playOfflineTrack(track);
      if (played) return;
      window.AuraUI.showToast("Unplayable song format.");
      return;
    }

    // Ensure player is initialized
    if (!window.AuraState.player && typeof YT !== 'undefined' && YT.Player) {
      this.init();
    }

    if (!window.AuraState.ytReady || !window.AuraState.player || typeof window.AuraState.player.loadVideoById !== 'function') {
      if (!this._retrying) {
        this._retrying = true;
        setTimeout(() => {
          this._retrying = false;
          this.play(track);
        }, 350);
        return;
      }
    }

    this.playSequence = (this.playSequence || 0) + 1;
    window.AuraState.errorCount = 0;

    try {
      if (window.AuraState.resumePlayback && window.AuraState.currentTrack && window.AuraState.ytReady) {
        try {
          const time = window.AuraState.player.getCurrentTime();
          const duration = window.AuraState.player.getDuration() || 0;
          if (time > 3 && duration > 0 && time < duration - 3) {
            window.AuraState.savedPositions[window.AuraState.currentTrack.id] = time;
          } else if (duration > 0 && time >= duration - 3) {
            delete window.AuraState.savedPositions[window.AuraState.currentTrack.id];
          }
          window.AuraState.save();
        } catch(e) {}
      }

      this.shouldSeekTo = 0;
      if (window.AuraState.resumePlayback && track && window.AuraState.savedPositions[track.id]) {
        this.shouldSeekTo = window.AuraState.savedPositions[track.id];
      }

      window.AuraState.currentTrack = track;

      if (this.fadeInterval) {
        clearInterval(this.fadeInterval);
        this.fadeInterval = null;
      }

      try {
        window.AuraState.player.setVolume(0);
      } catch(e) {}
      this.isFadingIn = true;

      // Pass the clean 11-character YouTube ID!
      window.AuraState.player.loadVideoById(cleanYtId);

      window.AuraUI.updatePlayerUI(track);
      window.AuraUI.refreshRows();
      document.title = `${track.title} - VMusic`;

      // Update lyrics automatically for newly playing song
      if (window.AuraLyrics && typeof window.AuraLyrics.loadLyrics === 'function') {
        window.AuraLyrics.currentTrackId = track.id;
        window.AuraLyrics.loadLyrics(track);
      }
    } catch (e) {
      console.error('Play error', e);
      this.playOfflineTrack(track);
    }
  },

  playFromQueue(index) {
    if (index < 0 || index >= window.AuraState.queue.length) return;
    window.AuraState.queueIndex = index;
    this.play(window.AuraState.queue[index]);
    window.AuraQueue.updateUI();
  },

  toggle() {
    if (!window.AuraState.currentTrack) return;
    if (this.isOfflinePlaying && this.html5Audio) {
      if (this.html5Audio.paused) {
        this.html5Audio.play();
        window.AuraState.isPlaying = true;
        window.AuraUI.updatePlayBtn(true);
      } else {
        this.html5Audio.pause();
        window.AuraState.isPlaying = false;
        window.AuraUI.updatePlayBtn(false);
      }
      return;
    }

    if (!window.AuraState.ytReady) return;
    try {
      if (window.AuraState.isPlaying) {
        window.AuraState.player.pauseVideo();
      } else {
        window.AuraState.player.playVideo();
      }
    } catch (e) {}
  },

  prev() {
    try {
      if (window.AuraState.player.getCurrentTime() > 3) {
        window.AuraState.player.seekTo(0);
        return;
      }
    } catch (e) {}

    let prevIndex = window.AuraState.queueIndex - 1;
    if (prevIndex < 0) {
      if (window.AuraState.repeatMode === 1) prevIndex = window.AuraState.queue.length - 1;
      else return;
    }
    this.playFromQueue(prevIndex);
  },

  next() {
    let nextIndex = window.AuraState.queueIndex + 1;
    if (window.AuraState.isShuffle) {
      nextIndex = Math.floor(Math.random() * window.AuraState.queue.length);
    }
    
    if (nextIndex >= window.AuraState.queue.length) {
      if (window.AuraState.repeatMode === 1) nextIndex = 0;
      else return;
    }
    this.playFromQueue(nextIndex);
  },

  async suggestBestSongs(artistName = null) {
    const artist = artistName || (window.AuraState.currentTrack ? window.AuraState.currentTrack.artist : null);
    if (!artist) {
      window.AuraUI.showToast("No artist info available!");
      return;
    }
    window.AuraUI.showToast(`Finding top songs by ${artist}...`);
    
    try {
      const results = await window.AuraAPI.search(`${artist} top songs`, false);
      if (results && results.length > 0) {
        // Take top 10
        const top10 = results.slice(0, 10);
        // Replace queue
        window.AuraState.queue = top10;
        window.AuraState.queueIndex = 0;
        this.play(top10[0]);
        window.AuraQueue.updateUI();
        window.AuraUI.showToast(`Playing Top 10 by ${artist}`);
      } else {
        window.AuraUI.showToast(`Could not find top songs by ${artist}`);
      }
    } catch (e) {
      console.error("suggestBestSongs error:", e);
      window.AuraUI.showToast("Error finding songs!");
    }
  },

  search(q) {
    if (window.AuraSearch && window.AuraSearch.quick) {
      window.AuraSearch.quick(q, true);
    }
  },

  setupScrubber() {
    this.isDragging = false;
    // We wait for DOMContentLoaded or just grab it since this is called on DOMContentLoaded
    const track = document.getElementById('progress-track');
    if (!track) return;
    
    const hoverFill = document.getElementById('progress-hover-fill');
    const tooltip = document.getElementById('progress-tooltip');
    
    const updatePreview = (e) => {
      if (!window.AuraState.ytReady || !window.AuraState.currentTrack) return;
      const rect = track.getBoundingClientRect();
      let percent = (e.clientX - rect.left) / rect.width;
      percent = Math.max(0, Math.min(1, percent));
      
      const duration = window.AuraState.player.getDuration();
      if (!duration) return;

      const previewTime = duration * percent;
      
      if (hoverFill) hoverFill.style.width = `${percent * 100}%`;
      if (tooltip) {
        tooltip.textContent = window.AuraAPI.formatDuration(previewTime);
        tooltip.style.left = `${percent * 100}%`;
      }

      if (this.isDragging) {
        const fill = document.getElementById('progress-fill');
        if (fill) fill.style.width = `${percent * 100}%`;
        const curTime = document.getElementById('cur-time');
        if (curTime) curTime.textContent = window.AuraAPI.formatDuration(previewTime);
      }
    };

    const commitSeek = (e) => {
      if (!window.AuraState.ytReady || !window.AuraState.currentTrack) return;
      const rect = track.getBoundingClientRect();
      let percent = (e.clientX - rect.left) / rect.width;
      percent = Math.max(0, Math.min(1, percent));
      
      const duration = window.AuraState.player.getDuration();
      if (duration) {
        try {
          window.AuraState.player.seekTo(duration * percent, true);
        } catch(e) {}
        const fill = document.getElementById('progress-fill');
        if (fill) fill.style.width = `${percent * 100}%`;
        const curTime = document.getElementById('cur-time');
        if (curTime) curTime.textContent = window.AuraAPI.formatDuration(duration * percent);
      }
    };

    track.addEventListener('mousemove', updatePreview);
    
    track.addEventListener('mouseenter', () => {
      if (!window.AuraState.currentTrack) return;
      if (hoverFill) hoverFill.style.opacity = '1';
      if (tooltip) tooltip.style.opacity = '1';
    });

    track.addEventListener('mouseleave', () => {
      if (!this.isDragging) {
        if (hoverFill) hoverFill.style.opacity = '0';
        if (tooltip) tooltip.style.opacity = '0';
      }
    });

    track.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      track.classList.add('dragging');
      updatePreview(e);
    });

    window.addEventListener('mousemove', (e) => {
      if (this.isDragging) updatePreview(e);
    });

    window.addEventListener('mouseup', (e) => {
      if (this.isDragging) {
        this.isDragging = false;
        track.classList.remove('dragging');
        commitSeek(e);
        // Hide tooltip if mouse released outside track
        const rect = track.getBoundingClientRect();
        if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
          if (hoverFill) hoverFill.style.opacity = '0';
          if (tooltip) tooltip.style.opacity = '0';
        }
      }
    });
  },

  setVolume(v) {
    if (this.fadeInterval) {
      clearInterval(this.fadeInterval);
      this.fadeInterval = null;
    }
    this.targetVolume = parseInt(v);
    if (this.html5Audio) {
      this.html5Audio.volume = Math.max(0, Math.min(1, this.targetVolume / 100));
    }
    if (window.AuraState.ytReady) {
      try { window.AuraState.player.setVolume(this.targetVolume); } catch(e) {}
    }
  },

  fadeVolume(start, end, duration, callback) {
    if (!window.AuraState.ytReady || !window.AuraState.player) {
      if (callback) callback();
      return;
    }

    if (this.fadeInterval) {
      clearInterval(this.fadeInterval);
      this.fadeInterval = null;
    }

    const steps = 15;
    const intervalTime = duration / steps;
    const stepAmount = (end - start) / steps;
    let currentVolume = start;
    let currentStep = 0;

    this.fadeInterval = setInterval(() => {
      currentStep++;
      currentVolume += stepAmount;
      const vol = Math.max(0, Math.min(100, Math.round(currentVolume)));
      try {
        window.AuraState.player.setVolume(vol);
      } catch (e) {}

      if (currentStep >= steps) {
        clearInterval(this.fadeInterval);
        this.fadeInterval = null;
        try {
          window.AuraState.player.setVolume(end);
        } catch (e) {}
        if (callback) callback();
      }
    }, intervalTime);
  },

  toggleMute() {
    if (!window.AuraState.ytReady) return;
    window.AuraState.isMuted = !window.AuraState.isMuted;
    if (window.AuraState.isMuted) window.AuraState.player.mute();
    else window.AuraState.player.unMute();
  },

  toggleShuffle() {
    window.AuraState.isShuffle = !window.AuraState.isShuffle;
    window.AuraUI.showToast(window.AuraState.isShuffle ? 'Shuffle On' : 'Shuffle Off');
    document.querySelector('.btn-shuffle').classList.toggle('active', window.AuraState.isShuffle);
  },

  toggleRepeat() {
    window.AuraState.repeatMode = (window.AuraState.repeatMode + 1) % 3;
    const labels = ['Repeat Off', 'Repeat All', 'Repeat One'];
    window.AuraUI.showToast(labels[window.AuraState.repeatMode]);
    
    document.querySelectorAll('.btn-repeat').forEach(btn => {
      btn.classList.toggle('active', window.AuraState.repeatMode > 0);
      
      let svg = btn.querySelector('.repeat-circle');
      if (!svg) {
        btn.style.position = 'relative';
        svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'repeat-circle');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.style.cssText = 'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-90deg);width:150%;height:150%;pointer-events:none;';
        
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', '12');
        circle.setAttribute('cy', '12');
        circle.setAttribute('r', '10');
        circle.style.cssText = 'fill:none;stroke:var(--accent);stroke-width:2;stroke-dasharray:63;stroke-dashoffset:63;';
        svg.appendChild(circle);
        btn.appendChild(svg);
      }
      
      const circle = svg.querySelector('circle');
      const icon = btn.querySelector('i');
      
      // Reset animations
      circle.style.transition = 'none';
      circle.style.strokeDashoffset = '63';
      circle.style.opacity = '1';
      icon.style.transition = 'none';
      icon.style.transform = 'rotate(0deg)';
      
      // Trigger reflow
      void btn.offsetWidth;
      
      // Start animations
      circle.style.transition = 'stroke-dashoffset 0.4s ease-out, opacity 0.4s ease 0.2s';
      circle.style.strokeDashoffset = '0';
      circle.style.opacity = '0';
      
      icon.style.transition = 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
      icon.style.transform = 'rotate(360deg)';
    });
  },

  download() {
    if (!window.AuraState.currentTrack) return;
    const track = window.AuraState.currentTrack;
    this.showDownloadOverlay(track.title || 'song');
    this.openDownload(track.id, track.title || 'song');
  },

  async openDownload(videoId, title) {
    const apiKey = (typeof RAPID_API_KEY === 'string' && RAPID_API_KEY && !RAPID_API_KEY.startsWith('YOUR_')) ? RAPID_API_KEY : null;
    const ytUrl = `https://www.youtube.com/watch?v=${videoId}`;

    if (apiKey) {
      try {
        const p1 = fetch(`https://youtube-mp36.p.rapidapi.com/dl?id=${videoId}`, {
          method: 'GET',
          headers: { 'x-rapidapi-key': apiKey, 'x-rapidapi-host': 'youtube-mp36.p.rapidapi.com' }
        }).then(res => res.json()).then(data => {
          if (data && data.status === 'ok' && data.link) return data.link;
          throw new Error('fail');
        });

        const p2 = fetch(`https://ytstream-download-youtube-videos.p.rapidapi.com/dl?id=${videoId}`, {
          method: 'GET',
          headers: { 'x-rapidapi-key': apiKey, 'x-rapidapi-host': 'ytstream-download-youtube-videos.p.rapidapi.com' }
        }).then(res => res.json()).then(data => {
          if (data && data.adaptiveFormats) {
            const format = data.adaptiveFormats.find(f => f.mimeType && f.mimeType.startsWith('audio/'));
            if (format && format.url) return format.url;
          }
          throw new Error('fail');
        });

        const p3 = fetch(`https://youtube-mp3-downloader2.p.rapidapi.com/ytmp3/ytmp3/?url=${encodeURIComponent(ytUrl)}`, {
          method: 'GET',
          headers: { 'x-rapidapi-key': apiKey, 'x-rapidapi-host': 'youtube-mp3-downloader2.p.rapidapi.com' }
        }).then(res => res.json()).then(data => {
          if (data && data.dlink) return data.dlink;
          throw new Error('fail');
        });

        // Use the fastest responding valid API link
        const url = await Promise.any([p1, p2, p3]);
        return this._triggerFileDownload(url, title);
      } catch (e) {
        console.warn('All fast APIs failed, using fallback.', e);
      }
    }

    // --- Fallback: Open a web-based downloader ---
    window.AuraUI.showToast(`Using fallback downloader...`);
    setTimeout(() => {
      window.open(`https://www.y2mate.com/youtube-mp3/${videoId}`, '_blank');
    }, 500);
  },

  _triggerFileDownload(url, title) {
    const overlay = document.getElementById('download-overlay');
    if (overlay) overlay.classList.add('success');
    this._updateDlStatus('Download ready!');

    const arrowWrap = document.querySelector('.dl-arrow-wrap');
    if (arrowWrap) {
      const arrowSvg = arrowWrap.querySelector('.dl-arrow-icon');
      if (arrowSvg) arrowSvg.innerHTML = '<polyline points="4 12 9 17 20 6"/>';
    }

    this.spawnConfetti(35);
    this._updateDlStatus('>> DOWNLOAD COMPLETE <<');

    window.AuraUI.showToast(`Download starting: ${title}`);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title}.mp3`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => document.body.removeChild(a), 1000);

    setTimeout(() => this.hideDownloadOverlay(), 3500);
  },

  _updateDlStatus(text) {
    const el = document.getElementById('dl-status');
    if (!el) return;
    el.textContent = '';
    let i = 0;
    const type = () => {
      if (i < text.length) {
        el.textContent += text[i];
        i++;
        setTimeout(type, 30 + Math.random() * 40);
      }
    };
    type();
  },

  showDownloadOverlay(songName) {
    const overlay = document.getElementById('download-overlay');
    if (!overlay) return;
    const nameEl = document.getElementById('dl-song-name');
    const confettiContainer = document.getElementById('dl-confetti');
    const statusEl = document.getElementById('dl-status');

    overlay.classList.remove('success');
    if (confettiContainer) confettiContainer.innerHTML = '';
    if (nameEl) {
      nameEl.textContent = songName;
      nameEl.setAttribute('data-text', songName);
    }
    if (statusEl) statusEl.textContent = '';

    overlay.querySelectorAll('.dl-hex-data').forEach(el => el.remove());

    const arrowWrap = overlay.querySelector('.dl-arrow-wrap');
    if (arrowWrap) {
      const circle = arrowWrap.querySelector('.dl-circle');
      const ringFill = arrowWrap.querySelector('.ring-fill');
      const arrowSvg = arrowWrap.querySelector('.dl-arrow-icon');

      if (arrowSvg) arrowSvg.innerHTML = '<path d="M12 3v13M12 16l-5-5M12 16l5-5"/><line x1="5" y1="21" x2="19" y2="21"/>';
      if (ringFill) { ringFill.style.animation = 'none'; ringFill.offsetHeight; ringFill.style.animation = ''; }
      if (circle) { circle.style.animation = 'none'; circle.offsetHeight; circle.style.animation = ''; }
    }

    if (nameEl) { nameEl.style.animation = 'none'; nameEl.offsetHeight; nameEl.style.animation = ''; }
    if (statusEl) { statusEl.style.animation = 'none'; statusEl.style.animation = ''; }

    overlay.classList.add('active');
    this._updateDlStatus('INITIALIZING DOWNLOAD...');
    this.createSparkles(overlay);

    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        const ripple = document.createElement('div');
        ripple.className = 'dl-ripple';
        overlay.appendChild(ripple);
        setTimeout(() => ripple.remove(), 1400);
      }, i * 400);
    }

    this.spawnConfetti(20);
    setTimeout(() => this.spawnConfetti(15), 500);
    setTimeout(() => this.spawnConfetti(15), 1000);

    this.spawnHexStreams(overlay);

    this._confettiInterval = setInterval(() => {
      if (overlay.classList.contains('active')) this.spawnConfetti(4);
    }, 1800);

    this._hexInterval = setInterval(() => {
      if (overlay.classList.contains('active')) this.spawnHexStreams(overlay);
    }, 6000);
  },

  hideDownloadOverlay() {
    const overlay = document.getElementById('download-overlay');
    if (!overlay) return;
    overlay.classList.remove('active');

    if (this._confettiInterval) { clearInterval(this._confettiInterval); this._confettiInterval = null; }
    if (this._hexInterval) { clearInterval(this._hexInterval); this._hexInterval = null; }

    setTimeout(() => {
      overlay.classList.remove('success');
      const confettiContainer = document.getElementById('dl-confetti');
      if (confettiContainer) confettiContainer.innerHTML = '';
      overlay.querySelectorAll('.dl-hex-data').forEach(el => el.remove());
    }, 400);
  },

  spawnConfetti(count) {
    const container = document.getElementById('dl-confetti');
    if (!container) return;

    const cyberColors = ['#00ffc8', '#00c8ff', '#ff0064', '#00ff64', '#c084fc', '#00ffc8'];
    const binaryChars = ['0', '1', '0', '1', '01', '10', '>>',  '<<', '//', '{}', '0x'];
    const types = ['data-bit', 'glitch-block', 'cyber-line', 'data-bit', 'data-bit'];

    for (let i = 0; i < count; i++) {
      const confetti = document.createElement('div');
      const type = types[Math.floor(Math.random() * types.length)];
      const color = cyberColors[Math.floor(Math.random() * cyberColors.length)];
      const left = Math.random() * 100;
      const duration = 2.5 + Math.random() * 3;
      const delay = Math.random() * 1;

      confetti.className = `dl-confetti ${type}`;

      if (type === 'data-bit') {
        confetti.textContent = binaryChars[Math.floor(Math.random() * binaryChars.length)];
        confetti.style.cssText = `left: ${left}%; color: ${color}; text-shadow: 0 0 6px ${color}; font-size: ${10 + Math.random() * 6}px; animation-duration: ${duration}s; animation-delay: ${delay}s;`;
      } else if (type === 'glitch-block') {
        const w = 4 + Math.random() * 20;
        const h = 2 + Math.random() * 4;
        confetti.style.cssText = `left: ${left}%; width: ${w}px; height: ${h}px; background: ${color}; color: ${color}; animation-duration: ${duration}s; animation-delay: ${delay}s; opacity: 0;`;
      } else {
        const h = 15 + Math.random() * 35;
        confetti.style.cssText = `left: ${left}%; height: ${h}px; background: ${color}; color: ${color}; animation-duration: ${duration}s; animation-delay: ${delay}s; opacity: 0;`;
      }

      container.appendChild(confetti);
      setTimeout(() => confetti.remove(), (duration + delay) * 1000 + 100);
    }
  },

  spawnHexStreams(overlay) {
    const hexStrings = [
      '0xF4 A7 3C E2 91 D8',
      '0xFF 00 C8 >> PIPE',
      'SYS::AUDIO_EXTRACT',
      '>>> STREAM_BUFFER',
      '0x00 FF C8 00 64 FF',
      'PKT_SIZE: 4096',
      'CODEC: MP3_LAME',
      'BIT_RATE: 320kbps',
    ];

    for (let i = 0; i < 3; i++) {
      const hex = document.createElement('div');
      hex.className = 'dl-hex-data';
      hex.textContent = hexStrings[Math.floor(Math.random() * hexStrings.length)];
      hex.style.top = `${15 + Math.random() * 70}%`;
      hex.style.animationDuration = `${5 + Math.random() * 4}s`;
      hex.style.animationDelay = `${i * 1.5}s`;
      overlay.appendChild(hex);
      setTimeout(() => hex.remove(), 10000);
    }
  },

  createSparkles(overlay) {
    const sparkleCount = 16;
    const cyberColors = ['#00ffc8', '#00c8ff', '#ff0064', '#00ff64'];
    for (let i = 0; i < sparkleCount; i++) {
      const sparkle = document.createElement('div');
      sparkle.className = 'dl-sparkle';

      const angle = (i / sparkleCount) * 360;
      const distance = 50 + Math.random() * 50;
      const tx = Math.cos(angle * Math.PI / 180) * distance;
      const ty = Math.sin(angle * Math.PI / 180) * distance;

      const color = cyberColors[Math.floor(Math.random() * cyberColors.length)];
      sparkle.style.setProperty('--sparkle-translate', `translate(${tx}px, ${ty}px)`);
      sparkle.style.animationDelay = `${i * 0.04}s`;
      sparkle.style.width = `${2 + Math.random() * 4}px`;
      sparkle.style.height = sparkle.style.width;
      sparkle.style.background = color;
      sparkle.style.color = color;

      overlay.appendChild(sparkle);
      setTimeout(() => sparkle.remove(), 1000);
    }
  },

  startTimer() {
    clearInterval(window.AuraState.progressTimer);
    window.AuraState.progressTimer = setInterval(() => this.updateProgress(), 500);
  },

  updateProgress() {
    try {
      let current = 0;
      let duration = 0;

      if (this.isOfflinePlaying && this.html5Audio) {
        current = this.html5Audio.currentTime || 0;
        duration = this.html5Audio.duration || 0;
      } else if (window.AuraState.player && typeof window.AuraState.player.getCurrentTime === 'function') {
        current = window.AuraState.player.getCurrentTime() || 0;
        duration = window.AuraState.player.getDuration() || 0;
      }

      if (duration > 0) {
        const percent = (current / duration) * 100;
        
        const fill = document.getElementById('progress-fill');
        if (fill) fill.style.width = percent + '%';
        const fullFill = document.getElementById('full-progress-fill');
        if (fullFill) fullFill.style.width = percent + '%';

        const curTime = document.getElementById('cur-time');
        if (curTime) curTime.innerText = this.formatTime(current);
        const fullCurTime = document.getElementById('full-cur-time');
        if (fullCurTime) fullCurTime.innerText = this.formatTime(current);

        const durTime = document.getElementById('dur-time');
        if (durTime) durTime.innerText = this.formatTime(duration);
        const fullDurTime = document.getElementById('full-dur-time');
        if (fullDurTime) fullDurTime.innerText = this.formatTime(duration);

        if (window.AuraLyrics) {
          window.AuraLyrics.updateTime(current);
        }
      }
    } catch (e) {
      console.warn('updateProgress error:', e);
    }
  },

  handleTrackEnd() {
    if (window.AuraState.repeatMode === 2) {
      window.AuraState.player.seekTo(0);
      window.AuraState.player.playVideo();
    } else {
      this.next();
    }
  },

  formatTime(s) {
    if (isNaN(s)) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }
};
