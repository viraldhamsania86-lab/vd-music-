// ═══════════════════════════════════════════════════════════════════════════
// V Music by VD — Multi-Platform Downloads & Song Download Info
// ═══════════════════════════════════════════════════════════════════════════

const { sendJson } = require('./catalog');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
    if (typeof res.status === 'function') return res.status(204).end();
    res.writeHead(204);
    return res.end();
  }

  const payload = {
    app: "V Music by VD",
    version: "3.6.5",
    releaseDate: "2026-11-28",
    tagline: "Architectural smoked Liquid Glass music player",
    platforms: {
      android: {
        name: "Android App (.apk)",
        filename: "vmusicbyvd.apk",
        url: "/vmusicbyvd.apk",
        size: 31783152,
        minSdk: "Android 8.0 (Oreo)",
        features: ["Background audio", "MediaSession notification", "Lock screen lyrics", "Auto-start automotive support"],
        description: "Official Android APK package with foreground audio service."
      },
      windows: {
        name: "Windows Desktop (.exe)",
        filename: "vmusicbyvd.exe",
        url: "/vmusicbyvd.exe",
        size: 94474773,
        os: "Windows 10 / 11 (64-bit)",
        features: ["Native media keys", "Smoked glass UI", "Taskbar mini-controls", "Hardware accelerated rendering"],
        description: "Standalone high-fidelity player for Windows."
      },
      macos: {
        name: "macOS Universal (.zip)",
        filename: "vmusicbyvd-mac.zip",
        url: "/vmusicbyvd-mac.zip",
        size: 197274520,
        os: "macOS 11 Big Sur or newer (Apple Silicon & Intel)",
        features: ["Now Playing widget", "Retina display typography", "Dark obsidian blur"],
        description: "Universal application package for macOS."
      },
      ios: {
        name: "iOS (PWA Web App)",
        url: "/#ios-install",
        type: "pwa",
        os: "iOS 14+",
        features: ["Fullscreen web app", "AirPlay support", "Lockscreen audio"],
        description: "Install directly from Safari: Tap Share -> 'Add to Home Screen'."
      },
      web: {
        name: "Web Player (All Devices)",
        url: "/",
        type: "web",
        features: ["Zero installation", "Instant streaming", "Cross-device sync"],
        description: "Instant architectural smoked Liquid Glass streaming in any modern browser."
      }
    },
    songDownload: {
      engine: "RapidAPI / High-Bitrate Audio Fetcher",
      supportedFormats: ["MP3 (320kbps)", "M4A (256kbps)", "FLAC Lossless"],
      endpoint: "/api/stream",
      usage: "Pass ?url= or ?id= to fetch high-fidelity audio streams for offline download."
    }
  };

  return sendJson(res, 200, payload);
};
