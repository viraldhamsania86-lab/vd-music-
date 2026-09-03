window.AuraVibe = {
  presets: {
    'None': {
      name: 'Global Default',
      emoji: '🌐',
      accent: '#a855f7',
      accent2: '#6366f1',
      ambientRgb: '168, 85, 247',
      query: 'trending global hits 2025'
    },
    'India': {
      name: 'India Vibe',
      emoji: '🇮🇳',
      accent: '#ff9933',
      accent2: '#128807',
      ambientRgb: '255, 153, 51',
      query: 'trending bollywood songs hindi latest 2025'
    },
    'USA': {
      name: 'USA Hits',
      emoji: '🇺🇸',
      accent: '#3b82f6',
      accent2: '#ef4444',
      ambientRgb: '59, 130, 246',
      query: 'billboard hot 100 pop hip hop trending latest 2025'
    },
    'Japan': {
      name: 'Neo-Tokyo',
      emoji: '🇯🇵',
      accent: '#ff2e93',
      accent2: '#ff758f',
      ambientRgb: '255, 46, 147',
      query: 'jpop trending anime soundtracks jrock latest 2025'
    },
    'South Korea': {
      name: 'K-Seoul',
      emoji: '🇰🇷',
      accent: '#ff007f',
      accent2: '#00d2ff',
      ambientRgb: '255, 0, 127',
      query: 'kpop trending bts blackpink newjeans latest 2025'
    },
    'Brazil': {
      name: 'Samba Pulse',
      emoji: '🇧🇷',
      accent: '#fedf00',
      accent2: '#009739',
      ambientRgb: '0, 151, 57',
      query: 'samba pagode funk carioca sertanejo hits 2025'
    },
    'Germany': {
      name: 'Berlin Techno',
      emoji: '🇩🇪',
      accent: '#ffcc00',
      accent2: '#dd0000',
      ambientRgb: '255, 204, 0',
      query: 'berlin techno electronic music club mix 2025'
    },
    'United Kingdom': {
      name: 'UK Garage & Drill',
      emoji: '🇬🇧',
      accent: '#005ea5',
      accent2: '#df2020',
      ambientRgb: '0, 94, 165',
      query: 'uk charts pop drill garage rock latest 2025'
    },
    'Spain': {
      name: 'Latin Fire',
      emoji: '🇪🇸',
      accent: '#ffc400',
      accent2: '#ea2027',
      ambientRgb: '234, 32, 39',
      query: 'reggaeton trending songs pop latino hits 2025'
    },
    'Canada': {
      name: 'Maple Indie',
      emoji: '🇨🇦',
      accent: '#ff3838',
      accent2: '#ffb3b3',
      ambientRgb: '255, 56, 56',
      query: 'canadian indie pop rap top hits drake 2025'
    }
  },

  activeVibeSongs: [],

  init() {
    try {
      const saved = localStorage.getItem('vmusic_country');
      if (saved) {
        this.applyVibe(saved, false);
      }
    } catch (e) {
      console.warn('LocalStorage not available:', e);
    }
  },

  getVibe(country) {
    if (this.presets[country]) {
      return this.presets[country];
    }
    return this.generateCustomVibe(country);
  },

  generateCustomVibe(country) {
    let hash = 0;
    for (let i = 0; i < country.length; i++) {
      hash = country.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue1 = Math.abs(hash) % 360;
    const hue2 = (hue1 + 130) % 360;

    const accent = `hsl(${hue1}, 95%, 60%)`;
    const accent2 = `hsl(${hue2}, 95%, 55%)`;

    const s = 0.95, l = 0.60;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((hue1 / 60) % 2 - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (0 <= hue1 && hue1 < 60) { r = c; g = x; b = 0; }
    else if (60 <= hue1 && hue1 < 120) { r = x; g = c; b = 0; }
    else if (120 <= hue1 && hue1 < 180) { r = 0; g = c; b = x; }
    else if (180 <= hue1 && hue1 < 240) { r = 0; g = x; b = c; }
    else if (240 <= hue1 && hue1 < 300) { r = x; g = 0; b = c; }
    else if (300 <= hue1 && hue1 < 360) { r = c; g = 0; b = x; }

    const rVal = Math.round((r + m) * 255);
    const gVal = Math.round((g + m) * 255);
    const bVal = Math.round((b + m) * 255);
    const ambientRgb = `${rVal}, ${gVal}, ${bVal}`;

    return {
      name: `${country} Vibe`,
      emoji: '🎵',
      accent,
      accent2,
      ambientRgb,
      query: `trending ${country} songs pop music hits 2025`
    };
  },

  getCountryCode(country) {
    if (!country || country === 'None' || country === 'Global') return 'ALL';
    const codes = {
      'India': 'IND',
      'USA': 'USA',
      'United States': 'USA',
      'Japan': 'JPN',
      'South Korea': 'KOR',
      'Brazil': 'BRA',
      'Germany': 'GER',
      'United Kingdom': 'UK',
      'Spain': 'ESP',
      'Canada': 'CAN'
    };
    return codes[country] || country.substring(0, 3).toUpperCase();
  },

  applyVibe(country, refreshHome = true) {
    const vibe = this.getVibe(country);
    
    document.documentElement.style.setProperty('--accent', vibe.accent);
    document.documentElement.style.setProperty('--accent2', vibe.accent2);
    document.documentElement.style.setProperty('--ambient-rgb', vibe.ambientRgb);

    const vibeBtn = document.getElementById('vibe-btn');
    if (vibeBtn) {
      const isGlobal = (country === 'None' || !country || country === 'Global');
      const emoji = isGlobal ? '🌐' : (vibe.emoji || '🎵');
      const code = this.getCountryCode(country);
      
      vibeBtn.innerHTML = `
        <div class="vibe-btn-glow"></div>
        <span class="vibe-globe-icon">${emoji}</span>
        <span class="vibe-country-code">${code}</span>
        <span class="vibe-radar-pulse" style="background:${vibe.accent}; box-shadow:0 0 8px ${vibe.accent};"></span>
      `;
      vibeBtn.title = `Current Vibe: ${vibe.name || 'Global'} (Tap to change)`;
      vibeBtn.style.borderColor = vibe.accent || 'rgba(168, 85, 247, 0.4)';
      vibeBtn.style.boxShadow = `0 0 14px rgba(${vibe.ambientRgb || '168, 85, 247'}, 0.35)`;
    }

    if (refreshHome && window.AuraState.currentView === 'home') {
      window.AuraUI.showHome();
    }
  },

  selectVibe(country) {
    if (!country) return;
    try {
      localStorage.setItem('vmusic_country', country);
    } catch (e) {
      console.warn('LocalStorage setItem failed:', e);
    }
    this.applyVibe(country, true);
    
    const overlay = document.getElementById('vibe-picker-overlay');
    if (overlay) {
      overlay.style.opacity = '0';
      setTimeout(() => overlay.remove(), 300);
    }
    
    if (window.AuraUI && window.AuraUI.showToast) {
      window.AuraUI.showToast(`Musical vibe set to ${country}!`);
    }
  },

  showVibePicker() {
    if (document.getElementById('vibe-picker-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'vibe-picker-overlay';

    let hasVibe = false;
    try {
      hasVibe = !!localStorage.getItem('vmusic_country');
    } catch (e) {}

    const closeBtnHtml = hasVibe ? 
      `<button onclick="document.getElementById('vibe-picker-overlay').remove()" style="position:absolute; top:20px; right:20px; background:none; border:none; color:var(--text3); font-size:18px; cursor:pointer;"><i class="fas fa-times"></i></button>` : '';

    overlay.innerHTML = `
      <div class="vibe-picker-card">
        ${closeBtnHtml}
        <h2 style="font-family:'Syne',sans-serif; font-size:26px; margin:0 0 8px; font-weight:700; color:white;">Select Country Vibe</h2>
        <p style="color:var(--text2); font-size:14px; margin-bottom:24px;">Choose a country to personalize your colors, style, and trending music feed.</p>
        
        <div class="vibe-grid">
          ${Object.entries(this.presets).map(([country, config]) => `
            <div class="vibe-option" style="--opt-accent: ${config.accent}" onclick="window.AuraVibe.selectVibe('${country}')">
              <span class="vibe-option-emoji">${config.emoji}</span>
              <div class="vibe-option-name">${country}</div>
              <div class="vibe-option-desc">${config.name}</div>
            </div>
          `).join('')}
        </div>

        <div style="border-top:1px solid rgba(255,255,255,0.06); padding-top:20px;">
          <h4 style="margin:0 0 8px; font-size:13px; font-weight:600; text-transform:uppercase; letter-spacing:1px; color:var(--accent);">Or enter custom country</h4>
          <div class="vibe-custom-input-group">
            <input type="text" id="vibe-custom-country" placeholder="e.g. Jamaica, France, Australia..." class="vibe-custom-input" onkeydown="if(event.key==='Enter') window.AuraVibe.selectCustomVibe()">
            <button onclick="window.AuraVibe.selectCustomVibe()" class="vibe-submit-btn">Apply Vibe</button>
          </div>
        </div>
      </div>
    `;

    if (!document.getElementById('vibe-picker-styles')) {
      const style = document.createElement('style');
      style.id = 'vibe-picker-styles';
      style.textContent = `
        #vibe-picker-overlay {
          position: fixed;
          inset: 0;
          background: rgba(3, 4, 6, 0.85);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10000;
          animation: fadeIn 0.3s ease;
        }
        .vibe-picker-card {
          background: linear-gradient(145deg, rgba(16, 20, 30, 0.9), rgba(8, 10, 15, 0.95));
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 24px;
          padding: 32px;
          max-width: 580px;
          width: 90%;
          max-height: 85vh;
          overflow-y: auto;
          box-shadow: 0 30px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05);
          animation: slideUp 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
          position: relative;
        }
        .vibe-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }
        .vibe-option {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.05);
          border-radius: 16px;
          padding: 20px 12px;
          text-align: center;
          cursor: pointer;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .vibe-option:hover {
          background: rgba(255,255,255,0.08);
          border-color: var(--opt-accent);
          transform: translateY(-4px);
          box-shadow: 0 10px 24px rgba(0,0,0,0.4), 0 0 15px rgba(255, 255, 255, 0.05);
        }
        .vibe-option-emoji {
          font-size: 36px;
          margin-bottom: 10px;
          display: block;
        }
        .vibe-option-name {
          font-size: 14px;
          font-weight: 700;
          color: var(--text);
        }
        .vibe-option-desc {
          font-size: 11px;
          color: var(--text2);
          margin-top: 4px;
          opacity: 0.8;
        }
        .vibe-custom-input-group {
          display: flex;
          gap: 10px;
          margin-top: 12px;
        }
        .vibe-custom-input {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.1);
          padding: 14px 18px;
          border-radius: 12px;
          color: #fff;
          outline: none;
          font-size: 14px;
          transition: all 0.3s;
        }
        .vibe-custom-input:focus {
          border-color: var(--accent);
          background: rgba(255,255,255,0.07);
        }
        .vibe-submit-btn {
          background: linear-gradient(135deg, var(--accent), var(--accent2));
          border: none;
          color: #fff;
          padding: 14px 28px;
          border-radius: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.3s;
        }
        .vibe-submit-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(var(--ambient-rgb), 0.4);
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(overlay);
    
    setTimeout(() => {
      document.getElementById('vibe-custom-country')?.focus();
    }, 100);
  },

  selectCustomVibe() {
    const input = document.getElementById('vibe-custom-country');
    const value = input?.value.trim();
    if (!value) return;
    const capitalized = value.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    this.selectVibe(capitalized);
  },

  async fetchAndRenderVibeSongs() {
    let country = null;
    try {
      country = localStorage.getItem('vmusic_country');
    } catch (e) {}
    if (!country) return;

    const grid = document.getElementById('vibe-songs-grid');
    if (!grid) return;

    grid.innerHTML = this.renderVibeSkeletons();

    try {
      const vibe = this.getVibe(country);
      const items = await window.AuraAPI.search(vibe.query, 'relevance');
      
      if (!items || items.length === 0) {
        grid.innerHTML = `<p style="grid-column:1/-1; text-align:center; color:var(--text3); padding:20px;">No songs found for this vibe query.</p>`;
        return;
      }

      this.activeVibeSongs = items;
      
      grid.innerHTML = items.slice(0, 10).map((item, i) => {
        const isActive = window.AuraState.currentTrack?.id === item.id;
        return `
          <div class="result-card vibe-song-card ${isActive ? 'active' : ''}" onclick="window.AuraVibe.playVibeTrack(${i})" style="position:relative; overflow:hidden;">
            <div style="position:relative;">
              <img src="${item.thumbnail}" alt="" style="width:100%; border-radius:12px; aspect-ratio:16/9; object-fit:cover;">
              <div class="play-overlay" onclick="event.stopPropagation(); window.AuraVibe.playVibeTrack(${i})">
                <i class="fas fa-play"></i>
              </div>
            </div>
            <div class="result-info" style="margin-top:10px;">
              <div class="result-title" style="font-weight:600; font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--text);">${window.AuraUI.escHtml(item.title)}</div>
              <div class="result-artist" style="font-size:12px; color:var(--text2); margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${window.AuraUI.escHtml(item.artist)}</div>
            </div>
          </div>
        `;
      }).join('');
    } catch (e) {
      console.error('Failed to fetch vibe songs:', e);
      grid.innerHTML = `<p style="grid-column:1/-1; text-align:center; color:var(--text3); padding:20px;">Failed to load vibe playlist. Check connection.</p>`;
    }
  },

  renderVibeSkeletons() {
    let html = '';
    for (let i = 0; i < 5; i++) {
      html += `
        <div style="display:flex; flex-direction:column; gap:10px;">
          <div style="width:100%; aspect-ratio:16/9; background:linear-gradient(90deg, var(--surface2) 25%, var(--surface3) 50%, var(--surface2) 75%); background-size:200% 100%; animation:shimmer-load 1.5s infinite ease-in-out; border-radius:12px;"></div>
          <div style="height:14px; width:80%; background:linear-gradient(90deg, var(--surface2) 25%, var(--surface3) 50%, var(--surface2) 75%); background-size:200% 100%; animation:shimmer-load 1.5s infinite ease-in-out; border-radius:4px;"></div>
          <div style="height:12px; width:50%; background:linear-gradient(90deg, var(--surface2) 25%, var(--surface3) 50%, var(--surface2) 75%); background-size:200% 100%; animation:shimmer-load 1.5s infinite ease-in-out; border-radius:4px;"></div>
        </div>
      `;
    }
    return html;
  },

  playVibeSongs() {
    if (this.activeVibeSongs && this.activeVibeSongs.length > 0) {
      window.AuraState.queue = [...this.activeVibeSongs];
      window.AuraPlayer.playFromQueue(0);
    }
  },

  playVibeTrack(index) {
    if (this.activeVibeSongs && this.activeVibeSongs[index]) {
      window.AuraState.queue = [...this.activeVibeSongs];
      window.AuraPlayer.playFromQueue(index);
    }
  }
};
