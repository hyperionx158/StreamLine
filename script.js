// ============================================================
// StreamLine / GameSite — application script
// ============================================================

// ---------- Firebase configuration ----------
const firebaseConfig = {
  apiKey: "AIzaSyAM6Pq6AC428sR5S73OE3M08g3iLhMb2K0",
  authDomain: "gamesite-hyperion158.firebaseapp.com",
  projectId: "gamesite-hyperion158",
  storageBucket: "gamesite-hyperion158.firebasestorage.app",
  messagingSenderId: "966878686003",
  appId: "1:966878686003:web:09e66046995e65edd56c46",
  measurementId: "G-XJB3X39V3E"
};

// ---------- Firebase init (fails soft -> demo mode) ----------
let auth = null;
let db = null;
let isFirebaseReady = false;

try {
  if (typeof firebase === "undefined") throw new Error("Firebase SDK did not load");
  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.firestore();
  isFirebaseReady = !!firebaseConfig.apiKey && !firebaseConfig.apiKey.includes("YOUR_");
} catch (err) {
  console.warn("Firebase unavailable — running in local demo mode:", err);
  isFirebaseReady = false;
}

const usersCollection = isFirebaseReady ? db.collection("users") : null;
const resetRequestsCollection = isFirebaseReady ? db.collection("passwordResetRequests") : null;
const chatCollection = isFirebaseReady ? db.collection("chat") : null;

// ---------- DOM shortcuts ----------
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

// Screens
const loginScreen = $("#login-screen");
const loadingScreen = $("#loading-screen");
const mainApp = $("#main-app");
const loginBox = $(".login-box");

// Auth forms
const loginForm = $("#login-form");
const signupForm = $("#signup-form");
const forgotForm = $("#forgot-password-form");
const authError = $("#auth-error");

// Main app chrome
const navItems = $$(".nav-item");
const accountAvatar = $("#account-avatar");
const accountName = $("#account-name");
const topAvatar = $("#top-avatar");
const topName = $("#top-name");
const playtimeDisplay = $("#playtime-display");

const DEFAULT_AVATAR = "https://static.steamstatic.com/public/images/msg_steam.png";

// Firebase's Email/Password provider needs an address. Accounts are
// username-only, so we derive a private address from the username.
const ACCOUNT_EMAIL_DOMAIN = "streamline.local";

function usernameKey(name) {
  return String(name || "").trim().toLowerCase();
}

function usernameToEmail(name) {
  return `${usernameKey(name)}@${ACCOUNT_EMAIL_DOMAIN}`;
}

function isSyntheticEmail(email) {
  return String(email || "").toLowerCase().endsWith("@" + ACCOUNT_EMAIL_DOMAIN);
}

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,20}$/;

// ---------- Constants ----------
const REWARD_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
const REWARD_AMOUNT = 20;
const STARTING_COINS = 150;

const SHOP_ITEMS = [
  {
    id: "gif_banner",
    name: "Custom GIF Banner",
    description: "Animated profile banner",
    price: 1200,
    image: "https://picsum.photos/seed/banner/160/160"
  },
  {
    id: "profile_deco",
    name: "Profile Deco",
    description: "Decorate your profile",
    price: 600,
    image: "https://picsum.photos/seed/deco/160/160"
  }
];

const ACHIEVEMENTS = [
  { id: "first_login", name: "Welcome Aboard", desc: "Create or log into your account" },
  { id: "first_play", name: "Getting Started", desc: "Start playing a game" },
  { id: "ten_minutes", name: "Dedicated", desc: "Play for 10 minutes" },
  { id: "one_hour", name: "Marathoner", desc: "Play for 1 hour" },
  { id: "first_purchase", name: "Fashionista", desc: "Buy a cosmetic item" },
  { id: "first_message", name: "Say Hello", desc: "Send your first chat message" }
];

const GAMES = [
  { id: "neon-drift", title: "Neon Drift", image: "https://picsum.photos/seed/neondrift/400/225" },
  { id: "castle-siege", title: "Castle Siege", image: "https://picsum.photos/seed/castle/400/225" },
  { id: "pixel-quest", title: "Pixel Quest", image: "https://picsum.photos/seed/pixelquest/400/225" },
  { id: "star-harbor", title: "Star Harbor", image: "https://picsum.photos/seed/starharbor/400/225" },
  { id: "deep-signal", title: "Deep Signal", image: "https://picsum.photos/seed/deepsignal/400/225" },
  { id: "tiny-kingdoms", title: "Tiny Kingdoms", image: "https://picsum.photos/seed/tinykingdoms/400/225" }
];

