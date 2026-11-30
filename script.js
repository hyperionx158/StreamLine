// ==========================================
// FIREBASE CONFIGURATION
// ==========================================
// TODO: Replace with your Firebase project configuration
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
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
  // Test if Firebase is properly configured by checking if auth works
  // If configuration is placeholder, we'll fall back to mock auth
  if (firebaseConfig.apiKey === "YOUR_API_KEY" || firebaseConfig.apiKey.includes("YOUR_")) {
    console.warn("Firebase config has placeholder values - using mock authentication");
    isFirebaseReady = false;
  } else {
    isFirebaseReady = true;
  }
} catch (e) {
  console.error("Firebase initialization error:", e);
  isFirebaseReady = false;
}

// Mock user data for when Firebase isn't available
const mockUser = {
  uid: "mock_user_123",
  displayName: "GamerPro",
  email: "gamerpro@example.com",
  photoURL: "https://static.steamstatic.com/public/images/msg_steam.png"
};

// ==========================================
// DOM ELEMENTS
// ==========================================
const loginScreen = document.getElementById("login-screen");
const loadingScreen = document.getElementById("loading-screen");
const mainApp = document.getElementById("main-app");

const loginForm = document.getElementById("login-form");
const signupLink = document.getElementById("signup-link");
const authError = document.getElementById("auth-error");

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

// ==========================================
// FIREBASE STATE OBSERVER WITH MOCK FALLBACK
// ==========================================
function getAuth() {
  return isFirebaseReady ? auth : { currentUser: mockUser };
}

function getFirestore() {
  return isFirebaseReady ? db : { collection: () => ({
    orderBy: () => ({ onSnapshot: () => {} }),
    doc: () => ({
      get: () => Promise.resolve({ exists: true, data: () => ({}) }),
      set: () => Promise.resolve(),
      update: () => Promise.resolve(),
      delete: () => Promise.resolve()
    }),
    add: () => Promise.resolve({ id: "mock", get: () => Promise.resolve({ data: () => {} }) })
  }) });
}

authStateChangedListener();

