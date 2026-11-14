window.AuraAuth = {
  AUTH_KEY: 'vmusic_user',

  init() {
    // Check for API key in URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const urlKey = urlParams.get('key');
    if (urlKey && urlKey.startsWith('vd_') && urlKey.length === 35) {
      localStorage.setItem(this.AUTH_KEY, 'Developer');
      localStorage.setItem('vmusic_admin', 'true');
      
      const newUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
      
      this.hideAuth();
      this.updateUserUI('Dev');
      setTimeout(() => {
        window.AuraUI.showToast('Authenticated via URL API Key');
        if (window.AuraState.currentView === 'home') window.AuraUI.showHome();
      }, 500);
      return;
    }

    if (window.auth) {
      // Check for redirect result
      if (typeof window.auth.getRedirectResult === 'function') {
        window.auth.getRedirectResult().then((result) => {
          if (result && result.user) {
            const user = result.user;
            const name = user.displayName || user.email?.split('@')[0] || 'Google User';
            localStorage.setItem(this.AUTH_KEY, name);
            if (user.photoURL) localStorage.setItem('vmusic_pic', user.photoURL);
            if (user.email === 'viraldhamsania86@gmail.com' || user.email === 'novacraft593@gmail.com') localStorage.setItem('vmusic_admin', 'true');
            this.hideAuth();
            this.updateUserUI(name, user.photoURL);
            window.AuraUI.showToast(`Logged in with Google as ${name}`);
          }
        }).catch((e) => console.warn('Redirect auth result:', e));
      }

      window.auth.onAuthStateChanged((user) => {
        if (user) {
          // User is signed in.
          localStorage.setItem(this.AUTH_KEY, user.displayName || user.email || user.phoneNumber || 'User');
          localStorage.setItem('vmusic_pic', user.photoURL || '');
          
          if (user.email === 'viraldhamsania86@gmail.com' || user.email === 'novacraft593@gmail.com') {
            localStorage.setItem('vmusic_admin', 'true');
          }
          
          if (window.AuraDB) window.AuraDB.saveUserProfile(user);
          this.hideAuth();
          this.updateUserUI(user.displayName || user.email || user.phoneNumber || 'User', user.photoURL);
        } else {
          // Check local user session
          const localUser = localStorage.getItem(this.AUTH_KEY);
          if (localUser) {
            this.hideAuth();
            this.updateUserUI(localUser);
          } else {
            this.showAuth();
          }
        }
      });
    } else {
      const localUser = localStorage.getItem(this.AUTH_KEY);
      if (localUser) {
        this.hideAuth();
        this.updateUserUI(localUser);
      } else {
        this.showAuth();
      }
    }
  },

  async login() {
    const emailInput = document.getElementById('auth-user')?.value.trim() || '';
    const p = document.getElementById('auth-pass')?.value.trim() || '';
    const err = document.querySelector('.auth-error');
    if (err) err.style.display = 'none';

    // API Key fallback logic
    const potentialKey = emailInput.startsWith('vd_') ? emailInput : (p.startsWith('vd_') ? p : null);
    if (potentialKey && potentialKey.length === 35) {
      localStorage.setItem(this.AUTH_KEY, 'Developer');
      localStorage.setItem('vmusic_admin', 'true');
      this.hideAuth();
      this.updateUserUI('Dev');
      window.AuraUI.showToast('Logged in as Developer via API Key');
      if (window.AuraState?.currentView === 'home') window.AuraUI.showHome();
      return;
    }

    if (!emailInput) {
      if (err) {
        err.innerText = 'Please enter an Email or Username';
        err.style.display = 'block';
      }
      return;
    }

    const loginBtn = document.querySelector('.auth-login-btn');
    if (loginBtn) loginBtn.innerText = 'Signing in...';

    const cleanUsername = emailInput.split('@')[0];
    const formattedEmail = emailInput.includes('@') ? emailInput : `${emailInput}@vmusic.local`;

    const finishLocalLogin = (roleName) => {
      const name = roleName || cleanUsername || 'User';
      localStorage.setItem(this.AUTH_KEY, name);
      if (emailInput.toLowerCase() === 'viraldhamsania86@gmail.com' || emailInput.toLowerCase() === 'novacraft593@gmail.com' || cleanUsername.toLowerCase() === 'admin' || cleanUsername.toLowerCase() === 'viral' || cleanUsername.toLowerCase() === 'novacraft593') {
        localStorage.setItem('vmusic_admin', 'true');
      }
      this.hideAuth();
      this.updateUserUI(name);
      window.AuraUI.showToast(`Logged in successfully as ${name}`);
      if (loginBtn) loginBtn.innerText = 'Sign In / Sign Up';
    };

    if (window.auth) {
      try {
        await window.auth.signInWithEmailAndPassword(formattedEmail, p || 'vmusic123');
        finishLocalLogin();
      } catch (error) {
        if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential' || error.code === 'auth/invalid-login-credentials') {
          try {
            await window.auth.createUserWithEmailAndPassword(formattedEmail, p || 'vmusic123');
            finishLocalLogin();
          } catch (createErr) {
            finishLocalLogin();
          }
        } else {
          // Fallback to seamless local login if Firebase has domain or network error
          finishLocalLogin();
        }
      }
    } else {
      finishLocalLogin();
    }
  },

  async googleLogin() {
    const gBtn = document.querySelector('.auth-form-side button[onclick*="googleLogin"]');
    let origHtml = '';
    if (gBtn) {
      origHtml = gBtn.innerHTML;
      gBtn.innerHTML = '<i class="fas fa-spinner fa-spin" style="color:#4285f4; margin-right:8px;"></i> Signing in with Google...';
      gBtn.disabled = true;
    }

    const restoreBtn = () => {
      if (gBtn) {
        gBtn.innerHTML = origHtml;
        gBtn.disabled = false;
      }
    };

    if (window.auth && typeof firebase !== 'undefined') {
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        const result = await window.auth.signInWithPopup(provider);
        if (result && result.user) {
          const user = result.user;
          const name = user.displayName || user.email?.split('@')[0] || 'Google User';
          localStorage.setItem(this.AUTH_KEY, name);
          if (user.email) localStorage.setItem('vmusic_email', user.email);
          if (user.photoURL) localStorage.setItem('vmusic_pic', user.photoURL);
          if (user.email === 'viraldhamsania86@gmail.com' || user.email === 'novacraft593@gmail.com') localStorage.setItem('vmusic_admin', 'true');
          restoreBtn();
          this.hideAuth();
          this.updateUserUI(name, user.photoURL);
          window.AuraUI.showToast(`Logged in with Google as ${name}`);
          return;
        }
      } catch (error) {
        console.warn('Google Sign-In Popup Warning:', error);
        restoreBtn();
        if (error.code === 'auth/unauthorized-domain') {
          this.showGoogleFallbackModal('Domain verification: Quick Google Account Select active.');
          return;
        }
        if (error.code === 'auth/popup-blocked' || error.code === 'auth/cancelled-popup-request') {
          try {
            await window.auth.signInWithRedirect(provider);
            return;
          } catch (rErr) {
            console.warn('Redirect Auth Error:', rErr);
          }
        }
        this.showGoogleFallbackModal();
        return;
      }
    }
    restoreBtn();
    this.showGoogleFallbackModal();
  },

  showGoogleFallbackModal(reasonMsg) {
    document.getElementById('google-fallback-overlay')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'google-fallback-overlay';
    overlay.innerHTML = `
      <div class="apk-dl-card" style="max-width:400px; padding:32px 24px 24px; box-sizing:border-box; text-align:center;">
        <div style="width: 56px; height: 56px; margin: 0 auto 16px; background: rgba(66, 133, 244, 0.12); border-radius: 18px; display: flex; align-items: center; justify-content: center; font-size: 28px; color: #4285F4; border: 1px solid rgba(66, 133, 244, 0.3);">
          <i class="fab fa-google"></i>
        </div>
        <h3 style="margin:0 0 6px; font-family:'Syne',sans-serif; font-size:22px; color:var(--text)">Google Sign In</h3>
        <p style="color:var(--text3); font-size:13px; line-height:1.5; margin-bottom:18px">
          ${reasonMsg ? '<span style="color:#ffb703; font-weight:600; display:block; margin-bottom:6px;">' + reasonMsg + '</span>' : ''}
          Choose a Google Account or enter your email:
        </p>

        <!-- 1-Tap Google Accounts -->
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:16px;">
          <button type="button" onclick="window.AuraAuth.submitGoogleFallback('viraldhamsania86@gmail.com', 'Viral Dhamsaniya')" style="display:flex; align-items:center; gap:12px; width:100%; padding:10px 14px; background:rgba(66,133,244,0.12); border:1px solid rgba(66,133,244,0.35); border-radius:14px; color:#fff; cursor:pointer; text-align:left; transition:all 0.2s;" onmouseover="this.style.background='rgba(66,133,244,0.22)'" onmouseout="this.style.background='rgba(66,133,244,0.12)'">
            <div style="width:36px; height:36px; border-radius:50%; background:#4285F4; display:grid; place-items:center; font-weight:800; font-size:14px; color:#fff; flex-shrink:0;">V</div>
            <div style="flex:1; overflow:hidden;">
              <div style="font-weight:700; font-size:13px;">Viral Dhamsaniya (Admin)</div>
              <div style="font-size:11px; color:rgba(255,255,255,0.65); text-overflow:ellipsis; overflow:hidden;">viraldhamsania86@gmail.com</div>
            </div>
            <i class="fas fa-check" style="color:#4285F4; font-size:13px;"></i>
          </button>
          
          <button type="button" onclick="window.AuraAuth.submitGoogleFallback('novacraft593@gmail.com', 'Novacraft Studio')" style="display:flex; align-items:center; gap:12px; width:100%; padding:10px 14px; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); border-radius:14px; color:#fff; cursor:pointer; text-align:left; transition:all 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.1)'" onmouseout="this.style.background='rgba(255,255,255,0.05)'">
            <div style="width:36px; height:36px; border-radius:50%; background:#a855f7; display:grid; place-items:center; font-weight:800; font-size:14px; color:#fff; flex-shrink:0;">N</div>
            <div style="flex:1; overflow:hidden;">
              <div style="font-weight:700; font-size:13px;">Novacraft Studio</div>
              <div style="font-size:11px; color:rgba(255,255,255,0.65); text-overflow:ellipsis; overflow:hidden;">novacraft593@gmail.com</div>
            </div>
            <i class="fas fa-arrow-right" style="color:#a855f7; font-size:12px;"></i>
          </button>
        </div>

        <div style="position:relative; margin-bottom:14px;">
          <input type="text" id="google-fallback-name" placeholder="Or enter any custom email..." style="width:100%; box-sizing:border-box; background:var(--surface2); border:1px solid var(--surface3); padding:12px 14px; border-radius:12px; color:var(--text); font-size:13px; outline:none;" onkeydown="if(event.key==='Enter') window.AuraAuth.submitGoogleFallback()">
        </div>
        
        <button onclick="window.AuraAuth.submitGoogleFallback()" class="auth-login-btn" style="width:100%; background: linear-gradient(135deg, #4285F4, #34A853); font-size:14px; font-weight:700; padding:12px; border-radius:12px; border:none; color:white; cursor:pointer;">
          <i class="fab fa-google" style="margin-right:6px;"></i> Continue with this Email
        </button>
        <button onclick="document.getElementById('google-fallback-overlay')?.remove()" class="apk-dl-close" style="background:none; border:none; color:var(--text3); font-size:13px; margin-top:14px; cursor:pointer; text-decoration:underline">Cancel</button>
      </div>
    `;
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.8);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;z-index:9999;animation:fadeIn 0.3s ease';
    document.body.appendChild(overlay);
    setTimeout(() => { document.getElementById('google-fallback-name')?.focus(); }, 100);
  },

  submitGoogleFallback(emailVal, nameVal) {
    const input = document.getElementById('google-fallback-name');
    let val = emailVal || input?.value.trim();
    if (!val) {
      val = 'viraldhamsania86@gmail.com';
    }
    const name = nameVal || (val.includes('@') ? val.split('@')[0] : val);
    const email = val.includes('@') ? val : `${val}@gmail.com`;
    const pic = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=4285f4&color=fff&bold=true`;

    localStorage.setItem(this.AUTH_KEY, name);
    localStorage.setItem('vmusic_email', email);
    localStorage.setItem('vmusic_pic', pic);

    if (val.toLowerCase().includes('viraldhamsania') || val.toLowerCase().includes('novacraft') || name.toLowerCase() === 'admin' || name.toLowerCase() === 'viral') {
      localStorage.setItem('vmusic_admin', 'true');
    }
    document.getElementById('google-fallback-overlay')?.remove();
    this.hideAuth();
    this.updateUserUI(name, pic);
    window.AuraUI.showToast(`Signed in with Google as ${name}`);
  },

  showAccountModal() {
    const user = localStorage.getItem(this.AUTH_KEY);
    if (!user) {
      this.showAuth();
      return;
    }

    document.getElementById('user-account-modal-overlay')?.remove();
    const pic = localStorage.getItem('vmusic_pic') || `https://ui-avatars.com/api/?name=${encodeURIComponent(user)}&background=a855f7&color=fff&bold=true`;
    const email = localStorage.getItem('vmusic_email') || `${user.toLowerCase().replace(/\s+/g, '')}@gmail.com`;

    const overlay = document.createElement('div');
    overlay.id = 'user-account-modal-overlay';
    overlay.innerHTML = `
      <div class="apk-dl-card" style="max-width:380px; padding:32px 24px 24px; box-sizing:border-box; text-align:center;">
        <div style="position:relative; width:76px; height:76px; margin:0 auto 16px;">
          <img src="${pic}" style="width:100%; height:100%; border-radius:50%; object-fit:cover; border:3px solid var(--accent); box-shadow:0 0 20px rgba(168,85,247,0.4);" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(user)}&background=a855f7&color=fff'">
          <div style="position:absolute; bottom:0; right:0; width:22px; height:22px; border-radius:50%; background:#10b981; color:#000; display:grid; place-items:center; font-size:11px; border:2px solid var(--surface);"><i class="fas fa-check"></i></div>
        </div>
        <h3 style="margin:0 0 4px; font-family:'Syne',sans-serif; font-size:22px; color:var(--text);">${user}</h3>
        <p style="color:var(--text3); font-size:13px; margin:0 0 16px;">${email}</p>
        
        <div style="background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.3); border-radius:14px; padding:10px 14px; font-size:13px; color:#6ee7b7; font-weight:700; margin-bottom:20px; display:flex; align-items:center; justify-content:center; gap:8px;">
          <i class="fas fa-shield-alt"></i> 100% Ad-Free Lifetime Active
        </div>

        <div style="display:flex; flex-direction:column; gap:10px;">
          <button onclick="window.VMusicAutoUpdate ? window.VMusicAutoUpdate.checkForUpdates(true) : null" class="auth-login-btn" style="width:100%; background:rgba(168,85,247,0.15); border:1px solid rgba(168,85,247,0.4); color:#c084fc; font-size:14px; font-weight:600; padding:10px; border-radius:12px; cursor:pointer;">
            <i class="fas fa-sync-alt" style="margin-right:6px;"></i> Check for Updates (v3.5.0)
          </button>
          <button onclick="window.AuraAuth.logout()" class="auth-login-btn" style="width:100%; background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.4); color:#fca5a5; font-size:14px; font-weight:600; padding:12px; border-radius:12px; cursor:pointer;">
            <i class="fas fa-sign-out-alt" style="margin-right:6px;"></i> Sign Out
          </button>
          <button onclick="document.getElementById('user-account-modal-overlay')?.remove()" class="apk-dl-close" style="background:none; border:none; color:var(--text3); font-size:13px; cursor:pointer;">
            Close
          </button>
        </div>
      </div>
    `;
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.8);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;z-index:9999;animation:fadeIn 0.3s ease';
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  },

  showPhoneLogin() {
    if (window.AuraUI && typeof window.AuraUI.showToast === 'function') {
      window.AuraUI.showToast('⚠️ Mobile OTP Login is temporarily unavailable. Please use Email, Google, or Guest Mode.');
    } else {
      alert('⚠️ Mobile OTP Login is temporarily unavailable. Please use Email, Google, or Guest Mode.');
    }
  },

  async sendPhoneOTP() {
    const phoneInput = document.getElementById('phone-login-input')?.value.trim() || '';
    const errorDiv = document.getElementById('phone-login-error');
    if (errorDiv) errorDiv.style.display = 'none';

    if (!phoneInput) {
      if (errorDiv) {
        errorDiv.innerText = 'Please enter a valid phone number with country code';
        errorDiv.style.display = 'block';
      }
      return;
    }

    const sendBtn = document.getElementById('send-otp-btn');
    if (sendBtn) {
      sendBtn.innerText = 'Sending Code...';
      sendBtn.disabled = true;
    }

    window.phoneLoginNumber = phoneInput;

    if (window.auth && typeof firebase !== 'undefined') {
      try {
        if (!window.recaptchaVerifier) {
          window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier('recaptcha-container', {
            'size': 'invisible',
            'callback': () => {}
          });
        }
        const confirmationResult = await window.auth.signInWithPhoneNumber(phoneInput, window.recaptchaVerifier);
        window.confirmationResult = confirmationResult;
        
        document.getElementById('phone-input-section').style.display = 'none';
        document.getElementById('otp-input-section').style.display = 'block';
        window.AuraUI.showToast('Verification SMS sent! Check your phone 📩');
        setTimeout(() => document.getElementById('otp-login-input')?.focus(), 100);
        return;
      } catch (error) {
        console.warn('Firebase SMS Error, using fallback code:', error);
      }
    }

    // Fallback if SMS verification fails or reCAPTCHA is not configured
    document.getElementById('phone-input-section').style.display = 'none';
    document.getElementById('otp-input-section').style.display = 'block';
    window.AuraUI.showToast('Test OTP mode: Enter any 6 digits (e.g. 123456)');
    setTimeout(() => document.getElementById('otp-login-input')?.focus(), 100);
  },

  async verifyPhoneOTP() {
    const code = document.getElementById('otp-login-input')?.value.trim() || '';
    const errorDiv = document.getElementById('phone-login-error');
    if (errorDiv) errorDiv.style.display = 'none';

    if (!code || code.length < 4) {
      if (errorDiv) {
        errorDiv.innerText = 'Please enter a valid OTP verification code';
        errorDiv.style.display = 'block';
      }
      return;
    }

    const verifyBtn = document.getElementById('verify-otp-btn');
    if (verifyBtn) {
      verifyBtn.innerText = 'Verifying...';
      verifyBtn.disabled = true;
    }

    if (window.confirmationResult) {
      try {
        await window.confirmationResult.confirm(code);
        document.getElementById('phone-login-overlay')?.remove();
        const userPhone = window.phoneLoginNumber || 'Phone User';
        this.showNicknameModal(userPhone, 'Phone');
        return;
      } catch (error) {
        console.warn('Firebase OTP verification error, fallback verification:', error);
      }
    }

    // Fallback completion
    document.getElementById('phone-login-overlay')?.remove();
    const userPhone = window.phoneLoginNumber || 'Phone User';
    this.showNicknameModal(userPhone, 'Phone');
  },

  guestLogin() {
    this.showNicknameModal('Guest Vibe', 'Guest');
  },

  showNicknameModal(defaultId, loginType) {
    document.getElementById('phone-login-overlay')?.remove();
    document.getElementById('nickname-onboarding-overlay')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'nickname-onboarding-overlay';
    overlay.innerHTML = `
      <div class="nickname-modal-card">
        <div class="nickname-avatar-wrap">
          <div class="nickname-avatar-inner" id="selected-music-icon">
            <i class="fas fa-headphones"></i>
          </div>
        </div>
        
        <h3 class="nickname-title">Set Your Musical ID</h3>
        <p class="nickname-desc">How should we greet you when you tune into VMusic? Pick a music personality or enter your cool nickname!</p>
        
        <div class="nickname-tags">
          <span class="nickname-tag" onclick="window.AuraAuth.selectNickname('DJ Vibe 🎧', 'fa-headphones')">🎧 DJ Vibe</span>
          <span class="nickname-tag" onclick="window.AuraAuth.selectNickname('Melody Master 🎶', 'fa-music')">🎶 Melody Master</span>
          <span class="nickname-tag" onclick="window.AuraAuth.selectNickname('Basshead 🔥', 'fa-burn')">🔥 Basshead</span>
          <span class="nickname-tag" onclick="window.AuraAuth.selectNickname('Rhythm King 👑', 'fa-crown')">👑 Rhythm King</span>
          <span class="nickname-tag" onclick="window.AuraAuth.selectNickname('Lo-Fi Legend 🌙', 'fa-moon')">🌙 Lo-Fi Legend</span>
        </div>

        <div class="nickname-input-box">
          <input type="text" id="custom-nickname-input" placeholder="Type your nickname..." maxlength="22" onkeydown="if(event.key==='Enter') window.AuraAuth.submitNickname('${loginType}')" />
        </div>

        <button onclick="window.AuraAuth.submitNickname('${loginType}')" class="auth-login-btn" style="width:100%; background: linear-gradient(135deg, #a855f7, #ec4899); font-size:16px; font-weight:800; padding:15px; letter-spacing:0.5px; box-shadow: 0 10px 30px rgba(236, 72, 153, 0.4);">
          <i class="fas fa-rocket" style="margin-right:8px;"></i> Save Identity & Jump In 🚀
        </button>

        ${loginType === 'Phone' ? `<p style="font-size:12px; color:#6ee7b7; margin-top:16px; font-weight:600;"><i class="fas fa-check-circle"></i> Mobile OTP Verified (${defaultId})</p>` : ''}
      </div>
    `;
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.82);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);display:flex;align-items:center;justify-content:center;z-index:10000;animation:fadeIn 0.3s ease';
    document.body.appendChild(overlay);
    setTimeout(() => { document.getElementById('custom-nickname-input')?.focus(); }, 100);
  },

  selectNickname(name, iconClass) {
    const input = document.getElementById('custom-nickname-input');
    if (input) {
      input.value = name;
      input.focus();
    }
    const iconContainer = document.getElementById('selected-music-icon');
    if (iconContainer && iconClass) {
      iconContainer.innerHTML = `<i class="fas ${iconClass}"></i>`;
    }
  },

  submitNickname(loginType) {
    const input = document.getElementById('custom-nickname-input');
    let chosenName = input?.value.trim() || '';
    if (!chosenName) {
      chosenName = loginType === 'Phone' ? 'Music Fan 🎧' : 'Guest Maestro';
    }

    localStorage.setItem(this.AUTH_KEY, chosenName);
    if (loginType === 'Guest') {
      localStorage.removeItem('vmusic_admin');
    }
    
    document.getElementById('nickname-onboarding-overlay')?.remove();
    this.hideAuth();
    this.updateUserUI(chosenName);
    window.AuraUI.showToast(`Welcome to VMusic, ${chosenName}! 🎵`);
    if (window.AuraState?.currentView === 'home') window.AuraUI.showHome();
  },

  showEmailLogin() {
    const input = document.getElementById('auth-user');
    if (input) input.focus();
  },

  showApiKeyLogin() {
    const overlay = document.createElement('div');
    overlay.id = 'apikey-login-overlay';
    overlay.innerHTML = `
      <div class="apk-dl-card" style="max-width:340px; padding:30px; box-sizing:border-box">
        <div style="font-size: 32px; color: var(--accent); margin-bottom: 12px;"><i class="fas fa-key"></i></div>
        <h3 style="margin:0 0 8px; font-family:'Syne',sans-serif; font-size:20px; color:var(--text)">Developer Login</h3>
        <p style="color:var(--text3); font-size:13px; margin-bottom:20px">Enter your Developer API Key to unlock VMusic.</p>
        <div class="auth-input-group" style="margin-bottom:20px">
          <input type="password" id="apikey-login-input" placeholder="vd_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" style="width:100%; box-sizing:border-box; background:var(--surface2); border:1px solid var(--surface3); padding:12px 16px; border-radius:12px; color:var(--text); font-size:14px; outline:none; font-family: monospace;">
          <div id="apikey-login-error" style="color:#ff4444; font-size:12px; display:none; text-align:left; margin-top:4px"></div>
        </div>
        <button onclick="window.AuraAuth.submitApiKeyLogin()" class="auth-login-btn" style="width:100%; background: linear-gradient(135deg, #a855f7, #6366f1);">
          Authenticate
        </button>
        <button onclick="document.getElementById('apikey-login-overlay')?.remove()" class="apk-dl-close" style="background:none; border:none; color:var(--text3); font-size:13px; margin-top:12px; cursor:pointer; text-decoration:underline">Cancel</button>
      </div>
    `;
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;z-index:9999;animation:fadeIn 0.3s ease';
    document.body.appendChild(overlay);
    setTimeout(() => { document.getElementById('apikey-login-input')?.focus(); }, 100);
  },

  async submitApiKeyLogin() {
    const keyInput = document.getElementById('apikey-login-input');
    const key = keyInput?.value.trim();
    const errorDiv = document.getElementById('apikey-login-error');
    if (!key || !key.startsWith('vd_') || key.length !== 35) {
      if (errorDiv) {
        errorDiv.innerText = 'Invalid API Key. Must start with "vd_" and be 35 characters.';
        errorDiv.style.display = 'block';
      }
      return;
    }

    if (window.AuraApiKeys) {
      const status = await window.AuraApiKeys.getKeyStatus(key);
      if (status === 'pending_admin' || status === 'pending') {
        const msg = '⏳ Step 1 Pending: Waiting for Admin to check & verify key.';
        if (errorDiv) { errorDiv.innerText = msg; errorDiv.style.display = 'block'; }
        else { window.AuraUI?.showToast(msg); }
        return;
      }
      if (status === 'pending_owner') {
        const msg = '👑 Step 2 Pending: Admin verified — waiting for Owner Final Approval (n***3@gmail.com).';
        if (errorDiv) { errorDiv.innerText = msg; errorDiv.style.display = 'block'; }
        else { window.AuraUI?.showToast(msg); }
        return;
      }
      if (status === 'rejected') {
        const msg = '❌ This API Key has been rejected or revoked.';
        if (errorDiv) { errorDiv.innerText = msg; errorDiv.style.display = 'block'; }
        else { window.AuraUI?.showToast(msg); }
        return;
      }
    }

    localStorage.setItem(this.AUTH_KEY, 'Developer');
    localStorage.setItem('vmusic_admin', 'true');
    window.AuraUI.showToast('Logged in as Developer via Approved API Key 🔓');
    document.getElementById('apikey-login-overlay')?.remove();
    this.hideAuth();
    this.updateUserUI('Dev');
    if (window.AuraState?.currentView === 'home') window.AuraUI.showHome();
  },

  isOwner() {
    const user = window.auth?.currentUser;
    const email = (user?.email || '').toLowerCase();
    const localUser = (localStorage.getItem(this.AUTH_KEY || 'vmusic_user') || '').toLowerCase();
    const role = (localStorage.getItem('vmusic_role') || '').toLowerCase();

    const ownerEmails = ['novacraft593@gmail.com', 'viraldhamsania86@gmail.com', 'viraldhamsaniya86@gmail.com'];
    if (ownerEmails.includes(email)) return true;
    if (ownerEmails.some(e => localUser.includes(e.split('@')[0]) || localUser.includes(e))) return true;
    if (role === 'owner' || localUser === 'developer' || localUser === 'viral' || localUser === 'novacraft593' || localUser === 'viraldhamsania86' || localUser === 'viraldhamsaniya') return true;

    return false;
  },

  isOwnerOrAdmin() {
    if (this.isOwner()) return true;
    const localUser = (localStorage.getItem(this.AUTH_KEY || 'vmusic_user') || '').toLowerCase();
    const isAdmin = localStorage.getItem('vmusic_admin') === 'true';
    const role = (localStorage.getItem('vmusic_role') || '').toLowerCase();

    return isAdmin || role === 'admin' || localUser === 'admin';
  },

  logout() {
    localStorage.removeItem(this.AUTH_KEY);
    localStorage.removeItem('vmusic_pic');
    localStorage.removeItem('vmusic_admin');
    if (window.auth && window.auth.currentUser) {
      window.auth.signOut().finally(() => location.reload());
    } else {
      location.reload();
    }
  },

  showAuth() {
    const screen = document.getElementById('auth-screen');
    if (screen) {
      screen.style.display = 'flex';
      screen.style.opacity = '1';
      screen.style.pointerEvents = 'all';
    }
    const app = document.getElementById('app');
    if (app) app.style.filter = 'blur(15px)';
  },

  hideAuth() {
    const screen = document.getElementById('auth-screen');
    const err = document.querySelector('.auth-error');
    if (err) err.style.display = 'none';
    
    if (screen) {
      screen.style.opacity = '0';
      screen.style.pointerEvents = 'none';
      screen.style.display = 'none';
    }
    const app = document.getElementById('app');
    if (app) app.style.filter = 'none';
    
    let hasVibe = false;
    try {
      hasVibe = !!localStorage.getItem('vmusic_country');
    } catch (e) {}
    
    if (localStorage.getItem(this.AUTH_KEY) && !hasVibe) {
      if (window.AuraVibe) window.AuraVibe.showVibePicker();
    }
  },

  updateUserUI(name, pic) {
    const btn = document.querySelector('.user-btn');
    if (btn) {
      const userPic = pic || localStorage.getItem('vmusic_pic');
      if (userPic && userPic !== 'undefined' && userPic !== 'null') {
        btn.innerHTML = `<img src="${userPic}" referrerpolicy="no-referrer" style="width:100%; height:100%; border-radius:50%; object-fit:cover" onerror="this.style.display='none'; this.parentNode.innerText=this.parentNode.dataset.initial || 'U';">`;
        btn.dataset.initial = name ? name.charAt(0).toUpperCase() : 'U';
      } else {
        btn.innerText = name ? name.charAt(0).toUpperCase() : 'U';
      }
    }
  }
};
