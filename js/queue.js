window.AuraQueue = {
  show() {
    document.getElementById('queue-panel').classList.add('open');
    this.updateUI();
  },

  close() {
    document.getElementById('queue-panel').classList.remove('open');
  },

  updateUI() {
    const list = document.getElementById('queue-list');
    list.innerHTML = window.AuraState.queue.map((item, i) => `
      <div class="q-item ${window.AuraState.queueIndex === i ? 'active' : ''}" 
           draggable="true" 
           ondragstart="window.AuraQueue.dragStart(event, ${i})"
           ondragover="window.AuraQueue.dragOver(event)"
           ondragleave="window.AuraQueue.dragLeave(event)"
           ondrop="window.AuraQueue.drop(event, ${i})"
           onclick="window.AuraPlayer.playFromQueue(${i})">
        <i class="fas fa-grip-vertical drag-handle"></i>
        <img src="${item.thumbnail}" class="q-img">
        <div class="q-info">
          <div class="q-title">${window.AuraUI.escHtml(item.title)}</div>
          <div class="q-artist">${window.AuraUI.escHtml(item.artist)}</div>
        </div>
      </div>
    `).join('');
  },

  dragStart(e, index) {
    this.draggedIndex = index;
    e.dataTransfer.effectAllowed = "move";
    setTimeout(() => e.target.classList.add('dragging'), 0);
  },

  dragOver(e) {
    e.preventDefault();
    const item = e.target.closest('.q-item');
    if (item) item.classList.add('drag-over');
  },

  dragLeave(e) {
    const item = e.target.closest('.q-item');
    if (item) item.classList.remove('drag-over');
  },

  drop(e, dropIndex) {
    e.preventDefault();
    const item = e.target.closest('.q-item');
    if (item) item.classList.remove('drag-over');
    
    document.querySelectorAll('.q-item').forEach(el => el.classList.remove('dragging'));

    if (this.draggedIndex === undefined || this.draggedIndex === dropIndex) return;

    // Reorder array
    const queue = window.AuraState.queue;
    const draggedItem = queue.splice(this.draggedIndex, 1)[0];
    queue.splice(dropIndex, 0, draggedItem);
    
    // Update current index if needed
    if (window.AuraState.queueIndex === this.draggedIndex) {
      window.AuraState.queueIndex = dropIndex;
    } else if (this.draggedIndex < window.AuraState.queueIndex && dropIndex >= window.AuraState.queueIndex) {
      window.AuraState.queueIndex--;
    } else if (this.draggedIndex > window.AuraState.queueIndex && dropIndex <= window.AuraState.queueIndex) {
      window.AuraState.queueIndex++;
    }

    this.draggedIndex = undefined;
    this.updateUI();
  },

  playLiked(i) {
    window.AuraState.queue = [...(window.AuraState.playlists['Liked Songs'] || [])];
    window.AuraPlayer.playFromQueue(i);
  }
};
