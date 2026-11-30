// ============================================================
// StreamLine — application script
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
const presenceCollection = isFirebaseReady ? db.collection("presence") : null;

// ---------- DOM shortcuts ----------
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

// Screens
const loginScreen = $("#login-screen");
const loadingScreen = $("#loading-screen");
const mainApp = $("#main-app");
const loginBox = $(".login-box");

// Auth
const loginForm = $("#login-form");
const signupForm = $("#signup-form");
const forgotForm = $("#forgot-password-form");
const authError = $("#auth-error");

// Chrome
const navItems = $$(".nav-item");
const accountAvatar = $("#account-avatar");
const accountName = $("#account-name");
const topAvatar = $("#top-avatar");
const topName = $("#top-name");
const playtimeDisplay = $("#playtime-display");

// ---------- Account helpers ----------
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

// Local letter avatars — no placeholder image services.
function avatarFor(name) {
  const letter = (String(name || "?").trim().charAt(0) || "?").toUpperCase();
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#417a9b"/><stop offset="1" stop-color="#66c0f4"/>` +
    `</linearGradient></defs>` +
    `<rect width="96" height="96" fill="url(#g)"/>` +
    `<text x="48" y="63" font-family="Arial, Helvetica, sans-serif" font-size="46" ` +
    `font-weight="bold" fill="#0d2233" text-anchor="middle">${letter}</text></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

// ---------- Constants ----------
const REWARD_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
const REWARD_AMOUNT = 20;
const STARTING_COINS = 150;

const SHOP_ITEMS = [
  {
    id: "gif_banner",
    name: "Custom GIF Banner",
    description: "An animated banner across the top of your profile.",
    price: 1200,
    preview: "gif-banner",
    icon: "fa-image",
    effect: "banner"
  },
  {
    id: "profile_deco",
    name: "Profile Deco",
    description: "A shifting colour treatment for your profile banner.",
    price: 600,
    preview: "profile-deco",
    icon: "fa-wand-magic-sparkles",
    effect: "deco"
  }
];

const ACHIEVEMENTS = [
  { id: "first_login", name: "Welcome Aboard", desc: "Create or sign into your account.", icon: "fa-door-open" },
  { id: "first_play", name: "Getting Started", desc: "Launch a game from your library.", icon: "fa-play" },
  { id: "ten_minutes", name: "Dedicated", desc: "Play for 10 minutes.", icon: "fa-clock" },
  { id: "one_hour", name: "Marathoner", desc: "Play for one hour.", icon: "fa-hourglass-half" },
  { id: "first_purchase", name: "Fashionista", desc: "Buy an item from the Points Shop.", icon: "fa-shirt" },
  { id: "first_message", name: "Say Hello", desc: "Send a message in community chat.", icon: "fa-comment" }
];

const steamImg = (appid, file) =>
  `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/${file}`;

const GAMES = [
  { appid: 730, title: "Counter-Strike 2", price: 0, discount: 0, year: 2023, tags: ["Free to Play", "FPS", "Multiplayer"], featured: true },
  { appid: 570, title: "Dota 2", price: 0, discount: 0, year: 2013, tags: ["Free to Play", "MOBA", "Strategy"], featured: true },
  { appid: 1172470, title: "Apex Legends", price: 0, discount: 0, year: 2020, tags: ["Free to Play", "Battle Royale", "FPS"], featured: true },
  { appid: 230410, title: "Warframe", price: 0, discount: 0, year: 2013, tags: ["Free to Play", "Action", "RPG"] },
  { appid: 1085660, title: "Destiny 2", price: 0, discount: 0, year: 2019, tags: ["Free to Play", "FPS", "RPG"] },
  { appid: 440, title: "Team Fortress 2", price: 0, discount: 0, year: 2007, tags: ["Free to Play", "FPS", "Class-Based"] },
  { appid: 271590, title: "Grand Theft Auto V", price: 29.99, discount: 60, year: 2015, tags: ["Open World", "Action", "Multiplayer"] },
  { appid: 292030, title: "The Witcher 3: Wild Hunt", price: 39.99, discount: 75, year: 2015, tags: ["RPG", "Open World", "Story Rich"] },
  { appid: 1245620, title: "ELDEN RING", price: 59.99, discount: 30, year: 2022, tags: ["Souls-like", "Open World", "RPG"] },
  { appid: 1091500, title: "Cyberpunk 2077", price: 59.99, discount: 50, year: 2020, tags: ["RPG", "Open World", "Sci-fi"] },
  { appid: 1086940, title: "Baldur's Gate 3", price: 59.99, discount: 10, year: 2023, tags: ["RPG", "Turn-Based", "Story Rich"] },
  { appid: 252490, title: "Rust", price: 39.99, discount: 50, year: 2018, tags: ["Survival", "Multiplayer", "Open World"] },
  { appid: 1145360, title: "Hades", price: 24.99, discount: 40, year: 2020, tags: ["Roguelike", "Action", "Great Soundtrack"] },
  { appid: 413150, title: "Stardew Valley", price: 14.99, discount: 0, year: 2016, tags: ["Farming Sim", "RPG", "Pixel Graphics"] },
  { appid: 105600, title: "Terraria", price: 9.99, discount: 50, year: 2011, tags: ["Sandbox", "Adventure", "2D"] },
  { appid: 367520, title: "Hollow Knight", price: 14.99, discount: 0, year: 2017, tags: ["Metroidvania", "2D", "Difficult"] }
];

const CATEGORIES = ["Action", "Adventure", "RPG", "Strategy", "FPS", "Free to Play", "Open World", "Multiplayer"];

// ---------- Runtime state ----------
let suppressAuthListener = false;

const state = {
  user: null,          // { uid, displayName, photoURL }
  data: null,          // profile document
  demoTimer: null,
  playingGame: null,
  sessionPlayMs: 0,
  chatUnsubscribe: null,
  chatPresenceUnsub: null,
  presenceTimer: null,
  presence: [],
  channel: "general",
  chatMessages: [],
  localChat: {},
  storeFilter: null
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

function formatHours(ms) {
  return ((ms || 0) / 3600000).toFixed(1);
}

function money(value) {
  return `$${value.toFixed(2)}`;
}

function showAuthMessage(message, isSuccess) {
  if (!authError) return;
  authError.textContent = message;
  authError.style.display = "block";
  authError.style.color = isSuccess ? "var(--success-green)" : "var(--error-red)";
  authError.style.borderLeftColor = isSuccess ? "var(--success-green)" : "var(--error-red)";
  authError.style.background = isSuccess ? "rgba(164, 208, 7, 0.1)" : "rgba(224, 82, 82, 0.12)";
}

function hideAuthMessage() {
  if (!authError) return;
  authError.style.display = "none";
  authError.textContent = "";
}

const CAN_SCROLL = typeof navigator !== "undefined" && !/jsdom/i.test(navigator.userAgent || "");

function scrollTopSmooth() {
  if (CAN_SCROLL) window.scrollTo({ top: 0, behavior: "smooth" });
  else document.documentElement.scrollTop = 0;
}

function scrollToEl(el, block) {
  if (!el) return;
  if (CAN_SCROLL) el.scrollIntoView({ behavior: "smooth", block: block || "start" });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ============================================================
// Auth form switching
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
  const field = $("#login-username");
  if (field) field.focus();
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
  loginScreen.style.display = "flex";
  showLoginForm();
}

function showLoadingScreen(displayName, photoURL) {
  loginScreen.style.display = "none";
  mainApp.style.display = "none";
  loadingScreen.style.display = "flex";
  if (accountName) accountName.textContent = displayName || "Player";
  if (accountAvatar) accountAvatar.src = photoURL || avatarFor(displayName);
}

function enterApp() {
  loadingScreen.style.display = "none";
  loginScreen.style.display = "none";
  mainApp.style.display = "block";

  const name = (state.user && state.user.displayName) || "Player";
  const photo = (state.user && state.user.photoURL) || avatarFor(name);

  [topAvatar, $("#profile-avatar"), $("#chat-avatar")].forEach((img) => {
    if (img) img.src = photo;
  });
  [topName, $("#profile-name"), $("#chat-name")].forEach((el) => {
    if (el) el.textContent = name;
  });

  renderCoins();
  renderStorefront();
  renderLibrary();
  renderProfile("info");
  renderShop();
  renderAchievementsModal();
  initChat();
  startPresence();
  renderFriends();
  switchSection("store");
}

function renderCoins() {
  const coins = state.data ? state.data.coins : 0;
  ["#coin-balance", "#store-coins", "#shop-coins"].forEach((sel) => {
    const el = $(sel);
    if (el) el.textContent = coins;
  });
  const profileCoins = $("#profile-coins");
  if (profileCoins) profileCoins.textContent = `${coins} coins`;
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
    playTime: 0,
    sentMessage: false
  };
}

function loadLocalUserData(uid, displayName) {
  const existing = loadLocalJson(userDataKey(uid), null);
  if (existing) {
    return {
      displayName: existing.displayName || displayName,
      coins: typeof existing.coins === "number" ? existing.coins : STARTING_COINS,
      purchasedCosmetics: existing.purchasedCosmetics || [],
      achievements: existing.achievements || [],
      playTime: existing.playTime || 0,
      sentMessage: !!existing.sentMessage
    };
  }
  let fresh = defaultUserData(displayName);
  if (uid === "demo-user") fresh = { ...fresh, coins: 5000 };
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
          playTime: data.playTime || 0,
          sentMessage: !!data.sentMessage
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
// Sign in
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

  const email = identifier.includes("@") ? identifier : usernameToEmail(identifier);

  try {
    if (isFirebaseReady && auth) {
      const cred = await auth.signInWithEmailAndPassword(email, password);
      // The onAuthStateChanged listener performs the screen transition.
      state.user = {
        uid: cred.user.uid,
        displayName: cred.user.displayName || identifier.split("@")[0],
        photoURL: cred.user.photoURL || avatarFor(identifier.split("@")[0])
      };
    } else {
      const users = loadMockUsers();
      const record = users[usernameKey(identifier)] ||
        users[usernameKey(identifier.split("@")[0])];
      if (!record || record.password !== password) {
        showAuthMessage("Invalid username or password. New here? Create an account.");
        return;
      }
      state.user = { uid: record.uid, displayName: record.displayName, photoURL: avatarFor(record.displayName) };
      state.data = loadLocalUserData(record.uid, record.displayName);
      saveLocalJson(MOCK_SESSION_KEY, record.uid);
      showLoadingScreen(state.user.displayName, state.user.photoURL);
      setTimeout(enterApp, 900);
    }
  } catch (err) {
    showAuthMessage(friendlyAuthError(err, identifier));
  } finally {
    if (button) button.disabled = false;
  }
});

// ============================================================
// Create account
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
      suppressAuthListener = true;
      const cred = await auth.createUserWithEmailAndPassword(usernameToEmail(username), password);
      await cred.user.updateProfile({ displayName: username });
      await usersCollection.doc(cred.user.uid).set(defaultUserData(username));

      await auth.signOut();
      signupForm.reset();
      showLoginForm();
      showAuthMessage(`Account "${username}" created. You can sign in now.`, true);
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
      showAuthMessage(`Account "${username}" created. You can sign in now.`, true);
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

      if (identifier.includes("@") && !isSyntheticEmail(identifier)) {
        await auth.sendPasswordResetEmail(identifier);
        forgotForm.reset();
        showLoginForm();
        showAuthMessage(`Password reset email sent to ${identifier}.`, true);
      } else {
        forgotForm.reset();
        showLoginForm();
        showAuthMessage("Reset request sent to the admin. They will reset your password shortly.", true);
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
  state.user = { uid: record.uid, displayName: record.displayName, photoURL: avatarFor(record.displayName) };
  state.data = loadLocalUserData(record.uid, record.displayName);
  showLoadingScreen(state.user.displayName, state.user.photoURL);
  setTimeout(enterApp, 700);
  return true;
}

if (isFirebaseReady && auth) {
  auth.onAuthStateChanged(async (user) => {
    if (suppressAuthListener) return;
    if (!user) {
      stopPlaytime();
      stopPresence();
      state.user = null;
      state.data = null;
      showLoginScreen();
      return;
    }
    if (state.user && state.user.uid === user.uid && mainApp.style.display === "block") return;

    state.user = {
      uid: user.uid,
      displayName: user.displayName || (user.email || "").split("@")[0] || "Player",
      photoURL: user.photoURL || avatarFor(user.displayName || "Player")
    };
    state.data = await loadUserData();
    showLoadingScreen(state.user.displayName, state.user.photoURL);
    setTimeout(enterApp, 1100);
  });
} else {
  const users = loadMockUsers();
  if (!users.demouser) {
    users.demouser = { uid: "demo-user", displayName: "DemoUser", password: "demo123" };
    saveLocalJson(MOCK_USERS_KEY, users);
  }
  if (!restoreDemoSession()) showLoginScreen();
}

// ============================================================
// Sign out
// ============================================================
const logoutBtn = $("#logout-btn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async (e) => {
    e.preventDefault();
    stopPlaytime();
    await stopPresence();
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
    state.presence = [];
    loginForm.reset();
    signupForm.reset();
    showLoginScreen();
  });
}

const userBar = $("#user-bar");
if (userBar) {
  userBar.addEventListener("click", () => userBar.classList.toggle("open"));
}

// ============================================================
// Navigation
// ============================================================
const SECTIONS = {
  store: $("#store-section"),
  library: $("#library-section"),
  community: $("#community-section"),
  profile: $("#profile-section")
};

function switchSection(name) {
  Object.entries(SECTIONS).forEach(([key, el]) => {
    if (el) el.style.display = key === name ? "block" : "none";
  });
  navItems.forEach((a) => a.classList.toggle("active", a.dataset.section === name));
  const subnav = $("#store-subnav");
  if (subnav) subnav.style.display = name === "store" ? "flex" : "none";
  if (name === "profile") renderProfile("info");
  if (name === "library") renderLibrary();
  scrollTopSmooth();
}

navItems.forEach((item) => {
  item.addEventListener("click", (e) => {
    e.preventDefault();
    switchSection(item.dataset.section || "store");
  });
});

const brandLink = $(".brand");
if (brandLink) {
  brandLink.addEventListener("click", (e) => {
    e.preventDefault();
    switchSection("store");
  });
}

const profileLink = $("#profile-link");
if (profileLink) profileLink.addEventListener("click", (e) => { e.preventDefault(); switchSection("profile"); });

// Store sub-nav
$$(".sub-nav-item").forEach((tab) => {
  tab.addEventListener("click", (e) => {
    e.preventDefault();
    $$(".sub-nav-item").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    const shelf = tab.dataset.shelf;
    if (shelf === "points") return openModal("#shop-modal");
    if (shelf === "all") {
      state.storeFilter = null;
      renderStorefront();
      scrollTopSmooth();
      return;
    }
    if (shelf === "categories") {
      const panel = document.querySelector(".store-side .side-panel");
      scrollToEl(panel, "center");
      return;
    }
    const target = shelf === "new" ? $("#shelf-new") : $("#shelf-free");
    scrollToEl(target, "start");
  });
});

// Search
const searchInput = $("#search-input");
const searchBtn = $("#search-btn");

function runSearch() {
  if (!searchInput) return;
  const q = searchInput.value.trim();
  if (!q) {
    state.storeFilter = null;
    renderStorefront();
    return;
  }
  const matches = GAMES.filter((g) =>
    g.title.toLowerCase().includes(q.toLowerCase()) ||
    g.tags.some((t) => t.toLowerCase().includes(q.toLowerCase()))
  );
  state.storeFilter = { label: `Search: "${q}"`, games: matches };
  renderStorefront();
  switchSection("store");
}

if (searchBtn) searchBtn.addEventListener("click", runSearch);
if (searchInput) {
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runSearch();
    }
  });
}

// ============================================================
// Store rendering
// ============================================================
function priceHtml(game) {
  if (game.price === 0) return `<span class="price-tag free">Free to Play</span>`;
  if (game.discount > 0) {
    const final = game.price * (1 - game.discount / 100);
    return `<span class="price-tag strike">${money(game.price)}</span> <span class="price-tag">${money(final)}</span>`;
  }
  return `<span class="price-tag">${money(game.price)}</span>`;
}

function discountBadge(game) {
  return game.discount > 0 ? `<span class="discount-badge">-${game.discount}%</span>` : "";
}

function capsuleCard(game) {
  return `
    <div class="capsule-card">
      <button class="capsule" data-play="${game.appid}" aria-label="Play ${escapeHtml(game.title)}">
        <img class="cap-img" src="${steamImg(game.appid, "header.jpg")}" alt="${escapeHtml(game.title)}" referrerpolicy="no-referrer" loading="lazy">
        ${discountBadge(game)}
        <span class="cap-hover"><span class="play-btn">Play</span></span>
      </button>
      <div class="cap-body">
        <div class="cap-title">${escapeHtml(game.title)}</div>
        <div class="cap-row">${priceHtml(game)}</div>
      </div>
    </div>`;
}

function renderStorefront() {
  const heroMain = $("#hero-main");
  const heroSide = $("#hero-side");
  const special = $("#special-offers");
  const fresh = $("#new-releases");
  const free = $("#free-games");
  const categories = $("#category-list");

  if (!heroMain) return;

  const filter = state.storeFilter;

  if (filter) {
    heroMain.style.display = "none";
    heroSide.style.display = "none";
    $("#shelf-special").style.display = "block";
    $("#shelf-new").style.display = "none";
    $("#shelf-free").style.display = "none";
    $("#shelf-special .shelf-head h2").textContent = filter.label;
    special.innerHTML = filter.games.length
      ? filter.games.map(capsuleCard).join("")
      : `<p class="muted">No games matched. <a href="#" id="clear-filter" style="color:var(--accent)">Clear</a></p>`;
    const clear = $("#clear-filter");
    if (clear) clear.addEventListener("click", (e) => {
      e.preventDefault();
      state.storeFilter = null;
      renderStorefront();
    });
  } else {
    heroMain.style.display = "block";
    heroSide.style.display = "grid";
    $("#shelf-special").style.display = "block";
    $("#shelf-new").style.display = "block";
    $("#shelf-free").style.display = "block";
    $("#shelf-special .shelf-head h2").textContent = "Special Offers";

    const featured = GAMES.filter((g) => g.featured);
    const main = featured[0];
    heroMain.innerHTML = `
      <img src="${steamImg(main.appid, "capsule_616x353.jpg")}" alt="${escapeHtml(main.title)}" referrerpolicy="no-referrer">
      ${discountBadge(main)}
      <div class="hero-info">
        <div class="hero-title">${escapeHtml(main.title)}</div>
        <div class="hero-tags">${main.tags.join(" · ")}</div>
        <div class="hero-price">
          ${priceHtml(main)}
          <button class="play-btn" data-play="${main.appid}">Play now</button>
        </div>
      </div>`;

    heroSide.innerHTML = featured.slice(1, 3).map((g) => `
      <div class="capsule" data-play="${g.appid}" role="button" tabindex="0">
        <img src="${steamImg(g.appid, "header.jpg")}" alt="${escapeHtml(g.title)}" referrerpolicy="no-referrer">
        ${discountBadge(g)}
        <div class="mini-title">${escapeHtml(g.title)}</div>
      </div>`).join("");

    const specials = GAMES.filter((g) => g.discount > 0)
      .sort((a, b) => b.discount - a.discount)
      .slice(0, 9);
    special.innerHTML = specials.map(capsuleCard).join("");

    const newest = [...GAMES].sort((a, b) => b.year - a.year).slice(0, 6);
    fresh.innerHTML = newest.map(capsuleCard).join("");

    const freeGames = GAMES.filter((g) => g.price === 0);
    free.innerHTML = freeGames.map(capsuleCard).join("");
  }

  if (categories) {
    categories.innerHTML = CATEGORIES.map(
      (c) => `<a href="#" data-category="${escapeHtml(c)}">${escapeHtml(c)}</a>`
    ).join("");
    categories.querySelectorAll("[data-category]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const cat = link.dataset.category;
        const matches = GAMES.filter((g) =>
          g.tags.some((t) => t.toLowerCase() === cat.toLowerCase())
        );
        state.storeFilter = { label: cat, games: matches };
        renderStorefront();
        switchSection("store");
      });
    });
  }

  bindPlayButtons();
}

function bindPlayButtons() {
  $$("[data-play]").forEach((el) => {
    if (el.dataset.bound) return;
    el.dataset.bound = "1";
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const appid = Number(el.dataset.play);
      const game = GAMES.find((g) => g.appid === appid);
      if (game) startPlaytime(game);
    });
  });
}

// ============================================================
// Library
// ============================================================
function renderLibrary() {
  const grid = $("#library-grid");
  const stats = $("#library-stats");
  if (!grid) return;

  grid.innerHTML = GAMES.map((g) => `
    <div class="library-card">
      <img src="${steamImg(g.appid, "library_600x900.jpg")}" alt="${escapeHtml(g.title)}" referrerpolicy="no-referrer" loading="lazy">
      <div class="library-overlay">
        <h4>${escapeHtml(g.title)}</h4>
        <span class="muted">${g.tags[0]}</span>
        <button class="library-play" data-play="${g.appid}">Play</button>
      </div>
    </div>`).join("");

  if (stats) {
    const hours = formatHours(state.data ? state.data.playTime : 0);
    stats.textContent = `${GAMES.length} games · ${hours} hrs on record`;
  }
  bindPlayButtons();
}

// ============================================================
// Friends / presence
// ============================================================
function startPresence() {
  if (!isFirebaseReady || !presenceCollection || !state.user) return;
  const ref = presenceCollection.doc(state.user.uid);

  const beat = () => {
    ref.set({
      name: state.user.displayName,
      game: state.playingGame || null,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true }).catch((err) => console.warn("Presence write failed:", err));
  };

  beat();
  state.presenceTimer = setInterval(beat, 60000);

  if (state.chatPresenceUnsub) state.chatPresenceUnsub();
  state.chatPresenceUnsub = presenceCollection.onSnapshot(
    (snap) => {
      const now = Date.now();
      const people = [];
      snap.forEach((doc) => {
        const d = doc.data() || {};
        const ts = d.updatedAt && d.updatedAt.toDate ? d.updatedAt.toDate().getTime() : 0;
        if (now - ts > 5 * 60 * 1000) return;
        people.push({
          uid: doc.id,
          name: d.name || "Player",
          game: d.game || null,
          self: state.user && doc.id === state.user.uid
        });
      });
      people.sort((a, b) => (b.game ? 1 : 0) - (a.game ? 1 : 0) || a.name.localeCompare(b.name));
      state.presence = people;
      renderFriends();
    },
    (err) => {
      console.warn("Presence listener failed:", err);
      renderFriends();
    }
  );
}

async function stopPresence() {
  if (state.presenceTimer) {
    clearInterval(state.presenceTimer);
    state.presenceTimer = null;
  }
  if (state.chatPresenceUnsub) {
    state.chatPresenceUnsub();
    state.chatPresenceUnsub = null;
  }
  if (isFirebaseReady && presenceCollection && state.user) {
    try {
      await presenceCollection.doc(state.user.uid).delete();
    } catch (err) {
      console.warn("Could not clear presence:", err);
    }
  }
}

function renderFriends() {
  const list = $("#friends-list");
  const members = $("#chat-members-list");
  const count = $("#friends-count");
  const memberCount = $("#members-count");
  const chatOnline = $("#chat-online");

  const self = state.user
    ? [{ uid: state.user.uid, name: state.user.displayName, game: null, self: true }]
    : [];
  const people = state.presence && state.presence.length ? state.presence : self;
  const others = people.filter((p) => !p.self);

  if (count) count.textContent = `(${others.length})`;
  if (memberCount) memberCount.textContent = people.length;
  if (chatOnline) chatOnline.textContent = `${people.length} online`;

  const friendsHtml = others.length
    ? others.map((p) => `
        <div class="friend-row ${p.game ? "playing" : "online"}">
          <span class="friend-dot"></span>
          <div class="friend-info">
            <div class="friend-name">${escapeHtml(p.name)}</div>
            <div class="friend-sub">${p.game ? "In game: " + escapeHtml(p.game) : "Online"}</div>
          </div>
        </div>`).join("")
    : `<p class="friend-empty">${isFirebaseReady
        ? "No one else is online right now. Invite a friend to sign up."
        : "Friends list needs Firebase. Playing still earns coins."}</p>`;

  if (list) list.innerHTML = friendsHtml;

  if (members) {
    const all = people;
    members.innerHTML = all.length
      ? all.map((p) => `
          <div class="member-row ${p.game ? "online" : "online"}">
            <span class="member-dot"></span>
            <span>${escapeHtml(p.name)}${p.self ? " (you)" : ""}</span>
          </div>`).join("")
      : `<p class="friend-empty">No one online.</p>`;
  }
}

// ============================================================
// Playtime + coin rewards
// ============================================================
function startPlaytime(game) {
  if (!state.data) return;
  stopPlaytime();
  state.playingGame = game.title;
  state.sessionPlayMs = 0;
  updatePresenceGame(game.title);

  if (playtimeDisplay) {
    playtimeDisplay.style.display = "block";
    updatePlaytimeDisplay();
  }

  state.demoTimer = setInterval(() => {
    state.sessionPlayMs += 1000;
    if (state.data) state.data.playTime = (state.data.playTime || 0) + 1000;

    if (state.sessionPlayMs % REWARD_INTERVAL_MS === 0) {
      addCoins(REWARD_AMOUNT);
      showToast(`+${REWARD_AMOUNT} coins for playing ${game.title}`);
    }
    if (state.sessionPlayMs % 15000 === 0) saveUserData(true);
    if (state.sessionPlayMs === 60000 || state.sessionPlayMs === 3600000) checkAchievements();
    updatePlaytimeDisplay();
  }, 1000);

  checkAchievements();
}

function updatePresenceGame(gameTitle) {
  if (!isFirebaseReady || !presenceCollection || !state.user) return;
  presenceCollection.doc(state.user.uid).set({
    name: state.user.displayName,
    game: gameTitle || null,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }, { merge: true }).catch(() => {});
}

function updatePlaytimeDisplay() {
  if (!playtimeDisplay) return;
  const into = state.sessionPlayMs % REWARD_INTERVAL_MS;
  const remaining = REWARD_INTERVAL_MS - into;
  playtimeDisplay.innerHTML =
    `<i class="fa-solid fa-gamepad"></i> Playing <strong>${escapeHtml(state.playingGame || "")}</strong>` +
    ` <span class="timer">${formatDuration(state.sessionPlayMs)}</span>` +
    ` <span class="muted">· +${REWARD_AMOUNT} coins in ${formatDuration(remaining)}</span>` +
    ` <span class="muted">· click to stop</span>`;
}

function stopPlaytime() {
  if (state.demoTimer) {
    clearInterval(state.demoTimer);
    state.demoTimer = null;
  }
  if (playtimeDisplay) playtimeDisplay.style.display = "none";
  if (state.data) saveUserData(true);
  if (state.playingGame) updatePresenceGame(null);
  state.playingGame = null;
  state.sessionPlayMs = 0;
}

if (playtimeDisplay) playtimeDisplay.addEventListener("click", stopPlaytime);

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
  if (SECTIONS.profile && SECTIONS.profile.style.display === "block") renderProfile("achievements");
  const meta = ACHIEVEMENTS.find((a) => a.id === id);
  showToast(`Achievement unlocked — ${meta ? meta.name : id}`);
}

function showToast(message) {
  let toast = $("#app-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "app-toast";
    toast.style.cssText =
      "position:fixed;bottom:84px;right:24px;background:#16202d;border:1px solid #2a475e;" +
      "border-left:3px solid #a4d007;color:#c7d5e0;padding:10px 16px;border-radius:3px;" +
      "box-shadow:0 8px 24px rgba(0,0,0,.55);z-index:9999;font-size:13px;" +
      "opacity:0;transform:translateY(6px);transition:opacity .25s,transform .25s;pointer-events:none";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  requestAnimationFrame(() => {
    toast.style.opacity = "1";
    toast.style.transform = "translateY(0)";
  });
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(6px)";
  }, 3200);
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

function achievementCards() {
  return ACHIEVEMENTS.map((a) => {
    const done = hasAchievement(a.id);
    return `
      <div class="ach-card ${done ? "unlocked" : "locked"}">
        <div class="ach-icon"><i class="fa-solid ${a.icon}"></i></div>
        <div>
          <div class="ach-name">${escapeHtml(a.name)}</div>
          <div class="ach-desc">${escapeHtml(a.desc)}</div>
          <div class="ach-state">${done ? "Unlocked" : "Locked"}</div>
        </div>
      </div>`;
  }).join("");
}

function renderAchievementsModal() {
  const list = $("#achievements-list");
  if (list) list.innerHTML = achievementCards();
}

// ============================================================
// Points Shop
// ============================================================
function renderShop() {
  const shopList = $("#shop-list");
  if (!shopList) return;
  const owned = state.data ? state.data.purchasedCosmetics : [];

  shopList.innerHTML = SHOP_ITEMS.map((item) => {
    const isOwned = owned.includes(item.id);
    return `
      <div class="shop-card">
        <div class="shop-preview ${item.preview}"><i class="fa-solid ${item.icon}"></i></div>
        <div class="shop-info">
          <h4>${escapeHtml(item.name)}</h4>
          <p>${escapeHtml(item.description)}</p>
          <div class="shop-buy-row">
            <span class="shop-price"><i class="fa-solid fa-coins"></i> ${item.price}</span>
            ${isOwned
              ? `<span class="owned-tag">Owned</span>`
              : `<button class="buy-btn" data-buy="${item.id}">Buy</button>`}
          </div>
        </div>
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
  renderProfile(currentProfileTab());
  applyCosmetics();
  checkAchievements();
  setPurchaseResult(`Purchased ${item.name}. It is now on your profile.`);
  showToast(`Purchased ${item.name}`);
}

