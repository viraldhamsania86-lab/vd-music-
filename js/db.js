// db.js
window.AuraDB = {
  // Save user profile to Firestore
  async saveUserProfile(user) {
    if (!window.db || !user) return;
    
    const userRef = window.db.collection('users').doc(user.uid);
    try {
      await userRef.set({
        uid: user.uid,
        email: user.email || '',
        phoneNumber: user.phoneNumber || '',
        displayName: user.displayName || 'User',
        photoURL: user.photoURL || '',
        lastLogin: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    } catch (error) {
      console.error("Error saving user profile:", error);
    }
  },

  // Save liked song
  async saveLikedSong(songId, songData) {
    const user = window.auth ? window.auth.currentUser : null;
    if (!user || !window.db) return;
    
    try {
      await window.db.collection('users').doc(user.uid)
        .collection('liked_songs').doc(songId).set({
          ...songData,
          addedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    } catch (error) {
      console.error("Error saving liked song:", error);
    }
  },

  // Remove liked song
  async removeLikedSong(songId) {
    const user = window.auth ? window.auth.currentUser : null;
    if (!user || !window.db) return;
    
    try {
      await window.db.collection('users').doc(user.uid)
        .collection('liked_songs').doc(songId).delete();
    } catch (error) {
      console.error("Error removing liked song:", error);
    }
  },

  // Save API key to Firestore
  async saveApiKey(keyData) {
    if (!window.db || !keyData || !keyData.key) return;
    try {
      await window.db.collection('api_keys').doc(keyData.key).set({
        ...keyData,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    } catch (e) {
      console.warn("Error saving API key to Firestore:", e);
    }
  },

  // Fetch all API keys from Firestore
  async getAllApiKeys() {
    if (!window.db) return [];
    try {
      const snap = await window.db.collection('api_keys').get();
      const keys = [];
      snap.forEach(doc => keys.push(doc.data()));
      return keys;
    } catch (e) {
      console.warn("Error fetching API keys from Firestore:", e);
      return [];
    }
  },

  // Update API Key Status (approve / reject)
  async updateApiKeyStatus(key, status) {
    if (!window.db || !key) return;
    try {
      await window.db.collection('api_keys').doc(key).set({
        status: status,
        approvedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    } catch (e) {
      console.warn("Error updating API key status in Firestore:", e);
    }
  }
};

window.AuraApiKeys = {
  getAllKeys() {
    try {
      const keys = JSON.parse(localStorage.getItem('vmusic_all_api_keys') || '[]');
      const masterKey = {
        key: 'vd_owner_master_key_86593',
        createdFor: 'Owner (viraldhamsania86@gmail.com)',
        createdAt: 'Auto-Approved',
        status: 'approved',
        requestedBy: 'Owner'
      };
      if (!keys.some(k => k.key === masterKey.key)) {
        keys.unshift(masterKey);
        localStorage.setItem('vmusic_all_api_keys', JSON.stringify(keys));
      }
      return keys;
    } catch(e) {
      return [];
    }
  },

  saveKeyLocally(keyObj) {
    try {
      const keys = this.getAllKeys();
      const idx = keys.findIndex(k => k.key === keyObj.key);
      if (idx >= 0) {
        keys[idx] = { ...keys[idx], ...keyObj };
      } else {
        keys.unshift(keyObj);
      }
      localStorage.setItem('vmusic_all_api_keys', JSON.stringify(keys));
      if (window.AuraDB) {
        window.AuraDB.saveApiKey(keyObj).catch(() => {});
      }
    } catch(e) {
      console.warn('saveKeyLocally error:', e);
    }
  },

  async syncWithRemote() {
    if (!window.AuraDB || !window.db) return;
    try {
      const remoteKeys = await window.AuraDB.getAllApiKeys();
      if (remoteKeys && Array.isArray(remoteKeys) && remoteKeys.length > 0) {
        const local = this.getAllKeys();
        remoteKeys.forEach(rk => {
          if (!rk || !rk.key) return;
          const idx = local.findIndex(l => l.key === rk.key);
          if (idx >= 0) local[idx] = { ...local[idx], ...rk };
          else local.push(rk);
        });
        localStorage.setItem('vmusic_all_api_keys', JSON.stringify(local));
      }
    } catch(e) {
      console.warn('syncWithRemote error:', e);
    }
  },

  async getKeyStatus(key) {
    if (!key) return 'pending_admin';
    const keys = this.getAllKeys();
    const found = keys.find(k => k.key === key);
    if (found && found.status) return found.status;

    // Check single key status stored in localStorage
    const storedKey = localStorage.getItem('vmusic_dev_api_key');
    if (storedKey === key) {
      const singleStatus = localStorage.getItem('vmusic_dev_api_key_status');
      if (singleStatus) return singleStatus;
    }

    // Try background sync without blocking
    this.syncWithRemote().catch(() => {});

    return 'pending_admin';
  },

  async setKeyStatus(key, status) {
    if (!key) return;
    const keys = this.getAllKeys();
    const found = keys.find(k => k.key === key);
    if (found) {
      found.status = status;
      found.updatedAt = new Date().toISOString();
      localStorage.setItem('vmusic_all_api_keys', JSON.stringify(keys));
    } else {
      keys.push({ key, status, createdAt: new Date().toLocaleDateString() });
      localStorage.setItem('vmusic_all_api_keys', JSON.stringify(keys));
    }
    const currentKey = localStorage.getItem('vmusic_dev_api_key');
    if (currentKey === key) {
      localStorage.setItem('vmusic_dev_api_key_status', status);
    }
    if (window.AuraDB) {
      await window.AuraDB.updateApiKeyStatus(key, status).catch(() => {});
    }
  }
};
