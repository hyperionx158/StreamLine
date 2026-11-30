// ============================================================
// StreamLine — application script
// Real browser games · coins · cosmetic shop · community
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

const loginScreen = $("#login-screen");
const loadingScreen = $("#loading-screen");
const mainApp = $("#main-app");
const loginBox = $(".login-box");
const authError = $("#auth-error");

const loginForm = $("#login-form");
const signupForm = $("#signup-form");
const forgotForm = $("#forgot-password-form");

const topAvatar = $("#top-avatar");
const topName = $("#top-name");
const railAvatar = $("#rail-avatar");
const playtimeDisplay = $("#playtime-display");
const userBar = $("#user-bar");

// ---------- Account helpers ----------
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

function avatarFor(name) {
  const letter = (String(name || "?").trim().charAt(0) || "?").toUpperCase();
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#5865f2"/><stop offset="1" stop-color="#66c0f4"/>` +
    `</linearGradient></defs>` +
    `<rect width="96" height="96" fill="url(#g)"/>` +
    `<text x="48" y="63" font-family="Arial, Helvetica, sans-serif" font-size="46" ` +
    `font-weight="bold" fill="#0d1424" text-anchor="middle">${letter}</text></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

// ---------- Economy ----------
const REWARD_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
const REWARD_AMOUNT = 20;
const STARTING_COINS = 150;

const SHOP_ITEMS = [
  {
    id: "gif_banner",
    name: "Custom GIF Banner",
    description: "An animated gradient banner across the top of your profile. The big one.",
    price: 1200,
    preview: "preview-gif-banner",
    icon: "fa-image",
    effect: "gif"
  },
  {
    id: "profile_deco",
    name: "Profile Deco",
    description: "A shifting colour treatment for your banner and profile card.",
    price: 600,
    preview: "preview-profile-deco",
    icon: "fa-wand-magic-sparkles",
    effect: "deco"
  },
  {
    id: "name_gradient",
    name: "Name Gradient",
    description: "Paint your display name with an animated four-colour gradient.",
    price: 450,
    preview: "preview-name-gradient",
    icon: "fa-font",
    effect: "name"
  },
  {
    id: "avatar_ring",
    name: "Avatar Ring",
    description: "A glowing animated ring around your profile avatar.",
    price: 800,
    preview: "preview-avatar-ring",
    icon: "fa-circle-notch",
    effect: "ring"
  }
];

const ACHIEVEMENTS = [
  { id: "first_login", name: "Welcome Aboard", desc: "Create or sign into your account.", icon: "fa-door-open" },
  { id: "first_play", name: "Press Start", desc: "Launch any game in the player.", icon: "fa-play" },
  { id: "ten_minutes", name: "Dedicated", desc: "Play for 10 minutes.", icon: "fa-clock" },
  { id: "one_hour", name: "Marathoner", desc: "Play for one hour.", icon: "fa-hourglass-half" },
  { id: "first_purchase", name: "Fashionista", desc: "Buy an item from the Points Shop.", icon: "fa-shirt" },
  { id: "first_message", name: "Say Hello", desc: "Send a message in community chat.", icon: "fa-comment" },
  { id: "bb_300", name: "Brick Layer", desc: "Score 300 in Block Breaker.", icon: "fa-table-cells" },
  { id: "rr_500", name: "Quick Draw", desc: "Score 500 in Reaction Rush.", icon: "fa-bullseye" },
  { id: "mg_150", name: "Elephant Brain", desc: "Score 150 in Memory Grid.", icon: "fa-brain" },
  { id: "sn_100", name: "Long Boi", desc: "Score 100 in Neon Snake.", icon: "fa-wave-square" },
  { id: "tf_2048", name: "Merge Master", desc: "Reach the 2048 tile.", icon: "fa-clone" },
  { id: "explorer", name: "Explorer", desc: "Play all five games.", icon: "fa-compass" }
];

const GAMES = [
  {
    id: "block-breaker",
    title: "Block Breaker",
    file: "games/block-breaker.html",
    genre: "Arcade",
    tagline: "Smash the wall, keep the ball alive.",
    desc: "A neon take on the arcade classic. Clear every brick, level up, and chase a higher score as the ball speeds up.",
    tags: ["Arcade", "2D", "Casual"],
    icon: "fa-table-cells",
    controls: "Move with the mouse or ← →. Space or click to launch the ball.",
    bestKey: "bb-best",
    bestGoal: 300,
    accent: "#5865f2",
    featured: true
  },
  {
    id: "reaction-rush",
    title: "Reaction Rush",
    file: "games/reaction-rush.html",
    genre: "Reflex",
    tagline: "Thirty seconds. Click everything.",
    desc: "Targets appear, shrink and vanish. Big ones are easy, small ones are worth more. Miss a click and you lose a second.",
    tags: ["Reflex", "Arcade", "30s"],
    icon: "fa-bullseye",
    controls: "Click or tap the targets. Missing costs one second off the clock.",
    bestKey: "rr-best",
    bestGoal: 500,
    accent: "#eb459e",
    featured: false
  },
  {
    id: "memory-grid",
    title: "Memory Grid",
    file: "games/memory-grid.html",
    genre: "Memory",
    tagline: "Watch, then repeat the pattern.",
    desc: "Four glowing pads, one growing sequence. Repeat it perfectly each round — one wrong pad ends the run.",
    tags: ["Memory", "Puzzle", "Focus"],
    icon: "fa-brain",
    controls: "Click the pads, or press 1 2 3 4. Watch the sequence first.",
    bestKey: "mg-best",
    bestGoal: 150,
    accent: "#23a55a",
    featured: false
  },
  {
    id: "neon-snake",
    title: "Neon Snake",
    file: "games/neon-snake.html",
    genre: "Classic",
    tagline: "Grow the glow. Don't bite yourself.",
    desc: "The snake you remember with a neon coat. Eat nodes, lengthen your trail, and survive as the speed climbs.",
    tags: ["Classic", "Arcade", "Neon"],
    icon: "fa-wave-square",
    controls: "Arrow keys or WASD to steer. Space pauses. Swipe on touch.",
    bestKey: "sn-best",
    bestGoal: 100,
    accent: "#57f287",
    featured: false
  },
  {
    id: "2048",
    title: "2048",
    file: "games/2048.html",
    genre: "Puzzle",
    tagline: "Slide, merge, repeat. Reach 2048.",
    desc: "The number puzzle that eats your afternoon. Merge matching tiles, keep the board open, and build toward 2048.",
    tags: ["Puzzle", "Strategy", "Numbers"],
    icon: "fa-clone",
    controls: "Arrow keys, WASD or swipe. R restarts the run.",
    bestKey: "tf-best",
    bestGoal: 2048,
    accent: "#f0b232",
    featured: false
  }
];

const GENRES = ["All", ...Array.from(new Set(GAMES.map((g) => g.genre)))];

// ---------- Runtime state ----------
let suppressAuthListener = false;

const state = {
  user: null,
  data: null,
  timer: null,
  game: null,
  playingGame: null,
  sessionMs: 0,
  chatUnsubscribe: null,
  presenceUnsub: null,
  presenceTimer: null,
  presence: [],
  channel: "general",
  chatMessages: [],
  search: "",
  storeFilter: null,
  librarySort: "all",
  currentSection: "store",
  bestPoll: null,
  sessionStartedAt: 0,
  rewardCount: 0,
  lastSaveMs: 0,
  lastAchMs: 0
};

// ============================================================
// Helpers
// ============================================================
const CAN_SCROLL = typeof navigator !== "undefined" && !/jsdom/i.test(navigator.userAgent || "");

function scrollTopSmooth() {
  const scroller = $("#main-scroll");
  if (scroller) {
    if (CAN_SCROLL) scroller.scrollTo({ top: 0, behavior: "smooth" });
    else scroller.scrollTop = 0;
  } else if (CAN_SCROLL) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function formatDuration(ms) {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatHours(ms) {
  return ((ms || 0) / 3600000).toFixed(1);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function gameById(id) {
  return GAMES.find((g) => g.id === id) || null;
}

function playedCount() {
  if (!state.data) return 0;
  return Object.values(state.data.gameTime || {}).filter((ms) => ms > 0).length;
}

function gameTime(id) {
  return (state.data && state.data.gameTime && state.data.gameTime[id]) || 0;
}

function localBest(game) {
  try {
    return Number(localStorage.getItem(game.bestKey) || 0);
  } catch {
    return 0;
  }
}

function bestFor(game) {
  const stored = (state.data && state.data.bests && state.data.bests[game.id]) || 0;
  return Math.max(stored, localBest(game));
}

function showAuthMessage(message, isSuccess) {
  if (!authError) return;
  authError.textContent = message;
  authError.style.display = "block";
  authError.style.color = isSuccess ? "var(--success-green)" : "var(--error-red)";
  authError.style.borderLeftColor = isSuccess ? "var(--success-green)" : "var(--error-red)";
  authError.style.background = isSuccess ? "rgba(87, 242, 135, 0.1)" : "rgba(237, 66, 69, 0.12)";
}

function hideAuthMessage() {
  if (!authError) return;
  authError.style.display = "none";
  authError.textContent = "";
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
  loginForm.style.display = "flex";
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
  signupForm.style.display = "flex";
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
  forgotForm.style.display = "flex";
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
if (backFromSignup) backFromSignup.addEventListener("click", (e) => { e.preventDefault(); showLoginForm(); });

const backFromForgot = $("#back-to-login-from-forgot");
if (backFromForgot) backFromForgot.addEventListener("click", (e) => { e.preventDefault(); showLoginForm(); });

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
  const accountName = $("#account-name");
  const accountAvatar = $("#account-avatar");
  if (accountName) accountName.textContent = displayName || "Player";
  if (accountAvatar) accountAvatar.src = photoURL || avatarFor(displayName);
}

function enterApp() {
  loadingScreen.style.display = "none";
  loginScreen.style.display = "none";
  mainApp.style.display = "block";

  const name = (state.user && state.user.displayName) || "Player";
  const photo = (state.user && state.user.photoURL) || avatarFor(name);

  [topAvatar, railAvatar, $("#profile-avatar"), $("#chat-avatar")].forEach((img) => {
    if (img) img.src = photo;
  });
  [topName, $("#profile-name"), $("#chat-name"), $("#dropdown-name")].forEach((el) => {
    if (el) el.textContent = name;
  });

  renderCoins();
  renderStorefront();
  renderLibrary();
  renderShop();
  renderAchievements();
  renderProfile("info");
  renderFriends();
  initChat();
  startPresence();
  checkAchievements();
  switchSection("store");
}

function renderCoins() {
  const coins = state.data ? state.data.coins : 0;
  ["#coin-balance", "#store-coins", "#shop-coins", "#chat-coins"].forEach((sel) => {
    const el = $(sel);
    if (el) el.textContent = coins;
  });
  const profileCoins = $("#profile-coins");
  if (profileCoins) {
    profileCoins.innerHTML = `<i class="fa-solid fa-coins"></i> ${coins} coins`;
  }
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
    gameTime: {},
    bests: {},
    lastPlayed: null,
    sentMessage: false
  };
}

function normalizeUserData(raw, displayName) {
  const base = defaultUserData(displayName);
  const data = raw || {};
  return {
    displayName: data.displayName || base.displayName,
    coins: typeof data.coins === "number" ? data.coins : base.coins,
    purchasedCosmetics: Array.isArray(data.purchasedCosmetics) ? data.purchasedCosmetics : [],
    achievements: Array.isArray(data.achievements) ? data.achievements : [],
    playTime: typeof data.playTime === "number" ? data.playTime : 0,
    gameTime: data.gameTime && typeof data.gameTime === "object" ? data.gameTime : {},
    bests: data.bests && typeof data.bests === "object" ? data.bests : {},
    lastPlayed: data.lastPlayed || null,
    sentMessage: !!data.sentMessage
  };
}

function loadLocalUserData(uid, displayName) {
  const existing = loadLocalJson(userDataKey(uid), null);
  if (existing) return normalizeUserData(existing, displayName);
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
      if (snap.exists) return normalizeUserData(snap.data(), state.user.displayName);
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
if (loginForm) {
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
        state.user = {
          uid: cred.user.uid,
          displayName: cred.user.displayName || identifier.split("@")[0],
          photoURL: cred.user.photoURL || avatarFor(identifier.split("@")[0])
        };
      } else {
        const users = loadMockUsers();
        const record = users[usernameKey(identifier)] || users[usernameKey(identifier.split("@")[0])];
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
}

// ============================================================
// Create account
// ============================================================
if (signupForm) {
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
        try {
          await usersCollection.doc(cred.user.uid).set(defaultUserData(username));
        } catch (err) {
          console.warn("Could not create the profile document yet:", err);
        }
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
}

// ============================================================
// Forgot password
// ============================================================
if (forgotForm) {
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
}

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
      endPlaySession();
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
    endPlaySession();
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

if (userBar) {
  userBar.addEventListener("click", (e) => {
    if (e.target.closest(".dropdown-item")) return;
    userBar.classList.toggle("open");
  });
}

document.addEventListener("click", (e) => {
  if (userBar && !userBar.contains(e.target)) userBar.classList.remove("open");
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (userBar) userBar.classList.remove("open");
    $$(".modal").forEach((m) => (m.style.display = "none"));
  }
});

// ============================================================
// Navigation
// ============================================================
const SECTIONS = {
  store: $("#store-section"),
  library: $("#library-section"),
  shop: $("#shop-section"),
  achievements: $("#achievements-section"),
  community: $("#community-section"),
  profile: $("#profile-section"),
  play: $("#play-section")
};

const PAGE_META = {
  store: ["DISCOVER", "Store"],
  library: ["YOUR COLLECTION", "Library"],
  shop: ["SPEND COINS", "Points Shop"],
  achievements: ["TROPHY CASE", "Achievements"],
  community: ["HANGOUT", "Community"],
  profile: ["YOUR SPACE", "Profile"],
  play: ["NOW PLAYING", "Game"]
};

function switchSection(name) {
  if (!SECTIONS[name]) name = "store";
  if (state.currentSection === "play" && name !== "play") endPlaySession();

  Object.entries(SECTIONS).forEach(([key, el]) => {
    if (el) el.style.display = key === name ? (key === "community" ? "block" : "block") : "none";
  });

  state.currentSection = name;

  $$(".rail-btn[data-section]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === name);
  });

  const meta = PAGE_META[name] || PAGE_META.store;
  const pageTitle = $("#page-title");
  const pageSub = $("#page-sub");
  if (pageTitle) pageTitle.textContent = meta[1];
  if (pageSub) pageSub.textContent = meta[0];

  if (name === "store") renderStorefront();
  if (name === "library") renderLibrary();
  if (name === "shop") renderShop();
  if (name === "achievements") renderAchievements();
  if (name === "community") {
    renderChat();
    renderFriends();
  }
  if (name === "profile") renderProfile(currentProfileTab());

  if (userBar) userBar.classList.remove("open");
  scrollTopSmooth();
}

$$("[data-section]").forEach((el) => {
  if (el.id === "logout-btn") return;
  el.addEventListener("click", (e) => {
    e.preventDefault();
    switchSection(el.dataset.section || "store");
  });
});

const walletChip = $("#wallet-chip");
if (walletChip) {
  walletChip.addEventListener("click", (e) => {
    e.preventDefault();
    switchSection("shop");
  });
}

// ============================================================
// Global search
// ============================================================
const searchInput = $("#search-input");

function runSearch() {
  if (!searchInput) return;
  state.search = searchInput.value.trim();
  switchSection("store");
  renderStorefront();
}

if (searchInput) {
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runSearch();
    }
    if (e.key === "Escape") {
      searchInput.value = "";
      state.search = "";
      renderStorefront();
      searchInput.blur();
    }
  });
  searchInput.addEventListener("input", () => {
    if (!searchInput.value.trim() && state.search) {
      state.search = "";
      if (state.currentSection === "store") renderStorefront();
    }
  });
}

document.addEventListener("keydown", (e) => {
  const tag = (e.target && e.target.tagName || "").toLowerCase();
  if (e.key !== "/" || tag === "input" || tag === "textarea") return;
  if (!mainApp || mainApp.style.display !== "block") return;
  e.preventDefault();
  switchSection("store");
  if (searchInput) {
    searchInput.focus();
    searchInput.select();
  }
});

// ============================================================
// Game artwork
// ============================================================
function artDeco(game) {
  switch (game.id) {
    case "block-breaker":
      return `<span class="art-deco deco-bricks">${"<i></i>".repeat(18)}</span>
        <span class="deco-orb"></span><span class="deco-paddle"></span>`;
    case "reaction-rush":
      return `<span class="art-deco deco-targets"><i></i><i></i><i></i><i></i></span>`;
    case "memory-grid":
      return `<span class="art-deco deco-pads"><i></i><i></i><i></i><i></i></span>`;
    case "neon-snake":
      return `<span class="art-deco deco-snake">${"<i></i>".repeat(24)}</span><span class="deco-food"></span>`;
    case "2048":
      return `<span class="art-deco deco-tiles">${"<i></i>".repeat(16)}</span>`;
    default:
      return "";
  }
}

function gameArt(game, showCopy) {
  return `<div class="game-art art-${game.id}">
      ${artDeco(game)}
      <i class="fa-solid ${game.icon} art-glyph" aria-hidden="true"></i>
      ${showCopy ? `<div class="art-copy"><span class="art-genre">${escapeHtml(game.genre)}</span><span class="art-title">${escapeHtml(game.title)}</span></div>` : ""}
    </div>`;
}

function tagHtml(tags) {
  return tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("");
}

// ============================================================
// Store
// ============================================================
function filteredGames() {
  const q = state.search.toLowerCase();
  return GAMES.filter((g) => {
    const matchesSearch = !q ||
      g.title.toLowerCase().includes(q) ||
      g.tags.some((t) => t.toLowerCase().includes(q)) ||
      g.genre.toLowerCase().includes(q) ||
      g.tagline.toLowerCase().includes(q);
    const matchesFilter = !state.storeFilter || g.genre === state.storeFilter;
    return matchesSearch && matchesFilter;
  });
}

function renderStoreHero() {
  const hero = $("#store-hero");
  if (!hero) return;
  const game = GAMES.find((g) => g.featured) || GAMES[0];
  const hours = formatHours(state.data ? state.data.playTime : 0);
  const coins = state.data ? state.data.coins : 0;

  hero.innerHTML = `
    ${gameArt(game)}
    <div class="hero-inner">
      <div class="hero-copy">
        <span class="hero-badge">Featured game</span>
        <h2>${escapeHtml(game.title)}</h2>
        <p>${escapeHtml(game.tagline)} ${escapeHtml(game.desc)}</p>
        <div class="hero-tags">${tagHtml(game.tags)}</div>
        <div class="hero-actions">
          <button class="btn-primary" data-play="${game.id}"><i class="fa-solid fa-play"></i> Play now</button>
          <button class="btn-ghost" data-hero-library><i class="fa-solid fa-layer-group"></i> Your library</button>
        </div>
      </div>
      <div class="hero-stats">
        <div><strong>${hours}</strong><span>Hours</span></div>
        <div><strong>${coins}</strong><span>Coins</span></div>
        <div><strong>${GAMES.length}</strong><span>Games</span></div>
      </div>
    </div>`;

  const libBtn = hero.querySelector("[data-hero-library]");
  if (libBtn) libBtn.addEventListener("click", () => switchSection("library"));
  bindPlayButtons(hero);
}

function renderStoreFilters() {
  const wrap = $("#store-filters");
  if (!wrap) return;
  wrap.innerHTML = GENRES.map((genre) => {
    const active = (genre === "All" && !state.storeFilter) || genre === state.storeFilter;
    return `<button class="chip ${active ? "active" : ""}" data-filter="${escapeHtml(genre)}">${escapeHtml(genre)}</button>`;
  }).join("");

  wrap.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const value = btn.dataset.filter;
      state.storeFilter = value === "All" ? null : value;
      state.search = "";
      if (searchInput) searchInput.value = "";
      renderStorefront();
    });
  });
}

function gameCard(game) {
  const best = bestFor(game);
  return `
    <article class="game-card">
      ${gameArt(game)}
      <div class="game-card-body">
        <div class="game-card-title-row">
          <span class="game-card-title">${escapeHtml(game.title)}</span>
          <span class="free-badge">Free</span>
        </div>
        <div class="game-card-tags">${tagHtml(game.tags)}</div>
        <div class="game-card-foot">
          <span class="game-card-meta">${best > 0 ? `<i class="fa-solid fa-star"></i> Best ${best}` : "New to you"}</span>
          <button class="btn-play" data-play="${game.id}"><i class="fa-solid fa-play"></i> Play</button>
        </div>
      </div>
    </article>`;
}

function renderStoreGrid(games) {
  const grid = $("#store-grid");
  if (!grid) return;
  grid.innerHTML = games.length
    ? games.map(gameCard).join("")
    : `<div class="panel"><p class="muted">No games matched. <button class="btn-ghost" id="store-clear">Clear filters</button></p></div>`;

  const clear = $("#store-clear");
  if (clear) {
    clear.addEventListener("click", () => {
      state.search = "";
      state.storeFilter = null;
      if (searchInput) searchInput.value = "";
      renderStorefront();
    });
  }
  bindPlayButtons(grid);
}

function renderStorefront() {
  renderStoreHero();
  renderStoreFilters();

  const games = filteredGames();
  const title = $("#store-grid-title");
  const sub = $("#store-grid-sub");

  if (state.search) {
    if (title) title.textContent = `Search: "${state.search}"`;
    if (sub) sub.textContent = `${games.length} game${games.length === 1 ? "" : "s"} matched`;
  } else if (state.storeFilter) {
    if (title) title.textContent = `${state.storeFilter} games`;
    if (sub) sub.textContent = `${games.length} game${games.length === 1 ? "" : "s"} in this category`;
  } else {
    if (title) title.textContent = "All games";
    if (sub) sub.textContent = "Five original browser games. Free to play, no downloads.";
  }

  renderStoreGrid(games);
  renderFriends();
}

function bindPlayButtons(root) {
  const scope = root || document;
  scope.querySelectorAll("[data-play]").forEach((el) => {
    if (el.dataset.bound) return;
    el.dataset.bound = "1";
    el.addEventListener("click", (e) => {
      e.preventDefault();
      openGame(el.dataset.play);
    });
  });
}

// ============================================================
// Library
// ============================================================
function sortedLibrary() {
  const games = [...GAMES];
  if (state.librarySort === "played") {
    return games.sort((a, b) => gameTime(b.id) - gameTime(a.id));
  }
  if (state.librarySort === "recent") {
    return games.sort((a, b) => {
      if (a.id === state.data?.lastPlayed) return -1;
      if (b.id === state.data?.lastPlayed) return 1;
      return gameTime(b.id) - gameTime(a.id);
    });
  }
  return games;
}

function renderContinueCard() {
  const wrap = $("#continue-card");
  if (!wrap) return;
  const last = state.data && state.data.lastPlayed ? gameById(state.data.lastPlayed) : null;
  const game = last || GAMES.find((g) => g.featured) || GAMES[0];
  const hours = formatHours(gameTime(game.id));
  const best = bestFor(game);
  const recorded = gameTime(game.id) > 0;

  wrap.innerHTML = `
    ${gameArt(game)}
    <div class="continue-copy">
      <span class="eyebrow">${recorded ? "Jump back in" : "Start here"}</span>
      <h3>${escapeHtml(game.title)}</h3>
      <p class="muted small">${escapeHtml(game.tagline)}</p>
      <div class="continue-stats">
        <span><strong>${hours}</strong> hrs</span>
        <span><strong>${best}</strong> best</span>
        <span><strong>${escapeHtml(game.genre)}</strong></span>
      </div>
    </div>
    <button class="btn-play" data-play="${game.id}"><i class="fa-solid fa-play"></i> ${recorded ? "Continue" : "Play"}</button>`;
  bindPlayButtons(wrap);
}

function libraryCard(game) {
  const ms = gameTime(game.id);
  const best = bestFor(game);
  const last = state.data && state.data.lastPlayed === game.id;
  return `
    <article class="library-card">
      ${gameArt(game)}
      <div class="library-body">
        <div class="library-title-row">
          <span class="library-title">${escapeHtml(game.title)}</span>
          <span class="free-badge">Free</span>
        </div>
        <div class="library-meta">
          <span><strong>${formatHours(ms)}</strong> hrs</span>
          <span><strong>${best}</strong> best</span>
          <span><strong>${escapeHtml(game.tags[0])}</strong></span>
        </div>
        <div class="library-foot">
          <span class="library-last">${last ? "Last played" : ms > 0 ? "In your library" : "Not played yet"}</span>
          <button class="btn-play" data-play="${game.id}"><i class="fa-solid fa-play"></i> Play</button>
        </div>
      </div>
    </article>`;
}

function renderLibrary() {
  renderContinueCard();
  const grid = $("#library-grid");
  const stats = $("#library-stats");
  if (!grid) return;

  const games = sortedLibrary();
  grid.innerHTML = games.map(libraryCard).join("");
  bindPlayButtons(grid);

  if (stats) {
    const hours = formatHours(state.data ? state.data.playTime : 0);
    const ach = state.data ? state.data.achievements.length : 0;
    stats.textContent = `${GAMES.length} games · ${hours} hrs on record · ${ach}/${ACHIEVEMENTS.length} achievements · ${playedCount()}/${GAMES.length} played`;
  }
}

$$("#library-filters .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    $$("#library-filters .chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    state.librarySort = chip.dataset.sort || "all";
    renderLibrary();
  });
});

// ============================================================
// Points shop
// ============================================================
function ownsItem(id) {
  return !!(state.data && state.data.purchasedCosmetics.includes(id));
}

function shopCard(item) {
  const owned = ownsItem(item.id);
  return `
    <article class="shop-card" data-item="${item.id}">
      <div class="shop-preview ${item.preview}"><i class="fa-solid ${item.icon}"></i></div>
      <div class="shop-info">
        <h4>${escapeHtml(item.name)}</h4>
        <p>${escapeHtml(item.description)}</p>
        <div class="shop-buy-row">
          <span class="shop-price"><i class="fa-solid fa-coins"></i> ${item.price}</span>
          ${owned
            ? `<span class="owned-tag">Owned</span>`
            : `<button class="buy-btn" data-buy="${item.id}">Buy</button>`}
        </div>
      </div>
    </article>`;
}

function renderShop() {
  renderCoins();
  const list = $("#shop-list");
  if (!list) return;

  list.innerHTML = SHOP_ITEMS.map(shopCard).join("");
  list.querySelectorAll("[data-buy]").forEach((btn) => {
    btn.addEventListener("click", () => buyItem(btn.dataset.buy));
  });

  const ownedItems = SHOP_ITEMS.filter((i) => ownsItem(i.id));
  const count = $("#shop-owned-count");
  if (count) count.textContent = ownedItems.length;

  const box = $("#shop-owned");
  if (box) {
    box.innerHTML = ownedItems.length
      ? ownedItems.map((item) => `
          <div class="owned-row">
            <span class="owned-swatch ${item.preview}"></span>
            <span>${escapeHtml(item.name)}</span>
          </div>`).join("")
      : `<p class="owned-empty">Nothing yet. Your bought cosmetics show up here and on your profile.</p>`;
  }
}

function buyItem(id) {
  if (!state.data) return;
  const item = SHOP_ITEMS.find((i) => i.id === id);
  if (!item) return;

  if (ownsItem(id)) {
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
  setPurchaseResult(`Purchased ${item.name}. It is applied to your profile.`);
  showToast(`Purchased ${item.name} · -${item.price} coins`);
}

function setPurchaseResult(message) {
  const el = $("#purchase-result");
  if (el) el.textContent = message;
}

const storeShopBtn = $("#store-shop-btn");
if (storeShopBtn) storeShopBtn.addEventListener("click", () => switchSection("shop"));

const profileShopBtn = $("#profile-shop-btn");
if (profileShopBtn) profileShopBtn.addEventListener("click", () => switchSection("shop"));

const profilePlayBtn = $("#profile-play-btn");
if (profilePlayBtn) {
  profilePlayBtn.addEventListener("click", () => {
    const last = state.data && state.data.lastPlayed && gameById(state.data.lastPlayed);
    const game = last || GAMES.find((g) => g.featured) || GAMES[0];
    openGame(game.id);
  });
}

// ============================================================
// Achievements
// ============================================================
function hasAchievement(id) {
  return !!(state.data && state.data.achievements.includes(id));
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

function renderAchievements() {
  const list = $("#ach-list");
  if (!list) return;
  list.innerHTML = achievementCards();

  const unlocked = state.data ? state.data.achievements.length : 0;
  const total = ACHIEVEMENTS.length;
  const pct = Math.round((unlocked / total) * 100);

  const summary = $("#ach-summary");
  if (summary) summary.textContent = `${unlocked} of ${total} unlocked`;
  const bar = $("#ach-progress-bar");
  if (bar) bar.style.width = `${pct}%`;
  const label = $("#ach-progress-label");
  if (label) label.textContent = `${pct}%`;
}

function unlockAchievement(id, silent) {
  if (!state.data || hasAchievement(id) || !ACHIEVEMENTS.some((a) => a.id === id)) return;
  state.data.achievements.push(id);
  saveUserData(true);
  renderAchievements();
  if (state.currentSection === "profile") renderProfile("achievements");
  if (!silent) {
    const meta = ACHIEVEMENTS.find((a) => a.id === id);
    showToast(`Achievement unlocked — ${meta ? meta.name : id}`);
  }
}

function checkAchievements() {
  if (!state.data) return;
  const data = state.data;
  unlockAchievement("first_login", true);
  if (data.playTime > 0 || state.playingGame) unlockAchievement("first_play", true);
  if (data.playTime >= 10 * 60 * 1000) unlockAchievement("ten_minutes");
  if (data.playTime >= 60 * 60 * 1000) unlockAchievement("one_hour");
  if (data.purchasedCosmetics.length > 0) unlockAchievement("first_purchase");
  if (data.sentMessage) unlockAchievement("first_message");

  const scoreGoals = {
    "block-breaker": { id: "bb_300", goal: 300 },
    "reaction-rush": { id: "rr_500", goal: 500 },
    "memory-grid": { id: "mg_150", goal: 150 },
    "neon-snake": { id: "sn_100", goal: 100 },
    "2048": { id: "tf_2048", goal: 2048 }
  };
  GAMES.forEach((game) => {
    const goal = scoreGoals[game.id];
    if (goal && bestFor(game) >= goal.goal) unlockAchievement(goal.id);
  });

  if (playedCount() >= GAMES.length) unlockAchievement("explorer");
}

// ============================================================
// Cosmetics + profile
// ============================================================
function applyCosmetics() {
  const banner = $("#profile-banner");
  const avatar = $("#profile-avatar");
  const nameEl = $("#profile-name");
  if (!banner || !state.data) return;

  const owned = state.data.purchasedCosmetics;
  const hasGif = owned.includes("gif_banner");
  const hasDeco = owned.includes("profile_deco");

  banner.classList.toggle("gif", hasGif);
  banner.classList.toggle("deco", hasDeco && !hasGif);
  banner.style.backgroundImage = "";

  if (hasGif || hasDeco) {
    banner.innerHTML = `<div class="profile-banner-overlay"></div>`;
  } else {
    const last = state.data.lastPlayed ? gameById(state.data.lastPlayed) : null;
    const bannerGame = last || GAMES[0];
    banner.innerHTML =
      `${gameArt(bannerGame)}` +
      `<div class="profile-banner-overlay"></div>` +
      `<div class="banner-game-tag"><i class="fa-solid ${bannerGame.icon}"></i> Last played <strong>${escapeHtml(bannerGame.title)}</strong></div>`;
  }

  if (avatar) avatar.classList.toggle("ring", owned.includes("avatar_ring"));
  if (nameEl) nameEl.classList.toggle("gradient", owned.includes("name_gradient"));
}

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

function profileXp(data) {
  const hours = (data.playTime || 0) / 3600000;
  return Math.round(hours * 20) + data.achievements.length * 40 + playedCount() * 15;
}

function renderProfile(tab) {
  const content = $("#profile-content");
  if (!content || !state.data) return;

  const data = state.data;
  const name = data.displayName || (state.user && state.user.displayName) || "Player";
  const xp = profileXp(data);
  const level = 1 + Math.floor(xp / 100);
  const into = xp % 100;

  const nameEl = $("#profile-name");
  if (nameEl) nameEl.textContent = name;
  const avatar = $("#profile-avatar");
  if (avatar) avatar.src = avatarFor(name);
  const levelEl = $("#profile-level");
  if (levelEl) levelEl.textContent = level;
  const statusEl = $("#profile-status");
  if (statusEl) {
    statusEl.textContent = state.playingGame ? `In game: ${state.playingGame}` : "Online";
    statusEl.style.color = state.playingGame ? "var(--lime)" : "var(--steam)";
  }
  const ptEl = $("#profile-playtime");
  if (ptEl) ptEl.textContent = `${formatHours(data.playTime)} hrs on record`;
  const xpBar = $("#profile-xp-bar");
  if (xpBar) xpBar.style.width = `${into}%`;
  const xpLabel = $("#profile-xp-label");
  if (xpLabel) xpLabel.textContent = `${into} / 100 XP · Level ${level}`;

  renderCoins();
  applyCosmetics();

  if (tab === "achievements") {
    content.innerHTML = `
      <div class="section-head" style="margin-top:0">
        <div>
          <h2>Achievements</h2>
          <p class="muted small">${data.achievements.length} of ${ACHIEVEMENTS.length} unlocked</p>
        </div>
        <button class="btn-ghost" id="profile-all-ach">Open trophy case</button>
      </div>
      <div class="achievements-grid">${achievementCards()}</div>`;
    const open = $("#profile-all-ach");
    if (open) open.addEventListener("click", () => switchSection("achievements"));
    return;
  }

  if (tab === "cosmetics") {
    content.innerHTML = `
      <div class="section-head" style="margin-top:0">
        <div>
          <h2>Cosmetics</h2>
          <p class="muted small">${data.purchasedCosmetics.length} of ${SHOP_ITEMS.length} owned</p>
        </div>
        <button class="btn-primary" id="profile-cosmetic-shop"><i class="fa-solid fa-bag-shopping"></i> Visit shop</button>
      </div>
      <div class="shop-grid">
        ${SHOP_ITEMS.map((item) => {
          const owned = ownsItem(item.id);
          return `
            <article class="shop-card">
              <div class="shop-preview ${item.preview}"><i class="fa-solid ${item.icon}"></i></div>
              <div class="shop-info">
                <h4>${escapeHtml(item.name)}</h4>
                <p>${escapeHtml(item.description)}</p>
                <div class="shop-buy-row">
                  <span class="${owned ? "owned-tag" : "shop-price"}">${owned ? "Equipped" : `<i class="fa-solid fa-coins"></i> ${item.price}`}</span>
                  ${owned ? "" : `<button class="buy-btn" data-profile-buy="${item.id}">Get it</button>`}
                </div>
              </div>
            </article>`;
        }).join("")}
      </div>`;
    const shopBtn = $("#profile-cosmetic-shop");
    if (shopBtn) shopBtn.addEventListener("click", () => switchSection("shop"));
    content.querySelectorAll("[data-profile-buy]").forEach((btn) => {
      btn.addEventListener("click", () => switchSection("shop"));
    });
    return;
  }

  // Overview
  const games = [...GAMES].sort((a, b) => gameTime(b.id) - gameTime(a.id)).slice(0, 4);
  const recent = games.map((g) => `
    <div class="recent-row">
      ${gameArt(g)}
      <div class="recent-name">${escapeHtml(g.title)}</div>
      <div class="recent-time">${formatHours(gameTime(g.id))} hrs · best ${bestFor(g)}</div>
      <button class="btn-play" data-play="${g.id}"><i class="fa-solid fa-play"></i></button>
    </div>`).join("");

  const favorite = games[0];
  content.innerHTML = `
    <div class="showcase">
      <div class="showcase-card">
        <div class="showcase-label">Coins</div>
        <div class="showcase-big">${data.coins}</div>
        <div class="showcase-sub">Earn 20 every 10 minutes played</div>
      </div>
      <div class="showcase-card">
        <div class="showcase-label">Hours played</div>
        <div class="showcase-big">${formatHours(data.playTime)}</div>
        <div class="showcase-sub">Across ${playedCount()} of ${GAMES.length} games</div>
      </div>
      <div class="showcase-card">
        <div class="showcase-label">Achievements</div>
        <div class="showcase-big">${data.achievements.length} / ${ACHIEVEMENTS.length}</div>
        <div class="showcase-sub">${Math.round((data.achievements.length / ACHIEVEMENTS.length) * 100)}% complete</div>
      </div>
      <div class="showcase-card">
        <div class="showcase-label">Cosmetics</div>
        <div class="showcase-big">${data.purchasedCosmetics.length}</div>
        <div class="showcase-sub">Owned from the Points Shop</div>
      </div>
    </div>

    <div class="section-head">
      <div>
        <h2>Recently played</h2>
        <p class="muted small">${favorite && gameTime(favorite.id) > 0 ? `Most time in ${escapeHtml(favorite.title)}` : "Pick a game and your stats appear here."}</p>
      </div>
      <button class="btn-ghost" id="profile-all-games">Open library</button>
    </div>
    <div class="recent-list">${recent}</div>`;

  const all = $("#profile-all-games");
  if (all) all.addEventListener("click", () => switchSection("library"));
  bindPlayButtons(content);
}

// ============================================================
// Game player
// ============================================================
function setChannel(name) {
  if (!CHANNELS[name]) name = "general";
  state.channel = name;
  $$(".channel").forEach((c) => c.classList.toggle("active", c.dataset.channel === name));
  const topic = $("#chat-topic");
  if (topic) topic.textContent = name;
  const subtitle = $("#chat-subtitle");
  if (subtitle) subtitle.textContent = CHANNELS[name];
  const input = $("#chat-input");
  if (input) input.placeholder = `Message #${name}`;
  renderChat();
}

