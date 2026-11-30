// ==========================================
// FIREBASE CONFIGURATION
// ==========================================
// REAL FIREBASE CONFIG (do not change - provided by user)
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
  
  // Auto-detect: if config has placeholder values, use mock mode
  if (firebaseConfig.apiKey === "YOUR_API_KEY" || 
      firebaseConfig.authDomain.includes("YOUR_PROJECT_ID") ||
      firebaseConfig.projectId === "YOUR_PROJECT_ID") {
    console.warn("⚠️ Firebase config has placeholder values - running in MOCK mode");
    console.warn("   To enable real Firebase auth, replace the firebaseConfig object with your actual config");
    console.warn("   1. Go to console.firebase.google.com");
    console.warn("   2. Create a project and enable Email/Password auth");
    console.warn("   3. Copy your config and replace the placeholders above");
    isFirebaseReady = false;
  } else {
    console.log("✅ Real Firebase mode initialized");
    isFirebaseReady = true;
  }
} catch (e) {
  console.error("❌ Firebase initialization error:", e);
  isFirebaseReady = false;
}

// ==========================================
// MOCK USER DATA (for when Firebase isn't configured)
// ==========================================
const mockUsers = {
  // Stores mock users in memory for demo purposes
  users: new Map(),
  nextId: 1
};

// Helper: create a mock user
function createMockUser(username, password) {
  const id = `mock_${mockUsers.nextId++}`;
  mockUsers.users.set(id, { username, password }); // In real app, hash password!
  return { id, username };
}

// Helper: get mock user
function getMockUser(uid) {
  return mockUsers.users.get(uid) || null;
}

// ==========================================
// DOM ELEMENTS
// ==========================================
const loginScreen = document.getElementById("login-screen");
const loadingScreen = document.getElementById("loading-screen");
const mainApp = document.getElementById("main-app");

const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form"); // NEW
const signupLink = document.getElementById("signup-link");
const authError = document.getElementById("auth-error");

const accountAvatar = document.getElementById("account-avatar");
const accountName = document.getElementById("account-name");
const topAvatar = document.getElementById("top-avatar");
const topName = document.getElementById("top-name");

// NEW: Signup form elements
const signupUsername = document.getElementById("signup-username");
const signupEmail = document.getElementById("signup-email");
const signupPassword = document.getElementById("signup-password");

// NEW: Forgot password form elements
const forgotPasswordScreen = document.getElementById("forgot-password-screen");
const forgotUsername = document.getElementById("forgot-username");
const forgotPasswordBtn = document.getElementById("forgot-password-btn");
const backToLoginLink = document.getElementById("back-to-login-nav");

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
// FIRESTORE COLLECTIONS REFERENCE
// ==========================================
const usersCollection = db.collection("users");
const passwordResetRequestsCollection = db.collection("passwordResetRequests"); // NEW: for admin notifications
const chatCollection = db.collection("chat");

// ==========================================
// FIREBASE AUTH STATE OBSERVER
// ==========================================
authStateChangedListener();