function authStateChangedListener() {
  const currentUser = getAuth().currentUser;
  
  if (currentUser) {
    // User is logged in (either via Firebase or mock)
    loginScreen.style.display = "none";
    loadingScreen.style.display = "block";

    // Set account info - use real user data if Firebase available, otherwise mock
    const userDisplayName = isFirebaseReady && auth.currentUser ? auth.currentUser.displayName : mockUser.displayName;
    const userPhotoURL = isFirebaseReady && auth.currentUser ? auth.currentUser.photoURL : mockUser.photoURL;

    accountAvatar.src = userPhotoURL;
    accountName.textContent = userDisplayName;
    topAvatar.src = userPhotoURL;
    topName.textContent = userDisplayName;

    // After a short delay, show main app and set up everything
    setTimeout(() => {
      loadingScreen.style.display = "none";
      mainApp.style.display = "block";

      // Initialize UI with user data
      initUserInterface();

      // Render friends and games
      renderFriends();
      renderGames(sampleGames);
    }, 1500);
  } else {
    // User is not logged in - show login screen
    // If using mock, automatically "login" after a brief delay for demo purposes
    if (!isFirebaseReady) {
      // Auto-login with mock user for demonstration
      setTimeout(() => {
        loginScreen.style.display = "none";
        loadingScreen.style.display = "block";

        accountAvatar.src = mockUser.photoURL;
        accountName.textContent = mockUser.displayName;
        topAvatar.src = mockUser.photoURL;
        topName.textContent = mockUser.displayName;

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

// Run the listener initially
setTimeout(authStateChangedListener, 500);

// ==========================================
// INITIALIZE USER INTERFACE
// ==========================================
function initUserInterface() {
  // Update profile sidebar
  const userData = getUserData();
  profileAvatar.src = userData.photoURL || "https://static.steamstatic.com/public/images/msg_steam.png";
  profileName.textContent = userData.displayName || "YourName";
  profileCoins.textContent = `Coins: ${userData.coins || 0}`;

  // Show/hide sections based on nav selection
  updateNavState();
}

// ==========================================
// GET USER DATA FROM FIRESTORE OR MOCK
// ==========================================
function getUserData() {
  if (isFirebaseReady) {
    // In a real implementation, fetch from Firestore
    // For now, return mock data structure
    return {
      displayName: auth.currentUser.displayName,
      coins: 150, // Starting coins
      purchasedCosmetics: [1, 3], // Owned items
      achievements: ["first_game"] // Completed achievements
    };
  } else {
    // Return mock data
    return {
      displayName: mockUser.displayName,
      coins: 150,
      purchasedCosmetics: [1, 3],
      achievements: ["first_game"]
    };
  }
}

// ==========================================
// UPDATE NAVIGATION STATE
// ==========================================
function updateNavState() {
  // nav active state set per section click
}

// ==========================================
// FRIENDS RENDER
// ==========================================
const friends = [
  { id: 1, name: "Alex", avatar: "https://static.steamstatic.com/public/images/friends/ava_01.jpg", status: "online", game: "Counter-Strike 2" },
  { id: 2, name: "Sam", avatar: "https://static.steamstatic.com/public/images/friends/ava_02.jpg", status: "offline", game: null },
  { id: 3, name: "Riley", avatar: "https://static.steamstatic.com/public/images/friends/ava_03.jpg", status: "online", game: "Apex Legends" },
  { id: 4, name: "Jordan", avatar: "https://static.steamstatic.com/public/images/friends/ava_04.jpg", status: "online", game: "VALORANT" }
];

function renderFriends() {
  friendsList.innerHTML = "";
  friends.forEach(f => {
    const el = document.createElement("div");
    el.className = `friend-item friend-${f.status}`;
    el.innerHTML = `
      <img src="${f.avatar}" alt="${f.name}" style="width:28px;height:28px;border-radius:4px;margin-right:0.6rem;">
      <span>${f.name}</span>
    `;
    el.addEventListener("click", () => openFriendPopup(f));
    friendsList.appendChild(el);
  });
}

function openFriendPopup(friend) {
  if (!document.getElementById("friend-popup")) return;
  const popup = document.getElementById("friend-popup");
  const closeBtn = popup.querySelector(".popup-close");
  popup.style.display = "flex";

  closeBtn.addEventListener("click", () => popup.style.display = "none");
  popup.addEventListener("click", (e) => {
    if (e.target === popup) popup.style.display = "none";
  });

  const popupContent = document.querySelector(".friend-popup .popup-header");
  if (popupContent) {
    popupContent.innerHTML = `
      <img src="${friend.avatar}" alt="${friend.name}" class="popup-avatar">
      <span class="popup-name">${friend.name}</span>
    `;
  }
  const popupStatus = document.querySelector(".friend-popup .popup-status");
  if (popupStatus) popupStatus.className = `popup-status ${friend.status}`;
  const popupGame = document.getElementById("popup-game-name");
  if (popupGame) popupGame.textContent = friend.game || "—";
}

// ==========================================
// GAMES RENDER
// ==========================================
const sampleGames = [
  {
    id: 1,
    title: "CyberQuest",
    genre: "Action",
    players: "1-4",
    image: "https://static.steamstatic.com/appheader/568/pic_123.jpg",
    storeUrl: "#"
  },
  {
    id: 2,
    title: "Realm Clash",
    genre: "Strategy",
    players: "2-8",
    image: "https://static.steamstatic.com/appheader/568/pic_456.jpg",
    storeUrl: "#"
  },
  {
    id: 3,
    title: "Galaxy Runner",
    genre: "Racing",
    players: "1",
    image: "https://static.steamstatic.com/appheader/568/pic_789.jpg",
    storeUrl: "#"
  },
  {
    id: 4,
    title: "Fantasy Wars",
    genre: "RPG",
    players: "1-4",
    image: "https://static.steamstatic.com/appheader/568/pic_321.jpg",
    storeUrl: "#"
  },
  {
    id: 5,
    title: "Mystic Valley",
    genre: "Adventure",
    players: "1",
    image: "https://static.steamstatic.com/appheader/568/pic_654.jpg",
    storeUrl: "#"
  },
  {
    id: 6,
    title: "Neon Drift",
    genre: "Racing",
    players: "1-2",
    image: "https://static.steamstatic.com/appheader/568/pic_987.jpg",
    storeUrl: "#"
  }
];

function renderGames(games) {
  gameGrid.innerHTML = "";
  games.forEach(g => {
    const card = document.createElement("div");
    card.className = "grid-card";
    card.innerHTML = `
      <img src="${g.image}" alt="${g.title}">
      <h3>${g.title}</h3>
      <span>${g.players}</span>
      <a href="${g.storeUrl}" class="play-btn" target="_blank">Add to Library</a>
    `;
    card.querySelector(".play-btn").addEventListener("click", (e) => {
      e.preventDefault();
      if (g.storeUrl && g.storeUrl !== "#") {
        window.open(g.storeUrl, "_blank");
      } else {
        alert(`${g.title} added to your library!`);
      }
    });
    gameGrid.appendChild(card);
  });
}

// ==========================================
// CHAT SETUP WITH FALLBACK
// ==========================================
function setupChatListener() {
  const uid = getAuth().currentUser.uid;
  const fakeMessages = [
    { user: "System", text: "Welcome to GameSite Chat!", time: new Date(), type: "system" },
    { user: "You", text: "Hey! This is a Discord‑style chat preview.", time: new Date(), type: "user" },
    { user: "Alex", text: "Cool, looks like Steam!", time: new Date(), type: "user" }
  ];

  if (isFirebaseReady) {
    // Real Firebase listener (would need proper setup)
    console.log("Firebase chat listener would initialize here");
  }

  // Use fallback messages
  chatMessages.innerHTML = "";
  fakeMessages.forEach(msg => {
    const div = document.createElement("div");
    div.className = `message ${msg.user === "You" ? "message" : "message system"}`;
    const username = msg.user === "You" ? "You" : "Alex";
    const cls = msg.user === "You" ? "message" : "message system";
    const textColor = msg.user === "You" ? "var(--steam-text)" : "var(--steam-muted)";
    div.innerHTML = `
      <span class="${cls}" style="margin-bottom:0.6rem;">
        ${msg.user !== "System" ? `<span class="user">${username}</span>` : ``}
        <span class="text" style="color:${textColor}">${nl2br(msg.text)}</span>
        <span class="time" style="color:var(--steam-muted);font-size:0.7rem;">${msg.time.toLocaleTimeString()}</span>
      </div>
    `;
    chatMessages.appendChild(div);
  });
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Helper: newline to br
function nl2br(str) { return str.replace(/\n/g, '<br>'); }

// ==========================================
// SEND CHAT MESSAGE
// ==========================================
function sendChatMessage() {
  const text = chatInput.value.trim();
  if (!text) return;

  const uid = getAuth().currentUser.uid;
  const now = new Date();

  // For demo: just add message to the UI
  chatMessages.unshift({
    user: auth.currentUser.displayName || "You",
    text,
    time: now,
    type: "user"
  });

  // Re-render latest message
  renderChatMessages();

  chatInput.value = "";
}

// Render chat messages from the array
function renderChatMessages() {
  chatMessages.innerHTML = "";
  // Get the last 20 messages or so
  const recentMessages = chatMessages.slice ? chatMessages : chatMessages; // fallback
  
  // Simple approach: just add a new message div
  const lastMsg = chatMessages[chatMessages.length - 1];
  if (lastMsg) {
    const div = document.createElement("div");
    div.className = "message user";
    div.innerHTML = `<span class="user">You</span> <span class="text" style="color:var(--steam-text);">${nl2br(lastMsg.text)}</span> <span class="time" style="color:var(--steam-muted);font-size:0.7rem;">${lastMsg.time.toLocaleTimeString()}</span>`;
    chatMessages.appendChild(div);
  }
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// ==========================================
// ACHIEVEMENTS RENDER
// ==========================================
function renderAchievements(userAchievements) {
  achievementsList.innerHTML = "";
  const sampleAchievements = [
    { id: "first_game", title: "First Game", description: "Add your first game to library", requirement: 1, completed: userAchievements.includes("first_game") },
    { id: "chat_10", title: "Chatty", description: "Send 10 messages in chat", requirement: 10, completed: userAchievements.includes("chat_10") },
    { id: "shopper", title: "Shopper", description: "Purchase a cosmetic item", requirement: 1, completed: userAchievements.includes("shopper") }
  ];

  sampleAchievements.forEach(ach => {
    const div = document.createElement("div");
    div.className = `achievement-card ${ach.completed ? "completed" : "incomplete"}`;
    div.innerHTML = `
      <h4>${ach.title}</h4>
      <p>${ach.description}</p>
      <p class="status">${ach.completed ? "Completed!" : `${ach.requirement} required`}</p>
    `;
    achievementsList.appendChild(div);
  });
}

// ==========================================
// OPEN/MODAL FUNCTIONS
// ==========================================
function openAchievementsModal() {
  achievementsModal.style.display = "block";
  const userData = getUserData();
  renderAchievements(userData.achievements || []);
}

function openShopModal() {
  shopModal.style.display = "block";
  loadShopItems();
}

function loadShopItems() {
  const userData = getUserData();
  const coins = userData.coins || 0;
  const purchased = userData.purchasedCosmetics || [];

  shopList.innerHTML = "";
  const shopItems = [
    { id: 1, name: "Red Avatar Frame", price: 50, image: "https://via.placeholder.com/80/FF0000/FFFFFF?text=Red", unlocked: false },
    { id: 2, name: "Blue Avatar Frame", price: 50, image: "https://via.placeholder.com/80/0000FF/FFFFFF?text=Blue", unlocked: false },
    { id: 3, name: "Gold Avatar Frame", price: 150, image: "https://via.placeholder.com/80/FFD700/000000?text=Gold", unlocked: false },
    { id: 4, name: "Dark Theme", price: 75, image: "https://via.placeholder.com/80/2C2C2C/FFFFFF?text=Dark", unlocked: false },
    { id: 5, name: "Discord Status", price: 100, image: "https://via.placeholder.com/80/6A0DAD/FFFFFF?text=Discord", unlocked: false }
  ];

  shopItems.forEach(item => {
    const itemDiv = document.createElement("div");
    itemDiv.className = `shop-item ${purchased.includes(item.id) ? "owned" : ""}`;
    itemDiv.innerHTML = `
      <img src="${item.image}" alt="${item.name}">
      <h4>${item.name}</h4>
      <p class="price">${item.price} coins</p>
      ${purchased.includes(item.id) ? `<span class="owned">Owned</span>` : `<button class="buy-btn" data-id="${item.id}">Buy</button>`}
    `;
    shopList.appendChild(itemDiv);
  });

  // Add buy button event listeners (using delegated approach)
  const shopContainer = document.getElementById("shop-list");
  if (shopContainer) {
    shopContainer.addEventListener("click", (e) => {
      const buyBtn = e.target.closest(".buy-btn");
      if (!buyBtn) return;
      
      const itemId = parseInt(buyBtn.getAttribute("data-id"));
      const item = shopItems.find(i => i.id === itemId);
      if (!item) return;

      const userData = getUserData();
      const currentCoins = userData.coins;

      if (currentCoins < item.price) {
        purchaseResult.textContent = "Not enough coins!";
        purchaseResult.style.color = "var(--error-red)";
        return;
      }

      // Update coins and purchased items
      const newCoins = currentCoins - item.price;
      const newPurchased = [...userData.purchasedCosmetics, item.id];

      // Update UI
      purchaseResult.textContent = `Purchased ${item.name}!`;
      purchaseResult.style.color = "var(--success-green)";
      
      // Refresh the shop
      loadShopItems();
    });
  }
}

// ==========================================
// EVENT LISTENERS
// ==========================================

// Login form
loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value.trim();

  if (!isFirebaseReady) {
    // Mock login - just proceed
    // In a real app, would use Firebase auth
    console.log("Mock login with:", username);
    // Auto-proceed to main app
    loginScreen.style.display = "none";
    loadingScreen.style.display = "block";

    accountAvatar.src = "https://static.steamstatic.com/public/images/msg_steam.png";
    accountName.textContent = username;
    topAvatar.src = "https://static.steamstatic.com/public/images/msg_steam.png";
    topName.textContent = username;

    setTimeout(() => {
      loadingScreen.style.display = "none";
      mainApp.style.display = "block";
      initUserInterface();
      renderFriends();
      renderGames(sampleGames);
    }, 1500);
    return;
  }

  try {
    await auth.signInWithEmailAndPassword(username, password);
  } catch (error) {
    authError.style.display = "block";
    authError.textContent = error.message;
    setTimeout(() => authError.style.display = "none", 3000);
  }
});

// Signup link
signupLink.addEventListener("click", (e) => {
  e.preventDefault();
  if (!isFirebaseReady) {
    alert("Sign-up can be enabled after configuring Firebase Auth. For demo, you can use any username to login.");
    return;
  }
  // Real sign-up would use: auth.createUserWithEmailAndPassword
  alert("Sign-up functionality ready after Firebase configuration");
});

// Nav item clicks
navItems.forEach(item => {
  item.addEventListener("click", (e) => {
    e.preventDefault();
    navItems.forEach(i => i.classList.remove("active"));
    item.classList.add("active");
    const section = item.dataset.section;
    updateNavSection(section);
  });
});

// Library section click
document.querySelector('.nav-item[data-section="library"]').addEventListener("click", (e) => {
  e.preventDefault();
  navItems.forEach(i => i.classList.toggle("active"));
  document.getElementById("store-section").style.display = "none";
  document.getElementById("library-section").style.display = "block";
  document.getElementById("chat-section").style.display = "none";
});

// Chat close
if (chatClose) {
  chatClose.addEventListener("click", () => {
    chatSection.style.display = "none";
    document.querySelector('.nav-item[data-section="store"]').classList.add("active");
    document.querySelector('.nav-item[data-section="store"]').click();
  });
}

// Send chat message
if (chatSend) {
  chatSend.addEventListener("click", sendChatMessage);
}
chatInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") sendChatMessage();
});

// Logout
document.getElementById("logout-btn").addEventListener("click", (e) => {
  e.preventDefault();
  // Reset to login state
  mainApp.style.display = "none";
  loginScreen.style.display = "block";
  usernameInput.value = "";
  passwordInput.value = "";
  chatMessages = [{ user: "System", text: "Welcome back!", time: new Date(), type: "system" }];
});

// Modal closes
if (modalClose) {
  modalClose.addEventListener("click", () => {
    achievementsModal.style.display = "none";
  });
}
if (shopModalClose) {
  shopModalClose.addEventListener("click", () => {
    shopModal.style.display = "none";
  });
}
window.addEventListener("click", (e) => {
  if (e.target === achievementsModal) {
    achievementsModal.style.display = "none";
  }
  if (e.target === shopModal) {
    shopModal.style.display = "none";
  }
});

// ==========================================
// INITIAL RENDER
// ==========================================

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
    <div class="message user">
      <span class="user">Alex</span>
      <span class="text" style="color:var(--steam-text);">Cool, looks like Steam!</span>
      <span class="time" style="color:var(--steam-muted);font-size:0.7rem;">10:02</span>
    </div>
  `;
})();