function openGame(id) {
  const game = gameById(id);
  if (!game || !state.data) return;

  endPlaySession();
  state.game = game;
  state.sessionMs = 0;
  state.data.lastPlayed = game.id;
  saveUserData(true);

  switchSection("play");
  state.currentSection = "play"; // switchSection already set it

  const pageTitle = $("#page-title");
  const pageSub = $("#page-sub");
  if (pageTitle) pageTitle.textContent = game.title;
  if (pageSub) pageSub.textContent = "NOW PLAYING";

  const title = $("#play-title");
  if (title) title.textContent = game.title;
  const sideTitle = $("#play-side-title");
  if (sideTitle) sideTitle.textContent = game.title;
  const tags = $("#play-tags");
  if (tags) tags.innerHTML = tagHtml(game.tags);
  const desc = $("#play-desc");
  if (desc) desc.textContent = game.desc;
  const controls = $("#play-controls");
  if (controls) controls.textContent = game.controls;

  const frame = $("#play-frame");
  const loading = $("#play-loading");
  if (loading) loading.classList.remove("hide");
  if (frame) frame.src = game.file;

  startPlaytime(game);
}

function startPlaytime(game) {
  clearInterval(state.timer);
  state.playingGame = game.title;
  state.sessionMs = 0;

  if (!state.data.gameTime) state.data.gameTime = {};
  if (!state.data.bests) state.data.bests = {};

  updatePresenceGame(game.title);
  renderFriends();
  if (playtimeDisplay) playtimeDisplay.classList.add("visible");
  updatePlayUI();

  // Timestamp-based so background tabs (throttled timers) don't lose credit.
  state.sessionStartedAt = Date.now();
  state.rewardCount = 0;
  state.lastSaveMs = 0;
  state.lastAchMs = 0;

  state.timer = setInterval(() => {
    if (!state.data) return;
    const elapsed = Math.max(0, Date.now() - state.sessionStartedAt);
    const delta = elapsed - state.sessionMs;
    if (delta <= 0) {
      updatePlayUI();
      return;
    }

    state.sessionMs = elapsed;
    state.data.playTime = (state.data.playTime || 0) + delta;
    state.data.gameTime[game.id] = (state.data.gameTime[game.id] || 0) + delta;

    const rewards = Math.floor(elapsed / REWARD_INTERVAL_MS);
    if (rewards > state.rewardCount) {
      const gained = rewards - state.rewardCount;
      state.rewardCount = rewards;
      state.data.coins = (state.data.coins || 0) + REWARD_AMOUNT * gained;
      renderCoins();
      showToast(`+${REWARD_AMOUNT * gained} coins for playing ${game.title}`);
    }

    if (elapsed - state.lastSaveMs >= 15000) {
      state.lastSaveMs = elapsed;
      saveUserData(true);
    }
    if (elapsed - state.lastAchMs >= 30000) {
      state.lastAchMs = elapsed;
      checkAchievements();
    }

    updatePlayUI();
  }, 1000);

  checkAchievements();
}

