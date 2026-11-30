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

// Initialize Firebase
let app;
let auth;
let db;
let isFirebaseReady = false;

try {
  app = firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.firestore();
  
  // Auto-detect: if config has real values, use Firebase; otherwise mock mode
  if (firebaseConfig.apiKey && !firebaseConfig.apiKey.includes("YOUR_")) {
    console.log("✅ Real Firebase config detected - will use Firebase Auth");
    isFirebaseReady = true;
  } else {
    console.warn("⚠️ Using mock authentication mode");
    isFirebaseReady = false;
  }
} catch (e) {
  console.error("❌ Firebase initialization error:", e);
  isFirebaseReady = false;
}

// ==========================================
// MOCK USER DATA (for when Firebase isn't available)
// ==========================================
const mockUsers = {
  users: new Map(),
  nextId: 1
};

function createMockUser(username, password) {
  const id = `mock_${mockUsers.nextId++}`;
  mockUsers.users.set(id, { username, password });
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
authStateChangedListener();

function authStateChangedListener() {
  const currentUser = isFirebaseReady ? auth.currentUser : getMockUser("mock_current");
  
  if (currentUser) {
    loginScreen.style.display = "none";
    loadingScreen.style.display = "block";

    const userDisplayName = isFirebaseReady ? auth.currentUser.displayName : mockUsers.users.get("mock_current")?.username || "Gamer";
    const userPhotoURL = isFirebaseReady ? auth.currentUser.photoURL : "https://static.steamstatic.com/public/images/msg_steam.png";

    accountAvatar.src = userPhotoURL;
    accountName.textContent = userDisplayName;
    topAvatar.src = userPhotoURL;
    topName.textContent = userDisplayName;

    setTimeout(() => {
      loadingScreen.style.display = "none";
      mainApp.style.display = "block";
      initUserInterface();
      renderFriends();
      renderGames(sampleGames);
    }, 1500);
  } else {
    // Show login screen - auto-show login form by default
    showLoginForm();
    if (!isFirebaseReady) {
      // Auto-login with mock user for demonstration
      setTimeout(() => {
        if (!mockUsers.users.has("mock_current")) {
          createMockUser("DemoUser", "demo123");
        }
        loginScreen.style.display = "none";
        loadingScreen.style.display = "block";

        accountAvatar.src = "https://static.steamstatic.com/public/images/msg_steam.png";
        accountName.textContent = "DemoUser";
        topAvatar.src = "https://static.steamstatic.com/public/images/msg_steam.png";
        topName.textContent = "DemoUser";

        setTimeout(() => {
          loadingScreen.style.display = "none";
          mainApp.style.display = "block";
          initUserInterface();
          renderFriends();
          renderGames(sampleGames);
        }, 1500);
      }, 1000);
    } else {
      loginScreen.style.display = "block";
      mainApp.style.display = "none";
    }
  }
}
setTimeout(authStateChangedListener, 500);

// ==========================================
// FORM TOGGLE FUNCTIONS
// ==========================================

// Show login form (hide signup and forgot password)
function showLoginForm() {
  loginForm.style.display = "block";
  signupForm.style.display = "none";
  forgotPasswordForm.style.display = "none";
  authError.style.display = "none";
  loginUsername.focus();
  // Change button text back to LOG IN
  const authBtn = loginForm.querySelector('button[type="submit"]');
  if (authBtn) authBtn.textContent = "LOG IN";
}

// Show signup form (hide login and forgot password)
function showSignupForm() {
  loginForm.style.display = "none";
  signupForm.style.display = "block";
  forgotPasswordForm.style.display = "none";
  // Change button text to CREATE ACCOUNT
  const authBtn = loginForm.querySelector('button[type="submit"]');
  if (authBtn) authBtn.textContent = "CREATE ACCOUNT";
}

// Show forgot password form (hide login and signup)
function showForgotPasswordForm() {
  loginForm.style.display = "none";
  signupForm.style.display = "none";
  forgotPasswordForm.style.display = "block";
}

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
    if (isFirebaseReady) {
      await auth.signInWithEmailAndPassword(identifier, password);
    } else {
      // Mock login
      let userFound = false;
      mockUsers.users.forEach((user, id) => {
        if (user.username === identifier || (user.email && user.email === identifier)) {
          if (user.password === password) {
            userFound = true;
          }
        }
      });
      
      if (userFound) {
        localStorage.setItem("currentUser", JSON.stringify({ username: identifier }));
        authStateChangedListener();
        return;
      }
      
      showAuthError("Invalid username or password");
    }
  } catch (error) {
    showAuthError(error.message || "Login failed. Please check your credentials.");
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
    if (isFirebaseReady) {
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

  if (isFirebaseReady) {
    auth.sendPasswordResetEmail(identifier)
      .then(() => {
        passwordResetRequestsCollection.add({
          email: identifier,
          requestedAt: firebase.firestore.FieldValue.serverTimestamp(),
          status: "pending",
          resolved: false
        });
        showAuthError(`Password reset email sent to ${identifier}!`, "success");
        console.log("📧 Password reset requested. Admin notification created.");
        setTimeout(() => hideAuthError(), 3000);
        showLoginForm();
        forgotPasswordForm.reset();
      })
      .catch((error) => {
        showAuthError(error.message || "User not found. Please check your username or email.");
      });
  } else {
    // Mock mode
    let userExists = false;
    mockUsers.users.forEach(user => {
      if (user.username === identifier || (user.email && user.email === identifier)) {
        userExists = true;
      }
    });
    
    if (userExists) {
      passwordResetRequestsCollection.add({
        email: identifier,
        requestedAt: new Date(),
        status: "pending",
        resolved: false
      });
      showAuthError(`Password reset requested for ${identifier}! Admin has been notified.`, "success");
      setTimeout(() => hideAuthError(), 3000);
      showLoginForm();
      forgotPasswordForm.reset();
    } else {
      showAuthError("User not found. Please check your username or email or sign up first.");
    }
  }
});

// ==========================================
// NAVIGATION & FORM TOGGLES
// ==========================================

// Signup link - show signup form
document.querySelector('#login-form .login-links a').addEventListener("click", (e) => {
  e.preventDefault();
  showSignupForm();
});

// Back to login from signup
document.querySelector('#signup-form .login-links a').addEventListener("click", (e) => {
  e.preventDefault();
  showLoginForm();
});

// Forgot password link - show forgot password form
document.querySelector('.forgot-password-link').addEventListener("click", (e) => {
  e.preventDefault();
  showForgotPasswordForm();
});

// Back to login from forgot password
document.querySelector('#forgot-password-form .login-links a').addEventListener("click", (e) => {
  e.preventDefault();
  showLoginForm();
});

// ==========================================
// LOGIN BUTTON IN NAV DROPDOWN
// ==========================================
document.getElementById("logout-btn").addEventListener("click", (e) => {
  e.preventDefault();
  
  if (isFirebaseReady) {
    auth.signOut().then(() => {
      mainApp.style.display = "none";
      loginScreen.style.display = "block";
      loginUsername.value = "";
      loginPassword.value = "";
      chatMessages = [{ user: "System", text: "Welcome back!", time: new Date(), type: "system" }];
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
    usernameInput.value = "";
    passwordInput.value = "";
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
// INITIALIZE
// ==========================================

// Show login form on start (if not auto-logged in)
showLoginForm();

// Initialize chat on page load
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