window.AuraLiked = {
  toggle() {
    if (!window.AuraState.currentTrack) return;
    this.toggleById(window.AuraState.currentTrack.id, window.AuraState.currentTrack);
  },

  toggleById(id, track) {
    const idx = window.AuraState.liked.indexOf(id);
    if (idx > -1) {
      window.AuraState.liked.splice(idx, 1);
      window.AuraState.playlists['Liked Songs'] = window.AuraState.playlists['Liked Songs'].filter(t => t.id !== id);
    } else {
      window.AuraState.liked.push(id);
      window.AuraState.playlists['Liked Songs'].push(track);
    }
    window.AuraState.save();
    window.AuraUI.updateHeartBtn(window.AuraState.currentTrack?.id);
    if (window.AuraState.currentView === 'liked') window.AuraUI.showLiked();
  },

  toggleRow(id, rowIndex) {
    const track = window.AuraState.queue[rowIndex];
    this.toggleById(id, track);
    // Refresh rows to update the heart icon on that specific row
    const rows = document.querySelectorAll('.row');
    const icon = rows[rowIndex]?.querySelector('.heart-btn i');
    if (icon) {
      const isLiked = window.AuraState.liked.includes(id);
      icon.className = isLiked ? 'fas fa-heart' : 'far fa-heart';
    }
  },

  toggleSinger(name) {
    if (!name) return;
    const idx = window.AuraState.likedSingers.indexOf(name);
    if (idx > -1) {
      window.AuraState.likedSingers.splice(idx, 1);
      window.AuraUI.showToast(`Removed ${name} from Liked Singers`);
    } else {
      window.AuraState.likedSingers.push(name);
      window.AuraUI.showToast(`Added ${name} to Liked Singers`);
    }
    window.AuraState.save();
    
    // Update UI if on singer profile
    const btn = document.getElementById('like-singer-btn');
    if (btn) {
      const isLiked = window.AuraState.likedSingers.includes(name);
      btn.innerHTML = `<i class="${isLiked ? 'fas' : 'far'} fa-heart"></i> ${isLiked ? 'Liked' : 'Like'}`;
      btn.className = `btn-icon ${isLiked ? 'active' : ''}`;
    }
    
    if (window.AuraState.currentView === 'likedSingers') window.AuraUI.showLikedSingers();
  },

  toggleMovie(name) {
    if (!name) return;
    const idx = window.AuraState.likedMovies.indexOf(name);
    if (idx > -1) {
      window.AuraState.likedMovies.splice(idx, 1);
      window.AuraUI.showToast(`Removed ${name} from Liked Movies`);
    } else {
      window.AuraState.likedMovies.push(name);
      window.AuraUI.showToast(`Added ${name} to Liked Movies`);
    }
    window.AuraState.save();
    
    const btn = document.getElementById('like-movie-btn');
    if (btn) {
      const isLiked = window.AuraState.likedMovies.includes(name);
      btn.innerHTML = `<i class="${isLiked ? 'fas' : 'far'} fa-heart"></i> ${isLiked ? 'Liked' : 'Like'}`;
      btn.className = `btn-icon ${isLiked ? 'active' : ''}`;
    }

    if (window.AuraState.currentView === 'likedMovies') window.AuraUI.showLikedMovies();
  },

  toggleAlbum(name) {
    if (!name) return;
    const idx = window.AuraState.likedAlbums.indexOf(name);
    if (idx > -1) {
      window.AuraState.likedAlbums.splice(idx, 1);
      window.AuraUI.showToast(`Removed ${name} from Liked Albums`);
    } else {
      window.AuraState.likedAlbums.push(name);
      window.AuraUI.showToast(`Added ${name} to Liked Albums`);
    }
    window.AuraState.save();

    const btn = document.getElementById('like-album-btn');
    if (btn) {
      const isLiked = window.AuraState.likedAlbums.includes(name);
      btn.innerHTML = `<i class="${isLiked ? 'fas' : 'far'} fa-heart"></i> ${isLiked ? 'Liked' : 'Like'}`;
      btn.className = `btn-icon ${isLiked ? 'active' : ''}`;
    }

    if (window.AuraState.currentView === 'likedAlbums') window.AuraUI.showLikedAlbums();
  }
};