function updatePlayUI() {
  const game = state.game;
  if (!game) return;
  const session = state.sessionMs;
  const into = session % REWARD_INTERVAL_MS;
  const remaining = REWARD_INTERVAL_MS - into;
  const best = bestFor(game);
  const total = gameTime(game.id);

  const hudGame = $("#hud-game");
  if (hudGame) hudGame.textContent = game.title;
  const hudTime = $("#hud-time");
  if (hudTime) hudTime.textContent = formatDuration(session);
  const hudNext = $("#hud-next");
  if (hudNext) hudNext.textContent = `${REWARD_AMOUNT} in ${formatDuration(remaining)}`;

  const playSession = $("#play-session");
  if (playSession) playSession.textContent = formatDuration(session);
  const playTotal = $("#play-total");
  if (playTotal) playTotal.textContent = formatHours(total);
  const playBest = $("#play-best");
  if (playBest) playBest.textContent = best;
  const playEarn = $("#play-earn");
  if (playEarn) playEarn.textContent = `+${REWARD_AMOUNT} coins in ${formatDuration(remaining)}`;
}

function pollBest() {
  const game = state.game;
  if (!game || !state.data) return;
  const value = localBest(game);
  const stored = (state.data.bests && state.data.bests[game.id]) || 0;
  if (value > stored) {
    if (!state.data.bests) state.data.bests = {};
    state.data.bests[game.id] = value;
    saveUserData(true);
    updatePlayUI();
    checkAchievements();
  }
}