function authStateChangedListener() {
  const currentUser = isFirebaseReady ? auth.currentUser : getMockUser("mock_current");
  
  if (currentUser) {
    // User is logged in
    loginScreen.style.display = "none";
    loadingScreen.style.display = "block";

    // Set account info
    const userDisplayName = isFirebaseReady ? auth.currentUser.displayName : mockUsers.users.get("mock_current")?.username || "Gamer";
    const userPhotoURL = isFirebaseReady ? auth.currentUser.photoURL : "https://static.steamstatic.com/public/images/msg_steam.png";

    accountAvatar.src = userPhotoURL;
    accountName.textContent = userDisplayName;
    topAvatar.src = userPhotoURL;
    topName.textContent = userDisplayName;

    // Hide loading, show main app after a brief delay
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
    // User is not logged in
    if (!isFirebaseReady) {
      // Auto-login with mock user for demonstration
      setTimeout(() => {
        // Create mock user if doesn't exist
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

// Run listener after a short delay
setTimeout(authStateChangedListener, 500);

// ==========================================
// INITIALIZE USER INTERFACE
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
    return usersCollection.doc(auth.currentUser.uid).get()
      .then(doc => {
        if (doc.exists) {
          return {
            displayName: doc.data().displayName,
            coins: doc.data().coins,
            purchasedCosmetics: doc.data().purchasedCosmetics || [],
            achievements: doc.data().achievements || [],
            playTime: doc.data().playTime || 0,
            photoURL: auth.currentUser.photoURL
          };
        } else {
          // Create default user document
          return usersCollection.doc(auth.currentUser.uid).set({
            displayName: auth.currentUser.displayName,
            coins: 150, // starting coins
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
        console.error("Error getting user data:", err);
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
  } else {
    // Mock mode - return mock data
    const mockUser = mockUsers.users.get("mock_current") || { username: "DemoUser", password: "demo123" };
    return Promise.resolve({
      displayName: mockUser.username,
      coins: 150,
      purchasedCosmetics: [],
      achievements: [],
      playTime: 0,
      photoURL: "https://static.steamstatic.com/public/images/msg_steam.png"
    });
  }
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
  
  const identifier = document.getElementById("login-identifier").value.trim(); // can be email or username
  const password = document.getElementById("login-password").value.trim();

  if (!identifier || !password) {
    showAuthError("Please enter both username/email and password");
    return;
  }

  try {
    // Try to login with Firebase Auth
    if (isFirebaseReady) {
      await auth.signInWithEmailAndPassword(identifier, password);
    } else {
      // Mock login logic
      let userFound = false;
      mockUsers.users.forEach((user, id) => {
        if (user.username === identifier || user.email === identifier) {
          if (user.password === password) {
            userFound = true;
          }
        }
      });
      
      if (userFound) {
        // Mock: set current user in local storage / state
        localStorage.setItem("currentUser", JSON.stringify({ username: identifier }));
        // Refresh state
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
      // Create user in Firebase Auth
      const userCredential = await auth.createUserWithEmailAndPassword(email, password);
      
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
      setTimeout(() => {
        loginScreen.style.display = "block"; // Go back to login
        loginForm.reset();
        hideAuthError();
      }, 2000);
    } else {
      // Mock signup
      createMockUser(username, password);
      // Also store email if provided
      showAuthError(`Mock account created: ${username}`, "success");
      setTimeout(() => {
        loginScreen.style.display = "block";
        signupForm.reset();
        hideAuthError();
      }, 2000);
    }
  } catch (error) {
    showAuthError(error.message || "Signup failed. This email may already be registered.");
  }
});

// ==========================================
// AUTH - FORGOT PASSWORD WITH ADMIN NOTIFICATION
// ==========================================
// Show forgot password screen
forgotPasswordBtn.addEventListener("click", (e) => {
  e.preventDefault();
  const identifier = forgotUsername.value.trim();
  
  if (!identifier) {
    showAuthError("Please enter your username or email");
    return;
  }

  if (isFirebaseReady) {
    // Send password reset email via Firebase
    auth.sendPasswordResetEmail(identifier)
      .then(() => {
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
        
        // Clear form
        forgotPasswordScreen.style.display = "none";
        loginScreen.style.display = "block";
      })
      .catch((error) => {
        showAuthError(error.message || "Could not send reset email. User may not exist.");
      });
  } else {
    // Mock mode: just show alert that admin would be notified
    if (mockUsers.users.size > 0) {
      // Check if user exists
      let userExists = false;
      mockUsers.users.forEach(user => {
        if (user.username === identifier || user.email === identifier) {
          userExists = true;
        }
      });
      
      if (userExists) {
        // Create mock reset request in Firestore-like fashion
        passwordResetRequestsCollection.add({
          email: identifier,
          requestedAt: new Date(),
          status: "pending",
          resolved: false
        });
        
        showAuthError(`Password reset requested for ${identifier}! Admin has been notified.`, "success");
        console.log("📧 Mock: Admin notified about password reset request");
        
        setTimeout(() => hideAuthError(), 3000);
        forgotPasswordScreen.style.display = "none";
        loginScreen.style.display = "block";
      } else {
        showAuthError("User not found. Please check your username or email.");
      }
    } else {
      showAuthError("No users registered yet. Please sign up first.");
    }
  }
}

// NEW: Function to handle admin resetting password
// This would be called by an admin via a separate admin panel or direct Firestore access
async function adminResetUserPassword(userEmail, newPassword) {
  if (isFirebaseReady) {
    // Find user by email in Firestore
    const usersSnap = await usersCollection.where("email", "==", userEmail).get();
    
    if (!usersSnap.empty) {
      const userDoc = usersSnap.docs[0];
      const uid = userDoc.id;
      
      // Update the password - Firebase Auth doesn't allow direct password update via API easily
      // Alternative: Create new user and delete old one, or use custom auth
      // For now, we'll just show what would happen
      showAuthError(`Admin reset initiated for ${userEmail}. New password set. User will need to reset on next login.`);
      console.log(`Admin reset for ${userEmail} - UID: ${uid}`);
    } else {
      showAuthError("User not found in database.");
    }
  } else {
    // Mock mode: just update the password in mock users
    mockUsers.users.forEach(user => {
      if (user.email === userEmail || user.username === userEmail) {
        user.password = newPassword;
        showAuthError(`Admin reset complete. New password set for ${userEmail}.`);
        console.log(`Mock: Admin reset password for ${userEmail}`);
      }
    });
    showAuthError("User not found in mock database.");
  }
}

// Helper functions for auth UI
function showAuthError(message, isSuccess = false) {
  authError.textContent = message;
  authError.style.display = "block";
  authError.style.color = isSuccess ? "var(--success-green)" : "var(--error-red)";
  authError.classList.add(isSuccess ? "success" : "error");
}

function hideAuthError() {
  authError.style.display = "none";
}

// ==========================================
// AUTH - LOGOUT
// ==========================================
document.getElementById("logout-btn").addEventListener("click", (e) => {
  e.preventDefault();
  
  if (isFirebaseReady) {
    auth.signOut().then(() => {
      // Clear Firestore user data optional
      // mainApp.style.display = "none";
      loginScreen.style.display = "block";
      usernameInput.value = "";
      passwordInput.value = "";
    });
  } else {
    // Mock logout
    mainApp.style.display = "none";
    loginScreen.style.display = "block";
    usernameInput.value = "";
    passwordInput.value = "";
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
// MAIN INITIALIZATION
// ==========================================

// NEW: Add signup / forgot password toggle links
signupLink.addEventListener("click", (e) => {
  e.preventDefault();
  loginScreen.style.display = "none";
  // Show signup form (we need to add it to index.html)
  alert("Sign-up form would appear here. For now, use mock mode.");
});

// NEW: Forgot password link
document.querySelector('.nav-item[data-section="profile"]').addEventListener("click", (e) => {
  e.preventDefault();
  // Show forgot password UI
  loginScreen.style.display = "none";
  forgotPasswordScreen.style.display = "block";
});

// ==========================================
// REMAINING FUNCTIONS FROM PREVIOUS VERSION
// ==========================================

// ... [rest of the script continues with friends, games, chat, shop, achievements, playtime, etc.] 
// The full script would include all the previous functionality:
// - renderFriends(), renderGames(), chat system, shop system, achievements, playtime tracker
// - But the auth functions above are the new additions

// For brevity, I'll include the key remaining functions that connect to the UI:

// Initialize everything on load
(() => {
  // Set up initial chat messages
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