// ==============================================================================
// VMusic Configuration (Frontend)
// ==============================================================================
// Instructions for developers / users:
// Insert your own API keys below, or configure them via localStorage in the browser:
// localStorage.setItem('VMUSIC_YT_API_KEY', 'your_youtube_key');
// localStorage.setItem('VMUSIC_RAPID_API_KEY', 'your_rapidapi_key');
// ==============================================================================

const getStoredConfig = (key, defaultValue) => {
  try {
    const val = localStorage.getItem(key);
    return (val && val.trim() !== '') ? val.trim() : defaultValue;
  } catch (e) {
    return defaultValue;
  }
};

// 1. Google OAuth Client ID (for Google Sign-In)
let GOOGLE_CLIENT_ID = getStoredConfig('VMUSIC_GOOGLE_CLIENT_ID', 'YOUR_GOOGLE_CLIENT_ID_HERE');

// 2. YouTube Data API v3 Key (for search & song metadata)
// Obtain at: https://console.cloud.google.com/apis/credentials
const YT_API_KEY = getStoredConfig('VMUSIC_YT_API_KEY', 'YOUR_YOUTUBE_API_KEY_HERE');

// 3. RapidAPI Key (for MP3 audio download providers)
// Obtain at: https://rapidapi.com
const RAPID_API_KEY = getStoredConfig('VMUSIC_RAPID_API_KEY', 'YOUR_RAPID_API_KEY_HERE');

// 4. Firebase Configuration (for Authentication & Cloud Sync)
// Obtain at: https://console.firebase.google.com
const FIREBASE_CONFIG = {
  apiKey: getStoredConfig('VMUSIC_FIREBASE_API_KEY', "YOUR_FIREBASE_API_KEY_HERE"),
  authDomain: getStoredConfig('VMUSIC_FIREBASE_AUTH_DOMAIN', "your-app.firebaseapp.com"),
  projectId: getStoredConfig('VMUSIC_FIREBASE_PROJECT_ID', "your-app-id"),
  storageBucket: getStoredConfig('VMUSIC_FIREBASE_STORAGE_BUCKET', "your-app.firebasestorage.app"),
  messagingSenderId: getStoredConfig('VMUSIC_FIREBASE_MESSAGING_SENDER_ID', "000000000000"),
  appId: getStoredConfig('VMUSIC_FIREBASE_APP_ID', "1:000000000000:web:0000000000000000"),
  measurementId: getStoredConfig('VMUSIC_FIREBASE_MEASUREMENT_ID', "G-0000000000")
};

const PIPED_INSTANCES = [
  'https://pipedapi.kavin.rocks',
  'https://piped-api.garudalinux.org',
  'https://api.piped.projectsegfau.lt'
];

const INVIDIOUS_INSTANCES = [
  'https://invidious.snopyta.org',
  'https://inv.riverside.rocks',
  'https://invidious.tiekoetter.com'
];

const STORAGE_KEYS = {
  liked: 'vmusic_liked',
  playlists: 'vmusic_playlists'
};
