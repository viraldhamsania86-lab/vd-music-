// ═══════════════════════════════════════════════════════════════════════════
// V Music by VD — Curated Audio & Video Catalog
// ═══════════════════════════════════════════════════════════════════════════

const CURATED_CATALOG = {
  sacred: [
    { id: 101, title: "Shiv Tandav Stotram", artist: "Cosmic Chants", album: "Shiva Transcendence", duration: 345, durationSec: 345, cover: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/rain_heavy.ogg", freq: 220.0, genre: "bhakti", ytId: "hbmf0tB45X8", channelTitle: "Cosmic Chants Official" },
    { id: 102, title: "Hanuman Chalisa", artist: "Hariharan • Gulshan Kumar", album: "Shree Hanuman Chalisa", duration: 580, durationSec: 580, cover: "https://images.unsplash.com/photo-1567653418876-5bb0e566e1c2?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/temple_bell.ogg", freq: 196.0, genre: "bhakti", ytId: "AETFvQonfV8", channelTitle: "T-Series Bhakti Sagar" },
    { id: 103, title: "Mahamrityunjaya Mantra", artist: "Shankar Sahney", album: "Mantra Shakti", duration: 310, durationSec: 310, cover: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/waves_crashing.ogg", freq: 246.9, genre: "bhakti", ytId: "BddP6PYo2gs", channelTitle: "T-Series" },
    { id: 104, title: "Kaal Bhairav Ashtakam", artist: "Devotional Waves", album: "Kashi Bhairav", duration: 290, durationSec: 290, cover: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/wind_arctic_howl.ogg", freq: 220.0, genre: "bhakti", ytId: "hbmf0tB45X8", channelTitle: "Cosmic Chants" }
  ],
  vocals: [
    { id: 201, title: "Kesariya", artist: "Arijit Singh • Pritam", album: "Brahmastra", duration: 268, durationSec: 268, cover: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/light_rain.ogg", freq: 261.6, genre: "bollywood", ytId: "BddP6PYo2gs", channelTitle: "Sony Music India" },
    { id: 202, title: "Tum Hi Ho", artist: "Arijit Singh • Mithoon", album: "Aashiqui 2", duration: 262, durationSec: 262, cover: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/gentle_stream.ogg", freq: 329.6, genre: "bollywood", ytId: "IJq0yyWug1k", channelTitle: "T-Series" },
    { id: 203, title: "Heeriye", artist: "Arijit Singh & Jasleen Royal", album: "Heeriye Single", duration: 195, durationSec: 195, cover: "https://images.unsplash.com/photo-1487180144351-b8472da7d491?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/thunder_rumble.ogg", freq: 392.0, genre: "bollywood", ytId: "RLzC55ai0eo", channelTitle: "Jasleen Royal Official" },
    { id: 204, title: "Tum Ho", artist: "Mohit Chauhan • A.R. Rahman", album: "Rockstar", duration: 318, durationSec: 318, cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/outdoor_ambience.ogg", freq: 293.7, genre: "bollywood", ytId: "gkCKTuR-ECI", channelTitle: "T-Series" }
  ],
  pop: [
    { id: 301, title: "Blinding Lights", artist: "The Weeknd", album: "After Hours", duration: 200, durationSec: 200, cover: "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/rain_heavy.ogg", freq: 349.2, genre: "pop", ytId: "4NRXx6U8ABQ", channelTitle: "TheWeekndVEVO" },
    { id: 302, title: "Shape of You", artist: "Ed Sheeran", album: "Divide", duration: 233, durationSec: 233, cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg", freq: 293.7, genre: "pop", ytId: "JGwWNGJdvx8", channelTitle: "Ed Sheeran" },
    { id: 303, title: "Starboy", artist: "The Weeknd ft. Daft Punk", album: "Starboy", duration: 230, durationSec: 230, cover: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/science_fiction/force_field_hum.ogg", freq: 261.6, genre: "pop", ytId: "d3vDq12qW4E", channelTitle: "TheWeekndVEVO" }
  ],
  ambient: [
    { id: 401, title: "Shree Krishna Govind", artist: "Jubin Nautiyal", album: "Bhakti Sagar", duration: 310, durationSec: 310, cover: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/gentle_stream.ogg", freq: 246.9, genre: "bhakti", ytId: "2p3zZoncGUw", channelTitle: "T-Series" },
    { id: 402, title: "Achyutam Keshavam", artist: "Vikram Hazra", album: "Art of Living", duration: 280, durationSec: 280, cover: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/temple_bell.ogg", freq: 220.0, genre: "bhakti", ytId: "M0FwQ94U2L4", channelTitle: "Art of Living" }
  ],
  rock: [
    { id: 501, title: "Believer", artist: "Imagine Dragons", album: "Evolve", duration: 204, durationSec: 204, cover: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/thunder_rumble.ogg", freq: 174.6, genre: "rock", ytId: "7wtfhZwyrcc", channelTitle: "ImagineDragonsVEVO" },
    { id: 502, title: "Bones", artist: "Imagine Dragons", album: "Mercury - Act 2", duration: 165, durationSec: 165, cover: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/waves_crashing.ogg", freq: 220.0, genre: "rock", ytId: "TO-_3tck2tg", channelTitle: "ImagineDragonsVEVO" }
  ],
  electronic: [
    { id: 601, title: "Midnight Rain Lofi", artist: "vmusic Chill Lab", album: "Late Night Focus", duration: 215, durationSec: 215, cover: "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/light_rain.ogg", freq: 220.0, genre: "lofi", ytId: "jfKfPfyJRdk", channelTitle: "vmusic Chill Lab" },
    { id: 602, title: "Faded", artist: "Alan Walker", album: "Different World", duration: 212, durationSec: 212, cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/science_fiction/force_field_hum.ogg", freq: 293.7, genre: "electronic", ytId: "60ItHLz5WEA", channelTitle: "Alan Walker" }
  ],
  cosmic: [
    { id: 701, title: "Shiv Tandav Stotram (Trance Mix)", artist: "vmusic Cosmic Lab", album: "Cosmic Chants", duration: 345, durationSec: 345, cover: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/rain_heavy.ogg", freq: 220.0, genre: "bhakti", ytId: "hbmf0tB45X8", channelTitle: "Cosmic Lab" }
  ],
  trending: [
    { id: 801, title: "Kesariya", artist: "Arijit Singh", album: "Brahmastra", duration: 268, durationSec: 268, cover: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/light_rain.ogg", freq: 261.6, genre: "bollywood", ytId: "BddP6PYo2gs", channelTitle: "Sony Music India" },
    { id: 802, title: "Blinding Lights", artist: "The Weeknd", album: "After Hours", duration: 200, durationSec: 200, cover: "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/water/rain_heavy.ogg", freq: 349.2, genre: "pop", ytId: "4NRXx6U8ABQ", channelTitle: "TheWeekndVEVO" },
    { id: 803, title: "Shiv Tandav Stotram", artist: "Ravana Chants", album: "Cosmic Shiva", duration: 345, durationSec: 345, cover: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/ambiences/temple_bell.ogg", freq: 220.0, genre: "bhakti", ytId: "hbmf0tB45X8", channelTitle: "Cosmic Chants" },
    { id: 804, title: "Believer", artist: "Imagine Dragons", album: "Evolve", duration: 204, durationSec: 204, cover: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=450&auto=format&fit=crop&q=80", streamUrl: "https://actions.google.com/sounds/v1/weather/thunder_rumble.ogg", freq: 174.6, genre: "rock", ytId: "7wtfhZwyrcc", channelTitle: "ImagineDragonsVEVO" }
  ]
};

const ALL_TRACKS = Object.values(CURATED_CATALOG).flat().filter((t, i, arr) => arr.findIndex(x => x.title.toLowerCase() === t.title.toLowerCase()) === i);

function sendJson(res, statusCode, data) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range, Authorization');
  if (typeof res.status === 'function') {
    return res.status(statusCode).json(data);
  }
  res.writeHead(statusCode);
  res.end(JSON.stringify(data));
}

module.exports = {
  CURATED_CATALOG,
  ALL_TRACKS,
  sendJson
};
