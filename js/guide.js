/* ============================================================
   VMUSIC AI MUSIC GUIDE ENGINE (With Super Vocal Listener & Crazy Animation)
   ============================================================ */

window.AuraGuide = {
  isEnjoyingMode: true, // Enabled by default for max vibe!
  isListening: false,
  recognition: null,
  particleInterval: null,
  retryCount: 0,

  getUserName() {
    return localStorage.getItem('vmusic_user') || 'Music Maestro 🎧';
  },

  curatedDatabase: {
    workout: {
      vibe: "⚡ High Energy Workout & Gym Bangers",
      reply: "Ready to push your limits? Here are high-octane tracks guaranteed to fuel your workout session! 🔥",
      tracks: [
        { title: "Cheques", artist: "Shubh", query: "Cheques Shubh" },
        { title: "Believer", artist: "Imagine Dragons", query: "Believer Imagine Dragons" },
        { title: "Desi Kalakaar", artist: "Yo Yo Honey Singh", query: "Desi Kalakaar Yo Yo Honey Singh" },
        { title: "Till I Collapse", artist: "Eminem", query: "Till I Collapse Eminem" },
        { title: "Winning Speech", artist: "Karan Aujla", query: "Winning Speech Karan Aujla" }
      ]
    },
    lofi: {
      vibe: "🌙 Late Night Lo-Fi & Chill Vibes",
      reply: "Dim the lights and unwind. Here are soothing, smooth tracks for late nights, studying, or relaxing 🎧",
      tracks: [
        { title: "Choo Lo", artist: "The Local Train", query: "Choo Lo The Local Train" },
        { title: "Pasoori", artist: "Ali Sethi, Shae Gill", query: "Pasoori Ali Sethi" },
        { title: "Aasa Kooda", artist: "Sai Abhyankkar", query: "Aasa Kooda Sai Abhyankkar" },
        { title: "Starboy (Lo-Fi)", artist: "The Weeknd", query: "Starboy Lofi The Weeknd" },
        { title: "Softly", artist: "Karan Aujla", query: "Softly Karan Aujla" }
      ]
    },
    romantic: {
      vibe: "❤️ Heartfelt Love Songs & Melodies",
      reply: "Feel the love! Here are soulful romantic hits to brighten your heart 💕",
      tracks: [
        { title: "Kesariya", artist: "Arijit Singh", query: "Kesariya Brahmastra Arijit Singh" },
        { title: "Ve Haaniyaan", artist: "Danny", query: "Ve Haaniyaan Danny" },
        { title: "Sajni", artist: "Arijit Singh", query: "Sajni Laapataa Ladies Arijit Singh" },
        { title: "Tum Hi Ho", artist: "Arijit Singh", query: "Tum Hi Ho Aashiqui 2" },
        { title: "Perfect", artist: "Ed Sheeran", query: "Perfect Ed Sheeran" }
      ]
    },
    party: {
      vibe: "🎉 High-Bass Party & Club Anthems",
      reply: "Turn up the volume! Here are absolute party bangers to get everyone moving 🕺🕺",
      tracks: [
        { title: "Tauba Tauba", artist: "Karan Aujla", query: "Tauba Tauba Bad Newz Karan Aujla" },
        { title: "Daku", artist: "Chani Nattan, Inderpal Moga", query: "Daku Chani Nattan" },
        { title: "Kala Chashma", artist: "Badshah, Neha Kakkar", query: "Kala Chashma Baar Baar Dekho" },
        { title: "Levitating", artist: "Dua Lipa", query: "Levitating Dua Lipa" },
        { title: "One Dance", artist: "Drake", query: "One Dance Drake" }
      ]
    },
    sad: {
      vibe: "🌧️ Soulful Heartbreak & Emotional Tunes",
      reply: "It's okay to feel deeply. Here are heartfelt songs for quiet, reflective moments 💔",
      tracks: [
        { title: "Agar Tum Saath Ho", artist: "Arijit Singh, Alka Yagnik", query: "Agar Tum Saath Ho Tamasha" },
        { title: "Channa Mereya", artist: "Arijit Singh", query: "Channa Mereya Ae Dil Hai Mushkil" },
        { title: "Kahani Suno 2.0", artist: "Kaifi Khalil", query: "Kahani Suno 2.0 Kaifi Khalil" },
        { title: "Fix You", artist: "Coldplay", query: "Fix You Coldplay" },
        { title: "Bhula Dena", artist: "Mustafa Gomez", query: "Bhula Dena Aashiqui 2" }
      ]
    },
    retro: {
      vibe: "📻 Evergreen Classics & Retro Golden Hits",
      reply: "Step back in time with these timeless masterworks from legendary icons 🌟",
      tracks: [
        { title: "Lag Ja Gale", artist: "Lata Mangeshkar", query: "Lag Ja Gale Lata Mangeshkar" },
        { title: "Pal Pal Dil Ke Paas", artist: "Kishore Kumar", query: "Pal Pal Dil Ke Paas Kishore Kumar" },
        { title: "Gulabi Aankhen", artist: "Mohammed Rafi", query: "Gulabi Aankhen Mohammed Rafi" },
        { title: "Yeh Shaam Mastani", artist: "Kishore Kumar", query: "Yeh Shaam Mastani Kishore Kumar" },
        { title: "Kya Hua Tera Wada", artist: "Mohammed Rafi", query: "Kya Hua Tera Wada" }
      ]
    }
  },

  show() {
    document.getElementById('ai-guide-overlay')?.remove();

    const name = this.getUserName();

    const overlay = document.createElement('div');
    overlay.id = 'ai-guide-overlay';
    overlay.innerHTML = `
      <div class="ai-guide-card">
        <div class="ai-guide-header">
          <div class="ai-guide-avatar-box">
            <div class="ai-avatar-icon">
              <i class="fas fa-robot"></i>
            </div>
            <div>
              <h3 class="ai-guide-title" style="background: linear-gradient(135deg, #a855f7, #ec4899); -webkit-background-clip: text; -webkit-text-fill-color: transparent; font-weight: 800;">VD AI Vocal Engine</h3>
              <p class="ai-guide-subtitle">Built by <strong>Viral Dhamsaniya</strong> · Super Vocal Listener 🎙️</p>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <a href="https://vd-dev.vercel.app" target="_blank" style="color: #6ee7b7; text-decoration: none; font-size: 11.5px; font-weight: 700; background: rgba(16,185,129,0.15); border: 1px solid rgba(16,185,129,0.4); padding: 5px 12px; border-radius: 20px; display: inline-flex; align-items: center; gap: 5px; transition: all 0.2s;" onmouseover="this.style.background='rgba(16,185,129,0.3)'" onmouseout="this.style.background='rgba(16,185,129,0.15)'">
              <i class="fas fa-info-circle"></i> About Us
            </a>
            <button class="ai-guide-close" onclick="document.getElementById('ai-guide-overlay')?.remove()">
              <i class="fas fa-times"></i>
            </button>
          </div>
        </div>

        <div class="ai-guide-chips">
          <span class="ai-chip" id="enjoy-chip" onclick="window.AuraGuide.toggleEnjoyingMode()" style="background: linear-gradient(135deg, #a855f7, #ec4899); border: none; color: white; font-weight: 800;">
            ${this.isEnjoyingMode ? '🎉 Enjoying Mode: ON 🥳' : '⚡ Enjoying Mode: OFF'}
          </span>
          <span class="ai-chip" onclick="window.AuraGuide.showAboutUs()" style="background: rgba(16, 185, 129, 0.2); border: 1px solid rgba(16, 185, 129, 0.5); color: #6ee7b7; font-weight: 700;">
            ℹ️ About Us
          </span>
          <span class="ai-chip" onclick="window.AuraGuide.selectMood('workout')">⚡ Gym Workout</span>
          <span class="ai-chip" onclick="window.AuraGuide.selectMood('lofi')">🌙 Late Night Lo-Fi</span>
          <span class="ai-chip" onclick="window.AuraGuide.selectMood('romantic')">❤️ Romantic</span>
          <span class="ai-chip" onclick="window.AuraGuide.selectMood('party')">🎉 Party Beats</span>
          <span class="ai-chip" onclick="window.AuraGuide.selectMood('sad')">🌧️ Soulful / Sad</span>
          <span class="ai-chip" onclick="window.AuraGuide.selectMood('retro')">📻 Golden Retro</span>
        </div>

        <div class="ai-guide-body" id="ai-chat-body">
          <div class="ai-msg bot">
            <div class="ai-msg-avatar"><i class="fas fa-robot"></i></div>
            <div class="ai-msg-bubble">
              Hey <strong>${this.escapeHtml(name)}</strong>! 👋 I have enhanced <strong>Super Vocal Listening 🎙️</strong>! Speak <strong>"Play Kesariya"</strong>, <strong>"Baja do Believer"</strong> or <strong>"Tauba Tauba chalao"</strong>! I will recognize it instantly and launch the visualizer! 🚀✨
            </div>
          </div>
        </div>

        <div class="ai-guide-footer">
          <div class="ai-input-wrap">
            <input type="text" id="ai-user-input" class="ai-input-field" placeholder="Tell AI: 'Play Kesariya', 'Baja do Believer' or tap mic 🎙️..." onkeydown="if(event.key==='Enter') window.AuraGuide.handleSend()" />
            <button class="ai-mic-btn" id="ai-mic-btn" onclick="window.AuraGuide.toggleVoiceInput()" title="Vocal Listener (Speak to AI)">
              <i class="fas fa-microphone"></i>
            </button>
          </div>
          <button class="ai-send-btn" onclick="window.AuraGuide.handleSend()">
            <i class="fas fa-paper-plane"></i>
          </button>
        </div>
      </div>
    `;

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });

    document.body.appendChild(overlay);
    setTimeout(() => {
      document.getElementById('ai-user-input')?.focus();
    }, 100);
  },

  startGlobalVoiceCommand() {
    if (!document.getElementById('ai-guide-overlay')) {
      this.show();
    }
    setTimeout(() => {
      this.toggleVoiceInput();
    }, 150);
  },

  toggleVoiceInput() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      window.AuraUI?.showToast("Voice recognition not supported in this browser. Please type your command!");
      return;
    }

    if (this.isListening) {
      this.stopListening();
      return;
    }

    try {
      this.recognition = new SpeechRecognition();
      
      // Smart locale selection for high precision across English, Hindi, and Hinglish accents
      const userLang = navigator.language || 'en-IN';
      this.recognition.lang = userLang.includes('hi') ? 'hi-IN' : (userLang.includes('IN') ? 'en-IN' : userLang);
      
      this.recognition.continuous = false;
      this.recognition.interimResults = true; // Live real-time transcript stream
      this.recognition.maxAlternatives = 5; // Get up to 5 phonetic alternatives to extract exact song name!

      this.setMicState(true);
      window.AuraUI?.showToast("🎙️ Vocal Listener Active! Speak your song command clearly...");

      let finalTranscript = '';

      this.recognition.onresult = (event) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const result = event.results[i];
          if (result.isFinal) {
            let bestPhrase = result[0].transcript;
            for (let alt of result) {
              const altText = alt.transcript.toLowerCase();
              if (altText.includes('play') || altText.includes('chalao') || altText.includes('bajao') || altText.includes('song')) {
                bestPhrase = alt.transcript;
                break;
              }
            }
            finalTranscript += bestPhrase;
          } else {
            interimTranscript += result[0].transcript;
          }
        }

        const inputText = finalTranscript || interimTranscript;
        const input = document.getElementById('ai-user-input');
        if (input) {
          input.value = inputText;
        }

        this.updateListeningToast(inputText);
      };

      this.recognition.onerror = (event) => {
        console.warn("[VD AI Voice Listener Warning]:", event.error);
        if (event.error === 'no-speech') {
          this.retryCount = (this.retryCount || 0) + 1;
          if (this.retryCount <= 2) {
            window.AuraUI?.showToast("🎙️ Listening... Say 'Play Kesariya' or any song!");
            try { this.recognition.start(); return; } catch(e) {}
          }
        }
        this.stopListening();
        window.AuraUI?.showToast(`Vocal listener paused. Tap 🎙️ to try again!`);
      };

      this.recognition.onend = () => {
        this.setMicState(false);
        const input = document.getElementById('ai-user-input');
        const text = input?.value.trim();
        if (text && text.length > 1) {
          this.handleSend();
        }
      };

      this.retryCount = 0;
      this.recognition.start();
    } catch (e) {
      console.error(e);
      this.stopListening();
      window.AuraUI?.showToast("Could not access microphone.");
    }
  },

  stopListening() {
    if (this.recognition) {
      try { this.recognition.stop(); } catch(e) {}
    }
    this.setMicState(false);
  },

  updateListeningToast(text) {
    if (!text) return;
    const toast = document.getElementById('toast');
    if (toast) {
      toast.innerHTML = `<i class="fas fa-microphone" style="color: #ec4899; animation: mic-pulse 1s infinite"></i> Hear: "<strong>${this.escapeHtml(text)}</strong>"`;
      toast.classList.add('show');
    }
  },

  setMicState(listening) {
    this.isListening = listening;
    const micBtns = document.querySelectorAll('.ai-mic-btn');
    micBtns.forEach(micBtn => {
      if (listening) {
        micBtn.classList.add('listening');
        micBtn.setAttribute('title', 'Listening... Click to stop');
      } else {
        micBtn.classList.remove('listening');
        micBtn.setAttribute('title', 'Vocal Listener (Speak to AI)');
      }
    });
  },

  toggleEnjoyingMode() {
    this.isEnjoyingMode = !this.isEnjoyingMode;
    const name = this.getUserName();
    const chip = document.getElementById('enjoy-chip');
    if (chip) {
      chip.innerHTML = this.isEnjoyingMode ? '🎉 Enjoying Mode: ON 🥳' : '⚡ Enjoying Mode: OFF';
    }
    const statusMsg = this.isEnjoyingMode 
      ? `🥳 <strong>Enjoying Mode Activated!</strong> Let's turn up the party vibe, ${this.escapeHtml(name)}! 🚀🎶` 
      : `⚡ Standard Guide Mode enabled for ${this.escapeHtml(name)}.`;
    this.processResponse(statusMsg, []);
  },

  showAboutUs() {
    const name = this.getUserName();
    this.appendUserMessage("ℹ️ About Us");
    const aboutReply = `Yo <strong>${this.escapeHtml(name)}</strong>! 🎵 <strong>vmusicbyvd</strong> was created with ❤️ by <strong>Viral Dhamsaniya</strong>!<br><br>Discover more about our platform, features, and developer portfolio at our official website: <a href="https://vd-dev.vercel.app" target="_blank" style="color: #6ee7b7; font-weight: bold; text-decoration: underline;">https://vd-dev.vercel.app</a> 🚀`;
    this.processResponse(aboutReply, []);
  },

  selectMood(key) {
    const data = this.curatedDatabase[key];
    if (!data) return;

    this.appendUserMessage(data.vibe);
    if (data.tracks && data.tracks.length > 0) {
      // Auto play first track of the mood
      this.playTrack(data.tracks[0].query);
    }
    this.processResponse(data.reply, data.tracks);
  },

  handleSend() {
    const input = document.getElementById('ai-user-input');
    const text = input?.value.trim();
    if (!text) return;

    input.value = '';
    this.appendUserMessage(text);
    this.analyzeUserQuery(text);
  },

  appendUserMessage(text) {
    const chatBody = document.getElementById('ai-chat-body');
    if (!chatBody) return;

    const userMsg = document.createElement('div');
    userMsg.className = 'ai-msg user';
    userMsg.innerHTML = `
      <div class="ai-msg-bubble">${this.escapeHtml(text)}</div>
    `;
    chatBody.appendChild(userMsg);
    chatBody.scrollTop = chatBody.scrollHeight;
  },

  appendBotStatusMessage(text) {
    const chatBody = document.getElementById('ai-chat-body');
    if (!chatBody) return null;

    const botMsg = document.createElement('div');
    botMsg.className = 'ai-msg bot';
    botMsg.innerHTML = `
      <div class="ai-msg-avatar"><i class="fas fa-robot"></i></div>
      <div class="ai-msg-bubble">${text}</div>
    `;
    chatBody.appendChild(botMsg);
    chatBody.scrollTop = chatBody.scrollHeight;
    return botMsg;
  },

  updateBotMessage(msgElement, replyText, tracks) {
    if (!msgElement) return;
    const bubble = msgElement.querySelector('.ai-msg-bubble');
    if (!bubble) return;

    bubble.innerHTML = `
      ${replyText}
      ${tracks && tracks.length > 0 ? `
        <div style="margin-top: 8px;">
          ${tracks.map(t => `
            <div class="ai-song-card">
              <div class="ai-song-info">
                <i class="fas fa-music" style="color: #a855f7; font-size: 14px;"></i>
                <div>
                  <div class="ai-song-title">${this.escapeHtml(t.title)}</div>
                  <div class="ai-song-meta">${this.escapeHtml(t.artist)}</div>
                </div>
              </div>
              <button class="ai-play-btn" onclick="window.AuraGuide.playTrack('${(t.query || t.title).replace(/'/g, "\\'")}')">
                <i class="fas fa-play"></i> Play
              </button>
            </div>
          `).join('')}
        </div>
      ` : ''}
    `;

    const chatBody = document.getElementById('ai-chat-body');
    if (chatBody) chatBody.scrollTop = chatBody.scrollHeight;
  },

  async analyzeUserQuery(query) {
    const q = query.toLowerCase().trim();
    const name = this.getUserName();

    if (q.includes('about') || q.includes('who created') || q.includes('developer') || q.includes('maker') || q.includes('viral')) {
      const aboutReply = `Yo <strong>${this.escapeHtml(name)}</strong>! 🎵 <strong>vmusicbyvd</strong> was created with ❤️ by <strong>Viral Dhamsaniya</strong>!<br><br>Check out our official developer page here: <a href="https://vd-dev.vercel.app" target="_blank" style="color: #6ee7b7; font-weight: bold; text-decoration: underline;">https://vd-dev.vercel.app</a> 🚀`;
      this.processResponse(aboutReply, []);
      return;
    }

    // Advanced Hinglish & Multilingual voice intent & keyword cleanup engine
    let songTarget = query;
    const cleanQuery = q
      .replace(/^(baja do|chalao|song chalao|play karo|song bajao|suno|kripya play karo|please play|can you play|play me|play|listen to|put on|start|run)\s+/gi, '')
      .replace(/(baja do|chalao|play karo|song bajao|karo)$/gi, '')
      .replace(/^(song|track|music|gana)\s+/gi, '')
      .trim();

    if (cleanQuery) {
      songTarget = cleanQuery;
    }

    // Check curated categories if user didn't specify exact song title
    let matchedCategory = null;
    const targetLower = songTarget.toLowerCase();
    if (targetLower.includes('workout') || targetLower.includes('gym')) matchedCategory = 'workout';
    else if (targetLower.includes('lofi') || targetLower.includes('chill') || targetLower.includes('study')) matchedCategory = 'lofi';
    else if (targetLower.includes('romantic') || targetLower.includes('love')) matchedCategory = 'romantic';
    else if (targetLower.includes('party') || targetLower.includes('dance') || targetLower.includes('club')) matchedCategory = 'party';
    else if (targetLower.includes('sad') || targetLower.includes('broken')) matchedCategory = 'sad';
    else if (targetLower.includes('retro') || targetLower.includes('classic')) matchedCategory = 'retro';

    if (matchedCategory && !q.includes('kesariya') && !q.includes('believer') && !q.includes('tauba')) {
      const data = this.curatedDatabase[matchedCategory];
      let prefix = this.isEnjoyingMode 
        ? `Yo <strong>${this.escapeHtml(name)}</strong>! 🎉 Let's vibe with this! ` 
        : `Here you go, <strong>${this.escapeHtml(name)}</strong>: `;
      this.processResponse(prefix + data.reply, data.tracks);
      return;
    }

    // Auto-search, Auto-play, & Trigger Crazy Visualizer Animation!
    const statusBubble = this.appendBotStatusMessage(`🤖 Vocal Engine Searching & Auto-Playing <strong>"${this.escapeHtml(songTarget)}"</strong> for <strong>${this.escapeHtml(name)}</strong>... 🎧`);

    try {
      const items = await window.AuraAPI.search(songTarget, false);
      if (items && items.length > 0) {
        const topTrack = items[0];
        window.AuraState.queue = items;
        window.AuraState.queueIndex = 0;
        window.AuraPlayer.play(topTrack);

        const replyHtml = `🚀 <strong>VD AI Playing Now:</strong> "${this.escapeHtml(topTrack.title)}" by <strong>${this.escapeHtml(topTrack.artist)}</strong>! 🎶<br><span style="font-size:12px; color:#6ee7b7;">Visualizing with Supernova Animation! ⚡</span>`;
        this.updateBotMessage(statusBubble, replyHtml, items.slice(0, 5));

        // Trigger Crazy Animation!
        this.triggerCrazyAnimation(topTrack);
      } else {
        this.updateBotMessage(statusBubble, `⚠️ Couldn't find songs for <strong>"${this.escapeHtml(songTarget)}"</strong>. Try another song!`, []);
      }
    } catch (err) {
      console.error(err);
      this.updateBotMessage(statusBubble, `⚠️ Search failed. Please check network connection.`, []);
    }
  },

  processResponse(replyText, tracks) {
    const chatBody = document.getElementById('ai-chat-body');
    if (!chatBody) return;

    const botMsg = document.createElement('div');
    botMsg.className = 'ai-msg bot';
    botMsg.innerHTML = `
      <div class="ai-msg-avatar"><i class="fas fa-robot"></i></div>
      <div class="ai-msg-bubble">
        ${replyText}
        ${tracks && tracks.length > 0 ? `
          <div style="margin-top: 8px;">
            ${tracks.map(t => `
              <div class="ai-song-card">
                <div class="ai-song-info">
                  <i class="fas fa-music" style="color: #a855f7; font-size: 14px;"></i>
                  <div>
                    <div class="ai-song-title">${this.escapeHtml(t.title)}</div>
                    <div class="ai-song-meta">${this.escapeHtml(t.artist)}</div>
                  </div>
                </div>
                <button class="ai-play-btn" onclick="window.AuraGuide.playTrack('${(t.query || t.title).replace(/'/g, "\\'")}')">
                  <i class="fas fa-play"></i> Play
                </button>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;

    setTimeout(() => {
      chatBody.appendChild(botMsg);
      chatBody.scrollTop = chatBody.scrollHeight;
    }, 250);
  },

  async playTrack(searchQuery) {
    document.getElementById('ai-guide-overlay')?.remove();

    window.AuraUI?.showLoading();
    try {
      const items = await window.AuraAPI.search(searchQuery, false);
      if (items && items.length > 0) {
        const topTrack = items[0];
        window.AuraState.queue = items;
        window.AuraState.queueIndex = 0;
        window.AuraPlayer.play(topTrack);
        this.triggerCrazyAnimation(topTrack);
        window.AuraUI?.showToast(`Playing for ${this.getUserName()}: "${topTrack.title}" 🎧`);
      } else {
        window.AuraUI?.showToast(`Song not found for "${searchQuery}".`);
      }
    } catch(e) {
      console.error(e);
      window.AuraUI?.showToast(`Playback error.`);
    }
  },

  triggerCrazyAnimation(track) {
    if (!track) return;
    let overlay = document.getElementById('ai-crazy-anim-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'ai-crazy-anim-overlay';
      overlay.className = 'ai-crazy-overlay';
      document.body.appendChild(overlay);
    }

    // Generate 32 radial spectrum bars
    let radialHtml = '';
    for (let i = 0; i < 32; i++) {
      const deg = (360 / 32) * i;
      const delay = (Math.sin(i) + 1) * 0.4;
      radialHtml += `<div class="radial-bar" style="transform: rotate(${deg}deg) translateY(-145px); animation-delay: ${delay.toFixed(2)}s;"></div>`;
    }

    overlay.innerHTML = `
      <div class="ai-crazy-bg-grid"></div>
      <div class="ai-crazy-laser-sweep"></div>
      <div class="ai-crazy-stardust" id="ai-crazy-particles"></div>

      <div class="ai-crazy-hud tl"></div>
      <div class="ai-crazy-hud tr"></div>
      <div class="ai-crazy-hud bl"></div>
      <div class="ai-crazy-hud br"></div>

      <div class="ai-crazy-core-wrap">
        <div class="ai-crazy-ring outer-ring"></div>
        <div class="ai-crazy-ring middle-ring"></div>
        <div class="ai-crazy-ring inner-ring"></div>
        
        <div class="ai-crazy-radial-spectrum">
          ${radialHtml}
        </div>

        <div class="ai-crazy-turntable">
          <div class="ai-crazy-vinyl">
            <img id="ai-crazy-art" src="${track.thumbnail || 'assets/icon.jpg'}" alt="${this.escapeHtml(track.title)}" onerror="this.src='assets/icon.jpg'">
            <div class="ai-crazy-vinyl-center">
              <div class="ai-crazy-spindle"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="ai-crazy-info-box">
        <div class="ai-crazy-badge">
          <span class="ai-badge-dot"></span>
          🤖 VD AI VOICE & AUDIO ENGINE · PLAYING
        </div>
        <div class="ai-crazy-title" id="ai-crazy-title">${this.escapeHtml(track.title)}</div>
        <div class="ai-crazy-artist" id="ai-crazy-artist">${this.escapeHtml(track.artist)}</div>

        <div class="ai-crazy-wave-spectrum">
          <span class="c-wave-bar"></span>
          <span class="c-wave-bar"></span>
          <span class="c-wave-bar"></span>
          <span class="c-wave-bar"></span>
          <span class="c-wave-bar"></span>
          <span class="c-wave-bar"></span>
          <span class="c-wave-bar"></span>
          <span class="c-wave-bar"></span>
          <span class="c-wave-bar"></span>
          <span class="c-wave-bar"></span>
          <span class="c-wave-bar"></span>
          <span class="c-wave-bar"></span>
        </div>

        <div class="ai-crazy-controls">
          <button class="ai-crazy-btn" onclick="window.AuraPlayer.prev()"><i class="fas fa-step-backward"></i></button>
          <button class="ai-crazy-btn play-btn" onclick="window.AuraPlayer.toggle()"><i id="ai-crazy-play-icon" class="fas fa-pause"></i></button>
          <button class="ai-crazy-btn" onclick="window.AuraPlayer.next()"><i class="fas fa-step-forward"></i></button>
        </div>

        <button class="ai-crazy-close-btn" onclick="window.AuraGuide.closeCrazyAnimation()">
          <i class="fas fa-times"></i> CLOSE VISUALIZER
        </button>
      </div>
    `;

    overlay.classList.add('active');
    this.spawnParticles();
  },

  closeCrazyAnimation() {
    const overlay = document.getElementById('ai-crazy-anim-overlay');
    if (overlay) {
      overlay.classList.remove('active');
    }
    if (this.particleInterval) {
      clearInterval(this.particleInterval);
      this.particleInterval = null;
    }
  },

  spawnParticles() {
    const container = document.getElementById('ai-crazy-particles');
    if (!container) return;
    container.innerHTML = '';
    
    if (this.particleInterval) clearInterval(this.particleInterval);

    const symbols = ['🎵', '🎶', '⚡', '✨', '🎧', '🔥', '💖', '🌟', '💥'];
    const colors = ['#ec4899', '#a855f7', '#00ffc8', '#3b82f6', '#f59e0b'];

    this.particleInterval = setInterval(() => {
      if (!document.getElementById('ai-crazy-anim-overlay')?.classList.contains('active')) {
        clearInterval(this.particleInterval);
        return;
      }
      const p = document.createElement('div');
      p.className = 'ai-particle';
      const isSymbol = Math.random() > 0.4;
      const sym = symbols[Math.floor(Math.random() * symbols.length)];
      const color = colors[Math.floor(Math.random() * colors.length)];

      const tx = (Math.random() - 0.5) * window.innerWidth * 1.2;
      const ty = (Math.random() - 0.5) * window.innerHeight * 1.2;
      const dur = 1.5 + Math.random() * 2;

      p.style.cssText = `
        left: 50%;
        top: 50%;
        --tx: ${tx}px;
        --ty: ${ty}px;
        animation-duration: ${dur}s;
        color: ${color};
        font-size: ${16 + Math.random() * 20}px;
        filter: drop-shadow(0 0 10px ${color});
      `;
      p.innerHTML = isSymbol ? sym : '✦';

      container.appendChild(p);
      setTimeout(() => p.remove(), dur * 1000);
    }, 120);
  },

  updateCrazyVisualizerTrack(track) {
    if (!track) return;
    const titleEl = document.getElementById('ai-crazy-title');
    const artistEl = document.getElementById('ai-crazy-artist');
    const artEl = document.getElementById('ai-crazy-art');

    if (titleEl) titleEl.textContent = track.title;
    if (artistEl) artistEl.textContent = track.artist;
    if (artEl) artEl.src = track.thumbnail || 'assets/icon.jpg';
  },

  escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }
};