// ---------- Runtime state ----------
let suppressAuthListener = false;

const state = {
  user: null,          // { uid, displayName, photoURL }
  data: null,          // { coins, purchasedCosmetics, achievements, playTime, playSeconds }
  chatUnsubscribe: null,
  demoTimer: null,
  playingGame: null,
  sessionPlayMs: 0,
  sessionCoins: 0
};

// ============================================================
// Small helpers
// ============================================================
function formatDuration(ms) {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function showAuthMessage(message, isSuccess) {
  if (!authError) return;
  authError.textContent = message;
  authError.style.display = "block";
  authError.style.color = isSuccess ? "var(--success-green)" : "var(--error-red)";
}

function hideAuthMessage() {
  if (!authError) return;
  authError.style.display = "none";
  authError.textContent = "";
}

// ============================================================
// Auth form switching (this is the part that was broken)
// ============================================================
function setAuthMode(mode) {
  if (!loginBox) return;
  loginBox.classList.remove("mode-login", "mode-signup", "mode-forgot");
  loginBox.classList.add(`mode-${mode}`);
}

function showLoginForm() {
  if (!loginForm) return;
  loginForm.style.display = "block";
  signupForm.style.display = "none";
  forgotForm.style.display = "none";
  setAuthMode("login");
  hideAuthMessage();
  const usernameField = $("#login-username");
  if (usernameField) usernameField.focus();
}

function showSignupForm() {
  if (!signupForm) return;
  loginForm.style.display = "none";
  signupForm.style.display = "block";
  forgotForm.style.display = "none";
  setAuthMode("signup");
  hideAuthMessage();
  const field = $("#signup-username");
  if (field) field.focus();
}

function showForgotPasswordForm() {
  if (!forgotForm) return;
  loginForm.style.display = "none";
  signupForm.style.display = "none";
  forgotForm.style.display = "block";
  setAuthMode("forgot");
  hideAuthMessage();
  const field = $("#forgot-identifier");
  if (field) field.focus();
}

// Direct listeners on the exact links that exist in index.html.
// (Using ids, not fragile descendant selectors.)
const signupLink = $(".signup-link");
if (signupLink) {
  signupLink.addEventListener("click", (e) => {
    e.preventDefault();
    showSignupForm();
  });
}

const forgotLink = $(".forgot-password-link");
if (forgotLink) {
  forgotLink.addEventListener("click", (e) => {
    e.preventDefault();
    showForgotPasswordForm();
  });
}

const backFromSignup = $("#login-link-from-signup");
if (backFromSignup) {
  backFromSignup.addEventListener("click", (e) => {
    e.preventDefault();
    showLoginForm();
  });
}

const backFromForgot = $("#back-to-login-from-forgot");
if (backFromForgot) {
  backFromForgot.addEventListener("click", (e) => {
    e.preventDefault();
    showLoginForm();
  });
}

// ============================================================
// Screens
// ============================================================
function showLoginScreen() {
  mainApp.style.display = "none";
  loadingScreen.style.display = "none";
  loginScreen.style.display = "block";
  showLoginForm();
}

function showLoadingScreen(displayName, photoURL) {
  loginScreen.style.display = "none";
  mainApp.style.display = "none";
  loadingScreen.style.display = "block";
  if (accountName) accountName.textContent = displayName || "Player";
  if (accountAvatar && photoURL) accountAvatar.src = photoURL;
}

function enterApp() {
  loadingScreen.style.display = "none";
  loginScreen.style.display = "none";
  mainApp.style.display = "block";

  const name = (state.user && state.user.displayName) || "Player";
  const photo = (state.user && state.user.photoURL) || DEFAULT_AVATAR;

  [topAvatar, $("#profile-avatar")].forEach((img) => {
    if (img) img.src = photo;
  });
  [topName, $("#profile-name")].forEach((el) => {
    if (el) el.textContent = name;
  });

  renderCoins();
  renderGames();
  renderFriends();
  renderProfile("info");
  renderShop();
  renderAchievementsModal();
  initChat();
  switchSection("store");
}

function renderCoins() {
  const coins = state.data ? state.data.coins : 0;
  const el = $("#profile-coins");
  if (el) el.textContent = `Coins: ${coins}`;
  const badge = $("#coin-balance");
  if (badge) badge.textContent = coins;
}

// ============================================================
// Local demo storage
// ============================================================
const MOCK_USERS_KEY = "gamesite_mock_users";
const MOCK_SESSION_KEY = "gamesite_mock_session";

function loadLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocalJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn("localStorage write failed:", err);
  }
}

