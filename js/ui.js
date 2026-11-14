window.AuraUI = {
  showHome() {
    window.AuraState.currentView = 'home';
    this.pushViewHistory('home');
    this.setNavActive(0);
    const content = document.getElementById('content');
    
    const now = new Date();
    const hour = now.getHours();
    let greeting = 'Good evening';
    if (hour < 12) greeting = 'Good morning';
    else if (hour < 18) greeting = 'Good afternoon';

    const genres = [
      { emoji: '🚩', name: 'Hanuman Chalisa', q: 'Hanuman Chalisa Gulshan Kumar Hariharan' },
      { emoji: '📻', name: 'Pop Hits', q: 'top pop hits 2024' },
      { emoji: '🙏', name: 'Famous Bhajans', q: 'top famous hindu bhajans bhakti' },
      { emoji: '🔥', name: 'Global Top 50', q: 'top global hits' },
      { emoji: '🕉️', name: 'Krishna Bhajans', q: 'krishna bhajan famous hindu' },
      { emoji: '🎸', name: 'Rock Anthems', q: 'classic rock hits' },
      { emoji: '🔱', name: 'Shiv Tandav', q: 'shiv tandav stotram hindu' },
      { emoji: '✨', name: 'Electronic', q: 'edm electronic dance music' },
      { emoji: '🎤', name: 'Arijit Songs', q: 'Arijit Singh best hindi songs bollywood' }
    ];







    let adminHtml = '';
    const isAdmin = (localStorage.getItem('vmusic_admin') === 'true' || (window.AuraAuth && window.AuraAuth.isOwnerOrAdmin())) && window.AuraState.showAdmin;
    if (isAdmin) {
      const customSongs = JSON.parse(localStorage.getItem('vmusic_custom_songs') || '[]');
      let customSongsList = customSongs.map((s, i) => `
         <div class="result-card" onclick="window.AuraUI.playCustom(${i})">
           <img src="${s.thumbnail}">
           <div class="result-info">
             <div class="result-title">${this.escHtml(s.title)}</div>
             <div class="result-artist">${this.escHtml(s.artist)}</div>
           </div>
         </div>
      `).join('');

      const allKeys = window.AuraApiKeys ? window.AuraApiKeys.getAllKeys() : [];
      let keysRequestList = allKeys.map((k) => {
        const isPendingAdmin = k.status === 'pending_admin' || k.status === 'pending';
        const isPendingOwner = k.status === 'pending_owner';
        const isApp = k.status === 'approved';
        const isRej = k.status === 'rejected';

        let badgeHtml = '';
        if (isPendingAdmin) {
          badgeHtml = `<span style="font-size:11px; font-weight:800; padding:5px 12px; border-radius:20px; background:rgba(255,183,3,0.2); color:#ffb703; border:1px solid rgba(255,183,3,0.4);"><i class="fas fa-search"></i> STEP 1: PENDING ADMIN CHECK</span>`;
        } else if (isPendingOwner) {
          badgeHtml = `<span style="font-size:11px; font-weight:800; padding:5px 12px; border-radius:20px; background:rgba(147,51,234,0.2); color:#c084fc; border:1px solid rgba(147,51,234,0.4);"><i class="fas fa-user-shield"></i> STEP 2: PENDING OWNER APPROVAL</span>`;
        } else if (isApp) {
          badgeHtml = `<span style="font-size:11px; font-weight:800; padding:5px 12px; border-radius:20px; background:rgba(16,185,129,0.2); color:#6ee7b7; border:1px solid rgba(16,185,129,0.4);"><i class="fas fa-check-circle"></i> FULLY APPROVED</span>`;
        } else {
          badgeHtml = `<span style="font-size:11px; font-weight:800; padding:5px 12px; border-radius:20px; background:rgba(239,68,68,0.2); color:#fca5a5; border:1px solid rgba(239,68,68,0.4);"><i class="fas fa-times-circle"></i> REJECTED</span>`;
        }

        const isOwner = window.AuraAuth && window.AuraAuth.isOwner();

        return `
          <div style="display:flex; justify-content:space-between; align-items:center; background:var(--surface3); padding:14px 18px; border-radius:12px; margin-bottom:10px; flex-wrap:wrap; gap:12px; border:1px solid rgba(255,255,255,0.05);">
            <div>
              <div style="font-weight:700; color:white; font-size:14px;">Requested by: <span style="color:var(--accent);">${this.escHtml(k.createdFor || k.requestedBy || 'User')}</span></div>
              <div style="font-family:monospace; font-size:13px; color:#e4e4e7; margin:4px 0;">${k.key}</div>
              <div style="font-size:11px; color:var(--text3);">Created: ${k.createdAt || 'Recent'}</div>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              ${badgeHtml}
              ${isPendingAdmin ? `<button onclick="window.AuraUI.adminCheckKey('${k.key}')" style="background:linear-gradient(135deg, #06b6d4, #0284c7); border:none; color:white; padding:7px 14px; border-radius:8px; font-weight:700; cursor:pointer; font-size:12px; box-shadow: 0 4px 12px rgba(6,182,212,0.3);"><i class="fas fa-check-double"></i> Admin Check (Send to Owner)</button>` : ''}
              ${(isPendingOwner || isPendingAdmin) && isOwner ? `<button onclick="window.AuraUI.approveApiKey('${k.key}')" style="background:linear-gradient(135deg, #10b981, #059669); border:none; color:white; padding:7px 14px; border-radius:8px; font-weight:700; cursor:pointer; font-size:12px; box-shadow: 0 4px 12px rgba(16,185,129,0.3);"><i class="fas fa-crown"></i> Owner Final Approve</button>` : ''}
              ${!isRej ? `<button onclick="window.AuraUI.rejectApiKey('${k.key}')" style="background:linear-gradient(135deg, #ef4444, #dc2626); border:none; color:white; padding:7px 14px; border-radius:8px; font-weight:700; cursor:pointer; font-size:12px; box-shadow: 0 4px 12px rgba(239,68,68,0.3);"><i class="fas fa-times"></i> Reject</button>` : ''}
            </div>
          </div>
        `;
      }).join('');

      adminHtml = `
        <div class="admin-panel" style="margin-top:40px; padding:28px; background:var(--surface2); border-radius:var(--radius); border:1px solid var(--accent); box-shadow: 0 10px 40px rgba(0,0,0,0.3);">
          <h2 style="color:var(--accent); margin-bottom:20px; font-family:'Syne',sans-serif; display:flex; align-items:center; gap:10px;">
            <i class="fas fa-crown"></i> Admin & Owner Control Panel (n***3@gmail.com / v***6@gmail.com)
          </h2>
          
          <h3 style="margin-bottom:14px; color:white; font-family:'Syne',sans-serif; font-size:18px; display:flex; align-items:center; gap:8px;">
            <i class="fas fa-key" style="color:#06b6d4;"></i> Developer API Key Approval Requests
          </h3>
          <div style="margin-bottom:30px;">
            ${keysRequestList || '<p style="color:var(--text3); background:var(--surface3); padding:16px; border-radius:10px;">No API Key approval requests found.</p>'}
          </div>

          <h3 style="margin-bottom:14px; color:white; font-family:'Syne',sans-serif; font-size:18px; display:flex; align-items:center; gap:8px;">
            <i class="fas fa-plus-circle" style="color:#a855f7;"></i> Add Custom Song
          </h3>
          <div style="display:flex; gap:12px; margin-bottom: 24px; flex-wrap:wrap;">
            <input type="text" id="admin-yt-url" placeholder="YouTube URL" style="flex:2; min-width:200px; padding:12px; border-radius:8px; border:none; background:var(--surface3); color:white;">
            <input type="text" id="admin-title" placeholder="Song Title" style="flex:1; min-width:120px; padding:12px; border-radius:8px; border:none; background:var(--surface3); color:white;">
            <input type="text" id="admin-artist" placeholder="Artist" style="flex:1; min-width:120px; padding:12px; border-radius:8px; border:none; background:var(--surface3); color:white;">
            <button onclick="window.AuraUI.addCustomSong()" style="padding:12px 24px; border-radius:8px; border:none; background:var(--accent); color:white; cursor:pointer; font-weight:bold;">Add Song</button>
          </div>
          <h3 style="margin-bottom:16px;">Your Custom Songs</h3>
          <div class="results-grid">
            ${customSongsList || '<p style="color:var(--text3); grid-column:1/-1;">No custom songs added yet.</p>'}
          </div>
        </div>
      `;
    }

    let country = null;
    try {
      country = localStorage.getItem('vmusic_country');
    } catch (e) {}
    let vibeHeroHtml = '';
    let vibeSectionHtml = '';
    
    if (country && country.trim().toLowerCase() !== 'none' && window.AuraVibe) {
      const vibe = window.AuraVibe.getVibe(country);
      vibeHeroHtml = `
        <div class="country-vibe-hero" style="background: linear-gradient(135deg, rgba(var(--ambient-rgb), 0.1) 0%, rgba(0,0,0,0.3) 100%); border: 1px solid rgba(var(--ambient-rgb), 0.15); border-radius: var(--radius); padding: 24px; margin-bottom: 32px; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: space-between; gap: 20px; box-shadow: 0 8px 32px rgba(0,0,0,0.2);">
          <div style="position: absolute; width: 250px; height: 250px; background: radial-gradient(circle, rgba(var(--ambient-rgb), 0.2) 0%, transparent 70%); top: -100px; right: -50px; pointer-events: none; border-radius: 50%;"></div>
          
          <div style="z-index: 1;">
            <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: var(--accent); margin-bottom: 6px; display: block;">Active Vibe</span>
            <h2 style="font-family: 'Syne', sans-serif; font-size: 26px; margin: 0 0 6px; display: flex; align-items: center; gap: 10px; color: white;">
              <span>${vibe.emoji}</span> <span>${vibe.name}</span>
            </h2>
            <p style="color: var(--text2); font-size: 13px; margin: 0;">We've tuned your theme and playlist to the vibe of ${country}.</p>
          </div>
          <button onclick="window.AuraVibe.showVibePicker()" class="sort-btn active" style="z-index: 1; display: flex; align-items: center; gap: 8px; white-space: nowrap; font-family:'DM Sans',sans-serif; font-size: 13px; padding: 10px 18px; border-radius: 20px; background: linear-gradient(135deg, var(--accent), var(--accent2)); color: white; border: none; cursor: pointer; transition: 0.3s; font-weight: 600;">
            <i class="fas fa-globe"></i> Switch Vibe
          </button>
        </div>
      `;

      vibeSectionHtml = `
        <div style="margin-bottom: 40px;">
          <h2 style="margin-bottom: 16px; font-family: 'Syne', sans-serif; font-size:22px; display: flex; align-items: center; justify-content: space-between;">
            <span>🔥 Hot in ${country}</span>
            <button onclick="window.AuraVibe.playVibeSongs()" class="trending-play-all" style="font-size: 12px; padding: 8px 18px; display: flex; align-items: center; gap: 6px;">
              <i class="fas fa-play"></i> Play Vibe
            </button>
          </h2>
          <div id="vibe-songs-grid" class="genre-grid">
            <!-- Dynamically populated vibe songs -->
          </div>
        </div>
      `;
    }

    content.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 20px;">
        <h1 class="hero-greeting" style="margin-bottom:0;">${greeting}</h1>
        <div style="font-size: 0.8rem; color: var(--text3); font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">Apple Fluid UI • v3.5.0</div>
      </div>

      <!-- Apple Design Hero Banner -->
      <div class="hero-banner">
        <div class="hero-tag">🔥 Trending Experience</div>
        <h1 class="hero-title">Neon Odyssey (Deluxe)</h1>
        <p class="hero-desc">Experience ethereal synth-waves, cinematic melodies, and futuristic sonic soundscapes sculpted by celestial synths.</p>
        <div class="hero-buttons">
          <button class="btn-primary" onclick="window.AuraSearch.quick('top global hits', true)">
            <i class="fas fa-play" style="font-size: 13px;"></i>
            Play Now
          </button>
          <button class="btn-outline" onclick="window.AuraTrending.show()">
            <i class="fas fa-fire" style="color: #f43f5e;"></i>
            Explore Trending
          </button>
        </div>
      </div>

      ${vibeHeroHtml}
      ${vibeSectionHtml}

      <!-- Quick Vibes Pill Bar -->
      <div style="display: flex; gap: 10px; margin-bottom: 24px; overflow-x: auto; padding-bottom: 4px;">
        <div class="panel-pill active" onclick="window.AuraUI.showHome()"><i class="fas fa-compass"></i> All Vibes</div>
        <div class="panel-pill" onclick="window.AuraSearch.quick('top pop hits 2024', false)"><i class="fas fa-fire" style="color:#ff6b35;"></i> Pop Hits</div>
        <div class="panel-pill" onclick="window.AuraSearch.quick('Hanuman Chalisa Gulshan Kumar Hariharan', false)"><i class="fas fa-om" style="color:#f59e0b;"></i> Bhakti & Peace</div>
        <div class="panel-pill" onclick="window.AuraSearch.quick('Arijit Singh best hindi songs bollywood', false)"><i class="fas fa-heart" style="color:#ec4899;"></i> Bollywood Romantics</div>
        <div class="panel-pill" onclick="window.AuraSearch.quick('synthwave retro chill', false)"><i class="fas fa-bolt" style="color:#8b5cf6;"></i> Synthwave</div>
        <div class="panel-pill" onclick="window.AuraSearch.quick('lofi hip hop radio beats to relax chill study to', false)"><i class="fas fa-coffee" style="color:#10b981;"></i> Chill Lo-Fi</div>
        <div class="panel-pill" onclick="window.AuraSearch.quick('edm electronic dance music', false)"><i class="fas fa-headphones" style="color:#06b6d4;"></i> Electronic & EDM</div>
      </div>

      <!-- Recommended For You (Apple Design Cards) -->
      <div class="section-head">
        <h2 class="section-title"><i class="fas fa-magic" style="color:#c084fc;"></i> Recommended For You</h2>
        <span class="see-all" onclick="window.AuraTrending.show()">See All</span>
      </div>
      <div class="grid-container">
        <div class="music-card" onclick="window.AuraSearch.quick('Starboy The Weeknd', true)">
          <div class="card-thumb-wrap">
            <img src="https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=400&auto=format&fit=crop&q=80" alt="Starboy Echoes" class="card-thumb">
            <div class="card-play-hover"><i class="fas fa-play"></i></div>
          </div>
          <div class="card-title">Starboy Echoes</div>
          <div class="card-sub">The Weeknd ft. Daft Punk</div>
        </div>

        <div class="music-card" onclick="window.AuraSearch.quick('Midnight City M83', true)">
          <div class="card-thumb-wrap">
            <img src="https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&auto=format&fit=crop&q=80" alt="Midnight City Lights" class="card-thumb">
            <div class="card-play-hover"><i class="fas fa-play"></i></div>
          </div>
          <div class="card-title">Midnight City Lights</div>
          <div class="card-sub">M83 • Dream Pop</div>
        </div>

        <div class="music-card" onclick="window.AuraSearch.quick('Levitating Dua Lipa', true)">
          <div class="card-thumb-wrap">
            <img src="https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&auto=format&fit=crop&q=80" alt="Levitating Dreams" class="card-thumb">
            <div class="card-play-hover"><i class="fas fa-play"></i></div>
          </div>
          <div class="card-title">Levitating Dreams</div>
          <div class="card-sub">Dua Lipa • Future Nostalgia</div>
        </div>

        <div class="music-card" onclick="window.AuraSearch.quick('Hanuman Chalisa Gulshan Kumar', true)">
          <div class="card-thumb-wrap">
            <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80" alt="Hanuman Chalisa" class="card-thumb">
            <div class="card-play-hover"><i class="fas fa-play"></i></div>
          </div>
          <div class="card-title">Shree Hanuman Chalisa</div>
          <div class="card-sub">Hariharan • Gulshan Kumar</div>
        </div>

        <div class="music-card" onclick="window.AuraSearch.quick('Kesariya Brahmastra Arijit Singh', true)">
          <div class="card-thumb-wrap">
            <img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80" alt="Kesariya" class="card-thumb">
            <div class="card-play-hover"><i class="fas fa-play"></i></div>
          </div>
          <div class="card-title">Kesariya Romance</div>
          <div class="card-sub">Arijit Singh • Pritam</div>
        </div>

        <div class="music-card" onclick="window.AuraSearch.quick('Coffee Rain Lofi Chill beats', true)">
          <div class="card-thumb-wrap">
            <img src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=400&auto=format&fit=crop&q=80" alt="Coffee & Rain Lofi" class="card-thumb">
            <div class="card-play-hover"><i class="fas fa-play"></i></div>
          </div>
          <div class="card-title">Coffee & Rain Lofi</div>
          <div class="card-sub">Chilled Beats • Rainy Afternoon</div>
        </div>
      </div>

      <div class="section-head">
        <h2 class="section-title"><i class="fas fa-sliders-h" style="color:var(--accent);"></i> Filters & Categories</h2>
      </div>

      <div class="home-filter-container" style="margin-bottom: 24px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
        <span style="color: var(--text3); font-size: 0.9rem; font-weight: 500;">Sort & Filter:</span>
        <div class="sort-toggle" style="margin-right: 0;">
          <button id="sort-relevance" class="sort-btn ${window.AuraSearch.sort === 'relevance' ? 'active' : ''}" onclick="window.AuraSearch.setSort('relevance')">Default</button>
          <button id="sort-viewCount" class="sort-btn ${window.AuraSearch.sort === 'viewCount' ? 'active' : ''}" onclick="window.AuraSearch.setSort('viewCount')">Popular</button>
          <button id="filter-long" class="sort-btn ${window.AuraSearch.isLongFilter ? 'active' : ''}" onclick="window.AuraSearch.toggleLongFilter()">20m+ Compilations</button>
        </div>
        <div class="sort-toggle" style="margin-right: 0; background: var(--surface2);">
          <button id="filter-type-singer" class="sort-btn filter-type-btn ${window.AuraSearch.activeFilterType === 'singer' ? 'active' : ''}" onclick="window.AuraSearch.setFilterType('singer')">Singer</button>
          <button id="filter-type-movie" class="sort-btn filter-type-btn ${window.AuraSearch.activeFilterType === 'movie' ? 'active' : ''}" onclick="window.AuraSearch.setFilterType('movie')">Movie</button>
          <button id="filter-type-album" class="sort-btn filter-type-btn ${window.AuraSearch.activeFilterType === 'album' ? 'active' : ''}" onclick="window.AuraSearch.setFilterType('album')">Album</button>
          <button id="filter-type-podcast" class="sort-btn filter-type-btn ${window.AuraSearch.activeFilterType === 'podcast' ? 'active' : ''}" onclick="window.AuraSearch.setFilterType('podcast')">Podcast</button>
        </div>
      </div>

      <div class="genre-grid">
        ${genres.map(g => `
          <div class="genre-card" onclick="window.AuraSearch.quick('${g.q}', false)">
            <span class="genre-emoji">${g.emoji}</span>
            <span class="genre-name">${g.name}</span>
            <div class="play-overlay" onclick="event.stopPropagation(); window.AuraSearch.quick('${g.q}', true)"><i class="fas fa-play"></i></div>
          </div>
        `).join('')}
      </div>

      <h2 style="margin: 40px 0 16px; font-family: 'Syne', sans-serif; display: flex; align-items: center; gap: 8px;">
        <i class="fas fa-podcast" style="color: #9333ea;"></i> Podcasts
      </h2>
      <div class="genre-grid" style="margin-bottom: 20px;">
        <div class="genre-card" style="background: linear-gradient(135deg, rgba(147, 51, 234, 0.2), transparent)" onclick="window.AuraUI.showPodcasts()">
          <span class="genre-emoji">🎙️</span>
          <span class="genre-name">Top Podcasts</span>
          <div class="play-overlay"><i class="fas fa-arrow-right"></i></div>
        </div>
        <div class="genre-card" onclick="window.AuraSearch.quick('comedy podcast', false)">
          <span class="genre-emoji">😂</span>
          <span class="genre-name">Comedy</span>
        </div>
        <div class="genre-card" onclick="window.AuraSearch.quick('tech podcast', false)">
          <span class="genre-emoji">💻</span>
          <span class="genre-name">Technology</span>
        </div>
        <div class="genre-card" onclick="window.AuraSearch.quick('story podcast', false)">
          <span class="genre-emoji">📖</span>
          <span class="genre-name">Stories</span>
        </div>
      </div>
      
      ${adminHtml}
    `;

    if (country && country.trim().toLowerCase() !== 'none' && window.AuraVibe) {
      window.AuraVibe.fetchAndRenderVibeSongs();
    }
  },

  showPodcasts(language = 'Global') {
    window.AuraState.currentView = 'podcasts';
    window.AuraState.podcastLanguage = language;
    this.setNavActive(4); // 4 is Podcasts (Home, Search, Trending, Queue, Podcasts)
    
    this.showLoading();
    
    if (window.AuraSearch) {
      window.AuraSearch.activeFilterType = null;
    }
    
    let query = 'top podcasts';
    if (language !== 'Global') {
      query = `top podcasts in ${language}`;
    }
    
    window.AuraAPI.search(query, true).then(items => {
      window.AuraState.queue = items;
      this.renderResults(items, `Top Podcasts${language !== 'Global' ? ' - ' + language : ''}`);
    }).catch(e => {
      console.error(e);
      this.showToast('Failed to load podcasts');
    });
  },

  showSingerProfile(artist) {
    if (!artist) return;
    window.AuraState.currentView = 'singer_profile';
    this.setNavActive(-1);

    const isLiked = window.AuraState.likedSingers.includes(artist);
    const content = document.getElementById('content');
    content.innerHTML = `
      <div style="background: linear-gradient(135deg, rgba(147, 51, 234, 0.2), rgba(0,0,0,0.4)); padding: 40px; border-radius: 24px; margin-bottom: 30px; display: flex; align-items: center; gap: 30px; flex-wrap: wrap;">
        <div style="width: 120px; height: 120px; border-radius: 50%; background: var(--surface2); display: flex; align-items: center; justify-content: center; font-size: 48px; color: var(--accent); flex-shrink: 0;">
          <i class="fas fa-microphone"></i>
        </div>
        <div>
          <span style="font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; color: var(--text3);">Artist Profile</span>
          <h1 style="font-size: clamp(32px, 5vw, 48px); margin: 10px 0; font-family: 'Syne', sans-serif;">${this.escHtml(artist)}</h1>
          <div style="display: flex; gap: 12px; align-items: center;">
            <button onclick="window.AuraSearch.quick('${this.escHtml(artist).replace(/'/g, "\\'")}', true)" style="padding: 12px 24px; background: var(--accent); border: none; border-radius: 30px; color: white; font-weight: bold; cursor: pointer; display: flex; align-items: center; gap: 8px;">
              <i class="fas fa-play"></i> Play Top Tracks
            </button>
            <button id="like-singer-btn" class="btn-icon ${isLiked ? 'active' : ''}" onclick="window.AuraLiked.toggleSinger('${this.escHtml(artist).replace(/'/g, "\\'")}')" style="background: var(--surface2); padding: 12px 24px; border-radius: 30px; width: auto; height: auto; font-size: 14px; font-weight: bold;">
              <i class="${isLiked ? 'fas' : 'far'} fa-heart"></i> ${isLiked ? 'Liked' : 'Like'}
            </button>
          </div>
        </div>
      </div>
      <div id="singer-tracks-container">
        <div style="display: flex; justify-content: center; padding: 40px;"><div class="spinner"></div></div>
      </div>
    `;

    window.AuraAPI.search(artist + ' songs').then(items => {
      window.AuraState.queue = items;
      const container = document.getElementById('singer-tracks-container');
      if (container) {
        container.innerHTML = `
          <h2 style="margin-bottom: 20px;">Top Tracks</h2>
          <div class="results-list">
            ${items.map((item, i) => {
              const isActive = window.AuraState.currentTrack?.id === item.id;
              return `
                <div class="row ${isActive ? 'active' : ''}" onclick="window.AuraSearch.playResult(${i})">
                  <div class="row-num">${isActive ? window.AuraUI.renderWave() : i + 1}</div>
                  <div class="row-main">
                    <img src="${item.thumbnail}" class="row-img" onerror="this.style.display='none'">
                    <div class="row-title">${window.AuraUI.escHtml(item.title)}</div>
                  </div>
                  <div class="row-artist" style="cursor: pointer; text-decoration: underline; text-decoration-color: transparent; transition: 0.2s;" onmouseover="this.style.textDecorationColor='var(--text2)'" onmouseout="this.style.textDecorationColor='transparent'" onclick="event.stopPropagation(); window.AuraUI.showSingerProfile('${window.AuraUI.escHtml(item.artist)}')">${window.AuraUI.escHtml(item.artist)}</div>
                  <div class="row-duration">${item.durationText || ''}</div>
                  <div class="row-actions" style="display:flex;gap:8px">
                    <button class="heart-btn" onclick="event.stopPropagation(); window.AuraLiked.toggleRow('${item.id}', ${i})">
                      <i class="${window.AuraState.liked.includes(item.id) ? 'fas' : 'far'} fa-heart"></i>
                    </button>
                    <button class="download-row-btn" onclick="event.stopPropagation(); window.AuraPlayer.openDownload('${item.id}')">
                      <i class="fas fa-download"></i>
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }
    }).catch(e => {
      console.error(e);
      document.getElementById('singer-tracks-container').innerHTML = '<p style="color: red;">Failed to load tracks.</p>';
    });
  },

  addCustomSong() {
    const url = document.getElementById('admin-yt-url').value;
    const title = document.getElementById('admin-title').value;
    const artist = document.getElementById('admin-artist').value;

    if (!url || !title || !artist) return this.showToast('Please fill all fields');
    
    let id = '';
    if (url.includes('v=')) id = url.split('v=')[1].split('&')[0];
    else if (url.includes('youtu.be/')) id = url.split('youtu.be/')[1].split('?')[0];
    else id = url; // assume id was pasted directly

    if (!id || id.length < 10) return this.showToast('Invalid YouTube URL or ID');

    const thumbnail = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
    
    const customSongs = JSON.parse(localStorage.getItem('vmusic_custom_songs') || '[]');
    customSongs.unshift({ id, title, artist, thumbnail, duration: 180 });
    localStorage.setItem('vmusic_custom_songs', JSON.stringify(customSongs));
    
    this.showToast('Custom song added!');
    this.showHome();
  },

  playCustom(index) {
    const customSongs = JSON.parse(localStorage.getItem('vmusic_custom_songs') || '[]');
    if (customSongs[index]) {
      window.AuraState.queue = customSongs;
      window.AuraPlayer.playFromQueue(index);
    }
  },

  updateDJSpeed(val) {
    const platter = document.getElementById('dj-platter');
    if (platter) platter.style.animationDuration = (2.4 / val) + 's';
  },

  showLiked() {
    window.AuraState.currentView = 'liked';
    this.setNavActive(3);
    const tracks = window.AuraState.playlists['Liked Songs'] || [];
    window.AuraState.queue = tracks;
    this.renderResults(tracks, 'Liked Songs');
  },

  showLikedSingers() {
    window.AuraState.currentView = 'likedSingers';
    this.setNavActive(-1);
    const singers = window.AuraState.likedSingers || [];
    const content = document.getElementById('content');
    content.innerHTML = `
      <h2><i class="fas fa-microphone" style="color:var(--accent)"></i> Liked Singers</h2>
      <div class="genre-grid" style="margin-top: 20px;">
        ${singers.length > 0 ? singers.map(s => `
          <div class="genre-card" onclick="window.AuraUI.showSingerProfile('${this.escHtml(s).replace(/'/g, "\\'")}')">
            <span class="genre-emoji">🎤</span>
            <span class="genre-name">${this.escHtml(s)}</span>
          </div>
        `).join('') : '<p style="color:var(--text3); grid-column:1/-1;">No liked singers yet.</p>'}
      </div>
    `;
  },

  showLikedMovies() {
    window.AuraState.currentView = 'likedMovies';
    this.setNavActive(-1);
    const movies = window.AuraState.likedMovies || [];
    const content = document.getElementById('content');
    content.innerHTML = `
      <h2><i class="fas fa-film" style="color:var(--accent)"></i> Liked Movies</h2>
      <div class="genre-grid" style="margin-top: 20px;">
        ${movies.length > 0 ? movies.map(s => `
          <div class="genre-card" onclick="window.AuraSearch.activeFilterType='movie'; window.AuraSearch.quick('${this.escHtml(s).replace(/'/g, "\\'")}')">
            <span class="genre-emoji">🎬</span>
            <span class="genre-name">${this.escHtml(s)}</span>
          </div>
        `).join('') : '<p style="color:var(--text3); grid-column:1/-1;">No liked movies yet.</p>'}
      </div>
    `;
  },

  showLikedAlbums() {
    window.AuraState.currentView = 'likedAlbums';
    this.setNavActive(-1);
    const albums = window.AuraState.likedAlbums || [];
    const content = document.getElementById('content');
    content.innerHTML = `
      <h2><i class="fas fa-compact-disc" style="color:var(--accent)"></i> Liked Albums</h2>
      <div class="genre-grid" style="margin-top: 20px;">
        ${albums.length > 0 ? albums.map(s => `
          <div class="genre-card" onclick="window.AuraSearch.activeFilterType='album'; window.AuraSearch.quick('${this.escHtml(s).replace(/'/g, "\\'")}')">
            <span class="genre-emoji">💿</span>
            <span class="genre-name">${this.escHtml(s)}</span>
          </div>
        `).join('') : '<p style="color:var(--text3); grid-column:1/-1;">No liked albums yet.</p>'}
      </div>
    `;
  },

  renderResults(items, query) {
    const content = document.getElementById('content');
    const isSearchView = window.AuraState.currentView === 'search';
    const isPodcastView = window.AuraState.currentView === 'podcasts';
    
    let sortToggleHtml = '';
    if (isSearchView) {
      const isOriginal = window.AuraSearch.isOriginalOnly;
      sortToggleHtml = `
        <div class="mobile-sort-toggle sort-toggle">
          <button id="m-sort-relevance" class="sort-btn ${window.AuraSearch.sort === 'relevance' ? 'active' : ''}" onclick="window.AuraSearch.setSort('relevance')">Default</button>
          <button id="m-sort-viewCount" class="sort-btn ${window.AuraSearch.sort === 'viewCount' ? 'active' : ''}" onclick="window.AuraSearch.setSort('viewCount')">Popular</button>
          <button id="m-filter-original" class="sort-btn ${isOriginal ? 'active' : ''}" onclick="window.AuraSearch.toggleOriginalFilter()" style="${isOriginal ? 'background: linear-gradient(135deg, #10b981, #059669); border-color: #10b981; color: white; font-weight: bold;' : ''}">
            <i class="fas fa-check-circle" style="color: ${isOriginal ? '#fff' : '#10b981'};"></i> Original Only
          </button>
          <button id="m-filter-long" class="sort-btn ${window.AuraSearch.isLongFilter ? 'active' : ''}" onclick="window.AuraSearch.toggleLongFilter()">20m+ Compilations</button>
        </div>
        <div class="mobile-sort-toggle sort-toggle" style="background: var(--surface2);">
          <button id="filter-type-singer" class="sort-btn filter-type-btn ${window.AuraSearch.activeFilterType === 'singer' ? 'active' : ''}" onclick="window.AuraSearch.setFilterType('singer')">Singer</button>
          <button id="filter-type-movie" class="sort-btn filter-type-btn ${window.AuraSearch.activeFilterType === 'movie' ? 'active' : ''}" onclick="window.AuraSearch.setFilterType('movie')">Movie</button>
          <button id="filter-type-album" class="sort-btn filter-type-btn ${window.AuraSearch.activeFilterType === 'album' ? 'active' : ''}" onclick="window.AuraSearch.setFilterType('album')">Album</button>
          <button id="filter-type-podcast" class="sort-btn filter-type-btn ${window.AuraSearch.activeFilterType === 'podcast' ? 'active' : ''}" onclick="window.AuraSearch.setFilterType('podcast')">Podcast</button>
        </div>
      `;
    }

    let extraHeaderHtml = '';
    if (isSearchView && query) {
      const isMovieFilter = window.AuraSearch.activeFilterType === 'movie';
      const isAlbumFilter = window.AuraSearch.activeFilterType === 'album';
      if (isMovieFilter) {
        const isLiked = window.AuraState.likedMovies.includes(query);
        extraHeaderHtml = `
          <button id="like-movie-btn" class="btn-icon ${isLiked ? 'active' : ''}" onclick="window.AuraLiked.toggleMovie('${this.escHtml(query).replace(/'/g, "\\'")}')" style="background: var(--surface2); padding: 8px 16px; border-radius: 30px; width: auto; height: auto; font-size: 14px; font-weight: bold; margin-left: auto;">
            <i class="${isLiked ? 'fas' : 'far'} fa-heart"></i> ${isLiked ? 'Liked' : 'Like'} Movie
          </button>
        `;
      } else if (isAlbumFilter) {
        const isLiked = window.AuraState.likedAlbums.includes(query);
        extraHeaderHtml = `
          <button id="like-album-btn" class="btn-icon ${isLiked ? 'active' : ''}" onclick="window.AuraLiked.toggleAlbum('${this.escHtml(query).replace(/'/g, "\\'")}')" style="background: var(--surface2); padding: 8px 16px; border-radius: 30px; width: auto; height: auto; font-size: 14px; font-weight: bold; margin-left: auto;">
            <i class="${isLiked ? 'fas' : 'far'} fa-heart"></i> ${isLiked ? 'Liked' : 'Like'} Album
          </button>
        `;
      }
    } else if (isPodcastView) {
      const languages = ['Global', 'English', 'Spanish', 'Hindi', 'French', 'German', 'Chinese', 'Japanese', 'Korean', 'Portuguese', 'Russian', 'Arabic', 'Bengali', 'Urdu', 'Indonesian', 'Italian', 'Turkish', 'Tamil', 'Telugu', 'Marathi', 'Gujarati', 'Punjabi', 'Malayalam', 'Kannada', 'Odia', 'Malay', 'Vietnamese', 'Thai', 'Dutch', 'Polish', 'Swedish', 'Danish', 'Finnish', 'Norwegian', 'Greek', 'Hebrew', 'Swahili', 'Filipino', 'Romanian', 'Czech', 'Hungarian'];
      const currentLang = window.AuraState.podcastLanguage || 'Global';
      
      const langOptions = languages.map(l => `<option value="${l}" ${l === currentLang ? 'selected' : ''}>${l}</option>`).join('');
      
      extraHeaderHtml = `
        <div style="margin-left: auto; display: flex; align-items: center; gap: 8px;">
          <i class="fas fa-language" style="color: var(--text3);"></i>
          <select onchange="window.AuraUI.showPodcasts(this.value)" style="background: var(--surface2); color: var(--text); border: 1px solid var(--surface3); padding: 8px 12px; border-radius: 20px; outline: none; font-family: 'DM Sans', sans-serif; cursor: pointer;">
            ${langOptions}
          </select>
        </div>
      `;
    }

    content.innerHTML = `
      <div class="results-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px; margin-bottom:24px;">
        <h2 style="margin:0">${this.escHtml(query)}</h2>
        ${extraHeaderHtml}
        ${sortToggleHtml}
      </div>
      <div class="results-list">
        ${items.map((item, i) => {
          const isActive = window.AuraState.currentTrack?.id === item.id;
          const isOrig = item.isOriginal || (window.AuraAPI && window.AuraAPI.isOriginalTrack(item));
          return `
            <div class="row ${isActive ? 'active' : ''}" onclick="window.AuraSearch.playResult(${i})">
              <div class="row-num">${isActive ? this.renderWave() : i + 1}</div>
              <div class="row-main">
                <img src="${item.thumbnail}" class="row-img" onerror="this.style.display='none'">
                <div class="row-title">
                  ${this.escHtml(item.title)}
                  ${isOrig ? `<span class="original-badge" title="Official Original Track"><i class="fas fa-check-circle"></i> ORIGINAL</span>` : ''}
                </div>
              </div>
              <div class="row-artist" style="cursor: pointer; text-decoration: underline; text-decoration-color: transparent; transition: 0.2s;" onmouseover="this.style.textDecorationColor='var(--text2)'" onmouseout="this.style.textDecorationColor='transparent'" onclick="event.stopPropagation(); window.AuraUI.showSingerProfile('${this.escHtml(item.artist)}')">${this.escHtml(item.artist)}</div>
              <div class="row-duration">${item.durationText || ''}</div>
              <div class="row-actions" style="display:flex;gap:8px">
                <button class="heart-btn" onclick="event.stopPropagation(); window.AuraLiked.toggleRow('${item.id}', ${i})">
                  <i class="${window.AuraState.liked.includes(item.id) ? 'fas' : 'far'} fa-heart"></i>
                </button>
                ${window.AuraAuth && window.AuraAuth.isOwnerOrAdmin() ? `
                  <button class="heart-btn" title="Save for Offline Playback (Admin/Owner)" onclick="event.stopPropagation(); window.AuraOffline.downloadTrackForOffline(window.AuraState.queue[${i}])">
                    <i class="fas fa-bolt" style="color:#06b6d4"></i>
                  </button>
                ` : ''}
                <button class="download-row-btn" onclick="event.stopPropagation(); window.AuraPlayer.openDownload('${item.id}')">
                  <i class="fas fa-download"></i>
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  renderSearchDashboard() {
    this.pushViewHistory('search');
    const content = document.getElementById('content');
    const searches = window.AuraSearch.getRecentSearches();
    
    let html = `
      <h2 style="margin-bottom:24px; font-family:'Syne',sans-serif">Search</h2>
    `;
    
    if (searches.length > 0) {
      html += `
        <div style="margin-bottom:32px">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px">
            <h3 style="font-size:16px; font-weight:600; opacity:0.8">Recent Searches</h3>
            <button onclick="window.AuraSearch.clearRecentSearches()" style="background:none; border:none; color:var(--accent); font-size:12px; cursor:pointer; font-weight:600">Clear All</button>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:10px">
            ${searches.map(s => {
              const safeQuery = s.replace(/'/g, "\\'").replace(/"/g, "&quot;");
              return `
                <div onclick="window.AuraSearch.quick('${safeQuery}')" class="recent-search-chip" style="background:var(--surface2); border:1px solid var(--surface3); padding:10px 18px; border-radius:30px; font-size:13px; color:var(--text); cursor:pointer; transition:0.2s; display:flex; align-items:center; gap:10px">
                  <i class="fas fa-history" style="font-size:11px; opacity:0.5"></i>
                  <span>${this.escHtml(s)}</span>
                  <span onclick="event.stopPropagation(); window.AuraSearch.deleteRecentSearch('${safeQuery}', event)" style="opacity:0.6; cursor:pointer; padding:2px 6px; font-size:11px; border-radius:50%; transition:all 0.2s; display:inline-flex; align-items:center; justify-content:center;" onmouseover="this.style.opacity='1'; this.style.background='rgba(239, 68, 68, 0.2)'; this.style.color='#ef4444';" onmouseout="this.style.opacity='0.6'; this.style.background='none'; this.style.color='inherit';">
                    <i class="fas fa-times"></i>
                  </span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }
    
    html += `
      <div>
        <h3 style="font-size:16px; font-weight:600; opacity:0.8; margin-bottom:16px">Browse Genres</h3>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(140px, 1fr)); gap:16px">
          <div onclick="window.AuraSearch.quick('Arijit Singh')" class="genre-card" style="background:linear-gradient(135deg, #a855f7, #6b21a8); padding:24px; border-radius:16px; font-weight:700; cursor:pointer; height:80px; display:flex; align-items:end; transition:0.2s">Arijit Singh</div>
          <div onclick="window.AuraSearch.quick('Pop Hits')" class="genre-card" style="background:linear-gradient(135deg, #ec4899, #be185d); padding:24px; border-radius:16px; font-weight:700; cursor:pointer; height:80px; display:flex; align-items:end; transition:0.2s">Pop</div>
          <div onclick="window.AuraSearch.quick('Devotional Bhajans')" class="genre-card" style="background:linear-gradient(135deg, #f59e0b, #d97706); padding:24px; border-radius:16px; font-weight:700; cursor:pointer; height:80px; display:flex; align-items:end; transition:0.2s">Bhajans</div>
          <div onclick="window.AuraSearch.quick('Rock')" class="genre-card" style="background:linear-gradient(135deg, #10b981, #047857); padding:24px; border-radius:16px; font-weight:700; cursor:pointer; height:80px; display:flex; align-items:end; transition:0.2s">Rock</div>
          <div onclick="window.AuraSearch.quick('Lofi')" class="genre-card" style="background:linear-gradient(135deg, #3b82f6, #1d4ed8); padding:24px; border-radius:16px; font-weight:700; cursor:pointer; height:80px; display:flex; align-items:end; transition:0.2s">Lofi</div>
        </div>
      </div>
    `;
    
    if (!document.getElementById('search-dashboard-style')) {
      const style = document.createElement('style');
      style.id = 'search-dashboard-style';
      style.textContent = `
        .recent-search-chip:hover { background: var(--surface3) !important; border-color: var(--accent) !important; transform: translateY(-1px); }
        .genre-card { transform: scale(1); transition: transform 0.2s, filter 0.2s; }
        .genre-card:hover { transform: scale(1.03) !important; filter: brightness(1.1); }
      `;
      document.head.appendChild(style);
    }
    
    content.innerHTML = html;
  },

  renderWave() {
    return `<div class="wave-bars"><div class="bar"></div><div class="bar"></div><div class="bar"></div><div class="bar"></div></div>`;
  },

  refreshRows() {
    const rows = document.querySelectorAll('.row');
    rows.forEach((row, i) => {
      const track = window.AuraState.queue[i];
      const isActive = window.AuraState.currentTrack?.id === track.id;
      row.classList.toggle('active', isActive);
      const num = row.querySelector('.row-num');
      if (num) num.innerHTML = isActive ? this.renderWave() : i + 1;
    });
  },

  updatePlayBtn(playing) {
    const icon = document.getElementById('play-icon');
    if (icon) icon.className = playing ? 'fas fa-pause' : 'fas fa-play';
    const fullIcon = document.getElementById('full-play-icon');
    if (fullIcon) fullIcon.className = playing ? 'fas fa-pause fa-lg' : 'fas fa-play fa-lg';

    const playerEl = document.querySelector('.player');
    if (playerEl) playerEl.classList.toggle('is-playing', !!playing);
    const waveEl = document.getElementById('audioWaveVisualizer');
    if (waveEl) waveEl.classList.toggle('eq-paused', !playing);
  },

  updateHeartBtn(id) {
    const btn = document.getElementById('heart-btn');
    if (!btn) return;
    const isLiked = window.AuraState.liked.includes(id);
    btn.innerHTML = `<i class="${isLiked ? 'fas' : 'far'} fa-heart" style="color:${isLiked ? 'var(--accent)' : 'inherit'}"></i>`;
  },

  updatePlayerUI(track) {
    document.getElementById('player-title').innerText = track.title;
    document.getElementById('player-artist').innerText = track.artist;
    
    const art = document.getElementById('player-art');
    art.crossOrigin = 'Anonymous'; // Allow ColorThief to read it
    art.src = track.thumbnail;
    
    // Dynamic Ambient Visualizer
    art.onload = () => {
      try {
        if (typeof ColorThief !== 'undefined') {
          const colorThief = new ColorThief();
          const color = colorThief.getColor(art);
          const rgb = `${color[0]}, ${color[1]}, ${color[2]}`;
          document.documentElement.style.setProperty('--ambient-rgb', rgb);
        }
      } catch (e) {
        console.warn('ColorThief failed:', e);
        document.documentElement.style.setProperty('--ambient-rgb', '168, 85, 247'); // Fallback to accent
      }
    };
    
    this.updateHeartBtn(track.id);

    // Auto load / pre-fetch synced lyrics whenever a new track plays
    if (window.AuraLyrics && track) {
      window.AuraLyrics.currentTrackId = track.id;
      window.AuraLyrics.loadLyrics(track);
    }
  },

  setNavActive(index) {
    document.querySelectorAll('.nav-item').forEach((el, i) => {
      el.classList.toggle('active', i === index);
    });
    // Close sidebar on mobile after navigation
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar) sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('visible');
  },


  showPlaylist(name) {
    window.AuraState.currentView = `playlist_${name}`;
    const tracks = window.AuraState.playlists[name] || [];
    window.AuraState.queue = tracks;
    this.renderResults(tracks, name);
  },

  renderSidebar() {
    const side = document.getElementById('playlist-sidebar');
    if (!side) return;
    const keys = Object.keys(window.AuraState.playlists).filter(k => k !== 'Liked Songs');
    side.innerHTML = keys.map(k => `<div class="nav-item" onclick="window.AuraUI.showPlaylist('${this.escHtml(k)}')">${this.escHtml(k)}</div>`).join('');
  },

  showLoading() {
    document.getElementById('content').innerHTML = `<div style="display:flex;justify-content:center;padding:100px"><div class="spinner"></div></div>`;
  },

  showToast(msg) {
    const t = document.getElementById('toast');
    t.innerText = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2200);
  },

  escHtml(s) {
    if (!s) return '';
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },

  toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar) sidebar.classList.toggle('open');
    if (overlay) overlay.classList.toggle('visible');
  },

  handleLogoClick() {
    this._logoClicks = (this._logoClicks || 0) + 1;
    if (this._logoClickTimeout) clearTimeout(this._logoClickTimeout);
    
    this._logoClickTimeout = setTimeout(() => {
      this._logoClicks = 0;
    }, 1000); // 1 second to double click

    if (this._logoClicks === 2) {
      this._logoClicks = 0;
      this.showAdminPanel();
    }
  },

  showAdminPanel() {
    const pass = prompt('🔐 Enter Admin / Owner Access Password:');
    if (pass === 'viral#' || pass === 'viral86') {
      localStorage.setItem('vmusic_admin', 'true');
      localStorage.setItem('vmusic_role', 'owner');
      window.AuraState.showAdmin = true;
      if (window.AuraState.currentView === 'home') this.showHome();
      this.showToast('👑 Logged in as OWNER! (Full Privileges)');
    } else if (pass === 'viral@' || pass === 'vmusic123' || pass === 'admin') {
      localStorage.setItem('vmusic_admin', 'true');
      localStorage.setItem('vmusic_role', 'admin');
      window.AuraState.showAdmin = true;
      if (window.AuraState.currentView === 'home') this.showHome();
      this.showToast('🔓 Logged in as ADMIN! (Step 1 Check Privileges)');
    } else if (pass !== null) {
      this.showToast('❌ Incorrect Password');
    }
  },

  async showApiGenerator() {
    window.AuraState.currentView = 'api-gen';
    this.setNavActive(null); // Clear active state
    const content = document.getElementById('content');
    
    // Background sync without blocking UI render
    if (window.AuraApiKeys && typeof window.AuraApiKeys.syncWithRemote === 'function') {
      window.AuraApiKeys.syncWithRemote().catch(() => {});
    }

    const existingKey = localStorage.getItem('vmusic_dev_api_key') || 'vd_owner_master_key_86593';
    const existingDate = localStorage.getItem('vmusic_dev_api_key_date') || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    let status = localStorage.getItem('vmusic_dev_api_key_status') || 'approved';
    if (existingKey && window.AuraApiKeys) {
      status = await window.AuraApiKeys.getKeyStatus(existingKey);
    }
    
    let statusBadgeHtml = '';
    if (status === 'pending_admin' || status === 'pending') {
      statusBadgeHtml = `<span style="background: rgba(255, 183, 3, 0.15); color: #ffb703; border: 1px solid rgba(255, 183, 3, 0.4); padding: 4px 10px; border-radius: 12px; font-weight: 700; font-size: 11px;"><i class="fas fa-search"></i> STEP 1: PENDING ADMIN CHECK</span>`;
    } else if (status === 'pending_owner') {
      statusBadgeHtml = `<span style="background: rgba(147, 51, 234, 0.15); color: #c084fc; border: 1px solid rgba(147, 51, 234, 0.4); padding: 4px 10px; border-radius: 12px; font-weight: 700; font-size: 11px;"><i class="fas fa-user-shield"></i> STEP 2: PENDING OWNER APPROVAL</span>`;
    } else if (status === 'rejected') {
      statusBadgeHtml = `<span style="background: rgba(239, 68, 68, 0.15); color: #fca5a5; border: 1px solid rgba(239, 68, 68, 0.4); padding: 4px 10px; border-radius: 12px; font-weight: 700; font-size: 11px;"><i class="fas fa-times-circle"></i> REJECTED</span>`;
    } else {
      statusBadgeHtml = `<span style="background: rgba(16, 185, 129, 0.15); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.4); padding: 4px 10px; border-radius: 12px; font-weight: 700; font-size: 11px;"><i class="fas fa-check-circle"></i> FULLY APPROVED</span>`;
    }

    const isOwner = window.AuraAuth && typeof window.AuraAuth.isOwner === 'function' ? window.AuraAuth.isOwner() : false;
    const isAdmin = window.AuraAuth && typeof window.AuraAuth.isOwnerOrAdmin === 'function' ? window.AuraAuth.isOwnerOrAdmin() : false;

    content.innerHTML = `
      <div style="padding: 40px; max-width: 1000px; margin: 0 auto; color: #fff; font-family: 'DM Sans', sans-serif;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30px; flex-wrap: wrap; gap: 20px;">
          <div>
            <h1 style="font-family: 'Syne', sans-serif; font-size: 24px; margin: 0 0 8px 0; font-weight: 600;">API Keys Management</h1>
            <p style="color: #a1a1aa; font-size: 14px; margin: 0;">Two-step key verification: Step 1 (Admin Check) &rarr; Step 2 (Owner Final Approval by n***3@gmail.com / v***6@gmail.com).</p>
          </div>
          <button onclick="window.AuraUI.generateApiKey()" style="background: linear-gradient(135deg, #a855f7, #6366f1); color: #ffffff; border: none; padding: 10px 20px; border-radius: 8px; font-size: 13px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 15px rgba(168,85,247,0.3);">
            <i class="fas fa-plus"></i> Create API Key
          </button>
        </div>

        ${existingKey && (status === 'pending_admin' || status === 'pending') ? `
          <div style="background: rgba(255, 183, 3, 0.1); border: 1px solid rgba(255, 183, 3, 0.3); border-radius: 12px; padding: 16px 20px; margin-bottom: 24px; color: #ffb703; font-size: 13px; display: flex; align-items: center; gap: 12px;">
            <i class="fas fa-hourglass-half" style="font-size: 20px;"></i>
            <div>
              <strong>Step 1 Pending:</strong> Your key <code>${existingKey}</code> is waiting for an <strong>Admin</strong> to check & verify it before sending to Owner.
            </div>
          </div>
        ` : ''}

        ${existingKey && status === 'pending_owner' ? `
          <div style="background: rgba(147, 51, 234, 0.1); border: 1px solid rgba(147, 51, 234, 0.3); border-radius: 12px; padding: 16px 20px; margin-bottom: 24px; color: #c084fc; font-size: 13px; display: flex; align-items: center; gap: 12px;">
            <i class="fas fa-user-shield" style="font-size: 20px;"></i>
            <div>
              <strong>Step 2 Pending:</strong> Your key <code>${existingKey}</code> was checked by Admin and is waiting for <strong>Owner Final Approval (n***3@gmail.com)</strong>.
            </div>
          </div>
        ` : ''}

        <div style="margin-bottom: 24px;">
          <div style="display: grid; grid-template-columns: 1.5fr 2fr 1.5fr 1fr 1.5fr; gap: 16px; padding: 0 16px; margin-bottom: 12px; color: #a1a1aa; font-size: 11px; font-weight: 600; letter-spacing: 0.5px; text-transform: uppercase;">
            <div>KEY NAME</div>
            <div>SECRET KEY</div>
            <div>STATUS</div>
            <div>CREATED</div>
            <div>ACTIONS</div>
          </div>
          
          <div id="api-key-row" style="background: #27272a; border-radius: 8px; padding: 16px; display: ${existingKey ? 'grid' : 'none'}; grid-template-columns: 1.5fr 2fr 1.5fr 1fr 1.5fr; gap: 16px; align-items: center; font-size: 13px; border: 1px solid #3f3f46; transition: 0.3s;">
            <div style="font-weight: 500;">Developer Key</div>
            <div style="display: flex; align-items: center; gap: 12px;">
              <span id="api-key-display" style="font-family: monospace; letter-spacing: 1px; color: #e4e4e7; filter: blur(4px); transition: filter 0.3s; cursor: pointer;" onmouseover="this.style.filter='none'" onmouseout="this.style.filter='blur(4px)'">${existingKey}</span>
              <button onclick="window.AuraUI.copyApiKey()" style="background: none; border: none; color: #a1a1aa; cursor: pointer; padding: 4px; transition: color 0.2s;" onmouseover="this.style.color='#fff'" onmouseout="this.style.color='#a1a1aa'" title="Copy Key">
                <i class="fas fa-copy"></i>
              </button>
            </div>
            <div>${statusBadgeHtml}</div>
            <div style="color: #a1a1aa;" id="api-key-created">${existingDate}</div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${isAdmin && (status === 'pending_admin' || status === 'pending') ? `<button onclick="window.AuraUI.adminCheckKey('${existingKey}')" style="background:#0284c7; border:none; color:white; padding:4px 8px; border-radius:4px; font-size:11px; font-weight:bold; cursor:pointer;">Admin Check</button>` : ''}
              ${isOwner && (status !== 'approved') ? `<button onclick="window.AuraUI.approveApiKey('${existingKey}')" style="background:#10b981; border:none; color:white; padding:4px 8px; border-radius:4px; font-size:11px; font-weight:bold; cursor:pointer;">Owner Approve</button>` : ''}
              ${isAdmin && status !== 'rejected' ? `<button onclick="window.AuraUI.rejectApiKey('${existingKey}')" style="background:#ef4444; border:none; color:white; padding:4px 8px; border-radius:4px; font-size:11px; font-weight:bold; cursor:pointer;">Reject</button>` : ''}
            </div>
          </div>
          
          <div id="no-key-msg" style="display: ${existingKey ? 'none' : 'block'}; padding: 32px; text-align: center; color: #a1a1aa; font-size: 14px; background: #18181b; border-radius: 8px; border: 1px dashed #3f3f46;">
            No API keys found. Click "Create API Key" to generate one.
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 10px; color: #a1a1aa; font-size: 13px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.05);">
          <i class="far fa-info-circle" style="font-size: 16px;"></i>
          <span>Approval hierarchy: User requests &rarr; Admin verifies (Step 1) &rarr; Owner approves (Step 2 by n***3@gmail.com).</span>
        </div>
      </div>
    `;
  },
  
  async generateApiKey() {
    try {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      let key = 'vd_';
      for (let i = 0; i < 32; i++) {
        key += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      
      const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const isOwner = window.AuraAuth && typeof window.AuraAuth.isOwner === 'function' ? window.AuraAuth.isOwner() : false;
      const isAdmin = window.AuraAuth && typeof window.AuraAuth.isOwnerOrAdmin === 'function' ? window.AuraAuth.isOwnerOrAdmin() : false;
      const initialStatus = isOwner ? 'approved' : (isAdmin ? 'pending_owner' : 'pending_admin');
      const currentUser = localStorage.getItem('vmusic_user') || 'User';

      const keyObj = {
        key: key,
        createdFor: currentUser,
        createdAt: dateStr,
        status: initialStatus,
        requestedBy: currentUser
      };

      localStorage.setItem('vmusic_dev_api_key', key);
      localStorage.setItem('vmusic_dev_api_key_date', dateStr);
      localStorage.setItem('vmusic_dev_api_key_status', initialStatus);
      
      if (window.AuraApiKeys) {
        window.AuraApiKeys.saveKeyLocally(keyObj);
      }

      if (isOwner) {
        this.showToast('API Key Generated & Auto-Approved! (Owner Access)');
      } else if (isAdmin) {
        this.showToast('API Key Verified by Admin! Sent to Owner for Final Approval 👑');
      } else {
        this.showToast('API Key Submitted! Step 1: Pending Admin Verification ⏳');
      }

      await this.showApiGenerator();
    } catch (e) {
      console.error('generateApiKey error:', e);
      this.showToast('Failed to generate API Key. Please try again.');
    }
  },

  async adminCheckKey(key) {
    if (!window.AuraAuth || !window.AuraAuth.isOwnerOrAdmin()) {
      return this.showToast('Only Admins/Owners can verify keys');
    }
    if (window.AuraApiKeys) {
      await window.AuraApiKeys.setKeyStatus(key, 'pending_owner');
      this.showToast('🔍 Step 1 Done: Key Checked by Admin! Sent to Owner for Final Approval.');
      if (window.AuraState.currentView === 'home') this.showHome();
      if (window.AuraState.currentView === 'api-gen') this.showApiGenerator();
      if (window.AuraState.currentView === 'vd-admin') this.showVdAdmin();
    }
  },

  async approveApiKey(key) {
    if (!window.AuraAuth || !window.AuraAuth.isOwner()) {
      const pass = prompt('👑 Step 2 Owner Final Approval required. Enter Owner Password:');
      if (pass === 'viral#' || pass === 'viral86') {
        localStorage.setItem('vmusic_admin', 'true');
        localStorage.setItem('vmusic_role', 'owner');
      } else {
        return this.showToast('❌ Invalid Owner Password. Step 2 requires Owner Password.');
      }
    }
    if (window.AuraApiKeys) {
      await window.AuraApiKeys.setKeyStatus(key, 'approved');
      this.showToast('👑 Step 2 Done: API Key Final Approved by Owner!');
      if (window.AuraState.currentView === 'home') this.showHome();
      if (window.AuraState.currentView === 'api-gen') this.showApiGenerator();
      if (window.AuraState.currentView === 'vd-admin') this.showVdAdmin();
    }
  },

  async rejectApiKey(key) {
    if (!window.AuraAuth || !window.AuraAuth.isOwnerOrAdmin()) {
      return this.showToast('Only Owners/Admins can reject API keys');
    }
    if (window.AuraApiKeys) {
      await window.AuraApiKeys.setKeyStatus(key, 'rejected');
      this.showToast('❌ API Key Rejected / Revoked');
      if (window.AuraState.currentView === 'home') this.showHome();
      if (window.AuraState.currentView === 'api-gen') this.showApiGenerator();
      if (window.AuraState.currentView === 'vd-admin') this.showVdAdmin();
    }
  },

  async showVdAdmin() {
    window.AuraState.currentView = 'vd-admin';
    window.location.hash = 'vd-admin';
    this.setNavActive(null);
    const content = document.getElementById('content');
    this.showLoading();

    // Check if user has Owner/Admin rights or ask for password
    const isOwnerOrAdmin = window.AuraAuth && window.AuraAuth.isOwnerOrAdmin();
    if (!isOwnerOrAdmin) {
      const pass = prompt('🔐 VD Admin Approval Portal — Enter Access Password:');
      if (pass === 'viral#' || pass === 'viral86') {
        localStorage.setItem('vmusic_admin', 'true');
        localStorage.setItem('vmusic_role', 'owner');
        this.showToast('👑 Welcome Owner! Full Access Granted');
      } else if (pass === 'viral@' || pass === 'admin' || pass === 'vmusic123') {
        localStorage.setItem('vmusic_admin', 'true');
        localStorage.setItem('vmusic_role', 'admin');
        this.showToast('🔓 Welcome Admin! Step 1 Verification Access Granted');
      } else {
        this.showToast('❌ Access Denied: Incorrect Password');
        this.showHome();
        return;
      }
    }

    if (window.AuraApiKeys) await window.AuraApiKeys.syncWithRemote();

    const allKeys = window.AuraApiKeys ? window.AuraApiKeys.getAllKeys() : [];
    const isOwner = window.AuraAuth && window.AuraAuth.isOwner();

    const step1Keys = allKeys.filter(k => k.status === 'pending_admin' || k.status === 'pending');
    const step2Keys = allKeys.filter(k => k.status === 'pending_owner');
    const approvedKeys = allKeys.filter(k => k.status === 'approved');
    const rejectedKeys = allKeys.filter(k => k.status === 'rejected');

    let keyRowsHtml = allKeys.map((k) => {
      const isPendingAdmin = k.status === 'pending_admin' || k.status === 'pending';
      const isPendingOwner = k.status === 'pending_owner';
      const isApp = k.status === 'approved';
      const isRej = k.status === 'rejected';

      let statusBadge = '';
      if (isPendingAdmin) {
        statusBadge = `<span style="background:rgba(255,183,3,0.15); color:#ffb703; border:1px solid rgba(255,183,3,0.4); padding:4px 12px; border-radius:12px; font-weight:800; font-size:11px;"><i class="fas fa-search"></i> STEP 1: PENDING ADMIN CHECK</span>`;
      } else if (isPendingOwner) {
        statusBadge = `<span style="background:rgba(147,51,234,0.15); color:#c084fc; border:1px solid rgba(147,51,234,0.4); padding:4px 12px; border-radius:12px; font-weight:800; font-size:11px;"><i class="fas fa-user-shield"></i> STEP 2: PENDING OWNER APPROVAL</span>`;
      } else if (isApp) {
        statusBadge = `<span style="background:rgba(16,185,129,0.15); color:#6ee7b7; border:1px solid rgba(16,185,129,0.4); padding:4px 12px; border-radius:12px; font-weight:800; font-size:11px;"><i class="fas fa-check-circle"></i> FULLY APPROVED</span>`;
      } else {
        statusBadge = `<span style="background:rgba(239,68,68,0.15); color:#fca5a5; border:1px solid rgba(239,68,68,0.4); padding:4px 12px; border-radius:12px; font-weight:800; font-size:11px;"><i class="fas fa-times-circle"></i> REJECTED</span>`;
      }

      return `
        <div style="display:flex; justify-content:space-between; align-items:center; background:#18181b; padding:16px 20px; border-radius:12px; margin-bottom:12px; flex-wrap:wrap; gap:12px; border:1px solid #27272a; transition: 0.2s;" onmouseover="this.style.borderColor='#a855f7'" onmouseout="this.style.borderColor='#27272a'">
          <div>
            <div style="font-weight:700; color:white; font-size:14px;">Requested By: <span style="color:#c084fc;">${this.escHtml(k.createdFor || k.requestedBy || 'User')}</span></div>
            <div style="font-family:monospace; font-size:13px; color:#e4e4e7; margin:4px 0;">${k.key}</div>
            <div style="font-size:11px; color:#a1a1aa;">Date: ${k.createdAt || 'Recent'}</div>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            ${statusBadge}
            ${isPendingAdmin ? `<button onclick="window.AuraUI.adminCheckKey('${k.key}')" style="background:linear-gradient(135deg, #06b6d4, #0284c7); border:none; color:white; padding:8px 16px; border-radius:8px; font-weight:700; cursor:pointer; font-size:12px; box-shadow:0 4px 12px rgba(6,182,212,0.3);"><i class="fas fa-check-double"></i> Admin Check (Step 1)</button>` : ''}
            ${(isPendingOwner || isPendingAdmin) ? `<button onclick="window.AuraUI.approveApiKey('${k.key}')" style="background:linear-gradient(135deg, #10b981, #059669); border:none; color:white; padding:8px 16px; border-radius:8px; font-weight:700; cursor:pointer; font-size:12px; box-shadow:0 4px 12px rgba(16,185,129,0.3);"><i class="fas fa-crown"></i> Owner Final Approve (Step 2)</button>` : ''}
            ${!isRej ? `<button onclick="window.AuraUI.rejectApiKey('${k.key}')" style="background:linear-gradient(135deg, #ef4444, #dc2626); border:none; color:white; padding:8px 16px; border-radius:8px; font-weight:700; cursor:pointer; font-size:12px; box-shadow:0 4px 12px rgba(239,68,68,0.3);"><i class="fas fa-times"></i> Reject</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    if (allKeys.length === 0) {
      keyRowsHtml = `<div style="padding:40px; text-align:center; color:#a1a1aa; background:#18181b; border-radius:12px; border:1px dashed #27272a;">No developer API key requests found.</div>`;
    }

    content.innerHTML = `
      <div style="padding:40px; max-width:1100px; margin:0 auto; color:#fff; font-family:'DM Sans',sans-serif;">
        <div style="background: linear-gradient(135deg, rgba(168,85,247,0.15), rgba(99,102,241,0.15)); border: 1px solid rgba(168,85,247,0.3); padding: 24px 30px; border-radius: 16px; margin-bottom: 32px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;">
          <div>
            <h1 style="font-family:'Syne',sans-serif; font-size: 26px; margin: 0 0 6px 0; font-weight: 800; color: #fff; display: flex; align-items: center; gap: 12px;">
              <i class="fas fa-user-shield" style="color: #c084fc;"></i> VD Admin Approval Center
            </h1>
            <p style="color: #cbd5e1; font-size: 14px; margin: 0;">Password Protected Portal (Authorized Access Only)</p>
          </div>
          <div style="background: rgba(0,0,0,0.3); padding: 8px 16px; border-radius: 20px; font-family: monospace; font-size: 13px; color: #c084fc; border: 1px solid rgba(192,132,252,0.3);">
            <i class="fas fa-link"></i> Direct Link: <a href="#vd-admin" style="color:#6366f1; text-decoration:underline;">vmusicbyvd.vercel.app/#vd-admin</a>
          </div>
        </div>

        <!-- Metrics Cards -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 32px;">
          <div style="background:#18181b; border:1px solid rgba(255,183,3,0.3); padding:20px; border-radius:12px; text-align:center;">
            <div style="font-size:28px; font-weight:800; color:#ffb703;">${step1Keys.length}</div>
            <div style="font-size:12px; color:#a1a1aa; font-weight:700; text-transform:uppercase; margin-top:4px;">Step 1: Pending Admin</div>
          </div>
          <div style="background:#18181b; border:1px solid rgba(147,51,234,0.3); padding:20px; border-radius:12px; text-align:center;">
            <div style="font-size:28px; font-weight:800; color:#c084fc;">${step2Keys.length}</div>
            <div style="font-size:12px; color:#a1a1aa; font-weight:700; text-transform:uppercase; margin-top:4px;">Step 2: Pending Owner</div>
          </div>
          <div style="background:#18181b; border:1px solid rgba(16,185,129,0.3); padding:20px; border-radius:12px; text-align:center;">
            <div style="font-size:28px; font-weight:800; color:#6ee7b7;">${approvedKeys.length}</div>
            <div style="font-size:12px; color:#a1a1aa; font-weight:700; text-transform:uppercase; margin-top:4px;">Fully Approved</div>
          </div>
          <div style="background:#18181b; border:1px solid rgba(239,68,68,0.3); padding:20px; border-radius:12px; text-align:center;">
            <div style="font-size:28px; font-weight:800; color:#fca5a5;">${rejectedKeys.length}</div>
            <div style="font-size:12px; color:#a1a1aa; font-weight:700; text-transform:uppercase; margin-top:4px;">Rejected / Revoked</div>
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
          <h2 style="font-family:'Syne',sans-serif; font-size: 20px; margin: 0; font-weight: 700; display: flex; align-items: center; gap: 8px;">
            <i class="fas fa-list-check" style="color:#06b6d4;"></i> Developer API Key Requests Queue
          </h2>
          <button onclick="window.AuraUI.showVdAdmin()" style="background:#27272a; border:1px solid #3f3f46; color:#e4e4e7; padding:6px 14px; border-radius:8px; font-size:12px; font-weight:700; cursor:pointer;">
            <i class="fas fa-sync-alt"></i> Refresh Queue
          </button>
        </div>

        <div>
          ${keyRowsHtml}
        </div>
      </div>
    `;
  },
  
  copyApiKey() {
    const display = document.getElementById('api-key-display');
    if (display && display.innerText) {
      navigator.clipboard.writeText(display.innerText).then(() => {
        this.showToast('API Key Copied to Clipboard!');
      });
    }
  },

  async showOfflineLibrary() {
    window.AuraState.currentView = 'offline';
    this.setNavActive(-1);
    const content = document.getElementById('content');
    this.showLoading();

    const isOwnerOrAdmin = window.AuraAuth && window.AuraAuth.isOwnerOrAdmin();
    const songs = window.AuraOffline ? await window.AuraOffline.getAllSongs() : [];

    let songsListHtml = '';
    if (songs.length === 0) {
      songsListHtml = `
        <div style="text-align: center; padding: 60px 20px; background: var(--surface2); border-radius: 20px;">
          <i class="fas fa-wifi-slash" style="font-size: 48px; color: var(--text3); margin-bottom: 16px;"></i>
          <h3 style="margin: 0 0 8px; font-family: 'Syne', sans-serif;">No Offline Songs Saved Yet</h3>
          <p style="color: var(--text3); font-size: 14px; max-width: 400px; margin: 0 auto 20px;">
            Save tracks while online or import local MP3 files to build your offline music collection.
          </p>
        </div>
      `;
    } else {
      window.AuraState.queue = songs;
      songsListHtml = `
        <div class="results-list">
          ${songs.map((s, i) => {
            const isActive = window.AuraState.currentTrack?.id === s.id;
            return `
              <div class="row ${isActive ? 'active' : ''}" onclick="window.AuraPlayer.play(window.AuraState.queue[${i}])">
                <div class="row-num">${isActive ? this.renderWave() : i + 1}</div>
                <div class="row-main">
                  <img src="${s.thumbnail || 'assets/icon.svg'}" class="row-img" onerror="this.src='assets/icon.svg'">
                  <div class="row-title">${this.escHtml(s.title)}</div>
                </div>
                <div class="row-artist">${this.escHtml(s.artist)}</div>
                <div class="row-duration">${s.durationText || (s.isLocalFile ? 'Local MP3' : '')}</div>
                <div class="row-actions" style="display:flex;gap:8px">
                  <button class="heart-btn" title="Delete from Offline Storage" onclick="event.stopPropagation(); window.AuraOffline.removeSong('${s.id}')">
                    <i class="fas fa-trash" style="color:#ef4444"></i>
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    content.innerHTML = `
      <div style="background: linear-gradient(135deg, rgba(6, 182, 212, 0.2), rgba(147, 51, 234, 0.2)); padding: 32px; border-radius: 24px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 20px; border: 1px solid rgba(6, 182, 212, 0.3);">
        <div>
          <span style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; color: #06b6d4;">
            ${isOwnerOrAdmin ? '👑 Owner & Admin Offline Hub' : '📶 Offline Mode'}
          </span>
          <h1 style="font-size: 32px; margin: 8px 0; font-family: 'Syne', sans-serif;">Offline Music Library</h1>
          <p style="color: var(--text2); font-size: 14px; margin: 0;">
            ${songs.length} track${songs.length === 1 ? '' : 's'} stored offline for seamless playing without internet!
          </p>
        </div>
        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <label style="padding: 12px 20px; background: linear-gradient(135deg, #06b6d4, #3b82f6); border-radius: 30px; color: white; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 14px;">
            <i class="fas fa-file-audio"></i> Import Local MP3
            <input type="file" accept="audio/*" style="display:none" onchange="window.AuraOffline.importLocalFile(this.files[0])">
          </label>
          <button onclick="window.AuraOffline.toggleOfflineMode()" style="padding: 12px 20px; background: var(--surface2); border: 1px solid var(--surface3); border-radius: 30px; color: var(--text); font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 14px;">
            <i class="fas ${window.AuraOffline?.isOfflineMode ? 'fa-bolt' : 'fa-wifi'}"></i>
            ${window.AuraOffline?.isOfflineMode ? 'Offline Mode: ON' : 'Offline Mode: OFF'}
          </button>
        </div>
      </div>

      ${songsListHtml}
    `;
  },

  /* ============================================================
     MUSIC CORD REVERSING BACK NAVIGATION ENGINE
     ============================================================ */
  viewHistory: [{ view: 'home', payload: null }],
  isNavigatingBack: false,

  pushViewHistory(viewName, payload = null) {
    if (this.isNavigatingBack) return;
    const current = this.viewHistory[this.viewHistory.length - 1];
    if (!current || current.view !== viewName || JSON.stringify(current.payload) !== JSON.stringify(payload)) {
      this.viewHistory.push({ view: viewName, payload });
      if (this.viewHistory.length > 50) this.viewHistory.shift();
    }
  },

  navigateBackWithCordAnimation() {
    // 1. Trigger visual reversing animation on music cord buttons
    const btns = document.querySelectorAll('.music-cord-back-btn');
    btns.forEach(btn => {
      btn.classList.remove('reversing');
      void btn.offsetWidth; // force reflow
      btn.classList.add('reversing');
      setTimeout(() => btn.classList.remove('reversing'), 600);
    });

    // 2. Play reverse audio cord pitch sweep
    this.playCordReverseSound();

    // 3. Pop history stack & render previous view
    if (this.viewHistory.length > 1) {
      this.isNavigatingBack = true;
      this.viewHistory.pop(); // Remove current view
      const prev = this.viewHistory[this.viewHistory.length - 1];
      if (prev) {
        this.renderViewFromHistory(prev);
      } else {
        this.showHome();
      }
      setTimeout(() => { this.isNavigatingBack = false; }, 350);
    } else {
      window.history.back();
    }
  },

  playCordReverseSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(850, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.28);

      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.29);
    } catch(e) {}
  },

  renderViewFromHistory(prev) {
    if (!prev) { this.showHome(); return; }
    switch (prev.view) {
      case 'home':
        this.showHome();
        break;
      case 'liked':
        this.showLiked();
        break;
      case 'likedSingers':
        this.showLikedSingers();
        break;
      case 'likedMovies':
        this.showLikedMovies();
        break;
      case 'likedAlbums':
        this.showLikedAlbums();
        break;
      case 'podcasts':
        this.showPodcasts();
        break;
      case 'trending':
        if (window.AuraTrending) window.AuraTrending.show();
        else this.showHome();
        break;
      case 'queue':
        if (window.AuraQueue) window.AuraQueue.show();
        else this.showHome();
        break;
      case 'admin':
        this.showAdminPanel();
        break;
      case 'apiGenerator':
        this.showApiGenerator();
        break;
      case 'guide':
        this.showHome();
        break;
      case 'search':
        if (prev.payload && prev.payload.query) {
          const input = document.getElementById('search-input');
          if (input) input.value = prev.payload.query;
          if (window.AuraSearch) window.AuraSearch.run(prev.payload.query);
        } else {
          this.renderSearchDashboard();
        }
        break;
      default:
        this.showHome();
        break;
    }
  }
};