function endPlaySession() {
  clearInterval(state.timer);
  state.timer = null;
  clearInterval(state.bestPoll);
  state.bestPoll = null;

  if (state.game) pollBest();
  if (state.data) saveUserData(true);
  if (state.playingGame) updatePresenceGame(null);

  const frame = $("#play-frame");
  if (frame) frame.src = "about:blank";
  if (playtimeDisplay) playtimeDisplay.classList.remove("visible");

  state.game = null;
  state.playingGame = null;
  state.sessionMs = 0;
  renderFriends();
}

function updatePresenceGame(gameTitle) {
  if (!isFirebaseReady || !presenceCollection || !state.user) return;
  presenceCollection.doc(state.user.uid).set({
    name: state.user.displayName,
    game: gameTitle || null,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }, { merge: true }).catch(() => {});
}

// Keep polling best scores while the player is open.
setInterval(() => {
  if (state.game) pollBest();
}, 4000);

const hudStop = $("#hud-stop");
if (hudStop) hudStop.addEventListener("click", () => switchSection("library"));

const playStop = $("#play-stop");
if (playStop) playStop.addEventListener("click", () => switchSection("library"));

const playBack = $("#play-back");
if (playBack) playBack.addEventListener("click", () => switchSection("library"));

const playDiscuss = $("#play-discuss");
if (playDiscuss) {
  playDiscuss.addEventListener("click", () => {
    switchSection("community");
    setChannel("game-nights");
  });
}

