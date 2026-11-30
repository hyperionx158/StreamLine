// ==========================================
// FIREBASE CONFIGURATION (REAL - from user)
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyAM6Pq6AC428sR5S73OE3M08g3iLhMb2K0",
  authDomain: "gamesite-hyperion158.firebaseapp.com",
  projectId: "gamesite-hyperion158",
  storageBucket: "gamesite-hyperion158.firebasestorage.app",
  messagingSenderId: "966878686003",
  appId: "1:966878686003:web:09e66046995e65edd56c46",
  measurementId: "G-XJB3X39V3E"
};

// Initialize Firebase with error handling
let app;
let auth;
let db;
let isFirebaseReady = false;
let initError = null;

try {
  app = firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.firestore();
  
  // Check if config has real values (not placeholders)
  const hasRealConfig = firebaseConfig.apiKey && !firebaseConfig.apiKey.includes("YOUR_");
  
  if (hasRealConfig) {
    console.log("✅ Real Firebase config detected - Firebase Auth enabled");
    isFirebaseReady = true;
    
    // Set up auth state listener
    auth.onAuthStateChanged((user) => {
      if (user) {
        console.log("User logged in:", user.uid);
        // Auto-hide login screen and show main app
        loginScreen.style.display = "none";
        loadingScreen.style.display = "block";
        setTimeout(() => {
          loadingScreen.style.display = "none";
          mainApp.style.display = "block";
          initUserInterface();
          renderFriends();
          renderGames(sampleGames);
        }, 1500);
      } else {
        // User is logged out
        showLoginForm();
      }
    });
  } else {
    console.warn("⚠️ Firebase config has placeholder values - using mock authentication");
    isFirebaseReady = false;
  }
} catch (e) {
  console.error("❌ Firebase initialization error:", e);
  initError = e.message;
  isFirebaseReady = false;
}

// ==========================================
// MOCK USER DATA (fallback when Firebase not available)
// ==========================================
const mockUsers = {
  users: new Map(),
  nextId: 1
};

function createMockUser(username, password) {
  const id = `mock_${mockUsers.nextId++}`;
  mockUsers.users.set(id, { username, password });
  console.log("Created mock user:", id);
  return { id, username };
}

// ==========================================
// DOM ELEMENTS - AUTH SCREEN
// ==========================================
const loginScreen = document.getElementById("login-screen");
const loadingScreen = document.getElementById("loading-screen");
const mainApp = document.getElementById("main-app");

const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");
const forgotPasswordForm = document.getElementById("forgot-password-form");

const authError = document.getElementById("auth-error");

// signup link - show signup form\nconst signupLink = document.querySelector(".signup-link");\nif (signupLink) {\n  signupLink.addEventListener("click", (e) => {\n    e.preventDefault();\n    showSignupForm();\n  })\n

// Form elements - Login
const loginUsername = document.getElementById("login-username");
const loginPassword = document.getElementById("login-password");

// Form elements - Signup
const signupUsername = document.getElementById("signup-username");
const signupEmail = document.getElementById("signup-email");
const signupPassword = document.getElementById("signup-password");

// Form elements - Forgot Password
const forgotIdentifier = document.getElementById("forgot-identifier");

// ==========================================
// DOM ELEMENTS - MAIN APP
// ==========================================
const accountAvatar = document.getElementById("account-avatar");
const accountName = document.getElementById("account-name");
const topAvatar = document.getElementById("top-avatar");
const topName = document.getElementById("top-name");

// Nav links
const navItems = document.querySelectorAll(".nav-item");
const sectionMap = {
  store: document.getElementById("store-section"),
  library: document.getElementById("library-section"),
  community: document.getElementById("chat-section"),
  profile: document.getElementById("profile-section")
};

// Game grid
const gameGrid = document.getElementById("game-grid");

// Chat elements
const chatSection = document.getElementById("chat-section");
const chatClose = chatSection ? chatSection.querySelector(".chat-close") : null;
const chatMessages = document.getElementById("chat-messages");
const chatInput = document.getElementById("chat-input");
const chatSend = chatSection ? chatSection.querySelector(".chat-send") : null;

// Friends list
const friendsList = document.getElementById("friends-list");

// Profile elements
const profileSection = document.getElementById("profile-section");
const profileAvatar = document.getElementById("profile-avatar");
const profileName = document.getElementById("profile-name");
const profileCoins = document.getElementById("profile-coins");
const profileTabs = document.querySelectorAll(".profile-tabs button");
const profileContent = document.getElementById("profile-content");

// Achievements modal
const achievementsModal = document.getElementById("achievements-modal");
const achievementsList = document.getElementById("achievements-list");
const modalClose = achievementsModal ? achievementsModal.querySelector(".modal-close") : null;

// Shop modal
const shopModal = document.getElementById("shop-modal");
const shopList = document.getElementById("shop-list");
const purchaseResult = document.getElementById("purchase-result");
const shopModalClose = shopModal ? shopModal.querySelector(".modal-close") : null;

// Playtime display
const playtimeDisplay = document.getElementById("playtime-display");

