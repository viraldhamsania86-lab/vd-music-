# 🎵 VMusic - Premium Web Music Player (Frontend)

A sleek, responsive, and feature-rich modern web music streaming player built with vanilla JavaScript, HTML5, and CSS3.

![VMusic](assets/icon.jpg)

## 🚀 Features

- 🎧 **Music Streaming & Search**: Instant music search with fallback support.
- 📜 **Synced & Plain Lyrics**: Real-time synced lyrics display.
- 🎨 **Modern Glassmorphic UI**: Smooth animations, responsive layout for mobile and desktop.
- 💾 **Offline & Local Storage**: Favorite songs and custom playlists saved directly in your browser.
- ⚙️ **Bring Your Own Key (BYOK)**: Fully customizable configuration for developers and self-hosters.

---

## 🔑 Adding Your Own API Keys

To run this application with full features (YouTube search, Google sign-in, RapidAPI MP3 downloads, and Firebase cloud sync), you can configure your own API keys.

### Method 1: Edit `js/config.js` (Recommended for Local Dev)

Open [`js/config.js`](js/config.js) and fill in your API credentials:

```javascript
// 1. Google OAuth Client ID (for Google Sign-In)
let GOOGLE_CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID_HERE';

// 2. YouTube Data API v3 Key (for search & song metadata)
// Get one at: https://console.cloud.google.com/apis/credentials
const YT_API_KEY = 'YOUR_YOUTUBE_API_KEY_HERE';

// 3. RapidAPI Key (for MP3 downloads)
// Get one at: https://rapidapi.com
const RAPID_API_KEY = 'YOUR_RAPID_API_KEY_HERE';

// 4. Firebase Configuration (for Auth & Sync)
// Get one at: https://console.firebase.google.com
const FIREBASE_CONFIG = {
  apiKey: "YOUR_FIREBASE_API_KEY_HERE",
  authDomain: "your-app.firebaseapp.com",
  projectId: "your-app-id",
  storageBucket: "your-app.firebasestorage.app",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:0000000000000000",
  measurementId: "G-0000000000"
};
```

### Method 2: Configure via Browser Console / `localStorage`

If you are using a hosted/live version, you can set your keys directly in your browser's Developer Tools Console without editing any source code:

```javascript
localStorage.setItem('VMUSIC_YT_API_KEY', 'your_youtube_api_key');
localStorage.setItem('VMUSIC_RAPID_API_KEY', 'your_rapidapi_key');
localStorage.setItem('VMUSIC_GOOGLE_CLIENT_ID', 'your_google_client_id');
```

---

## 🛠️ Getting Started Locally

1. **Clone the repository:**
   ```bash
   git clone https://github.com/<your-username>/viral-music.git
   cd viral-music
   ```

2. **Serve the frontend:**
   You can use any static web server:
   ```bash
   # Using VS Code Live Server extension OR
   npx serve .
   # OR Python simple HTTP server:
   python -m http.server 3000
   ```

3. Open `http://localhost:3000` (or `http://localhost:5000`) in your browser.

---

## 📄 License

MIT License - feel free to use and customize for your own personal projects!
