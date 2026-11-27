/**
 * VMusic Auto-Update Engine (v3.5.0)
 * Cross-platform auto-update coordinator for Web, PWA, Electron, and Android.
 * Features:
 *  - 15-minute periodic update checks & visibilitychange resume checks
 *  - Apple Liquid Glass floating pill/banner notification
 *  - Service Worker SKIP_WAITING coordination, cache invalidation & seamless reload
 *  - Manual update check API & UI hooks for Settings/About
 */

(function () {
  'use strict';

  // Current client version configuration
  const APP_CONFIG = {
    versionName: '3.6.1',
    versionCode: 47,
    checkIntervalMs: 15 * 60 * 1000, // 15 minutes
    visibilityThrottleMs: 5 * 60 * 1000, // 5 minutes
    versionJsonUrl: './version.json'
  };

  let lastCheckTimestamp = 0;
  let updatePillElement = null;
  let activeVersionData = null;
  let isChecking = false;

  // Detect runtime environment
  const Env = {
    isElectron: typeof window !== 'undefined' && Boolean(
      (window.process && window.process.versions && window.process.versions.electron) ||
      (window.navigator && window.navigator.userAgent && window.navigator.userAgent.includes('Electron'))
    ),
    isAndroidApp: typeof window !== 'undefined' && Boolean(
      (window.Android) ||
      (window.navigator && /VMusicAndroid|vmusic-android/i.test(window.navigator.userAgent))
    ),
    isPWA: typeof window !== 'undefined' && Boolean(
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    )
  };

  /**
   * Compare two semantic version strings (e.g., "3.5.0" vs "3.4.1").
   * Returns: 1 if v1 > v2, -1 if v1 < v2, 0 if equal.
   */
  function compareSemver(v1, v2) {
    if (!v1 || !v2) return 0;
    const clean1 = String(v1).replace(/^[^\d]*/, '').split('.').map(n => parseInt(n, 10) || 0);
    const clean2 = String(v2).replace(/^[^\d]*/, '').split('.').map(n => parseInt(n, 10) || 0);
    const len = Math.max(clean1.length, clean2.length);

    for (let i = 0; i < len; i++) {
      const a = clean1[i] || 0;
      const b = clean2[i] || 0;
      if (a > b) return 1;
      if (a < b) return -1;
    }
    return 0;
  }

  /**
   * Inject Apple Liquid Glass styles for update pill and manual toasts.
   */
  function injectStyles() {
    if (document.getElementById('vmusic-autoupdate-styles')) return;

    const style = document.createElement('style');
    style.id = 'vmusic-autoupdate-styles';
    style.textContent = `
      /* Apple Liquid Glass Floating Update Pill */
      .vmusic-update-pill-container {
        position: fixed;
        top: max(16px, env(safe-area-inset-top) + 12px);
        left: 50%;
        transform: translate(-50%, -40px) scale(0.94);
        opacity: 0;
        z-index: 100000;
        pointer-events: none;
        transition: transform 420ms cubic-bezier(0.16, 1, 0.3, 1), opacity 360ms cubic-bezier(0.16, 1, 0.3, 1);
      }

      .vmusic-update-pill-container.active {
        transform: translate(-50%, 0) scale(1);
        opacity: 1;
        pointer-events: auto;
      }

      .vmusic-update-pill {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        padding: 8px 10px 8px 18px;
        background: rgba(18, 20, 28, 0.82);
        backdrop-filter: blur(28px) saturate(190%);
        -webkit-backdrop-filter: blur(28px) saturate(190%);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-top: 1px solid rgba(255, 255, 255, 0.32);
        border-radius: 9999px;
        box-shadow: 
          0 20px 45px -8px rgba(0, 0, 0, 0.7),
          0 0 0 1px rgba(255, 255, 255, 0.06),
          0 8px 24px rgba(168, 85, 247, 0.22);
        color: #ffffff;
        font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", "SF Pro Display", "Segoe UI", Roboto, sans-serif;
        font-size: 13.5px;
        font-weight: 500;
        letter-spacing: -0.01em;
        white-space: nowrap;
        user-select: none;
      }

      .vmusic-update-pill-text {
        display: flex;
        align-items: center;
        gap: 6px;
        color: rgba(255, 255, 255, 0.95);
      }

      .vmusic-update-pill-sparkle {
        color: #c084fc;
        font-size: 14px;
        filter: drop-shadow(0 0 6px rgba(192, 132, 252, 0.6));
      }

      .vmusic-update-pill-version {
        font-weight: 700;
        color: #ffffff;
      }

      .vmusic-update-pill-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-left: 4px;
      }

      .vmusic-update-btn-primary {
        background: linear-gradient(135deg, #a855f7 0%, #7c3aed 100%);
        border: 1px solid rgba(255, 255, 255, 0.28);
        color: #ffffff;
        font-weight: 600;
        font-size: 12.5px;
        padding: 6px 14px;
        border-radius: 9999px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        box-shadow: 0 4px 14px rgba(168, 85, 247, 0.45);
        transition: transform 120ms ease, box-shadow 150ms ease, opacity 150ms ease;
      }

      .vmusic-update-btn-primary:hover {
        box-shadow: 0 6px 20px rgba(168, 85, 247, 0.6);
        filter: brightness(1.08);
      }

      .vmusic-update-btn-primary:active {
        transform: scale(0.96);
        transition: transform 100ms ease-out;
      }

      .vmusic-update-btn-secondary {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: rgba(255, 255, 255, 0.72);
        font-weight: 500;
        font-size: 12.5px;
        padding: 6px 12px;
        border-radius: 9999px;
        cursor: pointer;
        transition: transform 120ms ease, background 150ms ease, color 150ms ease;
      }

      .vmusic-update-btn-secondary:hover {
        background: rgba(255, 255, 255, 0.14);
        color: #ffffff;
      }

      .vmusic-update-btn-secondary:active {
        transform: scale(0.96);
        transition: transform 100ms ease-out;
      }

      /* Apple Liquid Glass Toast */
      .vmusic-glass-toast {
        position: fixed;
        bottom: max(24px, env(safe-area-inset-bottom) + 16px);
        left: 50%;
        transform: translate(-50%, 30px) scale(0.95);
        opacity: 0;
        z-index: 100000;
        background: rgba(18, 20, 28, 0.85);
        backdrop-filter: blur(28px) saturate(190%);
        -webkit-backdrop-filter: blur(28px) saturate(190%);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-top: 1px solid rgba(255, 255, 255, 0.3);
        border-radius: 9999px;
        padding: 10px 20px;
        color: #ffffff;
        font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif;
        font-size: 13px;
        font-weight: 500;
        box-shadow: 0 16px 36px rgba(0, 0, 0, 0.6);
        pointer-events: none;
        transition: transform 380ms cubic-bezier(0.16, 1, 0.3, 1), opacity 320ms ease;
      }

      .vmusic-glass-toast.show {
        transform: translate(-50%, 0) scale(1);
        opacity: 1;
      }

      @media (max-width: 640px) {
        .vmusic-update-pill {
          padding: 8px 12px;
          gap: 8px;
          font-size: 12.5px;
        }
        .vmusic-update-btn-primary, .vmusic-update-btn-secondary {
          font-size: 11.5px;
          padding: 5px 10px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Display a quick Liquid Glass toast message.
   */
  function showToast(message, duration = 3000) {
    if (window.AuraUI && typeof window.AuraUI.showToast === 'function') {
      window.AuraUI.showToast(message);
      return;
    }

    injectStyles();
    let toast = document.getElementById('vmusic-glass-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'vmusic-glass-toast';
      toast.className = 'vmusic-glass-toast';
      document.body.appendChild(toast);
    }
    toast.innerHTML = message;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.remove('show');
    }, duration);
  }

  /**
   * Materialize the Apple Liquid Glass floating pill/banner.
   */
  function showUpdatePill(versionData) {
    injectStyles();
    activeVersionData = versionData;

    let container = document.getElementById('vmusic-update-pill-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'vmusic-update-pill-container';
      container.className = 'vmusic-update-pill-container';
      document.body.appendChild(container);
    }

    const newVersion = versionData.versionName || '3.5.0';

    container.innerHTML = `
      <div class="vmusic-update-pill" role="alert" aria-live="polite">
        <div class="vmusic-update-pill-text">
          <span class="vmusic-update-pill-sparkle">✨</span>
          <span>New VMusic update available (<span class="vmusic-update-pill-version">v${newVersion}</span>)</span>
        </div>
        <div class="vmusic-update-pill-actions">
          <button id="vmusic-update-now-btn" class="vmusic-update-btn-primary" title="Install update and reload">
            <i class="fas fa-arrow-down" style="font-size: 10px;"></i> Update Now
          </button>
          <button id="vmusic-update-later-btn" class="vmusic-update-btn-secondary" title="Dismiss for now">
            Later
          </button>
        </div>
      </div>
    `;

    // Force layout reflow then animate in
    void container.offsetWidth;
    container.classList.add('active');
    updatePillElement = container;

    // Attach event listeners
    const nowBtn = document.getElementById('vmusic-update-now-btn');
    const laterBtn = document.getElementById('vmusic-update-later-btn');

    if (nowBtn) {
      nowBtn.onclick = function (e) {
        e.preventDefault();
        applyUpdate();
      };
    }

    if (laterBtn) {
      laterBtn.onclick = function (e) {
        e.preventDefault();
        dismissUpdate();
      };
    }
  }

  /**
   * Smoothly dismiss the update pill.
   */
  function dismissUpdate() {
    if (updatePillElement) {
      updatePillElement.classList.remove('active');
      setTimeout(() => {
        if (updatePillElement && !updatePillElement.classList.contains('active')) {
          updatePillElement.remove();
          updatePillElement = null;
        }
      }, 450);
    }
    if (activeVersionData && activeVersionData.versionName) {
      try {
        sessionStorage.setItem('vmusic_update_dismissed_version', activeVersionData.versionName);
      } catch (e) {
        // Ignored in strict private modes
      }
    }
  }

  /**
   * Execute update: notify service worker, clear obsolete caches, and reload.
   */
  async function applyUpdate() {
    const btn = document.getElementById('vmusic-update-now-btn');
    if (btn) {
      btn.innerHTML = `<i class="fas fa-spinner fa-spin" style="font-size: 11px;"></i> Updating...`;
      btn.style.opacity = '0.85';
      btn.disabled = true;
    }

    console.log('[AutoUpdate] Applying update...');

    // 1. Android App specific update handling
    if (Env.isAndroidApp) {
      if (window.Android && typeof window.Android.downloadUpdate === 'function') {
        window.Android.downloadUpdate();
        dismissUpdate();
        return;
      }
      if (typeof window.VMusic_downloadAPK === 'function') {
        window.VMusic_downloadAPK();
        dismissUpdate();
        return;
      }
    }

    // 2. Electron App handling
    if (Env.isElectron) {
      console.log('[AutoUpdate] Electron environment detected. Reloading main window.');
      window.location.reload();
      return;
    }

    // 3. Web & PWA Service Worker SKIP_WAITING and Cache Invalidation
    let swWaitingTriggered = false;

    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          if (reg.waiting) {
            console.log('[AutoUpdate] Sending SKIP_WAITING to waiting service worker.');
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            swWaitingTriggered = true;
          }

          // Trigger registration update check
          reg.update().catch(() => {});
        }
      } catch (err) {
        console.warn('[AutoUpdate] Error contacting service worker registration:', err);
      }

      // Reload as soon as the active service worker controller changes
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        console.log('[AutoUpdate] Controller changed. Reloading window to activate update.');
        window.location.reload();
      });
    }

    // 4. Clean obsolete caches directly
    if (typeof caches !== 'undefined' && caches.keys) {
      try {
        const cacheKeys = await caches.keys();
        const currentTargetCache = `vmusic-offline-v${activeVersionData?.versionName || APP_CONFIG.versionName}`;
        await Promise.all(
          cacheKeys.map(key => {
            if (key !== currentTargetCache) {
              console.log('[AutoUpdate] Deleting obsolete cache store:', key);
              return caches.delete(key);
            }
            return Promise.resolve();
          })
        );
      } catch (err) {
        console.warn('[AutoUpdate] Error clearing stale caches:', err);
      }
    }

    // 5. Fallback reload if controllerchange event does not trigger in reasonable window
    setTimeout(() => {
      console.log('[AutoUpdate] Reloading window for fresh assets.');
      window.location.reload();
    }, swWaitingTriggered ? 1200 : 600);
  }

  /**
   * Check version.json on server and compare with current version.
   * @param {boolean} isManual - Whether invoked directly by user click
   */
  async function checkForUpdates(isManual = false) {
    if (isChecking) return;
    isChecking = true;
    lastCheckTimestamp = Date.now();

    if (isManual) {
      showToast('🔍 Checking for updates...');
    }

    try {
      const cacheBuster = `_t=${Date.now()}`;
      const response = await fetch(`${APP_CONFIG.versionJsonUrl}?${cacheBuster}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache'
        }
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const versionData = await response.json();
      console.log('[AutoUpdate] Remote version data:', versionData);

      const serverVersionName = versionData.versionName || '3.5.0';
      const serverVersionCode = Number(versionData.versionCode) || 0;

      const isNewerName = compareSemver(serverVersionName, APP_CONFIG.versionName) > 0;
      const isNewerCode = serverVersionCode > APP_CONFIG.versionCode;
      const updateAvailable = isNewerName || isNewerCode;

      if (updateAvailable) {
        // If not manual, verify if dismissed in this session
        let dismissedVersion = null;
        try {
          dismissedVersion = sessionStorage.getItem('vmusic_update_dismissed_version');
        } catch (e) {}

        if (!isManual && dismissedVersion === serverVersionName) {
          console.log('[AutoUpdate] Update already dismissed for this session:', serverVersionName);
        } else {
          showUpdatePill(versionData);
        }
      } else {
        if (isManual) {
          showToast(`✨ You're up to date! (v${APP_CONFIG.versionName})`);
        }
      }
    } catch (error) {
      console.warn('[AutoUpdate] Failed to fetch version info:', error);
      if (isManual) {
        showToast('⚠️ Unable to check for updates. Please try again.');
      }
    } finally {
      isChecking = false;
    }
  }

  /**
   * Listen for Service Worker updates and installation signals.
   */
  function setupServiceWorkerListeners() {
    if (!('serviceWorker' in navigator)) return;

    // Listen for messages from sw.js
    navigator.serviceWorker.addEventListener('message', (event) => {
      const data = event.data;
      if (!data) return;

      if (data.type === 'SW_INSTALLED' || data.type === 'SW_ACTIVATED') {
        console.log('[AutoUpdate] Received SW notification:', data);
        if (data.version && compareSemver(data.version, APP_CONFIG.versionName) > 0) {
          showUpdatePill({
            versionName: data.version,
            versionCode: APP_CONFIG.versionCode + 1
          });
        }
      }
    });

    // Check if a service worker is already waiting in the background
    navigator.serviceWorker.ready.then((reg) => {
      if (reg.waiting) {
        console.log('[AutoUpdate] Found waiting service worker on ready.');
        showUpdatePill({
          versionName: APP_CONFIG.versionName,
          versionCode: APP_CONFIG.versionCode
        });
      }

      reg.addEventListener('updatefound', () => {
        const installingWorker = reg.installing;
        if (!installingWorker) return;

        installingWorker.addEventListener('statechange', () => {
          if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
            console.log('[AutoUpdate] New content is available; please refresh.');
            showUpdatePill({
              versionName: APP_CONFIG.versionName,
              versionCode: APP_CONFIG.versionCode
            });
          }
        });
      });
    }).catch(err => {
      console.warn('[AutoUpdate] ServiceWorker ready check failed:', err);
    });
  }

  /**
   * Bind manual check buttons throughout the UI (Settings, About, Sidebar, etc.).
   */
  function bindManualCheckButtons() {
    // 1. Sidebar version badge click handler
    const sidebarVersionBadges = document.querySelectorAll('.sidebar-footer span, [data-action="check-update"], .check-update-btn, #check-for-updates-btn');
    sidebarVersionBadges.forEach(el => {
      if (!el._hasUpdateListener) {
        el.style.cursor = 'pointer';
        el.title = 'Click to check for updates';
        el.addEventListener('click', () => checkForUpdates(true));
        el._hasUpdateListener = true;
      }
    });
  }

  /**
   * Initialize auto-updater lifecycle.
   */
  function init() {
    // Inject glass UI styles early
    injectStyles();

    // Setup Service Worker coordination
    setupServiceWorkerListeners();

    // Initial check after page stabilizes
    setTimeout(() => {
      checkForUpdates(false);
      bindManualCheckButtons();
    }, 2800);

    // Periodic check every 15 minutes
    setInterval(() => {
      checkForUpdates(false);
    }, APP_CONFIG.checkIntervalMs);

    // On tab visibilitychange (when user returns to the tab)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        const timeSinceLastCheck = Date.now() - lastCheckTimestamp;
        if (timeSinceLastCheck > APP_CONFIG.visibilityThrottleMs) {
          console.log('[AutoUpdate] Tab resumed. Checking for updates...');
          checkForUpdates(false);
        }
      }
    });

    // Observe DOM mutations to bind new buttons added dynamically (e.g. Account Modal / Settings)
    const observer = new MutationObserver(() => {
      bindManualCheckButtons();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // Public API exposed on window.VMusicAutoUpdate
  window.VMusicAutoUpdate = {
    version: APP_CONFIG.versionName,
    versionCode: APP_CONFIG.versionCode,
    checkForUpdates: (manual = true) => checkForUpdates(manual),
    showUpdatePill: (data) => showUpdatePill(data || { versionName: APP_CONFIG.versionName }),
    dismissUpdate: () => dismissUpdate(),
    applyUpdate: () => applyUpdate(),
    showToast: (msg) => showToast(msg)
  };

  // Auto-start when document is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