function loadMockUsers() {
  return loadLocalJson(MOCK_USERS_KEY, {});
}

function userDataKey(uid) {
  return `gamesite_userdata_${uid}`;
}

function defaultUserData(displayName) {
  return {
    displayName: displayName || "Player",
    coins: STARTING_COINS,
    purchasedCosmetics: [],
    achievements: [],
    playTime: 0 // total milliseconds played
  };
}

function loadLocalUserData(uid, displayName) {
  const data = loadLocalJson(userDataKey(uid), null);
  if (data) {
    data.achievements = data.achievements || [];
    data.purchasedCosmetics = data.purchasedCosmetics || [];
    data.playTime = data.playTime || 0;
    data.coins = typeof data.coins === "number" ? data.coins : STARTING_COINS;
    return data;
  }
  let fresh = defaultUserData(displayName);
  if (uid === "demo-user") fresh = { ...fresh, coins: 5000 }; // plenty to test the shop
  saveLocalJson(userDataKey(uid), fresh);
  return fresh;
}

// ============================================================
// User data (Firebase or local)
// ============================================================
async function loadUserData() {
  if (!state.user) return defaultUserData();

  if (isFirebaseReady && usersCollection) {
    try {
      const ref = usersCollection.doc(state.user.uid);
      const snap = await ref.get();
      if (snap.exists) {
        const data = snap.data() || {};
        return {
          displayName: data.displayName || state.user.displayName,
          coins: typeof data.coins === "number" ? data.coins : STARTING_COINS,
          purchasedCosmetics: data.purchasedCosmetics || [],
          achievements: data.achievements || [],
          playTime: data.playTime || 0
        };
      }
      const fresh = defaultUserData(state.user.displayName);
      await ref.set(fresh);
      return fresh;
    } catch (err) {
      console.warn("Could not read Firestore profile:", err);
    }
  }
  return loadLocalUserData(state.user.uid, state.user.displayName);
}

let saveTimer = null;
function saveUserData(immediate) {
  if (!state.data || !state.user) return;
  const persist = () => {
    if (isFirebaseReady && usersCollection) {
      usersCollection.doc(state.user.uid).set(state.data, { merge: true }).catch((err) => {
        console.warn("Could not save profile:", err);
      });
    } else {
      saveLocalJson(userDataKey(state.user.uid), state.data);
    }
  };
  clearTimeout(saveTimer);
  if (immediate) persist();
  else saveTimer = setTimeout(persist, 400);
}

// ============================================================
// Login
// ============================================================
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const identifier = $("#login-username").value.trim();
  const password = $("#login-password").value;

  if (!identifier || !password) {
    showAuthMessage("Please enter your username and password.");
    return;
  }

  const button = loginForm.querySelector('button[type="submit"]');
  if (button) button.disabled = true;

  // A plain username is turned into its private account address.
  const email = identifier.includes("@") ? identifier : usernameToEmail(identifier);

  try {
    if (isFirebaseReady && auth) {
      const cred = await auth.signInWithEmailAndPassword(email, password);
      // The onAuthStateChanged listener below performs the screen transition.
      state.user = {
        uid: cred.user.uid,
        displayName: cred.user.displayName || identifier.split("@")[0],
        photoURL: cred.user.photoURL || DEFAULT_AVATAR
      };
    } else {
      const users = loadMockUsers();
      const record = users[usernameKey(identifier)] ||
        users[usernameKey(identifier.split("@")[0])];
      if (!record || record.password !== password) {
        showAuthMessage("Invalid username or password. New here? Create an account.");
        return;
      }
      state.user = { uid: record.uid, displayName: record.displayName, photoURL: DEFAULT_AVATAR };
      state.data = loadLocalUserData(record.uid, record.displayName);
      saveLocalJson(MOCK_SESSION_KEY, record.uid);
      showLoadingScreen(state.user.displayName, state.user.photoURL);
      setTimeout(enterApp, 1400);
    }
  } catch (err) {
    showAuthMessage(friendlyAuthError(err, identifier));
  } finally {
    if (button) button.disabled = false;
  }
});

