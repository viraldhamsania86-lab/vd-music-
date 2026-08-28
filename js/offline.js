window.AuraOffline = {
  dbName: 'VMusicOfflineDB',
  dbVersion: 1,
  db: null,
  isOfflineMode: false,

  async init() {
    this.isOfflineMode = localStorage.getItem('vmusic_offline_mode') === 'true';
    try {
      await this.openDB();
    } catch (e) {
      console.warn('IndexedDB failed to open:', e);
    }
    this.setupNetworkListeners();
    this.updateOfflineUI();
  },

  openDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        return reject(new Error('IndexedDB not supported'));
      }
      const request = indexedDB.open(this.dbName, this.dbVersion);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('offline_songs')) {
          const store = db.createObjectStore('offline_songs', { keyPath: 'id' });
          store.createIndex('title', 'title', { unique: false });
          store.createIndex('artist', 'artist', { unique: false });
          store.createIndex('addedAt', 'addedAt', { unique: false });
        }
      };
      request.onsuccess = (e) => {
        this.db = e.target.result;
        resolve(this.db);
      };
      request.onerror = (e) => {
        console.error('IndexedDB open error:', e);
        reject(e);
      };
    });
  },

  setupNetworkListeners() {
    window.addEventListener('online', () => {
      this.updateOfflineUI();
      if (window.AuraUI) window.AuraUI.showToast('Internet Connection Restored 🌐');
    });
    window.addEventListener('offline', () => {
      this.updateOfflineUI();
      if (window.AuraUI) window.AuraUI.showToast('You are offline. Switching to Offline Mode 📶');
      if (window.AuraAuth && window.AuraAuth.isOwnerOrAdmin()) {
        this.toggleOfflineMode(true);
      }
    });
  },

  toggleOfflineMode(enable) {
    if (!window.AuraAuth || !window.AuraAuth.isOwnerOrAdmin()) {
      if (window.AuraUI) window.AuraUI.showToast('Offline Mode is reserved for Owners and Admins (e.g. n***3@gmail.com)');
      return;
    }
    this.isOfflineMode = enable !== undefined ? enable : !this.isOfflineMode;
    localStorage.setItem('vmusic_offline_mode', this.isOfflineMode ? 'true' : 'false');
    this.updateOfflineUI();
    if (window.AuraUI) window.AuraUI.showToast(this.isOfflineMode ? 'Offline Mode Activated ⚡' : 'Online Mode Activated 🌐');

    if (this.isOfflineMode && window.AuraState && window.AuraState.currentView === 'offline') {
      if (window.AuraUI) window.AuraUI.showOfflineLibrary();
    }
  },

  async saveSong(songData, audioBlob, thumbnailBlob) {
    if (!this.db) await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('offline_songs', 'readwrite');
      const store = tx.objectStore('offline_songs');
      const item = {
        id: String(songData.id || ('off_' + Date.now())),
        title: songData.title || 'Unknown Track',
        artist: songData.artist || 'Unknown Artist',
        thumbnail: songData.thumbnail || '',
        duration: songData.duration || 0,
        durationText: songData.durationText || '00:00',
        audioBlob: audioBlob || null,
        thumbnailBlob: thumbnailBlob || null,
        addedAt: Date.now(),
        isLocalFile: !!songData.isLocalFile
      };
      const req = store.put(item);
      req.onsuccess = () => resolve(item);
      req.onerror = (e) => reject(e);
    });
  },

  async getSong(id) {
    if (!this.db) await this.openDB();
    return new Promise((resolve) => {
      const tx = this.db.transaction('offline_songs', 'readonly');
      const store = tx.objectStore('offline_songs');
      const req = store.get(String(id));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
  },

  async getAllSongs() {
    if (!this.db) await this.openDB();
    return new Promise((resolve) => {
      const tx = this.db.transaction('offline_songs', 'readonly');
      const store = tx.objectStore('offline_songs');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  },

  async removeSong(id) {
    if (!this.db) await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('offline_songs', 'readwrite');
      const store = tx.objectStore('offline_songs');
      const req = store.delete(String(id));
      req.onsuccess = () => {
        if (window.AuraUI) window.AuraUI.showToast('Removed track from Offline Storage');
        if (window.AuraState && window.AuraState.currentView === 'offline') {
          if (window.AuraUI) window.AuraUI.showOfflineLibrary();
        }
        resolve(true);
      };
      req.onerror = (e) => reject(e);
    });
  },

  async downloadTrackForOffline(song) {
    if (!window.AuraAuth || !window.AuraAuth.isOwnerOrAdmin()) {
      if (window.AuraUI) window.AuraUI.showToast('Offline Downloads are available for Owners & Admins');
      return;
    }
    if (!song || !song.id) return;

    if (window.AuraUI) window.AuraUI.showToast(`Downloading "${song.title}" for offline playback... ⏳`);

    try {
      // 1. Try to fetch audio stream if custom or streamable, otherwise store song metadata
      let audioBlob = null;
      let thumbnailBlob = null;

      if (song.audioUrl) {
        try {
          const resp = await fetch(song.audioUrl);
          if (resp.ok) audioBlob = await resp.blob();
        } catch (e) {
          console.warn('Audio fetch direct failed:', e);
        }
      }

      if (song.thumbnail) {
        try {
          const tResp = await fetch(song.thumbnail);
          if (tResp.ok) thumbnailBlob = await tResp.blob();
        } catch (e) {}
      }

      await this.saveSong(song, audioBlob, thumbnailBlob);
      if (window.AuraUI) window.AuraUI.showToast(`Saved "${song.title}" to Offline Library! ⚡`);
    } catch (err) {
      console.error('Download track error:', err);
      if (window.AuraUI) window.AuraUI.showToast(`Could not download "${song.title}". Saved track info.`);
    }
  },

  async importLocalFile(file) {
    if (!file) return;
    const title = file.name.replace(/\.[^/.]+$/, "");
    const audioBlob = file;
    const songData = {
      id: 'local_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      title: title,
      artist: 'Local Upload',
      thumbnail: 'assets/icon.svg',
      duration: 0,
      durationText: 'Local MP3',
      isLocalFile: true
    };
    await this.saveSong(songData, audioBlob);
    if (window.AuraUI) window.AuraUI.showToast(`Imported "${title}" into Offline Library! 🎵`);
    if (window.AuraState && window.AuraState.currentView === 'offline') {
      if (window.AuraUI) window.AuraUI.showOfflineLibrary();
    }
  },

  updateOfflineUI() {
    const isOnline = navigator.onLine;
    const badge = document.getElementById('offline-status-badge');
    const toggleBtn = document.getElementById('offline-mode-toggle-btn');
    const sidebarOfflineItem = document.getElementById('sidebar-offline-item');

    if (sidebarOfflineItem && window.AuraAuth) {
      sidebarOfflineItem.style.display = window.AuraAuth.isOwnerOrAdmin() ? 'flex' : 'none';
    }

    if (toggleBtn && window.AuraAuth) {
      toggleBtn.style.display = window.AuraAuth.isOwnerOrAdmin() ? 'inline-flex' : 'none';
      if (this.isOfflineMode) {
        toggleBtn.classList.add('active');
        toggleBtn.innerHTML = '<i class="fas fa-bolt"></i> Offline Mode: ON';
      } else {
        toggleBtn.classList.remove('active');
        toggleBtn.innerHTML = '<i class="fas fa-wifi"></i> Offline Mode: OFF';
      }
    }

    if (badge) {
      if (!isOnline || this.isOfflineMode) {
        badge.style.display = 'inline-flex';
        badge.innerHTML = `<i class="fas fa-wifi-slash"></i> Offline ${window.AuraAuth && window.AuraAuth.isOwnerOrAdmin() ? '(Admin Access Active)' : ''}`;
        badge.className = 'offline-badge active';
      } else {
        badge.style.display = 'none';
      }
    }
  }
};
