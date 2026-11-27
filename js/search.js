window.AuraSearch = {
  isLongFilter: false,
  isOriginalOnly: false,
  sort: 'relevance',
  activeFilterType: null,

  setSort(type) {
    this.sort = type;
    document.querySelectorAll('.sort-btn').forEach(btn => {
      if (btn.id.includes('sort-')) {
        btn.classList.toggle('active', btn.id.includes(type));
      }
    });
    this.run();
  },

  toggleLongFilter() {
    this.isLongFilter = !this.isLongFilter;
    document.querySelectorAll('.sort-btn').forEach(btn => {
      if (btn.id.includes('filter-long')) {
        btn.classList.toggle('active', this.isLongFilter);
      }
    });
    this.run();
  },

  toggleOriginalFilter() {
    this.isOriginalOnly = !this.isOriginalOnly;
    window.AuraUI?.showToast(this.isOriginalOnly ? '✨ Original Only Mode Enabled' : 'All Tracks Mode');
    this.run();
  },

  setFilterType(type) {
    if (this.activeFilterType === type) {
      this.activeFilterType = null;
    } else {
      this.activeFilterType = type;
    }
    
    document.querySelectorAll('.filter-type-btn').forEach(btn => {
      btn.classList.toggle('active', btn.id === `filter-type-${this.activeFilterType}`);
    });
    this.run();
  },

  init() {
    const input = document.getElementById('search-input');
    const dropdown = document.getElementById('search-dropdown');
    const form = document.getElementById('search-form');
    const searchBtn = document.getElementById('search-btn');

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.run();
      });
    }

    if (searchBtn) {
      searchBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.run();
      });
      searchBtn.addEventListener('touchend', (e) => {
        e.preventDefault();
        this.run();
      });
    }

    if (!input || !dropdown) return;

    // Show dropdown on focus
    input.addEventListener('focus', () => {
      this.showDropdown();
    });

    // Show dropdown on click
    input.addEventListener('click', (e) => {
      e.stopPropagation();
      this.showDropdown();
    });

    // Update dropdown content as user types (debounced for buttery smooth typing)
    let inputDebounceTimer = null;
    input.addEventListener('input', () => {
      clearTimeout(inputDebounceTimer);
      inputDebounceTimer = setTimeout(() => this.showDropdown(), 60);
    });

    // Support keydown and keyup for Android soft keyboards
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.hideDropdown();
      } else if (e.key === 'Enter' || e.keyCode === 13 || e.which === 13) {
        e.preventDefault();
        this.run();
      }
    });

    input.addEventListener('keyup', (e) => {
      if (e.key === 'Enter' || e.keyCode === 13 || e.which === 13) {
        e.preventDefault();
        this.run();
      }
    });

    // Hide dropdown when clicking outside
    document.addEventListener('click', (e) => {
      const searchBar = document.querySelector('.search-bar');
      if (searchBar && !searchBar.contains(e.target)) {
        this.hideDropdown();
      }
    });
  },

  async run(autoplay = false) {
    const input = document.getElementById('search-input');
    const q = input ? input.value.trim() : '';
    
    // If query is empty, gracefully open search dashboard & focus
    if (!q) {
      this.focus();
      return;
    }

    // Dismiss soft keyboard on Android / mobile
    if (input) {
      input.blur();
    }

    this.hideDropdown();

    // Close sidebar on mobile if open
    if (window.AuraUI && window.AuraUI.toggleSidebar && document.querySelector('.sidebar.open')) {
      window.AuraUI.toggleSidebar(false);
    }

    window.AuraUI.showLoading();
    window.AuraState.currentView = 'search';
    window.AuraUI.pushViewHistory('search', { query: q });
    window.AuraUI.setNavActive(1);

    try {
      const items = await window.AuraAPI.search(q, this.isLongFilter);
      this.saveRecentSearch(q); // Save search query
      window.AuraState.queue = items;
      window.AuraUI.renderResults(items, q);
      if (autoplay && items.length > 0) {
        window.AuraPlayer.playFromQueue(0);
      }
    } catch (e) {
      console.error(e);
      window.AuraUI.showToast('Search failed');
    }
  },

  handleKey(e) {
    if (e.key === 'Enter' || e.keyCode === 13 || e.which === 13) {
      e.preventDefault();
      this.run();
    }
  },

  focus() {
    const input = document.getElementById('search-input');
    if (input) {
      input.focus();
    }
    window.AuraState.currentView = 'search';
    window.AuraUI.setNavActive(1);
    window.AuraUI.renderSearchDashboard();
    this.showDropdown();
    if (window.AuraUI && window.AuraUI.toggleSidebar && document.querySelector('.sidebar.open')) {
      window.AuraUI.toggleSidebar(false);
    }
  },

  quick(term, autoplay = false) {
    const input = document.getElementById('search-input');
    if (input) input.value = term;
    this.run(autoplay);
  },

  playResult(i) {
    window.AuraPlayer.playFromQueue(i);
  },

  saveRecentSearch(query) {
    if (!query) return;
    let searches = this.getRecentSearches();
    searches = searches.filter(s => s.toLowerCase() !== query.toLowerCase());
    searches.unshift(query);
    searches = searches.slice(0, 8); // Keep last 8 searches
    localStorage.setItem('vmusic_recent_searches', JSON.stringify(searches));
  },

  getRecentSearches() {
    try {
      const data = localStorage.getItem('vmusic_recent_searches');
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },

  deleteRecentSearch(query, event) {
    if (event) event.stopPropagation();
    let searches = this.getRecentSearches();
    searches = searches.filter(s => s !== query);
    localStorage.setItem('vmusic_recent_searches', JSON.stringify(searches));
    
    // Refresh UI
    this.showDropdown();
    if (window.AuraState.currentView === 'search') {
      window.AuraUI.renderSearchDashboard();
    }
  },

  clearRecentSearches() {
    localStorage.removeItem('vmusic_recent_searches');
    this.hideDropdown();
    if (window.AuraState.currentView === 'search') {
      window.AuraUI.renderSearchDashboard();
    }
  },

  clearRecentSearchesFromDropdown() {
    localStorage.removeItem('vmusic_recent_searches');
    this.hideDropdown();
    if (window.AuraState.currentView === 'search') {
      window.AuraUI.renderSearchDashboard();
    }
  },

  showDropdown() {
    const input = document.getElementById('search-input');
    const dropdown = document.getElementById('search-dropdown');
    if (!input || !dropdown) return;

    const query = input.value.trim().toLowerCase();
    let searches = this.getRecentSearches();

    if (query) {
      searches = searches.filter(s => s.toLowerCase().includes(query));
    }

    if (searches.length === 0) {
      dropdown.style.display = 'none';
      return;
    }

    let html = `
      <div class="search-dropdown-header">
        <span>Recent Searches</span>
        <button class="search-dropdown-clear" onclick="event.stopPropagation(); window.AuraSearch.clearRecentSearchesFromDropdown()">Clear All</button>
      </div>
    `;

    searches.forEach(s => {
      const escQuery = this.escHtml(s);
      const safeQuery = s.replace(/'/g, "\\'").replace(/"/g, "&quot;");
      html += `
        <div class="search-dropdown-item" onclick="window.AuraSearch.quick('${safeQuery}')">
          <div class="item-left">
            <i class="fas fa-history"></i>
            <span class="item-text">${escQuery}</span>
          </div>
          <button class="delete-btn" onclick="event.stopPropagation(); window.AuraSearch.deleteRecentSearch('${safeQuery}', event)">
            <i class="fas fa-times"></i>
          </button>
        </div>
      `;
    });

    dropdown.innerHTML = html;
    dropdown.style.display = 'flex';
  },

  hideDropdown() {
    const dropdown = document.getElementById('search-dropdown');
    if (dropdown) {
      dropdown.style.display = 'none';
    }
  },

  escHtml(s) {
    if (!s) return '';
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
};