// ============================================================
// Sign up
// ============================================================
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = $("#signup-username").value.trim();
  const password = $("#signup-password").value;

  if (!username || !password) {
    showAuthMessage("Choose a username and a password.");
    return;
  }
  if (!USERNAME_PATTERN.test(username)) {
    showAuthMessage("Usernames are 3-20 characters: letters, numbers, _ . or -");
    return;
  }
  if (password.length < 6) {
    showAuthMessage("Password must be at least 6 characters.");
    return;
  }

  const button = signupForm.querySelector('button[type="submit"]');
  if (button) button.disabled = true;

  try {
    if (isFirebaseReady && auth) {
      // Don't let the auth listener jump into the app mid-signup.
      suppressAuthListener = true;
      const cred = await auth.createUserWithEmailAndPassword(usernameToEmail(username), password);
      await cred.user.updateProfile({ displayName: username });
      await usersCollection.doc(cred.user.uid).set(defaultUserData(username));

      await auth.signOut();
      signupForm.reset();
      showLoginForm();
      showAuthMessage(`Account "${username}" created. You can log in now.`, true);
      setTimeout(() => { suppressAuthListener = false; }, 1000);
    } else {
      const users = loadMockUsers();
      const key = usernameKey(username);
      if (users[key]) {
        showAuthMessage("That username is already taken.");
        return;
      }
      const uid = `local_${Date.now()}`;
      users[key] = { uid, displayName: username, password };
      saveLocalJson(MOCK_USERS_KEY, users);
      saveLocalJson(userDataKey(uid), defaultUserData(username));

      signupForm.reset();
      showLoginForm();
      showAuthMessage(`Account "${username}" created. You can log in now.`, true);
    }
  } catch (err) {
    suppressAuthListener = false;
    showAuthMessage(friendlyAuthError(err, username));
  } finally {
    if (button) button.disabled = false;
  }
});

// ============================================================
// Forgot password
// ============================================================
forgotForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const identifier = $("#forgot-identifier").value.trim();
  if (!identifier) {
    showAuthMessage("Enter your username.");
    return;
  }

  const button = forgotForm.querySelector('button[type="submit"]');
  if (button) button.disabled = true;

  try {
    // Username-only accounts have no inbox, so the request goes to the
    // admin (and is recorded in Firestore for them to action).
    if (isFirebaseReady && auth) {
      try {
        await resetRequestsCollection.add({
          username: identifier.includes("@") ? identifier.split("@")[0] : identifier,
          email: identifier.includes("@") ? identifier : usernameToEmail(identifier),
          requestedAt: firebase.firestore.FieldValue.serverTimestamp(),
          status: "pending",
          resolved: false
        });
      } catch (err) {
        console.warn("Could not log reset request:", err);
      }

      // Real email addresses can still use Firebase's own reset mail.
      if (identifier.includes("@") && !isSyntheticEmail(identifier)) {
        await auth.sendPasswordResetEmail(identifier);
        forgotForm.reset();
        showLoginForm();
        showAuthMessage(`Password reset email sent to ${identifier}.`, true);
      } else {
        forgotForm.reset();
        showLoginForm();
        showAuthMessage(
          "Reset request sent to the admin. They will reset your password shortly.",
          true
        );
      }
    } else {
      const users = loadMockUsers();
      const record = users[usernameKey(identifier)];
      if (!record) {
        showAuthMessage("No account found. Create one first.");
        return;
      }
      const queue = loadLocalJson("gamesite_reset_requests", []);
      queue.push({ username: record.displayName, time: Date.now(), status: "pending" });
      saveLocalJson("gamesite_reset_requests", queue);
      forgotForm.reset();
      showLoginForm();
      showAuthMessage("Reset request sent to the admin.", true);
    }
  } catch (err) {
    showAuthMessage(friendlyAuthError(err, identifier));
  } finally {
    if (button) button.disabled = false;
  }
});

function friendlyAuthError(err, identifier) {
  const code = (err && err.code) || "";
  const byUsername = !String(identifier || "").includes("@");

  if (code.includes("user-not-found")) {
    return byUsername ? "No account with that username." : "No account found with those details.";
  }
  if (code.includes("wrong-password") || code.includes("invalid-credential")) return "Incorrect password.";
  if (code.includes("email-already-in-use")) {
    return byUsername ? "That username is already taken." : "That email is already registered.";
  }
  if (code.includes("invalid-email")) {
    return byUsername ? "That username has characters that aren't allowed." : "That email address looks invalid.";
  }
  if (code.includes("too-many-requests")) return "Too many attempts. Please wait a moment.";
  if (code.includes("network-request-failed")) return "Network error. Check your connection.";
  if (code.includes("operation-not-allowed")) return "Email/Password sign-in is not enabled in Firebase yet.";
  return (err && err.message) || "Something went wrong. Please try again.";
}