const playFullscreen = $("#play-fullscreen");
if (playFullscreen) {
  playFullscreen.addEventListener("click", () => {
    const stage = $("#play-stage");
    if (!stage) return;
    const request = stage.requestFullscreen || stage.webkitRequestFullscreen;
    if (!request) {
      showToast("Fullscreen is not supported in this browser.");
      return;
    }
    Promise.resolve(request.call(stage)).catch(() => {
      showToast("Fullscreen was blocked by the browser.");
    });
  });
}

const playFrame = $("#play-frame");
if (playFrame) {
  playFrame.addEventListener("load", () => {
    const loading = $("#play-loading");
    if (!loading) return;
    if (!state.game) {
      loading.classList.add("hide");
      return;
    }
    setTimeout(() => loading.classList.add("hide"), 450);
  });
}

// ============================================================
// Presence / friends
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

  if (state.presenceUnsub) state.presenceUnsub();
  state.presenceUnsub = presenceCollection.onSnapshot(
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
  if (state.presenceUnsub) {
    state.presenceUnsub();
    state.presenceUnsub = null;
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
  const storeList = $("#store-friends");
  const memberList = $("#chat-members-list");
  const storeOnline = $("#store-online");
  const memberCount = $("#members-count");
  const chatOnline = $("#chat-online");
  const railOnline = $("#rail-online");

  const self = state.user
    ? [{ uid: state.user.uid, name: state.user.displayName, game: state.playingGame, self: true }]
    : [];
  const people = state.presence && state.presence.length ? state.presence : self;
  const others = people.filter((p) => !p.self);

  if (storeOnline) storeOnline.textContent = others.length;
  if (memberCount) memberCount.textContent = people.length;
  if (chatOnline) chatOnline.textContent = `${people.length} online`;
  if (railOnline) railOnline.textContent = people.length;

  if (storeList) {
    storeList.innerHTML = others.length
      ? others.map((p) => `
          <div class="friend-row ${p.game ? "playing" : "online"}">
            <span class="friend-dot"></span>
            <div class="friend-info">
              <div class="friend-name">${escapeHtml(p.name)}</div>
              <div class="friend-sub">${p.game ? "In game: " + escapeHtml(p.game) : "Online"}</div>
            </div>
          </div>`).join("")
      : `<p class="friend-empty">No one else is online right now. Invite a friend — your profile and chat are live.</p>`;
  }

  if (memberList) {
    memberList.innerHTML = people.length
      ? people.map((p) => `
          <div class="member-row ${p.game ? "playing" : ""} ${p.self ? "self" : ""}">
            <span class="member-dot"></span>
            <span>${escapeHtml(p.name)}${p.self ? " (you)" : ""}${p.game ? ` · ${escapeHtml(p.game)}` : ""}</span>
          </div>`).join("")
      : `<p class="friend-empty">No one online.</p>`;
  }
}

// ============================================================
// Chat
// ============================================================
const CHANNELS = {
  general: "Talk about games, scores, bugs or anything StreamLine.",
  announcements: "Site news, new games and coin events.",
  "game-nights": "Find a lobby, share a score, organise a session.",
  trade: "Swap tips, cosmetics and profile ideas."
};

function chatChannelMessages() {
  return (state.chatMessages || []).filter((m) => (m.channel || "general") === state.channel);
}

function chatMessageHtml(m) {
  const time = m.time ? new Date(m.time) : new Date();
  const initial = (m.user || "?").charAt(0).toUpperCase();
  return `
    <div class="chat-msg">
      <div class="chat-avatar-letter">${escapeHtml(initial)}</div>
      <div class="chat-msg-body">
        <div class="chat-msg-meta">
          <span class="chat-author">${escapeHtml(m.user || "Player")}</span>
          <span class="chat-time">${time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        </div>
        <div class="chat-text">${escapeHtml(m.text || "")}</div>
      </div>
    </div>`;
}

function renderChat() {
  const container = $("#chat-messages");
  if (!container) return;
  const list = chatChannelMessages();
  container.innerHTML = list.length
    ? list.map(chatMessageHtml).join("")
    : `<div class="chat-system"><strong>#${escapeHtml(state.channel)}</strong><br>${escapeHtml(CHANNELS[state.channel] || "")}<br><span style="opacity:.75">Messages are saved for the community. Say hello.</span></div>`;
  container.scrollTop = container.scrollHeight;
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
    const store = loadLocalJson("streamline_chat_v2", {});
    state.chatMessages = [];
    Object.entries(store).forEach(([channel, list]) => {
      (list || []).forEach((m) => state.chatMessages.push({ ...m, channel }));
    });
    state.chatMessages.sort((a, b) => a.time - b.time);
    renderChat();
  }
}

$$(".channel").forEach((channel) => {
  channel.addEventListener("click", () => setChannel(channel.dataset.channel || "general"));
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
    const store = loadLocalJson("streamline_chat_v2", {});
    store[state.channel] = (store[state.channel] || []).concat(entry).slice(-200);
    saveLocalJson("streamline_chat_v2", store);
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
// Toast
// ============================================================
function showToast(message) {
  let toast = $("#app-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "app-toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  requestAnimationFrame(() => toast.classList.add("show"));
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("show"), 3200);
}

// ============================================================
// Boot
// ============================================================
showLoginForm();