// ==========================================
// FIRESTORE COLLECTIONS
// ==========================================
const usersCollection = db.collection("users");
const passwordResetRequestsCollection = db.collection("passwordResetRequests");
const chatCollection = db.collection("chat");

// ==========================================
// AUTH STATE OBSERVER
// ==========================================
setTimeout(() => {
  // Check auth state
  if (isFirebaseReady && auth) {
    auth.onAuthStateChanged((user) => {
      if (user) {
        loginScreen.style.display = "none";
        loadingScreen.style.display = "block";
        setTimeout(() => {
          loadingScreen.style.display = "none";
          mainApp.style.display = "block";
          initUserInterface();
          renderFriends();
          renderGames(sampleGames);
        }, 1500);
      } else {
        showLoginForm();
      }
    });
  } else {
    showLoginForm();
  }
}, 100);

// ==========================================
// USER DATA HELPERS
// ==========================================
function getMockUser() {
  if (mockUsers.users.has("mock_current")) {
    return { uid: "mock_current", displayName: mockUsers.users.get("mock_current").username };
  }
  const firstKey = mockUsers.users.keys().next().value;
  return firstKey ? { uid: firstKey, displayName: mockUsers.users.get(firstKey).username } : null;
}

// ==========================================
// USER INTERFACE INITIALIZATION
// ==========================================
function initUserInterface() {
  const userData = getUserData();
  profileAvatar.src = userData.photoURL || "https://static.steamstatic.com/public/images/msg_steam.png";
  profileName.textContent = userData.displayName || "YourName";
  profileCoins.textContent = `Coins: ${userData.coins || 0}`;
  updateNavState();
  renderProfileContent(userData);
  loadShopItems();
  renderAchievements(userData.achievements || []);
}

// ==========================================
// GET USER DATA FROM FIRESTORE OR MOCK/LOCALSTORAGE
// ==========================================
function getUserData() {
  if (isFirebaseReady) {
    const uid = auth.currentUser?.uid;
    if (uid) {
      return usersCollection.doc(uid).get()
        .then(doc => doc.exists ? doc.data() : null)
        .catch(() => null);
    }
  }
  const lsData = JSON.parse(localStorage.getItem("userData") || "{}");
  return {
    displayName: lsData.displayName,
    coins: lsData.coins || 150,
    purchasedCosmetics: lsData.purchasedCosmetics || [],
    achievements: lsData.achievements || [],
    playTime: lsData.playTime || 0,
    photoURL: lsData.photoURL || "https://static.steamstatic.com/public/images/msg_steam.png"
  };
}

// ==========================================
// UPDATE NAVIGATION STATE
// ==========================================
function updateNavState() {}

// ==========================================
// AUTH - LOGIN
// ==========================================
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const identifier = loginUsername.value.trim();
  const password = loginPassword.value.trim();

  if (!identifier || !password) {
    showAuthError("Please enter both username/email and password");
    return;
  }

  try {
    if (isFirebaseReady && auth) {
      await auth.signInWithEmailAndPassword(identifier, password);
      localStorage.setItem("currentUserEmail", identifier);
      showLoginForm();
    } else {
      // Mock login
      let userFound = false;
      mockUsers.users.forEach(user => {
        if (user.username === identifier && user.password === password) {
          userFound = true;
        }
      });
      if (userFound) {
        localStorage.setItem("currentUser", JSON.stringify({ username: identifier }));
        showLoginForm();
      } else {
        showAuthError("Invalid username or password");
      }
    }
  } catch (error) {
    showAuthError(error.message || "Login failed.");
  }
});

// ==========================================
// AUTH - SIGNUP (CREATE ACCOUNT)
// ==========================================
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = signupUsername.value.trim();
  const email = signupEmail.value.trim();
  const password = signupPassword.value.trim();

  if (!username || !email || !password) {
    showAuthError("Please fill in all fields");
    return;
  }
  if (password.length < 6) {
    showAuthError("Password should be at least 6 characters");
    return;
  }

  try {
    if (isFirebaseReady && auth) {
      const userCredential = await auth.createUserWithEmailAndPassword(email, password);
      await usersCollection.doc(userCredential.user.uid).set({
        displayName: username,
        email: userCredential.user.email,
        coins: 150,
        purchasedCosmetics: [],
        achievements: [],
        playTime: 0
      });
      showAuthError(`Account created successfully! Welcome, ${username}`, "success");
      setTimeout(() => {
        showLoginForm();
        signupForm.reset();
        hideAuthError();
      }, 2000);
    } else {
      // Mock signup
      createMockUser(username, password);
      localStorage.setItem("userData", JSON.stringify({
        displayName: username,
        coins: 150,
        purchasedCosmetics: [],
        achievements: [],
        playTime: 0
      }));
      showAuthError(`Mock account created: ${username}`, "success");
      setTimeout(() => {
        showLoginForm();
        signupForm.reset();
        hideAuthError();
      }, 2000);
    }
  } catch (error) {
    showAuthError(error.message || "Signup failed. This email may already be registered.");
  }
});

