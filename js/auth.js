/* ===== Authentication & Sync Module ===== */
const Auth = (() => {
  let currentUser = null;
  let syncTimeout = null;

  function isMobile() {
    return /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
      || window.innerWidth <= 768;
  }

  function init() {
    // Attach sidebar button (desktop)
    const btnAuth = document.getElementById('btn-auth');
    if (btnAuth) {
      btnAuth.addEventListener('click', handleAuthClick);
    }

    const setup = () => {
      const fb = window.FirebaseAPI;
      if (!fb) {
        updateUI();
        return;
      }

      // Handle redirect result (mobile Google login returns here)
      if (fb.getRedirectResult) {
        fb.getRedirectResult(fb.auth).then((result) => {
          if (result && result.user) {
            App.closeModal('modal-auth');
          }
        }).catch(err => {
          console.error('Redirect auth error', err);
        });
      }

      fb.onAuthStateChanged(fb.auth, (user) => {
        currentUser = user;
        updateUI();
        if (user) {
          App.toast(`Welcome back, ${user.displayName || 'User'}!`, 'success');
          downloadCloudData();
        }
      });

      initAuthEvents();
    };

    if (typeof window.FirebaseAPI !== 'undefined') {
      setup();
    } else {
      window.addEventListener('firebase-ready', setup);
    }
  }

  function handleAuthClick(e) {
    if (e) e.preventDefault();
    try {
      const fb = window.FirebaseAPI;
      if (!fb) {
        App.toast('Cloud sync requires Firebase configuration in .env', 'warning');
        return;
      }
      if (currentUser) {
        fb.signOut(fb.auth).then(() => {
          App.toast('Logged out successfully');
        });
      } else {
        App.openModal('modal-auth');
      }
    } catch(err) {
      App.toast("Error: " + err.message, 'danger');
    }
  }

  function initAuthEvents() {
    const btnGoogle = document.getElementById('btn-login-google');
    if (btnGoogle) btnGoogle.addEventListener('click', () => {
      const fb = window.FirebaseAPI;
      if (!fb) return App.toast('Firebase is not configured', 'warning');
      const provider = new fb.GoogleAuthProvider();

      if (isMobile()) {
        // Use redirect on mobile — popups are blocked by mobile browsers
        fb.signInWithRedirect(fb.auth, provider);
      } else {
        // Use popup on desktop
        fb.signInWithPopup(fb.auth, provider)
          .then(() => App.closeModal('modal-auth'))
          .catch(err => { console.error('Auth error', err); App.toast('Google login failed', 'danger'); });
      }
    });

    const btnLogin = document.getElementById('btn-login-email');
    if (btnLogin) btnLogin.addEventListener('click', () => {
      const email = document.getElementById('auth-email').value;
      const pass = document.getElementById('auth-password').value;
      if (!email || !pass) return App.toast('Please enter email and password', 'danger');
      const fb = window.FirebaseAPI;
      if (!fb) return App.toast('Firebase is not configured', 'warning');
      fb.signInWithEmailAndPassword(fb.auth, email, pass)
        .then(() => { App.closeModal('modal-auth'); document.getElementById('form-auth').reset(); })
        .catch(err => App.toast(err.message.replace('Firebase: ', ''), 'danger'));
    });

    const btnSignup = document.getElementById('btn-signup-email');
    if (btnSignup) btnSignup.addEventListener('click', () => {
      const email = document.getElementById('auth-email').value;
      const pass = document.getElementById('auth-password').value;
      if (!email || !pass) return App.toast('Please enter email and password', 'danger');
      const fb = window.FirebaseAPI;
      if (!fb) return App.toast('Firebase is not configured', 'warning');
      fb.createUserWithEmailAndPassword(fb.auth, email, pass)
        .then(() => { App.closeModal('modal-auth'); document.getElementById('form-auth').reset(); })
        .catch(err => App.toast(err.message.replace('Firebase: ', ''), 'danger'));
    });
  }

  function updateUI() {
    // Update ALL auth buttons (desktop sidebar + mobile top bar)
    const buttons = [
      document.getElementById('btn-auth'),
      document.getElementById('btn-auth-mobile')
    ];

    buttons.forEach(btn => {
      if (!btn) return;
      if (currentUser) {
        const photo = currentUser.photoURL
          ? `<img src="${currentUser.photoURL}" style="width:24px; height:24px; border-radius:50%;">`
          : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
        if (btn.id === 'btn-auth-mobile') {
          btn.innerHTML = photo;
        } else {
          btn.innerHTML = `${photo} <span>Logout</span>`;
        }
        btn.classList.add('logged-in');
      } else {
        if (btn.id === 'btn-auth-mobile') {
          btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
        } else {
          btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> <span>Login</span>`;
        }
        btn.classList.remove('logged-in');
      }
    });
  }

  async function downloadCloudData() {
    if (!currentUser) return;
    const fb = window.FirebaseAPI;
    try {
      const docRef = fb.doc(fb.db, 'users', currentUser.uid);
      const docSnap = await fb.getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.workouts) localStorage.setItem('gk_workouts', JSON.stringify(data.workouts));
        if (data.food) localStorage.setItem('gk_food', JSON.stringify(data.food));
        if (data.weight) localStorage.setItem('gk_weight', JSON.stringify(data.weight));
        if (data.settings) localStorage.setItem('gk_settings', JSON.stringify(data.settings));
        if (data.templates) localStorage.setItem('gk_templates', JSON.stringify(data.templates));
        if (data.measurements) localStorage.setItem('gk_measurements', JSON.stringify(data.measurements));
        if (data.water) localStorage.setItem('gk_water', JSON.stringify(data.water));
        if (data.sessions) localStorage.setItem('gk_sessions', JSON.stringify(data.sessions));
        if (data.programs) localStorage.setItem('gk_programs', JSON.stringify(data.programs));
        if (data.activeProgram) localStorage.setItem('gk_active_program', JSON.stringify(data.activeProgram));

        App.toast('Cloud data synced!', 'success');

        // Re-render everything
        Settings.render();
        Dashboard.render();
        Workouts.render();
        Nutrition.render();
        Progress.render();
      }
    } catch (err) {
      console.error('Error fetching cloud data', err);
    }
  }

  function queueSync() {
    if (!currentUser) return;
    clearTimeout(syncTimeout);
    syncTimeout = setTimeout(async () => {
      const fb = window.FirebaseAPI;
      const data = {
        workouts: Storage.getWorkouts(),
        food: Storage.getFood(),
        weight: Storage.getWeightLog(),
        settings: Settings.getSettings(),
        templates: Storage.getTemplates(),
        measurements: Storage.getMeasurements(),
        water: Storage.getWaterLog(),
        sessions: Storage.getSessions(),
        programs: Storage.getPrograms(),
        activeProgram: Storage.getActiveProgram(),
        lastUpdated: Date.now()
      };
      try {
        const docRef = fb.doc(fb.db, 'users', currentUser.uid);
        await fb.setDoc(docRef, data);
        console.log('Cloud sync complete');
      } catch (err) {
        console.error('Error syncing to cloud', err);
      }
    }, 2000); // debounce 2s
  }

  return { init, queueSync, isUserLoggedIn: () => !!currentUser, handleAuthClick };
})();

window.Auth = Auth;
