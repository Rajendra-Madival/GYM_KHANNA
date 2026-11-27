import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider, onAuthStateChanged, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

async function initFirebase() {
  try {
    const res = await fetch('/api/firebase-config');
    if (!res.ok) throw new Error('Failed to load Firebase config');
    const config = await res.json();

    if (!config.configured || !config.apiKey || !config.projectId) {
      window.FirebaseAPI = null;
      window.dispatchEvent(new Event('firebase-ready'));
      return;
    }

    const app = initializeApp({
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId: config.projectId,
      storageBucket: config.storageBucket,
      messagingSenderId: config.messagingSenderId,
      appId: config.appId,
      measurementId: config.measurementId
    });
    const auth = getAuth(app);
    const db = getFirestore(app);

    window.FirebaseAPI = {
      auth, db, signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider, onAuthStateChanged, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, doc, setDoc, getDoc
    };
  } catch (err) {
    console.warn('Firebase initialization skipped:', err.message);
    window.FirebaseAPI = null;
  }

  // Dispatch an event so other scripts know Firebase setup finished
  window.dispatchEvent(new Event('firebase-ready'));
}

initFirebase();
