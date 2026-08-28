window.AuraTrending = {
  currentCategory: 'all',
  
  categories: {
    all: { name: '🔥 Trending Now', q: 'top global music hits 2024' },
    bollywood: { name: '🎬 Bollywood Hits', q: 'best of arijit singh romance hits' },
    bhakti: { name: '🕉️ Devotional', q: 'famous hindu bhakti songs bhajans' },
    pop: { name: '🎵 Pop Hits', q: 'billboard hot 100 pop hits' },
    rock: { name: '🎸 Classic Rock', q: 'classic rock anthems top hits' },
    lofi: { name: '☕ Lofi Beats', q: 'lofi hip hop study beats' }
  },

  async show() {
    window.AuraState.currentView = 'trending';
    window.AuraUI.pushViewHistory('trending');
    window.AuraUI.setNavActive(1); // Set search/explore active
    
    // Highlight sidebar nav item if active
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.id === 'nav-trending');
    });

    const content = document.getElementById('content');
    if (!content) return;

    this.renderLayout(content);
    await this.loadCategory(this.currentCategory);
  },

  renderLayout(container) {
    let catsHtml = '';
    for (const [key, cat] of Object.entries(this.categories)) {
      const isActive = this.currentCategory === key;
      catsHtml += `
        <button class="trending-cat-btn ${isActive ? 'active' : ''}" onclick="window.AuraTrending.selectCategory('${key}')">${cat.name}</button>
      `;
    }

    container.innerHTML = `
      <div class="trending-header">
        <div class="trending-header-left">
          <span class="trending-fire-icon">🔥</span>
          <h1>Trending Charts</h1>
        </div>
        <div class="trending-refresh-info">
          <div class="trending-refresh-dot"></div>
          <span>Updated dynamically</span>
          <button id="trending-refresh-btn" class="trending-refresh-btn" onclick="window.AuraTrending.refresh()"><i class="fas fa-sync-alt"></i> Refresh</button>
        </div>
      </div>

      <div class="trending-categories">
        ${catsHtml}
      </div>

      <div style="margin-bottom: 24px;">
        <button class="trending-play-all" onclick="window.AuraTrending.playAll()"><i class="fas fa-play"></i> Play All</button>
      </div>

      <div id="trending-content">
        <!-- Songs will be loaded here -->
      </div>
    `;
  },

  async selectCategory(key) {
    this.currentCategory = key;
    this.show();
  },

  async refresh() {
    const btn = document.getElementById('trending-refresh-btn');
    if (btn) btn.classList.add('spinning');
    await this.loadCategory(this.currentCategory);
    if (btn) btn.classList.remove('spinning');
  },

  async loadCategory(key) {
    const listContainer = document.getElementById('trending-content');
    if (!listContainer) return;

    // Render skeleton loading
    listContainer.innerHTML = `
      <div class="trending-skeleton">
        ${Array(8).fill(0).map(() => `
          <div class="trending-skeleton-row">
            <div class="skeleton-rank"></div>
            <div class="skeleton-thumb"></div>
            <div class="skeleton-info">
              <div class="skeleton-title"></div>
              <div class="skeleton-artist"></div>
            </div>
            <div class="skeleton-dur"></div>
          </div>
        `).join('')}
      </div>
    `;

    try {
      const cat = this.categories[key];
      // Fetch trending songs using search API
      const items = await window.AuraAPI.search(cat.q, false);
      this.songs = items;

      if (!items || items.length === 0) {
        listContainer.innerHTML = `
          <div class="trending-empty">
            <i class="fas fa-music"></i>
            <p>No trending songs found</p>
            <small>Please check your connection and try again.</small>
          </div>
        `;
        return;
      }

      listContainer.innerHTML = `
        <div class="trending-list">
          ${items.map((item, i) => {
            const isActive = window.AuraState.currentTrack?.id === item.id;
            const formattedDuration = typeof item.duration === 'number' ? this.formatSeconds(item.duration) : (item.duration || '0:00');
            return `
              <div class="trending-row ${isActive ? 'active' : ''}" onclick="window.AuraTrending.playSong(${i})">
                <div class="trending-rank">
                  ${i + 1}
                  ${i < 3 ? `<span class="trending-rank-medal">🏆</span>` : ''}
                </div>
                <img src="${item.thumbnail}" class="trending-thumb" onerror="this.src='https://i.ytimg.com/vi/placeholder/mqdefault.jpg'">
                <div class="trending-info">
                  <div class="trending-title">${this.escHtml(item.title)}</div>
                  <div class="trending-artist">${this.escHtml(item.artist || 'Unknown Artist')}</div>
                </div>
                <div></div>
                <div class="trending-duration">${formattedDuration}</div>
                <div class="trending-actions">
                  <button class="trending-action-btn" onclick="event.stopPropagation(); window.AuraTrending.toggleLike(${i}, this)"><i class="far fa-heart"></i></button>
                  <button class="trending-action-btn" onclick="event.stopPropagation(); window.AuraTrending.addToQueue(${i})"><i class="fas fa-plus"></i></button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } catch (e) {
      console.error(e);
      listContainer.innerHTML = `
        <div class="trending-empty">
          <i class="fas fa-exclamation-triangle" style="color: #ef4444;"></i>
          <p>Failed to load trending charts</p>
          <small>${e.message || 'Connection timeout'}</small>
        </div>
      `;
    }
  },

  playSong(i) {
    if (this.songs && this.songs[i]) {
      window.AuraState.queue = this.songs;
      window.AuraPlayer.playFromQueue(i);
      this.updateActiveRow();
    }
  },

  playAll() {
    if (this.songs && this.songs.length > 0) {
      window.AuraState.queue = this.songs;
      window.AuraPlayer.playFromQueue(0);
      this.updateActiveRow();
    }
  },

  addToQueue(i) {
    if (this.songs && this.songs[i]) {
      window.AuraState.queue.push(this.songs[i]);
      window.AuraUI.showToast('Added to queue: ' + this.songs[i].title);
    }
  },

  toggleLike(i, btn) {
    if (this.songs && this.songs[i]) {
      const song = this.songs[i];
      const playlist = window.AuraState.playlists['Liked Songs'] || [];
      const index = playlist.findIndex(s => s.id === song.id);
      
      if (index > -1) {
        playlist.splice(index, 1);
        btn.innerHTML = '<i class="far fa-heart"></i>';
        window.AuraUI.showToast('Removed from Liked Songs');
      } else {
        playlist.push(song);
        btn.innerHTML = '<i class="fas fa-heart" style="color: #ff2d55;"></i>';
        window.AuraUI.showToast('Added to Liked Songs');
      }
      window.AuraState.playlists['Liked Songs'] = playlist;
      window.AuraState.save();
    }
  },

  updateActiveRow() {
    document.querySelectorAll('.trending-row').forEach((row, i) => {
      if (this.songs && this.songs[i]) {
        const isActive = window.AuraState.currentTrack?.id === this.songs[i].id;
        row.classList.toggle('active', isActive);
      }
    });
  },

  formatSeconds(secs) {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  },

  escHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
};
