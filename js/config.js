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
let GOOGLE_CLIENT_ID = getStoredConfig('VMUSIC_GOOGLE_CLIENT_ID', '543490216387-jq26pi3ovd9rf5s124hcef68otb1seiq.apps.googleusercontent.com');

// 2. YouTube Data API v3 Key (for search & song metadata)
// Obtain at: https://console.cloud.google.com/apis/credentials
const YT_API_KEY = getStoredConfig('VMUSIC_YT_API_KEY', 'AIzaSyDDItGsKmVsXKM-EiYp1afqCCAzGDJms1c');

// 3. RapidAPI Key (for MP3 audio download providers)
// Obtain at: https://rapidapi.com
const RAPID_API_KEY = getStoredConfig('VMUSIC_RAPID_API_KEY', '5ebbffc0camsh9c2d7daf6595099p1e41c6jsn595442f6f936');

// 4. Firebase Configuration (for Authentication & Cloud Sync)
// Obtain at: https://console.firebase.google.com
const FIREBASE_CONFIG = {
  apiKey: getStoredConfig('VMUSIC_FIREBASE_API_KEY', "AIzaSyASzO8WLPy83SxE_ZZeAlPt5u9izpYo_sM"),
  authDomain: getStoredConfig('VMUSIC_FIREBASE_AUTH_DOMAIN', "vmusicsbyvd.firebaseapp.com"),
  projectId: getStoredConfig('VMUSIC_FIREBASE_PROJECT_ID', "vmusicsbyvd"),
  storageBucket: getStoredConfig('VMUSIC_FIREBASE_STORAGE_BUCKET', "vmusicsbyvd.firebasestorage.app"),
  messagingSenderId: getStoredConfig('VMUSIC_FIREBASE_MESSAGING_SENDER_ID', "543490216387"),
  appId: getStoredConfig('VMUSIC_FIREBASE_APP_ID', "1:543490216387:web:e75571497b3f52a9eaed76"),
  measurementId: getStoredConfig('VMUSIC_FIREBASE_MEASUREMENT_ID', "G-EQMM1PPYMX")
};

// 5. Genius API Configuration (for Lyrics & Song Metadata Fallback)
// Obtain at: https://genius.com/api-clients
const GENIUS_CLIENT_ID = getStoredConfig('VMUSIC_GENIUS_CLIENT_ID', 'E1N1Aut_Zmvo__w0Hh4ICOUux-uqUMHrNM2AKghdgmdxviwynJlPNA-SF5yVbb7e');
const GENIUS_CLIENT_SECRET = getStoredConfig('VMUSIC_GENIUS_CLIENT_SECRET', 'BKpgIx8hnG_FbnZNdgzlfqDrgrc1X_ikfojvEuXlomH5Svy7njtsP-IoOE28rX98WihwHnwnlOVSqgwoQkoo-Q');
const GENIUS_ACCESS_TOKEN = getStoredConfig('VMUSIC_GENIUS_ACCESS_TOKEN', '0-K4xbMFx9GhebvtIP6zvx14fmcXf1L9XeCBbNznQ6YMiPzMTYfOQYx6ucIhwdVR');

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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    GOOGLE_CLIENT_ID,
    YT_API_KEY,
    RAPID_API_KEY,
    FIREBASE_CONFIG,
    GENIUS_CLIENT_ID,
    GENIUS_CLIENT_SECRET,
    GENIUS_ACCESS_TOKEN,
    PIPED_INSTANCES,
    INVIDIOUS_INSTANCES,
    STORAGE_KEYS
  };
}