// ============================================================
// Session restore
// ============================================================
function restoreDemoSession() {
  const uid = loadLocalJson(MOCK_SESSION_KEY, null);
  if (!uid) return false;
  const users = loadMockUsers();
  const record = Object.values(users).find((u) => u.uid === uid) ||
    (uid === "demo-user" ? { uid: "demo-user", displayName: "DemoUser" } : null);
  if (!record) return false;
  state.user = { uid: record.uid, displayName: record.displayName, photoURL: DEFAULT_AVATAR };
  state.data = loadLocalUserData(record.uid, record.displayName);
  showLoadingScreen(state.user.displayName, state.user.photoURL);
  setTimeout(enterApp, 900);
  return true;
}

if (isFirebaseReady && auth) {
  auth.onAuthStateChanged(async (user) => {
    if (!user) {
      stopPlaytime();
      state.user = null;
      state.data = null;
      showLoginScreen();
      return;
    }
    // Skip if we already finished logging in manually.
    if (state.user && state.user.uid === user.uid && mainApp.style.display === "block") return;
    state.user = {
      uid: user.uid,
      displayName: user.displayName || (user.email || "").split("@")[0] || "Player",
      photoURL: user.photoURL || DEFAULT_AVATAR
    };
    state.data = await loadUserData();
    showLoadingScreen(state.user.displayName, state.user.photoURL);
    setTimeout(enterApp, 1200);
  });
} else {
  // Demo mode: seed a demo account, then either restore a session or show login.
  const users = loadMockUsers();
  if (!users.demouser && !users.demo) {
    users.demouser = {
      uid: "demo-user",
      displayName: "DemoUser",
      email: "demo@example.com",
      password: "demo123"
    };
    saveLocalJson(MOCK_USERS_KEY, users);
  }
  if (!restoreDemoSession()) showLoginScreen();
}

// ============================================================
// Logout
// ============================================================
const logoutBtn = $("#logout-btn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async (e) => {
    e.preventDefault();
    stopPlaytime();
    if (isFirebaseReady && auth) {
      try {
        await auth.signOut();
      } catch (err) {
        console.warn(err);
      }
    } else {
      localStorage.removeItem(MOCK_SESSION_KEY);
    }
    if (state.chatUnsubscribe) {
      state.chatUnsubscribe();
      state.chatUnsubscribe = null;
    }
    state.user = null;
    state.data = null;
    loginForm.reset();
    signupForm.reset();
    showLoginScreen();
  });
}

// Make dropdown links work on click too (helpful on touch devices).
const userBar = $(".user-bar");
if (userBar) {
  userBar.addEventListener("click", () => userBar.classList.toggle("open"));
}

// ============================================================
// Navigation
// ============================================================
const SECTIONS = {
  store: $("#store-section"),
  library: $("#library-section"),
  community: $("#chat-section"),
  profile: $("#profile-section")
};

function switchSection(name) {
  Object.entries(SECTIONS).forEach(([key, el]) => {
    if (!el) return;
    el.style.display = key === name ? (key === "community" ? "block" : "block") : "none";
  });
  navItems.forEach((a) => a.classList.toggle("active", a.dataset.section === name));
  if (name === "profile") renderProfile("info");
}

navItems.forEach((item) => {
  item.addEventListener("click", (e) => {
    e.preventDefault();
    switchSection(item.dataset.section || "store");
  });
});

const profileLink = $("#profile-link");
if (profileLink) profileLink.addEventListener("click", (e) => { e.preventDefault(); switchSection("profile"); });

const sidebarLinks = $$(".sidebar-nav a");
sidebarLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    sidebarLinks.forEach((l) => l.classList.remove("active"));
    link.classList.add("active");
    const label = link.textContent.trim();
    if (label === "All Games" || label === "Played") switchSection("library");
  });
});

