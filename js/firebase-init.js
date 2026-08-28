// firebase-init.js
if (typeof firebase !== 'undefined') {
  const isConfigured = typeof FIREBASE_CONFIG !== 'undefined' &&
    FIREBASE_CONFIG.apiKey &&
    !FIREBASE_CONFIG.apiKey.startsWith('YOUR_');

  if (isConfigured) {
    try {
      firebase.initializeApp(FIREBASE_CONFIG);
      window.db = firebase.firestore();
      window.auth = firebase.auth();
      
      // Set persistence to LOCAL
      window.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
        .catch((error) => {
          console.warn("Firebase persistence warning:", error);
        });
    } catch (e) {
      console.warn("Firebase initialization warning:", e);
    }
  } else {
    console.info("Firebase: Running with local guest storage (No custom Firebase credentials configured).");
  }
} else {
  console.warn("Firebase SDK not loaded.");
}
