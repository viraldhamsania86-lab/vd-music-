window.AuraState = {
  player: null,           // YT player instance
  ytReady: false,
  currentTrack: null,     // { id, title, artist, thumbnail, duration }
  queue: [],
  queueIndex: -1,
  isPlaying: false,
  isShuffle: false,
  repeatMode: 0,          // 0=off 1=all 2=one
  isMuted: false,
  progressTimer: null,
  liked: [],              // array of video IDs
  likedSingers: [],       // array of singer names
  likedMovies: [],        // array of movie names
  likedAlbums: [],        // array of album names
  playlists: { 'Liked Songs': [] }, // full track objects
  currentView: 'home',
  pipedBase: PIPED_INSTANCES[0],
  
  // Resume playback feature
  resumePlayback: false,
  savedPositions: {},

  load() {
    try {
      const liked = localStorage.getItem(STORAGE_KEYS.liked);
      this.liked = liked ? JSON.parse(liked) : [];

      const likedSingers = localStorage.getItem('vmusic_liked_singers');
      this.likedSingers = likedSingers ? JSON.parse(likedSingers) : [];

      const likedMovies = localStorage.getItem('vmusic_liked_movies');
      this.likedMovies = likedMovies ? JSON.parse(likedMovies) : [];

      const likedAlbums = localStorage.getItem('vmusic_liked_albums');
      this.likedAlbums = likedAlbums ? JSON.parse(likedAlbums) : [];

      const playlists = localStorage.getItem(STORAGE_KEYS.playlists);
      this.playlists = playlists ? JSON.parse(playlists) : { 'Liked Songs': [] };
      
      const resume = localStorage.getItem('vmusic_resume');
      this.resumePlayback = resume === 'true';
      
      const positions = localStorage.getItem('vmusic_positions');
      this.savedPositions = positions ? JSON.parse(positions) : {};
    } catch (e) {
      console.error('State load failed', e);
      this.liked = [];
      this.likedSingers = [];
      this.likedMovies = [];
      this.likedAlbums = [];
      this.playlists = { 'Liked Songs': [] };
      this.savedPositions = {};
    }
  },

  save() {
    localStorage.setItem(STORAGE_KEYS.liked, JSON.stringify(this.liked));
    localStorage.setItem('vmusic_liked_singers', JSON.stringify(this.likedSingers));
    localStorage.setItem('vmusic_liked_movies', JSON.stringify(this.likedMovies));
    localStorage.setItem('vmusic_liked_albums', JSON.stringify(this.likedAlbums));
    localStorage.setItem(STORAGE_KEYS.playlists, JSON.stringify(this.playlists));
    localStorage.setItem('vmusic_resume', this.resumePlayback ? 'true' : 'false');
    localStorage.setItem('vmusic_positions', JSON.stringify(this.savedPositions));
  },
  
  toggleResume() {
    this.resumePlayback = !this.resumePlayback;
    this.save();
    window.AuraUI.showToast(this.resumePlayback ? 'Resume Playback: ON' : 'Resume Playback: OFF');
    const btn = document.getElementById('resume-btn');
    if (btn) btn.classList.toggle('active', this.resumePlayback);
    const sbBtn = document.getElementById('sidebar-resume-btn');
    if (sbBtn) sbBtn.style.color = this.resumePlayback ? 'var(--accent)' : '';
    const sbText = document.getElementById('sidebar-resume-text');
    if (sbText) sbText.innerText = this.resumePlayback ? 'Resume Playback: ON' : 'Resume Playback: OFF';
  }
};