// ============================================================
// Store / library rendering
// ============================================================
function gameCard(game) {
  return `
    <div class="grid-card" data-game="${game.id}">
      <img src="${game.image}" alt="${game.title}" loading="lazy">
      <h3>${game.title}</h3>
      <a href="#" class="play-btn" data-play="${game.id}">Play</a>
    </div>`;
}

function renderGames() {
  const storeGrid = $("#game-grid");
  if (storeGrid) storeGrid.innerHTML = GAMES.map(gameCard).join("");

  const libraryGrid = $("#library-grid");
  if (libraryGrid) {
    libraryGrid.innerHTML = GAMES.map(gameCard).join("");
  }

  $$("[data-play]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const game = GAMES.find((g) => g.id === btn.dataset.play);
      if (game) startPlaytime(game);
    });
  });
}

function renderFriends() {
  const list = $("#friends-list");
  if (!list) return;
  const friends = [
    { name: "PixelPal", status: "online", game: "Neon Drift" },
    { name: "Alex", status: "online", game: "Castle Siege" },
    { name: "Sam", status: "offline" },
    { name: "Riley", status: "offline" }
  ];
  list.innerHTML = friends
    .map((f) => {
      if (f.status === "online") {
        return `<div class="friend-item friend-online">${f.name} — playing ${f.game}</div>`;
      }
      return `<div class="friend-item friend-offline">${f.name} — offline</div>`;
    })
    .join("");
}

// ============================================================
// Playtime + coin rewards
// ============================================================
function startPlaytime(game) {
  if (!state.data) return;
  stopPlaytime();
  state.playingGame = game.title;
  state.sessionPlayMs = 0;

  if (playtimeDisplay) {
    playtimeDisplay.style.display = "block";
    playtimeDisplay.classList.add("playing");
    updatePlaytimeDisplay();
  }

  state.demoTimer = setInterval(() => {
    state.sessionPlayMs += 1000;
    if (state.data) state.data.playTime = (state.data.playTime || 0) + 1000;

    if (state.sessionPlayMs % REWARD_INTERVAL_MS === 0) {
      addCoins(REWARD_AMOUNT);
      state.sessionCoins += REWARD_AMOUNT;
    }
    if (state.sessionPlayMs % 10000 === 0) saveUserData(true);
    if (state.sessionPlayMs === 60000 || state.sessionPlayMs === 3600000) checkAchievements();
    updatePlaytimeDisplay();
  }, 1000);

  checkAchievements();
}

function updatePlaytimeDisplay() {
  if (!playtimeDisplay) return;
  const intoCycle = state.sessionPlayMs % REWARD_INTERVAL_MS;
  const remaining = REWARD_INTERVAL_MS - intoCycle;
  playtimeDisplay.innerHTML =
    `▶ Playing <strong>${state.playingGame}</strong> · ${formatDuration(state.sessionPlayMs)} ` +
    `<span style="color:var(--steam-muted)">· +${REWARD_AMOUNT} coins in ${formatDuration(remaining)}</span>`;
}

function stopPlaytime() {
  if (state.demoTimer) {
    clearInterval(state.demoTimer);
    state.demoTimer = null;
  }
  if (playtimeDisplay) {
    playtimeDisplay.style.display = "none";
    playtimeDisplay.classList.remove("playing");
  }
  if (state.data) saveUserData(true);
  state.playingGame = null;
  state.sessionPlayMs = 0;
}

if (playtimeDisplay) {
  playtimeDisplay.addEventListener("click", stopPlaytime);
}

function addCoins(amount) {
  if (!state.data) return;
  state.data.coins = (state.data.coins || 0) + amount;
  renderCoins();
  saveUserData();
}

// ============================================================
// Achievements
// ============================================================
function hasAchievement(id) {
  return !!(state.data && state.data.achievements.includes(id));
}

function unlockAchievement(id) {
  if (!state.data || hasAchievement(id)) return;
  state.data.achievements.push(id);
  saveUserData(true);
  renderAchievementsModal();
  const meta = ACHIEVEMENTS.find((a) => a.id === id);
  showToast(`Achievement unlocked: ${meta ? meta.name : id}`);
}

function showToast(message) {
  let toast = $("#app-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "app-toast";
    toast.style.cssText =
      "position:fixed;top:80px;right:20px;background:#2a2d37;border-left:4px solid #2ecc71;" +
      "color:#c9d1d9;padding:.8rem 1.2rem;border-radius:6px;box-shadow:0 6px 18px rgba(0,0,0,.4);" +
      "z-index:10000;font-size:.85rem;transition:opacity .3s;";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.opacity = "1";
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toast.style.opacity = "0";
  }, 3000);
}