function setPurchaseResult(message) {
  const el = $("#purchase-result");
  if (el) el.textContent = message;
}

function applyCosmetics() {
  const banner = $("#profile-banner");
  if (!banner || !state.data) return;
  const owned = state.data.purchasedCosmetics || [];
  const hasDeco = owned.includes("profile_deco");
  const hasGif = owned.includes("gif_banner");

  banner.classList.toggle("deco", hasDeco);
  banner.classList.toggle("gif", hasGif && !hasDeco);

  if (hasDeco || hasGif) {
    banner.style.backgroundImage = "";
    return;
  }

  const game = GAMES.find((g) => g.title === state.playingGame) || GAMES[0];
  banner.style.backgroundImage =
    `linear-gradient(to bottom, rgba(11,18,26,0.15), rgba(11,18,26,0.9)), ` +
    `url("${steamImg(game.appid, "library_hero.jpg")}")`;
  banner.style.backgroundSize = "cover";
  banner.style.backgroundPosition = "center";
}

const shopLink = $("#shop-link");
if (shopLink) shopLink.addEventListener("click", (e) => { e.preventDefault(); openModal("#shop-modal"); });

const achievementsLink = $("#achievements-link");
if (achievementsLink) achievementsLink.addEventListener("click", (e) => { e.preventDefault(); openModal("#achievements-modal"); });