// ==========================================
// AUTH - FORGOT PASSWORD
// ==========================================
forgotPasswordBtn.addEventListener("click", (e) => {
  e.preventDefault();
  const identifier = forgotIdentifier.value.trim();

  if (!identifier) {
    showAuthError("Please enter your username or email");
    return;
  }

  if (isFirebaseReady && auth) {
    try {
      await auth.sendPasswordResetEmail(identifier);
      passwordResetRequestsCollection.add({
        email: identifier,
        requestedAt: firebase.firestore.FieldValue.serverTimestamp(),
        status: "pending",
        resolved: false
      });
      showAuthError(`Password reset email sent to ${identifier}!`, "success");
      setTimeout(() => hideAuthError(), 3000);
      showLoginForm();
      forgotPasswordForm.reset();
    } catch (error) {
      showAuthError(error.message || "User not found.");
    }
  } else {
    // Mock mode
    let userExists = false;
    mockUsers.users.forEach(user => {
      if (user.username === identifier) userExists = true;
    });
    if (userExists) {
      passwordResetRequestsCollection.add({
        email: identifier,
        requestedAt: new Date(),
        status: "pending",
        resolved: false
      });
      showAuthError(`Password reset requested for ${identifier}! Admin notified.`, "success");
      setTimeout(() => hideAuthError(), 3000);
      showLoginForm();
      forgotPasswordForm.reset();
    } else {
      showAuthError("User not found. Please sign up first.");
    }
  }
});

// ==========================================
// AUTH - LOGOUT
// ==========================================
document.getElementById("logout-btn").addEventListener("click", (e) => {
  e.preventDefault();
  if (isFirebaseReady && auth) {
    auth.signOut().then(() => {
      loginScreen.style.display = "block";
      mainApp.style.display = "none";
      loginUsername.value = "";
      loginPassword.value = "";
      if (activePlaytimeTimer) {
        clearInterval(activePlaytimeTimer);
        activePlaytimeTimer = null;
        totalPlayTimeMs = 0;
        playtimeDisplay.style.display = "none";
        playtimeDisplay.classList.remove("playing");
      }
    });
  } else {
    mainApp.style.display = "none";
    loginScreen.style.display = "block";
    loginUsername.value = "";
    loginPassword.value = "";
    if (activePlaytimeTimer) {
      clearInterval(activePlaytimeTimer);
      activePlaytimeTimer = null;
      totalPlayTimeMs = 0;
      playtimeDisplay.style.display = "none";
      playtimeDisplay.classList.remove("playing");
    }
  }
});

// ==========================================
// FORM TOGGLE FUNCTIONS
// ==========================================
function showLoginForm() {
  loginForm.style.display = "block";
  signupForm.style.display = "none";
  forgotPasswordForm.style.display = "none";
  authError.style.display = "none";
  const authBtn = loginForm.querySelector('button[type="submit"]');
  if (authBtn) authBtn.textContent = "LOG IN";
  loginUsername.focus();
}

function showSignupForm() {
  loginForm.style.display = "none";
  signupForm.style.display = "block";
  forgotPasswordForm.style.display = "none";
  // The signup form already has "CREATE ACCOUNT" button text
  // Just ensure login form button is updated too (though hidden)
  const authBtn = loginForm.querySelector('button[type="submit"]');
  if (authBtn) authBtn.textContent = "CREATE ACCOUNT";
}

function showForgotPasswordForm() {
  loginForm.style.display = "none";
  signupForm.style.display = "none";
  forgotPasswordForm.style.display = "block";
}

// ==========================================
// EVENT LISTENERS FOR FORM TOGGLES
// ==========================================

// Signup link in login form shows signup form
document.querySelector('.signup-link').addEventListener("click", (e) => {
  e.preventDefault();
  showSignupForm();
});

// Back to login from signup form
document.querySelector('#signup-form .login-links a').addEventListener("click", (e) => {
  e.preventDefault();
  showLoginForm();
});

// Forgot password link in login form shows forgot password form
document.querySelector('.forgot-password-link').addEventListener("click", (e) => {
  e.preventDefault();
  showForgotPasswordForm();
});

// Back to login from forgot password form
document.querySelector('#forgot-password-form .login-links a').addEventListener("click", (e) => {
  e.preventDefault();
  showLoginForm();
});

// ==========================================
// INITIAL FORM DISPLAY
// ==========================================
// On page load, show login form
document.addEventListener("DOMContentLoaded", showLoginForm);

// ==========================================
// HELPER FUNCTIONS
// ==========================================
function showAuthError(message, isSuccess = false) {
  authError.textContent = message;
  authError.style.display = "block";
  authError.style.color = isSuccess ? "var(--success-green)" : "var(--error-red)";
}

function hideAuthError() {
  authError.style.display = "none";
}

// ==========================================
// INITIAL CHAT SETUP
// ==========================================
(() => {
  const now = new Date();
  chatMessages.innerHTML = `
    <div class="message system">
      <span>Welcome to GameSite Chat!</span>
    </div>
    <div class="message user">
      <span class="user">You</span>
      <span class="text" style="color:var(--steam-text);">Hey! This is a Discord‑style chat preview.</span>
      <span class="time" style="color:var(--steam-muted);font-size:0.7rem;">10:00</span>
    </div>
  `;
})();