function checkAchievements() {
  if (!state.data) return;
  unlockAchievement("first_login");

  if (state.playingGame) unlockAchievement("first_play");
  const played = state.data.playTime || 0;
  if (played >= 10 * 60 * 1000) unlockAchievement("ten_minutes");
  if (played >= 60 * 60 * 1000) unlockAchievement("one_hour");
  if ((state.data.purchasedCosmetics || []).length > 0) unlockAchievement("first_purchase");
  if (state.data.sentMessage) unlockAchievement("first_message");
}

function renderAchievementsModal() {
  const list = $("#achievements-list");
  if (!list) return;
  list.innerHTML = ACHIEVEMENTS.map((a) => {
    const done = hasAchievement(a.id);
    return `
      <div class="achievement-card ${done ? "completed" : "incomplete"}">
        <h4>${a.name}</h4>
        <p>${a.desc}</p>
        <div class="status">${done ? "✔ Unlocked" : "Locked"}</div>
      </div>`;
  }).join("");
}

// ============================================================
// Shop
// ============================================================
function renderShop() {
  const shopList = $("#shop-list");
  if (!shopList) return;
  const owned = state.data ? state.data.purchasedCosmetics : [];
  shopList.innerHTML = SHOP_ITEMS.map((item) => {
    const isOwned = owned.includes(item.id);
    return `
      <div class="shop-item ${isOwned ? "owned" : ""}">
        <img src="${item.image}" alt="${item.name}">
        <h4>${item.name}</h4>
        <p>${item.description}</p>
        <div class="price">${item.price} coins</div>
        <div class="owned">Owned</div>
        <button class="buy-btn" data-buy="${item.id}" ${isOwned ? "disabled" : ""}>
          ${isOwned ? "Purchased" : "Buy"}
        </button>
      </div>`;
  }).join("");

  shopList.querySelectorAll("[data-buy]").forEach((btn) => {
    btn.addEventListener("click", () => buyItem(btn.dataset.buy));
  });
}

function buyItem(id) {
  if (!state.data) return;
  const item = SHOP_ITEMS.find((i) => i.id === id);
  if (!item) return;

  if (state.data.purchasedCosmetics.includes(id)) {
    setPurchaseResult("You already own this item.");
    return;
  }
  if (state.data.coins < item.price) {
    setPurchaseResult(`Not enough coins — you need ${item.price - state.data.coins} more.`);
    return;
  }

  state.data.coins -= item.price;
  state.data.purchasedCosmetics.push(id);
  saveUserData(true);
  renderCoins();
  renderShop();
  checkAchievements();
  setPurchaseResult(`Purchased ${item.name}!`);
}

function setPurchaseResult(message) {
  const el = $("#purchase-result");
  if (el) el.textContent = message;
}

const shopLink = $("#shop-link");
if (shopLink) {
  shopLink.addEventListener("click", (e) => {
    e.preventDefault();
    openModal("#shop-modal");
  });
}

const achievementsLink = $("#achievements-link");
if (achievementsLink) {
  achievementsLink.addEventListener("click", (e) => {
    e.preventDefault();
    openModal("#achievements-modal");
  });
}

// ============================================================
// Modals
// ============================================================
function openModal(selector) {
  const modal = $(selector);
  if (!modal) return;
  if (selector === "#shop-modal") {
    renderShop();
    setPurchaseResult("");
  }
  if (selector === "#achievements-modal") renderAchievementsModal();
  modal.style.display = "flex";
}

function closeModals() {
  $$(".modal").forEach((m) => (m.style.display = "none"));
}

$$(".modal").forEach((modal) => {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModals();
  });
  const closeBtn = modal.querySelector(".modal-close");
  if (closeBtn) closeBtn.addEventListener("click", closeModals);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModals();
});

// ============================================================
// Profile tabs
// ============================================================
$$(".profile-tabs button").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$(".profile-tabs button").forEach((b) => b.classList.remove("tab-active"));
    btn.classList.add("tab-active");
    renderProfile(btn.dataset.tab);
  });
});

