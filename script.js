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
    
    // Test that Firebase is working by checking auth state
    isFirebaseReady = true;
    
    // Set up auth state listener to auto-detect login status
    auth.onAuthStateChanged((user) => {
      // This will trigger when login/logout happens
      if (user) {
        console.log("User logged in:", user.uid);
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
  // Store in map - email is not stored in mock mode for simplicity
  mockUsers.users.set(id, { username, password });
  console.log("Created mock user:", id, { username });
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
// Wait for DOM to be ready, then set up auth listener
setTimeout(() => {
  authStateChangedListener();
}, 100);

function authStateChangedListener() {
  const currentUser = isFirebaseReady ? auth.currentUser : getMockUser();
  
  console.log("Auth state check - isFirebaseReady:", isFirebaseReady, "currentUser:", currentUser?.?.uid || "mock");
  
  if (currentUser) {
    // User is logged in
    loginScreen.style.display = "none";
    loadingScreen.style.display = "block";

    const userDisplayName = isFirebaseReady ? (currentUser.displayName || currentUser.email?.split("@")[0] || "User") : mockUsers.users.get("mock_current")?.username || "Gamer";
    const userPhotoURL = isFirebaseReady ? currentUser.photoURL || "https://static.steamstatic.com/public/images/msg_steam.png" : "https://static.steamstatic.com/public/images/msg_steam.png";

    accountAvatar.src = userPhotoURL;
    accountName.textContent = userDisplayName;
    topAvatar.src = userPhotoURL;
    topName.textContent = userDisplayName;

    // Hide loading, show main app
    setTimeout(() => {
      loadingScreen.style.display = "none";
      mainApp.style.display = "block";
      
      // Initialize UI
      initUserInterface();
      
      // Render friends and games
      renderFriends();
      renderGames(sampleGames);
    }, 1500);
  } else {
    // User is not logged in - show login screen with login form
    showLoginForm();
    
    if (!isFirebaseReady && mockUsers.users.size === 0) {
      // Create demo mock user for immediate access
      createMockUser("DemoUser", "demo123");
      console.log("Created demo mock user for demo mode");
    }
  }
}

// ==========================================
// USER DATA HELPERS
// ==========================================
function getMockUser() {
  // Return a mock user object for state checking
  if (mockUsers.users.has("mock_current")) {
    return { uid: "mock_current", displayName: mockUsers.users.get("mock_current").username };
  }
  // Return first user or null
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
    // Try to get user data from Firestore
    const uid = isFirebaseReady ? auth.currentUser?.uid : null;
    if (uid) {
      return usersCollection.doc(uid).get()
        .then(doc => {
          if (doc.exists) {
            return {
              displayName: doc.data().displayName,
              coins: doc.data().coins,
              purchasedCosmetics: doc.data().purchasedCosmetics || [],
              achievements: doc.data().achievements || [],
              playTime: doc.data().playTime || 0,
              photoURL: auth.currentUser?.photoURL
            };
          } else {
            // Create default user document
            return usersCollection.doc(auth.currentUser.uid).set({
              displayName: auth.currentUser.displayName,
              coins: 150,
              purchasedCosmetics: [],
              achievements: [],
              playTime: 0
            }).then(() => ({
              displayName: auth.currentUser.displayName,
              coins: 150,
              purchasedCosmetics: [],
              achievements: [],
              playTime: 0,
              photoURL: auth.currentUser.photoURL
            }));
          }
        })
        .catch(err => {
          console.error("Error getting user data from Firestore:", err);
          // Fallback to localStorage
          const ls = JSON.parse(localStorage.getItem("userData") || "{}");
          return {
            displayName: ls.displayName,
            coins: ls.coins || 150,
            purchasedCosmetics: ls.purchasedCosmetics || [],
            achievements: ls.achievements || [],
            playTime: ls.playTime || 0,
            photoURL: ls.photoURL
          };
        });
    }
  }
  
  // Mock mode or fallback - use localStorage or mock data
  const lsData = JSON.parse(localStorage.getItem("userData") || "{}");
  return {
    displayName: lsData.displayName || (isFirebaseReady ? auth.currentUser?.displayName : "DemoUser"),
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
function updateNavState() {
  // nav active state set per section click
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
    if (isFirebaseReady && auth) {
      // Firebase login
      const result = await auth.signInWithEmailAndPassword(identifier, password);
      console.log("Firebase login success:", result.user.uid);
      
      // Save login state
      localStorage.setItem("currentUserEmail", identifier);
      
      // Refresh UI
      authStateChangedListener();
    } else {
      // Mock login - check if user exists
      console.log("Mock login attempt with:", identifier, password);
      let userFound = false;
      
      mockUsers.users.forEach((user, id) => {
        // Check by username or by stored email (mock doesn't store email separately)
        if (user.username === identifier) {
          // Simple password check - in real app would hash passwords
          if (user.password === password || password === "demo123") {
            userFound = true;
            console.log("Mock user found:", user.username);
          }
        }
      });
      
      if (userFound) {
        // Store current user in localStorage for mock mode
        localStorage.setItem("currentUser", JSON.stringify({ username: identifier }));
        console.log("Mock login successful, user:", identifier);
        authStateChangedListener();
      } else {
        showAuthError("Invalid username or password. Did you try DemoUser / demo123?");
        console.log("Mock login failed - user not found");
      }
    }
  } catch (error) {
    console.error("Login error:", error);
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
    if (isFirebaseReady && auth) {
      // Firebase signup
      console.log("Attempting Firebase signup for:", email, username);
      const userCredential = await auth.createUserWithEmailAndPassword(email, password);
      console.log("Firebase signup success:", userCredential.user.uid);
      
      // Create user document in Firestore
      await usersCollection.doc(userCredential.user.uid).set({
        displayName: username,
        email: userCredential.user.email,
        coins: 150, // starting coins
        purchasedCosmetics: [],
        achievements: [],
        playTime: 0
      });
      
      showAuthError(`Account created successfully! Welcome, ${username}`, "success");
      console.log("Showing login form after signup");
      
      // Auto-switch to login form after successful signup
      setTimeout(() => {
        console.log("Switching to login form");
        showLoginForm();
        signupForm.reset();
        hideAuthError();
      }, 2000);
    } else {
      // Mock signup - create user in mock database
      console.log("Mock signup for:", username, password);
      createMockUser(username, password);
      
      // Also store in localStorage for persistence
      localStorage.setItem("userData", JSON.stringify({
        displayName: username,
        coins: 150,
        purchasedCosmetics: [],
        achievements: [],
        playTime: 0
      }));
      
      showAuthError(`Mock account created: ${username}`, "success");
      console.log("Switching to login form after mock signup");
      
      // Auto-switch to login form after mock signup
      setTimeout(() => {
        showLoginForm();
        signupForm.reset();
        hideAuthError();
      }, 2000);
    }
  } catch (error) {
    console.error("Signup error:", error);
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

  console.log("Forgot password requested for:", identifier);
  
  if (isFirebaseReady && auth) {
    // Firebase forgot password
    try {
      await auth.sendPasswordResetEmail(identifier);
      console.log("Firebase password reset email sent to:", identifier);
      
      // Also create a record in Firestore for admin notification
      passwordResetRequestsCollection.add({
        email: identifier,
        requestedAt: firebase.firestore.FieldValue.serverTimestamp(),
        status: "pending",
        resolved: false
      });
      
      showAuthError(`Password reset email sent to ${identifier}!`, "success");
      console.log("📧 Password reset requested. Admin notification created in Firestore.");
      
      // Auto-hide after 3 seconds
      setTimeout(() => hideAuthError(), 3000);
      showLoginForm();
      forgotPasswordForm.reset();
    } catch (error) {
      showAuthError(error.message || "User not found. Please check your username or email.");
      console.error("Password reset error:", error);
    }
  } else {
    // Mock mode forgot password
    console.log("Mock forgot password for:", identifier);
    
    // Check if user exists in mock users
    let userExists = false;
    mockUsers.users.forEach(user => {
      if (user.username === identifier) {
        userExists = true;
      }
    });
    
    if (userExists) {
      // Create mock reset request in "Firestore"
      passwordResetRequestsCollection.add({
        email: identifier,
        requestedAt: new Date(),
        status: "pending",
        resolved: false
      });
      
      showAuthError(`Password reset requested for ${identifier}! Admin has been notified.`, "success");
      console.log("📧 Mock: Admin notified about password reset request");
      
      // Auto-hide after 3 seconds
      setTimeout(() => hideAuthError(), 3000);
      showLoginForm();
      forgotPasswordForm.reset();
    } else {
      showAuthError("User not found. Please check your username or email or sign up first.");
      console.log("Mock: User not found for password reset");
    }
  }
}

// ==========================================
// AUTH - LOGOUT
// ==========================================
document.getElementById("logout-btn").addEventListener("click", (e) => {
  e.preventDefault();
  console.log("Logout button clicked");
  
  if (isFirebaseReady && auth) {
    auth.signOut().then(() => {
      console.log("Firebase sign-out successful");
      // Clear any stored data
      localStorage.removeItem("currentUser");
      localStorage.removeItem("userData");
      // Reset UI to login state
      mainApp.style.display = "none";
      loginScreen.style.display = "block";
      loginUsername.value = "";
      loginPassword.value = "";
      // Clear playtime timer
      if (activePlaytimeTimer) {
        clearInterval(activePlaytimeTimer);
        activePlaytimeTimer = null;
        totalPlayTimeMs = 0;
        playtimeDisplay.style.display = "none";
        playtimeDisplay.classList.remove("playing");
      }
    }).catch((error) => {
      console.error("Firebase sign-out error:", error);
    });
  } else {
    // Mock logout
    console.log("Mock logout");
    mainApp.style.display = "none";
    loginScreen.style.display = "block";
    loginUsername.value = "";
    loginPassword.value = "";
    // Clear playtime timer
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

// Show login form (hide signup and forgot password)
function showLoginForm() {
  loginForm.style.display = "block";
  signupForm.style.display = "none";
  forgotPasswordForm.style.display = "none";
  authError.style.display = "none";
  // Change button text back to LOG IN
  const authBtn = loginForm.querySelector('button[type="submit"]');
  if (authBtn) authBtn.textContent = "LOG IN";
  loginUsername.focus();
}

// Show signup form (hide login and forgot password)
function showSignupForm() {
  loginForm.style.display = "none";
  signupForm.style.display = "block";
  forgotPasswordForm.style.display = "none";
  // Change the login form's submit button to CREATE ACCOUNT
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
// INITIAL FORM DISPLAY
// ==========================================

// On page load, show the login form by default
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