const walletShopBtn = $("#open-shop-from-wallet");
if (walletShopBtn) walletShopBtn.addEventListener("click", () => openModal("#shop-modal"));

const profileShopBtn = $("#profile-shop-btn");
if (profileShopBtn) profileShopBtn.addEventListener("click", () => openModal("#shop-modal"));

const shelfMore = $("[data-shelf-more]");
if (shelfMore) {
  shelfMore.addEventListener("click", (e) => {
    e.preventDefault();
    const all = GAMES.filter((g) => g.discount > 0);
    state.storeFilter = { label: "Special Offers", games: all };
    renderStorefront();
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
// Profile
// ============================================================
function currentProfileTab() {
  const active = document.querySelector(".profile-tabs button.tab-active");
  return active ? active.dataset.tab : "info";
}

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

  const data = state.data;
  const hours = Number(formatHours(data.playTime));
  const level = Math.max(1, 1 + Math.floor(hours / 2) + data.achievements.length);
  const name = data.displayName || (state.user && state.user.displayName) || "Player";

  const avatar = $("#profile-avatar");
  if (avatar) avatar.src = avatarFor(name);
  const nameEl = $("#profile-name");
  if (nameEl) nameEl.textContent = name;
  const levelEl = $("#profile-level");
  if (levelEl) levelEl.textContent = level;
  const statusEl = $("#profile-status");
  if (statusEl) {
    statusEl.textContent = state.playingGame ? `In game: ${state.playingGame}` : "Online";
    statusEl.style.color = state.playingGame ? "var(--green)" : "#57cbde";
  }
  const ptEl = $("#profile-playtime");
  if (ptEl) ptEl.textContent = `${formatHours(data.playTime)} hrs on record`;
  renderCoins();
  applyCosmetics();

  if (tab === "achievements") {
    const unlocked = data.achievements.length;
    content.innerHTML = `
      <div class="shelf-head" style="margin-bottom:0">
        <h2 style="font-size:16px">Achievements</h2>
        <span class="muted">${unlocked} of ${ACHIEVEMENTS.length} unlocked</span>
      </div>
      <div class="achievements-grid">${achievementCards()}</div>`;
    return;
  }

  if (tab === "cosmetics") {
    content.innerHTML = SHOP_ITEMS.map((item) => {
      const owned = data.purchasedCosmetics.includes(item.id);
      return `
        <div class="shop-card" style="max-width:320px;margin-bottom:14px">
          <div class="shop-preview ${item.preview}"><i class="fa-solid ${item.icon}"></i></div>
          <div class="shop-info">
            <h4>${escapeHtml(item.name)}</h4>
            <p>${escapeHtml(item.description)}</p>
            <div class="shop-buy-row">
              <span class="${owned ? "owned-tag" : "shop-price"}">${owned ? "Applied to profile" : `${item.price} coins`}</span>
              ${owned ? "" : `<button class="buy-btn" id="cosmetic-shop-${item.id}">Get it</button>`}
            </div>
          </div>
        </div>`;
    }).join("");
    SHOP_ITEMS.forEach((item) => {
      const btn = $(`#cosmetic-shop-${item.id}`);
      if (btn) btn.addEventListener("click", () => openModal("#shop-modal"));
    });
    return;
  }

  // Info tab
  const recent = GAMES.slice(0, 4).map((g) => `
    <div class="member-row online" style="cursor:default">
      <img src="${steamImg(g.appid, "header.jpg")}" alt="" referrerpolicy="no-referrer"
           style="width:46px;height:22px;object-fit:cover;border-radius:2px">
      <span>${escapeHtml(g.title)}</span>
    </div>`).join("");

  content.innerHTML = `
    <div class="showcase">
      <div class="showcase-card">
        <div class="label">Coins</div>
        <div class="big">${data.coins}</div>
        <div class="sub">Earn 20 every 10 minutes played</div>
      </div>
      <div class="showcase-card">
        <div class="label">Hours played</div>
        <div class="big">${formatHours(data.playTime)}</div>
        <div class="sub">Across ${GAMES.length} games</div>
      </div>
      <div class="showcase-card">
        <div class="label">Achievements</div>
        <div class="big">${data.achievements.length} / ${ACHIEVEMENTS.length}</div>
        <div class="sub">Keep playing to unlock more</div>
      </div>
      <div class="showcase-card">
        <div class="label">Cosmetics</div>
        <div class="big">${data.purchasedCosmetics.length}</div>
        <div class="sub">From the Points Shop</div>
      </div>
    </div>
    <div class="shelf-head" style="margin-top:24px;margin-bottom:0">
      <h2 style="font-size:16px">Recently played</h2>
    </div>
    <div>${recent}</div>`;
}

// ============================================================
// Chat
// ============================================================
const CHANNELS = {
  general: "Talk about anything StreamLine.",
  announcements: "Site news and updates.",
  "game-nights": "Organise a session with other players.",
  trade: "Swap items and cosmetics."
};

function chatChannelMessages() {
  return (state.chatMessages || []).filter((m) => (m.channel || "general") === state.channel);
}

function renderChat() {
  const container = $("#chat-messages");
  if (!container) return;
  const list = chatChannelMessages();
  container.innerHTML = list.length
    ? list.map((m) => chatMessageHtml(m)).join("")
    : `<div class="chat-system">This is the start of #${escapeHtml(state.channel)}. Say hello.</div>`;
  container.scrollTop = container.scrollHeight;
}

function chatMessageHtml(m) {
  const time = m.time ? new Date(m.time) : new Date();
  return `
    <div class="chat-msg">
      <div class="avatar">${escapeHtml((m.user || "?").charAt(0).toUpperCase())}</div>
      <div class="body">
        <div class="meta">
          <span class="author">${escapeHtml(m.user || "Player")}</span>
          <span class="time">${time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        </div>
        <div class="text">${escapeHtml(m.text || "")}</div>
      </div>
    </div>`;
}

function initChat() {
  renderChat();

  if (isFirebaseReady && chatCollection) {
    if (state.chatUnsubscribe) state.chatUnsubscribe();
    state.chatUnsubscribe = chatCollection
      .orderBy("createdAt", "asc")
      .limit(200)
      .onSnapshot(
        (snap) => {
          state.chatMessages = [];
          snap.forEach((doc) => {
            const m = doc.data() || {};
            const ts = m.createdAt && m.createdAt.toDate ? m.createdAt.toDate().getTime() : Date.now();
            state.chatMessages.push({
              user: m.user || "Player",
              text: m.text || "",
              channel: m.channel || "general",
              time: ts
            });
          });
          renderChat();
        },
        (err) => {
          console.warn("Chat listener failed:", err);
          const container = $("#chat-messages");
          if (container) {
            container.innerHTML = `<div class="chat-system">Chat is unavailable — check the Firestore rules.</div>`;
          }
        }
      );
  } else {
    state.localChat = loadLocalJson("gamesite_chat_v2", {});
    state.chatMessages = [];
    Object.entries(state.localChat).forEach(([channel, list]) => {
      (list || []).forEach((m) => state.chatMessages.push({ ...m, channel }));
    });
    state.chatMessages.sort((a, b) => a.time - b.time);
    renderChat();
  }
}

$$(".channel").forEach((channel) => {
  channel.addEventListener("click", () => {
    $$(".channel").forEach((c) => c.classList.remove("active"));
    channel.classList.add("active");
    state.channel = channel.dataset.channel || "general";
    const topic = $("#chat-topic");
    if (topic) topic.textContent = state.channel;
    const subtitle = $("#chat-subtitle");
    if (subtitle) subtitle.textContent = CHANNELS[state.channel] || "";
    const input = $("#chat-input");
    if (input) input.placeholder = `Message #${state.channel}`;
    renderChat();
  });
});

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
        channel: state.channel,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (err) {
      console.warn("Could not send message:", err);
      showToast("Message could not be sent — check the Firestore rules.");
    }
  } else {
    const entry = { user: state.user.displayName, text, time: Date.now() };
    const store = loadLocalJson("gamesite_chat_v2", {});
    store[state.channel] = (store[state.channel] || []).concat(entry).slice(-200);
    saveLocalJson("gamesite_chat_v2", store);
    state.localChat = store;
    state.chatMessages.push({ ...entry, channel: state.channel });
    renderChat();
  }

  if (state.data && !state.data.sentMessage) {
    state.data.sentMessage = true;
    saveUserData(true);
    checkAchievements();
  }
}

const chatSendBtn = $("#chat-send");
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

// ============================================================
// Boot
// ============================================================
showLoginForm();