function renderProfile(tab) {
  const content = $("#profile-content");
  if (!content || !state.data) return;

  if (tab === "achievements") {
    const unlocked = state.data.achievements.length;
    content.innerHTML = `<p>${unlocked} / ${ACHIEVEMENTS.length} achievements unlocked</p>`;
    renderAchievementsModal();
    return;
  }

  if (tab === "shop") {
    content.innerHTML = `<p>Spend your coins on cosmetics.</p>
      <button class="btn-login" style="max-width:220px;margin:1rem auto;" id="open-shop-btn">Open Shop</button>`;
    const openBtn = $("#open-shop-btn");
    if (openBtn) openBtn.addEventListener("click", () => openModal("#shop-modal"));
    return;
  }

  const hours = ((state.data.playTime || 0) / 3600000).toFixed(1);
  content.innerHTML = `
    <p style="margin-bottom:.5rem;"><strong>Coins:</strong> ${state.data.coins}</p>
    <p style="margin-bottom:.5rem;"><strong>Total playtime:</strong> ${hours} hours</p>
    <p style="margin-bottom:.5rem;"><strong>Cosmetics owned:</strong> ${state.data.purchasedCosmetics.length}</p>
    <p style="color:var(--steam-muted);font-size:.8rem;margin-top:1rem;">
      Earn ${REWARD_AMOUNT} coins for every 10 minutes of playtime.
    </p>`;
}

// ============================================================
// Chat
// ============================================================
function initChat() {
  const container = $("#chat-messages");
  if (!container) return;
  container.innerHTML = `<div class="message system"><span>Welcome to GameSite Chat!</span></div>`;

  if (isFirebaseReady && chatCollection) {
    try {
      state.chatUnsubscribe = chatCollection
        .orderBy("createdAt", "asc")
        .limit(80)
        .onSnapshot(
          (snap) => {
            container.innerHTML = `<div class="message system"><span>Welcome to GameSite Chat!</span></div>`;
            snap.forEach((doc) => {
              const m = doc.data();
              appendChatMessage(m.user || "Unknown", m.text || "", m.createdAt);
            });
            container.scrollTop = container.scrollHeight;
          },
          (err) => {
            console.warn("Chat listener failed:", err);
            container.innerHTML =
              `<div class="message system"><span>Chat is unavailable right now (check Firestore rules).</span></div>`;
          }
        );
    } catch (err) {
      console.warn("Chat init failed:", err);
    }
  } else {
    const history = loadLocalJson("gamesite_chat", []);
    history.slice(-40).forEach((m) => appendChatMessage(m.user, m.text, m.time));
    container.scrollTop = container.scrollHeight;
  }
}

function appendChatMessage(user, text, time) {
  const container = $("#chat-messages");
  if (!container) return;
  const stamp = time && time.toDate
    ? time.toDate()
    : time
    ? new Date(time)
    : new Date();
  const div = document.createElement("div");
  div.className = "message user";
  div.innerHTML = `
    <span class="user">${escapeHtml(user)}</span>
    <span class="text">${escapeHtml(text)}</span>
    <span class="time">${stamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>`;
  container.appendChild(div);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function sendChatMessage() {
  const input = $("#chat-input");
  if (!input || !state.user) return;
  const text = input.value.trim();
  if (!text) return;
  input.value = "";

  if (isFirebaseReady && chatCollection) {
    try {
      await chatCollection.add({
        user: state.user.displayName,
        uid: state.user.uid,
        text,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (err) {
      console.warn("Could not send message:", err);
      showToast("Message could not be sent (check Firestore rules).");
    }
  } else {
    const history = loadLocalJson("gamesite_chat", []);
    history.push({ user: state.user.displayName, text, time: Date.now() });
    saveLocalJson("gamesite_chat", history.slice(-200));
    appendChatMessage(state.user.displayName, text, Date.now());
    const container = $("#chat-messages");
    if (container) container.scrollTop = container.scrollHeight;
  }

  if (state.data && !state.data.sentMessage) {
    state.data.sentMessage = true;
    checkAchievements();
  }
}

const chatSendBtn = $(".chat-send");
if (chatSendBtn) chatSendBtn.addEventListener("click", sendChatMessage);

const chatInputEl = $("#chat-input");
if (chatInputEl) {
  chatInputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendChatMessage();
    }
  });
}

const chatCloseBtn = $(".chat-close");
if (chatCloseBtn) {
  chatCloseBtn.addEventListener("click", () => switchSection("store"));
}

// ============================================================
// Boot
// ============================================================
// The login form is visible by default in the markup; make sure the
// mode styling matches even before a session check completes.
showLoginForm();
